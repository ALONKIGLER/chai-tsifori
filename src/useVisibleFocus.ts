import { useEffect } from "react";
// Keep keyboard focus clear of the sticky header and mobile contact actions.
export function useVisibleFocus() {
  useEffect(() => {
    let frame = 0;
    let pointerActive = false;
    const beginPointer = () => {
      pointerActive = true;
      cancelAnimationFrame(frame);
    };
    const endPointer = () => {
      pointerActive = false;
    };
    const navigate = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.shiftKey
      )
        return;
      const link =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
          : null;
      const target = link?.hash
        ? document.getElementById(decodeURIComponent(link.hash.slice(1)))
        : null;
      if (!target || !link) return;
      event.preventDefault();
      if (window.location.hash !== link.hash)
        window.history.pushState(null, "", link.hash);
      requestAnimationFrame(() => {
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: "start", behavior: "instant" });
      });
    };
    const reveal = (event: FocusEvent) => {
      // Never move a mouse/touch hit target between pointerdown and pointerup.
      // Keyboard and post-click programmatic focus still receive visibility help.
      if (
        pointerActive ||
        document.querySelector(
          "a:active, button:active, input:active, select:active, textarea:active, summary:active",
        )
      )
        return;
      const target = event.target;
      if (
        !(target instanceof HTMLElement) ||
        target.closest("dialog") ||
        target.classList.contains("a11y-launcher") ||
        target.closest(".mobile-actions")
      )
        return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = target.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        // Landmarks can be taller than the viewport. Keep their heading at the top;
        // centering them can hide the heading behind the sticky header.
        if (target.matches("main, section")) {
          target.scrollIntoView({ block: "start", behavior: "instant" });
          return;
        }
        const blockers = [
          ...document.querySelectorAll<HTMLElement>(
            "header,.mobile-actions,.a11y-launcher",
          ),
        ];
        const covered = blockers.some((el) => {
          if (
            !["fixed", "sticky"].includes(getComputedStyle(el).position) ||
            el.contains(target)
          )
            return false;
          const other = el.getBoundingClientRect();
          return (
            rect.left < other.right &&
            rect.right > other.left &&
            rect.top < other.bottom &&
            rect.bottom > other.top
          );
        });
        if (
          covered ||
          rect.top < 0 ||
          (rect.height < window.innerHeight && rect.bottom > window.innerHeight)
        )
          target.scrollIntoView({
            block: rect.height >= window.innerHeight ? "start" : "center",
            inline: "nearest",
            behavior: "instant",
          });
      });
    };
    document.addEventListener("pointerdown", beginPointer, true);
    document.addEventListener("pointerup", endPointer, true);
    document.addEventListener("pointercancel", endPointer, true);
    document.addEventListener("keydown", endPointer, true);
    document.addEventListener("focusin", reveal);
    document.addEventListener("click", navigate);
    return () => {
      document.removeEventListener("pointerdown", beginPointer, true);
      document.removeEventListener("pointerup", endPointer, true);
      document.removeEventListener("pointercancel", endPointer, true);
      document.removeEventListener("keydown", endPointer, true);
      document.removeEventListener("focusin", reveal);
      document.removeEventListener("click", navigate);
      cancelAnimationFrame(frame);
    };
  }, []);
}
