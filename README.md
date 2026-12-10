# React Liquid Switch

An accessible React switch with a **Liquid Glass** press effect, plus a **Classic** variant that shares the same API.

**[Documentation, live examples and playground → react-liquid-switch.vercel.app](https://react-liquid-switch.vercel.app/)**

- **Two looks, one API.** `liquid` (default): press, hold or drag and the thumb turns into a clear glass lens that
  bends the track behind it. `classic`: the same switch without the glass. Every prop means the same in both.
- **Feels physical.** Click, press and hold, or drag the thumb. Three interaction modes (`instant`, `smooth`,
  `liquid`), an optional bounce, tunable speeds and optional synthesized sounds.
- **Accessible.** A native `<button role="switch">`: keyboard (Space, Enter) and screen readers work as expected.
- **A real form field.** Inside a `<form>` it submits `name=value`, honors `required`, and resets with the form.
- **Fully themeable.** Sizes, margins, corner radii, stroke, colors, gradients and shadows are props, and every one is
  also a CSS variable, so a theme can be a class. Dark mode included.
- **No dependencies** besides React 19. All styling and motion is plain CSS: no CSS framework needed.

## Install

```bash
npm install react-liquid-switch
```

React 19 (`react`, `react-dom`) is a peer dependency.

## Quick start

Import the stylesheet once, anywhere in your app (for example in your entry file or root layout):

```tsx
import "react-liquid-switch/styles.css";
```

Then use the switch:

```tsx
import { Switch } from "react-liquid-switch";

export function Settings() {
  return <Switch aria-label="Notifications" />;
}
```

Give every switch an accessible name: `aria-label`, or a `<label htmlFor>` pointing at its `id`.

## Usage

### Variants

```tsx
<Switch aria-label="Liquid" />                    {/* Liquid Glass (the default) */}
<Switch variant="classic" aria-label="Classic" /> {/* the same switch, without the glass */}
```

### Uncontrolled and controlled

```tsx
// Uncontrolled: the switch keeps its own state.
<Switch defaultChecked onCheckedChange={(on) => console.log(on)} aria-label="Sound" />

// Controlled: you own the state.
const [enabled, setEnabled] = React.useState(false);
<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enabled" />
```

### In a form

```tsx
<form>
  <Switch name="newsletter" value="yes" defaultChecked aria-label="Newsletter" />
</form>
```

A checked switch submits `name=value` (`value` defaults to `"on"`); `required`, `disabled` and `form` work as on a
checkbox.

### Sizes and shape

```tsx
<Switch width={84} height={34} aria-label="Large" />
<Switch thumbOffset={3} thumbRadius={6} trackRadius={8} aria-label="Square" />
<Switch stroke strokeColor="#d4d4d8" aria-label="With a stroke" />
```

Lengths are numbers (px) or any CSS length (`"2.5rem"`).

### Colors and gradients

```tsx
<Switch liquidAccent="#d458b6" aria-label="Pink" />  {/* one color re-tints everything */}

<Switch
  activeTrackFill="linear-gradient(135deg, #f387a1, #d458b6)"
  inactiveTrackFill="#f4e2ec"
  thumbFill="#ffffff"
  aria-label="Gradient"
/>
```

Fills take any CSS color or gradient, translucent ones included. In Liquid, a gradient runs on seamlessly through
the glass lens.

### Interaction and sound

```tsx
<Switch interactionMode="smooth" aria-label="Smooth slide" />
<Switch interactionMode="liquid" bounce aria-label="Liquid with bounce" />
<Switch soundEnabled dragSoundEnabled soundStyle="glass" aria-label="With sound" />
```

| `interactionMode` | A plain click, tap or key press |
| --- | --- |
| `"instant"` (default) | The thumb jumps to the other end. |
| `"smooth"` | A quick slide; the color fades in step. |
| `"liquid"` | The thumb turns to glass and glides across. |

Press and hold, or drag the thumb, for the liquid effect in every mode.

## Props

Besides the props below, the switch takes every `<button>` prop (`id`, `className`, `style`, `aria-*`, event
handlers, `ref`).

| Group | Props |
| --- | --- |
| State | `checked`, `defaultChecked`, `onCheckedChange`, `disabled`, `required`, `name`, `value`, `form` |
| Variant | `variant` (`"liquid"` \| `"classic"`) |
| Size and shape | `width`, `height`, `thumbWidth`, `thumbHeight`, `thumbSize`, `thumbOffset`, `thumbMarginTop`, `thumbMarginRight`, `thumbMarginBottom`, `thumbMarginLeft`, `thumbTravel`, `trackRadius`, `thumbRadius`, `stroke` |
| Colors | `liquidAccent`, `activeTrackFill`, `inactiveTrackFill`, `thumbFill`, `liquidGlassFill`, `strokeColor`, `activeStrokeColor`, `thumbHoverColor`, `thumbHoverDuration` |
| Shadows | `thumbBoxShadow`, `trackBoxShadow` |
| Interaction | `interactionMode`, `liquidActivationDuration`, `dragThreshold`, `colorTransitionMode`, `releaseLiquidThumb`, `liquidThumbExit`, `liquidThumbEnter`, `bounce`, `bounceStrength`, `smoothSpeed`, `liquidSpeed` |
| Sound | `soundEnabled`, `dragSoundEnabled`, `soundVolume`, `soundStyle` |

Every prop, with its type, default and CSS variable, is in the
[API reference](https://react-liquid-switch.vercel.app/api) and in [SWITCH.md](./SWITCH.md). Try them live in the
[playground](https://react-liquid-switch.vercel.app/playground).

## Theming with CSS

Every look prop is also a CSS variable, so a theme can be a class, and a dark theme comes with a `.dark` ancestor
(for example `<html class="dark">`):

```css
.theme-ocean {
  --liquid-accent: #0ea5e9;
}
.theme-blossom {
  --switch-active-track-fill: linear-gradient(135deg, #f387a1, #d458b6);
  --switch-inactive-track-fill: #f4e2ec;
}
```

A prop set on a switch wins over CSS. See the
[customization guide](https://react-liquid-switch.vercel.app/customization).

## Using it with Tailwind CSS (optional)

Tailwind is **not** needed. If your app uses Tailwind CSS v4, import the stylesheet in your CSS **after** Tailwind:

```css
@import "tailwindcss";
@import "react-liquid-switch/styles.css";
```

The switch's styles are in `@layer components`, so this puts them in Tailwind's layer order: utility classes such as
`w-20` or `h-10` on a switch then win over its defaults.

## Next.js

The components are marked `"use client"`, so you can render `<Switch>` from server components. Import the
stylesheet in your root layout.

## Browser support

Current Chrome, Edge, Safari and Firefox. The styles use container query units, `@property`, relative color syntax,
`mask-composite` and `linear()` easing.

## Development

```bash
npm install
npm test           # Vitest + Testing Library (jsdom)
npm run typecheck
npm run build      # compiles to dist/
```

When you change a prop, default, behavior or CSS variable, update [SWITCH.md](./SWITCH.md) in the same change, and add a
line to [CHANGELOG.md](./CHANGELOG.md) under **Unreleased**.

## Links

- Documentation: [react-liquid-switch.vercel.app](https://react-liquid-switch.vercel.app/)
- Full reference: [SWITCH.md](./SWITCH.md)
- Release notes: [CHANGELOG.md](./CHANGELOG.md) and [on the docs site](https://react-liquid-switch.vercel.app/changelog)
- Author: [@metin1331](https://github.com/metin1331)
