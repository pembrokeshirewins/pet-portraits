import SwiftUI
import StoreKit

/// Screens 6-8: generating -> watermarked preview + paywall -> unlocked result with save/share/redo.
struct JobView: View {
    let jobId: UUID
    @Environment(APIClient.self) private var api
    @Environment(StoreManager.self) private var store
    @State private var job: Job?
    @State private var selected = 0
    @State private var buying = false
    @State private var message: String?

    var body: some View {
        ScrollView {
            VStack(spacing: 16) {
                if let job {
                    if job.isWorking {
                        ProgressView().controlSize(.large).padding(.top, 80)
                        Text(job.statusLine).font(.headline)
                        Text("Usually 40–90 seconds. You can leave this screen.").font(.footnote).foregroundStyle(.secondary)
                    } else if job.status == .ready {
                        result(job)
                    } else {
                        ContentUnavailableView("No portrait this time", systemImage: "pawprint", description: Text(job.statusLine))
                    }
                } else { ProgressView().padding(.top, 80) }
                if let message { Text(message).font(.footnote).foregroundStyle(.secondary) }
            }.padding()
        }
        .navigationTitle(job?.preset?.title ?? "")
        .task { await poll() }
    }

    @ViewBuilder private func result(_ job: Job) -> some View {
        let outs = job.outputs
        TabView(selection: $selected) {
            ForEach(Array(outs.enumerated()), id: \.offset) { i, o in
                AsyncImage(url: job.unlocked ? (o.fullUrl ?? o.previewUrl) : o.previewUrl) { $0.resizable().scaledToFit() } placeholder: { ProgressView() }
                    .tag(i)
            }
        }
        .tabViewStyle(.page).frame(height: 480)

        if job.unlocked {
            Button("Save to Photos") { Task { await save(job) } }.buttonStyle(.borderedProminent).controlSize(.large)
            Button("Share (Stories format)") { Task { await share(job, .story) } }.buttonStyle(.bordered)
            Button("Share (feed format)") { Task { await share(job, .feed) } }.buttonStyle(.bordered)
            if job.redos_left > 0 {
                Button("Not my dog? Redo free") { Task { try? await api.redo(job.id); await poll() } }.font(.footnote)
            }
        } else {
            paywall(job)
        }
    }

    /// Paywall only after the free preview. Plain one-off packs, no subscription, no hidden coins.
    @ViewBuilder private func paywall(_ job: Job) -> some View {
        VStack(spacing: 10) {
            Text("Unlock the full-resolution portrait").font(.headline)
            Text("No watermark • Stories and feed formats • 1 free redo if it's not your dog").font(.footnote).multilineTextAlignment(.center)
            if api.credits > 0 {
                Button("Use 1 credit") { Task { try? await api.unlock(job.id); await api.refreshCredits(); await poll() } }
                    .buttonStyle(.borderedProminent)
            }
            ForEach(store.products) { p in
                Button { Task { await buy(p, job) } } label: {
                    HStack { Text(p.displayName); Spacer(); Text(p.displayPrice).bold() }.frame(maxWidth: .infinity)
                }
                .buttonStyle(.bordered).disabled(buying)
            }
            Text("Credits never expire. Each extra credit makes a new portrait with 2 versions to choose from.")
                .font(.caption2).foregroundStyle(.secondary)
        }
        .padding().background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16))
    }

    private func buy(_ p: Product, _ job: Job) async {
        buying = true; defer { buying = false }
        do {
            if try await store.buy(p) { try await api.unlock(job.id); await api.refreshCredits(); await poll() }
        } catch { message = error.localizedDescription }
    }

    private func poll() async {
        while !Task.isCancelled {
            if let j = try? await api.job(jobId) { job = j; if !j.isWorking { return } }
            try? await Task.sleep(for: .seconds(3))
        }
    }

    private func currentImage(_ job: Job) async -> UIImage? {
        guard job.outputs.indices.contains(selected), let url = job.outputs[selected].fullUrl,
              let (data, _) = try? await URLSession.shared.data(from: url) else { return nil }
        return UIImage(data: data)
    }

    private func save(_ job: Job) async {
        guard let img = await currentImage(job) else { return }
        UIImageWriteToSavedPhotosAlbum(img, nil, nil, nil)   // needs NSPhotoLibraryAddUsageDescription
        message = "Saved to Photos."
    }

    private func share(_ job: Job, _ format: ShareFormat) async {
        guard let img = await currentImage(job),
              let card = ShareCard.render(ShareCard(image: img, title: job.preset?.title ?? "", caption: job.preset?.caption,
                                                    petName: job.pet_name, brandTag: api.config.brandTag, format: format))
        else { return }
        let vc = UIActivityViewController(activityItems: [card], applicationActivities: nil)
        UIApplication.shared.connectedScenes.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first?
            .rootViewController?.topmost.present(vc, animated: true)
    }
}

extension UIViewController { var topmost: UIViewController { presentedViewController?.topmost ?? self } }
