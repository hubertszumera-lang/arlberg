import CoreLocation
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let w = UIWindow(frame: UIScreen.main.bounds)
        w.rootViewController = WebController()
        w.overrideUserInterfaceStyle = .light
        w.makeKeyAndVisible()
        window = w
        return true
    }
}

/// Zbiera GPS także przy zablokowanym ekranie. Każdy punkt trafia od razu do pliku,
/// więc przeżyje zamknięcie widoku. Punkt: [t ms, lat, lon, dokładność, prędkość, wysokość]
final class Recorder: NSObject, CLLocationManagerDelegate {
    private let manager = CLLocationManager()
    private var points: [[Double]] = []
    private var file: FileHandle?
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
        guard day == id else { return ["status": status, "points": [], "more": false] }
        var a = 0, b = points.count
        while a < b { let m = (a + b) / 2; if points[m][0] > after { b = m } else { a = m + 1 } }
        let end = min(points.count, a + 3000)
        return ["status": status, "points": Array(points[a..<end]), "more": end < points.count]
    }

    func locationManagerDidChangeAuthorization(_ m: CLLocationManager) { run() }
    func locationManager(_ m: CLLocationManager, didFailWithError e: Error) {}
    func locationManager(_ m: CLLocationManager, didUpdateLocations ls: [CLLocation]) {
        guard on else { return }
        var out = ""
        for l in ls where l.horizontalAccuracy >= 0 && l.timestamp > startedAt.addingTimeInterval(-3) {
            let t = (l.timestamp.timeIntervalSince1970 * 1000).rounded()
            if let last = points.last, t <= last[0] { continue }
            let p = [t, l.coordinate.latitude, l.coordinate.longitude, l.horizontalAccuracy, l.speed, l.altitude]
            points.append(p)
            out += "[" + p.map { String($0) }.joined(separator: ",") + "]\n"
        }
        if id.isEmpty { if points.count > 60 { points.removeFirst(points.count - 60) }; return }
        if !out.isEmpty { try? file?.write(contentsOf: Data(out.utf8)) }
    }
}

/// Podaje pliki aplikacji spod adresu arlberg://app/
final class Files: NSObject, WKURLSchemeHandler {
    private let types = ["html": "text/html", "js": "text/javascript", "mjs": "text/javascript", "css": "text/css", "png": "image/png",
                         "json": "application/json", "geojson": "application/json", "woff2": "font/woff2"]
    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!, root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
        let f = root.appendingPathComponent(url.path == "/" || url.path.isEmpty ? "index.html" : url.path).standardizedFileURL
        let data = f.path.hasPrefix(root.path + "/") ? try? Data(contentsOf: f) : nil
        let head = ["Content-Type": types[f.pathExtension] ?? "application/octet-stream", "Content-Length": "\(data?.count ?? 0)", "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: data == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data ?? Data())
        task.didFinish()
    }
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebController: UIViewController, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate {
    private let recorder = Recorder()
    private var web: WKWebView!
    override var preferredStatusBarStyle: UIStatusBarStyle { .darkContent }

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

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler reply: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.isMainFrame, let d = m.body as? [String: Any], let cmd = d["cmd"] as? String else { return reply(nil, "zły format") }
        let id = d["id"] as? String ?? ""
        switch cmd {
        case "start": recorder.start(id); reply(true, nil)
        case "stop": recorder.stop(); reply(true, nil)
        case "state": reply(["id": recorder.id, "on": recorder.on], nil)
        case "pull": reply(recorder.pull(id, after: (d["after"] as? NSNumber)?.doubleValue ?? 0), nil)
        case "share":
            let name = URL(fileURLWithPath: d["name"] as? String ?? "slad.gpx").lastPathComponent
            let f = FileManager.default.temporaryDirectory.appendingPathComponent(name)
            do { try (d["text"] as? String ?? "").write(to: f, atomically: true, encoding: .utf8) } catch { return reply(nil, "zapis") }
            let s = UIActivityViewController(activityItems: [f], applicationActivities: nil)
            s.popoverPresentationController?.sourceView = view
            s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
            present(s, animated: true); reply(true, nil)
        default: reply(nil, "nieznane polecenie")
        }
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler done: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let u = a.request.url, u.scheme != "arlberg", u.scheme != "about", u.scheme != "blob" else { return done(.allow) }
        if ["tel", "https"].contains(u.scheme ?? "") { UIApplication.shared.open(u) }
        done(.cancel)
    }

    #if DEBUG
    /// Test w symulatorze: sam zaczyna nagrywanie i zapisuje, co widać na ekranie.
    private func autotest() {
        guard ProcessInfo.processInfo.arguments.contains("-autotest") else { return }
        DispatchQueue.main.asyncAfter(deadline: .now() + 8) { [self] in web.evaluateJavaScript("document.querySelector('[data-a=start]')?.click()") }
        Timer.scheduledTimer(withTimeInterval: 2, repeats: true) { [self] _ in
            let js = "document.querySelector('main').innerText.replace(/\\s+/g,' ')+' | '+document.querySelector('#toast').textContent+' | '+document.querySelector('#msgBody').innerText"
            web.evaluateJavaScript(js) { r, e in
                try? "\(r ?? e ?? "brak")".write(to: Recorder.dir.appendingPathComponent("ekran.txt"), atomically: true, encoding: .utf8)
            }
        }
        web.configuration.userContentController.addUserScript(WKUserScript(source: "addEventListener('error',e=>console.log(e.message))", injectionTime: .atDocumentStart, forMainFrameOnly: true))
    }
    #endif
}
