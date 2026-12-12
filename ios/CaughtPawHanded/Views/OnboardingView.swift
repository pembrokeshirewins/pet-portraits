import SwiftUI

/// Screen 1: one swipeable explainer with real example portraits (add 6 images named example_<slug>).
struct OnboardingView: View {
    let done: () -> Void
    private let pages: [(String, String)] = [
        ("example_sofa_tyrant", "Your dog. Your sofa. Their crimes."),
        ("example_innocent_criminal", "Two photos in, one outrageous portrait out."),
        ("example_professional_beggar", "Free preview first. Pay only if it's definitely your dog."),
    ]
    var body: some View {
        VStack {
            TabView {
                ForEach(pages, id: \.0) { img, line in
                    VStack(spacing: 24) {
                        Image(img).resizable().scaledToFit().clipShape(RoundedRectangle(cornerRadius: 20)).padding(.horizontal)
                        Text(line).font(.title2.bold()).multilineTextAlignment(.center).padding(.horizontal)
                    }
                }
            }
            .tabViewStyle(.page)
            Button("Catch my dog in the act", action: done).buttonStyle(.borderedProminent).controlSize(.large).padding()
            Text("Images are AI-generated.").font(.footnote).foregroundStyle(.secondary).padding(.bottom)
        }
    }
}
