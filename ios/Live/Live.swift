import ActivityKit
import SwiftUI
import WidgetKit

private let tint = Color(red: 0.18, green: 0.78, blue: 0.53)

private struct Big: View {
    let n: String, unit: String, label: String
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .firstTextBaseline, spacing: 3) {
                Text(n).font(.system(size: 26, weight: .bold, design: .rounded)).monospacedDigit()
                Text(unit).font(.caption).foregroundColor(.secondary)
            }.lineLimit(1).minimumScaleFactor(0.6)
            Text(label).font(.caption2).foregroundColor(.secondary).lineLimit(1)
        }
    }
}

private struct Now: View {
    let s: Ride.ContentState, pause: String, size: CGFloat
    var body: some View {
        if s.paused { Text(pause).font(.system(size: size * 0.5, weight: .bold)) } else {
            HStack(alignment: .firstTextBaseline, spacing: 3) {
                Text(s.fast(s.speed)).font(.system(size: size, weight: .heavy, design: .rounded)).monospacedDigit()
                Text(s.unit).font(.system(size: size * 0.32, weight: .semibold)).foregroundColor(.secondary)
            }.lineLimit(1).minimumScaleFactor(0.6)
        }
    }
}

struct RideLive: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: Ride.self) { c in
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("\(c.attributes.icon) \(c.attributes.title)").font(.subheadline.weight(.semibold))
                    Spacer()
                    if let r = c.state.race { Text(r).font(.subheadline.weight(.bold)).monospacedDigit().foregroundColor(tint) }
                    Text(c.attributes.start, style: .timer).font(.subheadline).monospacedDigit().multilineTextAlignment(.trailing).frame(maxWidth: 90)
                }
                HStack(alignment: .bottom) {
                    Now(s: c.state, pause: c.attributes.pauseLabel, size: 50)
                    Spacer(minLength: 12)
                    Big(n: c.state.way, unit: c.state.wayUnit, label: c.attributes.distLabel)
                    Spacer(minLength: 12)
                    Big(n: c.state.fast(c.state.max), unit: c.state.unit, label: c.attributes.maxLabel)
                }
            }
            .padding(16)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Big(n: c.state.way, unit: c.state.wayUnit, label: c.attributes.distLabel).padding(.leading, 6)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Big(n: c.state.fast(c.state.max), unit: c.state.unit, label: c.attributes.maxLabel).padding(.trailing, 6)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(alignment: .bottom) {
                        Now(s: c.state, pause: c.attributes.pauseLabel, size: 44).foregroundColor(tint)
                        Spacer()
                        VStack(alignment: .trailing, spacing: 0) {
                            Text(c.state.race ?? "\(c.state.extra) \(c.state.extraLabel)").font(.subheadline.weight(.semibold)).monospacedDigit()
                            Text("\(c.attributes.icon) \(c.attributes.title)").font(.caption).foregroundColor(.secondary)
                        }
                    }.padding(.horizontal, 6)
                }
            } compactLeading: {
                Text(c.attributes.icon)
            } compactTrailing: {
                Text(c.state.paused ? "II" : c.state.race ?? "\(c.state.fast(c.state.speed)) \(c.state.unit)").font(.system(size: 14, weight: .bold, design: .rounded)).monospacedDigit().foregroundColor(tint)
            } minimal: {
                Text(c.state.paused ? "II" : c.state.fast(c.state.speed)).font(.system(size: 14, weight: .bold, design: .rounded)).monospacedDigit().foregroundColor(tint)
            }
            .keylineTint(tint)
        }
    }
}

@main
struct LiveBundle: WidgetBundle {
    var body: some Widget { RideLive() }
}
