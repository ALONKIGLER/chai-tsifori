import { useEffect, useId, useRef, useState } from "react";
import "./accessibility.css";

type Preferences = {
  textSize: number;
  contrast: boolean;
  links: boolean;
  readable: boolean;
  stopMotion: boolean;
};
const defaults: Preferences = {
  textSize: 100,
  contrast: false,
  links: false,
  readable: false,
  stopMotion: false,
};
export type AccessibilityToolsProps = {
  statementHref: string;
  reportEmail: string;
  storageKey?: string;
};
function sanitize(value: unknown): Preferences {
  const data = (
    value && typeof value === "object" ? value : {}
  ) as Partial<Preferences>;
  return {
    textSize:
      typeof data.textSize === "number" && Number.isFinite(data.textSize)
        ? Math.min(200, Math.max(100, Math.round(data.textSize / 10) * 10))
        : 100,
    contrast: data.contrast === true,
    links: data.links === true,
    readable: data.readable === true,
    stopMotion: data.stopMotion === true,
  };
}
export default function AccessibilityTools({
  statementHref,
  reportEmail,
  storageKey = "site:accessibility:v1",
}: AccessibilityToolsProps) {
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [ready, setReady] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const launcher = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const headingId = useId();
  const descriptionId = useId();
  const dialogId = useId();

  useEffect(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) setPreferences(sanitize(JSON.parse(stored)));
    } catch {
      setStorageUnavailable(true);
    }
    setReady(true);
    return () => {
      const root = document.documentElement;
      root.style.removeProperty("--a11y-text-scale");
      ["contrast", "links", "readable", "stop-motion", "resized"].forEach(
        (key) => root.removeAttribute(`data-a11y-${key}`),
      );
    };
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    const root = document.documentElement;
    root.style.setProperty(
      "--a11y-text-scale",
      String(preferences.textSize / 100),
    );
    const values = {
      contrast: preferences.contrast,
      links: preferences.links,
      readable: preferences.readable,
      "stop-motion": preferences.stopMotion,
      resized: preferences.textSize > 100,
    };
    Object.entries(values).forEach(([key, enabled]) =>
      root.toggleAttribute(`data-a11y-${key}`, enabled),
    );
    try {
      localStorage.setItem(storageKey, JSON.stringify(preferences));
    } catch {
      setStorageUnavailable(true);
    }
  }, [preferences, ready, storageKey]);

  // Native modal supplies inert background, focus containment, Escape and focus return.
  function show() {
    dialog.current?.showModal();
    setOpen(true);
  }
  function close() {
    dialog.current?.close();
  }
  function reset() {
    setPreferences({ ...defaults });
  }
  const toggles: [keyof Omit<Preferences, "textSize">, string][] = [
    ["contrast", "ניגודיות גבוהה"],
    ["links", "הדגשת קישורים"],
    ["readable", "שיפור קריאות הטקסט"],
    ["stopMotion", "עצירת אנימציות"],
  ];
  return (
    <>
      <button
        ref={launcher}
        hidden={!ready}
        className="a11y-launcher"
        type="button"
        aria-label="פתיחת הגדרות נגישות"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        aria-expanded={open}
        onClick={show}
      >
        <svg
          aria-hidden="true"
          width="25"
          height="25"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <circle cx="12" cy="4" r="2" />
          <path d="M4 8h16M12 8v6m0 0-5 7m5-7 5 7" />
        </svg>
      </button>
      <dialog
        ref={dialog}
        id={dialogId}
        className="a11y-dialog"
        aria-labelledby={headingId}
        aria-describedby={descriptionId}
        onKeyDown={(event) => {
          if (event.key !== "Tab") return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
            ),
          );
          const first = controls[0];
          const last = controls[controls.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
          }
        }}
        onClose={() => {
          setOpen(false);
          launcher.current?.focus({ preventScroll: true });
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            const bounds = event.currentTarget.getBoundingClientRect();
            if (
              event.clientX < bounds.left ||
              event.clientX > bounds.right ||
              event.clientY < bounds.top ||
              event.clientY > bounds.bottom
            )
              close();
          }
        }}
      >
        <div className="a11y-dialog-heading">
          <h2 id={headingId}>הגדרות נגישות</h2>
          <button
            className="a11y-close"
            type="button"
            aria-label="סגירת הגדרות נגישות"
            onClick={close}
            autoFocus
          >
            ×
          </button>
        </div>
        <p id={descriptionId}>
          התאימו את התצוגה לנוחותכם. ההעדפות נשמרות במכשיר זה בלבד.
        </p>
        <fieldset className="a11y-size">
          <legend>גודל טקסט</legend>
          <div>
            <button
              type="button"
              aria-label="הקטנת טקסט"
              disabled={preferences.textSize <= 100}
              onClick={() =>
                setPreferences((p) => ({ ...p, textSize: p.textSize - 10 }))
              }
            >
              −
            </button>
            <output aria-live="polite" aria-label="גודל הטקסט הנוכחי">
              {preferences.textSize}%
            </output>
            <button
              type="button"
              aria-label="הגדלת טקסט"
              disabled={preferences.textSize >= 200}
              onClick={() =>
                setPreferences((p) => ({ ...p, textSize: p.textSize + 10 }))
              }
            >
              +
            </button>
          </div>
        </fieldset>
        <div className="a11y-toggles">
          {toggles.map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={preferences[key]}
              onClick={() => setPreferences((p) => ({ ...p, [key]: !p[key] }))}
            >
              <span>{label}</span>
              <span className="a11y-state" aria-hidden="true">
                {preferences[key] ? "פעיל" : "כבוי"}
              </span>
            </button>
          ))}
        </div>
        <button type="button" className="a11y-reset" onClick={reset}>
          איפוס הגדרות
        </button>
        <div className="a11y-links">
          <a href={statementHref}>הצהרת נגישות</a>
          <a
            href={`mailto:${reportEmail}?subject=${encodeURIComponent("דיווח על בעיית נגישות באתר")}`}
          >
            דיווח על בעיית נגישות
          </a>
        </div>
        {storageUnavailable && (
          <p role="status">
            שמירה מקומית אינה זמינה בדפדפן זה. אפשר להשתמש בהגדרות במהלך הביקור
            הנוכחי.
          </p>
        )}
      </dialog>
    </>
  );
}
