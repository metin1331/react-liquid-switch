"use client";

/**
 * The switch's accessible core: a native `<button role="switch">`, its thumb, and a hidden checkbox that makes it a
 * form field. This is what the Switch used Radix UI's Switch for; it keeps the same behavior and props (except Radix's
 * `asChild`), so nothing above it changed:
 *
 * - **State.** Controlled (`checked`) or uncontrolled (`defaultChecked`). Controlled, `onCheckedChange` is called
 *   synchronously in the click and the parent decides; uncontrolled, the state changes and `onCheckedChange` is called
 *   once it is committed (in an effect), with the new value. Never called for a value the switch already has.
 * - **Toggle.** A click toggles unless a handler called `preventDefault()`. Space and Enter work because the root is a
 *   real `<button>` (they click it); a disabled button gets no clicks.
 * - **Attributes.** `aria-checked`, `aria-required`, `data-state="checked|unchecked"`, `data-disabled` on the root;
 *   `data-state` and `data-disabled` on the thumb too.
 * - **Forms.** Inside a `<form>` (or with `form="id"`) a hidden checkbox follows the switch, so `name`, `value`
 *   (default "on"), `required`, `disabled` and `form` submit and validate as a checkbox would. On every change it is
 *   set and fires `click` (React's `onChange` on ancestors, as Radix did), then `input` and `change` (native
 *   listeners and form libraries). A form reset restores the checked state the switch was mounted with.
 *
 * Documented in SWITCH.md, section 7 ("Native core").
 */
import * as React from "react";

export type SwitchRootProps = Omit<React.ComponentPropsWithRef<"button">, "checked" | "defaultChecked"> & {
  /** Controlled state. */
  checked?: boolean;
  /** Uncontrolled initial state. Default false. */
  defaultChecked?: boolean;
  /** Required in its form: the hidden checkbox must be checked for the form to submit. */
  required?: boolean;
  /** Called with the new state when the switch toggles (or a form reset changes it). */
  onCheckedChange?(checked: boolean): void;
};

type State = { checked: boolean; disabled: boolean | undefined };
const SwitchStateContext = React.createContext<State>({ checked: false, disabled: undefined });
const toState = (checked: boolean) => (checked ? "checked" : "unchecked");

type Setter = (next: boolean | ((prev: boolean) => boolean)) => void;

/** Controlled/uncontrolled state with Radix's timing: controlled calls onChange now, uncontrolled once committed. */
function useCheckedState(
  prop: boolean | undefined,
  defaultProp: boolean,
  onChange: ((checked: boolean) => void) | undefined,
): [boolean, Setter] {
  const [own, setOwn] = React.useState(defaultProp);
  const onChangeRef = React.useRef(onChange);
  React.useInsertionEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);
  const reported = React.useRef(own);
  React.useEffect(() => {
    if (reported.current === own) return;
    reported.current = own;
    onChangeRef.current?.(own);
  }, [own]);
  const controlled = prop !== undefined;
  const value = controlled ? prop : own;
  const set = React.useCallback<Setter>(
    (next) => {
      if (!controlled) return setOwn(next);
      const v = typeof next === "function" ? next(prop) : next;
      if (v !== prop) onChangeRef.current?.(v);
    },
    [controlled, prop],
  );
  return [value, set];
}

/**
 * The element's border-box size, kept up to date (for laying the hidden checkbox over the switch). A ResizeObserver
 * reports it as soon as it observes (before the first paint) and on every resize; without one it stays unknown.
 */
function useSize(element: HTMLElement | null) {
  const [size, setSize] = React.useState<{ width: number; height: number }>();
  React.useLayoutEffect(() => {
    if (!element || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element, { box: "border-box" });
    return () => observer.disconnect();
  }, [element]);
  return size;
}

function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null): void | (() => void) {
  if (typeof ref === "function") return ref(value) as void | (() => void);
  if (ref) (ref as React.RefObject<T | null>).current = value;
}

type UserClick = { requested: boolean; stopped: boolean };

/** The switch root: `<button type="button" role="switch">`, plus the hidden checkbox when it is in a form. */
export function SwitchRoot({
  checked: checkedProp,
  defaultChecked,
  onCheckedChange,
  required,
  disabled,
  name,
  value = "on",
  form,
  onClick,
  ref,
  children,
  ...props
}: SwitchRootProps) {
  const [checked, setChecked] = useCheckedState(checkedProp, defaultChecked ?? false, onCheckedChange);
  const [control, setControl] = React.useState<HTMLButtonElement | null>(null);
  const [input, setInput] = React.useState<HTMLInputElement | null>(null);
  const [userClick, setUserClick] = React.useState<UserClick | null>(null);
  // Before mounting (and server-side) assume a form, so the checkbox is in the HTML; then render it only in one.
  const inForm = control ? !!form || !!control.closest("form") : true;

  const refCallback = React.useCallback(
    (node: HTMLButtonElement | null) => {
      setControl(node);
      const cleanup = assignRef(ref, node);
      return () => {
        setControl(null);
        if (typeof cleanup === "function") cleanup();
        else assignRef(ref, null);
      };
    },
    [ref],
  );

  // A form reset restores the state the switch was mounted with (the checkbox resets itself natively).
  const initial = React.useRef(checked);
  React.useEffect(() => {
    const owner = form ? control?.ownerDocument.getElementById(form) : control?.form;
    if (!(owner instanceof HTMLFormElement)) return;
    const reset = () => setChecked(initial.current);
    owner.addEventListener("reset", reset);
    return () => owner.removeEventListener("reset", reset);
  }, [control, form, setChecked]);

  const state: State = React.useMemo(() => ({ checked, disabled }), [checked, disabled]);

  return (
    <SwitchStateContext.Provider value={state}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-required={required}
        data-state={toState(checked)}
        data-disabled={disabled ? "" : undefined}
        disabled={disabled}
        value={value}
        {...props}
        ref={refCallback}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          const stopped = e.isPropagationStopped();
          setUserClick({ requested: !checked, stopped });
          setChecked((prev) => !prev);
          // In a form the checkbox's own click (fired on the change) is the one ancestors see, not this one.
          if (input && inForm && !stopped) e.stopPropagation();
        }}
      >
        {children}
      </button>
      {inForm ? (
        <HiddenCheckbox
          ref={setInput}
          control={control}
          input={input}
          checked={checked}
          userClick={userClick}
          defaultChecked={defaultChecked}
          required={required}
          disabled={disabled}
          name={name}
          value={value}
          form={form}
        />
      ) : null}
    </SwitchStateContext.Provider>
  );
}

type HiddenCheckboxProps = {
  ref: (node: HTMLInputElement | null) => void;
  control: HTMLButtonElement | null;
  input: HTMLInputElement | null;
  checked: boolean;
  userClick: UserClick | null;
  defaultChecked: boolean | undefined;
  required: boolean | undefined;
  disabled: boolean | undefined;
  name: string | undefined;
  value: SwitchRootProps["value"];
  form: string | undefined;
};

/**
 * The form field: a checkbox laid over the switch (invisible, not focusable, no pointer events) that mirrors its
 * state. Its checked value is set through the native setter, so React's value tracking sees a real change, and each
 * change dispatches click, input and change. A click the consumer stopped does not bubble from here either.
 */
function HiddenCheckbox({ ref, control, input, checked, userClick, defaultChecked, ...field }: HiddenCheckboxProps) {
  const size = useSize(control);
  const stopClick = React.useRef(false);
  const prevChecked = React.useRef(checked);
  const handledClick = React.useRef(userClick);
  /** A user click whose change has not shown yet (controlled: until the parent applies it). */
  const pendingClick = React.useRef<UserClick | null>(null);
  const [mountedChecked] = React.useState(checked);

  React.useEffect(() => {
    if (!input) return;
    const setNative = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "checked")?.set;
    if (!setNative) return;
    const changed = prevChecked.current !== checked;
    prevChecked.current = checked;
    const newClick = userClick !== null && userClick !== handledClick.current;
    handledClick.current = userClick;
    const fire = (bubbles: boolean) => {
      input.dispatchEvent(new Event("click", { bubbles }));
      if (changed) {
        input.dispatchEvent(new Event("input", { bubbles }));
        input.dispatchEvent(new Event("change", { bubbles }));
      }
    };
    if (newClick) {
      pendingClick.current = changed ? null : userClick;
      if (changed) setNative.call(input, checked);
      fire(!userClick.stopped);
    } else if (changed) {
      const pending = pendingClick.current;
      pendingClick.current = null;
      const fromClick = pending?.requested === checked;
      // A change that is not a click's (a parent's update, a reset) keeps its click away from React ancestors.
      stopClick.current = true;
      setNative.call(input, checked);
      fire(!(fromClick && pending.stopped));
      stopClick.current = false;
    }
  }, [input, checked, userClick]);

  return (
    <input
      type="checkbox"
      aria-hidden
      tabIndex={-1}
      defaultChecked={defaultChecked ?? mountedChecked}
      {...field}
      ref={ref}
      onClick={(e) => {
        if (stopClick.current) e.stopPropagation();
      }}
      style={{
        ...size,
        position: "absolute",
        pointerEvents: "none",
        opacity: 0,
        margin: 0,
        // Rendered after the button but absolutely positioned: pull it back over the button.
        transform: "translateX(-100%)",
      }}
    />
  );
}

/** The thumb: a `<span>` with the switch's `data-state` and `data-disabled`. */
export function SwitchThumb({ ref, ...props }: React.ComponentPropsWithRef<"span">) {
  const { checked, disabled } = React.useContext(SwitchStateContext);
  return <span data-state={toState(checked)} data-disabled={disabled ? "" : undefined} {...props} ref={ref} />;
}
