import SwiftUI

/// Support, privacy, AI disclosure. Real support email with a 48-hour reply promise (complaint #4 in the brief).
struct SettingsView: View {
    @Environment(APIClient.self) private var api
    var body: some View {
        List {
            Section("Help") {
                Link("Email support (we reply within 48 hours)", destination: URL(string: "mailto:\(api.config.supportEmail)")!)
            }
            Section("Privacy") {
                Link("Privacy policy", destination: api.config.privacyURL)
                Text("Your photos are deleted 30 days after upload. Portraits are AI-generated.").font(.footnote)
                Link("Ask us to delete everything now", destination: URL(string: "mailto:\(api.config.supportEmail)?subject=Delete%20my%20data")!)
            }
        }
        .navigationTitle("Settings")
    }
}
