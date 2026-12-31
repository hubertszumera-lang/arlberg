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
    private var islandBox: Any?
    @available(iOS 16.2, *) var island: Island { if let i = islandBox as? Island { return i }; let i = Island(); islandBox = i; return i }
    private(set) var id = ""
    private(set) var on = false
    private var startedAt = Date()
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
        if let l = ls.last { guide.move(l); if #available(iOS 16.2, *) { island.move(l) } }
        var out = ""
        for l in ls where l.horizontalAccuracy >= 0 && l.timestamp > startedAt.addingTimeInterval(-3) {
            let t = (l.timestamp.timeIntervalSince1970 * 1000).rounded()
            if let last = points.last, t <= last[0] { continue }
            let p = [t, l.coordinate.latitude, l.coordinate.longitude, l.horizontalAccuracy, l.speed, l.altitude]
            points.append(p)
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

    func move(_ l: CLLocation) {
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
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { load() }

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
            let js = "document.querySelector('main').innerText.replace(/\\s+/g,' ')+' | '+document.querySelector('#toast').textContent+' | '+document.querySelector('#msgBody').innerText+' | strona wczytana '+Math.round(performance.now()/1000)+' s temu | szyfrowanie: '+!!(globalThis.crypto&&crypto.subtle)"
            while true {
                var text = ""
                do { let r: Any? = try await web.evaluateJavaScript(js); text = String(describing: r ?? "brak") } catch { text = "błąd: \(error)" }
                if !ready, let i = args.firstIndex(of: "-beam"), args.count > i + 3 {
                    let id = args[i + 1], w = args[i + 2], key = args[i + 3]
                    let r = try? await web.evaluateJavaScript("""
                    (() => { if (globalThis.testReady) return true; if (globalThis.testAsked) return false; globalThis.testAsked = true;
                      const s = document.createElement('script'); s.type = 'module';
                      s.textContent = `import * as p from '/js/friends.js'; const me = await p.identity(); Object.assign(p.state(), { me: { ...me, id: '\(id)', w: '\(w)', key: '\(key)' }, live: true }); p.rename('Test'); globalThis.testReady = true;`;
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
