# just-let-me-read app

Expo (SDK 58) / React Native app for jlmr. Version 1 targets Android only. See [PROJECT.md](../PROJECT.md) for scope and decisions.

The app runs as a **development build**. Expo Go does not work, because the app ships its own native (Kotlin) code.

## Setup from scratch (macOS)

Steps follow the Expo guide for a local Android development build: https://docs.expo.dev/get-started/set-up-your-environment/?platform=android&device=simulated&mode=development-build&buildEnv=local

1. Install pnpm. pnpm downloads Node 26 on the first `pnpm install`, from `devEngines.runtime` in the root `package.json`, and runs every `pnpm` command on Node 26. A bare `node` outside pnpm uses the shell's Node, so `nvm use` reads `.nvmrc` for that case.
2. Install the JDK (Azul Zulu 17):

   ```bash
   brew install --cask zulu@17
   ```

3. Install Android Studio:

   ```bash
   brew install --cask android-studio
   ```

4. In Android Studio, open **Settings > Languages & Frameworks > Android SDK** and install:
   - SDK Platforms: **Android SDK Platform 36** and **Sources for Android 36**.
   - SDK Tools: **Android SDK Build-Tools**, **Android Emulator**, **Android SDK Platform-Tools**.
5. Add to `~/.zshrc`, then open a new terminal:

   ```bash
   export JAVA_HOME="/Library/Java/JavaVirtualMachines/zulu-17.jdk/Contents/Home"
   export PATH="$JAVA_HOME/bin:$PATH"
   export ANDROID_HOME="$HOME/Library/Android/sdk"
   export PATH="$PATH:$ANDROID_HOME/emulator"
   export PATH="$PATH:$ANDROID_HOME/platform-tools"
   ```

6. Create a tablet emulator. Use **Device Manager** in Android Studio, or the command line:

   ```bash
   $ANDROID_HOME/cmdline-tools/latest/bin/avdmanager create avd \
     -n jlmr_tablet -d pixel_tablet \
     -k "system-images;android-36;google_apis_playstore;arm64-v8a"
   ```

   The command line route needs the system image first. Install the image through the SDK Manager, or with `sdkmanager "system-images;android-36;google_apis_playstore;arm64-v8a"`.

7. Put test PDFs on the device. Git ignores PDFs, so bring your own. With the emulator running:

   ```bash
   adb push "some book.pdf" /sdcard/Download/
   ```

   In the app, tap + on the Library screen and pick the PDF from Downloads. The app moves its own copy into the app's storage, so the file in Downloads can stay or go.

   A pushed file shows in the picker's Recent list only after Android indexes the file. Open Downloads from the picker's side menu to see the file right away.

## Run

Copy `.env.example` to `.env` at the repo root first. The app scripts read the Metro port and the API URL from that file (PROJECT.md D13).

From this folder:

```bash
pnpm install
emulator -avd jlmr_tablet &   # or plug in a device with USB debugging on
pnpm android                  # prebuild, Gradle build, install, start Metro
```

The app is one package of the repo's pnpm workspace. `pnpm install` installs every package in the workspace, run from any folder, and the lockfile sits at the repo root.

The first `pnpm android` takes several minutes. Later runs reuse the Gradle cache.

| Id | Change | What to run |
|----|--------|-------------|
| 1 | TypeScript only | Nothing. Metro reloads the app. |
| 2 | Kotlin, native dependency, or `app.json` | `pnpm android` again. |
| 3 | Development build already installed, Metro stopped | `pnpm start` |
| 11 | A table in any `src/modules/*/db/` | `pnpm drizzle:generate`, then reload the app. The app applies new migrations on launch. |
| 12 | `babel.config.js` or `metro.config.js` | Restart Metro with its cache cleared: `pnpm start --clear`. |

### Run on a phone over wireless debugging

The phone reaches the Mac only through `adb reverse`. Metro normally puts the Mac's network address in the bundle URL, and a phone on Wi-Fi may not reach that address ("Host unreachable"). `pnpm start:device` puts `localhost` in the URL instead.

1. On the phone, open Developer options → Wireless debugging → "Pair device with pairing code". Pair from the Mac with `adb pair <ip>:<pairing-port> <code>`.
2. Connect with `adb connect <ip>:<port>`, using the port on the main Wireless debugging screen. `adb devices` lists the phone.
3. Build and install the development build with `pnpm android:install --device <phone model>`, such as `--device SM_S928B`. The build starts no Metro.
4. Forward the ports: `ANDROID_SERIAL=<phone id from adb devices> pnpm android:reverse`. `ANDROID_SERIAL` picks the device when several are connected.
5. Start Metro with `pnpm start:device`.
6. Open the app on Metro with `ANDROID_SERIAL=<phone id> pnpm android:open`. A running app reloads from Metro.

The phone drops the `adb reverse` ports when wireless debugging disconnects, for example after a long screen lock. Repeat steps 2 and 4.

For a release build on the phone, run `pnpm android:release --device <phone id>` instead of step 3, then step 4. A release build needs no Metro, so skip steps 5 and 6. The release build still reaches the server and MinIO through `adb reverse`.

For a release build that talks to the deployed server instead of the Mac, run `pnpm android:release:deployed --device <phone id>`. The phone must be on the tailnet. The script cleans the native build first, because Gradle would otherwise reuse a bundle built against the Mac's address.

A development build installed before Metro moved to `JLMR_METRO_PORT` still looks for Metro on the old port. Run `pnpm android` once, or enter the new URL in the development build's launcher.

## Scripts

| Id | Script | Does |
|----|--------|------|
| 4 | `pnpm android` | `expo run:android`: build and run the development build, with Metro on `JLMR_METRO_PORT`. |
| 8 | `pnpm android:release` | `expo run:android --variant release`: build and install a release build. The JavaScript is bundled into the app and dev-mode checks are off, so the app runs closer to real speed. Needs no Metro. Installs over the development build, and `pnpm android` switches back. |
| 8a | `pnpm android:release:deployed` | The release build against the deployed server at `JLMR_DEPLOYED_API_URL`, with a clean native build. |
| 14 | `pnpm android:install` | `expo run:android --no-bundler`: build and install the development build without starting Metro. Pass `--device <model>` to pick a device. |
| 15 | `pnpm android:open` | Open the development build on Metro at `localhost:JLMR_METRO_PORT`, through `adb`. Set `ANDROID_SERIAL` to pick a device. |
| 5 | `pnpm start` | `expo start --tunnel`: start Metro only, on `JLMR_METRO_PORT`. |
| 9 | `pnpm android:reverse` | `adb reverse` on `JLMR_SERVER_PORT`, `JLMR_METRO_PORT` and `JLMR_MINIO_PORT`, so the device reaches the server, Metro and MinIO on the Mac as `localhost`. Uploads and downloads go straight to MinIO through presigned URLs. Run once per emulator start or device connection. |
| 13 | `pnpm start:device` | `expo start --dev-client --localhost`: start Metro only, with bundle URLs on `localhost` so they go through `adb reverse`. Use for a phone on wireless debugging. |
| 6 | `pnpm lint` | `expo lint`. |
| 7 | `pnpm typecheck` | `tsc --noEmit`. |
| 10 | `pnpm drizzle:generate` | `drizzle-kit generate`: write a migration for the app's SQLite database into `database/migrations/` from the tables in `src/modules/*/db/`. |

## Notes

- `android/` and `ios/` are generated by prebuild and ignored by git. Configure native behavior in `app.json` and config plugins, never by editing `android/`.
- Every script that needs a port runs through `../scripts/with-env.sh`, which loads the root `.env` first. `src/lib/env.ts` validates `EXPO_PUBLIC_API_URL` with t3 env.
- The app keeps its data in one SQLite database, `jlmr.db`, through `expo-sqlite` and Drizzle. The PDFs stay files in `library/pdfs/`, and the reader settings stay in `settings/reader.json`. `babel.config.js` and `metro.config.js` exist only so the bundle can import the migration `.sql` files.
- Test PDFs stay out of git (`*.pdf` in the root `.gitignore`).
