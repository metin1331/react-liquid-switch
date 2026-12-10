// @vitest-environment jsdom
/** The Switch keeps its accessible behavior (a native button role="switch", see switch-root.tsx) and its whole API in both variants, liquid (the default) and classic. */
import { cleanup, createEvent, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as React from "react";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Switch, type SwitchVariant } from "./switch";

afterEach(cleanup);

const VARIANTS = ["liquid", "classic"] as const satisfies readonly SwitchVariant[];

describe("Switch variants", () => {
  it("is the liquid variant by default: glass lens and goo filter", () => {
    render(<Switch aria-label="default" />);
    const sw = screen.getByRole("switch", { name: "default" });
    expect(sw.getAttribute("data-variant")).toBe("liquid");
    const filters = sw.querySelectorAll("filter");
    expect(filters).toHaveLength(1);
    expect(sw.style.getPropertyValue("--liquid-goo")).toBe(`url(#${filters[0].id})`);
    expect(sw.querySelector(".mm-liquid-lens")).not.toBeNull();
    expect(sw.querySelector(".mm-switch-knob")).toBeNull();
  });

  it("variant='classic' draws a plain thumb: no lens, glass or filter", () => {
    render(<Switch variant="classic" aria-label="classic" />);
    const sw = screen.getByRole("switch", { name: "classic" });
    expect(sw.getAttribute("data-variant")).toBe("classic");
    expect(sw.querySelector("filter")).toBeNull();
    expect(sw.style.getPropertyValue("--liquid-goo")).toBe("");
    expect(sw.querySelector(".mm-liquid-lens, .mm-liquid-glass, .mm-liquid-goo")).toBeNull();
    expect(sw.querySelector(".mm-liquid-thumb > .mm-switch-knob")).not.toBeNull();
    expect(sw.querySelector(".mm-liquid-track")).not.toBeNull();
  });

  it("the deprecated isLiquid still picks the variant, and variant wins over it", () => {
    render(
      <>
        <Switch isLiquid aria-label="a" />
        <Switch isLiquid={false} aria-label="b" />
        <Switch isLiquid={false} variant="liquid" aria-label="c" />
        <Switch variant="liquid" aria-label="d" />
      </>,
    );
    const v = (name: string) => screen.getByRole("switch", { name }).getAttribute("data-variant");
    expect([v("a"), v("b"), v("c"), v("d")]).toEqual(["liquid", "classic", "liquid", "liquid"]);
  });

  it("the same props give both variants the same sizes, margins, colors and interaction settings", () => {
    const props = {
      width: 64,
      height: "2rem",
      thumbWidth: 36,
      thumbHeight: 24,
      thumbOffset: 1,
      thumbMarginTop: 3,
      thumbMarginRight: 2.5,
      thumbMarginBottom: 2,
      thumbMarginLeft: 4,
      thumbTravel: 20,
      trackRadius: 10,
      thumbRadius: 6,
      stroke: 2,
      strokeColor: "#d1d5db",
      activeStrokeColor: "#b83f95",
      activeTrackFill: "linear-gradient(135deg, #f387a1, #d458b6)",
      inactiveTrackFill: "var(--color-line-2)",
      thumbFill: "linear-gradient(#fff, #eee)",
      liquidAccent: "#16a34a",
      interactionMode: "smooth",
      liquidActivationDuration: 150,
      smoothSpeed: 1.25,
      liquidSpeed: 0.8,
      thumbBoxShadow: "0 0 12px 2px rgba(212, 88, 182, 0.35)",
      trackBoxShadow: "0 0 24px 4px rgba(212, 88, 182, 0.35)",
      releaseLiquidThumb: "smooth",
      liquidThumbExit: "travel",
      liquidThumbEnter: "travel",
      thumbHoverColor: "oklch(98.5% 0.002 247.839)",
      thumbHoverDuration: 0.5,
    } as const;
    render(
      <>
        <Switch variant="liquid" aria-label="l" {...props} />
        <Switch variant="classic" aria-label="c" {...props} />
      </>,
    );
    const l = screen.getByRole("switch", { name: "l" });
    const c = screen.getByRole("switch", { name: "c" });
    const vars = (el: HTMLElement) =>
      Object.fromEntries([...el.style].filter((n) => n !== "--liquid-goo").map((n) => [n, el.style.getPropertyValue(n)]));
    expect(vars(c)).toEqual(vars(l));
    expect(Object.keys(vars(c)).length).toBeGreaterThan(15);
    expect(c.getAttribute("data-liquid-interaction")).toBe("smooth");
    expect(c.getAttribute("data-liquid-interaction")).toBe(l.getAttribute("data-liquid-interaction"));
    for (const attr of ["data-liquid-release-liquid-thumb", "data-liquid-thumb-exit", "data-liquid-thumb-enter"])
      expect(c.getAttribute(attr)).toBe(l.getAttribute(attr));
    expect(c.getAttribute("data-liquid-thumb-exit")).toBe("travel");
  });
});

describe.each(VARIANTS)("Switch (variant=%s)", (variant) => {
  it("toggles by click and keyboard and keeps its className", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch variant={variant} interactionMode="liquid" aria-label="t" className="extra" onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "t" });

    expect(sw.className).toContain("mm-liquid-switch");
    expect(sw.className).toContain("extra");
    expect(sw.getAttribute("aria-checked")).toBe("false");

    await user.click(sw);
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(sw.hasAttribute("data-liquid-active")).toBe(true);

    await user.keyboard(" ");
    expect(onCheckedChange).toHaveBeenLastCalledWith(false);
    expect(sw.getAttribute("data-state")).toBe("unchecked");
  });

    it("defaults to interactionMode='instant': clicks and keys toggle with no liquid morph and no motion", async () => {
      const user = userEvent.setup();
      const onCheckedChange = vi.fn();
      render(<Switch variant={variant} aria-label="instant" onCheckedChange={onCheckedChange} />);
      const sw = screen.getByRole("switch", { name: "instant" });
      expect(sw.getAttribute("data-liquid-interaction")).toBe("instant");
      expect(sw.getAttribute("data-liquid-motion")).toBe("instant");

      await user.click(sw);
      expect(onCheckedChange).toHaveBeenLastCalledWith(true);
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      expect(sw.getAttribute("data-liquid-motion")).toBe("instant");

      await user.keyboard(" ");
      expect(sw.getAttribute("data-state")).toBe("unchecked");
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      expect(sw.getAttribute("data-liquid-motion")).toBe("instant");
    });

    it("interactionMode='smooth' clicks with a plain smooth slide: no liquid morph, stretch or settle", async () => {
      const user = userEvent.setup();
      render(<Switch variant={variant} interactionMode="smooth" aria-label="smooth" />);
      const sw = screen.getByRole("switch", { name: "smooth" });
      await user.click(sw);
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      expect(sw.getAttribute("data-liquid-motion")).toBe("smooth");
      expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("");

      // An unhurried click (held 120ms) is still a click, not a hold.
      await user.pointer({ keys: "[MouseLeft>]", target: sw });
      await new Promise((r) => setTimeout(r, 120));
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      await user.pointer({ keys: "[/MouseLeft]", target: sw });
      expect(sw.getAttribute("data-state")).toBe("unchecked");
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      expect(sw.getAttribute("data-liquid-motion")).toBe("smooth");
      expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("");
    });

    it("interactionMode='liquid' morphs on press and after a click, then settles back", async () => {
      const user = userEvent.setup();
      render(<Switch variant={variant} interactionMode="liquid" aria-label="morph" />);
      const sw = screen.getByRole("switch", { name: "morph" });

      await user.pointer({ keys: "[MouseLeft>]", target: sw });
      expect(sw.hasAttribute("data-liquid-active")).toBe(true); // liquid from the first touch
      await user.pointer({ keys: "[/MouseLeft]", target: sw });
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(sw.hasAttribute("data-liquid-active")).toBe(true); // the post-toggle bubble
      expect(sw.getAttribute("data-liquid-motion")).toBe("liquid");
      await waitFor(() => expect(sw.hasAttribute("data-liquid-active")).toBe(false));
    });

    it.each(["instant", "smooth"] as const)("interactionMode='%s' turns liquid when pressed and held, and settles as liquid", async (mode) => {
      const user = userEvent.setup();
      render(<Switch variant={variant} interactionMode={mode} aria-label="hold" />);
      const sw = screen.getByRole("switch", { name: "hold" });

      await user.pointer({ keys: "[MouseLeft>]", target: sw });
      expect(sw.hasAttribute("data-liquid-active")).toBe(false); // could still be a click
      await waitFor(() => expect(sw.hasAttribute("data-liquid-active")).toBe(true)); // held: liquid
      expect(sw.getAttribute("data-liquid-motion")).toBe("liquid");

      await user.pointer({ keys: "[/MouseLeft]", target: sw });
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(sw.getAttribute("data-liquid-motion")).toBe("liquid"); // settling as liquid
      await waitFor(() => expect(sw.getAttribute("data-liquid-motion")).toBe(mode));
      expect(sw.hasAttribute("data-liquid-active")).toBe(false);
    });

    it("liquidActivationDuration sets the morph speed (ms) and is left to the stylesheet's default otherwise", () => {
      render(
        <>
          <Switch variant={variant} aria-label="fast" liquidActivationDuration={120} />
          <Switch variant={variant} aria-label="neg" liquidActivationDuration={-5} />
          <Switch variant={variant} aria-label="default" />
        </>,
      );
      const style = (name: string) => screen.getByRole("switch", { name }).style;
      expect(style("fast").getPropertyValue("--liquid-activation-dur")).toBe("120ms");
      expect(style("neg").getPropertyValue("--liquid-activation-dur")).toBe("0ms");
      expect(style("default").getPropertyValue("--liquid-activation-dur")).toBe("");
    });

    it("thumbBoxShadow and trackBoxShadow set their CSS variables as given, independently, and nothing when left out", () => {
      const thumb = "0 0 12px 2px rgba(212, 88, 182, 0.35)";
      const track = "0 0 24px 4px rgba(212, 88, 182, 0.35), inset 0 1px 2px rgb(0 0 0 / 0.2)";
      render(
        <>
          <Switch variant={variant} aria-label="both" thumbBoxShadow={thumb} trackBoxShadow={track} />
          <Switch variant={variant} aria-label="thumb" thumbBoxShadow={thumb} />
          <Switch variant={variant} aria-label="track" trackBoxShadow={track} />
          <Switch variant={variant} aria-label="undefined" thumbBoxShadow={undefined} trackBoxShadow={undefined} />
          <Switch variant={variant} aria-label="none" />
        </>,
      );
      const shadows = (name: string) => {
        const style = screen.getByRole("switch", { name }).style;
        return [style.getPropertyValue("--switch-thumb-box-shadow"), style.getPropertyValue("--switch-track-box-shadow")];
      };
      expect(shadows("both")).toEqual([thumb, track]);
      expect(shadows("thumb")).toEqual([thumb, ""]);
      expect(shadows("track")).toEqual(["", track]);
      expect(shadows("undefined")).toEqual(["", ""]);
      expect(shadows("none")).toEqual(["", ""]);
    });

    it.each([
      ["named", "white"],
      ["hex", "#f387a1"],
      ["rgb", "rgb(243, 135, 161)"],
      ["rgba", "rgba(243, 135, 161, 0.5)"],
      ["hsl", "hsl(345 82% 74%)"],
      ["oklch", "oklch(98.5% 0.002 247.839)"],
    ])("thumbHoverColor (%s) sets --switch-thumb-hover-color as given", (_kind, color) => {
      render(<Switch variant={variant} aria-label="h" thumbHoverColor={color} />);
      expect(screen.getByRole("switch", { name: "h" }).style.getPropertyValue("--switch-thumb-hover-color")).toBe(color);
    });

    it("thumbHoverDuration is in seconds; without it (or with a non-number) the stylesheet's default applies", () => {
      render(
        <>
          <Switch variant={variant} aria-label="half" thumbHoverColor="red" thumbHoverDuration={0.5} />
          <Switch variant={variant} aria-label="zero" thumbHoverColor="red" thumbHoverDuration={0} />
          <Switch variant={variant} aria-label="neg" thumbHoverColor="red" thumbHoverDuration={-1} />
          <Switch variant={variant} aria-label="nan" thumbHoverColor="red" thumbHoverDuration={Number.NaN} />
          <Switch variant={variant} aria-label="default" thumbHoverColor="red" />
          <Switch variant={variant} aria-label="none" />
        </>,
      );
      const vars = (name: string) => {
        const style = screen.getByRole("switch", { name }).style;
        return [style.getPropertyValue("--switch-thumb-hover-color"), style.getPropertyValue("--switch-thumb-hover-duration")];
      };
      expect(vars("half")).toEqual(["red", "0.5s"]);
      expect(vars("zero")).toEqual(["red", "0s"]);
      expect(vars("neg")).toEqual(["red", "0s"]);
      expect(vars("nan")).toEqual(["red", ""]);
      expect(vars("default")).toEqual(["red", ""]);
      expect(vars("none")).toEqual(["", ""]); // no hover color: nothing set, the thumb is unchanged on hover
    });

    it("hovering, pressing, dragging and leaving leave the hover props alone and change nothing else", async () => {
      const user = userEvent.setup();
      const props = { thumbHoverColor: "oklch(98.5% 0.002 247.839)", thumbHoverDuration: 0.5 };
      render(
        <>
          <Switch variant={variant} interactionMode="liquid" aria-label="with" {...props} />
          <Switch variant={variant} interactionMode="liquid" aria-label="without" />
        </>,
      );
      const withHover = screen.getByRole("switch", { name: "with" });
      const without = screen.getByRole("switch", { name: "without" });
      const attrs = (el: HTMLElement) =>
        Object.fromEntries([...el.attributes].filter((a) => a.name.startsWith("data-")).map((a) => [a.name, a.value]));
      const after: Record<string, string>[] = [];
      for (const sw of [withHover, without]) {
        await user.hover(sw);
        await user.click(sw); // a liquid click, under the pointer
        after.push(attrs(sw)); // read at once: the click's bubble is timed
        await user.unhover(sw);
      }
      expect(after[0]).toEqual(after[1]); // same state, motion and liquid look, hover color or not
      expect(withHover.style.getPropertyValue("--switch-thumb-hover-color")).toBe(props.thumbHoverColor);
      expect(withHover.style.getPropertyValue("--switch-thumb-hover-duration")).toBe("0.5s");
    });

    it("draws each shadow on a layer of its own: the track's over the track, the thumb's on the thumb", async () => {
      const user = userEvent.setup();
      render(<Switch variant={variant} interactionMode="liquid" aria-label="s" trackBoxShadow="0 0 4px red" />);
      const sw = screen.getByRole("switch", { name: "s" });
      // The track's: a sibling right after the track, before the thumb (over the track's fills, under the thumb).
      const trackShadow = sw.querySelector(".mm-liquid-track-shadow");
      expect(trackShadow?.previousElementSibling?.classList.contains("mm-liquid-track")).toBe(true);
      expect(trackShadow?.nextElementSibling?.classList.contains("mm-liquid-thumb")).toBe(true);
      await user.click(sw); // pressed (the liquid lens) as well as at rest
      // The thumb's: the lens's top layer (liquid) or the knob itself (classic).
      if (variant === "liquid") expect(sw.querySelector(".mm-liquid-lens > .mm-liquid-thumb-shadow:last-child")).not.toBeNull();
      else expect(sw.querySelector(".mm-liquid-thumb > .mm-switch-knob")).not.toBeNull();
    });

    it("smoothSpeed and liquidSpeed set the motions' speed factors, clamped to 0.5…2, and are left to the stylesheet's default otherwise", () => {
      render(
        <>
          <Switch variant={variant} aria-label="set" smoothSpeed={1.5} liquidSpeed={0.75} />
          <Switch variant={variant} aria-label="high" smoothSpeed={10} liquidSpeed={4} />
          <Switch variant={variant} aria-label="low" smoothSpeed={0.1} liquidSpeed={-1} />
          <Switch variant={variant} aria-label="nan" smoothSpeed={NaN} liquidSpeed={Infinity} />
          <Switch variant={variant} aria-label="default" />
        </>,
      );
      const speeds = (name: string) => {
        const style = screen.getByRole("switch", { name }).style;
        return [style.getPropertyValue("--liquid-smooth-speed"), style.getPropertyValue("--liquid-speed")];
      };
      expect(speeds("set")).toEqual(["1.5", "0.75"]);
      expect(speeds("high")).toEqual(["2", "2"]);
      expect(speeds("low")).toEqual(["0.5", "0.5"]);
      expect(speeds("nan")).toEqual(["", ""]);
      expect(speeds("default")).toEqual(["", ""]);
    });

    it("without smoothSpeed and liquidSpeed both motions run at 1.5: the stylesheet's fallback, and the liquid click's timers", async () => {
      const css = readFileSync(join(__dirname, "styles.css"), "utf8");
      // every duration divides by its speed variable, falling back to 1.5
      expect(css.match(/var\(--liquid-speed, 1\.5\)/g)!.length).toBe(5);
      expect(css.match(/var\(--liquid-smooth-speed, 1\.5\)/g)!.length).toBe(1);
      expect(css).not.toMatch(/var\(--liquid-(smooth-)?speed, (?!1\.5\))/);
      render(
        <>
          <Switch variant={variant} interactionMode="liquid" aria-label="default" />
          <Switch variant={variant} interactionMode="liquid" liquidSpeed={1.5} aria-label="explicit" />
          <Switch variant={variant} interactionMode="liquid" liquidSpeed={Number.NaN} aria-label="nan" />
          <Switch variant={variant} interactionMode="liquid" liquidSpeed={1} aria-label="one" />
        </>,
      );
      const names = ["default", "explicit", "nan", "one"];
      const sws = names.map((name) => screen.getByRole("switch", { name }));
      sws.forEach((sw) => fireEvent.click(sw));
      // 420ms ÷ 1.5 = 280ms: over by 330ms for the defaults (NaN means the default), still on at speed 1 (420ms)
      await new Promise((r) => setTimeout(r, 340));
      expect(sws.map((sw) => sw.hasAttribute("data-liquid-active"))).toEqual([false, false, false, true]);
    });

    it("liquidSpeed scales how long a liquid click stays liquid, like its CSS durations", async () => {
      render(
        <>
          <Switch variant={variant} interactionMode="liquid" aria-label="fast" liquidSpeed={2} />
          <Switch variant={variant} interactionMode="liquid" aria-label="slow" liquidSpeed={0.5} />
        </>,
      );
      const fast = screen.getByRole("switch", { name: "fast" });
      const slow = screen.getByRole("switch", { name: "slow" });
      fireEvent.click(fast);
      fireEvent.click(slow);
      expect(fast.hasAttribute("data-liquid-active")).toBe(true);
      expect(slow.hasAttribute("data-liquid-active")).toBe(true);
      // The bubble ("travel", the default) lasts 420ms at speed 1: 210ms at 2, 840ms at 0.5.
      await new Promise((r) => setTimeout(r, 450));
      expect(fast.hasAttribute("data-liquid-active")).toBe(false);
      expect(slow.hasAttribute("data-liquid-active")).toBe(true);
      await waitFor(() => expect(slow.hasAttribute("data-liquid-active")).toBe(false), { timeout: 1500 });
    });

    describe("interaction lifecycle (repeated interactions)", () => {
      const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
      /** jsdom has no layout: give the switch a width so a drag has a travel (54px, the thumb sized 0). */
      const sized = (sw: HTMLElement) => {
        Object.defineProperty(sw, "clientWidth", { configurable: true, value: 54 });
        return sw;
      };
      const down = (sw: HTMLElement, x = 0) => fireEvent.pointerDown(sw, { pointerId: 1, button: 0, clientX: x });
      const move = (sw: HTMLElement, x: number) => fireEvent.pointerMove(sw, { pointerId: 1, clientX: x });
      /** A release on the switch, followed (as in a browser) by its click. */
      const up = (sw: HTMLElement, x = 0) => {
        fireEvent.pointerUp(sw, { pointerId: 1, button: 0, clientX: x });
        fireEvent.click(sw);
      };
      const liquidLook = (sw: HTMLElement) =>
        sw.hasAttribute("data-liquid-active") || sw.hasAttribute("data-liquid-holding") || sw.style.getPropertyValue("--liquid-stretch") !== "";

      const color = (sw: HTMLElement) => sw.style.getPropertyValue("--liquid-color");
      /** A wider switch (travel 200px in jsdom), so a few % of travel is a real drag (past the 8px drag start). */
      const wide = (sw: HTMLElement) => {
        Object.defineProperty(sw, "clientWidth", { configurable: true, value: 200 });
        return sw;
      };
      /** A drag from `from` through `path`, released at the last point (a release on the switch, then its click). */
      const dragTo = (sw: HTMLElement, from: number, ...path: number[]) => {
        down(sw, from);
        for (const x of path) move(sw, x);
        up(sw, path[path.length - 1]);
      };

      describe("a drag released without a click (touch: iOS Safari, Chrome on Android)", () => {
        it("still toggles: the switch dispatches the click itself", async () => {
          const onChange = vi.fn();
          render(<Switch aria-label="s" onCheckedChange={onChange} />);
          const sw = sized(screen.getByRole("switch"));
          down(sw, 0);
          move(sw, 30);
          move(sw, 60);
          fireEvent.pointerUp(sw, { pointerId: 1, button: 0, clientX: 60 }); // no click follows
          await wait(10);
          expect(onChange).toHaveBeenCalledTimes(1);
          expect(sw.getAttribute("data-state")).toBe("checked");
        });

        it("toggles once when the browser's click does come (mouse)", async () => {
          const onChange = vi.fn();
          render(<Switch aria-label="s" onCheckedChange={onChange} />);
          const sw = sized(screen.getByRole("switch"));
          down(sw, 0);
          move(sw, 30);
          move(sw, 60);
          up(sw, 60); // pointerup, then its click
          await wait(10);
          expect(onChange).toHaveBeenCalledTimes(1);
          expect(sw.getAttribute("data-state")).toBe("checked");
        });

        it("a drag back to its start does not toggle", async () => {
          const onChange = vi.fn();
          render(<Switch aria-label="s" onCheckedChange={onChange} />);
          const sw = sized(screen.getByRole("switch"));
          down(sw, 0);
          move(sw, 30);
          move(sw, 0);
          fireEvent.pointerUp(sw, { pointerId: 1, button: 0, clientX: 0 });
          await wait(10);
          expect(onChange).not.toHaveBeenCalled();
          expect(sw.getAttribute("data-state")).toBe("unchecked");
        });
      });

      describe("dragThreshold (default 30% of the travel): how far a drag must go to toggle", () => {
        it.each([
          // [scenario, starts checked, path in % of travel from the left end, ends checked]
          ["1. OFF, dragged 15% right: back to OFF", false, [15], false],
          ["2. OFF, dragged 29% right: back to OFF", false, [29], false],
          ["3. OFF, dragged past 30% right: ON", false, [31], true],
          ["3b. OFF, dragged exactly 30% right: ON (at the threshold counts)", false, [30], true],
          ["4. ON, dragged less than 30% left: back to ON", true, [85], true],
          ["4b. ON, dragged 29% left: back to ON", true, [71], true],
          ["5. ON, dragged past 30% left: OFF", true, [69], false],
          ["out and back: OFF, dragged to 60% then back to 15%: OFF", false, [60, 15], false],
          ["out and back: ON, dragged to 10% then back to 85%: ON", true, [10, 85], true],
        ] as const)("%s", (_, checked, path, endsChecked) => {
          const onCheckedChange = vi.fn();
          render(<Switch variant={variant} defaultChecked={checked} onCheckedChange={onCheckedChange} aria-label="t" />);
          const sw = wide(screen.getByRole("switch", { name: "t" }));
          expect(sw.getAttribute("data-liquid-drag-threshold")).toBe("30");
          const at = (pct: number) => pct * 2; // % of the 200px travel → px
          dragTo(sw, at(checked ? 100 : 0), ...path.map(at));
          expect(sw.getAttribute("data-state")).toBe(endsChecked ? "checked" : "unchecked");
          expect(onCheckedChange).toHaveBeenCalledTimes(endsChecked === checked ? 0 : 1);
          expect(sw.style.getPropertyValue("--liquid-p")).toBe(""); // the thumb rests on the state's end
        });

        it("the threshold is a share of the thumb's travel, not of the track's width", () => {
          // travel 54px (as measured in jsdom): 30% is 16.2px
          render(<Switch variant={variant} aria-label="t" />);
          const sw = sized(screen.getByRole("switch", { name: "t" }));
          dragTo(sw, 0, 40, 16); // 29.6% of the travel
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          dragTo(sw, 0, 40, 17); // 31.5%
          expect(sw.getAttribute("data-state")).toBe("checked");
        });

        it.each([
          [20, 38, false],
          [20, 42, true],
          [50, 98, false],
          [50, 100, true],
          [50, 102, true],
        ] as const)("dragThreshold=%i: OFF dragged to %i px of 200 → ON %s", (t, x, endsChecked) => {
          render(<Switch variant={variant} dragThreshold={t} aria-label="t" />);
          const sw = wide(screen.getByRole("switch", { name: "t" }));
          dragTo(sw, 0, x);
          expect(sw.getAttribute("data-state")).toBe(endsChecked ? "checked" : "unchecked");
        });

        it("6. dragThreshold=50 is the nearest end, in both directions (on iff the thumb is at or past halfway)", () => {
          render(<Switch variant={variant} dragThreshold={50} aria-label="t" />);
          const sw = sized(screen.getByRole("switch", { name: "t" }));
          for (const [from, x, state] of [
            [0, 20, "unchecked"],
            [0, 27, "checked"], // exactly halfway: on, as before
            [54, 34, "checked"],
            [54, 27, "checked"], // halfway from on: stays on, as before
            [54, 26, "unchecked"],
            [0, 40, "checked"],
          ] as const) {
            dragTo(sw, from, x);
            expect(sw.getAttribute("data-state")).toBe(state);
          }
        });

        it("out-of-range values are clamped to 1…100%", () => {
          render(
            <>
              <Switch dragThreshold={0} aria-label="zero" />
              <Switch dragThreshold={250} aria-label="big" />
              <Switch dragThreshold={Number.NaN} aria-label="nan" />
            </>,
          );
          const attr = (name: string) => screen.getByRole("switch", { name }).getAttribute("data-liquid-drag-threshold");
          expect([attr("zero"), attr("big"), attr("nan")]).toEqual(["1", "100", "30"]);
          // at 100%, only the far end toggles
          const big = wide(screen.getByRole("switch", { name: "big" }));
          dragTo(big, 0, 190);
          expect(big.getAttribute("data-state")).toBe("unchecked");
          dragTo(big, 0, 220);
          expect(big.getAttribute("data-state")).toBe("checked");
        });

        it("a click is still a click: movement under the 8px drag start toggles, whatever the threshold", () => {
          render(<Switch variant={variant} dragThreshold={50} aria-label="t" />);
          const sw = wide(screen.getByRole("switch", { name: "t" }));
          dragTo(sw, 10, 14);
          expect(sw.getAttribute("data-state")).toBe("checked");
        });
      });

      describe("colorTransitionMode='edge' (the default): the color changes when the thumb reaches an end, while dragging", () => {
        it("7. the color fades in the moment the thumb reaches the end, before any release, and stays when it leaves", () => {
          render(<Switch variant={variant} aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          expect(sw.getAttribute("data-liquid-color-transition")).toBe("edge");
          down(sw, 0);
          for (const x of [10, 27, 50, 53]) {
            move(sw, x); // between the ends (past the threshold too): the color holds
            expect(color(sw)).toBe("0");
          }
          move(sw, 54); // reached the right end: the on color (the stylesheet fades it with the smooth timing)
          expect(color(sw)).toBe("1");
          expect(sw.hasAttribute("data-liquid-dragging")).toBe(true); // still dragging
          for (const x of [53, 40, 27, 5, 1]) {
            move(sw, x); // leaving the end, through the middle, almost to the other end: locked to the right end's color
            expect(color(sw)).toBe("1");
          }
          move(sw, 80); // past the end (clamped to it)
          expect(color(sw)).toBe("1");
          up(sw, 80);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.getAttribute("data-liquid-color-release")).toBe("fade"); // the fade carries on, not restarted
          expect(color(sw)).toBe("");
        });

        it.each([
          // [example, starts checked, path, colors seen after each move]
          ["RIGHT → LEFT → RIGHT: each end's color only when it is reached", true, [30, 0, 10, 27, 50, 53, 54], ["1", "0", "0", "0", "0", "0", "1"]],
          ["LEFT → RIGHT → LEFT: each end's color only when it is reached", false, [30, 54, 44, 27, 4, 1, 0], ["0", "1", "1", "1", "1", "1", "0"]],
          ["back and forth between the ends", false, [54, 27, 0, 27, 54, 27], ["1", "1", "0", "0", "1", "1"]],
        ] as const)("locked to the last end reached: %s", (_, checked, path, colors) => {
          render(<Switch variant={variant} defaultChecked={checked} aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          down(sw, checked ? 54 : 0);
          path.forEach((x, i) => {
            move(sw, x);
            expect([x, color(sw)]).toEqual([x, colors[i]]);
          });
          up(sw, path[path.length - 1]);
        });

        it.each([
          // released short of the threshold after reaching the far end: the state stays, the color goes back at once
          ["back near the start", [54, 2], "unchecked", "instant"],
          // released mid-track after reaching the far end, past the threshold: the locked color is the state's
          ["mid-track, past the threshold", [54, 27], "checked", "fade"],
        ] as const)("release after reaching an end, %s", (_, path, state, colorRelease) => {
          render(<Switch variant={variant} aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          dragTo(sw, 0, ...path);
          expect(sw.getAttribute("data-state")).toBe(state);
          expect(sw.getAttribute("data-liquid-color-release")).toBe(colorRelease);
        });

        it("7b. from ON: the left end takes the off color while dragging", () => {
          render(<Switch variant={variant} defaultChecked aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          down(sw, 54);
          move(sw, 30);
          expect(color(sw)).toBe("1");
          move(sw, 0);
          expect(color(sw)).toBe("0");
          up(sw, 0);
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(sw.getAttribute("data-liquid-color-release")).toBe("fade");
        });

        it.each([
          ["toggled", 40, "checked"],
          ["not toggled", 4, "unchecked"],
        ] as const)("8. released before reaching an end (%s): no edge fade, the color goes to the state's at once", (_, x, state) => {
          render(<Switch variant={variant} aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          down(sw, 0);
          move(sw, 30);
          move(sw, x);
          expect(color(sw)).toBe("0");
          up(sw, x);
          expect(sw.getAttribute("data-state")).toBe(state);
          expect(sw.getAttribute("data-liquid-color-release")).toBe("instant");
        });

        it("the edge color follows the thumb's position, not the threshold: dragThreshold=100 still colors at the end", () => {
          render(<Switch variant={variant} dragThreshold={100} aria-label="edge" />);
          const sw = sized(screen.getByRole("switch", { name: "edge" }));
          down(sw, 0);
          move(sw, 50);
          expect(color(sw)).toBe("0");
          move(sw, 54);
          expect(color(sw)).toBe("1");
          up(sw, 54);
        });

        it("clicks are not releases: no release attributes, the interaction mode's own transition", async () => {
          const user = userEvent.setup();
          render(<Switch variant={variant} interactionMode="smooth" aria-label="c" />);
          const sw = screen.getByRole("switch", { name: "c" });
          await user.click(sw);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.hasAttribute("data-liquid-color-release")).toBe(false);
          expect(sw.hasAttribute("data-liquid-release")).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe("smooth");
        });
      });

      describe("colorTransitionMode='drag': the color follows the thumb", () => {
        it("follows it all the way", () => {
          render(<Switch variant={variant} colorTransitionMode="drag" aria-label="drag" />);
          const sw = sized(screen.getByRole("switch", { name: "drag" }));
          expect(sw.getAttribute("data-liquid-color-transition")).toBe("drag");
          down(sw, 0);
          for (const [x, p] of [[13.5, "0.25"], [27, "0.5"], [40.5, "0.75"], [54, "1"], [27, "0.5"]] as const) {
            move(sw, x);
            expect(sw.style.getPropertyValue("--liquid-on")).toBe(p);
            expect(color(sw)).toBe(p);
          }
          up(sw, 27);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(color(sw)).toBe("");
          expect(sw.hasAttribute("data-liquid-color-release")).toBe(false); // a toggle: the release's own color
        });

        it("9. even a 1% movement changes the color", () => {
          render(<Switch variant={variant} colorTransitionMode="drag" aria-label="drag" />);
          const sw = wide(screen.getByRole("switch", { name: "drag" }));
          down(sw, 0);
          move(sw, 20); // 10%
          move(sw, 2); // 1%
          expect(color(sw)).toBe("0.01");
          expect(sw.style.getPropertyValue("--liquid-p")).toBe("0.01");
          up(sw, 2);
        });

        it.each(["instant", "smooth"] as const)("10. released below the threshold (%s release): the thumb returns and the color is back at once", (anim) => {
          render(<Switch variant={variant} colorTransitionMode="drag" releaseLiquidThumb={anim} aria-label="drag" />);
          const sw = wide(screen.getByRole("switch", { name: "drag" }));
          down(sw, 0);
          move(sw, 16); // 8%
          expect(color(sw)).toBe("0.08");
          up(sw, 16);
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(color(sw)).toBe("");
          expect(sw.style.getPropertyValue("--liquid-p")).toBe("");
          expect(sw.getAttribute("data-liquid-color-release")).toBe("instant"); // no transition on the color
        });
      });

      it.each(["instant", "smooth"] as const)("11. rapid drags and clicks (%s release): one toggle each, no stale state", async (anim) => {
        const onCheckedChange = vi.fn();
        render(<Switch variant={variant} releaseLiquidThumb={anim} onCheckedChange={onCheckedChange} aria-label="rapid" />);
        const sw = sized(screen.getByRole("switch", { name: "rapid" }));
        let expected = false;
        for (let i = 0; i < 6; i++) {
          const from = expected ? 54 : 0;
          const to = expected ? 0 : 54;
          down(sw, from);
          expect(sw.hasAttribute("data-liquid-color-release")).toBe(false); // the last release ends at the next press
          expect(sw.hasAttribute("data-liquid-release")).toBe(false);
          move(sw, 27);
          expect(color(sw)).toBe(expected ? "1" : "0");
          move(sw, to);
          expect(color(sw)).toBe(expected ? "0" : "1");
          up(sw, to);
          expected = !expected;
          expect(sw.getAttribute("data-state")).toBe(expected ? "checked" : "unchecked");
          expect(sw.getAttribute("data-liquid-color-release")).toBe("fade");
          expect(sw.getAttribute("data-liquid-release")).toBe(anim);
          // a click right after
          down(sw, 10);
          up(sw, 10);
          expected = !expected;
          expect(sw.getAttribute("data-state")).toBe(expected ? "checked" : "unchecked");
          expect(sw.hasAttribute("data-liquid-release")).toBe(false);
          // a short drag that doesn't reach the threshold
          dragTo(sw, expected ? 54 : 0, 27, expected ? 52 : 2);
          expect(sw.getAttribute("data-state")).toBe(expected ? "checked" : "unchecked");
          expect(sw.getAttribute("data-liquid-color-release")).toBe("instant");
          await wait(10);
        }
        expect(onCheckedChange).toHaveBeenCalledTimes(12);
        await waitFor(() => expect(sw.hasAttribute("data-liquid-release")).toBe(false));
        expect(sw.hasAttribute("data-liquid-color-release")).toBe(false);
        expect(sw.hasAttribute("data-liquid-active")).toBe(false);
      });

      describe("bounce", () => {
        it("no bounce by default; bounce turns it on and changes nothing else", async () => {
          const user = userEvent.setup();
          render(
            <>
              <Switch variant={variant} interactionMode="liquid" bounce aria-label="on" />
              <Switch variant={variant} interactionMode="liquid" aria-label="off" />
            </>,
          );
          const on = screen.getByRole("switch", { name: "on" });
          const off = screen.getByRole("switch", { name: "off" });
          expect(on.getAttribute("data-liquid-bounce")).toBe("on");
          expect(off.getAttribute("data-liquid-bounce")).toBe("off");
          await user.click(off);
          expect(off.getAttribute("data-state")).toBe("checked");
          expect(off.getAttribute("data-liquid-motion")).toBe("liquid"); // the same liquid motion, eased out
          expect(off.hasAttribute("data-liquid-active")).toBe(true);
        });
      });

      describe("releaseLiquidThumb (renamed from releaseAnimation)", () => {
        it.each(["instant", "smooth", "liquid"] as const)("'instant' (the default, %s mode): the release ends everything at once", (mode) => {
          render(<Switch variant={variant} interactionMode={mode} aria-label="rel" />);
          const sw = sized(screen.getByRole("switch", { name: "rel" }));
          expect(sw.getAttribute("data-liquid-release-liquid-thumb")).toBe("instant");
          down(sw, 0);
          move(sw, 40); // mid-drag: liquid, stretched
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
          up(sw, 40); // released past the threshold: goes to the on end
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.getAttribute("data-liquid-release")).toBe("instant");
          expect(sw.hasAttribute("data-liquid-active")).toBe(false); // the lens is gone at once
          expect(sw.hasAttribute("data-liquid-dragging")).toBe(false);
          expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("");
          expect(sw.style.getPropertyValue("--liquid-p")).toBe("");
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode); // no liquid settle
        });

        it("'instant' only covers the release: the next click animates as its mode says", () => {
          render(<Switch variant={variant} interactionMode="smooth" aria-label="rel" />);
          const sw = sized(screen.getByRole("switch", { name: "rel" }));
          dragTo(sw, 0, 54);
          expect(sw.getAttribute("data-liquid-release")).toBe("instant");
          down(sw, 10);
          expect(sw.hasAttribute("data-liquid-release")).toBe(false);
          up(sw, 10);
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(sw.getAttribute("data-liquid-motion")).toBe("smooth");
          expect(sw.hasAttribute("data-liquid-release")).toBe(false);
        });

        it("'instant' after a hold-to-drag in a click-first mode: nothing liquid stays behind", async () => {
          render(<Switch variant={variant} interactionMode="instant" aria-label="rel" />);
          const sw = sized(screen.getByRole("switch", { name: "rel" }));
          down(sw, 0);
          await waitFor(() => expect(sw.hasAttribute("data-liquid-holding")).toBe(true));
          move(sw, 20);
          move(sw, 4);
          up(sw, 4); // under the threshold: no toggle
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe("instant");
          await waitFor(() => expect(sw.hasAttribute("data-liquid-release")).toBe(false));
        });

        it("'smooth' keeps the liquid settle after the release", async () => {
          render(<Switch variant={variant} releaseLiquidThumb="smooth" interactionMode="instant" aria-label="smooth" />);
          const sw = sized(screen.getByRole("switch", { name: "smooth" }));
          expect(sw.getAttribute("data-liquid-release-liquid-thumb")).toBe("smooth");
          down(sw, 0);
          move(sw, 40);
          up(sw, 40);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.getAttribute("data-liquid-release")).toBe("smooth");
          expect(sw.hasAttribute("data-liquid-active")).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe("liquid"); // settling, with the bounce
          await waitFor(() => expect(sw.getAttribute("data-liquid-motion")).toBe("instant"));
        });

        it.each(["instant", "smooth"] as const)("'%s': a cancelled drag returns without toggling", (anim) => {
          render(<Switch variant={variant} releaseLiquidThumb={anim} aria-label="cancel" />);
          const sw = sized(screen.getByRole("switch", { name: "cancel" }));
          down(sw, 0);
          move(sw, 45);
          fireEvent.pointerCancel(sw, { pointerId: 1 });
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(sw.getAttribute("data-liquid-release")).toBe(anim);
          expect(sw.hasAttribute("data-liquid-color-release")).toBe(false);
        });

        it("the old releaseAnimation name is gone: releaseLiquidThumb is the prop, on its renamed attribute", () => {
          render(<Switch variant={variant} releaseLiquidThumb="smooth" aria-label="renamed" />);
          const sw = screen.getByRole("switch", { name: "renamed" });
          expect(sw.getAttribute("data-liquid-release-liquid-thumb")).toBe("smooth");
          expect(sw.hasAttribute("data-liquid-release-animation")).toBe(false);
        });
      });

      describe("liquidThumbEnter: how the thumb crosses after a simple click in liquid mode", () => {
        const active = (sw: HTMLElement) => sw.hasAttribute("data-liquid-active");
        /** When (ms after the click) the thumb stops being grown, sampled every 10ms up to `max`. */
        const grownFor = async (sw: HTMLElement, max = 900) => {
          const t0 = performance.now();
          while (active(sw) && performance.now() - t0 < max) await wait(10);
          return performance.now() - t0;
        };

        it("defaults to 'travel' (the liquid click as it has always been)", async () => {
          render(<Switch variant={variant} interactionMode="liquid" aria-label="d" />);
          const sw = screen.getByRole("switch", { name: "d" });
          expect(sw.getAttribute("data-liquid-thumb-enter")).toBe("travel");
          fireEvent.click(sw);
          const t = await grownFor(sw);
          expect(t).toBeGreaterThanOrEqual(420 / 1.5 - 15); // the travel bubble at the default speed (1.5)
          expect(t).toBeLessThan(420 / 1.5 + 80);
        });

        it.each([
          ["expand", false, 1, 225],
          ["travel", false, 1, 420],
          ["expand", true, 1, 600],
          ["travel", true, 1, 420],
          ["expand", false, 2, 112.5],
          ["travel", false, 0.5, 840],
        ] as const)("'%s' (bounce %s, liquidSpeed %s): a key press grows and moves at once, grown for %ims", async (enter, bounce, speed, ms) => {
          render(<Switch variant={variant} interactionMode="liquid" liquidThumbEnter={enter} bounce={bounce} liquidSpeed={speed} aria-label="k" />);
          const sw = screen.getByRole("switch", { name: "k" });
          fireEvent.click(sw); // a key press's click: no pointer press before it
          // At once: toggled (the move starts), grown (the morph starts), stretched, liquid motion.
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(active(sw)).toBe(true);
          expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("6");
          expect(sw.getAttribute("data-liquid-motion")).toBe("liquid");
          const t = await grownFor(sw, ms + 400);
          expect(t).toBeGreaterThanOrEqual(ms - 15);
          expect(t).toBeLessThan(ms + 80);
        });

        it("'expand' is told apart from 'travel' with bounce off too: bounce sets only how long the move takes", async () => {
          // The bug: without bounce, "expand" ended its bubble at the end of the settle's 350ms ease-out, long after the
          // thumb had visibly stopped (98% there at 225ms), only 70ms before "travel" ends: the two looked the same.
          const lengths: Record<string, number> = {};
          for (const [enter, bounce] of [
            ["expand", false],
            ["travel", false],
            ["expand", true],
            ["travel", true],
          ] as const) {
            const name = `${enter}-${bounce}`;
            render(<Switch variant={variant} interactionMode="liquid" liquidThumbEnter={enter} bounce={bounce} liquidSpeed={1} aria-label={name} />);
            const sw = screen.getByRole("switch", { name });
            expect(sw.getAttribute("data-liquid-thumb-enter")).toBe(enter); // the prop applies either way
            fireEvent.click(sw);
            lengths[name] = await grownFor(sw, 1000);
          }
          // without bounce: "expand" shrinks as the thumb comes to rest, well before "travel" (225ms vs 420ms)
          expect(lengths["travel-false"] - lengths["expand-false"]).toBeGreaterThan(150);
          // with bounce: "expand" stays grown through the bounce, past "travel" (600ms vs 420ms)
          expect(lengths["expand-true"] - lengths["travel-true"]).toBeGreaterThan(130);
          // and "travel" is the same with or without bounce
          expect(Math.abs(lengths["travel-true"] - lengths["travel-false"])).toBeLessThan(60);
        });

        it.each(["expand", "travel"] as const)("'%s': a pointer click still grows from the first touch, then moves on release", async (enter) => {
          render(<Switch variant={variant} interactionMode="liquid" liquidThumbEnter={enter} aria-label="p" />);
          const sw = sized(screen.getByRole("switch", { name: "p" }));
          down(sw);
          expect(active(sw)).toBe(true); // grown at the first touch, as before (it could still be a hold)
          expect(sw.getAttribute("data-state")).toBe("unchecked"); // no move before the release
          await wait(80);
          up(sw);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(active(sw)).toBe(true);
          const t = await grownFor(sw);
          // at the default liquidSpeed, 1.5: "expand" lasts until the thumb rests (225ms ÷ 1.5, no bounce), "travel"
          // the bubble (420ms ÷ 1.5)
          if (enter === "expand") expect(t).toBeLessThan(225 / 1.5 + 60);
          else expect(t).toBeGreaterThanOrEqual(420 / 1.5 - 15);
        });

        it.each([
          ["expand", "shrink"],
          ["travel", "shrink"],
          ["expand", "travel"],
          ["travel", "travel"],
        ] as const)("enter '%s', exit '%s': a press and hold is liquidThumbExit's alone", async (enter, exit) => {
          render(<Switch variant={variant} interactionMode="liquid" liquidThumbEnter={enter} liquidThumbExit={exit} aria-label="h" />);
          const sw = sized(screen.getByRole("switch", { name: "h" }));
          down(sw);
          expect(active(sw)).toBe(true); // liquid from the first touch
          await wait(350);
          up(sw);
          expect(sw.getAttribute("data-state")).toBe("checked");
          if (exit === "shrink") expect(active(sw)).toBe(false);
          else {
            expect(active(sw)).toBe(true);
            expect(await grownFor(sw)).toBeGreaterThanOrEqual(420 / 1.5 - 15); // the bubble (default speed), whatever the enter
          }
        });

        it.each(["instant", "smooth"] as const)("%s mode: a click isn't liquid with either value; holds are unchanged", async (mode) => {
          render(
            <>
              <Switch variant={variant} interactionMode={mode} aria-label="e" />
              <Switch variant={variant} interactionMode={mode} liquidThumbEnter="travel" aria-label="t" />
            </>,
          );
          for (const name of ["e", "t"]) {
            const sw = sized(screen.getByRole("switch", { name }));
            down(sw);
            up(sw);
            expect(sw.getAttribute("data-state")).toBe("checked");
            expect(liquidLook(sw)).toBe(false);
            expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
          }
        });

        it("a drag past dragThreshold is the same with either value", () => {
          render(
            <>
              <Switch variant={variant} interactionMode="liquid" releaseLiquidThumb="smooth" aria-label="e" />
              <Switch variant={variant} interactionMode="liquid" releaseLiquidThumb="smooth" liquidThumbEnter="travel" aria-label="t" />
            </>,
          );
          const after = ["e", "t"].map((name) => {
            const sw = sized(screen.getByRole("switch", { name }));
            dragTo(sw, 0, 10, 20);
            return [sw.getAttribute("data-state"), liquidLook(sw), sw.getAttribute("data-liquid-motion"), sw.getAttribute("data-liquid-release")];
          });
          expect(after[0]).toEqual(after[1]);
          expect(after[0]).toEqual(["checked", false, "liquid", "smooth"]);
        });

        it.each([
          ["expand", false],
          ["travel", false],
          ["expand", true],
          ["travel", true],
        ] as const)("'%s' (bounce %s): rapid clicks and a double-click toggle once per click and end clean", async (enter, bounce) => {
          const onCheckedChange = vi.fn();
          render(
            <Switch variant={variant} interactionMode="liquid" liquidThumbEnter={enter} bounce={bounce} onCheckedChange={onCheckedChange} aria-label="r" />,
          );
          const sw = sized(screen.getByRole("switch", { name: "r" }));
          for (let i = 0; i < 5; i++) {
            down(sw, 10);
            up(sw, 10);
            expect(active(sw)).toBe(true);
            await wait(i % 2 ? 5 : 120); // some within the previous bubble, some later
          }
          fireEvent.dblClick(sw); // no click of its own: nothing toggles
          fireEvent.click(sw); // a key press right after
          expect(onCheckedChange.mock.calls.map(([v]) => v)).toEqual([true, false, true, false, true, false]);
          await wait(900);
          expect(active(sw)).toBe(false);
          expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("");
          expect(sw.getAttribute("data-liquid-motion")).toBe("liquid"); // liquid mode at rest
          expect(sw.getAttribute("data-state")).toBe("unchecked");
        });
      });

      describe("liquidThumbExit: how a released press and hold (no drag) leaves the liquid state", () => {
        /** What the thumb is doing: grown (active), dragged, held, its motion style, stretch and drag position. */
        const look = (sw: HTMLElement) => ({
          active: sw.hasAttribute("data-liquid-active"),
          dragging: sw.hasAttribute("data-liquid-dragging"),
          holding: sw.hasAttribute("data-liquid-holding"),
          motion: sw.getAttribute("data-liquid-motion"),
          stretch: sw.style.getPropertyValue("--liquid-stretch"),
          p: sw.style.getPropertyValue("--liquid-p"),
        });
        /** Press at x, hold past the hold time without moving, release in place (and its click). */
        const holdRelease = async (sw: HTMLElement, x: number) => {
          down(sw, x);
          await wait(400); // past the 300ms hold, with room for a loaded test run
          await waitFor(() => expect(sw.hasAttribute("data-liquid-active")).toBe(true)); // held: liquid, grown
          up(sw, x);
        };
        /** The look right after a drag released past dragThreshold with the smooth release, from the same end. */
        const dragReleaseLook = (mode: "instant" | "smooth" | "liquid", checked: boolean) => {
          render(<Switch variant={variant} interactionMode={mode} releaseLiquidThumb="smooth" defaultChecked={checked} aria-label="ref" />);
          const ref = sized(screen.getByRole("switch", { name: "ref" }));
          const [from, to] = checked ? [54, 14] : [0, 40];
          dragTo(ref, from, (from + to) / 2, to);
          expect(ref.getAttribute("data-state")).toBe(checked ? "unchecked" : "checked");
          return look(ref);
        };

        it("defaults to 'shrink'", () => {
          render(<Switch variant={variant} aria-label="d" />);
          expect(screen.getByRole("switch", { name: "d" }).getAttribute("data-liquid-thumb-exit")).toBe("shrink");
        });

        it.each([
          ["instant", "left (off)", false],
          ["instant", "right (on)", true],
          ["smooth", "left (off)", false],
          ["smooth", "right (on)", true],
          ["liquid", "left (off)", false],
          ["liquid", "right (on)", true],
        ] as const)(
          "'shrink' (%s mode), held at the %s end: moves to the other end while shrinking, the drag release's exit",
          async (mode, _end, checked) => {
            const expected = dragReleaseLook(mode, checked);
            render(<Switch variant={variant} interactionMode={mode} defaultChecked={checked} aria-label="s" />);
            const sw = sized(screen.getByRole("switch", { name: "s" }));
            await holdRelease(sw, checked ? 54 : 0);
            expect(sw.getAttribute("data-state")).toBe(checked ? "unchecked" : "checked"); // toggled, to the other end
            // At once: no longer grown (shrinking as it goes), no stretch, settling with the liquid motion: exactly
            // what a drag released past the threshold (smooth release) leaves, from the same end.
            expect(look(sw)).toEqual({ active: false, dragging: false, holding: false, motion: "liquid", stretch: "", p: "" });
            expect(look(sw)).toEqual(expected);
            // and it stays that way: no bubble grows it again on the way
            await wait(100);
            expect(sw.hasAttribute("data-liquid-active")).toBe(false);
            await waitFor(() => expect(sw.getAttribute("data-liquid-motion")).toBe(mode)); // the settle ends
          },
        );

        it.each([
          ["instant", false],
          ["instant", true],
          ["smooth", false],
          ["smooth", true],
          ["liquid", false],
          ["liquid", true],
        ] as const)("'travel' (%s mode, checked %s): stays grown on the way, then shrinks at the end (as before)", async (mode, checked) => {
          render(<Switch variant={variant} interactionMode={mode} liquidThumbExit="travel" defaultChecked={checked} aria-label="t" />);
          const sw = sized(screen.getByRole("switch", { name: "t" }));
          expect(sw.getAttribute("data-liquid-thumb-exit")).toBe("travel");
          await holdRelease(sw, checked ? 54 : 0);
          expect(sw.getAttribute("data-state")).toBe(checked ? "unchecked" : "checked");
          // the liquid click's morph: still grown and stretched along the way
          expect(look(sw)).toEqual({ active: true, dragging: false, holding: false, motion: "liquid", stretch: "6", p: "" });
          await waitFor(() => expect(sw.hasAttribute("data-liquid-active")).toBe(false)); // shrinks once there
          await waitFor(() => expect(sw.getAttribute("data-liquid-motion")).toBe(mode));
        });

        it("liquid mode: a press shorter than a hold is a click and keeps the liquid click's morph with either exit", async () => {
          render(
            <>
              <Switch variant={variant} interactionMode="liquid" aria-label="a" />
              <Switch variant={variant} interactionMode="liquid" liquidThumbExit="travel" aria-label="b" />
            </>,
          );
          for (const name of ["a", "b"]) {
            const sw = sized(screen.getByRole("switch", { name }));
            down(sw);
            await wait(100);
            up(sw);
            expect(sw.getAttribute("data-state")).toBe("checked");
            expect(sw.hasAttribute("data-liquid-active")).toBe(true); // the bubble
            expect(sw.style.getPropertyValue("--liquid-stretch")).toBe("6");
          }
        });

        it.each(["instant", "smooth"] as const)("a drag past dragThreshold (%s release) is the same with either exit", (anim) => {
          render(
            <>
              <Switch variant={variant} releaseLiquidThumb={anim} aria-label="shrink" />
              <Switch variant={variant} releaseLiquidThumb={anim} liquidThumbExit="travel" aria-label="travel" />
            </>,
          );
          const looks = ["shrink", "travel"].map((name) => {
            const sw = sized(screen.getByRole("switch", { name }));
            down(sw, 0);
            move(sw, 20);
            const during = look(sw);
            up(sw, 20); // 37% of the travel: past the threshold
            return { during, state: sw.getAttribute("data-state"), after: look(sw), release: sw.getAttribute("data-liquid-release") };
          });
          expect(looks[0]).toEqual(looks[1]);
          expect(looks[0].state).toBe("checked");
          expect(looks[0].release).toBe(anim);
        });

        it.each(["shrink", "travel"] as const)("'%s': a hold that turns into a drag ends as a drag, and a short one returns", async (exit) => {
          render(<Switch variant={variant} liquidThumbExit={exit} aria-label="hd" />);
          const sw = sized(screen.getByRole("switch", { name: "hd" }));
          down(sw, 0);
          await wait(350);
          move(sw, 20);
          move(sw, 4);
          up(sw, 4); // under the threshold: no toggle, no bubble
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(liquidLook(sw)).toBe(false);
          down(sw, 0);
          await wait(350);
          move(sw, 20);
          up(sw, 20); // past it: toggles, the drag's own release (instant by default)
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.getAttribute("data-liquid-release")).toBe("instant");
          expect(liquidLook(sw)).toBe(false);
        });

        it.each([
          ["instant", "shrink"],
          ["instant", "travel"],
          ["smooth", "shrink"],
          ["smooth", "travel"],
          ["liquid", "shrink"],
          ["liquid", "travel"],
        ] as const)("%s mode, '%s': hold, then rapid clicks and a double-click: each toggles once, nothing left over", async (mode, exit) => {
          const onCheckedChange = vi.fn();
          render(<Switch variant={variant} interactionMode={mode} liquidThumbExit={exit} onCheckedChange={onCheckedChange} aria-label="r" />);
          const sw = sized(screen.getByRole("switch", { name: "r" }));
          await holdRelease(sw, 0);
          // straight away, while the exit still runs: a double-click, then two more quick clicks
          for (let i = 0; i < 4; i++) {
            down(sw, 10);
            // click-first modes start every press from rest: nothing left from the hold's exit
            if (mode !== "liquid") expect(liquidLook(sw)).toBe(false);
            up(sw, 10);
            if (mode !== "liquid") expect(sw.getAttribute("data-liquid-motion")).toBe(mode); // plain clicks
          }
          fireEvent.dblClick(sw);
          expect(onCheckedChange.mock.calls.map(([v]) => v)).toEqual([true, false, true, false, true]);
          // and a hold again after them exits as configured (once the clicks' own morphs are over: in liquid mode a
          // click's bubble runs on into the next press, a drag's or a hold's alike)
          await wait(500);
          await holdRelease(sw, 0);
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          expect(sw.hasAttribute("data-liquid-active")).toBe(exit === "travel");
          await wait(800);
          expect(sw.hasAttribute("data-liquid-active")).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
          expect(onCheckedChange).toHaveBeenCalledTimes(6);
        });

        it("a hold released away from the switch doesn't toggle, and leaves no held press for the next click", async () => {
          render(<Switch variant={variant} interactionMode="liquid" liquidThumbExit="shrink" aria-label="away" />);
          const sw = sized(screen.getByRole("switch", { name: "away" }));
          down(sw, 0);
          await wait(350);
          fireEvent.pointerUp(window, { pointerId: 1, button: 0 }); // released elsewhere: no click follows
          expect(sw.getAttribute("data-state")).toBe("unchecked");
          // a quick click next: a click (the liquid morph), not a released hold
          down(sw);
          up(sw);
          expect(sw.getAttribute("data-state")).toBe("checked");
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
        });
      });

      it("controlled: a drag past the threshold asks the parent, and the parent's answer stands", () => {
        const onCheckedChange = vi.fn();
        const { rerender } = render(<Switch variant={variant} checked={false} onCheckedChange={onCheckedChange} aria-label="ctl" />);
        const sw = sized(screen.getByRole("switch", { name: "ctl" }));
        dragTo(sw, 0, 40, 20); // 37%: toggles
        expect(onCheckedChange).toHaveBeenLastCalledWith(true);
        expect(sw.getAttribute("data-state")).toBe("unchecked"); // not until the parent says so
        rerender(<Switch variant={variant} checked onCheckedChange={onCheckedChange} aria-label="ctl" />);
        expect(sw.getAttribute("data-state")).toBe("checked");
        dragTo(sw, 54, 30, 40); // 25.9% back: stays
        expect(onCheckedChange).toHaveBeenCalledTimes(1);
      });

      it.each(["instant", "smooth"] as const)("%s: repeated clicks, short presses and jittery clicks never turn liquid", async (mode) => {
        const user = userEvent.setup();
        render(<Switch variant={variant} interactionMode={mode} aria-label="r" />);
        const sw = sized(screen.getByRole("switch", { name: "r" }));
        for (let i = 0; i < 6; i++) {
          await user.click(sw);
          expect(sw.getAttribute("data-state")).toBe(i % 2 ? "unchecked" : "checked");
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        }
        // a short press (well under the hold threshold), drifting a few px as real clicks do
        for (let i = 0; i < 3; i++) {
          const before = sw.getAttribute("data-state");
          down(sw, 10);
          move(sw, 15);
          await wait(150);
          expect(liquidLook(sw)).toBe(false);
          up(sw, 15);
          expect(sw.getAttribute("data-state")).not.toBe(before);
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        }
      });

      it("liquid: repeated clicks each play the liquid morph, as before", async () => {
        const user = userEvent.setup();
        render(<Switch variant={variant} interactionMode="liquid" liquidActivationDuration={80} aria-label="l" />);
        const sw = screen.getByRole("switch", { name: "l" });
        for (let i = 0; i < 4; i++) {
          await user.click(sw);
          expect(sw.getAttribute("data-state")).toBe(i % 2 ? "unchecked" : "checked");
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
          expect(sw.getAttribute("data-liquid-motion")).toBe("liquid");
          expect(sw.hasAttribute("data-liquid-holding")).toBe(false); // the activation duration is not for clicks
        }
        // a click that drifts a few px is still a click: it toggles (with the liquid morph)
        const sized = Object.defineProperty(sw, "clientWidth", { configurable: true, value: 54 });
        for (let i = 0; i < 3; i++) {
          const before = sized.getAttribute("data-state");
          down(sw, 10);
          move(sw, 15);
          expect(sw.hasAttribute("data-liquid-dragging")).toBe(false);
          up(sw, 15);
          expect(sw.getAttribute("data-state")).not.toBe(before);
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
        }
        // a real drag still drags
        down(sw, 0);
        move(sw, 20);
        expect(sw.hasAttribute("data-liquid-dragging")).toBe(true);
        up(sw, 20);
        // liquid mode's presses are liquid from the first touch, also not at the hold duration
        down(sw);
        expect(sw.hasAttribute("data-liquid-active")).toBe(true);
        expect(sw.hasAttribute("data-liquid-holding")).toBe(false);
        up(sw);
      });

      it.each([
        ["instant", 100],
        ["smooth", 100],
        ["instant", 500],
        ["smooth", undefined],
      ] as const)("%s (liquidActivationDuration %s): hold, release, then a clean click", async (mode, duration) => {
        render(<Switch variant={variant} interactionMode={mode} liquidActivationDuration={duration} aria-label="h" />);
        const sw = sized(screen.getByRole("switch", { name: "h" }));
        for (let round = 0; round < 2; round++) {
          const before = sw.getAttribute("data-state");
          down(sw);
          expect(liquidLook(sw)).toBe(false); // could still be a click
          await waitFor(() => expect(sw.hasAttribute("data-liquid-holding")).toBe(true));
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
          expect(sw.style.getPropertyValue("--liquid-activation-dur")).toBe(duration === undefined ? "" : `${duration}ms`);
          up(sw);
          expect(sw.getAttribute("data-state")).not.toBe(before); // a hold released in place toggles, as liquid
          expect(sw.hasAttribute("data-liquid-holding")).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe("liquid");

          // clicking again right away: a plain click, nothing left over from the hold
          fireEvent.pointerDown(sw, { pointerId: 1, button: 0, clientX: 0 });
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
          up(sw);
          expect(sw.getAttribute("data-state")).toBe(before);
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        }
      });

      it.each(["instant", "smooth"] as const)("%s: drag after a hold, drag back, then clicks stay plain", async (mode) => {
        render(<Switch variant={variant} interactionMode={mode} aria-label="d" />);
        const sw = sized(screen.getByRole("switch", { name: "d" }));

        // hold, then drag across: liquid while dragging, toggles on release
        down(sw, 0);
        await waitFor(() => expect(sw.hasAttribute("data-liquid-holding")).toBe(true));
        move(sw, 20);
        move(sw, 40);
        expect(sw.hasAttribute("data-liquid-dragging")).toBe(true);
        up(sw, 40);
        expect(sw.getAttribute("data-state")).toBe("checked");
        expect(sw.hasAttribute("data-liquid-dragging")).toBe(false);
        expect(sw.hasAttribute("data-liquid-holding")).toBe(false);

        // drag straight away (no hold) and come back: no toggle
        down(sw, 40);
        move(sw, 20);
        expect(sw.hasAttribute("data-liquid-dragging")).toBe(true);
        move(sw, 45);
        up(sw, 45);
        expect(sw.getAttribute("data-state")).toBe("checked");

        // then clicks are plain again
        for (const expected of ["unchecked", "checked"]) {
          down(sw, 10);
          expect(liquidLook(sw)).toBe(false);
          up(sw, 10);
          expect(sw.getAttribute("data-state")).toBe(expected);
          expect(liquidLook(sw)).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        }
      });

      it("a press released away from the switch ends cleanly: no late hold, no leftover liquid", async () => {
        render(<Switch variant={variant} interactionMode="instant" aria-label="o" />);
        const sw = sized(screen.getByRole("switch", { name: "o" }));
        down(sw);
        fireEvent.pointerUp(window, { pointerId: 1 }); // released elsewhere: no pointerup on the switch, no click
        await wait(400); // past the hold threshold
        expect(liquidLook(sw)).toBe(false);
        expect(sw.getAttribute("data-state")).toBe("unchecked");
        // held, then released elsewhere: back to rest, and the next click is plain
        down(sw);
        await waitFor(() => expect(sw.hasAttribute("data-liquid-holding")).toBe(true));
        fireEvent.pointerUp(window, { pointerId: 1 });
        expect(sw.hasAttribute("data-liquid-holding")).toBe(false);
        await waitFor(() => expect(sw.getAttribute("data-liquid-motion")).toBe("instant"));
        fireEvent.click(sw); // e.g. its label clicked
        expect(sw.getAttribute("data-state")).toBe("checked");
        expect(liquidLook(sw)).toBe(false);
      });

      describe.each(["instant", "smooth", "liquid"] as const)("%s: rapid sequences toggle once per click", (mode) => {
        /** Records each data-state change and each onCheckedChange call. */
        function setup(controlled: boolean) {
          const onCheckedChange = vi.fn();
          function Controlled() {
            const [on, setOn] = React.useState(false);
            return (
              <Switch
                variant={variant}
                interactionMode={mode}
                liquidActivationDuration={60}
                aria-label="q"
                checked={on}
                onCheckedChange={(v) => {
                  onCheckedChange(v);
                  setOn(v);
                }}
              />
            );
          }
          render(
            controlled ? (
              <Controlled />
            ) : (
              <Switch variant={variant} interactionMode={mode} liquidActivationDuration={60} aria-label="q" onCheckedChange={onCheckedChange} />
            ),
          );
          const sw = sized(screen.getByRole("switch", { name: "q" }));
          // Every change of data-state, recorded synchronously (a MutationObserver would batch a burst of events).
          const log = [sw.getAttribute("data-state")!]; // the starting state, then each change
          const states = { get moves() { return log.slice(1); } };
          const record = () => {
            const v = sw.getAttribute("data-state")!;
            if (log.at(-1) !== v) log.push(v);
          };
          new MutationObserver(record).observe(sw, { attributes: true, attributeFilter: ["data-state"] });
          const press = (x: number) => (down(sw, x), record());
          const release = (x: number) => (up(sw, x), record());
          const drag = (x: number) => (move(sw, x), record());
          const alternating = (n: number, from = "unchecked") =>
            Array.from({ length: n }, (_, i) => ((i % 2 === 0) === (from === "unchecked") ? "checked" : "unchecked"));
          return { sw, states, onCheckedChange, alternating, press, release, drag };
        }

        it.each([
          [2, false],
          [3, false],
          [5, true],
          [10, true],
        ] as const)("%i rapid clicks (controlled: %s), while the previous animation still runs", async (n, controlled) => {
          const { sw, states, onCheckedChange, alternating, press, release } = setup(controlled);
          for (let i = 0; i < n; i++) {
            press(10);
            release(10);
            await wait(5); // far quicker than any animation
          }
          await wait(800); // let every bubble, settle and timer run out: nothing may toggle on its own
          expect(states.moves).toEqual(alternating(n));
          expect(onCheckedChange).toHaveBeenCalledTimes(n);
          expect(sw.getAttribute("data-state")).toBe(n % 2 ? "checked" : "unchecked");
          expect(sw.hasAttribute("data-liquid-active")).toBe(false);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        });

        it("rapid clicks, then a hold, then rapid clicks again", async () => {
          const { sw, states, onCheckedChange, alternating, press, release } = setup(true);
          for (let i = 0; i < 3; i++) {
            press(10);
            release(10);
          }
          press(10);
          await wait(350); // held: liquid
          expect(sw.hasAttribute("data-liquid-active")).toBe(true);
          release(10); // a hold released in place is a click too
          for (let i = 0; i < 4; i++) {
            press(10);
            if (mode !== "liquid") expect(sw.hasAttribute("data-liquid-active")).toBe(false); // nothing left from the hold
            release(10);
          }
          await wait(800);
          expect(states.moves).toEqual(alternating(8));
          expect(onCheckedChange).toHaveBeenCalledTimes(8);
        });

        it("rapid drags and releases toggle once per drag that crosses over, and a cancel toggles nothing", async () => {
          const { sw, states, onCheckedChange, alternating, press, release, drag } = setup(false);
          for (let i = 0; i < 4; i++) {
            const [from, to] = i % 2 ? [45, 0] : [0, 45];
            press(from);
            drag((from + to) / 2);
            drag(to);
            release(to);
          }
          // a drag that comes back where it started: no toggle
          press(0);
          drag(30);
          drag(0);
          release(0);
          // cancelled mid-drag (e.g. the page scrolled): no toggle, no click
          press(0);
          drag(30);
          fireEvent.pointerCancel(sw, { pointerId: 1 });
          expect(sw.hasAttribute("data-liquid-dragging")).toBe(false);
          expect(sw.hasAttribute("data-liquid-holding")).toBe(false);
          // then plain clicks again
          press(10);
          release(10);
          await wait(800);
          expect(states.moves).toEqual(alternating(5));
          expect(onCheckedChange).toHaveBeenCalledTimes(5);
          expect(sw.getAttribute("data-liquid-motion")).toBe(mode);
        });
      });

      it("a second pointer doesn't take over the press in progress", async () => {
        render(<Switch variant={variant} interactionMode="smooth" aria-label="p" />);
        const sw = sized(screen.getByRole("switch", { name: "p" }));
        down(sw);
        fireEvent.pointerDown(sw, { pointerId: 2, button: 0, clientX: 0 });
        fireEvent.pointerUp(sw, { pointerId: 2, button: 0 });
        await waitFor(() => expect(sw.hasAttribute("data-liquid-holding")).toBe(true)); // the first is still held
        up(sw);
        expect(sw.hasAttribute("data-liquid-holding")).toBe(false);
      });
    });

    it("stays controlled and respects disabled", async () => {
      const user = userEvent.setup();
      const onCheckedChange = vi.fn();
      const { rerender } = render(<Switch variant={variant} aria-label="c" checked onCheckedChange={onCheckedChange} />);
      const sw = screen.getByRole("switch", { name: "c" });
      expect(sw.getAttribute("aria-checked")).toBe("true");

      rerender(<Switch variant={variant} aria-label="c" checked disabled onCheckedChange={onCheckedChange} />);
      await user.click(sw);
      expect(onCheckedChange).not.toHaveBeenCalled();
      expect(sw.getAttribute("aria-checked")).toBe("true");
    });

    it("trackRadius sets the track's radius; the deprecated radius still works, and trackRadius wins", () => {
      render(
        <>
          <Switch variant={variant} aria-label="new" trackRadius={6} />
          <Switch variant={variant} aria-label="old" radius={5} />
          <Switch variant={variant} aria-label="both" radius={5} trackRadius="0.5rem" />
        </>,
      );
      const radius = (name: string) => screen.getByRole("switch", { name }).style.getPropertyValue("--liquid-radius");
      expect(radius("new")).toBe("6px");
      expect(radius("old")).toBe("5px");
      expect(radius("both")).toBe("0.5rem");
    });

    it("stroke: on with true (CSS's width, 2px by default) or a length, off by default and with false", () => {
      render(
        <>
          <Switch variant={variant} aria-label="t" stroke strokeColor="#ccc" activeStrokeColor="#b83f95" />
          <Switch variant={variant} aria-label="n" stroke={3} />
          <Switch variant={variant} aria-label="s" stroke="0.125rem" />
          <Switch variant={variant} aria-label="f" stroke={false} />
          <Switch variant={variant} aria-label="none" />
        </>,
      );
      const sw = (name: string) => screen.getByRole("switch", { name });
      const width = (name: string) => sw(name).style.getPropertyValue("--liquid-stroke-width");
      for (const name of ["t", "n", "s"]) expect(sw(name).hasAttribute("data-liquid-stroke")).toBe(true);
      for (const name of ["f", "none"]) expect(sw(name).hasAttribute("data-liquid-stroke")).toBe(false);
      expect([width("t"), width("n"), width("s"), width("f")]).toEqual(["", "3px", "0.125rem", ""]);
      expect(sw("t").style.getPropertyValue("--switch-stroke-color")).toBe("#ccc");
      expect(sw("t").style.getPropertyValue("--switch-active-stroke-color")).toBe("#b83f95");
    });

    it("stroke: a ring in the track, and in the liquid lens its own goo layer with its own filter, only when there is a stroke", async () => {
      const user = userEvent.setup();
      render(
        <>
          <Switch variant={variant} interactionMode="liquid" aria-label="with" stroke />
          <Switch variant={variant} interactionMode="liquid" aria-label="without" />
        </>,
      );
      const sw = (name: string) => screen.getByRole("switch", { name });
      const count = (name: string, selector: string) => sw(name).querySelectorAll(selector).length;
      await user.click(sw("with")); // the lens is drawn while liquid
      // The track's stroke: a ring inside the track (so it has the track's clip and hole), in both variants.
      expect(sw("with").querySelector(".mm-liquid-track > .mm-liquid-stroke")).not.toBeNull();
      expect(count("without", ".mm-liquid-stroke")).toBe(0);
      // The lens's stroke: the track's shapes as marks (two end fills and the pill), grown and as they are, in a
      // goo layer of their own whose filter paints the ring between them.
      const liquid = variant === "liquid";
      expect(count("with", ".mm-liquid-goo-stroke .mm-liquid-sk")).toBe(liquid ? 3 : 0);
      expect(count("with", ".mm-liquid-goo-stroke .mm-liquid-sk-in")).toBe(liquid ? 3 : 0);
      expect(count("with", "filter")).toBe(liquid ? 2 : 0);
      const layer = sw("with").querySelector<HTMLElement>(".mm-liquid-goo-stroke");
      if (liquid) expect(layer!.style.filter).toContain(`#${sw("with").querySelectorAll("filter")[1].id}`);
      expect(count("without", ".mm-liquid-goo-stroke, .mm-liquid-sk, .mm-liquid-sk-in")).toBe(0);
      expect(count("without", "filter")).toBe(liquid ? 1 : 0);
    });

    it("stroke: outside the track's size: height stays the track's, and a drag's travel leaves the stroke out", () => {
      render(<Switch variant={variant} aria-label="s" height={28} stroke={2} />);
      const sw = screen.getByRole("switch", { name: "s" });
      expect(sw.style.getPropertyValue("--liquid-h")).toBe("28px"); // the stylesheet adds the stroke round it
      // jsdom has no layout: a 200px track with a 2px stroke round it (the switch's padding) makes the switch 204px
      // wide, and the thumb (sized 0 here) starts 2px in, inside the stroke: the travel is 200px, not 204px.
      Object.defineProperty(sw, "clientWidth", { configurable: true, value: 204 });
      Object.defineProperty(sw.querySelector(".mm-liquid-thumb")!, "offsetLeft", { configurable: true, value: 2 });
      // 61px is 30.5% of 200px, past the 30% threshold (it would be 29.9% of 204px, short of it).
      fireEvent.pointerDown(sw, { pointerId: 1, button: 0, clientX: 0 });
      fireEvent.pointerMove(sw, { pointerId: 1, clientX: 61 });
      fireEvent.pointerUp(sw, { pointerId: 1, button: 0, clientX: 61 });
      fireEvent.click(sw);
      expect(sw.getAttribute("data-state")).toBe("checked");
    });

    it("leaves sizes to the stylesheet defaults when no size props are given", () => {
      render(<Switch variant={variant} aria-label="d" />);
      const style = screen.getByRole("switch", { name: "d" }).style;
      for (const v of ["--liquid-w", "--liquid-h", "--liquid-tw", "--liquid-th", "--liquid-ratio", "--liquid-offset", "--liquid-travel", "--liquid-radius", "--liquid-thumb-radius", "--liquid-stroke-width", "--switch-stroke-color"]) {
        expect(style.getPropertyValue(v)).toBe("");
      }
    });

    it("maps size props to CSS variables (numbers as px, strings as written) and keeps user styles", async () => {
      const user = userEvent.setup();
      render(
        <Switch
          variant={variant}
          aria-label="sized"
          width={72}
          height="2.5rem"
          thumbSize={32}
          thumbOffset={4}
          thumbTravel="calc(100% - 40px)"
          trackRadius={8}
          thumbRadius="0.25rem"
          style={{ marginTop: 3, "--liquid-scale": 1.4 } as React.CSSProperties}
        />,
      );
      const sw = screen.getByRole("switch", { name: "sized" });
      expect(sw.style.getPropertyValue("--liquid-w")).toBe("72px");
      expect(sw.style.getPropertyValue("--liquid-h")).toBe("2.5rem");
      // thumbSize is the circle shorthand
      expect(sw.style.getPropertyValue("--liquid-tw")).toBe("32px");
      expect(sw.style.getPropertyValue("--liquid-th")).toBe("32px");
      expect(sw.style.getPropertyValue("--liquid-ratio")).toBe("1");
      expect(sw.style.getPropertyValue("--liquid-offset")).toBe("4px");
      expect(sw.style.getPropertyValue("--liquid-travel")).toBe("calc(100% - 40px)");
      expect(sw.style.getPropertyValue("--liquid-radius")).toBe("8px");
      expect(sw.style.getPropertyValue("--liquid-thumb-radius")).toBe("0.25rem");
      expect(sw.style.marginTop).toBe("3px");
      expect(sw.style.getPropertyValue("--liquid-scale")).toBe("1.4");
      // Sizes don't touch behavior.
      await user.click(sw);
      expect(sw.getAttribute("aria-checked")).toBe("true");
    });

    it("thumbWidth/thumbHeight set an elliptical thumb with its aspect ratio; one side alone keeps the default ratio", () => {
      render(
        <>
          <Switch variant={variant} aria-label="e" thumbWidth={36} thumbHeight={22} />
          <Switch variant={variant} aria-label="w" thumbWidth={36} />
          <Switch variant={variant} aria-label="h" thumbHeight="1.25rem" />
          <Switch variant={variant} aria-label="r" thumbWidth="3rem" thumbHeight="2rem" thumbSize={10} />
        </>,
      );
      const style = (name: string) => screen.getByRole("switch", { name }).style;
      expect(style("e").getPropertyValue("--liquid-tw")).toBe("36px");
      expect(style("e").getPropertyValue("--liquid-th")).toBe("22px");
      expect(Number(style("e").getPropertyValue("--liquid-ratio"))).toBeCloseTo(36 / 22);
      expect(style("w").getPropertyValue("--liquid-th")).toBe("calc(36px / 1.5)");
      expect(style("w").getPropertyValue("--liquid-ratio")).toBe("1.5");
      expect(style("h").getPropertyValue("--liquid-tw")).toBe("calc(1.25rem * 1.5)");
      // width/height win over the thumbSize shorthand; same-unit strings give the ratio directly
      expect(style("r").getPropertyValue("--liquid-tw")).toBe("3rem");
      expect(style("r").getPropertyValue("--liquid-ratio")).toBe("1.5");
      // liquid: the goo blur stays round on an elongated thumb: x is divided by the ratio
      const blur = screen.getByRole("switch", { name: "e" }).querySelector("feGaussianBlur");
      if (variant === "liquid") expect(blur?.getAttribute("stdDeviation")).toBe(`${(0.04 / (36 / 22)).toFixed(4)} 0.04`);
      else expect(blur).toBeNull();
    });

    it("thumbMargin* props set each side independently and default to the stylesheet (thumbOffset)", () => {
      render(
        <>
          <Switch variant={variant} aria-label="m" thumbWidth={36} thumbHeight={22} thumbMarginTop={3} thumbMarginRight={4} thumbMarginBottom={3} thumbMarginLeft="0.25rem" />
          <Switch variant={variant} aria-label="one" thumbMarginLeft={6} />
        </>,
      );
      const style = (name: string) => screen.getByRole("switch", { name }).style;
      expect(style("m").getPropertyValue("--liquid-margin-top")).toBe("3px");
      expect(style("m").getPropertyValue("--liquid-margin-right")).toBe("4px");
      expect(style("m").getPropertyValue("--liquid-margin-bottom")).toBe("3px");
      expect(style("m").getPropertyValue("--liquid-margin-left")).toBe("0.25rem");
      expect(style("one").getPropertyValue("--liquid-margin-left")).toBe("6px");
      for (const side of ["top", "right", "bottom"]) expect(style("one").getPropertyValue(`--liquid-margin-${side}`)).toBe("");
    });

  it("size props type-check and apply in both variants", () => {
    render(<Switch variant={variant} aria-label="t2" width={60} thumbSize="1.75rem" />);
    expect(screen.getByRole("switch", { name: "t2" }).style.getPropertyValue("--liquid-w")).toBe("60px");
  });

  it("color props set the color variables per switch, leave CSS in charge when absent, and give way to style", () => {
    const green = "linear-gradient(135deg, #22c55e, #15803d)";
    render(
      <>
        <Switch variant={variant} aria-label="none" />
        <Switch variant={variant} aria-label="all" activeTrackFill="#22c55e" inactiveTrackFill="rgb(229 231 235 / 0.5)" thumbFill="linear-gradient(#fff, #eee)" />
        <Switch variant={variant} aria-label="gradient" activeTrackFill={green} />
        <Switch variant={variant} aria-label="styled" activeTrackFill="#22c55e" style={{ "--switch-active-track-fill": "red" } as React.CSSProperties} />
      </>,
    );
    const style = (name: string) => screen.getByRole("switch", { name }).style;
    for (const v of ["--switch-active-track-fill", "--switch-inactive-track-fill", "--switch-thumb-fill", "--liquid-accent"])
      expect(style("none").getPropertyValue(v)).toBe("");
    expect(style("all").getPropertyValue("--switch-active-track-fill")).toBe("#22c55e");
    expect(style("all").getPropertyValue("--switch-inactive-track-fill")).toBe("rgb(229 231 235 / 0.5)");
    expect(style("all").getPropertyValue("--switch-thumb-fill")).toBe("linear-gradient(#fff, #eee)");
    expect(style("gradient").getPropertyValue("--switch-active-track-fill")).toBe(green);
    expect(style("styled").getPropertyValue("--switch-active-track-fill")).toBe("red");
    // the props are styling only: nothing reaches the button as an attribute
    expect(screen.getByRole("switch", { name: "all" }).getAttribute("activeTrackFill")).toBeNull();
  });

  it("liquidAccent and liquidGlassFill set their variables (the glass shows only in the liquid variant)", () => {
    render(<Switch variant={variant} aria-label="l" liquidAccent="#16a34a" liquidGlassFill="#ffffff14" />);
    const sw = screen.getByRole("switch", { name: "l" });
    expect(sw.style.getPropertyValue("--liquid-accent")).toBe("#16a34a");
    expect(sw.style.getPropertyValue("--liquid-glass-fill")).toBe("#ffffff14");
    expect(sw.querySelector(".mm-liquid-glass") !== null).toBe(variant === "liquid");
  });
});

describe("Switch (liquid only)", () => {
  it("gives each liquid switch its own filter ids", () => {
    render(
      <>
        <Switch aria-label="a" />
        <Switch variant="liquid" aria-label="b" />
        <Switch variant="classic" aria-label="c" />
      </>,
    );
    const ids = [...document.querySelectorAll("filter")].map((f) => f.id);
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });
});

describe("Shadows in the stylesheet: none by default, the props' values otherwise", () => {
  // jsdom doesn't apply the stylesheet, so its rules are read as text.
  const css = readFileSync(join(__dirname, "styles.css"), "utf8");
  /** The declarations of the rule whose selector is exactly `selector`. */
  const rule = (selector: string) => {
    const at = css.indexOf(`\n  ${selector} {`);
    expect(at, selector).toBeGreaterThan(-1);
    return css.slice(css.indexOf("{", at) + 1, css.indexOf("\n  }", at));
  };
  const shadowOf = (selector: string) => /box-shadow:\s*([^;]+);/.exec(rule(selector))?.[1].trim();

  it("the thumb's shadow layers read --switch-thumb-box-shadow, falling back to none", () => {
    expect(shadowOf(".mm-liquid-thumb-shadow")).toBe("var(--switch-thumb-box-shadow, none)");
    expect(shadowOf(".mm-switch-knob")).toBe("var(--switch-thumb-box-shadow, none)");
    // Pressed (classic): a pressed shadow if CSS sets one, else the same thumb shadow, else none.
    expect(shadowOf(".mm-liquid-switch[data-liquid-active] .mm-switch-knob")).toBe(
      "var(--switch-thumb-pressed-box-shadow, var(--switch-thumb-box-shadow, none))",
    );
    // The thumb's face (liquid, at rest) has no shadow of its own.
    expect(shadowOf(".mm-liquid-cover")).toBeUndefined();
  });

  it("the track's shadow layer reads --switch-track-box-shadow, falling back to none, independent of the thumb's", () => {
    expect(shadowOf(".mm-liquid-track-shadow")).toBe("var(--switch-track-box-shadow, none)");
    expect(css.match(/--switch-track-box-shadow/g)!.length).toBeGreaterThan(0);
    expect(rule(".mm-liquid-track-shadow")).not.toContain("--switch-thumb-box-shadow");
    expect(rule(".mm-liquid-thumb-shadow")).not.toContain("--switch-track-box-shadow");
  });

  it("no stylesheet rule gives either variable a value: both are left to the props (or the page's CSS)", () => {
    expect(css).not.toMatch(/--switch-(thumb|track|thumb-pressed)-box-shadow\s*:/);
  });
});

describe("Thumb hover color in the stylesheet", () => {
  const css = readFileSync(join(__dirname, "styles.css"), "utf8");
  const rule = (selector: string) => {
    const at = css.indexOf(`  ${selector} {`);
    expect(at, selector).toBeGreaterThan(-1);
    return css.slice(css.indexOf("{", at) + 1, css.indexOf("}", at));
  };
  const layer = ":is(.mm-liquid-cover, .mm-switch-knob)::after";

  it("both variants' thumbs get a hover layer: the hover color (transparent without one), hidden at rest", () => {
    const r = rule(layer);
    expect(r).toMatch(/background:\s*var\(--switch-thumb-hover-color, transparent\);/);
    expect(r).toMatch(/opacity:\s*0;/);
    expect(r).toMatch(/inset:\s*0;/);
    expect(r).toMatch(/border-radius:\s*inherit;/);
    expect(r).toMatch(/pointer-events:\s*none;/);
  });

  it("only its opacity is animated: fixed easing, the duration from the prop (0.2s by default)", () => {
    expect(rule(layer)).toMatch(/transition:\s*opacity var\(--switch-thumb-hover-duration, 0\.2s\) ease;/);
  });

  it("it shows while the switch is hovered (not disabled), on devices that hover only", () => {
    expect(css).toMatch(
      /@media \(hover: hover\) \{\s*\.mm-liquid-switch:hover:not\(:disabled\) :is\(\.mm-liquid-cover, \.mm-switch-knob\)::after \{ opacity: 1; \}/,
    );
  });

  it("no rule sets the hover variables or touches the thumb's own paint and transitions", () => {
    expect(css).not.toMatch(/--switch-thumb-hover-(color|duration)\s*:/);
    expect(rule(".mm-liquid-cover")).toMatch(/background:\s*var\(--liquid-thumb-paint\);/);
    expect(rule(".mm-liquid-cover")).toMatch(/transition:\s*opacity var\(--liquid-dur\) ease-out;/);
    // the hover color is never part of a motion rule (the release/reduced-motion rules don't reach the layer either)
    const code = css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(code.match(/--switch-thumb-hover-color/g)!.length).toBe(1); // the layer's background only
    expect(code.match(/--switch-thumb-hover-duration/g)!.length).toBe(1); // the layer's transition only
  });
});

/** A stand-in for the Web Audio API (jsdom has none): records each sound a switch plays. */
class FakeParam {
  value = 0;
  calls: [string, number][] = [];
  setValueAtTime(v: number) {
    this.calls.push(["set", v]);
    this.value = v;
    return this;
  }
  exponentialRampToValueAtTime(v: number) {
    this.calls.push(["ramp", v]);
    return this;
  }
  linearRampToValueAtTime(v: number) {
    this.calls.push(["linear", v]);
    return this;
  }
  /** The levels the param was sent gliding to (setTargetAtTime), in order. */
  targets: number[] = [];
  setTargetAtTime(v: number) {
    this.calls.push(["target", v]);
    this.targets.push(v);
    return this;
  }
  cancelScheduledValues() {
    this.calls.push(["cancel", 0]);
    return this;
  }
}
class FakeNode {
  constructor(readonly ctx: FakeAudioContext) {}
  connect<T>(target: T): T {
    if ((target as unknown) === this.ctx.destination && this instanceof FakeGain) this.ctx.outputs.push(this.gain.value);
    return target;
  }
  disconnect() {
    this.ctx.disconnected++;
  }
}
class FakeGain extends FakeNode {
  gain = new FakeParam();
}
class FakeFilter extends FakeNode {
  type = "";
  frequency = new FakeParam();
  Q = new FakeParam();
}
class FakeSource extends FakeNode {
  buffer: { length: number } | null = null;
  frequency = new FakeParam();
  type = "";
  loop = false;
  started = false;
  stopped = false;
  onended: (() => void) | null = null;
  start() {
    this.started = true;
  }
  stop() {
    this.stopped = true;
  }
}
class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  static startSuspended = false;
  state: "running" | "suspended" | "closed" = FakeAudioContext.startSuspended ? "suspended" : "running";
  currentTime = 0;
  sampleRate = 48000;
  destination = {};
  /** The output gain (the volume) of each sound played, in order. */
  outputs: number[] = [];
  oscillators: FakeSource[] = [];
  gains: FakeGain[] = [];
  disconnected = 0;
  resumed = 0;
  closed = 0;
  constructor() {
    FakeAudioContext.instances.push(this);
  }
  createGain() {
    const g = new FakeGain(this);
    this.gains.push(g);
    return g;
  }
  filters: FakeFilter[] = [];
  createBiquadFilter() {
    const f = new FakeFilter(this);
    this.filters.push(f);
    return f;
  }
  createOscillator() {
    const o = new FakeSource(this);
    this.oscillators.push(o);
    return o;
  }
  sources: FakeSource[] = [];
  createBufferSource() {
    const s = new FakeSource(this);
    this.sources.push(s);
    return s;
  }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { length, getChannelData: () => data };
  }
  /**
   * The glass drag detents (tinks) played, as their pitch (Hz), in order: a tink's three partials each hold one pitch
   * (a toggle's tones glide), the first being its tone.
   */
  get detents() {
    return this.oscillators
      .filter((o) => o.frequency.calls.length === 1)
      .filter((_, i) => i % 3 === 0)
      .map((o) => o.frequency.calls[0][1]);
  }
  /** The output level of each tink played, in order. */
  get detentLevels() {
    return this.gains.filter((g) => this.isDetentOut(g)).map((g) => g.gain.value);
  }
  /** The clicks played (soundStyle "click"), toggles and drag detents: pitch and output level, in order. */
  get clicks() {
    return this.gains
      .filter((g, i) => this.gains[i + 1]?.gain.calls.length === 3 && this.gains[i + 1].gain.calls[1][0] === "linear")
      .map((g, i) => ({ hz: this.oscillators.filter((o) => o.frequency.calls.length === 1)[i]?.frequency.calls[0][1], level: g.gain.value }));
  }
  /**
   * The soft taps played (soundStyle "soft"), toggles and drag detents: the pitch the tone settles at, the output level
   * (volume, × speed for a detent) and the envelope's peak (the tap's level in the mix), in order.
   */
  get softs() {
    const tones = this.oscillators.filter((o) => o.frequency.calls.length === 3);
    return this.gains
      .filter((g, i) => this.gains[i + 1]?.gain.calls.length === 4 && this.gains[i + 1].gain.calls[1][0] === "linear")
      .map((g, i) => ({
        hz: tones[i]?.frequency.calls[2][1],
        level: g.gain.value,
        peak: this.gains[this.gains.indexOf(g) + 1].gain.calls[1][1],
      }));
  }
  isDetentOut(g: FakeGain) {
    // a tink's nodes: out gain, then its tone's envelope (0.0001 → 0.2), …
    const i = this.gains.indexOf(g);
    const env = this.gains[i + 1]?.gain.calls;
    return env?.[1]?.[0] === "ramp" && env[1][1] === 0.2;
  }
  resume() {
    this.resumed++;
    this.state = "running";
    return Promise.resolve();
  }
  close() {
    this.closed++;
    this.state = "closed";
    return Promise.resolve();
  }
  /** Each sound's direction: "on" if its tone glides up, "off" if down (the first of its two oscillators). */
  get directions() {
    return this.oscillators
      .filter((o) => o.frequency.calls.length === 2) // a glass toggle's tone glides once (a detent's holds; a soft tap pops)
      .filter((_, i) => i % 2 === 0)
      .map((o) => {
        const [from, to] = o.frequency.calls.map(([, v]) => v);
        return to > from ? "on" : "off";
      });
  }
}

describe.each(VARIANTS)("Sound (variant=%s)", (variant) => {
  const original = (window as { AudioContext?: unknown }).AudioContext;
  beforeEach(() => {
    FakeAudioContext.instances = [];
    FakeAudioContext.startSuspended = false;
    (window as { AudioContext?: unknown }).AudioContext = FakeAudioContext;
  });
  afterEach(() => {
    cleanup(); // unmount first, so the shared context is released
    (window as { AudioContext?: unknown }).AudioContext = original;
  });

  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const sized = (sw: HTMLElement) => (Object.defineProperty(sw, "clientWidth", { configurable: true, value: 54 }), sw);
  const down = (sw: HTMLElement, x = 0) => fireEvent.pointerDown(sw, { pointerId: 1, button: 0, clientX: x });
  const move = (sw: HTMLElement, x: number) => fireEvent.pointerMove(sw, { pointerId: 1, clientX: x });
  const up = (sw: HTMLElement, x = 0) => {
    fireEvent.pointerUp(sw, { pointerId: 1, button: 0, clientX: x });
    fireEvent.click(sw);
  };
  /** Every sound played so far (all switches share one context), as on/off. */
  const sounds = () => FakeAudioContext.instances.flatMap((c) => c.directions);
  const volumes = () => FakeAudioContext.instances.flatMap((c) => c.outputs);

  it("is off by default: no audio context and no sound, whatever the interaction", async () => {
    const user = userEvent.setup();
    render(<Switch variant={variant} interactionMode="liquid" aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    await user.click(sw);
    await user.keyboard(" ");
    down(sw, 0);
    move(sw, 20);
    up(sw, 20);
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(FakeAudioContext.instances).toHaveLength(0);
    expect(sw.hasAttribute("data-liquid-sound")).toBe(false);
  });

  it("starts audio on the first toggle, not on mount, and plays one sound per toggle: ON rising, OFF falling", async () => {
    const user = userEvent.setup();
    render(<Switch variant={variant} soundEnabled aria-label="s" />);
    const sw = screen.getByRole("switch", { name: "s" });
    expect(sw.hasAttribute("data-liquid-sound")).toBe(true);
    expect(FakeAudioContext.instances).toHaveLength(0); // lazy
    await user.click(sw);
    expect(FakeAudioContext.instances).toHaveLength(1);
    expect(sounds()).toEqual(["on"]);
    await user.click(sw);
    await user.keyboard(" "); // a key press toggles too
    expect(sounds()).toEqual(["on", "off", "on"]);
    expect(FakeAudioContext.instances).toHaveLength(1); // one shared context
  });

  it.each(["instant", "smooth", "liquid"] as const)("%s mode: a click, a released hold and a drag across each sound once", async (mode) => {
    render(<Switch variant={variant} interactionMode={mode} soundEnabled aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    down(sw);
    up(sw); // click
    expect(sounds()).toEqual(["on"]);
    down(sw);
    await wait(400);
    up(sw); // released hold
    expect(sounds()).toEqual(["on", "off"]);
    down(sw, 0);
    for (const x of [6, 12, 18, 24, 30, 36]) move(sw, x); // dragging: no sound on the way
    expect(sounds()).toEqual(["on", "off"]);
    up(sw, 36); // released past the threshold: toggles, one sound
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(sounds()).toEqual(["on", "off", "on"]);
  });

  it("no sound when the state doesn't change: a drag back, short of the threshold, cancelled, released away, or disabled", () => {
    const { rerender } = render(<Switch variant={variant} soundEnabled aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    down(sw, 0);
    move(sw, 30);
    move(sw, 0);
    up(sw, 0); // back where it started
    down(sw, 0);
    move(sw, 10);
    up(sw, 10); // 18.5%: short of the 30% threshold
    down(sw, 0);
    move(sw, 40);
    fireEvent.pointerCancel(sw, { pointerId: 1 });
    down(sw, 0);
    move(sw, 40);
    fireEvent.pointerUp(window, { pointerId: 1, button: 0 }); // released elsewhere: no click
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    rerender(<Switch variant={variant} soundEnabled disabled aria-label="s" />);
    fireEvent.click(sw);
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    expect(sounds()).toEqual([]);
  });

  it("rapid clicks and a double-click: one sound per toggle, alternating", () => {
    render(<Switch variant={variant} interactionMode="liquid" soundEnabled aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    for (let i = 0; i < 10; i++) {
      down(sw, 10);
      up(sw, 10);
    }
    fireEvent.dblClick(sw); // no toggle of its own
    expect(sounds()).toEqual(Array.from({ length: 10 }, (_, i) => (i % 2 ? "off" : "on")));
  });

  it("controlled: sounds when the parent applies the change, never when it keeps the state", () => {
    function Accepting() {
      const [on, setOn] = React.useState(false);
      return <Switch variant={variant} soundEnabled checked={on} onCheckedChange={setOn} aria-label="yes" />;
    }
    const { rerender } = render(
      <>
        <Accepting />
        <Switch variant={variant} soundEnabled checked={false} onCheckedChange={() => {}} aria-label="no" />
      </>,
    );
    const yes = sized(screen.getByRole("switch", { name: "yes" }));
    const no = sized(screen.getByRole("switch", { name: "no" }));
    down(yes);
    up(yes);
    expect(yes.getAttribute("data-state")).toBe("checked");
    expect(sounds()).toEqual(["on"]);
    down(no);
    up(no); // the parent keeps it off
    expect(no.getAttribute("data-state")).toBe("unchecked");
    expect(sounds()).toEqual(["on"]);
    down(no); // a later press drops the unapplied request...
    fireEvent.pointerUp(window, { pointerId: 1, button: 0 });
    rerender(
      <>
        <Accepting />
        <Switch variant={variant} soundEnabled checked onCheckedChange={() => {}} aria-label="no" />
      </>,
    );
    // ...so the parent changing it on its own makes no sound
    expect(no.getAttribute("data-state")).toBe("checked");
    expect(sounds()).toEqual(["on"]);
  });

  it("soundVolume sets the output level (0.3 by default), clamped to 0…1; 0 is silent", () => {
    render(
      <>
        <Switch variant={variant} soundEnabled aria-label="default" />
        <Switch variant={variant} soundEnabled soundVolume={0.75} aria-label="loud" />
        <Switch variant={variant} soundEnabled soundVolume={5} aria-label="high" />
        <Switch variant={variant} soundEnabled soundVolume={Number.NaN} aria-label="nan" />
        <Switch variant={variant} soundEnabled soundVolume={-1} aria-label="low" />
        <Switch variant={variant} soundEnabled soundVolume={0} aria-label="muted" />
      </>,
    );
    for (const name of ["default", "loud", "high", "nan", "low", "muted"]) {
      fireEvent.click(screen.getByRole("switch", { name }));
      fireEvent.click(screen.getByRole("switch", { name })); // ON, then OFF: the same volume
    }
    expect(volumes()).toEqual([0.3, 0.3, 0.75, 0.75, 1, 1, 0.3, 0.3]); // -1 and 0: muted, nothing played
    expect(sounds()).toHaveLength(8);
  });

  it("the volume is the only level: the sounds' own layers are the same at any volume, and peak under full scale", () => {
    render(
      <>
        <Switch variant={variant} soundEnabled soundVolume={0.2} aria-label="a" />
        <Switch variant={variant} soundEnabled soundVolume={1} aria-label="b" />
      </>,
    );
    fireEvent.click(screen.getByRole("switch", { name: "a" }));
    fireEvent.click(screen.getByRole("switch", { name: "b" }));
    const [ctx] = FakeAudioContext.instances;
    // per sound: the output gain, then the layers' gains (tap, tone, octave)
    const layers = (sound: number) => ctx.gains.slice(sound * 4 + 1, sound * 4 + 4).map((g) => g.gain.calls);
    expect(layers(0)).toEqual(layers(1));
    expect(ctx.gains[0].gain.value).toBe(0.2);
    expect(ctx.gains[4].gain.value).toBe(1);
  });

  it("soundVolume changes apply to the next sound, and work without soundEnabled being toggled", () => {
    const { rerender } = render(<Switch variant={variant} soundEnabled soundVolume={0.25} aria-label="s" />);
    const sw = screen.getByRole("switch", { name: "s" });
    fireEvent.click(sw);
    rerender(<Switch variant={variant} soundEnabled soundVolume={0.5} aria-label="s" />);
    fireEvent.click(sw);
    rerender(<Switch variant={variant} soundVolume={0.5} aria-label="s" />); // sound off: the volume alone plays nothing
    fireEvent.click(sw);
    expect(volumes()).toEqual([0.25, 0.5]);
  });

  it("resumes a context the browser suspended (autoplay rules), and frees each sound's nodes when it ends", () => {
    FakeAudioContext.startSuspended = true;
    render(<Switch variant={variant} soundEnabled aria-label="s" />);
    fireEvent.click(screen.getByRole("switch", { name: "s" }));
    const [ctx] = FakeAudioContext.instances;
    expect(ctx.resumed).toBe(1);
    expect(ctx.state).toBe("running");
    ctx.oscillators[0].onended?.();
    expect(ctx.disconnected).toBe(9); // every node of the sound
  });

  it("one context for the page, closed when the last switch with sound unmounts", () => {
    const a = render(<Switch variant={variant} soundEnabled aria-label="a" />);
    const b = render(<Switch variant={variant} soundEnabled aria-label="b" />);
    fireEvent.click(screen.getByRole("switch", { name: "a" }));
    fireEvent.click(screen.getByRole("switch", { name: "b" }));
    expect(FakeAudioContext.instances).toHaveLength(1);
    const [ctx] = FakeAudioContext.instances;
    a.unmount();
    expect(ctx.closed).toBe(0);
    b.unmount();
    expect(ctx.closed).toBe(1);
    // a new switch starts a new one, lazily
    render(<Switch variant={variant} soundEnabled aria-label="c" />);
    expect(FakeAudioContext.instances).toHaveLength(1);
    fireEvent.click(screen.getByRole("switch", { name: "c" }));
    expect(FakeAudioContext.instances).toHaveLength(2);
  });

  it("without Web Audio in the browser it stays silent and still toggles", () => {
    (window as { AudioContext?: unknown }).AudioContext = undefined;
    render(<Switch variant={variant} soundEnabled aria-label="s" />);
    const sw = screen.getByRole("switch", { name: "s" });
    expect(() => fireEvent.click(sw)).not.toThrow();
    expect(sw.getAttribute("data-state")).toBe("checked");
  });

  it("sound changes nothing else: the same attributes and styles with or without it", () => {
    render(
      <>
        <Switch variant={variant} interactionMode="liquid" soundEnabled aria-label="with" />
        <Switch variant={variant} interactionMode="liquid" aria-label="without" />
      </>,
    );
    const looks = ["with", "without"].map((name) => {
      const sw = sized(screen.getByRole("switch", { name }));
      down(sw);
      up(sw);
      return [
        Object.fromEntries([...sw.attributes].filter((a) => !["data-liquid-sound", "data-liquid-sound-style", "aria-label", "style"].includes(a.name)).map((a) => [a.name, a.value])),
        sw.getAttribute("style")?.replace(/liquid-goo-[^)]*/g, "liquid-goo-ID"), // each switch's own filter id
      ];
    });
    expect(looks[0]).toEqual(looks[1]);
  });
});

describe.each(VARIANTS)("Drag sound (variant=%s)", (variant) => {
  const original = (window as { AudioContext?: unknown }).AudioContext;
  beforeEach(() => {
    FakeAudioContext.instances = [];
    FakeAudioContext.startSuspended = false;
    (window as { AudioContext?: unknown }).AudioContext = FakeAudioContext;
  });
  afterEach(() => {
    cleanup();
    (window as { AudioContext?: unknown }).AudioContext = original;
  });

  /** jsdom: a 54px travel (the thumb sized 0), so the 8 detents are 6.75px apart. */
  const sized = (sw: HTMLElement) => (Object.defineProperty(sw, "clientWidth", { configurable: true, value: 54 }), sw);
  /** Pointer events at a given time (ms), so the thumb's speed is known. */
  const at = (sw: HTMLElement, type: "pointerDown" | "pointerMove" | "pointerUp", x: number, t: number) => {
    const ev = createEvent[type](sw, { pointerId: 1, button: 0, clientX: x });
    Object.defineProperty(ev, "timeStamp", { value: t });
    fireEvent(sw, ev);
  };
  const release = (sw: HTMLElement, x: number, t: number) => {
    at(sw, "pointerUp", x, t);
    fireEvent.click(sw);
  };
  const ctx = () => FakeAudioContext.instances[0];
  /** A tink's pitch at place `p`: the toggle tones' range (440–860Hz) an octave up. */
  const hz = (p: number) => 880 * Math.pow(860 / 440, p);
  /** A steady drag from `from` to `to` px, a move every 16ms, `px` per move. */
  const steady = (sw: HTMLElement, from: number, to: number, px: number, t0 = 0) => {
    let t = t0;
    at(sw, "pointerDown", from, t);
    const dir = Math.sign(to - from);
    for (let x = from + dir * px; dir * (to - x) >= 0; x += dir * px) at(sw, "pointerMove", x, (t += 16));
    return t;
  };

  it("is off by default: a drag plays nothing (and with soundEnabled alone, only the toggle's sound)", () => {
    const { rerender } = render(<Switch variant={variant} aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    release(sw, 54, steady(sw, 0, 54, 6) + 16);
    expect(FakeAudioContext.instances).toHaveLength(0);
    rerender(<Switch variant={variant} soundEnabled aria-label="s" />);
    release(sw, 0, steady(sw, 54, 0, 6, 1000) + 16);
    expect(ctx().detents).toEqual([]);
    expect(ctx().directions).toEqual(["off"]);
  });

  it("dragSoundEnabled alone: readied on the press, a detent at each step crossed, pitched by place; no toggle sound", () => {
    render(<Switch variant={variant} dragSoundEnabled aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    expect(sw.hasAttribute("data-liquid-drag-sound")).toBe(true);
    expect(sw.hasAttribute("data-liquid-sound")).toBe(false);
    expect(FakeAudioContext.instances).toHaveLength(0); // lazy
    at(sw, "pointerDown", 0, 0);
    expect(FakeAudioContext.instances).toHaveLength(1); // ready, within the press
    at(sw, "pointerMove", 4, 16); // under the 8px drag start: not a drag
    expect(ctx().detents).toEqual([]);
    // a steady drag across, 6.75px (one step) per 16ms move: every step from 2 to 8 sounds once, rising
    for (let i = 2; i <= 8; i++) at(sw, "pointerMove", i * 6.75, 16 + (i - 1) * 16);
    expect(ctx().detents.map(Math.round)).toEqual([2, 3, 4, 5, 6, 7, 8].map((s) => Math.round(hz(s / 8))));
    release(sw, 54, 200);
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(ctx().directions).toEqual([]); // soundEnabled is off: no toggle sound
    // and back: the same steps, falling
    const before = ctx().detents.length;
    release(sw, 0, steady(sw, 54, 0, 6.75, 1000) + 16);
    const back = ctx().detents.slice(before);
    expect(back[0]).toBeGreaterThan(back.at(-1)!);
  });

  it("at most one detent per move, louder as the thumb moves faster, none when it barely moves or stops at an end", () => {
    render(<Switch variant={variant} dragSoundEnabled soundVolume={1} aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    at(sw, "pointerDown", 0, 0);
    at(sw, "pointerMove", 10, 16); // the drag starts; 10px = step 1 (from step 0)
    at(sw, "pointerMove", 14, 4016); // step 2, barely moving (4px in 4s): too slow to sound
    at(sw, "pointerMove", 20, 4116); // step 3, at a walk (6px in 100ms)
    at(sw, "pointerMove", 48, 4132); // a jump of 4 steps (to 7) in one move, fast: one detent
    at(sw, "pointerMove", 90, 4148); // to the end (step 8)
    at(sw, "pointerMove", 140, 4164); // past it: the thumb stays at the end, nothing more
    const levels = ctx().detentLevels;
    expect(ctx().detents.map((f) => Math.round(f))).toEqual([1, 3, 7, 8].map((s) => Math.round(hz(s / 8))));
    const [, walk, jump] = levels;
    expect(jump).toBeGreaterThan(walk);
    expect(Math.max(...levels)).toBeLessThanOrEqual(1);
  });

  it("each detent is a glass tink: its tone, a glass's ring above it (2.76×, 5.4×), and a touch of the toggle's tap", () => {
    render(<Switch variant={variant} dragSoundEnabled soundVolume={1} aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    at(sw, "pointerDown", 0, 0);
    at(sw, "pointerMove", 10, 16); // the drag starts: step 1
    const c = ctx();
    const pitch = hz(1 / 8);
    // three partials, each holding its pitch, each with its own envelope: the tone loudest and longest
    expect(c.oscillators.map((o) => o.frequency.calls)).toEqual([[["set", pitch]], [["set", pitch * 2.76]], [["set", pitch * 5.4]]]);
    const envs = c.gains.slice(1, 4).map((g) => g.gain.calls);
    expect(envs.map((e) => e[1][1])).toEqual([0.2, 0.064, 0.02]);
    envs.forEach((e) => expect(e.at(-1)).toEqual(["ramp", 0.0001]));
    // the tap: one noise burst through a band-pass colored between OFF's tap (3kHz) and ON's (4.2kHz)
    expect(c.sources).toHaveLength(1);
    const [tapFilter] = c.filters;
    expect(tapFilter.type).toBe("bandpass");
    expect(tapFilter.frequency.calls[0][1]).toBeCloseTo(3000 * Math.pow(4200 / 3000, 1 / 8));
    // and the far end: higher, brighter
    at(sw, "pointerMove", 54, 32);
    expect(c.detents.at(-1)).toBeCloseTo(1720);
    expect(c.filters.at(-1)!.frequency.calls[0][1]).toBeCloseTo(4200);
    expect(Math.max(...c.detentLevels)).toBeLessThanOrEqual(1);
  });

  it("stops with the press (release, cancel, release away, unmount); each tink ends by itself and is freed", () => {
    const { unmount } = render(<Switch variant={variant} dragSoundEnabled soundVolume={0.6} aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    steady(sw, 0, 30, 7);
    fireEvent.pointerCancel(sw, { pointerId: 1 }); // cancelled
    const afterCancel = ctx().detents.length;
    expect(afterCancel).toBeGreaterThan(0);
    at(sw, "pointerMove", 50, 200); // a move after the press ended: nothing
    expect(ctx().detents.length).toBe(afterCancel);
    steady(sw, 0, 30, 7, 300);
    fireEvent.pointerUp(window, { pointerId: 1, button: 0 }); // released away from the switch
    at(sw, "pointerMove", 50, 500);
    const afterAway = ctx().detents.length;
    steady(sw, 0, 30, 7, 600); // mid-drag...
    const c = ctx();
    unmount(); // ...unmounted: the context closes with the last user
    expect(c.closed).toBe(1);
    expect(c.detents.length).toBeGreaterThan(afterAway);
    // every detent: one output at the volume × speed, never more than the volume
    c.detentLevels.forEach((l) => expect(l).toBeLessThanOrEqual(0.6));
    // a tink's nodes are freed when its tone (the longest) ends: out, 3 partials and their envelopes, the tap's 3
    const tone = c.oscillators.find((o) => o.frequency.calls.length === 1)!;
    expect(tone.onended).toBeTypeOf("function");
    const before = c.disconnected;
    tone.onended?.();
    expect(c.disconnected - before).toBe(10);
    expect(FakeAudioContext.instances).toHaveLength(1); // one context for every drag
  });

  it("soundVolume scales the detents too; 0 plays nothing and the drag works as usual", () => {
    render(
      <>
        <Switch variant={variant} dragSoundEnabled soundVolume={0.25} aria-label="quiet" />
        <Switch variant={variant} dragSoundEnabled soundVolume={1} aria-label="full" />
        <Switch variant={variant} dragSoundEnabled soundVolume={0} aria-label="muted" />
      </>,
    );
    const levels: number[][] = [];
    for (const name of ["quiet", "full", "muted"]) {
      const sw = sized(screen.getByRole("switch", { name }));
      const before = ctx()?.detentLevels.length ?? 0;
      release(sw, 54, steady(sw, 0, 54, 6.75) + 16);
      expect(sw.getAttribute("data-state")).toBe("checked");
      levels.push(ctx()?.detentLevels.slice(before) ?? []);
    }
    expect(levels[0].length).toBe(levels[1].length);
    levels[0].forEach((l, i) => expect(l).toBeCloseTo(levels[1][i] * 0.25));
    expect(levels[2]).toEqual([]);
  });

  it("with both sounds on: a click plays the toggle only; a drag across plays detents, then the toggle once", () => {
    render(<Switch variant={variant} soundEnabled dragSoundEnabled aria-label="s" />);
    const sw = sized(screen.getByRole("switch", { name: "s" }));
    at(sw, "pointerDown", 10, 0);
    release(sw, 10, 60); // a click
    expect(ctx().directions).toEqual(["on"]);
    expect(ctx().detents).toEqual([]);
    const t = steady(sw, 54, 0, 6.75, 200);
    expect(ctx().directions).toEqual(["on"]); // nothing from the toggle while dragging
    expect(ctx().detents.length).toBeGreaterThan(3);
    release(sw, 0, t + 16);
    expect(ctx().directions).toEqual(["on", "off"]);
  });

  it("changes nothing in the drag itself: the same attributes and styles with or without it, at every step", () => {
    render(
      <>
        <Switch variant={variant} dragSoundEnabled soundEnabled aria-label="with" />
        <Switch variant={variant} aria-label="without" />
      </>,
    );
    const steps = ["with", "without"].map((name) => {
      const sw = sized(screen.getByRole("switch", { name }));
      const snap = () => [
        Object.fromEntries([...sw.attributes].filter((a) => !["data-liquid-sound", "data-liquid-drag-sound", "data-liquid-sound-style", "aria-label", "style"].includes(a.name)).map((a) => [a.name, a.value])),
        sw.getAttribute("style")?.replace(/liquid-goo-[^)]*/g, "liquid-goo-ID"),
      ];
      const out = [];
      at(sw, "pointerDown", 0, 0);
      out.push(snap());
      at(sw, "pointerMove", 20, 16);
      out.push(snap());
      release(sw, 20, 32);
      out.push(snap());
      return out;
    });
    expect(steps[0]).toEqual(steps[1]);
  });

  describe('soundStyle="soft"', () => {
    const softHz = (p: number) => 557 * Math.pow(655 / 557, p);

    it("a toggle plays one soft tap: a quick pitch drop to 655Hz (ON) or 557Hz (OFF), then a fade, at the volume", () => {
      render(<Switch variant={variant} soundEnabled soundStyle="soft" soundVolume={0.5} aria-label="s" />);
      const sw = sized(screen.getByRole("switch", { name: "s" }));
      expect(sw.getAttribute("data-liquid-sound-style")).toBe("soft");
      at(sw, "pointerDown", 10, 0);
      release(sw, 10, 60);
      expect(sw.getAttribute("data-state")).toBe("checked");
      const c = ctx();
      expect(c.softs).toEqual([{ hz: 655, level: 0.5, peak: 0.7 }]);
      // the pop: from 1800Hz, past 830Hz, down to its pitch
      const [start, mid, end] = c.oscillators[0].frequency.calls;
      expect(start).toEqual(["set", 1800]);
      expect(mid[0]).toBe("ramp");
      expect(mid[1]).toBeCloseTo(830);
      expect(end).toEqual(["ramp", 655]);
      // the envelope: from silence, a linear attack to its peak, down to 27% of it, then gone
      const env = c.gains[1].gain.calls;
      expect(env.map(([kind]) => kind)).toEqual(["set", "linear", "ramp", "ramp"]);
      expect(env[0][1]).toBe(0);
      expect(env[2][1]).toBeCloseTo(0.7 * 0.27);
      expect(env[3]).toEqual(["ramp", 0.0001]);
      fireEvent.keyDown(sw, { key: " " });
      fireEvent.click(sw); // a key press
      expect(sw.getAttribute("data-state")).toBe("unchecked");
      expect(c.softs.map((k) => Math.round(k.hz))).toEqual([655, 557]);
      // nothing of the other styles
      expect(c.directions).toEqual([]);
      expect(c.clicks).toEqual([]);
      expect(c.detents).toEqual([]);
      expect(c.filters).toHaveLength(0);
      // each tap's nodes are freed when it ends
      const freed = c.disconnected;
      c.oscillators[0].onended?.();
      expect(c.disconnected - freed).toBe(3);
    });

    it("a drag plays a quieter miniature tap at each detent, pitched by place; then one tap on release", () => {
      render(<Switch variant={variant} soundEnabled dragSoundEnabled soundStyle="soft" soundVolume={1} aria-label="s" />);
      const sw = sized(screen.getByRole("switch", { name: "s" }));
      const t = steady(sw, 0, 54, 6.75);
      const c = ctx();
      const detents = c.softs;
      expect(detents.map((k) => Math.round(k.hz))).toEqual([2, 3, 4, 5, 6, 7, 8].map((s) => Math.round(softHz(s / 8)))); // the drag starts past 8px
      detents.forEach((k) => expect(k.peak).toBe(0.45)); // the miniature: quieter than the toggle's tap
      // the miniature fades out within 30ms (the toggle's tap takes 110ms)
      expect(c.gains[1].gain.calls.at(-1)).toEqual(["ramp", 0.0001]);
      expect(c.directions).toEqual([]); // nothing from the toggle while dragging
      release(sw, 54, t + 16);
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(c.softs).toHaveLength(8);
      expect(c.softs.at(-1)).toEqual({ hz: 655, level: 1, peak: 0.7 });
      // and back: falling, ending on OFF's tap
      const before = c.softs.length;
      release(sw, 0, steady(sw, 54, 0, 6.75, 1000) + 16);
      const back = c.softs.slice(before).map((k) => k.hz);
      expect(back[0]).toBeGreaterThan(back.at(-2)!);
      expect(back.at(-1)).toBe(557);
    });

    it("keeps the drag sound's rules: speed-scaled, one per move, soundVolume", () => {
      render(
        <>
          <Switch variant={variant} dragSoundEnabled soundStyle="soft" soundVolume={0.25} aria-label="quiet" />
          <Switch variant={variant} dragSoundEnabled soundStyle="soft" soundVolume={1} aria-label="full" />
        </>,
      );
      const levels: number[][] = [];
      for (const name of ["quiet", "full"]) {
        const sw = sized(screen.getByRole("switch", { name }));
        const before = ctx()?.softs.length ?? 0;
        release(sw, 54, steady(sw, 0, 54, 6.75) + 16);
        expect(sw.getAttribute("data-state")).toBe("checked");
        levels.push(ctx().softs.slice(before).map((k) => k.level));
      }
      expect(levels[0].length).toBe(levels[1].length);
      levels[0].forEach((l, i) => expect(l).toBeCloseTo(levels[1][i] * 0.25));
      const sw = sized(screen.getByRole("switch", { name: "full" }));
      const before = ctx().softs.length;
      at(sw, "pointerDown", 54, 5000);
      at(sw, "pointerMove", 40, 5016); // the drag starts (step 6)
      at(sw, "pointerMove", 36, 9016); // step 5, barely moving: silent
      at(sw, "pointerMove", 0, 9032); // to the off end in one fast move: one tap
      expect(ctx().softs.slice(before).map((k) => Math.round(k.hz))).toEqual([6, 0].map((s) => Math.round(softHz(s / 8))));
    });
  });

  describe('soundStyle="click"', () => {
    const clickHz = (p: number) => 1600 * Math.pow(2000 / 1600, p);

    it("plays the same steps as short clicks (one sine, no filter), around 1.8kHz rising toward on; no tinks", () => {
      render(<Switch variant={variant} dragSoundEnabled soundStyle="click" soundVolume={1} aria-label="s" />);
      const sw = sized(screen.getByRole("switch", { name: "s" }));
      expect(sw.getAttribute("data-liquid-sound-style")).toBe("click");
      const t = steady(sw, 0, 54, 6.75);
      const c = ctx();
      expect(c.clicks.map((k) => Math.round(k.hz))).toEqual([2, 3, 4, 5, 6, 7, 8].map((s) => Math.round(clickHz(s / 8)))); // the drag starts past 8px
      expect(c.oscillators).toHaveLength(7); // one oscillator per click: no octave
      expect(c.filters).toHaveLength(0);
      expect(c.detentLevels).toEqual([]); // no glass tinks
      // a click's envelope: from silence, a 1.2ms linear swell to its level, then gone ~4ms later
      const env = c.gains[1].gain.calls;
      expect(env.map(([kind]) => kind)).toEqual(["set", "linear", "ramp"]);
      expect(env[0][1]).toBe(0);
      c.clicks.forEach((k) => expect(k.level).toBeLessThanOrEqual(1));
      release(sw, 54, t + 16);
      expect(sw.getAttribute("data-state")).toBe("checked");
      // and back: falling
      const before = c.clicks.length;
      release(sw, 0, steady(sw, 54, 0, 6.75, 1000) + 16);
      const back = c.clicks.slice(before).map((k) => k.hz);
      expect(back[0]).toBeGreaterThan(back.at(-1)!);
    });

    it("keeps the drag sound's rules: speed-scaled, one per move, soundVolume, each click freed when it ends", () => {
      render(
        <>
          <Switch variant={variant} dragSoundEnabled soundStyle="click" soundVolume={0.25} aria-label="quiet" />
          <Switch variant={variant} dragSoundEnabled soundStyle="click" soundVolume={1} aria-label="full" />
        </>,
      );
      const levels: number[][] = [];
      for (const name of ["quiet", "full"]) {
        const sw = sized(screen.getByRole("switch", { name }));
        const before = ctx()?.clicks.length ?? 0;
        release(sw, 54, steady(sw, 0, 54, 6.75) + 16);
        levels.push(ctx().clicks.slice(before).map((k) => k.level));
      }
      expect(levels[0].length).toBe(levels[1].length);
      levels[0].forEach((l, i) => expect(l).toBeCloseTo(levels[1][i] * 0.25));
      const sw = sized(screen.getByRole("switch", { name: "full" }));
      const before = ctx().clicks.length;
      at(sw, "pointerDown", 54, 5000);
      at(sw, "pointerMove", 40, 5016); // the drag starts (step 6)
      at(sw, "pointerMove", 36, 9016); // step 5, barely moving: silent
      at(sw, "pointerMove", 0, 9032); // to the off end in one fast move: one click
      expect(ctx().clicks.slice(before).map((k) => Math.round(k.hz))).toEqual([6, 0].map((s) => Math.round(clickHz(s / 8))));
      const c = ctx();
      const freed = c.disconnected;
      c.oscillators[0].onended?.();
      expect(c.disconnected - freed).toBe(3);
    });

    it("a toggle plays one click: 2kHz to ON, 1.6kHz to OFF, at the volume; no glide, and no drag clicks", () => {
      render(<Switch variant={variant} soundEnabled soundStyle="click" soundVolume={0.5} aria-label="s" />);
      const sw = sized(screen.getByRole("switch", { name: "s" }));
      expect(sw.getAttribute("data-liquid-sound-style")).toBe("click");
      at(sw, "pointerDown", 10, 0);
      release(sw, 10, 60);
      expect(sw.getAttribute("data-state")).toBe("checked");
      expect(ctx().clicks).toEqual([{ hz: 2000, level: 0.5 }]);
      fireEvent.keyDown(sw, { key: " " });
      fireEvent.click(sw); // a key press
      expect(sw.getAttribute("data-state")).toBe("unchecked");
      expect(ctx().clicks).toEqual([
        { hz: 2000, level: 0.5 },
        { hz: 1600, level: 0.5 },
      ]);
      expect(ctx().directions).toEqual([]); // not the glass glide
      expect(ctx().filters).toHaveLength(0);
      // a drag across: no ticks on the way (dragSoundEnabled is off), one click on release
      release(sw, 54, steady(sw, 0, 54, 6.75, 1000) + 16);
      expect(ctx().clicks.map((k) => k.hz)).toEqual([2000, 1600, 2000]);
    });

    it("with both sounds: a drag ticks at its detents, then clicks once on release, louder than a slow tick", () => {
      render(<Switch variant={variant} soundEnabled dragSoundEnabled soundStyle="click" soundVolume={1} aria-label="s" />);
      const sw = sized(screen.getByRole("switch", { name: "s" }));
      release(sw, 54, steady(sw, 0, 54, 6.75) + 16);
      const clicks = ctx().clicks;
      expect(clicks).toHaveLength(8); // 7 detents (steps 2…8), then the toggle
      expect(clicks.at(-1)).toEqual({ hz: 2000, level: 1 });
      expect(ctx().directions).toEqual([]);
    });

    it("has no effect without a sound on, and the default style is glass", () => {
      render(
        <>
          <Switch variant={variant} soundStyle="click" aria-label="off" />
          <Switch variant={variant} dragSoundEnabled aria-label="default" />
        </>,
      );
      const off = sized(screen.getByRole("switch", { name: "off" }));
      expect(off.hasAttribute("data-liquid-sound-style")).toBe(false);
      release(off, 54, steady(off, 0, 54, 6.75) + 16);
      expect(FakeAudioContext.instances).toHaveLength(0);
      const def = sized(screen.getByRole("switch", { name: "default" }));
      expect(def.getAttribute("data-liquid-sound-style")).toBe("glass");
      steady(def, 0, 54, 6.75, 1000);
      expect(ctx().clicks).toEqual([]);
      expect(ctx().detents.length).toBeGreaterThan(0);
    });
  });
});

/** The native core (src/switch-root.tsx) that replaced Radix UI's Switch: same behavior, through the public API. */
describe.each(VARIANTS)("Native core (variant=%s)", (variant) => {
  const box = (form: HTMLFormElement) => form.querySelector<HTMLInputElement>('input[type="checkbox"]');
  const entries = (form: HTMLFormElement) => [...new FormData(form).entries()];

  it("renders a <button type=button role=switch> with aria-checked, aria-required, data-state and data-disabled", () => {
    const { rerender } = render(<Switch variant={variant} aria-label="a" />);
    const sw = screen.getByRole("switch", { name: "a" });
    const thumb = sw.querySelector(".mm-liquid-thumb")!;
    expect(sw.tagName).toBe("BUTTON");
    expect(sw.getAttribute("type")).toBe("button");
    expect(sw.getAttribute("aria-checked")).toBe("false");
    expect(sw.hasAttribute("aria-required")).toBe(false);
    expect(sw.getAttribute("value")).toBe("on");
    expect([sw.getAttribute("data-state"), thumb.getAttribute("data-state")]).toEqual(["unchecked", "unchecked"]);
    expect(thumb.tagName).toBe("SPAN");
    expect(sw.hasAttribute("data-disabled") || thumb.hasAttribute("data-disabled")).toBe(false);
    rerender(<Switch variant={variant} aria-label="a" checked required disabled />);
    expect(sw.getAttribute("aria-checked")).toBe("true");
    expect(sw.getAttribute("aria-required")).toBe("true");
    expect([sw.getAttribute("data-state"), thumb.getAttribute("data-state")]).toEqual(["checked", "checked"]);
    expect([sw.getAttribute("data-disabled"), thumb.getAttribute("data-disabled")]).toEqual(["", ""]);
    expect((sw as HTMLButtonElement).disabled).toBe(true);
  });

  it("uncontrolled: starts at defaultChecked and reports each change once it is committed", () => {
    const seen: [boolean, string | null][] = [];
    render(
      <Switch
        variant={variant}
        defaultChecked
        aria-label="u"
        onCheckedChange={(v) => seen.push([v, screen.getByRole("switch", { name: "u" }).getAttribute("data-state")])}
      />,
    );
    const sw = screen.getByRole("switch", { name: "u" });
    expect(sw.getAttribute("data-state")).toBe("checked");
    fireEvent.click(sw);
    fireEvent.click(sw);
    // Called after the change rendered, as Radix's uncontrolled state did.
    expect(seen).toEqual([
      [false, "unchecked"],
      [true, "checked"],
    ]);
  });

  it("controlled: asks synchronously in the click, follows only the checked prop, never re-reports it", () => {
    const seen: [boolean, string | null][] = [];
    const ask = (v: boolean) => seen.push([v, screen.getByRole("switch", { name: "c" }).getAttribute("data-state")]);
    const { rerender } = render(<Switch variant={variant} checked={false} onCheckedChange={ask} aria-label="c" />);
    const sw = screen.getByRole("switch", { name: "c" });
    fireEvent.click(sw);
    expect(seen).toEqual([[true, "unchecked"]]); // asked before any render: the parent decides
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    rerender(<Switch variant={variant} checked onCheckedChange={ask} aria-label="c" />);
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(seen).toHaveLength(1); // a prop change is not a toggle
    fireEvent.click(sw);
    expect(seen.at(-1)).toEqual([false, "checked"]);
  });

  it("an onClick that calls preventDefault() stops the toggle; one that does not lets it happen", () => {
    const onCheckedChange = vi.fn();
    const { rerender } = render(
      <Switch variant={variant} aria-label="p" onCheckedChange={onCheckedChange} onClick={(e) => e.preventDefault()} />,
    );
    const sw = screen.getByRole("switch", { name: "p" });
    fireEvent.click(sw);
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    expect(onCheckedChange).not.toHaveBeenCalled();
    const onClick = vi.fn();
    rerender(<Switch variant={variant} aria-label="p" onCheckedChange={onCheckedChange} onClick={onClick} />);
    fireEvent.click(sw);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onCheckedChange).toHaveBeenCalledWith(true);
  });

  it("keyboard: focusable with Tab, toggled by Space and Enter", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch variant={variant} aria-label="k" onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "k" });
    await user.tab();
    expect(document.activeElement).toBe(sw);
    await user.keyboard(" ");
    expect(sw.getAttribute("data-state")).toBe("checked");
    await user.keyboard("{Enter}");
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    expect(onCheckedChange.mock.calls).toEqual([[true], [false]]);
  });

  it("disabled: not focusable, and neither clicks nor keys toggle it", async () => {
    const user = userEvent.setup();
    const onCheckedChange = vi.fn();
    render(<Switch variant={variant} disabled aria-label="d" onCheckedChange={onCheckedChange} />);
    const sw = screen.getByRole("switch", { name: "d" });
    await user.tab();
    expect(document.activeElement).not.toBe(sw);
    await user.click(sw);
    fireEvent.click(sw);
    sw.focus();
    await user.keyboard(" {Enter}");
    expect(sw.getAttribute("data-state")).toBe("unchecked");
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("forwards ref (object and callback) to the <button>, and clears a callback ref on unmount", () => {
    const objectRef = React.createRef<HTMLButtonElement>();
    const calls: (HTMLButtonElement | null)[] = [];
    const { unmount } = render(
      <>
        <Switch variant={variant} ref={objectRef} aria-label="o" />
        <Switch variant={variant} ref={(el) => void calls.push(el)} aria-label="f" />
      </>,
    );
    expect(objectRef.current).toBe(screen.getByRole("switch", { name: "o" }));
    expect(calls).toEqual([screen.getByRole("switch", { name: "f" })]);
    unmount();
    expect(objectRef.current).toBeNull();
    expect(calls.at(-1)).toBeNull();
  });

  it("outside a form: no hidden checkbox", () => {
    const { container } = render(<Switch variant={variant} name="n" aria-label="x" />);
    expect(container.querySelector("input")).toBeNull();
  });

  it("in a form: a hidden checkbox with name, value, required, disabled and form, out of the tab order and a11y tree", () => {
    render(
      <form aria-label="f">
        <Switch variant={variant} name="alerts" value="yes" required disabled aria-label="x" />
      </form>,
    );
    const input = box(screen.getByRole("form", { name: "f" }))!;
    const sw = screen.getByRole("switch", { name: "x" });
    expect(input).not.toBeNull();
    expect(sw.nextElementSibling).toBe(input); // right after the button, as with Radix
    expect([input.name, input.value, input.required, input.disabled]).toEqual(["alerts", "yes", true, true]);
    expect(input.getAttribute("aria-hidden")).toBe("true");
    expect(input.tabIndex).toBe(-1);
    expect([input.style.position, input.style.opacity, input.style.pointerEvents]).toEqual(["absolute", "0", "none"]);
    expect(sw.hasAttribute("name")).toBe(false); // the button itself never submits
  });

  it("submits like a checkbox: name=value when on (default value 'on'), nothing when off", () => {
    render(
      <form aria-label="f">
        <Switch variant={variant} name="a" aria-label="a" />
        <Switch variant={variant} name="b" value="1" defaultChecked aria-label="b" />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    expect(entries(form)).toEqual([["b", "1"]]);
    fireEvent.click(screen.getByRole("switch", { name: "a" }));
    fireEvent.click(screen.getByRole("switch", { name: "b" }));
    expect(entries(form)).toEqual([["a", "on"]]);
  });

  it("required: the form is invalid until the switch is on", () => {
    render(
      <form aria-label="f">
        <Switch variant={variant} name="terms" required aria-label="t" />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    expect(form.checkValidity()).toBe(false);
    fireEvent.click(screen.getByRole("switch", { name: "t" }));
    expect(form.checkValidity()).toBe(true);
  });

  it("form='id' joins a form it is not inside", () => {
    render(
      <>
        <form id="outside" aria-label="f" />
        <Switch variant={variant} form="outside" name="n" defaultChecked aria-label="x" />
      </>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    expect(entries(form)).toEqual([["n", "on"]]);
  });

  it("form reset restores the mounted state (uncontrolled), reporting the change", () => {
    const onCheckedChange = vi.fn();
    render(
      <form aria-label="f">
        <Switch variant={variant} name="n" defaultChecked aria-label="x" onCheckedChange={onCheckedChange} />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    const sw = screen.getByRole("switch", { name: "x" });
    fireEvent.click(sw);
    expect(entries(form)).toEqual([]);
    fireEvent.reset(form);
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(box(form)!.checked).toBe(true);
    expect(entries(form)).toEqual([["n", "on"]]);
    expect(onCheckedChange.mock.calls).toEqual([[false], [true]]);
  });

  it("form reset asks a controlled parent for the mounted state", () => {
    function Controlled() {
      const [on, setOn] = React.useState(false);
      return (
        <form aria-label="f">
          <Switch variant={variant} name="n" checked={on} onCheckedChange={setOn} aria-label="x" />
        </form>
      );
    }
    render(<Controlled />);
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    fireEvent.click(screen.getByRole("switch", { name: "x" }));
    expect(entries(form)).toEqual([["n", "on"]]);
    fireEvent.reset(form);
    expect(screen.getByRole("switch", { name: "x" }).getAttribute("data-state")).toBe("unchecked");
    expect(entries(form)).toEqual([]);
  });

  it("each toggle fires one click, input and change on the checkbox, and React's onChange on the form once", () => {
    const reactChange = vi.fn();
    const reactClick = vi.fn();
    render(
      <form aria-label="f" onChange={(e) => reactChange((e.target as EventTarget as HTMLInputElement).checked)} onClick={reactClick}>
        <Switch variant={variant} name="n" aria-label="x" />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    const native: string[] = [];
    for (const type of ["input", "change"]) form.addEventListener(type, (e) => native.push(`${type}:${(e.target as HTMLInputElement).checked}`));
    const sw = screen.getByRole("switch", { name: "x" });
    fireEvent.click(sw);
    fireEvent.click(sw);
    expect(native).toEqual(["input:true", "change:true", "input:false", "change:false"]);
    expect(reactChange.mock.calls).toEqual([[true], [false]]);
    // The form's onClick sees the checkbox's click, not the button's as well.
    expect(reactClick).toHaveBeenCalledTimes(2);
    expect(reactClick.mock.calls.every(([e]) => (e.target as HTMLElement).tagName === "INPUT")).toBe(true);
  });

  it("a parent's change of checked fires input and change, but no click reaches React ancestors", () => {
    const reactClick = vi.fn();
    const { rerender } = render(
      <form aria-label="f" onClick={reactClick}>
        <Switch variant={variant} name="n" checked={false} aria-label="x" />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    const native: string[] = [];
    form.addEventListener("change", () => native.push("change"));
    rerender(
      <form aria-label="f" onClick={reactClick}>
        <Switch variant={variant} name="n" checked aria-label="x" />
      </form>,
    );
    expect(native).toEqual(["change"]);
    expect(reactClick).not.toHaveBeenCalled();
    expect(entries(form)).toEqual([["n", "on"]]);
  });

  it("an onClick that stops propagation keeps the checkbox's click from bubbling to the form too", () => {
    const reactClick = vi.fn();
    render(
      <form aria-label="f" onClick={reactClick}>
        <Switch variant={variant} name="n" aria-label="x" onClick={(e) => e.stopPropagation()} />
      </form>,
    );
    fireEvent.click(screen.getByRole("switch", { name: "x" }));
    expect(screen.getByRole("switch", { name: "x" }).getAttribute("data-state")).toBe("checked");
    expect(reactClick).not.toHaveBeenCalled();
  });

  it("rapid clicks in a form: state, checkbox, form data and events stay in step", () => {
    const onCheckedChange = vi.fn();
    render(
      <form aria-label="f">
        <Switch variant={variant} interactionMode="liquid" name="n" aria-label="x" onCheckedChange={onCheckedChange} />
      </form>,
    );
    const form = screen.getByRole("form", { name: "f" }) as HTMLFormElement;
    let changes = 0;
    form.addEventListener("change", () => changes++);
    const sw = screen.getByRole("switch", { name: "x" });
    for (let i = 0; i < 11; i++) {
      fireEvent.pointerDown(sw, { pointerId: 1, button: 0 });
      fireEvent.pointerUp(sw, { pointerId: 1, button: 0 });
      fireEvent.click(sw);
    }
    expect(sw.getAttribute("data-state")).toBe("checked");
    expect(box(form)!.checked).toBe(true);
    expect(entries(form)).toEqual([["n", "on"]]);
    expect(changes).toBe(11);
    expect(onCheckedChange.mock.calls.map(([v]) => v)).toEqual(Array.from({ length: 11 }, (_, i) => i % 2 === 0));
  });

  describe("sound timing", () => {
    const original = (window as { AudioContext?: unknown }).AudioContext;
    beforeEach(() => {
      FakeAudioContext.instances = [];
      FakeAudioContext.startSuspended = false;
      (window as { AudioContext?: unknown }).AudioContext = FakeAudioContext;
    });
    afterEach(() => {
      cleanup();
      (window as { AudioContext?: unknown }).AudioContext = original;
    });
    const sounds = () => FakeAudioContext.instances.flatMap((c) => c.directions);

    it("uncontrolled: onCheckedChange and then the sound, once each, by the time the click is handled", () => {
      const log: string[] = [];
      render(<Switch variant={variant} soundEnabled aria-label="s" onCheckedChange={(v) => log.push(`change:${v}:${sounds().length}`)} />);
      const sw = screen.getByRole("switch", { name: "s" });
      fireEvent.click(sw);
      expect(log).toEqual(["change:true:0"]);
      expect(sounds()).toEqual(["on"]);
      fireEvent.click(sw);
      expect(log).toEqual(["change:true:0", "change:false:1"]);
      expect(sounds()).toEqual(["on", "off"]);
    });

    it("controlled in a form: the sound waits for the parent, and a reset sounds like any change", () => {
      function Controlled() {
        const [on, setOn] = React.useState(false);
        return (
          <form aria-label="f">
            <Switch variant={variant} soundEnabled name="n" checked={on} onCheckedChange={setOn} aria-label="s" />
          </form>
        );
      }
      render(<Controlled />);
      fireEvent.click(screen.getByRole("switch", { name: "s" }));
      expect(sounds()).toEqual(["on"]);
      fireEvent.reset(screen.getByRole("form", { name: "f" }));
      expect(sounds()).toEqual(["on", "off"]);
    });
  });
});

describe.each(VARIANTS)("bounceStrength (variant=%s)", (variant) => {
  const css = readFileSync(join(__dirname, "styles.css"), "utf8");
  const sheetCurve = /--liquid-bounce:\s*(linear\([^;]*\));/.exec(css)![1];
  const curve = (sw: HTMLElement) => sw.style.getPropertyValue("--liquid-bounce");
  /** The curve's output values, in order (its stops without their positions). */
  const outputs = (c: string) => c.slice(7, -1).split(",").map((stop) => Number(stop.trim().split(" ")[0]));

  it("leaves the stylesheet's curve alone by default, at 1, and for values that are not finite numbers", () => {
    render(
      <>
        <Switch variant={variant} bounce aria-label="a" />
        <Switch variant={variant} bounce bounceStrength={1} aria-label="b" />
        <Switch variant={variant} bounce bounceStrength={Number.NaN} aria-label="c" />
        <Switch variant={variant} bounce bounceStrength={Infinity} aria-label="d" />
      </>,
    );
    for (const name of ["a", "b", "c", "d"]) expect(curve(screen.getByRole("switch", { name }))).toBe("");
  });

  it("scales the spring-back dips, keeps the rise, the timing and the end, and never passes the end", () => {
    render(
      <>
        <Switch variant={variant} bounce bounceStrength={2} aria-label="strong" />
        <Switch variant={variant} bounce bounceStrength={0.5} aria-label="weak" />
        <Switch variant={variant} bounce bounceStrength={0} aria-label="none" />
      </>,
    );
    const base = outputs(sheetCurve);
    const strong = curve(screen.getByRole("switch", { name: "strong" }));
    const weak = curve(screen.getByRole("switch", { name: "weak" }));
    const none = curve(screen.getByRole("switch", { name: "none" }));
    // Same stops at the same positions as the stylesheet's curve.
    const positions = (c: string) => c.replace(/(^|, |\()-?[\d.]+( |,|\))/g, "$1$2");
    for (const c of [strong, weak, none]) expect(positions(c)).toBe(positions(sheetCurve));
    // Each dip's depth (1 - value) scales with the strength; the rise to the end is unchanged.
    const depth = (c: string) => outputs(c).map((v) => +(1 - v).toFixed(4));
    const baseDepth = depth(sheetCurve);
    const dips = baseDepth.map((d, i) => (i > 5 && d > 0 ? i : -1)).filter((i) => i >= 0);
    expect(dips).toHaveLength(3);
    for (const i of dips) {
      expect(depth(strong)[i]).toBeCloseTo(baseDepth[i] * 2, 4);
      expect(depth(weak)[i]).toBeCloseTo(baseDepth[i] * 0.5, 4);
      expect(depth(none)[i]).toBe(0);
    }
    for (const c of [strong, weak, none]) {
      expect(outputs(c).slice(0, 6)).toEqual(base.slice(0, 6));
      expect(outputs(c).at(-1)).toBe(1);
      expect(Math.max(...outputs(c))).toBe(1); // never past the end
    }
  });

  it("is clamped to 0…4, still inside the track at the strongest", () => {
    render(
      <>
        <Switch variant={variant} bounce bounceStrength={100} aria-label="max" />
        <Switch variant={variant} bounce bounceStrength={4} aria-label="four" />
        <Switch variant={variant} bounce bounceStrength={-3} aria-label="min" />
        <Switch variant={variant} bounce bounceStrength={0} aria-label="zero" />
      </>,
    );
    const c = (name: string) => curve(screen.getByRole("switch", { name }));
    expect(c("max")).toBe(c("four"));
    expect(c("min")).toBe(c("zero"));
    expect(Math.min(...outputs(c("four")).slice(6))).toBeGreaterThan(0.5);
  });

  it("changes neither data-liquid-bounce nor anything but the curve; a style prop's --liquid-bounce wins", () => {
    render(
      <>
        <Switch variant={variant} bounce aria-label="plain" />
        <Switch variant={variant} bounce bounceStrength={3} aria-label="strong" />
        <Switch variant={variant} bounce bounceStrength={3} style={{ "--liquid-bounce": "ease" } as React.CSSProperties} aria-label="styled" />
        <Switch variant={variant} bounceStrength={3} aria-label="off" />
      </>,
    );
    const plain = screen.getByRole("switch", { name: "plain" });
    const strong = screen.getByRole("switch", { name: "strong" });
    const vars = (el: HTMLElement) => [...el.style].filter((n) => n !== "--liquid-bounce" && n !== "--liquid-goo");
    expect(vars(strong)).toEqual(vars(plain));
    expect(strong.getAttribute("data-liquid-bounce")).toBe("on");
    expect(screen.getByRole("switch", { name: "off" }).getAttribute("data-liquid-bounce")).toBe("off");
    expect(curve(screen.getByRole("switch", { name: "styled" }))).toBe("ease");
  });
});
