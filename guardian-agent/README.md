# FleetOps Guardian Agent — Android App

Enterprise field device management app. Pairs with the FleetOps backend `/guardian` API routes.

## Build

Requirements: Android Studio Hedgehog (2023.1+) or the Android SDK CLI.

```bash
# Debug APK
./gradlew assembleDebug
# APK output: app/build/outputs/apk/debug/app-debug.apk

# Release APK (requires signing config)
./gradlew assembleRelease
```

## Configuration

Edit `app/build.gradle` → `defaultConfig` → `buildConfigField`:

```groovy
buildConfigField "String", "SERVER_URL", '"https://your-backend-url.com"'
```

## Enrollment Flow

1. Install the APK on the field device
2. Open the app — the Enrollment screen appears on first launch
3. In the Sonalit Guardian console, generate a one-time, organisation-scoped enrollment code (valid for 60 minutes)
4. Scan the console QR code to open the app with server setup prefilled, then enter the one-time code; alternatively paste the quick-enrollment JSON
5. Review the details and tap **ENROLL DEVICE** — the server atomically consumes the code and returns the device credential

The legacy organisation token is a compatibility field only; the one-time code is the tenant-scoped enrollment credential. Never publish or reuse enrollment codes.

## Features

- Continuous GPS heartbeat (ForegroundService + WorkManager for reliability after reboot/kill)
- PANIC / SOS button with 5 modes: Silent, Loud, Medical, Security, Hijack
- Field report submission with category + description
- Offline queue — reports and panics are queued to Room DB and synced when connectivity returns
- Battery, signal, and network status reporting
- BootReceiver — service restarts automatically after device reboot
- Device admin policies for enterprise MDM integration
