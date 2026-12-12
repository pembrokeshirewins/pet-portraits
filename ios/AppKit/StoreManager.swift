import StoreKit

/// StoreKit 2 consumables -> server-side credits.
/// Consumables can't be "restored" by StoreKit; credits live on the server against the user id,
/// and unlocked images are saved to Photos, so nothing paid-for is lost on the device.
@MainActor @Observable
final class StoreManager {
    private(set) var products: [Product] = []
    private let api: APIClient
    private var updates: Task<Void, Never>?

    init(api: APIClient) {
        self.api = api
        // Catches purchases that completed while the app was closed (Ask to Buy, interrupted purchases).
        updates = Task { [weak self] in
            for await result in Transaction.updates { await self?.handle(result) }
        }
    }

    func load() async {
        products = (try? await Product.products(for: api.config.productIDs))?.sorted { $0.price < $1.price } ?? []
    }

    /// Returns true when credits were granted.
    func buy(_ product: Product) async throws -> Bool {
        guard let uid = api.userId else { return false }
        let result = try await product.purchase(options: [.appAccountToken(uid)])
        switch result {
        case .success(let verification): return await handle(verification)
        case .userCancelled, .pending: return false
        @unknown default: return false
        }
    }

    @discardableResult
    private func handle(_ verification: VerificationResult<Transaction>) async -> Bool {
        guard case .verified(let tx) = verification else { return false }
        do {
            _ = try await api.redeem(jws: verification.jwsRepresentation)
            await tx.finish()   // only after the server has granted the credits
            return true
        } catch {
            return false        // left unfinished: StoreKit re-delivers it via Transaction.updates
        }
    }
}
