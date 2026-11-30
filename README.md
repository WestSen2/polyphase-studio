# Polyphase

**A visual Euclidean polyrhythm studio for the browser.**

Polyphase turns rhythm into geometry. Each track is a ring with its own length, pulse count, rotation, and synthesized drum voice. Rings move through a shared sixteenth-note clock but complete their cycles at different times, creating evolving polymeters that are easy to see and edit.

Built with React, TypeScript, Vite, handcrafted CSS, and the Web Audio API. No samples, accounts, backend, tracking, or runtime audio libraries.

## Features

- **Circular sequencing:** Up to six concentric tracks with 2 to 32 steps each. Active pulses, rests, selected rings, and the current playhead are visible at a glance.
- **True Euclidean patterns:** Bjorklund's group-pairing algorithm distributes pulses as evenly as possible. Positive rotation moves a pattern clockwise.
- **Live pattern editing:** Change pulses, steps, rotation, track names, and voices without restarting the transport.
- **Synthesized percussion:** Kick, snare, closed hat, rim, clap, and tom are generated with oscillators, filtered noise, envelopes, and stereo panning.
- **Mixing controls:** Per-track level, pitch, decay, pan, mute, solo, and click-to-audition. Solo logic applies to both playback and MIDI export.
- **Accurate transport:** A 120 ms lookahead scheduler queues sound against `AudioContext.currentTime`. A 25 ms timeout only wakes the scheduler; it is not the sound clock.
- **Tempo and swing:** 40 to 220 BPM, 0 to 65% swing, and master level. Swing delays odd sixteenths without changing the underlying grid.
- **Seeded generation:** Enter any phrase to generate the same four-track pattern, tempo, and sound parameters every time. A random-seed button uses cryptographic randomness for a fresh starting point.
- **Four presets:** Polyverse, Tresillo, Bell garden, and Soft fracture.
- **Versioned sharing:** Share links contain a base64url-encoded, versioned JSON state. Track names support Unicode.
- **Defensive persistence:** State saves to local storage. Invalid JSON, blocked storage, unsupported future versions, malformed shares, duplicate IDs, and out-of-range values are handled safely.
- **Real MIDI export:** Download four bars as a format-1 Standard MIDI File, written directly in TypeScript.
- **Accessible interaction:** Named controls, visible focus, native modal dialog behavior, keyboard shortcuts, and keyboard-operable SVG steps.
- **Responsive and reduced-motion aware:** Desktop, tablet, and phone layouts. Motion and glow effects degrade when reduced motion is requested.

## Quick start

Requirements: Node.js 22.12 or newer and npm.

```bash
npm ci
npm run dev
```

Open the local URL printed by Vite. To choose the interface and port:

```bash
npm run dev -- --host 127.0.0.1 --port 7100
```

Arguments after `--` are forwarded directly to Vite. Audio is created or resumed only after a user gesture, in accordance with browser autoplay rules.

## Using the studio

1. Press **Play**. The first press may also unlock browser audio.
2. Select a track from the track list or activate any SVG step to select and audition its voice.
3. Edit **Pulses**, **Steps**, and **Rotate**. For example, E(3,8) is three pulses distributed across eight steps.
4. Choose a drum voice, then shape level, pitch, decay, and pan.
5. Use **M** and **S** in the track list for mute and solo. Any active solo silences non-solo tracks.
6. Adjust **Tempo**, **Swing**, and **Master** in the transport.
7. Load a preset, or enter a seed and choose **Generate**. Generating replaces the current pattern.
8. Choose **Share** to put the complete state in the URL and copy it, or **Export MIDI** to download a `.mid` file.

### Keyboard controls

Shortcuts do not fire while you are editing a form control or activating another button.

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `1` to `6` | Select a track |
| `M` | Mute or unmute the selected track |
| `S` | Solo or unsolo the selected track |
| `R` | Generate from a new random seed |
| `E` | Export MIDI |
| `?` | Open the field guide |
| `Escape` | Close the field guide |
| `Enter` or `Space` on an SVG step | Select its track and audition its voice |

## MIDI export

The exporter produces a real format-1 SMF with:

- An `MThd` header at **480 pulses per quarter note**.
- A conductor track containing track name, **4/4 time signature**, and a tempo meta event.
- One `MTrk` chunk per audible rhythm track, with a track-name meta event.
- General MIDI percussion notes on channel 10: kick 36, rim 37, snare 38, clap 39, closed hat 42, and low tom 45.
- Note-on and note-off messages, velocity derived from track level, sorted delta times, and mandatory end-of-track events.
- Standard variable-length quantities for delta times.
- Four bars of sixteenth-note steps. Patterns repeat independently according to their own lengths.
- The same offbeat timing offset used by live swing.

Muted tracks are omitted. If any track is soloed, only unmuted solo tracks are exported. If everything is silent, the file still contains the conductor track. The MIDI file describes notes, not the browser's synthesized audio.

## Architecture

```text
src/
├── audio/
│   ├── engine.ts          AudioContext lifecycle, lookahead, visual queue
│   ├── scheduler.ts       Pure audio-time transport and late-stall recovery
│   ├── synth.ts           Oscillator/noise percussion voices
│   └── audibility.ts      Shared mute/solo resolution
├── rhythm/
│   ├── euclidean.ts       Bjorklund distribution and rotation
│   ├── random.ts          Seeded PRNG and fresh seed generation
│   └── cycle.ts           GCD, LCM, and full-cycle readout
├── state/
│   ├── types.ts           Versioned state contract and limits
│   ├── defaults.ts        Factory state, presets, seeded generator
│   ├── reducer.ts         UI-independent state transitions
│   ├── validation.ts      Validation, repair, and v1 migration
│   └── serialization.ts   Share URLs and defensive local storage
├── midi/
│   ├── vlq.ts             MIDI variable-length quantities
│   ├── exportMidi.ts      Format-1 SMF binary writer
│   └── download.ts        Object-URL download lifecycle
├── components/            Handcrafted, accessible React views
└── hooks/                 React adapters for state and audio
```

The detailed timing model is in [docs/architecture.md](docs/architecture.md). Development notes are in [docs/development.md](docs/development.md).

## Tests and production build

```bash
npm test                 # Vitest unit and byte-level tests
npm run typecheck        # Strict TypeScript, no emit
npm run build            # Typecheck plus optimized Vite build
npm run preview          # Serve dist locally
npm run test:e2e         # Playwright browser checks; starts and stops Vite
```

Install the Playwright Chromium browser once if your machine does not already have it:

```bash
npx playwright install chromium
```

The unit suite covers known Euclidean rhythms, exhaustive supported pulse counts, rotational evenness, rotation direction, cycle math, lookahead boundaries, duplicate prevention, extreme stalls, swing, v1 migration, invalid storage and shares, deterministic generation, reducer limits, MIDI chunks, VLQs, note timing, mute/solo export, and actual byte lengths.

## CI and optional GitHub Pages

GitHub Actions runs dependency installation, a security audit, unit tests, typechecking, and a production build on pushes and pull requests.

A separate manually triggered workflow builds a Pages-compatible Vite base path from `GITHUB_REPOSITORY` and deploys `dist/` with the official Pages actions. To use it, set the repository's **Settings → Pages → Source** to **GitHub Actions**, then run **Deploy GitHub Pages**. The workflow is provided, but Pages is not assumed to be enabled.

## Limitations

- The browser's main thread must wake often enough to refill the lookahead queue. Long background-tab suspensions cause expired steps to be skipped rather than played in a burst. Keep the tab visible for performance-critical use.
- Swing applies to odd global sixteenth-note steps. It does not emulate per-track swing or arbitrary tuplets.
- The interface uses a shared sixteenth-note grid with different pattern lengths. It creates polymeter and polyrhythm through cycle interference, not independent track tempos.
- MIDI export is fixed at four bars in the UI. The exporter function accepts 1 to 16 bars.
- There is no WAV export, audio recording, sample import, MIDI input, cloud sync, or multiplayer editing.
- Local storage is specific to one browser and can be cleared. Share URLs are the portable backup.
- SVG rings can contain many keyboard stops. The track list offers a faster keyboard path to the same voices.

## Roadmap

- Configurable MIDI bar count and per-track MIDI channels.
- Optional AudioWorklet clock for more resilient background scheduling.
- Offline WAV rendering using the same rhythm and synth graphs.
- Per-track step accents and manual pattern overrides.
- Additional Euclidean rotations, inversion, and pattern morphing.
- Touch-optimized drag gestures for rotation and pitch.
- Share-state compression for larger future state versions.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md). Please include tests for rhythm, scheduler, serialization, or MIDI changes.

Released under the [MIT License](LICENSE). Copyright 2026 WestSen2.
