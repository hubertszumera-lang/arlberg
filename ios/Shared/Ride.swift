import ActivityKit
import Foundation

/// Dane aktywności na żywo: ekran blokady, Dynamic Island i Apple Watch.
struct Ride: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var speed: Double // m/s, ujemna: brak
        var dist: Double
        var max: Double
        var extra: String
        var extraLabel: String
        var paused: Bool
        var mi: Bool
        var race: String? // wyścig z duchem
    }
    var title: String
    var icon: String
    var start: Date
    var distLabel: String
    var maxLabel: String
    var pauseLabel: String
}

extension Ride.ContentState {
    var unit: String { mi ? "mph" : "km/h" }
    func fast(_ v: Double) -> String { v < 0 ? "–" : String(Int((v * (mi ? 2.236936 : 3.6)).rounded())) }
    var way: String { String(format: "%.1f", locale: .current, dist / (mi ? 1609.344 : 1000)) }
    var wayUnit: String { mi ? "mi" : "km" }
}
