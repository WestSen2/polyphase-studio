# Development guide

## Environment

Use Node.js 22.12 or newer. Install from the lockfile:

```bash
npm ci
npm run dev -- --host 127.0.0.1 --port 7100
```

Vite receives all arguments after `--`. The default development host and port are `127.0.0.1:7100`.

## Everyday checks

```bash
npm test
npm run typecheck
npm run build
npm audit
```

Run the browser suite with:

```bash
npx playwright install chromium  # only when Chromium is not installed
npm run test:e2e
```

Playwright starts Vite for the suite and stops it afterward. The tests cover primary interactions, console errors, 404s, persistence, downloads, and horizontal overflow at 375, 768, 1024, and 1440 pixels. Generated reports and screenshots are ignored by Git.

## Code organization

Keep pure logic independent of React:

- Rhythm calculations belong in `src/rhythm`.
- Audio-time calculations belong in `src/audio/scheduler.ts`.
- Web Audio node construction belongs in `src/audio/synth.ts` and `engine.ts`.
- State contracts and repair rules belong in `src/state`.
- MIDI binary logic belongs in `src/midi`.
- React components render state and dispatch actions. They should not own musical time.

Use strict TypeScript. Avoid non-null assertions except for DOM elements guaranteed by the entry HTML. Keep runtime dependencies small. The project deliberately uses handcrafted CSS instead of a component framework.

## Adding a drum voice

1. Add its ID to `SOUND_IDS` in `src/state/types.ts`.
2. Add a synthesis branch in `PercussionSynth.trigger` and a private synthesis method.
3. Add a General MIDI note in `GM_NOTES` in `src/midi/exportMidi.ts`.
4. Add any legacy name mapping needed in `cleanSound`.
5. Add tests for validation and the exported MIDI note.
6. Audition the voice at short and long decay, low and high pitch, and simultaneous with other tracks.

Avoid calling `start()` without an absolute audio time in sequencer code. Immediate starts are only appropriate for explicit previews, and Polyphase still uses a short future offset for those.

## Changing the state schema

1. Increment `STATE_VERSION`.
2. Update `StudioState` and factories.
3. Add a migration branch for the previous version. Never reinterpret a future version.
4. Keep share payload size bounded and all imported numeric values finite.
5. Add round-trip, legacy, malformed, and boundary tests.
6. Decide whether a new field belongs in local storage, share URLs, both, or ephemeral UI state.

## Changing MIDI export

Read bytes, not just filenames. Verify `MThd` and every `MTrk` length, format, PPQ, delta-time encoding, note order, tempo bytes, and end-of-track events. Open the result in at least one DAW when changing event semantics. Note that hearing a browser voice does not verify its MIDI representation.

## Styling and accessibility

Use the existing OKLCH token tiers. Maintain 4.5:1 body-text contrast, 44 px touch targets, visible `:focus-visible`, and no horizontal page overflow. Every rendered control needs a real action. Do not add placeholder links.

Test at 375, 768, 1024, and 1440 pixels after layout changes. Test keyboard-only use and `prefers-reduced-motion`. New dialogs should use native `dialog` behavior or provide equivalent focus management.

## CI and Pages

`ci.yml` runs on pushes and pull requests. `pages.yml` is manual so a repository without Pages enabled does not acquire a failing deployment on every push. Vite computes its base as `/<repository-name>/` only inside GitHub Actions. Local builds use `/`.

Do not commit `node_modules`, `dist`, coverage output, Playwright reports, local environment files, or machine-specific settings.
