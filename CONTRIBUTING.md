# Contributing to Polyphase

Thanks for improving the instrument. Bug reports, reproduction cases, documentation fixes, tests, and focused features are welcome.

## Start here

1. Fork and clone the repository.
2. Use Node.js 22.12 or newer.
3. Run `npm ci`.
4. Create a branch from `main`.
5. Run `npm run dev` and make your change.

For significant changes, open an issue first to discuss scope. Keep pull requests focused and explain any tradeoffs.

## Quality bar

Before submitting, run:

```bash
npm test
npm run typecheck
npm run build
npm audit
```

Run `npm run test:e2e` for interaction, layout, persistence, sharing, or download changes. Install Playwright Chromium first if needed.

Include unit tests when changing:

- Euclidean generation or rotation.
- Scheduler timing, swing, or late wake-up behavior.
- State validation, migration, sharing, or storage.
- MIDI event timing or bytes.
- Mute and solo resolution.

A useful pull request describes the user-facing change, lists verification performed, and includes screenshots for visual changes. Do not claim browser, audio, or DAW checks that you did not perform.

## Project conventions

- Keep rhythm, scheduler, state, and MIDI logic independent of React.
- Use absolute `AudioContext` times for sound scheduling.
- Do not use JavaScript timers as the musical clock.
- Preserve strict typing and bounded validation.
- Keep dependencies and runtime network requests to a minimum.
- Use handcrafted CSS and the existing design tokens.
- Maintain keyboard access, visible focus, reduced-motion support, and responsive layouts.
- Every visible control must work. Remove a control rather than shipping a placeholder.

## State compatibility

Pattern links are user data. Do not silently change the meaning of an existing version. Add a migration and tests for schema changes. Reject unsupported future versions safely.

## License

By contributing, you agree that your contributions are licensed under the MIT License.
