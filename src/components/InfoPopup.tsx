import { createEffect, createMemo, Show, type Element } from "solid-js";
import { animateElement } from "../motion/animateElement";
import { createPresence } from "../motion/createPresence";
import { CloseButton } from "./CloseButton";

export type InfoPopupProps = {
  /** Stays live while the popup fades out, so callers must not clear it when closing. */
  children: Element;
  class?: string;
  closeLabel?: string;
  onClose: () => void;
  open: boolean;
  title: string;
};

const BACKDROP_VISIBLE = { opacity: "1" };
const BACKDROP_HIDDEN = { opacity: "0" };
const DIALOG_VISIBLE = { transform: "none" };
const DIALOG_HIDDEN = { transform: "translateY(8px) scale(0.98)" };

export function InfoPopup(props: InfoPopupProps) {
  let backdropElement: HTMLDivElement | undefined;
  let closeButtonElement: HTMLButtonElement | undefined;
  let dialogElement: HTMLElement | undefined;

  const isShown = createPresence(() => props.open, {
    enter: (isReturning) => {
      if (!backdropElement?.isConnected || !dialogElement) {
        return;
      }

      void animateElement(backdropElement, {
        from: isReturning ? undefined : BACKDROP_HIDDEN,
        to: BACKDROP_VISIBLE,
      });
      void animateElement(dialogElement, {
        from: isReturning ? undefined : DIALOG_HIDDEN,
        to: DIALOG_VISIBLE,
      });
    },
    exit: () => {
      if (!backdropElement?.isConnected || !dialogElement) {
        return undefined;
      }

      void animateElement(dialogElement, { to: DIALOG_HIDDEN });
      return animateElement(backdropElement, { to: BACKDROP_HIDDEN });
    },
    getKey: (open) => open,
  });

  // Effects rerun even for equal values. The memo keeps unrelated updates from moving focus.
  const isActive = createMemo(() => props.open && isShown());

  createEffect(isActive, (isOpen) => {
    if (!isOpen) {
      return;
    }

    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    closeButtonElement?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        props.onClose();
        return;
      }

      if (event.key === "Tab") {
        trapDialogFocus(event, dialogElement);
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  });

  return (
    <Show when={isShown()}>
      <div class="ds-dialog-backdrop" ref={(element) => (backdropElement = element)}>
        <section
          aria-label={props.title}
          aria-modal="true"
          class={["ds-dialog-surface", props.class]}
          ref={(element) => (dialogElement = element)}
          role="dialog"
        >
          <div class="ds-dialog-header">
            <CloseButton
              class="ds-dialog-close-button"
              label={props.closeLabel ?? "Close information"}
              onClick={() => props.onClose()}
              ref={(element) => (closeButtonElement = element)}
            />
          </div>
          <div class="ds-dialog-content">{props.children}</div>
        </section>
      </div>
    </Show>
  );
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function trapDialogFocus(event: KeyboardEvent, dialogElement: HTMLElement | undefined) {
  if (dialogElement === undefined) {
    return;
  }

  const focusableElements = Array.from(
    dialogElement.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
  ).filter((element) => !element.hasAttribute("disabled") && element.tabIndex !== -1);
  const firstElement = focusableElements[0];
  const lastElement = focusableElements.at(-1);

  if (firstElement === undefined || lastElement === undefined) {
    event.preventDefault();
    dialogElement.focus();
    return;
  }

  if (event.shiftKey && document.activeElement === firstElement) {
    event.preventDefault();
    lastElement.focus();
    return;
  }

  if (!event.shiftKey && document.activeElement === lastElement) {
    event.preventDefault();
    firstElement.focus();
  }
}
