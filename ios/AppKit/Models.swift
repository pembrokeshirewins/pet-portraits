import Foundation

/// Per-app settings. Each weekend app supplies one of these; everything in AppKit reads from it.
struct AppConfig {
    let appId: String              // row in Supabase `apps`
    let displayName: String
    let apiBaseURL: URL            // Vercel backend, e.g. https://<project>.vercel.app
    let supabaseURL: URL
    let supabaseAnonKey: String    // publishable key, safe to ship
    let productIDs: [String]       // StoreKit consumables, cheapest first
    let brandTag: String           // small corner tag on paid exports
    let supportEmail: String
    let privacyURL: URL
}

struct Preset: Codable, Identifiable, Hashable {
    let id: UUID
    let slug: String
    let title: String
    let joke: String
    let photo_tip: String
    let caption: String?
}

enum JobStatus: String, Codable { case queued, prompting, rendering, reviewing, ready, rejected, failed }

struct JobOutput: Codable, Hashable {
    let variant: Int
    let previewUrl: URL?
    let fullUrl: URL?
}

struct Job: Codable, Identifiable {
    struct PresetRef: Codable { let slug: String; let title: String; let caption: String? }
    let id: UUID
    let status: JobStatus
    let unlocked: Bool
    let redos_left: Int
    let reject_reason: String?
    let pet_name: String?
    let preset: PresetRef?
    let outputs: [JobOutput]

    var isWorking: Bool { [.queued, .prompting, .rendering, .reviewing].contains(status) }
    var statusLine: String {
        switch status {
        case .queued, .prompting: return "Studying the suspect…"
        case .rendering: return "Staging the crime scene…"
        case .reviewing: return "Checking the evidence (paws, furniture, the lot)…"
        case .ready: return "Caught paw handed."
        case .rejected, .failed: return reject_reason ?? "Something went wrong."
        }
    }
}

struct APIError: LocalizedError {
    let status: Int; let message: String
    var errorDescription: String? { message }
    var isPaywall: Bool { status == 402 }
}
