import SwiftUI

// The ONLY app-specific file besides the views' copy and the asset catalogue.
// For the next weekend app: copy AppKit/, write a new config + presets rows, new icon and copy.
extension AppConfig {
    static let caughtPawHanded = AppConfig(
        appId: "caught_paw_handed",
        displayName: "Caught Paw Handed",
        apiBaseURL: URL(string: "https://REPLACE-ME.vercel.app")!,
        supabaseURL: URL(string: "https://REPLACE-ME.supabase.co")!,
        supabaseAnonKey: "REPLACE-ME-publishable-key",
        productIDs: ["cph.unlock.1", "cph.unlock.3", "cph.unlock.6"],
        brandTag: "@caughtpawhanded",
        supportEmail: "REPLACE-ME",
        privacyURL: URL(string: "https://REPLACE-ME/privacy")!
    )
}

@main
struct CaughtPawHandedApp: App {
    @State private var api: APIClient
    @State private var store: StoreManager
    @AppStorage("onboarded") private var onboarded = false

    init() {
        let api = APIClient(config: .caughtPawHanded)
        _api = State(initialValue: api)
        _store = State(initialValue: StoreManager(api: api))
    }

    var body: some Scene {
        WindowGroup {
            Group {
                if onboarded { HomeView() } else { OnboardingView { onboarded = true } }
            }
            .environment(api).environment(store)
            .task { try? await api.signIn(); await api.refreshCredits(); await store.load() }
            .tint(.orange)
        }
    }
}
