/**
 * The switch's optional sounds (soundEnabled, soundVolume): synthesized with the Web Audio API, no audio files.
 *
 * Each toggle plays one short, soft sound (about 70ms audible), shaped after the thumb's liquid motion: a crisp, quiet tap
 * (a few ms of filtered noise: the touch of glass) and a rounded tone that glides as the thumb slides (a sine with
 * a little of its octave, under a low-pass filter so it stays soft). ON glides up and ends brighter; OFF glides down
 * and ends darker: distinct, from one family. Every layer goes through one output gain set to the volume, so the
 * volume is the only level anywhere; the layers' gains below are their balance in the mix (they peak below 1
 * together, so volume 1 is full scale without clipping).
 *
 * One AudioContext is shared by every switch on the page, created on the first sound (which a click, tap or key
 * press plays, so the browser's autoplay rules allow it) and resumed if the browser suspended it. Each sound's nodes
 * stop by themselves and are disconnected when it ends; the context is closed when the last switch that uses sound
 * unmounts. Nothing here runs unless a switch has soundEnabled or dragSoundEnabled: without them, no context is created.
 *
 * Dragging (dragSoundEnabled) is made of the toggle sound's own pieces, as "glass tinks": while the thumb is dragged,
 * each time it crosses one of 8 even steps along the track it plays a tiny glass tink: the toggle's tone an octave up
 * (a sine, from 880Hz at the off end up to 1720Hz at the on end: the toggle tones' range, doubled, so small speakers
 * play it) with a glass's inharmonic ring above it (partials at 2.76× and 5.4×, dying faster) and a quiet touch of the
 * toggle's tap (its color moving from OFF's to ON's), ringing about 70ms. It is as loud as the thumb is fast: soft
 * when it is moved slowly, silent when it barely moves or stops (also where it stops at an end). At most one tink per
 * move, so a fast drag never rattles. Each tink ends by itself, so a release never cuts one off.
 *
 * The other style, "click" (soundStyle), replaces both with a tiny, dry mechanical click: a sine burst of a few cycles
 * around 1.8kHz, swelling for 1.2ms and gone about 4ms later. A toggle plays one click, at 2kHz to ON and 1.6kHz to
 * OFF; a drag plays one at each detent, pitched between the two by where it is (same steps, same speed-to-loudness,
 * same one-per-move rule).
 *
 * The third style, "soft", replaces both with a soft, round app-button tap: a pure sine that pops in with a quick pitch
 * drop (from 2.75× its pitch to it in 4ms), peaks at 0.8ms, falls 11dB by 4ms and fades out over about 100ms. A toggle
 * plays one tap, at 655Hz to ON and 557Hz to OFF; a drag plays a miniature of it at each detent (the same pop, a
 * little faster, fading in 30ms), pitched between the two by where it is, with the same steps, speed-to-loudness and
 * one-per-move rule.
 */

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let noise: AudioBuffer | null = null;
/** How many mounted switches have soundEnabled; the shared context is closed when it drops to 0. */
let users = 0;

/** Clamps a volume to 0…1; anything that is not a finite number means the default. */
export const DEFAULT_SOUND_VOLUME = 0.3;
export const toVolume = (v: number | undefined) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : DEFAULT_SOUND_VOLUME;

function audioContextClass(): (new () => Ctx) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as typeof window & { webkitAudioContext?: new () => Ctx };
  return w.AudioContext ?? w.webkitAudioContext;
}

/** The shared context, created on first use (during the interaction that plays the first sound). */
function context(): Ctx | null {
  if (ctx && ctx.state !== "closed") return ctx;
  const AC = audioContextClass();
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    return null; // no audio available (e.g. too many contexts): stay silent
  }
  noise = null;
  return ctx;
}

function whiteNoise(c: Ctx, seconds: number): AudioBuffer {
  const length = Math.ceil(c.sampleRate * seconds);
  const buffer = c.createBuffer(1, length, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
/** 30ms of white noise, made once per context: the tap's source. */
const noiseBuffer = (c: Ctx) => (noise ??= whiteNoise(c, 0.03));

/**
 * Gets the shared context ready during a press (a pointerdown: a gesture the browser's autoplay rules accept), so a
 * drag's sound, which starts later on a pointermove, can play. Creates it if needed, resumes it if suspended.
 */
export function warmSound() {
  const c = context();
  if (c?.state === "suspended") void c.resume().catch(() => {});
}

/** A switch with soundEnabled mounted / unmounted: keeps the shared context for as long as one is there. */
export function retainSound() {
  users++;
}
export function releaseSound() {
  users = Math.max(0, users - 1);
  if (users === 0 && ctx) {
    const c = ctx;
    ctx = null;
    noise = null;
    void c.close().catch(() => {});
  }
}

/** The two sounds: where the tone glides (Hz), the tap's color, and the tone's softness (low-pass, Hz). */
const VOICES = {
  on: { from: 520, to: 860, tap: 4200, lowpass: 3200 },
  off: { from: 760, to: 440, tap: 3000, lowpass: 2200 },
} as const;
/** The layers' balance in the mix (with the volume at 1, their sum stays under full scale). */
const TAP_LEVEL = 0.35;
const TONE_LEVEL = 0.5;
const OCTAVE_LEVEL = 0.12;

/**
 * Plays the sound of a toggle to `on` (true) or off, in `style`, at `volume` (0…1, already clamped). Silent at 0, and when the
 * browser has no Web Audio.
 */
export function playToggleSound(on: boolean, volume: number, style: SoundStyle = "glass") {
  if (volume <= 0) return;
  const c = context();
  if (!c) return;
  // Autoplay: a context created or suspended outside a gesture starts suspended; this runs in one, so resume it.
  if (c.state === "suspended") void c.resume().catch(() => {});
  if (style === "click") return click(c, clickHz(on ? 1 : 0), volume);
  if (style === "soft") return softTap(c, on ? SOFT_ON_HZ : SOFT_OFF_HZ, volume, SOFT_LEVEL, 0.11, 1);
  const v = on ? VOICES.on : VOICES.off;
  const t = c.currentTime + 0.002;
  const end = t + 0.11;

  const out = c.createGain();
  out.gain.setValueAtTime(volume, t);
  out.connect(c.destination);

  // The tap: a few ms of band-passed noise, fading out fast.
  const tap = c.createBufferSource();
  tap.buffer = noiseBuffer(c);
  const tapFilter = c.createBiquadFilter();
  tapFilter.type = "bandpass";
  tapFilter.frequency.setValueAtTime(v.tap, t);
  tapFilter.Q.setValueAtTime(1.2, t);
  const tapGain = c.createGain();
  tapGain.gain.setValueAtTime(TAP_LEVEL, t);
  tapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
  tap.connect(tapFilter).connect(tapGain).connect(out);

  // The tone: a sine and its octave gliding together (as the thumb slides), softened, with a quick attack (no click)
  // and a short exponential decay.
  const toneFilter = c.createBiquadFilter();
  toneFilter.type = "lowpass";
  toneFilter.frequency.setValueAtTime(v.lowpass, t);
  toneFilter.Q.setValueAtTime(0.5, t);
  const toneGain = c.createGain();
  toneGain.gain.setValueAtTime(0.0001, t);
  toneGain.gain.exponentialRampToValueAtTime(TONE_LEVEL, t + 0.006);
  toneGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  toneFilter.connect(toneGain).connect(out);
  const tone = c.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(v.from, t);
  tone.frequency.exponentialRampToValueAtTime(v.to, t + 0.05);
  tone.connect(toneFilter);
  const octave = c.createOscillator();
  octave.type = "sine";
  octave.frequency.setValueAtTime(v.from * 2, t);
  octave.frequency.exponentialRampToValueAtTime(v.to * 2, t + 0.05);
  const octaveGain = c.createGain();
  octaveGain.gain.setValueAtTime(OCTAVE_LEVEL / TONE_LEVEL, t);
  octave.connect(octaveGain).connect(toneFilter);

  tap.start(t);
  tap.stop(t + 0.03);
  tone.start(t);
  tone.stop(end);
  octave.start(t);
  octave.stop(end);
  // Everything is free once the longest source ends.
  tone.onended = () => {
    for (const node of [tap, tapFilter, tapGain, tone, octave, octaveGain, toneFilter, toneGain, out]) node.disconnect();
  };
}

/** The drag detents: how many even steps along the track. */
const DETENTS = 8;
/** Thumb speed (travels per second) at which a detent is at its loudest; below MIN_DETENT of that, none plays. */
const FULL_SPEED = 4;
const MIN_DETENT = 0.05;
/**
 * A glass tink's partials, as [ratio to its pitch, level, attack (s), decay (s)]: the tone, then a glass's inharmonic
 * ring above it, quieter and dying faster.
 */
const TINK_PARTIALS = [
  [1, 0.2, 0.0015, 0.07],
  [2.76, 0.064, 0.001, 0.03],
  [5.4, 0.02, 0.001, 0.014],
] as const;
/** The touch of the toggle's tap under a tink: its level and decay (s), quieter and shorter than the toggle's. */
const TINK_TAP_LEVEL = 0.048;
const TINK_TAP_DECAY = 0.006;

/**
 * The sounds' character: "glass" (the gliding toggle tone, and glass tinks as drag detents), "click" (short dry
 * clicks), or "soft" (a soft, round tap, and miniature taps as drag detents).
 */
export type SoundStyle = "glass" | "click" | "soft";

/** The soft tap's pitch to ON (matched to a reference app-button tap) and to OFF, a little lower. */
const SOFT_ON_HZ = 655;
const SOFT_OFF_HZ = 557;
/** The soft tap's level in the mix, a toggle's and a drag detent's (a detent is a quieter miniature). */
const SOFT_LEVEL = 0.7;
const SOFT_DETENT_LEVEL = 0.45;
/** The pop: the tap starts at this multiple of its pitch, passes the second at 2.2ms, and reaches its pitch at 4ms. */
const SOFT_POP = [1800 / 655, 830 / 655] as const;
/** A soft detent's pitch at `p` (0 off … 1 on): OFF's tap at the off end up to ON's at the on end. */
const softHz = (p: number) => SOFT_OFF_HZ * Math.pow(SOFT_ON_HZ / SOFT_OFF_HZ, p);

/**
 * Plays one soft tap at `hz`, at `gain`: a sine that pops in (its pitch dropping from 2.75× to `hz`) with a linear
 * attack to `level` at 0.8ms, falls to 27% of it by 4ms and fades out by `end` (s). `pace` < 1 makes the pop faster.
 */
function softTap(c: Ctx, hz: number, gain: number, level: number, end: number, pace: number) {
  const t = c.currentTime + 0.002;
  const out = c.createGain();
  out.gain.setValueAtTime(gain, t);
  out.connect(c.destination);
  const env = c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(level, t + 0.0008 * pace);
  env.gain.exponentialRampToValueAtTime(level * 0.27, t + 0.004 * pace);
  env.gain.exponentialRampToValueAtTime(0.0001, t + end);
  env.connect(out);
  const tone = c.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(hz * SOFT_POP[0], t);
  tone.frequency.exponentialRampToValueAtTime(hz * SOFT_POP[1], t + 0.0022 * pace);
  tone.frequency.exponentialRampToValueAtTime(hz, t + 0.004 * pace);
  tone.connect(env);
  tone.start(t);
  tone.stop(t + end + 0.01);
  tone.onended = () => [tone, env, out].forEach((n) => n.disconnect());
}

/** A click detent's level (the burst is short, so it can peak higher than a tink and still sound as loud). */
const CLICK_LEVEL = 0.5;
/** A click's pitch at `p` (0 off … 1 on): around 1.8kHz, 1.6kHz at the off end and 2kHz at the on end. */
const clickHz = (p: number) => 1600 * Math.pow(2000 / 1600, p);

/** Plays one click detent: a few cycles of a sine at `hz`, swelling for 1.2ms and gone about 3ms later, at `gain`. */
function click(c: Ctx, hz: number, gain: number) {
  const t = c.currentTime + 0.002;
  const out = c.createGain();
  out.gain.setValueAtTime(gain, t);
  out.connect(c.destination);
  const env = c.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(CLICK_LEVEL, t + 0.0012);
  env.gain.exponentialRampToValueAtTime(0.0001, t + 0.0055);
  env.connect(out);
  const tone = c.createOscillator();
  tone.type = "sine";
  tone.frequency.setValueAtTime(hz, t);
  tone.connect(env);
  tone.start(t);
  tone.stop(t + 0.007);
  tone.onended = () => [tone, env, out].forEach((n) => n.disconnect());
}

/** A drag's sound: follows the thumb along its detents. */
export type DragVoice = {
  /** The thumb is at `progress` (0 off … 1 on), moving at `speed` travels per second; `volume` 0…1. */
  update(progress: number, speed: number, volume: number): void;
  /** The drag ended (release, cancel, unmount): no more detents. A sound already playing finishes by itself. */
  stop(): void;
};

/** A tink's pitch at `p` (0 off … 1 on): the toggle tones' range an octave up, 880Hz at the off end up to 1720Hz. */
const tinkHz = (p: number) => 880 * Math.pow(860 / 440, p);
/** The toggle's tap color at `p`: OFF's at the off end up to ON's at the on end. */
const tapColor = (p: number) => VOICES.off.tap * Math.pow(VOICES.on.tap / VOICES.off.tap, p);

/** Plays one glass tink, the glass detent at place `p`, at `gain` (volume × speed). */
function tink(c: Ctx, p: number, gain: number) {
  const t = c.currentTime + 0.002;
  const out = c.createGain();
  out.gain.setValueAtTime(gain, t);
  out.connect(c.destination);
  const nodes: AudioNode[] = [out];
  const hz = tinkHz(p);
  const partials = TINK_PARTIALS.map(([ratio, level, attack, decay]) => {
    const osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(hz * ratio, t);
    const env = c.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(level, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    osc.connect(env).connect(out);
    osc.start(t);
    osc.stop(t + decay + 0.01);
    nodes.push(osc, env);
    return osc;
  });
  const tap = c.createBufferSource();
  tap.buffer = noiseBuffer(c);
  const tapFilter = c.createBiquadFilter();
  tapFilter.type = "bandpass";
  tapFilter.frequency.setValueAtTime(tapColor(p), t);
  tapFilter.Q.setValueAtTime(1.2, t);
  const tapGain = c.createGain();
  tapGain.gain.setValueAtTime(TINK_TAP_LEVEL, t);
  tapGain.gain.exponentialRampToValueAtTime(0.0001, t + TINK_TAP_DECAY);
  tap.connect(tapFilter).connect(tapGain).connect(out);
  tap.start(t);
  tap.stop(t + 0.03);
  nodes.push(tap, tapFilter, tapGain);
  // The tone rings longest: everything is free once it ends.
  partials[0].onended = () => nodes.forEach((n) => n.disconnect());
}

/**
 * Starts the drag sound (in `style`) for a thumb at `progress` (silent until it crosses a detent). Null when there is nothing to
 * play (volume 0, or no Web Audio).
 */
export function startDragSound(
  progress: number,
  volume: number,
  style: SoundStyle = "glass",
): DragVoice | null {
  if (volume <= 0) return null;
  const c = context();
  if (!c) return null;
  if (c.state === "suspended") void c.resume().catch(() => {});
  let step = Math.round(progress * DETENTS);
  let stopped = false;
  return {
    update(p, speed, vol) {
      if (stopped) return;
      const next = Math.round(Math.min(1, Math.max(0, p)) * DETENTS);
      if (next === step) return;
      step = next; // one detent per move, however many steps it crossed
      const level = Math.pow(Math.min(1, Math.max(0, speed) / FULL_SPEED), 0.6);
      const gain = Math.max(0, Math.min(1, vol)) * level;
      if (level < MIN_DETENT || gain <= 0) return;
      if (style === "click") click(c, clickHz(step / DETENTS), gain);
      else if (style === "soft") softTap(c, softHz(step / DETENTS), gain, SOFT_DETENT_LEVEL, 0.03, 0.7);
      else tink(c, step / DETENTS, gain);
    },
    stop() {
      stopped = true;
    },
  };
}
