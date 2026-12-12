# iOS app kit + Caught Paw Handed

Written in a Linux container, so **none of the Swift has been compiled yet**. Expect a handful of small fixes the first time Xcode builds it.

## Layout
- `AppKit/`: reusable for every weekend app (config, API client, StoreKit 2 credits, share-card renderer).
- `CaughtPawHanded/`: this app's config (`CaughtPawHandedApp.swift`) and screens.
- Backend: `../app/api/app/*` (Vercel, reuses the family-tester pipeline) and `../supabase/migrations/*`.

## Create the Xcode project (about 15 minutes)
1. Xcode, then New Project, then iOS App. Name `CaughtPawHanded`, SwiftUI, iOS 17 minimum, bundle id `com.<you>.caughtpawhanded`.
2. Delete the generated `ContentView.swift` and the `@main` file. Drag `AppKit/` and `CaughtPawHanded/` into the project and tick "Copy items".
3. File > Add Package Dependencies: `https://github.com/supabase/supabase-swift`, then add the `Supabase` product.
4. Signing & Capabilities: add **In-App Purchase**.
5. Info.plist: `NSPhotoLibraryAddUsageDescription` = "Save your portraits to Photos."
6. File > New > File > StoreKit Configuration File, with consumables `cph.unlock.1` £4.99 (1 credit), `cph.unlock.3` £9.99 (3), `cph.unlock.6` £14.99 (6). Select it in the scheme so you can test purchases in the simulator without App Store Connect.
7. Fill in the `REPLACE-ME` values in `CaughtPawHandedApp.swift`.
8. Assets: an app icon, plus 6 images named `example_<slug>` (pick the best run 6/8 images).

## Backend env vars (Vercel)
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `FAL_KEY` (GPT Image 2.5 via fal), `ANTHROPIC_API_KEY` (Sonnet screening + Opus QC), `APPLE_BUNDLE_ID`, `APPLE_APP_ID` (the numeric id from App Store Connect), `APPLE_ROOT_CAS_B64` (base64 of AppleRootCA-G3.cer from apple.com/certificateauthority), `MAX_FREE_PREVIEWS_PER_DAY` (spend guard, default 50), `CRON_SECRET`.

## Supabase
Run `supabase/migrations/0001_app_kit.sql`, then `0002_seed_caught_paw_handed.sql`, in the SQL editor. Turn on **Anonymous sign-ins** (Authentication > Providers).
