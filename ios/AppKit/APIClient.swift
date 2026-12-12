import Foundation
import Supabase   // Swift Package: https://github.com/supabase/supabase-swift

/// Talks to Supabase (anonymous auth, presets, uploads) and the Vercel backend (jobs, purchases).
@MainActor @Observable
final class APIClient {
    let config: AppConfig
    let supabase: SupabaseClient
    private(set) var userId: UUID?
    private(set) var credits = 0

    init(config: AppConfig) {
        self.config = config
        self.supabase = SupabaseClient(supabaseURL: config.supabaseURL, supabaseKey: config.supabaseAnonKey)
    }

    /// No account screen: an anonymous Supabase user per install. (Sign in with Apple can link it later.)
    func signIn() async throws {
        if let s = try? await supabase.auth.session { userId = s.user.id; return }
        let s = try await supabase.auth.signInAnonymously()
        userId = s.user.id
    }

    func presets() async throws -> [Preset] {
        try await supabase.from("presets")
            .select("id, slug, title, joke, photo_tip, caption")
            .eq("app_id", value: config.appId).order("sort").execute().value
    }

    func refreshCredits() async {
        struct P: Decodable { let credits: Int }
        guard let uid = userId,
              let p: P = try? await supabase.from("profiles").select("credits").eq("id", value: uid).single().execute().value
        else { return }
        credits = p.credits
    }

    /// Uploads a JPEG to private/<uid>/uploads/<uuid>.jpg and returns the storage path.
    func upload(jpeg: Data) async throws -> String {
        guard let uid = userId else { throw APIError(status: 401, message: "Not signed in") }
        let path = "\(uid.uuidString.lowercased())/uploads/\(UUID().uuidString.lowercased()).jpg"
        try await supabase.storage.from("private").upload(path, data: jpeg, options: FileOptions(contentType: "image/jpeg"))
        return path
    }

    func createJob(presetSlug: String, petPath: String, roomPath: String, petName: String?) async throws -> UUID {
        struct R: Decodable { let jobId: UUID }
        let r: R = try await call("POST", "/api/app/jobs", body: [
            "appId": config.appId, "presetSlug": presetSlug, "petPath": petPath, "roomPath": roomPath, "petName": petName ?? "",
        ])
        return r.jobId
    }

    func job(_ id: UUID) async throws -> Job { try await call("GET", "/api/app/jobs/\(id.uuidString.lowercased())") }
    func unlock(_ id: UUID) async throws { let _: [String: Bool] = try await call("POST", "/api/app/jobs/\(id.uuidString.lowercased())/unlock") }
    func redo(_ id: UUID) async throws { let _: [String: String] = try await call("POST", "/api/app/jobs/\(id.uuidString.lowercased())", body: ["action": "redo"]) }

    /// Sends the StoreKit JWS for server-side verification; returns the new credit balance.
    func redeem(jws: String) async throws -> Int {
        struct R: Decodable { let credits: Int }
        let r: R = try await call("POST", "/api/app/purchases", body: ["appId": config.appId, "signedTransaction": jws])
        credits = r.credits
        return r.credits
    }

    private func call<T: Decodable>(_ method: String, _ path: String, body: [String: String]? = nil) async throws -> T {
        var req = URLRequest(url: config.apiBaseURL.appendingPathComponent(path))
        req.httpMethod = method
        req.setValue("Bearer \(try await supabase.auth.session.accessToken)", forHTTPHeaderField: "Authorization")
        if let body { req.setValue("application/json", forHTTPHeaderField: "Content-Type"); req.httpBody = try JSONEncoder().encode(body) }
        let (data, resp) = try await URLSession.shared.data(for: req)
        let code = (resp as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(code) else {
            let msg = (try? JSONDecoder().decode([String: String].self, from: data))?["error"] ?? "Please try again."
            throw APIError(status: code, message: msg)
        }
        return try JSONDecoder().decode(T.self, from: data)
    }
}
