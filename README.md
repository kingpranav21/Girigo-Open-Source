# Girigo (open-source style)

A small cross-platform **wish journal** app for **iOS** and **Android**: record a wish in **front-camera video**, keep a **library inside the app**, and (when you allow it) **save a copy to the device gallery** — similar in spirit to the wish-recording apps people install from the stores, but **this repo is independent** and for learning or personal use.

The experience is built so it *feels* like wishes can come true (atmosphere only, not a literal claim): about **one hour** after you send a wish, a local notification titled **Wish granted** can pop up when you’ve allowed notifications; from that grant moment an in-app **24-hour** ritual countdown runs until the cycle ends.

This project is **not affiliated** with Netflix, the show *If Wishes Could Kill*, or any third-party “Girigo” trademark; it only reproduces a simple, privacy-friendly **local** recording flow. This one is for educational purpose

## Features

- **Monochrome / pixel-dither praying-hands motif** (original SVG, not copied from the [Play Store “기리고” listing](https://play.google.com/store/apps/details?id=kr.girigo&hl=en_IN)), home hero + record button icon + “sending wish” pulse rings
- Front camera video recording with microphone
- Local library of saved wishes (stored on device)
- Optional save to Photos / gallery (permission-based)

## Requirements

- Node.js 20+ (Expo SDK 54 expects a recent 20.x)
- For device testing: [Expo Go](https://expo.dev/go) or a **development build** / **EAS Build** (see below)

## Run from GitHub

```bash
git clone <your-fork-or-repo-url> girigo
cd girigo
npm install
npx expo start
```

Then press `i` for iOS simulator, `a` for Android emulator, or scan the QR code with Expo Go on a physical device.

## Downloads (pre-built installs)

Store the binaries **outside the repo** as **GitHub Release assets** (recommended): on GitHub go to **Releases → Draft a new release**, pick a tag (e.g. `v1.0.0`), then **attach** your `*.apk` (and optional `.ipa` only for narrow ad-hoc use). That keeps the git history small and gives you stable URLs.

| Platform | Link |
|----------|------|
| **Android (APK)** | [Latest release](https://github.com/YOUR_GITHUB_USER/YOUR_REPO_NAME/releases/latest) — under **Assets**, download the `.apk` file |
| **iOS** | No universal “download APK” equivalent: use a **[TestFlight](https://developer.apple.com/testflight/)** public link or **[App Store](https://developer.apple.com/app-store/)** page once you ship; paste that URL here |

**Direct APK link example** (after you upload `girigo-preview.apk` to release `v1.0.0`):  
`https://github.com/YOUR_GITHUB_USER/YOUR_REPO_NAME/releases/download/v1.0.0/girigo-preview.apk`

Other options if you prefer: keep builds only on **[Expo EAS](https://expo.dev)** (download from the dashboard; links are tied to your account), or upload to **another host** (S3, Cloudflare R2, etc.) and link from the README—the pattern is the same.

## Installable builds (without the App Store / Play Store)

Store-style distribution needs developer accounts. From this repo you can still produce installable binaries:

### Android APK (side-loadable)

1. Create a free [Expo](https://expo.dev) account and install EAS CLI: `npm i -g eas-cli`
2. In the project root: `eas login` then `eas build:configure`
3. Build an APK: `eas build -p android --profile preview`

Download the **APK** from the build page and install on Android (allow “install unknown apps” as your device requires).

### iOS

Apple does not allow arbitrary public APK-style installs. Typical options:

- **TestFlight** (Apple Developer Program) via EAS: `eas build -p ios` then submit with EAS Submit, or  
- Run on your own iPhone from Xcode with a development team after `npx expo prebuild` and opening the `ios` project.

## Privacy

- Wishes and metadata are kept **on device** (AsyncStorage + app documents directory).
- There is **no** account, backend, or analytics in this template.

## Tech stack

- [Expo](https://expo.dev) (React Native) — one codebase for Android and iOS
- `expo-camera`, `expo-av`, `expo-media-library`, `expo-file-system` (legacy FS API for stable paths)

## License

Private / set your own — add a `LICENSE` file if you open-source the fork publicly.
