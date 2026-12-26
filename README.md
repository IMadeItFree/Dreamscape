# Dreamscape 1.0

A free, offline Android soundscape player from Rebelware. Android 8.0 or later, with a current Android System WebView. Package `com.rebelware.dreamscape`, target API 36.

[**Download Dreamscape.apk**](https://github.com/alexmoon03am-web/Dreamscape/releases/download/v1.0/Dreamscape.apk) · [Watch the 34-second preview](https://github.com/alexmoon03am-web/Dreamscape/releases/download/v1.0/Dreamscape-Preview.mp4) · [Release notes and checksums](https://github.com/alexmoon03am-web/Dreamscape/releases/tag/v1.0)

Start with rain at a city window, a fireside cabin, or a moonlit lake. Mix any of 54 sounds across nine animated scenes. Everything is included. There are no ads, accounts, or subscriptions.

## First session

Open the APK in Android and select Install. The one-time welcome screen closes with “Damn, that’s crazy.” Start with a low media volume, tap Play, then swipe the landscape or open Scenes. Tap the artwork itself to view it without controls. Tap again to return.

- **Sounds** has 54 choices. Layer mode toggles sounds in the current scene. Solo mode replaces the mix with the tapped sound. Playback stays paused until you press Play.
- **Mixer** adjusts individual layers and global volume. The reset arrow restores the scene's original layers and default master level. At least one layer stays selected. Slide it to zero for silence.
- **Saved** stores named mixes locally. Use the heart on the player to save or remove the current mix. The artwork and individual levels travel with each saved mix. Master volume is a separate global setting. Changes leave the old saved mix intact until you remove it.
- **Sleep timer** counts listening time, including background playback. Choose a preset or 1–1,440 minutes and an optional fade. Tap Set timer or Restart. If you’re paused, press Play to start the countdown. The fade is limited to the duration of the timer.
- **Settings** includes AMOLED black and an animation switch. You can also just turn the screen off.
- **Dreamscape player widget** can be added from the Android home screen. It opens the app, plays or pauses the current mix, and selects the next scene.

The name and audio controls can appear in Android media controls. Mixes and preferences are stored privately on the device, with system backup disabled. Clearing app data or uninstalling removes saved mixes. A running timer does not survive process death or reboot.

## Build

The APK is a standalone Android application. It bundles all art, sounds, fonts, interface code and native Java playback code. No developer account, network service or payment SDK is needed.

Use Linux with Bash, zip, OpenSSL, a JDK 17 or 21 with keytool, the Android SDK platform for API 36 and Build Tools 36.1.0. To build, set ANDROID_HOME to the SDK root and run the following from this folder.

```sh
bash build.sh
```

The result is `build/Dreamscape.apk`. The script uses Android's compiler and signing tools directly. It creates a local PKCS12 signing identity in `.private/` on the first build. Keep this folder private and backed up for subsequent releases. To supply an existing single-key keystore, set DS_STORE to its path and DS_PASSWORD to the matching store and key password in the environment.

The signing key for the delivered APK is separate from this source bundle. An APK signed by a new key cannot update an existing installation in place. Use your own long-term key before distribution. No store publication was performed.

## Implementation

- The Java classes in `app/src/main/java/com/rebelware/dreamscape` implement shared preferences, audio focus, the foreground media service, media session, screen-off playback and widget. Audio uses 24 kHz stereo 16-bit PCM in 20 ms blocks. Uncompressed assets are memory mapped as needed. Layers have independent loop lengths, smoothed gain changes and a final soft limiter.
- `app/src/main/assets` contains the local WebView interface. A private virtual asset origin serves packaged files locally. There is no INTERNET permission. All artwork and animation are implemented by the drawing code in world.js. The prepared WebP stills avoid repainting static scenery on every frame. DM Sans and Lora are included under the SIL Open Font License in assets/fonts.
- Audio consists of designed ambience, synthesized textures and processed generated sound effects. These are loops, not live recordings of the locations. The optional tools/soundbank.py shows the processing used with the original effect inputs. The raw session inputs are separate. The final editable PCM bank is included. No audio processing step is required to rebuild or run the APK.
- The first-run joke refers to BetterSleep’s full-library subscription, documented at https://www.bettersleep.com/support/en/articles/15602562-is-bettersleep-free. This independent app is unaffiliated with BetterSleep.

## Verification

Run `bash checks/audio.sh` with a JDK to check every loop boundary, timer state, all-layer headroom and mixer behavior. For interface checks use Node.js with @napi-rs/canvas installed, then run `node checks/player.cjs`. Run `node checks/preview.cjs OUTPUT_DIRECTORY` to render the UI at three sizes. Use an existing output directory. The optional `node tools/paint.cjs` rebuilds scene images. For the demo, after running the audio checks, use FFmpeg with the following commands.

```sh
node checks/showcase.cjs audio | java -cp build/checks com.rebelware.dreamscape.AudioCheck render > build/demo.pcm
node checks/showcase.cjs build/demo.pcm build/preview.mp4
```

The demo is a scripted render, not a device recording. The Java mixer and JavaScript interface were tested separately in local harnesses. APK signing and alignment were checked. A physical device or emulator was unavailable. Before distribution, check first launch, swipe and slider gestures, Bluetooth interruption, headset unplug, screen-off timer fade, notification controls, widget resizing and restoration of saved mixes on Android.
