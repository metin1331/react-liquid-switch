# react-liquid-switch

An accessible React switch with a **Liquid Glass** press effect, plus a **Classic** variant that shares the same API.
A native `<button role="switch">`, keyboard and screen-reader accessible, and a regular form field (a hidden
checkbox submits `name=value`). No dependencies besides React 19.

The full documentation (every prop, theming, interaction modes, examples and architecture) is in
[SWITCH.md](./SWITCH.md).

## Usage

```tsx
import { Switch } from "react-liquid-switch";

<Switch aria-label="Notifications" />                                   {/* Liquid (default) */}
<Switch variant="classic" aria-label="Wi-Fi" />                         {/* Classic */}
<Switch checked={on} onCheckedChange={setOn} aria-label="Sound" />      {/* controlled */}
```

Import the stylesheet once. With Tailwind CSS v4, in your CSS after Tailwind:

```css
@import "tailwindcss";
@import "react-liquid-switch/styles.css";
```

Without Tailwind: `import "react-liquid-switch/styles.css";`

## Theming

Colors are CSS variables, so a theme is a class:

```css
.theme-ocean { --liquid-accent: #0ea5e9; }
.theme-rose  { --switch-active-track-fill: linear-gradient(135deg, #f387a1, #d458b6); }
```

Dark theme: put the switch under a `.dark` ancestor (for example `<html class="dark">`).

## Development

- Install: `npm install`
- Tests: `npm test` (Vitest, jsdom)
- Type check: `npm run typecheck`
- Build to `dist/`: `npm run build`

When you change a prop, default, behavior or CSS variable, update [SWITCH.md](./SWITCH.md) in the same change.
