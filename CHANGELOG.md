# Changelog

All notable changes to `react-liquid-switch`. The format follows [Keep a Changelog](https://keepachangelog.com/), and
versions follow [Semantic Versioning](https://semver.org/) (before 1.0, a minor version may change the API).

When you change the library, add a line under **Unreleased** in the same change. On release, rename that section to
the new version and date, and add a new, empty **Unreleased** section above it.

## Unreleased

No changes yet.

## 0.2.1 (2026-12-10)

### Fixed

- On touch screens (iOS Safari, Chrome on Android), dragging the thumb to the other end now toggles the switch.
  Before, the thumb went back to where it started, because the browser fires no click after a touch drag and the
  switch waited for one.

## 0.2.0 (2026-12-09)

The first version on npm.

### Added

- `bounceStrength` prop (`0`–`4`, default `1`) sets how far the thumb springs back inward when `bounce` is on. `0`
  means no spring-back.
- The package ships compiled JavaScript (ES modules) with TypeScript declarations in `dist/`. It works in Vite,
  Next.js and other bundlers with no configuration. You no longer need `transpilePackages`.
- MIT license.

### Changed

- **No more Radix UI.** The switch is a native `<button role="switch">` with its own state handling. It has no
  dependencies besides React 19, and behaves the same: the same `onCheckedChange` timing, keyboard support and form
  behavior.
- In a form, the hidden checkbox now also fires `input` and `change` events when the switch toggles.

### Fixed

- After a `"smooth"` click, a second, smaller thumb no longer trails the real one for a moment.
- Track corners are no longer sharp, and the gap around the thumb no longer looks uneven depending on where the
  switch sits on the page.

## 0.1.0

First version (not published to npm), built on Radix UI's Switch. Liquid and Classic variants, three interaction
modes, colors, gradients, shadows, and synthesized sounds.
