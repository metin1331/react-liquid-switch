# React Liquid Switch (`react-liquid-switch`)

An accessible on/off toggle for React, with two looks: **Liquid** (default) and **Classic**. Both variants share
one API: every size, color and interaction prop means the same thing in each. The only difference is the Liquid
Glass effect.

> **Keep this file in sync with the code.** Any change to a prop, default, interaction mode, animation, CSS variable or
> behavior of the Switch must update this document in the same change: the props table, the defaults, the examples,
> and the sections that describe the behavior. See [Maintaining this document](#maintaining-this-document).

---

## Contents

1. [Introduction](#1-introduction)
2. [Installation and usage](#2-installation-and-usage)
3. [Props reference](#3-props-reference)
4. [Customization guide](#4-customization-guide)
5. [Interaction and animation](#5-interaction-and-animation)
6. [Examples](#6-examples)
7. [Design and architecture](#7-design-and-architecture)
8. [Maintaining this document](#maintaining-this-document)

---

## 1. Introduction

`Switch` is a toggle with no dependencies besides React. It renders a native `<button role="switch">`, so it is
keyboard- and screen-reader-accessible, and inside a form it adds a hidden checkbox, so it works as a form field.
(Versions before 0.2 were built on Radix UI's Switch; the native core keeps its behavior. See
[Native core](#native-core-no-radix).)

### The two variants

| | `variant="liquid"` (default) | `variant="classic"` |
| --- | --- | --- |
| At rest | A capsule thumb on a track | The same capsule thumb on the same track |
| Pressed, dragged, or toggled in `"liquid"` mode | The thumb grows into a clear **glass lens**. The track shows through it, and the lens stretches along its motion, then settles | The thumb keeps its shape; it takes a pressed shadow only if CSS sets one (`--switch-thumb-pressed-box-shadow`) |
| Sizes, margins, offsets, travel, corner radii, stroke | ✓ | ✓, identical |
| Track and thumb colors and gradients | ✓ | ✓, identical |
| `interactionMode`, `liquidActivationDuration`, `dragThreshold`, `colorTransitionMode`, `releaseLiquidThumb`, `liquidThumbExit`, `liquidThumbEnter`, `bounce`, `bounceStrength`, `smoothSpeed`, `liquidSpeed`, `soundEnabled`, `soundVolume`, `dragSoundEnabled`, `soundStyle` | ✓ | ✓, same timing and rules |
| Hold, drag, settle | ✓ | ✓, same rules |

In short, **Classic is the Liquid switch without the Liquid Glass effect**. It never deforms, stretches, morphs or
turns to glass. Everything else, including how it moves, is the same.

---

## 2. Installation and usage

### Requirements

- **React 19** (peer dependency). Nothing else: the package has no runtime dependencies.
- **The stylesheet**, `react-liquid-switch/styles.css`, imported once. All layout, colors and motion are CSS; the
  component only sets CSS variables and data attributes. It needs no CSS framework: it resets the root `<button>`
  itself.
- **A modern browser**: the styles use container query units, `@property`, relative color syntax
  (`oklch(from …)`), `mask-composite` and the `linear()` easing function (current Chrome, Edge, Safari and Firefox).

### Install

The package (`react-liquid-switch`, version 0.2.0) is not published to the npm registry yet (its `package.json` is
`"private": true`). Install it from a local copy of the package folder, or use it as an npm workspace package:

```bash
npm install ../path/to/react-liquid-switch
```

npm links a local folder by default; add `--install-links` to install a packed copy instead, so its dependencies
resolve from your project. It has no dependencies of its own; `react` and `react-dom` (19 or later) are peer
dependencies your app provides.

The package's `exports` point at its **TypeScript source** (`src/index.ts`) and its stylesheet
(`react-liquid-switch/styles.css`), so your bundler compiles it with your app. Vite does this as is. A Next.js app
lists it in `transpilePackages`:

```ts
// next.config.ts
const nextConfig = { transpilePackages: ["react-liquid-switch"] };
```

`npm run build` in the package folder compiles it to `dist/` (JavaScript, type declarations and the stylesheet),
which is what a published version would point its `exports` at.

### Import

```tsx
import { Switch } from "react-liquid-switch";
```

And the stylesheet, once for the whole app. With Tailwind CSS v4, import it in your CSS **after** Tailwind, so its
`@layer components` takes its place in Tailwind's layer order (utility classes such as `w-20` then still win):

```css
@import "tailwindcss";
@import "react-liquid-switch/styles.css";
```

Without Tailwind, import it from JavaScript or CSS anywhere before your own styles:

```tsx
import "react-liquid-switch/styles.css";
```

### Basic usage

```tsx
<Switch aria-label="Notifications" />            {/* Liquid (the default) */}
<Switch variant="classic" aria-label="Wi-Fi" />  {/* Classic */}
```

Give every switch an accessible name: `aria-label`, or a `<label htmlFor>` pointing to its `id`.

```tsx
<label htmlFor="dark-mode">Dark mode</label>
<Switch id="dark-mode" />
```

### Uncontrolled

The switch keeps its own state. Set the starting value with `defaultChecked` and listen with `onCheckedChange`.

```tsx
<Switch defaultChecked onCheckedChange={(on) => console.log("now", on)} aria-label="Sound" />
```

### Controlled

You own the state. Pass `checked` and update it in `onCheckedChange`.

```tsx
const [enabled, setEnabled] = React.useState(false);

<Switch checked={enabled} onCheckedChange={setEnabled} aria-label="Enabled" />
```

The switch never toggles on its own while controlled. A click or drag only calls `onCheckedChange`, and the thumb
moves when `checked` changes.

### In a form

```tsx
<form>
  <Switch name="newsletter" value="yes" defaultChecked />
</form>
```

`name`, `value` (default `"on"`), `required`, `disabled` and `form` work as on a checkbox: a checked switch submits
`name=value`, an unchecked one submits nothing, `required` blocks submitting until it is on, `form="id"` joins a form
it is not inside, and a form reset puts it back to its first state. Each change fires `input` and `change` on the
hidden checkbox (bubbling), and React's `onChange` on an ancestor such as `<form onChange>`. See
[Native core](#native-core-no-radix).

---

## 3. Props reference

Lengths (`SwitchLength`) accept a **number** (px) or any CSS **string** (`"2.5rem"`, `"calc(100% - 4px)"`,
`"var(--x)"`). Paints (`SwitchPaint`) accept any CSS **color or gradient**.

Each styling prop writes a CSS variable, shown as **[--var]**, inline on that switch. Instead of the prop, you can set
the same variable from your own CSS (`:root`, a class), which lets you theme many switches at once. A prop always wins
over your stylesheets; only the switch's own `style` prop, merged after the props, beats it.

### Variant

| Prop | Type | Default | Variants | Description |
| --- | --- | --- | --- | --- |
| `variant` | `"liquid" \| "classic"` | `"liquid"` | n/a | Which look to draw. Every other prop means the same in both. |

### Sizes and positioning

| Prop | Type | Default | Variants | Description |
| --- | --- | --- | --- | --- |
| `width` | `SwitchLength` | `64` | both | Track width **[--liquid-w]**. A `stroke` is added outside it. A Tailwind class like `w-20` also works (it sets the outer width, any stroke included). |
| `height` | `SwitchLength` | `28` | both | Track height **[--liquid-h]**. A `stroke` is added outside it. `h-10` also works (outer height, like `w-20`). |
| `thumbWidth` | `SwitchLength` | thumb height × 1.5 | both | Thumb width **[--liquid-tw]**. At the default sizes: 35.25. |
| `thumbHeight` | `SwitchLength` | track height − top − bottom margin | both | Thumb height **[--liquid-th]**. At the default sizes: 28 − 2.5 − 2 = 23.5. If only `thumbWidth` is set: `thumbWidth ÷ 1.5`. |
| `thumbSize` | `SwitchLength` | n/a | both | Shorthand for a **round** thumb (sets width and height). `thumbWidth`/`thumbHeight` win if also set. |
| `thumbOffset` | `SwitchLength` | `2.5` (left, top) / `2` (right, bottom) | both | Gap between track and thumb on all four sides; the default of every `thumbMargin*` **[--liquid-offset]**. Once set, it applies to all four sides. |
| `thumbMarginTop` | `SwitchLength` | `thumbOffset`, else `2.5` | both | Space above the thumb **[--liquid-margin-top]**. With the bottom margin it limits the thumb's height. |
| `thumbMarginRight` | `SwitchLength` | `thumbOffset`, else `2` | both | Gap to the track's right end **when on** **[--liquid-margin-right]**. |
| `thumbMarginBottom` | `SwitchLength` | `thumbOffset`, else `2` | both | Space below the thumb **[--liquid-margin-bottom]**. |
| `thumbMarginLeft` | `SwitchLength` | `thumbOffset`, else `2.5` | both | Gap to the track's left end **when off** **[--liquid-margin-left]**. |
| `thumbTravel` | `SwitchLength` | end to end | both | How far the thumb moves when checked, at most end to end **[--liquid-travel]**. |
| `trackRadius` | `SwitchLength` | fully rounded | both | Corner radius of the track **[--liquid-radius]**. In Liquid, the track seen through the lens keeps these corners. |
| `thumbRadius` | `SwitchLength` | fully rounded (a capsule) | both | Corner radius of the thumb **[--liquid-thumb-radius]**, e.g. `4` or `12`. Half the thumb's height or more is a capsule. In Liquid the glass lens keeps the thumb's shape as it grows (its corners grow with it), and so does the hole it leaves in the track; the clear windows' tips are never rounder than the lens's corners. Use a length (px, rem, …), not a percentage. |
| `stroke` | `boolean \| SwitchLength` | `false` (none) | both | A stroke round the track: `true` = **2px** (or the `--liquid-stroke-width` CSS variable), or any length **[--liquid-stroke-width]**. It looks like a border but is **part of the track**, its outer background, drawn **outside** `width`/`height`: the track and the thumb stay exactly as without it, and the switch grows by the stroke on every side (`height={28} stroke={2}` is 32px tall overall). In Liquid, seen through the lens, it **bends with the track**. Colors: `strokeColor`, `activeStrokeColor`. See [Stroke](#stroke). |

### Colors

| Prop | Type | Default | Variants | Description |
| --- | --- | --- | --- | --- |
| `activeTrackFill` | `SwitchPaint` | the accent | both | Track when **on** **[--switch-active-track-fill]**. Color or gradient. |
| `inactiveTrackFill` | `SwitchPaint` | pale tint of the accent (deep tint in dark mode) | both | Track when **off** **[--switch-inactive-track-fill]**. |
| `thumbFill` | `SwitchPaint` | near-white with a trace of the accent | both | The thumb **[--switch-thumb-fill]**. In Liquid, this is the thumb at rest; pressed, it becomes glass. |
| `liquidAccent` | CSS color | `oklch(62.3% 0.214 259.815)` (blue) | both | Base color of the theme **[--liquid-accent]**. All default colors above, and the tones of shadows and glass highlights, derive from it. A color, not a gradient. |
| `liquidGlassFill` | `SwitchPaint` | accent near-white at 8% | **liquid only** | Frosting of the glass lens while pressed **[--liquid-glass-fill]**. Accepted but has no effect on Classic, which has no glass. |
| `strokeColor` | CSS color | accent deep tone at 14% (near-white at 16% in dark mode) | both | The `stroke` when **off** **[--switch-stroke-color]**. A color, not a gradient. |
| `activeStrokeColor` | CSS color | `strokeColor` | both | The `stroke` when **on** **[--switch-active-stroke-color]**. Cross-fades with `strokeColor` like the track's fills (also while dragging, by `colorTransitionMode`). |
| `thumbBoxShadow` | CSS `box-shadow` value | none | both | The thumb's shadow **[--switch-thumb-box-shadow]**: any `box-shadow` value (offsets, blur, spread, color and alpha, several layers, `inset`). At rest and pressed; on Liquid it follows the glass lens as it grows. See [Shadows](#shadows-thumb-and-track). |
| `trackBoxShadow` | CSS `box-shadow` value | none | both | The track's shadow **[--switch-track-box-shadow]**: any `box-shadow` value, independent of the thumb's. Follows the track's outer edge (with a stroke, the stroke's). See [Shadows](#shadows-thumb-and-track). |
| `thumbHoverColor` | CSS color | none | both | The thumb's color while the pointer is over the switch **[--switch-thumb-hover-color]**: any CSS color (name, hex, `rgb()`/`rgba()`, `hsl()`, `oklch()`, …). Fades in on hover, back to the thumb's own fill on leave, in any state and mode. Without it, hovering changes nothing. See [Thumb hover color](#thumb-hover-color). |
| `thumbHoverDuration` | `number` (seconds) | `0.2` | both | How long the hover color fades in and out, in **seconds** (`0.5` = 500ms). The easing is fixed. Negative means `0`; `NaN` and the like mean the default. **[--switch-thumb-hover-duration]** |

### Interaction

| Prop | Type | Default | Variants | Description |
| --- | --- | --- | --- | --- |
| `interactionMode` | `"instant" \| "smooth" \| "liquid"` | `"instant"` | both | What a plain click, tap or key press does. See [Interaction modes](#interaction-modes). |
| `liquidActivationDuration` | `number` (ms) | `100` | both | How fast a **press-and-hold** (or drag) enters the pressed state in `"instant"` and `"smooth"` modes. Liquid: the lens grows. Classic: its pressed shadow, if it has one. Negative values count as 0. |
| `dragThreshold` | `number` (% of travel) | `30` | both | How far a **drag** must take the thumb from where it started, in **% of the thumb's travel** (not of the track's width), for the release to **toggle**. Short of it the thumb goes back and the state stays. `50` = the nearer end wins. Clamped to 1…100. Decides the state only, never the color. See [Drag threshold](#drag-threshold). |
| `colorTransitionMode` | `"edge" \| "drag"` | `"edge"` | both | How the track color follows a **drag** (independent of `dragThreshold`). `"edge"`: the color changes only **the moment the thumb reaches an end, while still dragging** (fading with the `"smooth"` mode's 0.24s glide, scaled by `smoothSpeed`), and stays **locked** to the last end reached until the thumb reaches the other end. `"drag"`: the color follows the thumb's position the whole way. See [Color transition while dragging](#color-transition-while-dragging). |
| `releaseLiquidThumb` | `"instant" \| "smooth"` | `"instant"` | both | How the thumb finishes a **drag** once released (`dragThreshold` picks the end it goes to). `"instant"`: no transition: final position, normal size, no lens. `"smooth"`: glides there with the liquid settle (a bounce only with `bounce`) while the pressed look fades. See [Release animation](#release-animation). |
| `liquidThumbExit` | `"shrink" \| "travel"` | `"shrink"` | both | How the thumb leaves its liquid state when a **press and hold** (no drag, at either end) is released and the switch toggles. `"shrink"`: the drag release's exit (as `releaseLiquidThumb="smooth"` after a drag past `dragThreshold`): it moves to the other end **while** it shrinks back. `"travel"`: it stays grown (and stretched) on the way, then shrinks once there (the `"liquid"` click's morph; the behavior before this prop). See [Release animation](#release-animation). |
| `liquidThumbEnter` | `"expand" \| "travel"` | `"travel"` | both | How the thumb crosses after a **simple click** (or tap, or key press) in `interactionMode="liquid"`. A pointer press grows the thumb from the first touch either way; the move starts when the click toggles. `"travel"` (default): the liquid click as it has always been: grown on the way and a moment past its arrival (420ms at speed 1), then shrinks. `"expand"`: it grows to full size on the way and shrinks **as it arrives** (the move's 350ms, or 600ms with `bounce`, at speed 1); a key press grows and moves together from the start. Holds are `liquidThumbExit`'s, drags `releaseLiquidThumb`'s. See [Release animation](#release-animation). |
| `bounce` | `boolean` | `false` | both | Whether the thumb **bounces** at the end of its liquid motion (a `"liquid"` click, a released hold, a `"smooth"` release). `false` (default): it eases out into the end (0.35s). `true`: it bounces back inward off the end (0.6s). Nothing else changes. See [Bounce](#bounce). |
| `bounceStrength` | `number` (0…4) | `1` | both | How strong the **bounce** is: how far the thumb springs back inward off the end, as a factor of the default (a dip of 7% of its travel, then 2.5%). `2` twice as far, `0.5` half, `0` no spring-back. Never past the end; the timing never changes. Clamped to **0…4**; other values (`NaN`, …) mean `1`. Only with `bounce`. See [Bounce](#bounce). |
| `smoothSpeed` | `number` (factor) | `1.5` | both | Speed of the `"smooth"` motion, a factor of its base duration (0.24s at `1`): `1.5` (default) 0.16s, `2` 0.12s, `0.5` 0.48s. The thumb's slide and the color change keep one shared duration and easing. Also the `"edge"` color fade at an end. Clamped to **0.5…2**; other values (`NaN`, …) mean the default. **[--liquid-smooth-speed]** See [Animation speed](#animation-speed). |
| `liquidSpeed` | `number` (factor) | `1.5` | both | Speed of the **liquid motion**, a factor of its base durations (the ones at `1`), every part scaled together (thumb, color, lens morph, stretch, how long a click stays liquid), wherever it runs: `"liquid"` clicks, and in every mode a released hold and a `"smooth"` release. Clamped to **0.5…2**; other values mean the default. **[--liquid-speed]** See [Animation speed](#animation-speed). |
| `soundEnabled` | `boolean` | `false` | both | Plays a short, soft sound each time an interaction **changes the state**: a click, tap or key press, a released hold, a drag released past `dragThreshold`. One sound per change, when it is committed; none while dragging or when the state stays. ON rises, OFF falls. Web Audio, no files, started on the first sound. `false`: no audio at all. See [Sound](#sound). |
| `soundVolume` | `number` (0…1) | `0.3` | both | The volume of both sounds (toggle and drag): `0` muted, `0.25` quiet, `0.5` medium, `0.75` loud, `1` full. The same for ON and OFF. Clamped to **0…1**; other values (`NaN`, …) mean `0.3`. See [Sound](#sound). |
| `dragSoundEnabled` | `boolean` | `false` | both | Sound while the thumb is **dragged**, independent of `soundEnabled`: "glass tinks", tiny glass tinks made of the toggle's own tone as the thumb crosses each of 8 steps along the track, rising in pitch toward the on end, louder the faster it moves, silent when it barely moves or stops. Uses `soundVolume`. `false`: no audio at all. See [Sound](#sound). |
| `soundStyle` | `"glass" \| "click" \| "soft"` | `"glass"` | both | The character of both sounds. `"glass"`: the gliding toggle tone and glass tinks as drag detents. `"click"`: a tiny, dry mechanical click (a ~4ms burst around 1.8kHz) instead: one per toggle, 2kHz to ON and 1.6kHz to OFF, and one at each drag detent. `"soft"`: a soft, round app-button tap (a pure sine that pops in with a quick pitch drop and fades over ~100ms): one per toggle, 655Hz to ON and 557Hz to OFF, and a ~30ms miniature of it at each drag detent. Every style keeps the drag sound's steps, speed-to-loudness and one-per-move rule. No effect without `soundEnabled` or `dragSoundEnabled`. See [Sound style](#sound-style-soundstyle). |

### Standard props (the native switch core)

| Prop | Type | Default | Description |
| --- | --- | --- | --- |
| `checked` | `boolean` | n/a | Controlled state. |
| `defaultChecked` | `boolean` | `false` | Initial state when uncontrolled. |
| `onCheckedChange` | `(checked: boolean) => void` | n/a | Called with the new state whenever it toggles (or a form reset changes it). Controlled: synchronously in the click, before any render; uncontrolled: once the change is committed. Never for the value it already has. |
| `disabled` | `boolean` | `false` | Not interactive; drawn at 50% opacity. |
| `required`, `name`, `value`, `form` | `boolean`, `string`, `string`, `string` | `value`: `"on"` | Form-field behavior, through the hidden checkbox (see [Native core](#native-core-no-radix)). `value` is also set on the `<button>`. |
| `ref` | `Ref<HTMLButtonElement>` | n/a | The `<button>` (React 19: a plain prop). |
| `id`, `className`, `style`, `aria-*`, event handlers, any other `<button>` attribute | n/a | n/a | Passed to the `<button>`. Your pointer and click handlers run first; call `e.preventDefault()` in `onClick` to cancel a toggle. |

**Removed in 0.2:** `asChild`, which came from Radix (render the switch as your own element). The native core always
renders a `<button>`; wrap the switch instead. Nothing else in the API changed.

`style` is merged after the color and size variables, so `style={{ "--switch-thumb-fill": "red" }}` beats `thumbFill`.

### Exported types

`SwitchProps`, `SwitchVariant`, `SwitchLength`, `SwitchPaint`, `SwitchSize`, `SwitchColors`, `SwitchBehavior`,
`SwitchOptions`, `SwitchInteractionMode`, `SwitchColorTransitionMode`, `SwitchReleaseLiquidThumb`,
`SwitchLiquidThumbExit`, `SwitchLiquidThumbEnter`, `SwitchSoundStyle`.

### Data attributes (for styling and tests)

| Attribute | Values | Meaning |
| --- | --- | --- |
| `data-variant` | `liquid` / `classic` | The variant. |
| `data-state` | `checked` / `unchecked` | The state (also on the thumb). |
| `data-disabled` | present when disabled | Disabled (also on the thumb). |
| `data-liquid-interaction` | the `interactionMode` | The configured mode. |
| `data-liquid-color-transition` | `edge` / `drag` | The configured `colorTransitionMode`. |
| `data-liquid-release-liquid-thumb` | `instant` / `smooth` | The configured `releaseLiquidThumb`. |
| `data-liquid-thumb-exit` | `shrink` / `travel` | The configured `liquidThumbExit`. |
| `data-liquid-thumb-enter` | `expand` / `travel` | The configured `liquidThumbEnter`. |
| `data-liquid-sound` | present / absent | Present when `soundEnabled` is on. |
| `data-liquid-drag-sound` | present / absent | Present when `dragSoundEnabled` is on. |
| `data-liquid-sound-style` | `glass` / `click` / `soft` / absent | `soundStyle` when `soundEnabled` or `dragSoundEnabled` is on; absent otherwise. |
| `data-liquid-bounce` | `on` / `off` | The `bounce` prop. |
| `data-liquid-stroke` | present / absent | Present when `stroke` is on. |
| `data-liquid-drag-threshold` | `1`…`100` | The `dragThreshold` in effect (after clamping). |
| `data-liquid-release` | `instant` / `smooth` | For ~320ms after a drag is released (or cancelled): its release is being drawn. Cleared by the next press. |
| `data-liquid-color-release` | `fade` / `instant` | With `data-liquid-release`: `fade`: an `"edge"` fade begun at an end carries on; `instant`: the color goes to the state's at once (`"edge"` released before reaching an end, or `"drag"` released short of the threshold). Absent: the release's own color transition. |
| `data-liquid-motion` | `instant` / `smooth` / `liquid` | The motion style in effect right now (`liquid` while pressed, dragged or settling). |
| `data-liquid-active` | present | Pressed state: held, dragged, or just toggled in `"liquid"` mode. |
| `data-liquid-dragging` | present | The thumb is following the pointer. |
| `data-liquid-holding` | present | A hold turned it pressed (uses `liquidActivationDuration`). |

The `liquid` in these names (and in the CSS variables) is historical. They apply to **both** variants.

---

## 4. Customization guide

### How the thumb is placed

```
 ┌──────────────────────── width ────────────────────────┐
 │            marginTop                                  │
 │  marginLeft ╭──────────╮                              │  height
 │             │  thumb   │  ── travel ──▶               │
 │             ╰──────────╯                              │
 │            marginBottom                               │
 └───────────────────────────────────────────────────────┘
```

- The thumb lives in the box its four margins leave inside the track.
- **Left margin** is the gap when **off**; **right margin** is the gap when **on**.
- **Top and bottom margins** only limit the thumb's height. The thumb is always **centered vertically**, with equal
  gaps above and below, even if the two margins differ.
- The thumb takes at most **70%** of the inner width, so it can still move (CSS `--liquid-max-thumb`). If the
  requested size doesn't fit, it **shrinks as a whole**, keeping its proportions.
- **Travel** = inner width − thumb width (or `thumbTravel`, if smaller).

### Track width and height

```tsx
<Switch width={64} height={32} />
<Switch width="4rem" height="2rem" />
<Switch className="w-16 h-8" />          {/* Tailwind classes work too */}
```

### Thumb width and height

```tsx
<Switch thumbWidth={36} thumbHeight={24} />  {/* capsule */}
<Switch thumbSize={24} />                    {/* circle */}
<Switch thumbWidth={40} />                   {/* height follows: 40 ÷ 1.5 ≈ 26.7, if it fits */}
```

### Individual margins and offset

```tsx
<Switch thumbOffset={3} />                               {/* 3px on every side */}
<Switch thumbOffset={2} thumbMarginLeft={4} />           {/* override one side */}
<Switch thumbMarginTop={3} thumbMarginRight={2.5} thumbMarginBottom={2} thumbMarginLeft={4} />
```

### Corner radius (track and thumb)

```tsx
<Switch trackRadius={6} thumbRadius={4} />    {/* a squarer switch: track and thumb each with their own corners */}
<Switch trackRadius={10} thumbRadius={12} />  {/* a 24px-tall thumb with 12px corners is a capsule again */}
```

`trackRadius` rounds the track and `thumbRadius` the thumb; both default to fully rounded. In Liquid the whole press
effect follows them: the lens keeps the thumb's corners as it grows and stretches, the hole it leaves in the track
has the same shape, and the track seen through the lens keeps the track's corners.

### Stroke

```tsx
<Switch stroke />                                                   {/* a 2px stroke in the default color */}
<Switch stroke={1} />                                               {/* any width */}
<Switch stroke strokeColor="#d1d5db" activeStrokeColor="#b83f95" /> {/* its own color when off and when on */}
<Switch height={28} stroke={2} />                                   {/* a 28px track and its thumb, 32px tall overall */}
```

The stroke looks like a border, but it is **part of the track**: a ring round the track's fills, in the track's own
layer. So it does everything the track does:

- **Size**: it is added **outside** the track. `width` and `height` stay the track's size, and the track, the thumb,
  its margins and its travel are exactly what they are without a stroke; the switch grows by the stroke's width on
  every side. `<Switch height={28} stroke={2} />` has the same track and thumb as `<Switch height={28} />` and is
  68 × 32 overall (at the default width of 64). A `className` like `w-20 h-10` sets the outer size, stroke included.
  The stroke's outer corners follow the track's (`trackRadius` + its width).
- **Color**: it cross-fades from `strokeColor` to `activeStrokeColor` with the state, exactly like the track's fills
  (and with `colorTransitionMode` while dragging).
- **Under the Liquid lens**: it has the track's hole, so the glass never shows it as a straight line. Seen through the
  lens, it **bends with the track**: it runs along the edges of the band, curves with the band's bent ends up to the
  lens's rim, and wraps round the band's end where the track ends inside the lens. It doesn't run along the lens's
  own rim, which isn't the track's edge. In the lens it keeps its own opacity, so a translucent stroke (like the
  default one) is just as faint there.
- **Even width**: its outer edge and the fills' edge are drawn as clip paths, not as the edges of painted boxes, so
  it is exactly its width on every side and round every corner, wherever the switch sits and at any display scale.
  (A 2px stroke at 125% is 2.5 device pixels; a painted box's edge is rounded to whole device pixels, which would make
  it 3 on one side and 2 on the other.) For this the fills are painted 1px past the track's size on every side, under
  the clip, and the lens lays its copy of the track the same way, so a gradient fill still runs on across the lens's
  edge; it spans 2px more than without a stroke, which doesn't show.
- **Translucent fills** show what is behind the switch, not the stroke: the stroke is only a ring, reaching 0.5px
  under the fills' edge (so no pale seam shows where they meet). In the lens it reaches just under the band's soft
  edge, so a translucent fill shows it only along that edge.

`stroke` turns it on; `--liquid-stroke-width` in CSS sets the width of `stroke={true}` (for example per theme).

### Track fills (active and inactive)

```tsx
<Switch activeTrackFill="#22c55e" inactiveTrackFill="#e5e7eb" />
<Switch activeTrackFill="linear-gradient(135deg, #f387a1, #d458b6)" inactiveTrackFill="var(--my-muted-color)" />  {/* any CSS paint, a variable too */}
```

Gradients are painted across the **whole track**. In the Liquid variant, the track seen through the glass lens is
the same paint at the same place, so a gradient continues seamlessly through the lens.

**Translucent fills** (a color or gradient with alpha, like `linear-gradient(135deg, #00b7d799, #7d8bd999)`) show
what is behind the switch:

- Settled, only the state's fill is drawn, never the other one under it; while the color changes, the two cross-fade.
- Through the Liquid lens the track keeps the same translucency and crisp edges. No part of it is drawn twice there
  (the band is cut where the bent ends are), and the lens's merge works on the shapes, then puts the paint's own
  opacity back, so the band and its ends match the track outside the lens.
- The lens needs some opacity to tell the track from its own clear glass: a fill **40% opaque or more** shows in
  full, between 30% and 40% it shows fainter, and under 30% (like `rgb(0 0 0 / 0.12)`) the lens shows clear glass
  where the track would be. The track outside the lens is unaffected.
- With a stroke, a translucent fill still shows what is behind the switch: the stroke is a ring round it (see Stroke).

### Shadows (thumb and track)

```tsx
<Switch
  thumbBoxShadow="0 0 12px 2px rgba(212, 88, 182, 0.35)"
  trackBoxShadow="0 0 24px 4px rgba(212, 88, 182, 0.35)"
/>
<Switch trackBoxShadow="inset 0 1px 3px rgb(0 0 0 / 0.25)" />   {/* a track pressed into the page */}
```

- **None by default**: without the props (or with `undefined`), neither the thumb nor the track has a shadow:
  their `box-shadow` is `none`. The stylesheet never sets a shadow of its own.
- **Any CSS `box-shadow`**: the value is used exactly as given, so offsets, blur, spread, color and alpha, several
  comma-separated layers and `inset` all work. Nothing limits the size or color.
- **Independent**: `thumbBoxShadow` sets `--switch-thumb-box-shadow`, `trackBoxShadow` sets
  `--switch-track-box-shadow`; either works alone. Both can also be set from CSS (a class, `:root`), like the fills.
- **Thumb**: drawn on a layer of the thumb's own shape and size, over its other layers (so `inset` shows too). Both
  variants, at rest and pressed, in every interaction mode; on Liquid it follows the glass lens as it grows and
  stretches. The Classic thumb's pressed look is `--switch-thumb-pressed-box-shadow` if CSS sets one (by default the
  same shadow; for example a deeper one to show the press). The Liquid glass keeps its own rim light and hairline,
  which are part of the glass, not a shadow.
- **Track**: drawn on a layer the switch's size, with its corners (`trackRadius`; with a stroke, out to the stroke's
  outer edge), over the track's fills and under the thumb, so the thumb's shadow falls on it. In Liquid it is not cut
  by the thumb's hole, so an `inset` track shadow is also seen through the lens's clear parts at the track's edge.

### Thumb fill

```tsx
<Switch thumbFill="#fff" />
<Switch thumbFill="linear-gradient(#ffffff, #fde68a)" />
```

### Thumb hover color

```tsx
<Switch thumbHoverColor="oklch(98.5% 0.002 247.839)" thumbHoverDuration={0.5} />
<Switch thumbHoverColor="#fde68a" />                       {/* default duration, 0.2s */}
<Switch thumbHoverColor="rgba(212, 88, 182, 0.35)" />       {/* translucent: tints the thumb's fill */}
```

- While the pointer is over the switch, the thumb **fades to `thumbHoverColor`**; when it leaves, the thumb fades
  back to its own fill (`thumbFill`). Checked or not, in every interaction mode, both variants.
- **Only the duration is configurable** (`thumbHoverDuration`, in seconds, default `0.2`). The easing is fixed
  (`ease`).
- **How it's drawn**: a layer over the thumb's resting surface (`::after` of the Liquid `.mm-liquid-cover` and of
  the Classic `.mm-switch-knob`), in the thumb's shape, filled with the hover color. Only its opacity is animated
  (0 → 1 on hover). So it works over any `thumbFill`, gradients included, and returns to exactly the original look.
  It never shares a transition with the thumb's motion, the Liquid morph, a drag or the track's color.
- **Pressed**: the Liquid thumb still turns into its glass lens. The hover layer is part of the thumb's surface,
  which fades out as the lens grows and back in as it shrinks, so the glass is never tinted. The Classic knob keeps
  the hover color while pressed.
- **Not shown** while disabled, or on devices without hover (`@media (hover: hover)`), so a tap doesn't leave it
  stuck on.
- **Without `thumbHoverColor`** the layer is transparent: hovering looks exactly as before.

### One accent for everything

```tsx
<Switch liquidAccent="#16a34a" />   {/* green on-track; pale green off-track; tinted thumb, shadows and glass */}
```

### Theming from CSS

Set the variables once, for every switch inside a scope:

```css
.brand {
  --liquid-accent: #7c3aed;
  --switch-active-track-fill: linear-gradient(135deg, #a78bfa, #7c3aed);
  --switch-thumb-fill: #fff;
  --liquid-w: 60px;
}
```

Precedence: **`style` > prop > class > `:root` > built-in default**. (The `style` prop is merged after the props' variables, so
`style={{ "--switch-thumb-fill": "red" }}` beats `thumbFill`.)

Advanced variables (CSS only):

| Variable | Default | Effect |
| --- | --- | --- |
| `--liquid-max-thumb` | `0.7` | Largest share of the inner width the thumb may take. |
| `--liquid-scale` | `1.65` | How much the Liquid lens grows when pressed (Liquid only). |
| `--liquid-morph-dur` | `0.2s` ÷ `liquidSpeed` | Duration of the press morph for clicks. |
| `--liquid-glass-shade` | `0.1` (`0.25` under `.dark`) | Strength of the lens's shades (Liquid only). |
| `--liquid-glass-sheen` | `0.08` (`0.12` under `.dark`) | Strength of the soft light in the middle of the lens's band (Liquid only). |
| `--liquid-smooth-dur` | `0.24s` ÷ `smoothSpeed` | Duration of the `"smooth"` slide, and of the color fade when the thumb reaches an end in `colorTransitionMode="edge"` (both use the `--liquid-glide` easing). |
| `--switch-thumb-hover-color`, `--switch-thumb-hover-duration` | none, `0.2s` | The thumb's hover color and its fade (what `thumbHoverColor`, `thumbHoverDuration` set). |
| `--switch-thumb-pressed-box-shadow` | the thumb's shadow | The Classic thumb's shadow while pressed (held, dragged, a `"liquid"` click), for example a deeper one. |

### Dark theme

Under a `.dark` ancestor, the default off-track becomes a deep tint of the accent, and the Liquid glass shades are
stronger. Explicit fills are used as given.

---

## 5. Interaction and animation

### Shared behavior (both variants)

| Action | What happens |
| --- | --- |
| **Click / tap / Space / Enter** | Toggles. How it animates depends on `interactionMode`. |
| **Press and hold** (300ms without moving) | `instant`/`smooth`: enters the **pressed state** at `liquidActivationDuration` (`liquid` mode is pressed from the first touch). Releasing on the switch toggles it; how the thumb leaves its pressed state is [`liquidThumbExit`](#release-animation). |
| **Drag** (pointer moves 8px or more) | Enters the pressed state; the thumb **follows the pointer**. The track color follows [`colorTransitionMode`](#color-transition-while-dragging). On release, the thumb goes to the other end and the switch toggles if it was taken at least [`dragThreshold`](#drag-threshold) (30% of the travel by default) from where it started; otherwise it goes back and nothing changes. How the thumb gets there is [`releaseLiquidThumb`](#release-animation). |
| **Release / settle** | After a drag: instantly by default (`releaseLiquidThumb="instant"`), or with the liquid settle (`"smooth"`). After a hold: shrinking on the way by default (`liquidThumbExit="shrink"`), or grown on the way (`"travel"`). After a hold or a `"liquid"` toggle, the thumb **eases out into the end** (or, with `bounce`, settles with a **soft bounce that never leaves the track**). |
| **Release outside the switch** | Ends the press cleanly; nothing toggles. |
| **Second finger** | Ignored while a press is in progress. |
| **Disabled** | No interaction at all. |
| **`prefers-reduced-motion`** | All transitions are off; nothing grows. Toggles are instant. |

### Variant-specific effects

| State | Liquid | Classic |
| --- | --- | --- |
| Pressed (held, dragged, `"liquid"` click) | Thumb grows ×1.65 into a clear glass lens; the track flows into it; frosting, rim light and shades appear | Its pressed shadow (`--switch-thumb-pressed-box-shadow`), if CSS sets one. Shape and size are unchanged |
| While dragging | The lens stretches along the motion and squashes across it | No stretch |
| Mid-drag (thumb between the ends) | One glass object: the track shows through the lens as a band that flares out to the lens's full height at each end the track still reaches past, with the thumb's frosted fill left as two islands above and below it (rounded tips, inset from the lens ends). Dark seams where the lens meets the track caps, thin specular arcs along the top and bottom rim, a soft sheen in the band | No change |
| `"liquid"` click | Lens morph + short stretch + settle (bounce with `bounce`) | Pressed shadow (if any) + settle (bounce with `bounce`) |

### Interaction modes

| Mode | Click / key press | Hold / drag |
| --- | --- | --- |
| `"instant"` (default) | Thumb and color switch at once, no animation. | Pressed state after 300ms (or on drag), at `liquidActivationDuration`. |
| `"smooth"` | Fast, smooth slide (0.24s, ease-in-out; `smoothSpeed` scales it). Position and color animate together, with no overshoot and no pressed state. | Same as `"instant"`. |
| `"liquid"` | Pressed from the first touch. The thumb moves across and eases into the end (0.35s; with `bounce`, a 0.6s bounce), and the color fades quickly (0.15s). Liquid also morphs into the lens (0.2s); Classic shows its pressed shadow, if it has one. `liquidSpeed` scales all of it. | Pressed from the first touch (no 300ms wait). |

### `liquidActivationDuration`

- Applies only when a **hold or drag** turns the switch pressed in **`"instant"` or `"smooth"`** mode.
- **Liquid**: how fast the thumb grows into the lens. **Classic**: how fast it takes its pressed shadow, if it has one.
- Default **100ms**. A click's morph always uses `--liquid-morph-dur` (200ms), and `"liquid"` mode is pressed from
  the first touch, so this prop doesn't affect them.

```tsx
<Switch interactionMode="smooth" liquidActivationDuration={250} />  {/* a slower, softer grab */}
```

### Animation speed

`smoothSpeed` and `liquidSpeed` make the two animated motions faster or slower. Each is a **factor of the base
durations** (the durations at `1`, listed below and throughout this document): `2` is twice as fast, `0.5` half as
fast. **Both default to `1.5`**: without the props, every duration of both motions is the base one ÷ 1.5 (the smooth
slide 0.16s, the liquid move about 0.23s, a liquid click's bubble 280ms). The stylesheet uses 1.5 as its fallback for
`--liquid-smooth-speed` and `--liquid-speed`, and the component's timers use the same default (`DEFAULT_SPEED`). They
are clamped to **0.5…2**; any other value (`NaN`, `Infinity`) means the default. `1` gives the base durations.

| Prop | Motion | Durations at 1 (÷ the factor; default 1.5) | At 0.5 / 2 |
| --- | --- | --- | --- |
| `smoothSpeed` | `"smooth"` clicks; the `"edge"` color fade at an end (any mode) | slide and color: 0.24s | 0.48s / 0.12s |
| `liquidSpeed` | the liquid motion: `"liquid"` clicks; in every mode, a released hold and a `"smooth"` release | thumb 0.35s (0.6s with `bounce`), color 0.15s, lens morph 0.2s, stretch 0.12s; a click stays liquid 420ms (`liquidThumbEnter="travel"`; the move's 350ms with `"expand"`), its settle 650ms | thumb 0.7s (1.2s) / 0.175s (0.3s) |

How the thumb and the color stay together:

- **Smooth**: the thumb and the color are one motion: one duration (`--liquid-smooth-dur`) and one easing
  (`--liquid-glide`), at any speed. The color is exactly as far along as the thumb at every moment.
- **Liquid**: the thumb's way to the end is fast, then it eases (or bounces) into place; that tail is longer than
  the way there. The color fades over the way there (0.15s, ease-out: the bounce reaches the end at about 18% of its
  0.6s, the settle's ease-out about as fast), so it arrives **with the thumb**, not with the end of the bounce. One
  factor scales the thumb, the color, the lens and the component's timers together, so that relation holds at every
  speed; a separate color speed would let them drift apart, so there is none.
- `liquidActivationDuration` (how fast a hold grows the lens in `"instant"`/`"smooth"`) keeps its own duration.

```tsx
<Switch interactionMode="smooth" />                     {/* the default, 1.5: a 0.16s slide */}
<Switch interactionMode="smooth" smoothSpeed={1} />     {/* the base speed: a 0.24s slide */}
<Switch interactionMode="liquid" liquidSpeed={0.75} bounce />  {/* a slower, heavier liquid: 0.8s bounce */}
```

### Drag threshold

`dragThreshold` decides whether a released drag **toggles**. It is a percentage of the thumb's **travel**: the
distance the thumb really moves between its two ends, so it accounts for the track's width, the thumb's width, the
left and right margins (`thumbMarginLeft`, `thumbMarginRight`, `thumbOffset`) and `thumbTravel`. It's measured from
the layout at the start of each press, so classes and CSS variables count too.

```
travel = track width − thumb width − left margin − right margin      (or thumbTravel, if smaller)
moved  = how far the thumb is from the end it started at, in % of travel
release: moved ≥ dragThreshold → the other end (toggle) · otherwise → back to the start (no change)
```

Example: the default 64 × 28 track with its 35.25px thumb and 2.5px left / 2px right margins has 24.25px of travel,
so the default 30% is about 7.3px.

| Release | Off switch (thumb started left) | On switch (thumb started right) |
| --- | --- | --- |
| Thumb under 30% from its start | Back to the left, stays **off** | Back to the right, stays **on** |
| Thumb 30% or more from its start | Goes to the right end, turns **on** | Goes to the left end, turns **off** |

- `dragThreshold={50}` is the **nearer end wins** rule, exactly the behavior before the prop existed (on iff the
  thumb is at or past halfway).
- Values are clamped to 1…100; at 100 only a drag all the way to the other end toggles. Non-numbers use the default.
- It's measured on the **release position** only: a drag taken to the far end and brought back under the threshold
  doesn't toggle.
- A press only becomes a drag once the pointer moves **8px** (`DRAG_START_PX`), so the few pixels a finger drifts
  during a tap stay a click (which toggles). So on a small switch, where 8px is more than the threshold, a drag
  always starts past it; the threshold then matters when the thumb is brought back toward its start before letting
  go. On wide switches (or with a high threshold) it also decides drags that only go a short way.
- It decides the **state only**. The color is `colorTransitionMode`'s (see below), and the animation is
  `releaseLiquidThumb`'s.

```tsx
<Switch />                       {/* 30% (default) */}
<Switch dragThreshold={20} />    {/* a deliberate drag: 20% of the travel */}
<Switch dragThreshold={50} />    {/* the nearer end wins */}
```

### Color transition while dragging

`colorTransitionMode` decides **how** the track color follows a drag. It works the same in both variants and with
any fills: solid colors and gradients cross-fade the same way. Clicks and key presses are not affected: their color
animates as `interactionMode` says.

| Mode | While dragging | On release |
| --- | --- | --- |
| `"edge"` (default) | The color changes **only when the thumb reaches an end**: still dragging, it fades gradually to that end's color, with exactly the `"smooth"` mode's timing (0.24s, `--liquid-glide`, `--liquid-smooth-dur`). Then it is **locked** to that end's color while the thumb moves away and across the track, and changes again only when the thumb reaches the **other** end. Between the ends it never follows the thumb. | If an end was reached and its color is the resulting state's, any fade under way carries on (not restarted). Otherwise (no end reached, or the drag lands on the other state than the last end reached), the color goes **at once** to the resulting state's, without a fade. |
| `"drag"` | The color **follows the thumb continuously**: even a 1% move blends in 1% of the on color (half-way = half-blended). | Toggled: the color finishes the change (at once with `releaseLiquidThumb="instant"`, a quick 0.15s fade with `"smooth"`). Short of the threshold: the thumb returns and the color is back **at once**, with no animation or delay. |

Details of `"edge"`:

- **An end** is where the thumb really stops, margins, offsets and `thumbTravel` included: the drag's progress is
  measured against the thumb's laid-out travel and clamped, so dragging past the end counts as at the end, and
  within half a pixel of it too (`EDGE_SLOP_PX`), so sub-pixel rounding can't miss it.
- **Locked to the last end reached.** Starting at the right and dragging left: reaching the left end fades in the
  left (off) color; leaving it and crossing the middle keeps the off color; only reaching the right end again fades
  the on color back. The same from the left. A pointer jittering at an end can't flicker the color.
- It follows the **thumb's position**, not the state or `dragThreshold`: a drag past the threshold that stops short
  of the end changes no color until the release.
- Only the color waits for the ends. The thumb, and in Liquid the lens's end fills, rim and shading, follow the
  thumb's position all the time.

### Drag threshold and color are independent

`dragThreshold` decides the **state** on release; `colorTransitionMode` decides the **color** while dragging. Neither
reads the other. With `dragThreshold={10}`:

| Thumb moved (still dragging) | `"edge"` color | `"drag"` color | State if released here |
| --- | --- | --- | --- |
| 1%, 5%, 9% | unchanged | 1%, 5%, 9% blended | unchanged |
| 10%, 50%, 99% | unchanged | 10%, 50%, 99% blended | toggles |
| reaches the end | fades to the end's color (0.24s) | 100% | toggles |
| then back to 50%, 5% | stays the reached end's color (locked) | 50%, 5% blended | toggles at 50%; unchanged at 5% (the color goes back at once) |

```tsx
<Switch />                              {/* edge (default) */}
<Switch colorTransitionMode="edge" />   {/* edge, explicitly */}
<Switch colorTransitionMode="drag" />   {/* the color follows the thumb */}
```

### Release animation

Two props decide how the thumb leaves its pressed (Liquid: grown glass) state when it is let go: `releaseLiquidThumb`
for a **drag**, `liquidThumbExit` for a **press and hold** released without dragging.

#### `releaseLiquidThumb` (a drag)

`releaseLiquidThumb` decides how the thumb
**finishes a drag** once it's released (or the drag is cancelled). Where it ends doesn't depend on it:
`dragThreshold` picks the end, whose state the switch takes.

| Value | On release |
| --- | --- |
| `"instant"` (default) | Everything ends **at once**, like the iOS switch: the thumb jumps to its end, returns to its normal size, and (Liquid) its lens, glass and stretch are gone. No transition, no delay, no intermediate frame. |
| `"smooth"` | The thumb **glides** to its end with the liquid settle (0.35s ease-out; with `bounce`, a soft 0.6s bounce) while it shrinks back (0.2s) and (Liquid) the lens fades; the switch stays in `liquid` motion for the settle (650ms). |

How the behavior props split the work (each does one thing; they combine freely):

- `interactionMode`: clicks, taps, key presses, and how a press-and-hold turns pressed. `releaseLiquidThumb` doesn't
  touch them: after an instant release, the next click animates as its mode says.
- `dragThreshold`: whether a released drag toggles.
- `colorTransitionMode`: the color, during the drag and on release (see above). Under `"instant"`, an `"edge"` fade
  already under way carries on; it is the only thing that animates. The `"drag"` mode's color finishes at once.
- `releaseLiquidThumb`: the thumb's position, size and (Liquid) lens when a drag ends.
- `liquidThumbExit`: the same, when a press and hold ends without a drag (see below). A hold that turns into a drag
  ends as a drag.

Implementation: on release the component sets `data-liquid-release` for about 320ms (`RELEASE_MS`). Under
`"instant"` the stylesheet sets `transition: none` on the switch and every animated part (thumb, track hole, lens
parts, glass, tint, cover, the Classic knob's shadow), with a higher specificity than the motion-style rules, so
nothing from `"smooth"` or `"liquid"` motion can apply; a running `"edge"` color fade is the only transition it
keeps. `"smooth"` keeps the motion-style transitions as they were.

```tsx
<Switch />                                  {/* instant (default) */}
<Switch releaseLiquidThumb="smooth" />      {/* the liquid settle */}
```

#### `liquidThumbExit` (a press and hold)

A press held 300ms (`HOLD_MS`) without moving, at either end, then released on the switch, toggles it. Two exits:

| Value | On release |
| --- | --- |
| `"shrink"` (default) | **The drag release's exit**, reused as is: the pressed state ends on release, so the thumb moves to the other end (the liquid settle: 0.35s ease-out, or with `bounce` 0.6s) **while** it shrinks back to its normal size (0.2s) and (Liquid) the lens fades, exactly as after a drag released past `dragThreshold` with `releaseLiquidThumb="smooth"`. The switch stays in `liquid` motion for the settle (650ms). |
| `"travel"` | The behavior before this prop: the click that follows the release plays the `"liquid"` click's morph (`BUBBLE_MS`, 420ms): the thumb stays **grown** (and stretched along its motion) while it travels to the other end, then shrinks back there (0.2s) and leaves the liquid state. |

Both divide by `liquidSpeed` like the rest of the liquid motion. `releaseLiquidThumb` doesn't apply here (a hold's
release has no `data-liquid-release`), so `"shrink"` animates even with the default `releaseLiquidThumb="instant"`.
In `interactionMode="liquid"` every press is pressed from the first touch; it counts as a hold once it lasts 300ms. A
quicker press is a click and keeps the liquid click's morph (as `"travel"`).

Implementation: `"shrink"` adds no animation of its own. A drag's click returns without the bubble (the release
already started the settle); a released hold's click does the same under `"shrink"` (`heldPress`, set when the press
has been held `HOLD_MS`), and under `"travel"` starts the bubble as before.

```tsx
<Switch />                                  {/* shrink (default): moves across while shrinking */}
<Switch liquidThumbExit="travel" />         {/* travels grown, shrinks at the end */}
```

#### `liquidThumbEnter` (a simple click, liquid mode)

In `interactionMode="liquid"` a click, tap or key press toggles with the liquid morph (the "bubble": the thumb grown,
stretched along its motion, settling as liquid). A pointer press can't be told from a hold until it's released, so
the thumb grows from the first touch either way, as it always has; a release before 300ms is a click, and its toggle
starts the move. `liquidThumbEnter` decides how long it stays grown from there:

| Value | After the click |
| --- | --- |
| `"travel"` (default) | The liquid click as it has always been: grown all the way and a moment past its arrival (`BUBBLE_MS`, 420ms), then it shrinks. |
| `"expand"` | It moves to the other end while it finishes growing (the 0.2s morph, begun at the touch), and **shrinks as it arrives**: the bubble lasts until the thumb comes to rest, 225ms without `bounce` (when the 350ms ease-out has it 98% of the way: the rest is sub-pixel creep), 600ms with `bounce` (the bounce plays out over the whole move). A key press, with no touch before it, grows and moves **together** from the start. |

Durations at speed 1; both divide by `liquidSpeed` (1.5 by default). Only simple clicks are affected: a press and hold (300ms) ends as `liquidThumbExit`
says, a drag as `releaseLiquidThumb` says, and the `"instant"`/`"smooth"` modes' clicks aren't liquid at all. Both
reuse the same bubble (`startBubble`); `"expand"` only sets its length to when the thumb comes to rest
(`SETTLE_ARRIVE_MS`, `BOUNCE_MOVE_MS` in `switch.tsx`, kept in sync with `--liquid-settle-dur`/`--liquid-settle-ease`
and `--liquid-move-dur`). `bounce` only picks which of the two, as it picks the move: it never turns `"expand"` on or
off. (Before, without `bounce`, the bubble lasted the settle's whole 350ms, about 125ms past the thumb visibly
stopping and only 70ms short of `"travel"`'s 420ms, so the two looked the same.)

```tsx
<Switch interactionMode="liquid" />                           {/* travel (default): the liquid click as always */}
<Switch interactionMode="liquid" liquidThumbEnter="expand" /> {/* shrinks as it arrives */}
```

### Sound

```tsx
<Switch soundEnabled />                                     {/* toggles sound, at 30% volume */}
<Switch soundEnabled soundVolume={0.5} />                   {/* medium */}
<Switch dragSoundEnabled />                                 {/* only drags sound */}
<Switch soundEnabled dragSoundEnabled soundVolume={0.4} />  {/* both, one volume */}
<Switch soundEnabled dragSoundEnabled soundStyle="click" /> {/* both as mechanical clicks */}
<Switch soundEnabled dragSoundEnabled soundStyle="soft" />  {/* both as soft app-button taps */}
```

Two independent layers, both off by default: `soundEnabled` (a sound for each state change) and `dragSoundEnabled`
(a sound while the thumb is dragged). With neither, no audio context is created and nothing is processed.
`soundVolume` sets the volume of both, and `soundStyle` their character (glass tones by default, clicks, or soft taps: see
[Sound style](#sound-style-soundstyle)).

**When it plays.** Once per state change, at the moment it is committed: a click, tap or key press, a released
press and hold, and a drag released past `dragThreshold` (when its click toggles). All of them go through one place,
the toggle itself (the core's `onCheckedChange`), where the sound is played, so an interaction can never sound twice.
No sound while dragging, for a drag that comes back or stops short of the threshold, a cancelled press, a release
away from the switch, or a disabled switch. Controlled (`checked`): the toggle only asks the parent; the sound plays
when the `checked` prop takes the asked value (in the next render), and not at all if the parent keeps the state.
A later press drops a request the parent never applied, and a change the parent makes on its own makes no sound.

**What it sounds like (`soundStyle="glass"`, the default).** About 70ms audible (under 0.1s), synthesized (`src/sound.ts`), in two layers: a crisp, quiet tap (a few ms of
band-passed noise: a touch on glass) and a rounded tone that glides as the thumb slides (a sine with a little of its
octave, under a low-pass filter, fading out fast). ON glides up (520 → 860Hz) and is brighter; OFF glides down
(760 → 440Hz) and is darker: one family, two directions. No mechanical click, pop or beep.

**Volume.** `soundVolume` (0…1, default 0.3) is the gain of each sound's single output; the layers' own levels are
only their balance in the mix and together peak under full scale, so `1` doesn't clip. `0` (or less) plays nothing.
It can change at any time; the next sound uses it.

**Browser audio.** One `AudioContext` for the page, shared by every switch, created on the first sound. That happens
inside the click, tap or key press, so browsers' autoplay rules allow it; a context the browser suspended is resumed
there. Each sound's nodes stop by themselves and are disconnected when it ends; the context is closed when the last
switch that uses sound (`soundEnabled` or `dragSoundEnabled`) unmounts. Rapid toggles each get their own nodes, so they never cut each other off.
Without Web Audio (or if a context can't be created) the switch is silent and works as usual. Sound changes nothing
else: animations, modes, drags and timing are the same with or without it.

#### Drag sound (`dragSoundEnabled`)

**When it plays.** From the moment a press becomes a drag (the pointer moved 8px) until the press ends (release on
the switch or away from it, cancel, unmount). A click, or a hold that isn't dragged, makes no drag sound.

**What it sounds like: glass tinks.** Made of the toggle sound's own pieces, so the two belong together, but as
tiny, even steps rather than one gesture, so they are told apart by ear. The track has 8 even steps; each time the
thumb crosses one, it plays a tiny glass tink, ringing about 70ms:
- **The tone**: the toggle's sine, an octave up, so laptop and phone speakers (which barely play the toggle's lower
  register) carry it. A fast attack (1.5ms) and an exponential decay over 70ms.
- **A glass's ring**: two quieter inharmonic partials above it (2.76× and 5.4× its pitch, the overtones of a struck
  glass), dying faster (30ms, 14ms), so it rings like glass and not like a beep.
- **A touch of the toggle's tap**: its band-passed noise, much quieter and shorter (6ms), colored like the toggle's
  tap: OFF's 3kHz at the off end up to ON's 4.2kHz at the on end.
- **Pitch** by where the step is: 880Hz at the off end up to 1720Hz at the on end (the toggle tones' 440–860Hz range,
  an octave up), so a drag toward ON rises and one toward OFF falls.
- **Level** by how fast the thumb moves (full at about 4 travels per second, a curve below it, so slow moves are soft
  but still heard); a thumb that barely moves (under 5% of full) plays nothing. At full speed and volume a tink
  peaks around 0.25, well under the toggle sound, about as loud as a click tick on small speakers.
- **At most one tink per move**, however many steps a fast move crosses, so it never rattles; and nothing where the
  thumb stops at an end, since it no longer crosses steps.
- Each tink ends by itself, so a release never cuts one off.

In the click and soft styles, each detent is a click or a miniature soft tap instead: see
[Sound style](#sound-style-soundstyle).

With both sounds on, a drag across plays its detents and then the toggle sound once, on release.

**Audio.** The same shared context as the toggle sounds, never one per drag. It is readied on the press
(`pointerdown`, a gesture the autoplay rules accept), since the drag starts later, on a `pointermove`. Each tink's
nodes are disconnected when it ends; the context closes when the last switch using any sound unmounts.

#### Sound style (`soundStyle`)

```tsx
<Switch soundEnabled soundStyle="click" />                    {/* toggles click */}
<Switch soundEnabled dragSoundEnabled soundStyle="click" />   {/* toggles and drags click */}
<Switch soundEnabled dragSoundEnabled soundStyle="soft" />    {/* soft taps, miniature taps on drags */}
```

`"glass"` (the default) is the toggle tone and glass tinks described above. `"click"` replaces both with a tiny,
dry mechanical click, like a hardware control's: a few cycles of a sine around 1.8kHz, swelling linearly for 1.2ms
and decaying exponentially to silence about 4ms later; one oscillator, no noise, no filter, no octave. Its envelope
and spectrum (a peak at 1.8kHz, half-level at about 1.4 and 2.2kHz) were matched to a reference control-click
recording; no audio file is shipped.
- **Toggle** (`soundEnabled`): one click per state change, at the same commit point as the glass sound, at the
  volume: 2kHz to ON, 1.6kHz to OFF, so the two directions still differ, subtly.
- **Drag** (`dragSoundEnabled`): one click at each detent crossed, pitched between the two by where it is (1.6kHz at
  the off end up to 2kHz at the on end), with the same 8 steps, speed-to-loudness and one-per-move rule as the
  tinks. With both sounds on, a drag across ticks at its detents and then clicks once, at full volume, on release.

`"soft"` replaces both with a soft, round app-button tap. It is one pure sine (no noise, no filter, no overtones)
shaped in two ways, both matched to a reference app-button tap recording (no audio file is shipped):
- **The pop**: its pitch drops from 2.75× to its own in 4ms (through 1.27× at 2.2ms), which is what makes it sound
  like a soft press rather than a beep.
- **The envelope**: a linear attack to its peak at 0.8ms, an exponential fall to 27% of it (−11dB) by 4ms, then an
  exponential fade to silence at 110ms (about 55ms audible).
- **Toggle** (`soundEnabled`): one tap per state change, at the same commit point as the other styles, at the volume:
  655Hz to ON (the recording's pitch) and 557Hz to OFF, so the two directions differ. At volume 1 it peaks around
  0.64, like the glass sound.
- **Drag** (`dragSoundEnabled`): a miniature of the tap at each detent crossed: the same pop, 30% faster, fading out
  in 30ms, at a lower level (0.45 against the toggle's 0.7), pitched between the two by where it is (557Hz at the off
  end up to 655Hz at the on end), with the same 8 steps, speed-to-loudness and one-per-move rule as the tinks. With
  both sounds on, a drag across taps softly at its detents and then plays the full tap once, on release.

The style changes only the sounds: when they play, their volume, the shared context and the switch itself are the
same in every style. Each click's and tap's nodes are freed when it ends.

### Bounce

When its liquid motion carries the thumb to an end (a `"liquid"` click or key press, a released press-and-hold, a
`releaseLiquidThumb="smooth"` drag release), by default the thumb moves across and **eases out** into the end
(`--liquid-settle-ease` over `--liquid-settle-dur`, 0.35s), with no bounce. `bounce` (`bounce={true}`) makes it reach
the end fast and then **bounce** back inward off it, like liquid hitting a wall, never past the track's end (0.6s).
The lens, its growth and stretch, the color, and the `"instant"`/`"smooth"` modes (which never bounce) are
unchanged. Both variants.

**Strength (`bounceStrength`).** The bounce is the `--liquid-bounce` curve: the rise to the end (by 18% of the move),
then three dips back inward, each springing back to the end: 7% of the thumb's travel (at 27%), 2.5% (at 48%) and
0.5% (at 70%). On the default 64×28 switch (about 24px of travel) that is about 1.7px, then 0.6px: subtle by design. `bounceStrength` scales the
dips' depth: `2` doubles them, `0.5` halves them, `0` leaves only the fast arrival. It is clamped to 0…4 (at 4 the
first dip is 28% of the travel), so the thumb always stays inside the track; the rise, the positions and the
duration (0.6s ÷ `liquidSpeed`) never change. At `1` (or not given) the component sets nothing and the stylesheet's
curve applies; any other strength writes the scaled curve to `--liquid-bounce` on the switch (a `--liquid-bounce` in
the `style` prop still wins). Without `bounce` it has no effect.

```tsx
<Switch interactionMode="liquid" />                          {/* eases out, no bounce (default) */}
<Switch interactionMode="liquid" bounce />                   {/* bounces */}
<Switch interactionMode="liquid" bounce bounceStrength={2.5} /> {/* a livelier bounce */}
<Switch interactionMode="liquid" bounce bounceStrength={0.5} /> {/* a gentler one */}
```

### Timing reference

Durations marked ÷ `liquidSpeed` / ÷ `smoothSpeed` are at speed 1; both speeds default to 1.5.

| Constant | Value | Where |
| --- | --- | --- |
| Hold threshold | 300ms | `HOLD_MS` in `switch.tsx` |
| Drag start (press → drag) | 8px | `DRAG_START_PX` |
| Drag threshold (release toggles) | 30% of travel | `dragThreshold` |
| Post-toggle pressed state (`"liquid"` clicks with `liquidThumbEnter="travel"`; a released hold with `liquidThumbExit="travel"`) | 420ms ÷ `liquidSpeed` | `BUBBLE_MS` |
| Post-toggle pressed state (`"liquid"` clicks with `liquidThumbEnter="expand"`) | until the thumb rests: 225ms (600ms with `bounce`) ÷ `liquidSpeed` | `SETTLE_ARRIVE_MS`, `BOUNCE_MOVE_MS` |
| Settle | 650ms ÷ `liquidSpeed` | `SETTLE_MS` |
| Click stretch | 220ms ÷ `liquidSpeed` | `CLICK_STRETCH_MS` |
| Click morph | 200ms ÷ `liquidSpeed` | `--liquid-morph-dur` |
| Activation (hold/drag) | 100ms | `liquidActivationDuration` / `--liquid-activation-dur` |
| Move: liquid with `bounce` / smooth glide | 0.6s ÷ `liquidSpeed` / 0.24s ÷ `smoothSpeed` | `--liquid-move-dur` |
| Bounce curve (dips 7%, 2.5%, 0.5% of travel at strength 1) | × `bounceStrength` (0…4) | `--liquid-bounce`, `BOUNCE_DIPS` |
| Move: liquid without bounce (default) | 0.35s ÷ `liquidSpeed`, `cubic-bezier(0.25, 1, 0.5, 1)` | `--liquid-settle-dur`, `--liquid-settle-ease` |
| Color fade on toggle | liquid: 0.15s ÷ `liquidSpeed`; `smooth`: with the move, 0.24s ÷ `smoothSpeed` | `--liquid-fade-dur`, `--liquid-smooth-dur` |
| Stretch relaxing | 0.12s ÷ `liquidSpeed` | `--liquid-unstretch-dur` |
| Color fade when the thumb reaches an end (`colorTransitionMode="edge"`) | 0.24s ÷ `smoothSpeed`, `--liquid-glide` | `--liquid-smooth-dur` |
| End tolerance (`"edge"`) | 0.5px | `EDGE_SLOP_PX` |
| Release attributes kept (`data-liquid-release`, `data-liquid-color-release`) | 320ms ÷ the slower of the two speeds | `RELEASE_MS` |
| Instant release (`releaseLiquidThumb="instant"`) | 0 (no transition) | stylesheet |

---

## 6. Examples

### Basic Liquid switch

```tsx
<Switch aria-label="Notifications" />
```

### Customized Liquid switch

```tsx
<Switch
  variant="liquid"
  activeTrackFill="linear-gradient(135deg, #f387a1, #d458b6)"
  inactiveTrackFill="#ece7f0"
  interactionMode="smooth"
  thumbFill="#fff"
  width={64}
  thumbWidth={36}
  thumbHeight={24}
  thumbMarginTop={3}
  thumbMarginRight={2.5}
  thumbMarginBottom={2}
  thumbMarginLeft={4}
  checked={enabled}
  onCheckedChange={setEnabled}
  aria-label="Notifications"
/>
```

### Basic Classic switch

```tsx
<Switch variant="classic" aria-label="Wi-Fi" />
```

### Customized Classic switch (the same props)

Identical props, so the size, margins, colors and behavior are identical. Only the glass effect is missing.

```tsx
<Switch
  variant="classic"
  activeTrackFill="linear-gradient(135deg, #f387a1, #d458b6)"
  inactiveTrackFill="#ece7f0"
  interactionMode="smooth"
  thumbFill="#fff"
  width={64}
  thumbWidth={36}
  thumbHeight={24}
  thumbMarginTop={3}
  thumbMarginRight={2.5}
  thumbMarginBottom={2}
  thumbMarginLeft={4}
  aria-label="Language"
/>
```

### Interaction modes

```tsx
<Switch interactionMode="instant" aria-label="Instant" />   {/* switches at once on click; hold or drag for the effect */}
<Switch interactionMode="smooth" aria-label="Smooth" />     {/* quick glide on click */}
<Switch interactionMode="liquid" aria-label="Liquid" />     {/* full effect on every click */}
<Switch variant="classic" interactionMode="liquid" bounce aria-label="Bouncy classic" />  {/* bounce, no glass */}
<Switch interactionMode="smooth" smoothSpeed={2} aria-label="Snappy" />  {/* the glide twice the base speed */}
<Switch interactionMode="liquid" liquidSpeed={0.75} aria-label="Heavy" />  {/* the liquid motion at 3/4 speed */}
```

### Color transition while dragging

```tsx
{/* default: the color fades the moment the thumb reaches an end, while dragging, and stays until it reaches the other */}
<Switch aria-label="Edge" />
<Switch colorTransitionMode="edge" activeTrackFill="linear-gradient(135deg, #f387a1, #d458b6)" aria-label="Edge gradient" />

{/* the color follows the thumb the whole way */}
<Switch colorTransitionMode="drag" aria-label="Drag" />
<Switch variant="classic" colorTransitionMode="drag" activeTrackFill="#22c55e" aria-label="Drag classic" />
```

### Drag threshold

```tsx
<Switch aria-label="Default" />                              {/* toggles once dragged 30% of the travel */}
<Switch dragThreshold={20} aria-label="Twenty" />            {/* needs 20% */}
<Switch dragThreshold={50} aria-label="Nearer end" />        {/* the nearer end wins */}
<Switch variant="classic" width={120} dragThreshold={20} aria-label="Wide classic" />
```

### Release animation

```tsx
{/* default: a released drag lands at once, iOS style */}
<Switch aria-label="Instant" />
<Switch variant="classic" releaseLiquidThumb="instant" aria-label="Instant classic" />

{/* a released drag glides into place with the liquid settle */}
<Switch releaseLiquidThumb="smooth" aria-label="Smooth release" />

{/* a released press and hold: shrinks on the way (default), or travels grown and shrinks at the end */}
<Switch aria-label="Shrink exit" />
<Switch liquidThumbExit="travel" aria-label="Travel exit" />

{/* a liquid click: stays grown a moment past its arrival (default), or shrinks as it arrives */}
<Switch interactionMode="liquid" aria-label="Travel click" />
<Switch interactionMode="liquid" liquidThumbEnter="expand" aria-label="Expand click" />

{/* combined: smooth clicks, a 20% threshold, color that fades when the thumb reaches an end, instant release */}
<Switch interactionMode="smooth" dragThreshold={20} colorTransitionMode="edge" releaseLiquidThumb="instant" aria-label="Combined" />
```

### Colors and gradients

```tsx
{/* solid */}
<Switch activeTrackFill="#22c55e" inactiveTrackFill="#e5e7eb" thumbFill="#fff" aria-label="Solid" />

{/* gradient track and thumb */}
<Switch
  activeTrackFill="linear-gradient(90deg, #06b6d4, #3b82f6)"
  thumbFill="linear-gradient(#ffffff, #dbeafe)"
  aria-label="Gradient"
/>

{/* translucent off-track (under 30% opacity: the Liquid lens shows clear glass there) */}
<Switch inactiveTrackFill="rgb(0 0 0 / 0.12)" aria-label="Translucent" />

{/* one accent */}
<Switch liquidAccent="#f97316" aria-label="Orange" />

{/* frosted glass tint (Liquid only) */}
<Switch liquidGlassFill="rgb(255 255 255 / 0.2)" aria-label="Frosted" />
```

### A reusable preset

Spread a props object to give many switches the same look:

```tsx
const brandSwitch = {
  variant: "classic",
  width: 48,
  height: 28,
  thumbSize: 24,
  activeTrackFill: "linear-gradient(135deg, #f387a1, #d458b6)",
  inactiveTrackFill: "#ece7f0",
  thumbFill: "#fff",
  interactionMode: "smooth",
} as const satisfies Partial<SwitchProps>;

<Switch {...brandSwitch} checked={on} onCheckedChange={setOn} aria-label="Active" />
```

---

## 7. Design and architecture

### Files

| File | Role |
| --- | --- |
| `src/switch.tsx` | The component: props, CSS-variable mapping, interaction state machine, DOM for both variants. |
| `src/switch-root.tsx` | The native core: the `<button role="switch">`, its state, the thumb's state attributes and the hidden form checkbox. See [Native core](#native-core-no-radix). |
| `src/sound.ts` | The optional sounds (`soundEnabled`, `dragSoundEnabled`, every `soundStyle`): Web Audio synthesis, the shared context and its lifetime. |
| `src/index.ts` | The package entry: everything `switch.tsx` exports. |
| `src/styles.css` (`.mm-liquid-*`, `.mm-switch-knob`) | All layout, colors and motion, in `@layer components`. |
| `src/switch.test.tsx` | Behavior tests (Vitest and Testing Library), run for **both** variants, the native core's included (forms, keyboard, refs, events). |
| `SWITCH.md` | This document. `README.md` is the short version. |
| `package.json`, `tsconfig.build.json` | Package manifest and the `dist/` build. |

All paths are relative to the package's root folder.

### One component, two renderers

```
Switch (one function)
├─ props → CSS variables (sizes, colors, timing)     ← shared
├─ interaction state machine (press, hold, drag,      ← shared
│  bubble, settle) → data-liquid-* attributes
└─ <SwitchRoot class="mm-liquid-switch" data-variant>  (a <button role="switch">)
   ├─ .mm-liquid-track     track + on/off fills        ← shared (Liquid adds a hole that follows the thumb;
   │  └─ .mm-liquid-stroke  with a stroke: a ring round the fills, in the
   │                       switch's padding, outside width × height)
   ├─ .mm-liquid-track-shadow  trackBoxShadow (over the track, under the thumb)   ← shared
   └─ <SwitchThumb class="mm-liquid-thumb">            ← shared: size, fit, centering, travel, motion
      ├─ variant="liquid":  .mm-liquid-lens (glass, goo-filtered track, cover (::after: the hover color),
      │                    .mm-liquid-thumb-shadow on top)
      │                    + SVG goo filter
      │                    (with a stroke, under the goo a second goo layer, .mm-liquid-goo-stroke, with its own
      │                    filter: the ring round the track's shapes in the lens)
      └─ variant="classic": .mm-switch-knob (a plain capsule in the lens's resting box; thumbBoxShadow on itself;
                           ::after: the hover color)
```

- **Shared**: every prop, the size and fit math (`--liquid-dw`, `--liquid-dh`, margins, travel), colors, the
  interaction logic and all its timers, data attributes, the thumb's movement and easing, and the color cross-fade.
- **Two progress variables**: `--liquid-on` (0 → 1) says where the switch stands between off and on, and drives
  position effects (the lens's end fills, rim and shade). Each end fill shows only while the track still reaches
  past that end of the lens (`--liquid-ring-tl` / `--liquid-ring-tr`, computed from the lens's position and size),
  so it never shows where there is no track outside the lens. `--liquid-color` (0 → 1) says how much of the on fill the
  track shows, and drives every paint cross-fade. At rest both follow the state. While dragging, `--liquid-on`
  follows the thumb and `--liquid-color` follows `colorTransitionMode` (in `"edge"`, the last end the thumb reached, or
  the state's value until it reaches one; the release attributes pick its transition on release). Anything that **paints** the track's color
  must read `--liquid-color`, never `--liquid-on`.
- **Liquid-specific**: the lens DOM, the goo filter, the track's hole, growth (`--liquid-s`), stretch
  (`--liquid-stretch`), glass, tint and frosting.
- **The lens's track copy draws each pixel once**: the end fills (`.mm-liquid-ring`) and the band
  (`.mm-liquid-pill`, inside `.mm-liquid-cut`, which masks out the end fills' shapes) never overlap, and each shape
  holds both paints with the one that wins (`--liquid-color` past halfway) opaque underneath. The goo filter merges
  the shapes on a thresholded alpha and then restores the source's alpha. Together these keep translucent fills
  even through the lens: any overlap or second layer would show as a darker or lighter patch.
- **Nothing lies under a fill**: the stroke is a ring on the track (`.mm-liquid-stroke`, masked to the padding round
  the fills) and in the lens (`.mm-liquid-goo-stroke`: the track's shapes as black marks grown by the stroke
  (`.mm-liquid-sk`) and white marks as they are (`.mm-liquid-sk-in`); its filter merges each, takes the white out of
  the black and floods the rest with `--liquid-stroke-paint`). Each reaches just under the fills' edge, so no pale
  seam shows between them, and no further.
- **The thumb moves by `left`, never `translate`**: a `translate` transition runs on the compositor, ahead of the
  main thread that repaints the track's hole (a mask) and the lens's track copy. Under load (a busy page re-rendering
  on the toggle) the hole then trailed the thumb and showed as a second, smaller thumb, most visibly in `"smooth"`.
  Animating the thumb's `left` (and the lens's track copy's, which counter-moves) keeps everything that follows the
  thumb on the main thread, painted from the same frame. Keep it that way.
- **The track's edge is its clip-path, never a painted box's edge**: the track and its fills always reach 1px past
  the clip (`--liquid-bleed`, with or without a stroke). A painted box's edge is rounded to whole device pixels and a
  clip-path's curve is not, so with the fills' edge on the clip a small switch at a fractional position on the page
  showed a sharp corner where a straight edge met its curve, and an uneven gap above and below the thumb.
- **Classic-specific**: `.mm-switch-knob` and its pressed shadow (`--switch-thumb-pressed-box-shadow`). `data-variant="classic"` turns off the track hole.

The two variants stay identical because the Classic knob is laid out in **exactly** the box the Liquid lens has at
rest: the thumb carrier's box minus its margins.

### Native core (no Radix)

`src/switch-root.tsx` is the switch's accessible core. Until 0.2 the Switch used Radix UI's Switch
(`@radix-ui/react-switch`) for it; the native core does the same job with the same behavior and no dependencies.
`Switch` renders `SwitchRoot` and `SwitchThumb` from it and adds everything else (looks, motion, sound) on top.

- **Root.** `<button type="button" role="switch">` with `aria-checked`, `aria-required`, `data-state` and
  `data-disabled`, plus every prop it does not use itself. Space and Enter toggle it because it is a real button;
  `disabled` makes it unfocusable and unclickable.
- **State.** Controlled (`checked`) or uncontrolled (`defaultChecked`), with Radix's timing, which the sound relies
  on: controlled, `onCheckedChange` runs synchronously in the click and the state follows only the prop;
  uncontrolled, the state changes and `onCheckedChange` runs once it is committed. The sound is played from there
  ([Sound](#sound)), so it stays one sound per change.
- **Click.** Your `onClick` runs first (the Switch's own handler, then the toggle). `e.preventDefault()` cancels the
  toggle; `e.stopPropagation()` also keeps the hidden checkbox's click from bubbling.
- **Thumb.** A `<span>` with the same `data-state` and `data-disabled`.
- **Form field.** When the switch is inside a `<form>` (or has `form="id"`), a hidden checkbox follows the button:
  absolutely positioned over it, invisible, `aria-hidden`, `tabIndex={-1}`, no pointer events, with `name`, `value`,
  `required`, `disabled` and `form`. It is rendered before hydration too, so server HTML submits without JavaScript.
  On every change its `checked` is set through the native setter (so React sees a real change) and it fires `click`
  (React's `onChange`/`onClick` on ancestors, as with Radix), then `input` and `change` (native listeners and form
  libraries). A user click's `click` bubbles in place of the button's (the button's is stopped, so ancestors see one
  click per toggle); a change the parent makes, or a reset, keeps its `click` from React ancestors. A form reset
  restores the state the switch was mounted with: uncontrolled it changes, controlled it asks the parent.
- **Differences from Radix.** `asChild` is gone (the root is always a `<button>`). The hidden checkbox now also fires
  `input` and `change` (Radix fired only `click`). Without `ResizeObserver` (old browsers, jsdom) the checkbox is
  left unsized instead of throwing (it is invisible either way).

### Extending without breaking the unified API

1. **New prop** → decide whether it's shared (the default) or variant-specific. Shared props must affect both
   renderers. Map it to a CSS variable in `switch.tsx` and read it in the shared `.mm-liquid-switch` rules (`styles.css`).
2. **Variant-only prop** → document it as "liquid only" or "classic only". It must be harmless (ignored) on the
   other variant, and must not change the meaning of shared props.
3. **New variant** → add it to `SwitchVariant`, render its thumb inside the same `Thumb` carrier (fill the same resting
   box), scope its CSS with `[data-variant="…"]`, add it to `VARIANTS` in the tests, and add a column to the tables here.
4. **New interaction mode** → extend `SwitchInteractionMode`, handle it in the shared state machine (not per variant),
   and describe it in [Interaction modes](#interaction-modes).
5. **Renaming** → avoid renaming public props, CSS variables or data attributes. If one must change, add the new name,
   keep the old one working for compatibility, and document only the new name.
6. **Tests** → shared behavior goes in the `describe.each(VARIANTS)` block, so it is checked for every variant.

---

## Maintaining this document

This document is part of the component. Treat a change as incomplete until the docs match the code.

Whenever you add or change a prop, default, interaction mode, animation, timing, CSS variable, data attribute or
behavior:

- [ ] Update the TypeScript types and JSDoc in `switch.tsx`.
- [ ] Update the [Props reference](#3-props-reference): type, default, variants, description.
- [ ] Update the relevant guide section ([Customization](#4-customization-guide) or
      [Interaction](#5-interaction-and-animation)) and the [Timing reference](#timing-reference).
- [ ] Add or update a copyable example in [Examples](#6-examples).
- [ ] Update [Design and architecture](#7-design-and-architecture) if the structure changed.
- [ ] Add tests (in the `describe.each(VARIANTS)` block for shared behavior).
