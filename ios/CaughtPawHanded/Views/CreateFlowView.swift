import SwiftUI
import PhotosUI

/// Screens 2-5: pet photo -> personality -> room photo (tip depends on personality) -> consent + name.
/// Personality comes BEFORE the room photo because each gag needs a specific spot (sofa, table, kitchen…).
struct CreateFlowView: View {
    @Environment(APIClient.self) private var api
    @Environment(\.dismiss) private var dismiss
    @AppStorage("aiConsent") private var consented = false

    enum Step { case pet, preset, room, confirm }
    @State private var step: Step = .pet
    @State private var presets: [Preset] = []
    @State private var preset: Preset?
    @State private var petJPEG: Data?
    @State private var roomJPEG: Data?
    @State private var petName = ""
    @State private var busy = false
    @State private var error: String?
    @State private var jobId: UUID?

    var body: some View {
        NavigationStack {
            Group {
                switch step {
                case .pet:
                    PhotoStepView(title: "The suspect",
                                  tips: ["One dog, face clearly visible", "Good light, no filters", "Whole body if you can"],
                                  jpeg: $petJPEG) { step = .preset }
                case .preset:
                    PresetPickerView(presets: presets) { preset = $0; step = .room }
                case .room:
                    PhotoStepView(title: "The scene of the crime",
                                  tips: [preset?.photo_tip ?? "", "Close up, so the spot fills the photo", "No people in shot"],
                                  jpeg: $roomJPEG) { step = .confirm }
                case .confirm:
                    confirm
                }
            }
            .toolbar { Button("Close") { dismiss() } }
            .navigationDestination(item: $jobId) { JobView(jobId: $0) }
            .task { presets = (try? await api.presets()) ?? [] }
        }
    }

    private var confirm: some View {
        Form {
            Section("Their name (optional)") { TextField("e.g. Biscuit", text: $petName) }
            Section {
                // Apple 5.1.2(i): explicit permission before sending personal data to a third-party AI.
                Toggle(isOn: $consented) {
                    Text("I agree to send these two photos to our AI providers (Google, Anthropic) to make my portrait. Photos are deleted after 30 days and never used for advertising without asking.")
                        .font(.footnote)
                }
                Link("Privacy policy", destination: api.config.privacyURL).font(.footnote)
            }
            if let error { Text(error).foregroundStyle(.red) }
            Button(busy ? "Uploading…" : "Make my free preview") { Task { await submit() } }
                .disabled(!consented || busy)
        }
        .navigationTitle(preset?.title ?? "")
    }

    private func submit() async {
        guard let preset, let petJPEG, let roomJPEG else { return }
        busy = true; defer { busy = false }
        do {
            async let pet = api.upload(jpeg: petJPEG)
            async let room = api.upload(jpeg: roomJPEG)
            jobId = try await api.createJob(presetSlug: preset.slug, petPath: pet, roomPath: room, petName: petName.isEmpty ? nil : petName)
        } catch let e as APIError where e.isPaywall {
            error = "You've used your free preview. Buy credits on any portrait to keep going."
        } catch { self.error = error.localizedDescription }
    }
}

/// Reusable photo step: pick from library or camera, downscale to 1536px JPEG on device.
struct PhotoStepView: View {
    let title: String
    let tips: [String]
    @Binding var jpeg: Data?
    let next: () -> Void
    @State private var item: PhotosPickerItem?

    var body: some View {
        VStack(spacing: 20) {
            if let jpeg, let ui = UIImage(data: jpeg) {
                Image(uiImage: ui).resizable().scaledToFit().clipShape(RoundedRectangle(cornerRadius: 16)).frame(maxHeight: 360)
            } else {
                VStack(alignment: .leading, spacing: 8) { ForEach(tips.filter { !$0.isEmpty }, id: \.self) { Label($0, systemImage: "checkmark.circle") } }
                    .frame(maxWidth: .infinity, minHeight: 240).background(.thinMaterial, in: RoundedRectangle(cornerRadius: 16))
            }
            PhotosPicker(jpeg == nil ? "Choose photo" : "Choose a different photo", selection: $item, matching: .images)
                .buttonStyle(.bordered)
            if jpeg != nil { Button("Next", action: next).buttonStyle(.borderedProminent).controlSize(.large) }
        }
        .padding().navigationTitle(title)
        .onChange(of: item) { _, new in
            Task {
                guard let data = try? await new?.loadTransferable(type: Data.self), let ui = UIImage(data: data) else { return }
                jpeg = ui.downscaled(maxSide: 1536).jpegData(compressionQuality: 0.88)
            }
        }
    }
}

extension UIImage {
    func downscaled(maxSide: CGFloat) -> UIImage {
        let s = min(1, maxSide / max(size.width, size.height))
        let target = CGSize(width: size.width * s, height: size.height * s)
        return UIGraphicsImageRenderer(size: target).image { _ in draw(in: CGRect(origin: .zero, size: target)) }
    }
}

struct PresetPickerView: View {
    let presets: [Preset]
    let pick: (Preset) -> Void
    var body: some View {
        ScrollView {
            LazyVGrid(columns: [GridItem(.adaptive(minimum: 160))], spacing: 16) {
                ForEach(presets) { p in
                    Button { pick(p) } label: {
                        VStack(alignment: .leading, spacing: 6) {
                            Image("example_\(p.slug)").resizable().scaledToFill().frame(height: 160).clipped()
                                .clipShape(RoundedRectangle(cornerRadius: 12))
                            Text(p.title).font(.headline)
                            Text(p.joke).font(.caption).foregroundStyle(.secondary)
                        }
                    }.buttonStyle(.plain)
                }
            }.padding()
        }
        .navigationTitle("Pick their crime")
    }
}
