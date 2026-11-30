# Polyphase architecture

## Design rule

Musical time belongs to the audio context. React owns editing state and rendering, but it never decides when a drum sounds. Pure TypeScript modules handle rhythm math, transport calculations, validation, and MIDI encoding so they can be tested without a browser.

## State flow

User input dispatches a `StudioAction` to `studioReducer`. The reducer returns a new `StudioState`. React renders the new geometry, the audio engine receives the latest state, and a short persistence timer validates and saves it.

Playback state, the selected track, dialog visibility, and toast messages are ephemeral. They are deliberately excluded from shared and persisted pattern data.

The current state schema is version 2. `validateState` accepts version 2, version 1, and unversioned legacy objects. Legacy `tempo`, `swingPercent`, `master`, and `instrument` fields are migrated. Numbers must be finite and are clamped to supported ranges. Pulse counts are constrained after steps. Unknown sounds use safe defaults. Duplicate track IDs are repaired. Future versions are rejected instead of guessed.

A share payload is UTF-8 JSON encoded as base64url in the URL hash. URL hashes are not sent to a server in normal HTTP requests. Polyphase has no server.

## Euclidean rhythm

`bjorklund(steps, pulses)` begins with `pulses` groups containing `true` and `steps - pulses` groups containing `false`. It repeatedly appends groups from the remainder onto earlier groups, removes the consumed remainder, and continues with the new split. Flattening the groups produces a maximally even binary pattern.

Examples:

```text
E(3,8)   1 0 0 1 0 0 1 0
E(5,8)   1 0 1 1 0 1 1 0
E(5,12)  1 0 0 1 0 1 0 0 1 0 1 0
```

Rotation is a separate pure operation. Positive values move pulses later, or clockwise in the visualization. Negative and oversized values wrap without mutating the source pattern.

## Lookahead scheduler

The transport has two clocks with different responsibilities:

1. `AudioContext.currentTime` is the high-resolution musical timeline.
2. A 25 ms `window.setTimeout` is a wake-up mechanism for adding more work to the audio queue.

On each wake-up, `TransportClock.schedule` asks for steps whose base grid time is earlier than `now + 120 ms`. Each event is assigned an absolute audio time. `PercussionSynth` passes that time to `OscillatorNode.start`, `AudioBufferSourceNode.start`, and `AudioParam` automation. The audio rendering thread can therefore play events accurately even if rendering or garbage collection briefly delays JavaScript.

The base time advances by addition:

```text
secondsPerStep = 60 / BPM / 4
nextBaseTime  += secondsPerStep
```

It is not recalculated from `Date.now()` or from the timer interval, so timer jitter does not accumulate as musical drift.

### Swing

The unswung base grid remains fixed. Odd global steps receive this offset:

```text
swingOffset = secondsPerStep × swing × 0.5
```

At 120 BPM and 50% swing, an odd sixteenth is delayed by 31.25 ms. The MIDI exporter uses the same formula at 120 ticks per sixteenth.

### Late wake-ups and suspension

If a wake-up is more than 25 ms late, the clock computes how many complete grid positions expired and jumps over them in constant time. Events more than 5 ms in the past are not emitted. A scheduling call is capped at 64 events. This avoids an unbounded catch-up loop after a suspended tab resumes.

This is a deliberate limitation, not a claim of uninterrupted background playback. An AudioWorklet clock is a possible future improvement.

### Visual synchronization

Audio events and lightweight visual markers are queued together. A `requestAnimationFrame` loop consumes markers whose audio time has arrived and updates React only when the global step changes. The animation frame never schedules sound. Stop clears the timeout, animation frame, visual queue, and active synth sources.

## Audio graph

```text
voice oscillators / noise
          ↓
     voice envelope
          ↓
     StereoPanner
          ↓
       master Gain ─── DynamicsCompressor ─── destination
```

Each trigger creates short-lived sources and envelopes. Sources remove themselves from the active set on `ended`. Noise is generated locally in a reusable two-second buffer. The compressor catches peaks when several voices coincide.

The `AudioContext` is created or resumed inside `start` or `audition`, both reached by a user action. There is no autoplay attempt on page load.

## Standard MIDI File writer

`exportMidi` writes bytes directly. No General MIDI playback library is involved.

- Format 1, 480 PPQ.
- One conductor `MTrk` plus one chunk per audible track.
- Big-endian 16-bit and 32-bit header fields.
- `FF 03` track names, `FF 51` tempo, `FF 58` time signature, and `FF 2F` end of track.
- Channel 10 note-on `99` and note-off `89` statuses.
- Note-offs sort before note-ons at equal ticks.
- Delta times use 28-bit variable-length quantities.
- Chunk lengths are calculated from actual event bytes.

The test suite includes a small independent event reader to verify note ticks rather than only checking for a file signature.

## Rendering and accessibility

The phase field is inline SVG derived entirely from state. Each ring has its own step count. A track's current position is `globalStep % track.steps`. CSS custom properties carry track color into SVG styling without inline drawing libraries.

Native buttons, inputs, selects, and a native `dialog` provide keyboard and screen-reader behavior. SVG step groups offer Enter and Space activation. Global shortcuts ignore form controls and other interactive targets. Reduced-motion mode removes transitions and glow effects.
