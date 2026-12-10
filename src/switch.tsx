"use client";

import * as React from "react";
import {
  type SoundStyle,
  type DragVoice,
  playToggleSound,
  releaseSound,
  retainSound,
  startDragSound,
  toVolume,
  warmSound,
} from "./sound.js";
import { SwitchRoot, type SwitchRootProps, SwitchThumb } from "./switch-root.js";

type RootProps = SwitchRootProps;

/** A CSS length: a number is taken as px; a string is used as written ("2.5rem", "calc(...)", "var(--x)"). */
export type SwitchLength = number | string;

/**
 * The two looks of the switch. They share every prop (sizes, colors, interaction); only the Liquid Glass effect differs.
 * - "liquid" (default): while pressed, dragged or just toggled, the thumb grows into a clear glass lens that the track
 *   flows into, stretches along its motion and settles.
 * - "classic": a traditional switch: a solid thumb that slides; pressing changes nothing but its shadow, if CSS gives it
 *   a pressed one (--switch-thumb-pressed-box-shadow).
 */
export type SwitchVariant = "liquid" | "classic";

/**
 * Sizes of the switch (both variants). All optional and independent. Defaults: a 64 × 28 track with a 1.5:1
 * capsule thumb (35.25 × 23.5), 2.5px from the left and top edges and 2px from the right and bottom ones. The same
 * values can be set from CSS with the variables in brackets, and a `className` such as `w-20 h-10` also resizes the
 * switch (its outer size: with a stroke, the stroke is inside it). A `stroke` is drawn outside `width` × `height`.
 *
 * The thumb always fits: it lives in the box its four margins leave inside the track (each margin defaults to
 * `thumbOffset`): the left margin is its gap when off, the right margin its gap when on; the top and bottom margins
 * bound its height (it fits the band between them), and it is centered vertically in the track, with equal gaps
 * above and below. It may take at most 70% of that box's width (so it can still move;
 * CSS `--liquid-max-thumb`), and when the requested size doesn't fit it shrinks as a whole, keeping its proportions.
 * Travel is the box's width minus the thumb's width.
 */
export type SwitchSize = {
  /** Overall width of the track [--liquid-w]. Default 64px. */
  width?: SwitchLength;
  /** Overall height of the track [--liquid-h]. Default 28px. */
  height?: SwitchLength;
  /** Thumb width [--liquid-tw]. Default: thumb height × 1.5 (an elongated capsule; 36px at the default sizes, 35.25px once the margins cap its height). */
  thumbWidth?: SwitchLength;
  /** Thumb height [--liquid-th]. Default: the track height minus the top and bottom margins (23.5px at the default sizes), or thumbWidth ÷ 1.5 if only that is given. */
  thumbHeight?: SwitchLength;
  /** Shorthand for a circular thumb: sets thumbWidth and thumbHeight (each still wins if also given). */
  thumbSize?: SwitchLength;
  /** Inner spacing between the track and the thumb on all four sides; the default for each thumbMargin* [--liquid-offset]. Default 2.5px (left and top; right and bottom default to 2px when no thumbOffset is given). */
  thumbOffset?: SwitchLength;
  /** Top margin of the thumb [--liquid-margin-top]: with the bottom one, bounds the thumb's height (the thumb stays centered). Default: thumbOffset. */
  thumbMarginTop?: SwitchLength;
  /** Right margin of the thumb: its space to the track's right end when on [--liquid-margin-right]. Default: thumbOffset, or 2px if that isn't given. */
  thumbMarginRight?: SwitchLength;
  /** Bottom margin of the thumb [--liquid-margin-bottom]: with the top one, bounds the thumb's height (the thumb stays centered). Default: thumbOffset, or 2px if that isn't given. */
  thumbMarginBottom?: SwitchLength;
  /** Left margin of the thumb: its space to the track's left end when off [--liquid-margin-left]. Default: thumbOffset. */
  thumbMarginLeft?: SwitchLength;
  /** How far the thumb moves when checked, at most end to end [--liquid-travel]. Default: end to end. */
  thumbTravel?: SwitchLength;
  /** Corner radius of the track [--liquid-radius]. Default: fully rounded. */
  trackRadius?: SwitchLength;
  /** @deprecated Renamed: use `trackRadius`. `trackRadius` wins when both are given. */
  radius?: SwitchLength;
  /**
   * Corner radius of the thumb, in both variants [--liquid-thumb-radius]: at rest, and in Liquid also the glass lens
   * it grows into (scaled with it, so the lens keeps the thumb's shape) and the hole the lens leaves in the track. A
   * length (px, rem, …); half the thumb's height or more is a capsule. Default: a capsule.
   */
  thumbRadius?: SwitchLength;
  /**
   * A stroke round the track, in both variants: `true` for 2px (or the --liquid-stroke-width CSS variable), or a
   * length [--liquid-stroke-width]. It looks like a border but is part of the track, a ring round the track's size:
   * `width` and `height` stay the track's and the thumb is unchanged, and the switch grows by the stroke on every
   * side (`height={28} stroke={2}` is 32px tall overall, with a 28px track inside). Nothing of it lies under the
   * fills, so a translucent fill shows what is behind the switch. Seen through the Liquid lens it bends with the
   * track. Its color is strokeColor / activeStrokeColor. Default: none.
   */
  stroke?: boolean | SwitchLength;
};
/** @deprecated Renamed: use SwitchSize (the sizes apply to both variants). */
export type LiquidSwitchSize = SwitchSize;

/** How the switch reacts to a plain click, tap or key press (both variants). */
export type SwitchInteractionMode = "instant" | "smooth" | "liquid";

/** How the track's color follows a drag of the thumb (both variants). */
export type SwitchColorTransitionMode = "edge" | "drag";
/** How the thumb finishes a drag once it is released (both variants). */
export type SwitchReleaseLiquidThumb = "instant" | "smooth";
/** @deprecated Renamed with its prop (releaseAnimation is now releaseLiquidThumb): use SwitchReleaseLiquidThumb. */
export type SwitchReleaseAnimation = SwitchReleaseLiquidThumb;
/** How the thumb leaves its liquid state when a press and hold (not a drag) is released (both variants). */
export type SwitchLiquidThumbExit = "shrink" | "travel";
/** How the thumb crosses as liquid after a simple click (a "liquid" interactionMode click, not a hold) (both variants). */
export type SwitchLiquidThumbEnter = "expand" | "travel";
/** How the sounds (soundEnabled, dragSoundEnabled) sound: "glass" tones, short dry clicks, or soft taps. */
export type SwitchSoundStyle = SoundStyle;
/** @deprecated Renamed: use SwitchInteractionMode. */
export type LiquidSwitchInteractionMode = SwitchInteractionMode;

/**
 * A CSS paint: any color ("#22c55e", "rgb(0 0 0 / 0.5)", "var(--brand)") or gradient
 * ("linear-gradient(135deg, #f387a1, #d458b6)"). Translucency comes with the value (a color or stops with alpha).
 */
export type SwitchPaint = string;

/**
 * Colors of the switch (both variants). Each prop sets the CSS variable in brackets on this switch only (inline, so
 * it wins over classes and :root); left out, the variable keeps whatever CSS gives it, else the default, which is
 * derived from the accent (blue by default, see `liquidAccent`).
 */
export type SwitchColors = {
  /** Track when on [--switch-active-track-fill]. Default: the accent (also reads --liquid-on-fill as a fallback). */
  activeTrackFill?: SwitchPaint;
  /** Track when off [--switch-inactive-track-fill]. Default: a pale tint of the accent, a deep one in the dark theme (also reads --liquid-off-fill). */
  inactiveTrackFill?: SwitchPaint;
  /** The thumb [--switch-thumb-fill] (for the liquid variant, at rest: pressed, it turns into glass). Default: near-white with a trace of the accent (also reads --liquid-thumb-fill). */
  thumbFill?: SwitchPaint;
  /**
   * The theme's base color [--liquid-accent]: every default color above, and the tones of the shadows (and of the
   * liquid glass's highlights and reflections), are derived from it. A color, not a gradient.
   * Default: oklch(62.3% 0.214 259.815) (blue).
   */
  liquidAccent?: string;
  /** Liquid variant only: frosting of the clear glass lens while pressed, over what shows through it [--liquid-glass-fill]. Default: the accent's near-white at 8%. */
  liquidGlassFill?: SwitchPaint;
  /**
   * The stroke's color when off (see `stroke`) [--switch-stroke-color]. A color, not a gradient. Default: a faint
   * line of the accent's deep tone (14%), or of its near-white (16%) in the dark theme.
   */
  strokeColor?: string;
  /**
   * The stroke's color when on [--switch-active-stroke-color]; it cross-fades with strokeColor exactly like the
   * track's fills (including while dragging, by colorTransitionMode). A color. Default: strokeColor.
   */
  activeStrokeColor?: string;
  /**
   * The thumb's shadow [--switch-thumb-box-shadow]: any CSS box-shadow value, as for the box-shadow property
   * ("0 0 12px 2px rgba(212, 88, 182, 0.35)", several comma-separated, "inset …"). It follows the thumb's shape and
   * size: at rest, pressed (the classic thumb; CSS can set a pressed one apart, --switch-thumb-pressed-box-shadow)
   * and, for the liquid variant, round its glass lens as it grows. Default: none (no shadow).
   */
  thumbBoxShadow?: string;
  /**
   * The track's shadow [--switch-track-box-shadow]: any CSS box-shadow value. It follows the track's outer edge (its
   * corners, and with a stroke, the stroke's outer edge) and lies under the thumb, independent of thumbBoxShadow.
   * Default: none (no shadow).
   */
  trackBoxShadow?: string;
  /**
   * The thumb's color while the pointer is over the switch [--switch-thumb-hover-color]: any CSS color (a name, hex,
   * rgb()/rgba(), hsl(), oklch(), …; with alpha, it tints the thumb's fill). The thumb fades to it on hover and back
   * to its own fill when the pointer leaves, whatever the state and in every mode; pressed, the Liquid thumb's glass
   * lens shows as usual (the hover color fades with the thumb's surface). Not while disabled, nor on touch screens.
   * Default: none (the thumb looks the same on hover).
   */
  thumbHoverColor?: string;
  /**
   * How long the hover color takes to fade in and out, in seconds (0.5 = 500ms); its easing is fixed
   * [--switch-thumb-hover-duration]. Default 0.2; negative values mean 0, non-finite ones the default.
   */
  thumbHoverDuration?: number;
};
/** @deprecated Merged into SwitchColors (liquidAccent applies to both variants; liquidGlassFill to the liquid one). */
export type LiquidSwitchColors = Pick<SwitchColors, "liquidAccent" | "liquidGlassFill">;

/** How the switch responds to the pointer and keyboard (both variants). */
export type SwitchBehavior = {
  /**
   * What a single click, tap or key press does. Pressing and holding, dragging, and the settle after releasing are
   * the same in every mode: the thumb follows the pointer (the liquid variant also turns it into its glass lens,
   * which grows and stretches); a released hold settles with a soft bounce, a released drag as releaseLiquidThumb says, a released
   * hold as liquidThumbExit says.
   * - "instant" (default): the thumb and the color switch at once, with no animation.
   * - "smooth": a fast, smooth slide: only the thumb's position and the color animate, together (same duration and
   *   easing), with no overshoot; the thumb keeps its shape and stays inside the track.
   * - "liquid": the thumb moves across with a bounce that stays inside the track, then settles; the color fades
   *   quickly. The liquid variant also grows the thumb into its glass lens and stretches it on the way; the classic
   *   one shows its pressed state instead.
   */
  interactionMode?: SwitchInteractionMode;
  /**
   * How long a press and hold (or a drag) takes to turn the thumb into its pressed state in the "instant" and
   * "smooth" modes, in ms: for the liquid variant, growing into its glass lens; for the classic one, its pressed
   * shadow (if it has one, see thumbBoxShadow). Clicks are unaffected in every mode, and so is "liquid" mode, whose presses are pressed from the first
   * touch. Defaults to 100ms (a liquid click's morph takes 200ms).
   */
  liquidActivationDuration?: number;
  /**
   * How far a drag must take the thumb from where it started, in % of the thumb's travel, for its release to
   * toggle the switch. The travel is the distance the thumb really moves between its two ends (the track's width
   * minus the thumb's width and its left and right margins, or thumbTravel), not the track's width. Released short
   * of it, the thumb goes back to where it started and the state stays; released at or past it, the thumb goes to
   * the other end and the switch toggles. 50 is "the nearer end wins". Independent of colorTransitionMode: it
   * decides the state, never the color. Default 30; clamped to 1…100.
   */
  dragThreshold?: number;
  /**
   * How the track's color follows a drag of the thumb (independent of dragThreshold):
   * - "edge" (default): the color changes only when the thumb reaches an end of the track (where it really stops,
   *   margins and offsets included), still dragging: it fades gradually to that end's color, with the "smooth"
   *   interactionMode's duration and easing, and then stays locked to it while the thumb moves away, until the
   *   thumb reaches the other end. It never follows the thumb between the ends. On release, if the state the drag
   *   lands on (dragThreshold) has another color than the locked one, the color goes to the state's at once.
   * - "drag": the color follows the thumb all the way: the on color fades in in proportion to how far across it is.
   *   Released short of dragThreshold, the color goes back to the state's at once, as the thumb returns.
   */
  colorTransitionMode?: SwitchColorTransitionMode;
  /**
   * What the thumb does when a drag ends: dragThreshold decides which end it goes to (and so the state); this
   * only picks how it gets there.
   * - "instant" (default): at once, with no animation: the thumb jumps to its end, back to its normal size, and
   *   (the liquid variant) its glass lens is gone. Only the release is instant; clicks and holds animate as usual.
   * - "smooth": it glides to its end with the settle's soft bounce while it shrinks back to its normal size (and
   *   the liquid variant's lens fades out).
   * The color follows colorTransitionMode either way, but "instant" leaves no animated remainder: in "drag" color
   * mode, the last bit of the color change is instant too (an "edge" fade under way carries on).
   */
  releaseLiquidThumb?: SwitchReleaseLiquidThumb;
  /**
   * How the thumb leaves its liquid state when a press and hold (held without dragging, at either end) is
   * released, and the switch toggles. A drag's release is releaseLiquidThumb's, not this.
   * - "shrink" (default): exactly as a released drag that crossed dragThreshold with releaseLiquidThumb="smooth":
   *   the pressed state ends on release, so the thumb moves to the other end while it shrinks back to its normal
   *   size (and the liquid variant's lens fades), in one motion, with the same timing and easing.
   * - "travel": the thumb stays grown (the liquid variant's glass lens, stretched along the motion) while it
   *   travels to the other end, then shrinks back there and leaves the liquid state: the "liquid" click's morph.
   * In "liquid" interactionMode every press is liquid from the first touch; a press there counts as a hold once it
   * lasts as long as a click-first mode's hold (300ms): a quicker one is a click and keeps the liquid click's morph.
   */
  liquidThumbExit?: SwitchLiquidThumbExit;
  /**
   * How the thumb crosses after a simple click, tap or key press in the "liquid" interactionMode (a press released
   * before it counts as a hold; holds are liquidThumbExit's, drags releaseLiquidThumb's). A pointer press grows the
   * thumb from the first touch either way, as before (it may still become a hold); the click's toggle, on release,
   * starts the move.
   * - "travel" (default): the liquid click as it has always been: it stays grown on the way and for a moment past
   *   its arrival (420ms ÷ liquidSpeed in all), then shrinks.
   * - "expand": it keeps growing to its full size on the way and shrinks back as soon as it reaches the
   *   other end (the move's duration: 350ms, or 600ms with bounce, ÷ liquidSpeed). A key press, with no touch before
   *   it, grows and moves together from the start.
   */
  liquidThumbEnter?: SwitchLiquidThumbEnter;
  /**
   * Whether the thumb bounces when its liquid motion carries it to an end: after a "liquid" click, a released hold
   * and a "smooth" release. false (default): the motion eases out into the end, with no bounce. true: it reaches the
   * end fast, then bounces back inward off it, like liquid hitting a wall (never past it). Everything else
   * (the lens, its growth and stretch, the color, timing of the "instant"/"smooth" modes) is unchanged. Both variants.
   */
  bounce?: boolean;
  /**
   * How strong the bounce is, as a factor of the default: how far the thumb springs back inward off the end (always
   * staying inside the track). 1 (default): the stylesheet's bounce, a dip of 7% of the thumb's travel, then 2.5%;
   * 2 twice as far, 0.5 half, 0 no spring-back (it still arrives as fast). Clamped to 0…4 (other values, like NaN,
   * mean the default). The timing never changes. Only with bounce; both variants.
   */
  bounceStrength?: number;
  /**
   * Speed of the "smooth" motion, as a factor of its base duration (a 240ms slide at 1): 2 is twice as fast (120ms),
   * 0.5 half as fast (480ms). The thumb's slide and the track's color change always share one duration and easing,
   * so they stay one motion at any speed; the "edge" colorTransitionMode's fade at an end follows it too. Default 1.5
   * (a 160ms slide); clamped to 0.5…2 (other values, like NaN, mean the default). Both variants.
   */
  smoothSpeed?: number;
  /**
   * Speed of the liquid motion, as a factor of its base durations (the ones below, at 1): every part of it is scaled together: the thumb's way
   * across (600ms with bounce, 350ms without), the color's fade (150ms: as long as the thumb takes to reach the end,
   * so it arrives with the thumb), the glass lens's growth and shrinking (200ms) and stretch, and how long a click
   * stays liquid. It applies wherever the liquid motion runs: "liquid" clicks, and in every mode the settle after a
   * press and hold and a "smooth" release. Not liquidActivationDuration, which has its own duration. 2 is twice as
   * fast, 0.5 half as fast. Default 1.5 (so a 350ms move takes about 233ms); clamped to 0.5…2 (other values, like NaN,
   * mean the default). Both variants.
   */
  liquidSpeed?: number;
  /**
   * Plays a short, soft sound each time the switch changes state by an interaction: a click, tap or key press, a
   * released hold, or a drag released past dragThreshold. Once per change, when it is committed (controlled: when the
   * parent applies it); never while dragging, nor for an interaction that leaves the state as it was. ON and OFF
   * sound different (rising, falling). Synthesized with the Web Audio API, started on the first sound (so browsers'
   * autoplay rules allow it). soundStyle sets its character (glass, click or soft). Default false: no audio at all.
   * Both variants, every mode.
   */
  soundEnabled?: boolean;
  /**
   * The sounds' volume, 0 (muted) … 1 (full): 0.25 quiet, 0.5 medium, 0.75 loud. The same for ON and OFF. Clamped to
   * 0…1; other values (NaN, …) mean the default, 0.3. The volume of both sounds: soundEnabled's and dragSoundEnabled's.
   */
  soundVolume?: number;
  /**
   * Sound while the thumb is dragged (independent of soundEnabled): "glass tinks", tiny glass tinks made of the toggle
   * sound's own tone (an octave up, with a glass's ring) as the thumb crosses each of 8 even steps along the track:
   * higher toward the on end, louder the faster it moves, none when it barely moves or stops; one tink per move at
   * most, so it never rattles (clicks instead with soundStyle="click"). Uses soundVolume.
   * Default false: no audio at all.
   */
  dragSoundEnabled?: boolean;
  /**
   * The sounds' character, for both soundEnabled and dragSoundEnabled. "glass" (default): the gliding toggle tone, and
   * glass tinks as drag detents. "click": a tiny, dry mechanical click (a ~4ms burst around 1.8kHz) instead: one per
   * toggle, higher to ON (2kHz) than to OFF (1.6kHz), and one at each drag detent, pitched between the two by place,
   * with the same speed-to-loudness and one-per-move rule. "soft": a soft, round app-button tap instead (a pure sine
   * that pops in with a quick pitch drop and fades over ~100ms): one per toggle, 655Hz to ON and 557Hz to OFF, and a
   * miniature of it (~30ms) at each drag detent, pitched between the two by place, with the same rules. No effect
   * without a sound on.
   */
  soundStyle?: SwitchSoundStyle;
};

/** Every switch option: sizes, colors and behavior (each works in both variants unless it says otherwise). */
export type SwitchOptions = SwitchSize & SwitchColors & SwitchBehavior;
/** @deprecated Renamed: use SwitchOptions. */
export type LiquidSwitchOptions = SwitchOptions;

export type SwitchProps = RootProps &
  SwitchOptions & {
    /** The look: "liquid" (default) or "classic". Every other prop means the same in both. */
    variant?: SwitchVariant;
    /** @deprecated Use `variant`: `isLiquid` is `variant="liquid"`, `isLiquid={false}` is `variant="classic"`. `variant` wins when both are given. */
    isLiquid?: boolean;
  };

/** The color props as the CSS variables they set (undefined when not given, so CSS keeps its say). */
function colorVars({
  activeTrackFill,
  inactiveTrackFill,
  thumbFill,
  liquidAccent,
  liquidGlassFill,
  strokeColor,
  activeStrokeColor,
  thumbBoxShadow,
  trackBoxShadow,
  thumbHoverColor,
  thumbHoverDuration,
}: SwitchColors) {
  return {
    "--switch-thumb-hover-color": thumbHoverColor,
    "--switch-thumb-hover-duration":
      typeof thumbHoverDuration === "number" && Number.isFinite(thumbHoverDuration)
        ? `${Math.max(0, thumbHoverDuration)}s`
        : undefined,
    "--switch-thumb-box-shadow": thumbBoxShadow,
    "--switch-track-box-shadow": trackBoxShadow,
    "--switch-stroke-color": strokeColor,
    "--switch-active-stroke-color": activeStrokeColor,
    "--switch-active-track-fill": activeTrackFill,
    "--switch-inactive-track-fill": inactiveTrackFill,
    "--switch-thumb-fill": thumbFill,
    "--liquid-accent": liquidAccent,
    "--liquid-glass-fill": liquidGlassFill,
  };
}

/**
 * How far the pointer must move before a press becomes a drag, in px: the usual touch slop, so the few px a pointer
 * drifts during an ordinary click or tap don't turn it into a drag that then cancels the click. (Not dragThreshold,
 * which is how far a drag must go to toggle.)
 */
const DRAG_START_PX = 8;
/** Default dragThreshold, in % of the thumb's travel. */
const DEFAULT_DRAG_THRESHOLD = 30;
/** How long the thumb stays "liquid" after a liquid toggle, in ms. */
const BUBBLE_MS = 420;
/**
 * In the click-first modes, a press held this long without moving turns liquid, in ms; a release before it is a
 * click. Unhurried clicks and taps last up to about 250ms, so this stays above that.
 */
const HOLD_MS = 300;
/** How long liquid motion stays in effect after a liquid toggle or release, so its settle can finish, in ms. */
const SETTLE_MS = 650;
/** Stretch of the lens along its motion during a liquid click, and how long it lasts (ms). */
const CLICK_STRETCH = 6;
const CLICK_STRETCH_MS = 220;
/**
 * When the liquid move's thumb comes to rest, in ms before liquidSpeed, for "expand" (liquidThumbEnter), whose bubble
 * ends then. With bounce, the end of --liquid-move-dur (600ms): the bounce plays out until then. Without it, the
 * --liquid-settle-ease ease-out over --liquid-settle-dur (350ms) is 98% of the way at 225ms (64% of it) and the rest is
 * sub-pixel creep: ending the bubble at the transition's end instead kept the thumb grown, still, at the end for ~125ms
 * (at speed 1), only 70ms short of "travel"'s bubble, so the two looked the same. Keep in sync with those variables.
 */
const SETTLE_ARRIVE_MS = 225;
const BOUNCE_MOVE_MS = 600;
/**
 * "edge" color mode: the thumb within this many px of an end counts as at that end (sub-pixel rounding of the
 * measured travel must not keep it from getting there).
 */
const EDGE_SLOP_PX = 0.5;
/** How long a release keeps its own transitions (data-liquid-release / data-liquid-color-release), in ms: past the color fade. */
const RELEASE_MS = 320;
/** smoothSpeed and liquidSpeed: the range they are clamped to (a factor of the default speed). */
const MIN_SPEED = 0.5;
/** smoothSpeed and liquidSpeed when not given (the stylesheet's fallback for --liquid-smooth-speed and --liquid-speed too). */
const DEFAULT_SPEED = 1.5;
const MAX_SPEED = 2;
/** A speed prop clamped to MIN_SPEED…MAX_SPEED; undefined (the stylesheet's default, DEFAULT_SPEED) when not a finite number. */
const toSpeed = (v: number | undefined) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(MAX_SPEED, Math.max(MIN_SPEED, v)) : undefined;
/**
 * The bounce curve (--liquid-bounce): the rise to the end (to 18%), then inward dips that spring back off it.
 * Each dip is [position, depth at bounceStrength 1]; bounceStrength scales the depths. At 1 this is exactly the
 * stylesheet's --liquid-bounce.
 */
const BOUNCE_RISE = "0, 0.38 4%, 0.68 8%, 0.88 12%, 0.98 16%, 1 18%";
const BOUNCE_DIPS: readonly (readonly [dip: number, rest: number, depth: number])[] = [
  [27, 38, 0.07],
  [48, 60, 0.025],
  [70, 80, 0.005],
];
const DEFAULT_BOUNCE_STRENGTH = 1;
const MAX_BOUNCE_STRENGTH = 4;
/** bounceStrength clamped to 0…MAX_BOUNCE_STRENGTH; undefined (the stylesheet's curve) when not given, not finite, or 1. */
const toBounceStrength = (v: number | undefined) =>
  typeof v === "number" && Number.isFinite(v) && v !== DEFAULT_BOUNCE_STRENGTH
    ? Math.min(MAX_BOUNCE_STRENGTH, Math.max(0, v))
    : undefined;
/** The bounce curve at a strength (see BOUNCE_DIPS). */
function bounceCurve(strength: number = DEFAULT_BOUNCE_STRENGTH): string {
  const dips = BOUNCE_DIPS.map(([at, rest, depth]) => `${+(1 - depth * strength).toFixed(4)} ${at}%, 1 ${rest}%`);
  return `linear(${BOUNCE_RISE}, ${dips.join(", ")}, 1)`;
}
/** Default thumb width ÷ height: slightly elongated, like a liquid glass capsule. */
const DEFAULT_THUMB_RATIO = 1.5;
/** While dragging, the lens stretches along the motion by up to this many pointer px per event (and squashes across it). */
const MAX_STRETCH = 10;

const toLength = (v: SwitchLength | undefined) => (typeof v === "number" ? `${v}px` : v);

/** "12", 12, "1.5rem" → number + unit; anything else (calc, var, …) → null. */
function parseLength(v: SwitchLength): { n: number; unit: string } | null {
  if (typeof v === "number") return { n: v, unit: "px" };
  const m = /^\s*(-?\d*\.?\d+)([a-z%]*)\s*$/i.exec(v);
  return m ? { n: Number(m[1]), unit: m[2].toLowerCase() || "px" } : null;
}

/**
 * The requested thumb size as CSS values, plus its aspect ratio (width ÷ height), which the stylesheet needs to
 * shrink the thumb proportionally. With only one side given, the other follows the default ratio. With both given
 * in lengths whose ratio can't be read here (different units, calc…), the ratio is measured after mount.
 */
function thumbRequest(width?: SwitchLength, height?: SwitchLength) {
  const tw = toLength(width);
  const th = toLength(height);
  if (tw === undefined && th === undefined) return { tw, th, ratio: undefined, known: true };
  if (th === undefined)
    return {
      tw,
      th: `calc(${tw} / ${DEFAULT_THUMB_RATIO})`,
      ratio: DEFAULT_THUMB_RATIO,
      known: true,
    };
  if (tw === undefined)
    return {
      tw: `calc(${th} * ${DEFAULT_THUMB_RATIO})`,
      th,
      ratio: DEFAULT_THUMB_RATIO,
      known: true,
    };
  const a = parseLength(width!);
  const b = parseLength(height!);
  const ratio = a && b && a.unit === b.unit && a.n > 0 && b.n > 0 ? a.n / b.n : undefined;
  return { tw, th, ratio, known: ratio !== undefined };
}

type Drag = {
  pointerId: number;
  startX: number;
  lastX: number;
  startChecked: boolean;
  travel: number;
  progress: number;
  dragging: boolean;
  /** "edge" color mode: the end (0 or 1) the thumb last reached during this drag (its color stays), or null if none yet. */
  edge: 0 | 1 | null;
  /** When (ms, the event's time) the thumb was last moved: the drag sound follows its speed. */
  lastT: number;
};

/** Reads a registered <length> custom property, which the browser resolves to px. */
const readPx = (el: Element, name: string) => parseFloat(getComputedStyle(el).getPropertyValue(name));

/** The thumb's travel in px as laid out (whatever props, variables or classes set it); 0 if unknown. */
function measureTravel(root: HTMLElement, thumb: HTMLElement | null): number {
  if (!thumb) return 0;
  const registered = readPx(thumb, "--liquid-travel-px");
  if (Number.isFinite(registered)) return registered;
  return root.clientWidth - thumb.offsetWidth - 2 * thumb.offsetLeft;
}

/**
 * The switch, in either variant: one component, one set of props, one interaction model; the variant only picks
 * what the thumb is drawn with. The thumb is a capsule (true width and height, fully rounded ends; a circle when they
 * match) that fits inside the track. The track has an anti-aliased capsule-shaped hole that follows it; the
 * thumb holds a "lens" with a goo-filtered copy of the track under a white cover. While pressed (or just after
 * a liquid toggle) the lens grows, the cover fades and the hole widens, so the thumb reads as a glass lens with
 * the track's color flowing inside it; while dragged it stretches along the motion. interactionMode picks what a
 * plain click does; holds, drags and releases are always liquid (see LiquidSwitchOptions). The lens grows by resizing
 * rather than a scale transform, so filters and shadows are drawn at screen resolution and keep crisp edges.
 * The classic variant draws the same thumb as a plain capsule (.mm-switch-knob) in the same place, with no lens,
 * hole, filter or glass, and the same interaction (holds, drags, settles; its pressed state is
 * --switch-thumb-pressed-box-shadow, if CSS sets one).
 * Styles live in styles.css (.mm-liquid-*, shared by both variants, and .mm-switch-knob); motion is CSS transitions only.
 * Documented in SWITCH.md (next to this file): keep it in sync with every change to props, defaults or behavior.
 */
export function Switch({
  variant: variantProp,
  isLiquid,
  width,
  height,
  thumbWidth,
  thumbHeight,
  thumbSize,
  thumbOffset,
  thumbMarginTop,
  thumbMarginRight,
  thumbMarginBottom,
  thumbMarginLeft,
  thumbTravel,
  trackRadius,
  radius,
  thumbRadius,
  stroke,
  interactionMode = "instant",
  liquidActivationDuration,
  colorTransitionMode = "edge",
  releaseLiquidThumb = "instant",
  liquidThumbExit = "shrink",
  liquidThumbEnter = "travel",
  bounce = false,
  bounceStrength,
  smoothSpeed,
  liquidSpeed,
  soundEnabled = false,
  dragSoundEnabled = false,
  soundStyle = "glass",
  soundVolume,
  dragThreshold,
  activeTrackFill,
  inactiveTrackFill,
  thumbFill,
  liquidAccent,
  liquidGlassFill,
  strokeColor,
  activeStrokeColor,
  thumbBoxShadow,
  trackBoxShadow,
  thumbHoverColor,
  thumbHoverDuration,
  className,
  style,
  disabled,
  onCheckedChange,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onClick,
  ...props
}: SwitchProps) {
  const variant: SwitchVariant = variantProp ?? (isLiquid === false ? "classic" : "liquid");
  const liquidLook = variant === "liquid";
  const colors = colorVars({
    activeTrackFill,
    inactiveTrackFill,
    thumbFill,
    liquidAccent,
    liquidGlassFill,
    strokeColor,
    activeStrokeColor,
    thumbBoxShadow,
    trackBoxShadow,
    thumbHoverColor,
    thumbHoverDuration,
  });
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gooId = `liquid-goo-${id}`;
  const strokeGooId = `liquid-goo-stroke-${id}`;
  const thumbRef = React.useRef<HTMLSpanElement>(null);

  const request = thumbRequest(thumbWidth ?? thumbSize, thumbHeight ?? thumbSize);
  const [measuredRatio, setMeasuredRatio] = React.useState<number>();
  const ratio = request.ratio ?? measuredRatio ?? DEFAULT_THUMB_RATIO;

  React.useLayoutEffect(() => {
    if (request.known || !thumbRef.current) return;
    const w = readPx(thumbRef.current, "--liquid-req-w");
    const h = readPx(thumbRef.current, "--liquid-req-h");
    if (w > 0 && h > 0) setMeasuredRatio(w / h);
  }, [request.known, request.tw, request.th]);

  /** A press that turned liquid: held past HOLD_MS, dragged, or any press in liquid mode. */
  const [pressed, setPressed] = React.useState(false);
  /** The liquid morph right after a liquid toggle. */
  const [bubble, setBubble] = React.useState(false);
  /** Liquid motion kept on after a liquid toggle or release, until its settle finishes. */
  const [settling, setSettling] = React.useState(false);
  const [dragProgress, setDragProgress] = React.useState<number | null>(null);
  /** The track's color while dragging (0 off … 1 on): the thumb's progress in "drag" mode, the reached end's in "edge" mode. */
  const [dragColor, setDragColor] = React.useState<number | null>(null);
  /**
   * The drag just released, while its own transitions apply: how the thumb finishes (releaseLiquidThumb) and how
   * the color changes: "fade" (an "edge" fade begun at an end carries on), "instant" (no animation), or the
   * release's own (undefined).
   */
  const [release, setRelease] = React.useState<{ anim: SwitchReleaseLiquidThumb; color?: "fade" | "instant" } | null>(
    null,
  );
  const [stretch, setStretch] = React.useState(0);
  /**
   * The press in progress, from pointerdown until it ends (pointerup, pointercancel, or a release anywhere else);
   * null between presses. Only its own pointer moves or ends it.
   */
  const drag = React.useRef<Drag | null>(null);
  /** After a drag ends: the state the drag settled on, read (and cleared) by the click that follows the pointerup. */
  const dragResult = React.useRef<{ from: boolean; to: boolean } | null>(null);
  /**
   * Whether the current (or just released) press turned liquid, so the click it causes toggles as liquid. Set when
   * the press turns liquid; cleared by every pointerdown, by the click it causes, and by a release that causes none.
   */
  const liquidPress = React.useRef(false);
  /**
   * Whether the current (or just released) press was held for HOLD_MS (in every mode), so its click is a released
   * hold (liquidThumbExit). Cleared like liquidPress.
   */
  const heldPress = React.useRef(false);
  const holdTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const bubbleTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const settleTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const stretchTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  const releaseTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  /** Removes the window listeners that end a press released outside the switch. */
  const unlistenPress = React.useRef<() => void>(undefined);

  React.useEffect(
    () => () => {
      [holdTimer, bubbleTimer, settleTimer, stretchTimer, releaseTimer].forEach((t) => clearTimeout(t.current));
      unlistenPress.current?.();
    },
    [],
  );

  const clickFirst = interactionMode !== "liquid";

  // Sound (soundEnabled): played where the state changes (onCheckedChange, which every toggle goes through once), so
  // one interaction makes one sound at most. Controlled, the change is the parent's to make: the sound waits for the
  // checked prop to take the value asked for. Without soundEnabled none of this touches audio.
  const controlled = props.checked !== undefined;
  const volume = toVolume(soundVolume);
  /** Controlled: the state a toggle asked for, until the parent applies it (sound) or a later toggle replaces it. */
  const pendingSound = React.useRef<boolean | null>(null);
  React.useEffect(() => {
    if (!soundEnabled) return;
    retainSound();
    return releaseSound;
  }, [soundEnabled]);
  /** The drag sound in progress (dragSoundEnabled), from the drag's start until its press ends. */
  const dragVoice = React.useRef<DragVoice | null>(null);
  const stopDragSound = () => {
    dragVoice.current?.stop();
    dragVoice.current = null;
  };
  React.useEffect(() => {
    if (!dragSoundEnabled) return;
    retainSound();
    return () => {
      stopDragSound(); // before the context may close
      releaseSound();
    };
  }, [dragSoundEnabled]);
  React.useEffect(() => {
    const pending = pendingSound.current;
    pendingSound.current = null;
    if (soundEnabled && pending !== null && pending === props.checked) playToggleSound(pending, volume, soundStyle);
    // Only a change of the checked prop can apply a pending toggle.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.checked]);
  const handleCheckedChange = (next: boolean) => {
    onCheckedChange?.(next);
    if (!soundEnabled) return;
    if (controlled) pendingSound.current = next;
    else playToggleSound(next, volume, soundStyle);
  };
  const smoothSpeedValue = toSpeed(smoothSpeed);
  const liquidSpeedValue = toSpeed(liquidSpeed);
  const bounceStrengthValue = toBounceStrength(bounceStrength);
  /** The liquid motion's timers, scaled like its CSS durations (--liquid-speed). */
  const liquidMs = (ms: number) => ms / (liquidSpeedValue ?? DEFAULT_SPEED);
  /** A release keeps its own transitions past the slower of its color fade (smooth timing) and its liquid parts. */
  const releaseMs = RELEASE_MS / Math.min(smoothSpeedValue ?? DEFAULT_SPEED, liquidSpeedValue ?? DEFAULT_SPEED);
  /** dragThreshold as a fraction of the travel, clamped to 1…100%. */
  const threshold =
    Math.min(100, Math.max(1, Number.isFinite(dragThreshold) ? dragThreshold! : DEFAULT_DRAG_THRESHOLD)) / 100;

  const settle = () => {
    clearTimeout(settleTimer.current);
    setSettling(true);
    settleTimer.current = setTimeout(() => setSettling(false), liquidMs(SETTLE_MS));
  };

  /** The liquid toggle's morph: grown (and stretched) for `ms` (before liquidSpeed), settling as liquid. */
  const startBubble = (ms = BUBBLE_MS) => {
    clearTimeout(bubbleTimer.current);
    setBubble(true);
    bubbleTimer.current = setTimeout(() => setBubble(false), liquidMs(ms));
    clearTimeout(stretchTimer.current);
    setStretch(CLICK_STRETCH);
    stretchTimer.current = setTimeout(() => setStretch(0), liquidMs(CLICK_STRETCH_MS));
    settle();
  };

  /** Drops whatever liquid look an earlier interaction left (its bubble, stretch or settle), so the next starts clean. */
  const clearLiquid = () => {
    [bubbleTimer, settleTimer, stretchTimer].forEach((t) => clearTimeout(t.current));
    setBubble(false);
    setSettling(false);
    setStretch(0);
  };

  const turnLiquid = () => {
    clearTimeout(holdTimer.current);
    liquidPress.current = true;
    setPressed(true);
  };

  /** The press has been held HOLD_MS: a hold, not a click. Click-first modes turn liquid now; liquid mode already is. */
  const hold = () => {
    heldPress.current = true;
    if (clickFirst) turnLiquid();
  };

  /**
   * Ends the press in progress (if any). `clicks`: whether a click on the switch follows (a release on it).
   * `color`: for a drag released on the switch, how its color changes (see `release`).
   */
  const endPress = (clicks: boolean, color?: "fade" | "instant") => {
    const d = drag.current;
    if (!d) return;
    stopDragSound(); // released or cancelled: the glide fades out
    clearTimeout(holdTimer.current);
    unlistenPress.current?.();
    unlistenPress.current = undefined;
    clearTimeout(releaseTimer.current);
    if (d.dragging) {
      // A drag's release: "instant" ends every bit of the liquid look at once (no settle); "smooth" settles as liquid.
      setRelease({ anim: releaseLiquidThumb, color });
      releaseTimer.current = setTimeout(() => setRelease(null), releaseMs);
      if (releaseLiquidThumb === "instant") clearLiquid();
      else if (liquidPress.current) settle();
    } else {
      setRelease(null);
      if (liquidPress.current) settle();
    }
    // A release on the switch is followed by its click, which reads and clears liquidPress; any other release isn't.
    if (!clicks) liquidPress.current = heldPress.current = false;
    drag.current = null;
    setPressed(false);
    setDragProgress(null);
    setDragColor(null);
    setStretch(0);
  };

  const active = pressed || bubble || dragProgress !== null;
  /** Turned liquid by a press and hold (or a drag) in a click-first mode: grows at liquidActivationDuration. */
  const holding = pressed && clickFirst;
  /** The motion style in effect now: liquid while pressed, dragged, bubbling or settling; otherwise the click mode. */
  const motion: SwitchInteractionMode = active || settling ? "liquid" : interactionMode;

  return (
    <SwitchRoot
      {...props}
      disabled={disabled}
      data-variant={variant}
      data-liquid-interaction={interactionMode}
      data-liquid-color-transition={colorTransitionMode}
      data-liquid-motion={motion}
      data-liquid-active={active ? "" : undefined}
      data-liquid-dragging={dragProgress !== null ? "" : undefined}
      data-liquid-holding={holding ? "" : undefined}
      data-liquid-release-liquid-thumb={releaseLiquidThumb}
      data-liquid-thumb-exit={liquidThumbExit}
      data-liquid-thumb-enter={liquidThumbEnter}
      data-liquid-sound={soundEnabled ? "" : undefined}
      data-liquid-drag-sound={dragSoundEnabled ? "" : undefined}
      data-liquid-sound-style={soundEnabled || dragSoundEnabled ? soundStyle : undefined}
      data-liquid-bounce={bounce ? "on" : "off"}
      data-liquid-stroke={stroke ? "" : undefined}
      data-liquid-drag-threshold={threshold * 100}
      data-liquid-release={release?.anim}
      data-liquid-color-release={release?.color}
      className={className ? `mm-liquid-switch ${className}` : "mm-liquid-switch"}
      style={
        {
          "--liquid-w": toLength(width),
          "--liquid-h": toLength(height),
          "--liquid-tw": request.tw,
          "--liquid-th": request.th,
          "--liquid-ratio": request.tw === undefined ? undefined : ratio,
          "--liquid-offset": toLength(thumbOffset),
          "--liquid-margin-top": toLength(thumbMarginTop),
          "--liquid-margin-right": toLength(thumbMarginRight),
          "--liquid-margin-bottom": toLength(thumbMarginBottom),
          "--liquid-margin-left": toLength(thumbMarginLeft),
          "--liquid-travel": toLength(thumbTravel),
          "--liquid-radius": toLength(trackRadius ?? radius),
          "--liquid-thumb-radius": toLength(thumbRadius),
          // A length sets the stroke's width; true keeps CSS's (2px by default). data-liquid-stroke turns it on.
          "--liquid-stroke-width": stroke === true || !stroke ? undefined : toLength(stroke),
          "--liquid-smooth-speed": smoothSpeedValue,
          "--liquid-speed": liquidSpeedValue,
          "--liquid-bounce": bounceStrengthValue === undefined ? undefined : bounceCurve(bounceStrengthValue),
          "--liquid-activation-dur":
            liquidActivationDuration !== undefined && Number.isFinite(liquidActivationDuration)
              ? `${Math.max(0, liquidActivationDuration)}ms`
              : undefined,
          ...colors,
          ...style,
          "--liquid-goo": liquidLook ? `url(#${gooId})` : undefined,
          ...(stretch ? { "--liquid-stretch": stretch } : null),
          // While dragging, the thumb follows the pointer, and the color follows colorTransitionMode.
          ...(dragProgress !== null ? { "--liquid-p": dragProgress, "--liquid-on": dragProgress } : null),
          ...(dragColor !== null ? { "--liquid-color": dragColor } : null),
        } as React.CSSProperties
      }
      onCheckedChange={handleCheckedChange}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        // One press at a time: a second pointer (another finger) doesn't restart or steal the one in progress.
        if (e.defaultPrevented || disabled || e.button !== 0 || drag.current) return;
        dragResult.current = null;
        liquidPress.current = heldPress.current = false;
        pendingSound.current = null; // a toggle the parent never applied doesn't sound later
        // The previous release's own transitions end here (a color fade still running carries on).
        clearTimeout(releaseTimer.current);
        setRelease(null);
        // A new interaction starts from the resting state, not from what the previous one left running.
        if (clickFirst) clearLiquid();
        const pointerId = e.pointerId;
        drag.current = {
          pointerId,
          startX: e.clientX,
          lastX: e.clientX,
          startChecked: e.currentTarget.dataset.state === "checked",
          travel: measureTravel(e.currentTarget, thumbRef.current),
          // where the thumb is (read by the drag sound's first move; everything else reads it once a move set it)
          progress: e.currentTarget.dataset.state === "checked" ? 1 : 0,
          dragging: false,
          edge: null,
          lastT: e.timeStamp,
        };
        // The drag sound starts on a later pointermove; get audio ready within this gesture (autoplay rules).
        if (dragSoundEnabled && volume > 0) warmSound();
        // A release away from the switch (no pointerup reaches it, so no click follows) still ends the press.
        const release = (ev: PointerEvent) => ev.pointerId === pointerId && endPress(false);
        window.addEventListener("pointerup", release);
        window.addEventListener("pointercancel", release);
        unlistenPress.current = () => {
          window.removeEventListener("pointerup", release);
          window.removeEventListener("pointercancel", release);
        };
        clearTimeout(holdTimer.current);
        // Liquid mode is liquid from the first touch; the others wait to see whether this is a click or a hold.
        // Every mode times the hold (for liquidThumbExit): a drag (turnLiquid) or the press's end stops the timer.
        if (!clickFirst) turnLiquid();
        holdTimer.current = setTimeout(hold, HOLD_MS);
      }}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        const d = drag.current;
        if (!d || e.pointerId !== d.pointerId || !d.travel) return;
        const dx = e.clientX - d.startX;
        if (!d.dragging) {
          if (Math.abs(dx) < DRAG_START_PX) return;
          d.dragging = true;
          turnLiquid();
          try {
            e.currentTarget.setPointerCapture?.(e.pointerId);
          } catch {
            // the pointer is already gone (or synthetic): the drag goes on without capture
          }
        }
        const progress = Math.min(1, Math.max(0, (d.startChecked ? 1 : 0) + dx / d.travel));
        if (dragSoundEnabled) {
          // The drag sound: started with the drag, then fed the thumb's place and speed (travels per second; the
          // thumb, not the pointer, so it falls silent where the thumb stops at an end).
          const dt = Math.max(8, e.timeStamp - d.lastT) / 1000;
          if (!dragVoice.current) dragVoice.current = startDragSound(d.progress, volume, soundStyle);
          dragVoice.current?.update(progress, Math.abs(progress - d.progress) / dt, volume);
        }
        d.lastT = e.timeStamp;
        d.progress = progress;
        setStretch(Math.min(Math.abs(e.clientX - d.lastX), MAX_STRETCH));
        d.lastX = e.clientX;
        setDragProgress(d.progress);
        // "drag": the color follows the thumb.
        if (colorTransitionMode === "drag") setDragColor(d.progress);
        else {
          // "edge": reaching an end (where the thumb really stops) takes its color, with the smooth fade (see the
          // stylesheet), and keeps it, wherever the thumb goes, until the other end is reached.
          const enter = EDGE_SLOP_PX / d.travel;
          if (d.progress <= enter) d.edge = 0;
          else if (d.progress >= 1 - enter) d.edge = 1;
          setDragColor(d.edge ?? (d.startChecked ? 1 : 0));
        }
      }}
      onPointerUp={(e) => {
        onPointerUp?.(e);
        const d = drag.current;
        if (!d || e.pointerId !== d.pointerId) return;
        if (!d.dragging) return endPress(true);
        // Taken at least `threshold` of the travel away from its start, the thumb goes to the other end and the
        // switch toggles (the click that follows does it); short of it, it goes back. At 50% this is "the nearer
        // end wins", exactly as before the threshold existed (on iff progress >= 0.5).
        const to = d.progress >= (d.startChecked ? 1 - threshold : threshold);
        dragResult.current = { from: d.startChecked, to };
        // The color: "edge": if an end was reached and its locked color is the state's, its fade carries on;
        // otherwise (no end reached, or the drag lands on the other state than the last end reached), straight to
        // the state's color, no fade. "drag": back short of the threshold, back at once to the state's color; else
        // the release's own.
        const edgeFade = d.edge !== null && (d.edge === 1) === to;
        const color =
          colorTransitionMode === "edge"
            ? edgeFade
              ? "fade"
              : "instant"
            : to === d.startChecked
              ? "instant"
              : undefined;
        endPress(true, color);
        // A mouse release fires its click right after this, in the same task. A touch release after a drag fires
        // none (iOS Safari, Chrome on Android), and without that click the drag would never toggle. So if the
        // click has not come by the next task, dispatch it ourselves (once: the click clears dragResult).
        const el = e.currentTarget;
        const pending = dragResult.current;
        setTimeout(() => {
          if (dragResult.current === pending && pending) el.click();
        }, 0);
      }}
      onPointerCancel={(e) => {
        onPointerCancel?.(e);
        if (drag.current && e.pointerId === drag.current.pointerId) endPress(false);
      }}
      onClick={(e) => {
        onClick?.(e);
        // Everything a press left for its click is read here, synchronously, and cleared, so nothing carries over.
        const result = dragResult.current;
        const liquid = interactionMode === "liquid" || liquidPress.current;
        const held = heldPress.current;
        dragResult.current = null;
        liquidPress.current = heldPress.current = false;
        // A drag that ends on the side it started from must not toggle; one that crossed over lets the click do it.
        if (result && result.from === result.to) e.preventDefault();
        if (e.defaultPrevented) return; // no toggle follows
        // A drag's toggle already settles from the release, and so does a released hold's with "shrink": the same
        // exit (the pressed state ended on release; no bubble keeps the thumb grown). Other toggles: liquid ones
        // bubble (a released hold's with "travel": grown on the way, shrinking at the end), the rest are plain.
        if (result || (held && liquidThumbExit === "shrink")) return;
        // A simple click's bubble is liquidThumbEnter's: "expand" ends it as the thumb arrives, "travel" keeps the
        // liquid click's own length (as a released hold's "travel" exit does).
        if (liquid) startBubble(!held && liquidThumbEnter === "expand" ? (bounce ? BOUNCE_MOVE_MS : SETTLE_ARRIVE_MS) : BUBBLE_MS);
        else clearLiquid();
      }}
    >
      <span aria-hidden className="mm-liquid-track">
        {/* The stroke: a ring round the fills, under their edge (see .mm-liquid-stroke). */}
        {stroke ? <span className="mm-liquid-stroke" /> : null}
      </span>
      {/* trackBoxShadow, over the track and under the thumb (see .mm-liquid-track-shadow). */}
      <span aria-hidden className="mm-liquid-track-shadow" />
      <SwitchThumb ref={thumbRef} className="mm-liquid-thumb">
        {liquidLook ? (
          <span className="mm-liquid-lens">
            <span className="mm-liquid-tint" />
            <span className="mm-liquid-glass" />
            <span className="mm-liquid-wrap">
              {stroke ? (
                // The stroke seen through the lens, under the track's shapes: its own goo layer, holding the
                // track's shapes twice as marks for its filter, grown by the stroke (.mm-liquid-sk) and as they
                // are (.mm-liquid-sk-in); the filter paints the first minus the second (see .mm-liquid-goo-stroke).
                <span className="mm-liquid-goo mm-liquid-goo-stroke" style={{ filter: `url(#${strokeGooId})` }}>
                  <span className="mm-liquid-ring mm-liquid-ring-l mm-liquid-sk" />
                  <span className="mm-liquid-ring mm-liquid-ring-r mm-liquid-sk" />
                  <span className="mm-liquid-sk mm-liquid-cut">
                    <span className="mm-liquid-pill">
                      <span className="mm-liquid-pill-run">
                        <span className="mm-liquid-pill-body" />
                      </span>
                    </span>
                  </span>
                  <span className="mm-liquid-ring mm-liquid-ring-l mm-liquid-sk-in" />
                  <span className="mm-liquid-ring mm-liquid-ring-r mm-liquid-sk-in" />
                  <span className="mm-liquid-sk-in mm-liquid-cut">
                    <span className="mm-liquid-pill">
                      <span className="mm-liquid-pill-run">
                        <span className="mm-liquid-pill-body" />
                      </span>
                    </span>
                  </span>
                </span>
              ) : null}
              <span className="mm-liquid-goo">
                <span className="mm-liquid-ring mm-liquid-ring-l" />
                <span className="mm-liquid-ring mm-liquid-ring-r" />
                {/* The pill, cut where the end fills are, so no part of the track is drawn twice. */}
                <span className="mm-liquid-cut">
                  <span className="mm-liquid-pill">
                    <span className="mm-liquid-pill-run">
                      <span className="mm-liquid-pill-body" />
                    </span>
                  </span>
                </span>
              </span>
            </span>
            <span className="mm-liquid-cover" />
            <span className="mm-liquid-thumb-shadow" />
          </span>
        ) : (
          <span className="mm-switch-knob" />
        )}
      </SwitchThumb>
      {liquidLook && (
        <svg aria-hidden focusable="false" width="0" height="0" style={{ position: "absolute" }}>
          <defs>
            {/*
            Gooey merge, kept light: a small blur, then an alpha threshold at 50% that ramps over about half a
            design px (--u), so the track and the end fills (.mm-liquid-ring) join smoothly while every edge stays
            where it is drawn, crisp but anti-aliased, as on the iOS lens; a stronger goo rounds the band ends off
            and eats the thin parts. The blur is a fraction of the lens (objectBoundingBox) so it scales with the
            thumb: 0.04 × the grown lens height (about 1u). Horizontally it is divided by the aspect ratio, so the
            blur stays round on an elongated thumb instead of smearing sideways.
            Translucent fills: the merge works on the shapes ("shape": paint at least 40% opaque counts as solid,
            ramping in from 30%; the lens's faint light over its clear parts, at most about 25% in the dark theme,
            doesn't), and the paint's own opacity is put back after it ("paint": the source's alpha, spread by the
            blur's reach so it also covers what the merge fills in). So a translucent fill keeps its edges and its
            translucency in the lens; a fill under 30% opacity doesn't show in it. This relies on nothing in the lens
            being drawn twice (see .mm-liquid-cut). Opaque fills come out as before.
          */}
            <filter id={gooId} primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
              <feComponentTransfer in="SourceGraphic" result="shape">
                <feFuncA type="linear" slope="10" intercept="-3" />
              </feComponentTransfer>
              <feGaussianBlur in="shape" stdDeviation={`${(0.04 / ratio).toFixed(4)} 0.04`} result="blur" />
              <feColorMatrix
                in="blur"
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 5 -2"
                result="goo"
              />
              <feComposite in="shape" in2="goo" operator="atop" result="merged" />
              <feMorphology in="SourceAlpha" operator="dilate" radius={`${(0.04 / ratio).toFixed(4)} 0.04`} result="paint" />
              <feComposite in="merged" in2="paint" operator="in" />
            </filter>
            {/*
            The stroke's goo (.mm-liquid-goo-stroke): its marks are black (the track's shapes grown by the stroke)
            with white over them (the track's own shapes). "outer": the whole mark (its alpha), merged as above.
            "inner": the white (its red channel), merged a little tighter: it starts where the track's merged edge
            is fully in (the blur at 60%, where the track's goo ramps over 40-60%) and is in by 70%. So the stroke
            reaches under the fill's soft edge, just far enough that no pale seam shows between them, and no
            further: a translucent fill shows it only along its own soft edge. The ring between the two is painted
            in the stroke's color, with its own opacity (.mm-liquid-stroke-paint: --liquid-stroke-paint).
          */}
            {stroke ? (
              <filter id={strokeGooId} primitiveUnits="objectBoundingBox" colorInterpolationFilters="sRGB">
                <feGaussianBlur in="SourceAlpha" stdDeviation={`${(0.04 / ratio).toFixed(4)} 0.04`} result="outerBlur" />
                <feComponentTransfer in="outerBlur" result="outer">
                  <feFuncA type="linear" slope="5" intercept="-2" />
                </feComponentTransfer>
                <feColorMatrix
                  in="SourceGraphic"
                  type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0"
                  result="track"
                />
                <feGaussianBlur in="track" stdDeviation={`${(0.04 / ratio).toFixed(4)} 0.04`} result="innerBlur" />
                <feComponentTransfer in="innerBlur" result="inner">
                  <feFuncA type="linear" slope="10" intercept="-6" />
                </feComponentTransfer>
                <feComposite in="outer" in2="inner" operator="out" result="ring" />
                <feFlood className="mm-liquid-stroke-paint" result="paint" />
                <feComposite in="paint" in2="ring" operator="in" />
              </filter>
            ) : null}
          </defs>
        </svg>
      )}
    </SwitchRoot>
  );
}
