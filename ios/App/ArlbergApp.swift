import AuthenticationServices
import ActivityKit
import AVFoundation
import CoreLocation
import CryptoKit
import MessageUI
import Photos
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = scene as? UIWindowScene else { return }
        let w = UIWindow(windowScene: s), c = WebController()
        c.link = options.urlContexts.first?.url.absoluteString
        w.rootViewController = c
        w.makeKeyAndVisible()
        window = w
    }
    // Zaproszenie otwarte ze strony: arlberg-app://z#z=…
    func scene(_ scene: UIScene, openURLContexts c: Set<UIOpenURLContext>) {
        guard let u = c.first?.url, let w = window?.rootViewController as? WebController else { return }
        w.open(u.absoluteString)
    }
}

/// Zbiera GPS także przy zablokowanym ekranie. Każdy punkt trafia od razu do pliku,
/// więc przeżyje zamknięcie widoku. Punkt: [t ms, lat, lon, dokładność, prędkość, wysokość]
final class Recorder: NSObject, CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var points: [[Double]] = []
    private var file: FileHandle?
    let beam = Beam()
    let guide = Guide()
    let ghost = Ghost()
    private var islandBox: Any?
    @available(iOS 16.2, *) var island: Island { if let i = islandBox as? Island { return i }; let i = Island(); islandBox = i; return i }
    private(set) var id = ""
    private(set) var on = false
    private var startedAt = Date()
    #if DEBUG
    private static var log: [String] = []
    #endif
    static let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    private static let url = dir.appendingPathComponent("slad.jsonl")

    override init() {
        super.init()
        manager.delegate = self
        manager.desiredAccuracy = kCLLocationAccuracyBest
        manager.distanceFilter = kCLDistanceFilterNone
        manager.activityType = .otherNavigation
        manager.pausesLocationUpdatesAutomatically = false
        id = UserDefaults.standard.string(forKey: "day") ?? ""
        if !id.isEmpty, let text = try? String(contentsOf: Self.url, encoding: .utf8) {
            points = text.split(separator: "\n").compactMap { try? JSONSerialization.jsonObject(with: Data($0.utf8)) as? [Double] }.filter { $0.count == 6 }
        }
    }

    var status: String {
        switch manager.authorizationStatus {
        case .denied, .restricted: return "denied"
        case .notDetermined: return "ask"
        default: return manager.accuracyAuthorization == .reducedAccuracy ? "reduced" : "ok"
        }
    }

    /// Puste id: tylko podgląd pozycji, bez zapisu i bez pracy w tle.
    func start(_ day: String) {
        if day != id || day.isEmpty {
            try? file?.close(); file = nil
            points = []; id = day
            UserDefaults.standard.set(day, forKey: "day")
            FileManager.default.createFile(atPath: Self.url.path, contents: nil,
                                           attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
        }
        if !day.isEmpty && file == nil { file = try? FileHandle(forWritingTo: Self.url); _ = try? file?.seekToEnd() }
        on = true; startedAt = Date()
        if manager.authorizationStatus == .notDetermined { manager.requestWhenInUseAuthorization() } else { run() }
    }

    private func run() {
        guard on, status == "ok" || status == "reduced" else { return }
        manager.allowsBackgroundLocationUpdates = !id.isEmpty
        manager.showsBackgroundLocationIndicator = true
        manager.startUpdatingLocation()
    }

    func stop() {
        on = false
        manager.stopUpdatingLocation()
        manager.allowsBackgroundLocationUpdates = false
        try? file?.synchronize()
    }

    func pull(_ day: String, after: Double) -> [String: Any] {
        guard day == id else { return ["status": status, "points": [[Double]](), "more": false] }
        var a = 0, b = points.count
        while a < b { let m = (a + b) / 2; if points[m][0] > after { b = m } else { a = m + 1 } }
        let end = min(points.count, a + 3000)
        return ["status": status, "points": Array(points[a..<end]), "more": end < points.count]
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { run() }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) {}
    func locationManager(_ m: CLLocationManager, didUpdateLocations ls: [CLLocation]) {
        guard on else { return }
        if let l = ls.last { guide.move(l) }
        defer { if let l = ls.last, #available(iOS 16.2, *) { island.move(l, race: ghost.text) } }
        var out = ""
        for l in ls where l.horizontalAccuracy >= 0 && l.timestamp > startedAt.addingTimeInterval(-3) {
            let t = (l.timestamp.timeIntervalSince1970 * 1000).rounded()
            if let last = points.last, t <= last[0] { continue }
            let p = [t, l.coordinate.latitude, l.coordinate.longitude, l.horizontalAccuracy, l.speed, l.altitude]
            points.append(p)
            if !id.isEmpty, let e = ghost.step(t, l) {
                if let s = ghost.line(e), !s.isEmpty { guide.say(s, ghost.lang) }
                #if DEBUG
                print("DUCH \(e.what) \(Int(e.d))")
                Self.log.append("\(e.what) \(Int(e.d))"); try? Self.log.joined(separator: "\n").write(to: Self.dir.appendingPathComponent("duch.txt"), atomically: true, encoding: .utf8)
                #endif
            }
            out += "[" + p.map { String($0) }.joined(separator: ",") + "]\n"
        }
        if id.isEmpty { if points.count > 60 { points.removeFirst(points.count - 60) }; return }
        if let l = ls.last { beam.send(l) }
        if !out.isEmpty { try? file?.write(contentsOf: Data(out.utf8)) }
    }
}

/// Aktywność na żywo. Prędkość bierze prosto z GPS, więc działa też przy zablokowanym ekranie.
/// Dystans i rekord liczy strona; gdy śpi, dokładamy przejechane metry (w sportach zjazdowych tylko w dół, bez wyciągów).
@available(iOS 16.2, *)
final class Island {
    private var activity: Activity<Ride>?
    private var state = Ride.ContentState(speed: -1, dist: 0, max: 0, extra: "", extraLabel: "", paused: false, mi: false)
    private var down = true, sent = Date.distantPast, last: CLLocation?, recent: [CLLocation] = []

    func set(_ d: [String: Any]) {
        guard d["on"] as? Bool == true else { return end() }
        let n = { (k: String) in (d[k] as? NSNumber)?.doubleValue ?? 0 }, s = { (k: String) in d[k] as? String ?? "" }
        down = d["down"] as? Bool ?? true
        state.dist = n("dist"); state.max = n("max"); state.extra = s("extra"); state.extraLabel = s("el")
        state.paused = d["paused"] as? Bool ?? false; state.mi = d["mi"] as? Bool ?? false
        if state.paused { state.speed = -1 }
        if activity == nil {
            for a in Activity<Ride>.activities { Task { await a.end(nil, dismissalPolicy: .immediate) } }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
            let a = Ride(title: s("title"), icon: s("icon"), start: Date(timeIntervalSince1970: n("start") / 1000), distLabel: s("dl"), maxLabel: s("ml"), pauseLabel: s("pl"))
            activity = try? Activity.request(attributes: a, content: .init(state: state, staleDate: nil), pushType: nil)
        }
        push(true)
    }

    func move(_ l: CLLocation, race: String?) {
        state.race = race
        guard activity != nil, !state.paused, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 60 else { return }
        state.speed = max(0, l.speed)
        if l.speed >= 0, l.speed < 45, l.horizontalAccuracy <= 20 { state.max = Swift.max(state.max, down && climbing(l) ? 0 : l.speed) }
        if let p = last { let d = l.distance(from: p); if d < 200, l.speed > 0.8, !(down && climbing(l)) { state.dist += d } }
        last = l; recent.append(l); recent.removeAll { l.timestamp.timeIntervalSince($0.timestamp) > 25 }
        push(false)
    }

    private func climbing(_ l: CLLocation) -> Bool { guard let f = recent.first else { return true }; return l.altitude > f.altitude - 1 }

    private func push(_ now: Bool) {
        guard let a = activity, now || Date().timeIntervalSince(sent) >= 2 else { return }
        sent = Date(); let c = ActivityContent(state: state, staleDate: Date().addingTimeInterval(120))
        Task { await a.update(c) }
    }

    private func end() {
        guard let a = activity else { return }
        activity = nil; last = nil; recent = []
        let c = ActivityContent(state: state, staleDate: nil)
        Task { await a.end(c, dismissalPolicy: .immediate) }
    }
}

/// Wyścig z duchem. Ten sam silnik co js/ghost.js, tu działa także przy zablokowanym ekranie. Zmieniaj oba naraz.
final class Ghost {
    struct Event { let what: String; let d: Double }
    private(set) var lang = "pl-PL"
    private var id = "", say: [String: Any] = [:]
    private var xy: [(Double, Double)] = [], cum: [Double] = [], ms: [Double] = [], marks: [Double] = []
    private var la0 = 0.0, lo0 = 0.0, kx = 1.0
    private var on = false, at = 0.0, t0 = 0.0, cand: (at: Double, t: Double)?, prev: (at: Double, t: Double)?, line0: Double?, off = 0.0, k = 0, lead = 0, said = 0.0, was = 0.0, d = 0.0, shown = 0.0
    private static let ky = 111195.0, start = 20.0 // linia pomiaru 20 m za startem
    private var len: Double { cum.last ?? 0 }
    private var dur: Double { ms.last ?? 0 }

    /// Ten sam identyfikator: strona się przeładowała, a wyścig trwa, więc nic nie zmieniamy.
    func set(_ d: [String: Any]) {
        let n = d["id"] as? String ?? ""
        guard n != id else { return }
        id = n; lang = d["lang"] as? String ?? "pl-PL"; say = d["say"] as? [String: Any] ?? [:]
        let p = (d["pts"] as? [[Double]] ?? []).filter { $0.count == 3 }
        on = false; cand = nil; prev = nil; line0 = nil; was = 0; shown = 0; xy = []; cum = []; ms = []; marks = []
        guard p.count > 1 else { return }
        la0 = p[0][0]; lo0 = p[0][1]; kx = Self.ky * cos(la0 * .pi / 180)
        xy = p.map { (($0[1] - lo0) * kx, ($0[0] - la0) * Self.ky) }; ms = p.map { $0[2] }; cum = [0]
        for i in 1..<xy.count { cum.append(cum[i - 1] + hypot(xy[i].0 - xy[i - 1].0, xy[i].1 - xy[i - 1].1)) }
        marks = (len < 500 ? [0.5] : [0.25, 0.5, 0.75]).map { $0 * len }
    }

    /// Napis na ekran blokady: w czasie wyścigu i minutę po mecie.
    var text: String? {
        guard on || (shown > 0 && was - shown < 60000) else { return nil }
        return (on ? "👻 " : "🏁 ") + (d < 0 ? "−" : "+") + String(format: "%.1f s", locale: .current, abs(d) / 1000)
    }

    func line(_ e: Event) -> String? {
        let n = min(60, Int((abs(e.d) / 1000).rounded()))
        let pick = { (k: String) -> String? in let a = self.say[k] as? [String] ?? []; return n < a.count ? a[n] : nil }
        switch e.what {
        case "mark": return n == 0 ? say["even"] as? String : pick(e.d < 0 ? "ahead" : "behind")
        case "end": return n == 0 ? say["tie"] as? String : pick(e.d < 0 ? "win" : "lose")
        default: return say[e.what] as? String
        }
    }

    private func time(_ m: Double) -> Double {
        var i = 1
        while i < cum.count - 1 && cum[i] < m { i += 1 }
        let w = cum[i] - cum[i - 1], f = w > 0 ? max(0, min(1, (m - cum[i - 1]) / w)) : 0
        return ms[i - 1] + (ms[i] - ms[i - 1]) * f
    }

    private func find(_ la: Double, _ lo: Double, _ a: Double, _ b: Double) -> (d: Double, at: Double) {
        let x = (lo - lo0) * kx, y = (la - la0) * Self.ky
        var best = (d: Double.infinity, at: 0.0)
        for i in 1..<xy.count where cum[i] >= a && cum[i - 1] <= b {
            let p = xy[i - 1], dx = xy[i].0 - p.0, dy = xy[i].1 - p.1, l2 = dx * dx + dy * dy
            let f = l2 > 0 ? max(0, min(1, ((x - p.0) * dx + (y - p.1) * dy) / l2)) : 0
            let r = hypot(x - p.0 - f * dx, y - p.1 - f * dy)
            if r < best.d { best = (r, cum[i - 1] + f * l2.squareRoot()) }
        }
        return best
    }

    private func quit(_ what: String) -> Event { on = false; cand = nil; prev = nil; line0 = nil; if what == "end" { shown = was }; return Event(what: what, d: d) }

    func step(_ t: Double, _ l: CLLocation) -> Event? {
        guard xy.count > 1 else { return nil }
        let acc = l.horizontalAccuracy, v = l.speed, dt = was > 0 ? t - was : 0, la = l.coordinate.latitude, lo = l.coordinate.longitude
        if acc < 0 || acc > 60 { return nil }
        if !on {
            let q = find(la, lo, 0, 150); was = t
            if q.d > 35 + min(acc, 15) { cand = nil; prev = nil; line0 = nil; return nil }
            if q.at < Self.start { line0 = nil } else if let p = prev, p.at < Self.start { line0 = p.t + (t - p.t) * (Self.start - p.at) / (q.at - p.at) }
            prev = (q.at, t)
            guard let c = cand, q.at >= c.at - 5, !(v >= 0 && v < 1.5), t - c.t <= 15000 else { cand = (q.at, t); return nil }
            if q.at - c.at < 15 || q.at < Self.start { return nil }
            on = true; at = q.at; t0 = line0.map { $0 - time(Self.start) } ?? c.t - time(c.at); off = 0; lead = 0; d = 0; said = t; shown = 0
            k = marks.firstIndex { $0 > at } ?? marks.count
            return Event(what: "go", d: 0)
        }
        if dt > 120000 || t - t0 > 3 * dur + 600000 { return quit("lost") }
        was = t
        let q = find(la, lo, at - 60, at + max(80, dt * 0.045))
        if q.d > 45 + min(acc, 20) { if off == 0 { off = t }; return t - off > 20000 ? quit("lost") : nil }
        off = 0; at = max(at, q.at); d = t - t0 - time(at)
        if at >= len - 20 { return quit("end") }
        var hit = false
        while k < marks.count && at >= marks[k] { k += 1; hit = true }
        let s = d < -1000 ? -1 : d > 1000 ? 1 : 0, turn = s != 0 && lead != 0 && s != lead && t - said > 8000
        if s != 0 { lead = s }
        guard hit || turn else { return nil }
        said = t
        return Event(what: hit ? "mark" : s < 0 ? "lead" : "lag", d: d)
    }
}

/// Wskazówki nawigacji: mówi, gdy telefon dojedzie do miejsca, także przy zablokowanym ekranie.
final class Guide: NSObject, AVSpeechSynthesizerDelegate {
    private struct Cue { let at: CLLocation; let r: Double; let text: String }
    private var cues: [Cue] = []
    private(set) var next = 0
    private var lang = "pl-PL"
    private let voice = AVSpeechSynthesizer()

    override init() { super.init(); voice.delegate = self }

    func set(_ list: [[String: Any]], lang l: String) {
        lang = l; next = 0
        cues = list.compactMap { c in
            guard let la = c["lat"] as? Double, let lo = c["lon"] as? Double, let t = c["s"] as? String else { return nil }
            return Cue(at: CLLocation(latitude: la, longitude: lo), r: (c["r"] as? NSNumber)?.doubleValue ?? 40, text: t)
        }
        if list.isEmpty { voice.stopSpeaking(at: .immediate) }
    }

    /// Przepuszcza najwyżej pięć pominiętych wskazówek, żeby trasa biegnąca obok niczego nie przeskoczyła.
    func move(_ l: CLLocation) {
        guard next < cues.count, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 60 else { return }
        for i in next..<min(cues.count, next + 6) where l.distance(from: cues[i].at) < cues[i].r + min(l.horizontalAccuracy, 20) {
            next = i + 1; say(cues[i].text, lang); return
        }
    }

    func say(_ text: String, _ l: String) {
        let s = AVAudioSession.sharedInstance()
        try? s.setCategory(.playback, mode: .voicePrompt, options: [.duckOthers, .interruptSpokenAudioAndMixWithOthers])
        try? s.setActive(true)
        voice.stopSpeaking(at: .word)
        let u = AVSpeechUtterance(string: text)
        u.voice = AVSpeechSynthesisVoice(language: l)
        voice.speak(u)
    }

    func speechSynthesizer(_ s: AVSpeechSynthesizer, didFinish u: AVSpeechUtterance) {
        if !s.isSpeaking { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
    }
}

/// Wysyła zaszyfrowaną pozycję znajomym co 15 s, także przy zablokowanym ekranie.
final class Beam {
    var extra: [String: Any] = [:]
    private var url: URL?
    private var uid = "", w = "", name = ""
    private var key = SymmetricKey(size: .bits128)
    private var sent = Date.distantPast
    private var task: URLSessionDataTask?

    func set(_ d: [String: Any]) {
        task?.cancel(); task = nil; url = nil; sent = .distantPast
        guard let s = d["url"] as? String, let u = URL(string: s), ["https", "http"].contains(u.scheme ?? ""),
              let k = d["key"] as? String, let raw = Data(base64Encoded: k), raw.count == 16 else { return }
        uid = d["uid"] as? String ?? ""; w = d["w"] as? String ?? ""; name = d["name"] as? String ?? ""
        key = SymmetricKey(data: raw); url = u
    }

    func send(_ l: CLLocation) {
        guard let url = url, task == nil, Date().timeIntervalSince(sent) >= 15, l.horizontalAccuracy >= 0, l.horizontalAccuracy < 100 else { return }
        let c = l.coordinate
        var o: [String: Any] = ["a": (c.latitude * 1e5).rounded() / 1e5, "o": (c.longitude * 1e5).rounded() / 1e5, "h": l.altitude.rounded(),
                                "v": (max(0, l.speed) * 10).rounded() / 10, "t": (l.timestamp.timeIntervalSince1970 * 1000).rounded(), "n": name]
        for k in ["s", "u", "z", "f"] { if let v = extra[k] { o[k] = v } }
        guard let plain = try? JSONSerialization.data(withJSONObject: o), let box = try? AES.GCM.seal(plain, using: key).combined else { return }
        let d = box.base64EncodedString().replacingOccurrences(of: "+", with: "-").replacingOccurrences(of: "/", with: "_").replacingOccurrences(of: "=", with: "")
        let now = [".sv": "timestamp"]
        let body: [String: Any] = ["w/" + uid: ["k": w, "t": now] as [String: Any], "p/" + uid: ["d": d, "t": now] as [String: Any]]
        var r = URLRequest(url: url, timeoutInterval: 12)
        r.httpMethod = "PATCH"; r.httpBody = try? JSONSerialization.data(withJSONObject: body)
        sent = Date()
        let t = URLSession.shared.dataTask(with: r) { [weak self] _, _, _ in DispatchQueue.main.async { self?.task = nil } }
        task = t; t.resume()
    }
}

/// Aparat czytający kod QR znajomego. Oddaje treść kodu albo nil, gdy ktoś zamknie okno.
final class Scanner: UIViewController, AVCaptureMetadataOutputObjectsDelegate {
    private let session = AVCaptureSession()
    private let queue = DispatchQueue(label: "skaner")
    private let hint: String, close: String
    private var done: CheckedContinuation<String?, Never>?
    private var preview: AVCaptureVideoPreviewLayer?

    init(hint: String, close: String) { self.hint = hint; self.close = close; super.init(nibName: nil, bundle: nil) }
    required init?(coder: NSCoder) { return nil }
    func result() async -> String? { await withCheckedContinuation { done = $0 } }
    private func finish(_ s: String?) { done?.resume(returning: s); done = nil }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        let out = AVCaptureMetadataOutput()
        if let c = AVCaptureDevice.default(for: .video), let i = try? AVCaptureDeviceInput(device: c), session.canAddInput(i), session.canAddOutput(out) {
            session.addInput(i); session.addOutput(out)
            out.setMetadataObjectsDelegate(self, queue: .main)
            if out.availableMetadataObjectTypes.contains(.qr) { out.metadataObjectTypes = [.qr] }
            let p = AVCaptureVideoPreviewLayer(session: session)
            p.videoGravity = .resizeAspectFill; view.layer.addSublayer(p); preview = p
            queue.async { [session] in session.startRunning() }
        }
        let l = UILabel(), b = UIButton(type: .system)
        l.text = hint; l.textColor = .white; l.numberOfLines = 0; l.textAlignment = .center; l.font = .preferredFont(forTextStyle: .headline)
        b.setTitle(close, for: .normal); b.setTitleColor(.black, for: .normal); b.titleLabel?.font = .preferredFont(forTextStyle: .headline)
        b.backgroundColor = .white; b.layer.cornerRadius = 25
        b.addAction(UIAction { [weak self] _ in self?.dismiss(animated: true) }, for: .touchUpInside)
        for v in [l, b] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            l.topAnchor.constraint(equalTo: g.topAnchor, constant: 28), l.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 24), l.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -24),
            b.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -24), b.centerXAnchor.constraint(equalTo: g.centerXAnchor), b.widthAnchor.constraint(equalToConstant: 180), b.heightAnchor.constraint(equalToConstant: 50)
        ])
    }
    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); preview?.frame = view.bounds }
    override func viewDidDisappear(_ animated: Bool) { super.viewDidDisappear(animated); queue.async { [session] in session.stopRunning() }; finish(nil) }
    func metadataOutput(_ o: AVCaptureMetadataOutput, didOutput a: [AVMetadataObject], from c: AVCaptureConnection) {
        guard done != nil, let s = (a.first as? AVMetadataMachineReadableCodeObject)?.stringValue else { return }
        UIImpactFeedbackGenerator(style: .medium).impactOccurred()
        finish(s); dismiss(animated: true)
    }
}

/// Zdjęcia z dnia: tylko te z zapisanym miejscem przy śladzie. Obrazki z wiadomości i zrzuty ekranu odpadają.
enum Gallery {
    static func find(_ d: [String: Any]) async -> [String: Any] {
        let none: [[String: Any]] = []
        var s = PHPhotoLibrary.authorizationStatus(for: .readWrite)
        if s == .notDetermined, d["ask"] as? Bool ?? true { s = await PHPhotoLibrary.requestAuthorization(for: .readWrite) }
        guard s == .authorized || s == .limited else { return ["status": s == .notDetermined ? "ask" : "denied", "list": none] }
        let n = { (k: String) in (d[k] as? NSNumber)?.doubleValue ?? 0 }
        let track = (d["track"] as? [[Double]] ?? []).filter { $0.count == 2 }.map { CLLocation(latitude: $0[0], longitude: $0[1]) }
        let o = PHFetchOptions()
        o.predicate = NSPredicate(format: "creationDate >= %@ AND creationDate <= %@", Date(timeIntervalSince1970: n("from") / 1000) as NSDate, Date(timeIntervalSince1970: n("to") / 1000) as NSDate)
        o.sortDescriptors = [NSSortDescriptor(key: "creationDate", ascending: true)]
        var out: [[String: Any]] = []
        PHAsset.fetchAssets(with: .image, options: o).enumerateObjects { a, _, stop in
            guard !a.mediaSubtypes.contains(.photoScreenshot), let l = a.location, let t = a.creationDate,
                  track.contains(where: { $0.distance(from: l) < n("far") }) else { return }
            out.append(["id": a.localIdentifier, "t": (t.timeIntervalSince1970 * 1000).rounded(), "lat": l.coordinate.latitude, "lon": l.coordinate.longitude])
            if out.count >= 60 { stop.pointee = true }
        }
        return ["status": "ok", "list": out]
    }

    static func load(_ id: String, side: Double) async -> String? {
        guard let a = PHAsset.fetchAssets(withLocalIdentifiers: [id], options: nil).firstObject else { return nil }
        let o = PHImageRequestOptions()
        o.deliveryMode = .highQualityFormat; o.resizeMode = .exact; o.isNetworkAccessAllowed = true
        return await withCheckedContinuation { done in
            PHImageManager.default().requestImage(for: a, targetSize: CGSize(width: side, height: side), contentMode: .aspectFit, options: o) { i, _ in
                done.resume(returning: i?.jpegData(compressionQuality: 0.85)?.base64EncodedString())
            }
        }
    }
}

/// Podaje pliki aplikacji spod adresu arlberg://app/
final class Files: NSObject, WKURLSchemeHandler {
    private let types = ["html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "png": "image/png",
                         "json": "application/json", "geojson": "application/json", "woff2": "font/woff2"]
    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
        let f = root.appendingPathComponent(url.path == "/" || url.path.isEmpty ? "index.html" : url.path).standardizedFileURL
        var data: Data?
        if f.path.hasPrefix(root.path + "/") { data = try? Data(contentsOf: f) }
        let head = ["Content-Type": types[f.pathExtension] ?? "application/octet-stream", "Content-Length": "\(data?.count ?? 0)", "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data ?? Data())
        task.didFinish()
    }
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebController: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate, ASWebAuthenticationPresentationContextProviding, MFMessageComposeViewControllerDelegate {
    private var signIn: ASWebAuthenticationSession?
    func presentationAnchor(for s: ASWebAuthenticationSession) -> ASPresentationAnchor { view.window ?? ASPresentationAnchor() }
    /// Google nie pozwala logować się w oknie aplikacji, więc otwieramy systemowe okno przeglądarki.
    private func google(_ url: URL) async -> String? {
        await withCheckedContinuation { done in
            let s = ASWebAuthenticationSession(url: url, callbackURLScheme: "arlberg-login") { back, _ in done.resume(returning: back?.absoluteString) }
            s.presentationContextProvider = self
            signIn = s
            if !s.start() { signIn = nil }
        }
    }

    var link: String?
    private let recorder = Recorder()
    private var web: WKWebView!
    func open(_ s: String) {
        link = s
        web?.evaluateJavaScript("dispatchEvent(new Event('arlberg-link'))", completionHandler: nil)
    }
    func messageComposeViewController(_ c: MFMessageComposeViewController, didFinishWith r: MessageComposeResult) { c.dismiss(animated: true) }
    private var dark = false
    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Files(), forURLScheme: "arlberg")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "arlberg")
        #if DEBUG && targetEnvironment(simulator)
        // Sterownik grafiki symulatora (MTLSimDriver) wywraca się przy rysowaniu mapy, więc w teście mapa nic nie rysuje.
        if ProcessInfo.processInfo.arguments.contains("-autotest") {
            c.userContentController.addUserScript(WKUserScript(source: "globalThis.__err = []; globalThis.__tick = 0; addEventListener('error', e => __err.push(e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno), true); addEventListener('unhandledrejection', e => __err.push('obietnica: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason))); setInterval(() => __tick++, 1000); for (const g of [globalThis.WebGLRenderingContext, globalThis.WebGL2RenderingContext]) if (g) for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) if (k in g.prototype) g.prototype[k] = () => {};", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        }
        #endif
        web = WKWebView(frame: view.bounds, configuration: c)
        web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.navigationDelegate = self; web.uiDelegate = self
        view.backgroundColor = UIColor(red: 0.953, green: 0.969, blue: 0.98, alpha: 1)
        view.addSubview(web)
        load()
        #if DEBUG
        autotest()
        #endif
    }
    private func load() { web.load(URLRequest(url: URL(string: "arlberg://app/index.html")!)) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) {
        #if DEBUG
        let f = Recorder.dir.appendingPathComponent("ubite.txt"), old = (try? String(contentsOf: f, encoding: .utf8)) ?? ""
        try? (old + "\(Date()) stan \(UIApplication.shared.applicationState.rawValue)\n").write(to: f, atomically: true, encoding: .utf8)
        #endif
        load()
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
        guard m.frameInfo.isMainFrame, let d = m.body as? [String: Any], let cmd = d["cmd"] as? String else { return (nil, "zły format") }
        let id = d["id"] as? String ?? ""
        switch cmd {
        case "start": recorder.start(id); return (true, nil)
        case "stop": recorder.stop(); return (true, nil)
        case "state":
            let state: [String: Any] = ["id": recorder.id, "on": recorder.on]
            return (state, nil)
        case "pull": return (recorder.pull(id, after: (d["after"] as? NSNumber)?.doubleValue ?? 0), nil)
        case "live": recorder.beam.set(d); return (true, nil)
        case "act": if #available(iOS 16.2, *) { recorder.island.set(d) }; return (true, nil)
        case "cues": recorder.guide.set(d["list"] as? [[String: Any]] ?? [], lang: d["lang"] as? String ?? "pl-PL"); return (true, nil)
        case "say": recorder.guide.say(d["text"] as? String ?? "", d["lang"] as? String ?? "pl-PL"); return (true, nil)
        case "photos": return (await Gallery.find(d), nil)
        case "photo": return (await Gallery.load(id, side: (d["side"] as? NSNumber)?.doubleValue ?? 1600), nil)
        case "google":
            guard let s = d["url"] as? String, let u = URL(string: s), u.host == "accounts.google.com" else { return (nil, "adres") }
            return (await google(u) ?? "", nil)
        case "icon":
            let name = (d["name"] as? String).flatMap { $0.isEmpty ? nil : $0 }
            do { try await UIApplication.shared.setAlternateIconName(name) } catch { return (nil, error.localizedDescription) }
            return (true, nil)
        case "liveStats": recorder.beam.extra = d["x"] as? [String: Any] ?? [:]; return (true, nil)
        case "awake": UIApplication.shared.isIdleTimerDisabled = d["on"] as? Bool ?? false; return (true, nil)
        case "haptic": UIImpactFeedbackGenerator(style: .light).impactOccurred(); return (true, nil)
        case "theme":
            dark = d["dark"] as? Bool ?? false
            view.backgroundColor = dark ? UIColor(red: 0.063, green: 0.094, blue: 0.122, alpha: 1) : UIColor(red: 0.933, green: 0.957, blue: 0.973, alpha: 1)
            setNeedsStatusBarAppearanceUpdate()
            return (true, nil)
        case "ghost": recorder.ghost.set(d); return (true, nil)
        case "link": defer { link = nil }; return (link, nil)
        case "sms":
            guard MFMessageComposeViewController.canSendText(), let text = d["text"] as? String else { return (false, nil) }
            let m = MFMessageComposeViewController()
            m.body = text; m.messageComposeDelegate = self
            present(m, animated: true, completion: nil)
            return (true, nil)
        case "scan":
            guard await AVCaptureDevice.requestAccess(for: .video) else { return ("denied", nil) }
            let s = Scanner(hint: d["hint"] as? String ?? "", close: d["close"] as? String ?? "OK")
            present(s, animated: true, completion: nil)
            return (await s.result(), nil)
        case "share":
            if let text = d["text"] as? String { present(sheet([URL(string: text) ?? text]), animated: true, completion: nil); return (true, nil) }
            let name = URL(fileURLWithPath: d["name"] as? String ?? "slad.gpx").lastPathComponent
            let f = FileManager.default.temporaryDirectory.appendingPathComponent(name)
            guard let b = d["b64"] as? String, let bytes = Data(base64Encoded: b) else { return (nil, "plik") }
            do { try bytes.write(to: f, options: .atomic) } catch { return (nil, "zapis") }
            present(sheet([f]), animated: true, completion: nil)
            return (true, nil)
        default: return (nil, "nieznane polecenie")
        }
    }

    private func sheet(_ items: [Any]) -> UIActivityViewController {
        let s = UIActivityViewController(activityItems: items, applicationActivities: nil)
        s.popoverPresentationController?.sourceView = view
        s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
        return s
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let u = a.request.url, let scheme = u.scheme, !["arlberg", "about", "blob"].contains(scheme) else { return .allow }
        if ["tel", "https"].contains(scheme) { UIApplication.shared.open(u, options: [:], completionHandler: nil) }
        return .cancel
    }

    #if DEBUG
    /// Test w symulatorze: sam zaczyna nagrywanie i zapisuje, co widać na ekranie.
    private func autotest() {
        guard ProcessInfo.processInfo.arguments.contains("-autotest") else { return }
        Task { @MainActor in
            var clicked = false, ready = false, iconed = false
            let args = ProcessInfo.processInfo.arguments
            let js = "document.querySelector('main').innerText.replace(/\\s+/g,' ')+' | '+document.querySelector('#toast').textContent+' | '+document.querySelector('#msgBody').innerText+' | strona wczytana '+Math.round(performance.now()/1000)+' s temu | szyfrowanie: '+!!(globalThis.crypto&&crypto.subtle)+' | zegar: '+(globalThis.__tick??'-')+' | błędy strony: '+JSON.stringify((globalThis.__err??[]).slice(0,4)).slice(0,600)"
            while true {
                var text = ""
                do { let r: Any? = try await web.evaluateJavaScript(js); text = String(describing: r ?? "brak") } catch { text = "błąd: \(error)" }
                if !ready, let i = args.firstIndex(of: "-beam"), args.count > i + 3 {
                    let id = args[i + 1], w = args[i + 2], key = args[i + 3]
                    let tor = args.firstIndex(of: "-duch").flatMap { args.count > $0 + 1 ? args[$0 + 1] : nil } ?? ""
                    let r = try? await web.evaluateJavaScript("""
                    (() => { if (globalThis.testReady) return true; if (globalThis.testAsked) return false; globalThis.testAsked = true;
                      const s = document.createElement('script'); s.type = 'module';
                      s.textContent = `import * as p from '/js/friends.js'; const me = await p.identity(); Object.assign(p.state(), { me: { ...me, id: '\(id)', w: '\(w)', key: '\(key)' }, live: true }); p.rename('Test'); const tor = '\(tor)'.split(' ').filter(Boolean).map(x => x.split(',').map(Number)); if (tor.length > 1) { const d = await import('/js/ghost.js'); d.arm({ pts: tor, name: 'Test', who: 'Test' }); } globalThis.testReady = true;`;
                      document.head.append(s); return false; })()
                    """)
                    ready = (r as? Bool) ?? false
                }
                if clicked, recorder.on, !iconed, let i = args.firstIndex(of: "-icon"), args.count > i + 1 {
                    iconed = true; let name = args[i + 1]
                    recorder.guide.set([["lat": 47.1, "lon": 10.2, "s": "test"]], lang: "pl-PL"); recorder.guide.say("test", "pl-PL")
                    UIApplication.shared.setAlternateIconName(name) { e in try? "ikona: \(e.map { String(describing: $0) } ?? "ok")".write(to: Recorder.dir.appendingPathComponent("ikona.txt"), atomically: true, encoding: .utf8) }
                    try? "ikona: wysłana \(UIApplication.shared.supportsAlternateIcons)".write(to: Recorder.dir.appendingPathComponent("ikona.txt"), atomically: true, encoding: .utf8)
                }
                if ready, !clicked {
                    let r = try? await web.evaluateJavaScript("(b=>b?(b.click(),true):false)(document.querySelector('[data-a=start]:not([disabled])'))")
                    clicked = (r as? Bool) ?? false
                }
                if #available(iOS 16.2, *) { text += " | wyspa: \(Activity<Ride>.activities.count) \(Activity<Ride>.activities.first.map { "\($0.content.state.fast($0.content.state.speed)) \($0.content.state.way) \($0.content.state.fast($0.content.state.max))" } ?? "-")" }
                try? text.write(to: Recorder.dir.appendingPathComponent("ekran.txt"), atomically: true, encoding: .utf8)
                try? await Task.sleep(nanoseconds: 2_000_000_000)
            }
        }
    }
    #endif
}
