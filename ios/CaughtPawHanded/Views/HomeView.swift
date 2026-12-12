import SwiftUI

/// Home: big "New portrait" button, then the case files (history), then settings.
struct HomeView: View {
    @Environment(APIClient.self) private var api
    @State private var creating = false
    @State private var history: [HistoryItem] = []

    struct HistoryItem: Decodable, Identifiable {
        struct P: Decodable { let title: String }
        let id: UUID; let status: JobStatus; let unlocked: Bool; let preset: P?
    }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    Button { creating = true } label: {
                        Label("New portrait", systemImage: "pawprint.fill").font(.title3.bold())
                    }
                    if api.credits > 0 { Text("\(api.credits) portrait credit\(api.credits == 1 ? "" : "s") left").foregroundStyle(.secondary) }
                }
                if !history.isEmpty {
                    Section("Case files") {
                        ForEach(history) { h in
                            NavigationLink(value: h.id) {
                                HStack { Text(h.preset?.title ?? "Portrait"); Spacer(); if !h.unlocked { Text("Preview").foregroundStyle(.secondary) } }
                            }
                        }
                    }
                }
            }
            .navigationTitle("Caught Paw Handed")
            .navigationDestination(for: UUID.self) { JobView(jobId: $0) }
            .toolbar { NavigationLink { SettingsView() } label: { Image(systemName: "gearshape") } }
            .fullScreenCover(isPresented: $creating, onDismiss: { Task { await load() } }) { CreateFlowView() }
            .task { await load() }
            .refreshable { await load() }
        }
    }

    private func load() async {
        // History comes straight from Supabase (RLS: own rows only).
        history = (try? await api.supabase.from("jobs").select("id, status, unlocked, preset:presets(title)")
            .eq("app_id", value: api.config.appId).order("created_at", ascending: false).limit(50).execute().value) ?? []
        await api.refreshCredits()
    }
}
