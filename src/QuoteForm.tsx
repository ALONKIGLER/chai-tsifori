import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle } from "lucide-react";
import { track } from "./analytics";
const whatsapp = "https://wa.me/972508291077";
export default function QuoteForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [handoff, setHandoff] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const started = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (key: string) => String(data.get(key) || "").trim();
    const next: Record<string, string> = {};
    if (get("name").length < 2)
      next.name = "יש להזין שם מלא (לפחות שני תווים).";
    const normalizedPhone = get("phone").replace(/[\s-]/g, "");
    if (!/^(?:0[1-9]\d{7,8}|\+972[1-9]\d{7,8})$/.test(normalizedPhone))
      next.phone = "יש להזין מספר טלפון תקין.";
    const dateInput = e.currentTarget.elements.namedItem(
      "date",
    ) as HTMLInputElement;
    if (dateInput.validity.badInput)
      next.date = "יש להשלים תאריך תקין או לנקות את השדה.";
    if (!get("service")) next.service = "יש לבחור סוג הסעה.";
    if (!data.get("consent"))
      next.consent = "נדרשת הסכמה להעברת פרטי הפנייה באמצעות WhatsApp.";
    if (
      get("passengers") &&
      (!/^\d+$/.test(get("passengers")) || Number(get("passengers")) < 1)
    )
      next.passengers = "יש להזין מספר נוסעים חיובי.";
    setErrors(next);
    if (Object.keys(next).length) {
      setTimeout(
        () =>
          formRef.current
            ?.querySelector<HTMLElement>('[aria-invalid="true"]')
            ?.focus(),
        0,
      );
      return;
    }
    const fields = [
      ["שם מלא", "name"],
      ["טלפון", "phone"],
      ["ארגון", "organization"],
      ["סוג הסעה", "service"],
      ["מספר נוסעים", "passengers"],
      ["תאריך נסיעה", "date"],
      ["נקודת איסוף", "pickup"],
      ["יעד", "destination"],
      ["פרטים נוספים", "details"],
    ];
    const message =
      "שלום ציפורי הסעות, אשמח לקבל הצעת מחיר.\n\n" +
      fields
        .filter(([, key]) => get(key))
        .map(([label, key]) => `${label}: ${get(key)}`)
        .join("\n");
    const handoffUrl = `${whatsapp}?text=${encodeURIComponent(message)}`;
    window.open(handoffUrl, "_blank", "noopener,noreferrer");
    track("whatsapp_form_handoff", { source: "quote_form" });
    setHandoff(handoffUrl);
  }
  const field = (
    name: string,
    label: string,
    type = "text",
    required = false,
  ) => (
    <div className="field">
      <label htmlFor={name}>
        {label}
        {required && <span> *</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        maxLength={name === "phone" ? 20 : 120}
        min={type === "number" ? 1 : undefined}
        dir={name === "phone" ? "ltr" : undefined}
        autoComplete={
          name === "name"
            ? "name"
            : name === "phone"
              ? "tel"
              : name === "organization"
                ? "organization"
                : undefined
        }
        aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `${name}-error` : undefined}
      />
      {errors[name] && (
        <small className="error" id={`${name}-error`}>
          {errors[name]}
        </small>
      )}
    </div>
  );
  return (
    <form
      ref={formRef}
      onSubmit={submit}
      noValidate
      onFocus={() => {
        if (!started.current) {
          started.current = true;
          track("form_started", { source: "quote_form" });
        }
      }}
    >
      <noscript>
        <p className="form-note">
          לשליחת הבקשה דרך הטופס נדרש JavaScript. אפשר לפנות בטלפון{" "}
          <a href="tel:+972508291077">050-8291077</a> או{" "}
          <a href="https://wa.me/972508291077" target="_blank" rel="noreferrer">
            ב־WhatsApp
          </a>
          .
        </p>
      </noscript>
      <fieldset
        className="form-controls"
        aria-label="פרטי בקשת ההסעה"
        disabled={!ready}
      >
        <div className="form-heading">
          <h3>בקשה להצעת מחיר</h3>
          <span>השדות המסומנים ב־* הם חובה</span>
        </div>
        {Object.keys(errors).length > 0 && (
          <div className="error-summary" role="alert" aria-atomic="true">
            <p>יש לתקן את הפרטים הבאים לפני המעבר ל־WhatsApp:</p>
            <ul>
              {Object.entries(errors).map(([name, message]) => (
                <li key={name}>
                  <a href={`#${name}`}>{message}</a>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="form-grid">
          {field("name", "שם מלא", "text", true)}
          {field("phone", "מספר טלפון", "tel", true)}
          {field("organization", "שם הארגון")}
          <div className="field">
            <label htmlFor="service">
              סוג ההסעה <span>*</span>
            </label>
            <select
              id="service"
              name="service"
              required
              aria-invalid={!!errors.service}
              aria-describedby={errors.service ? "service-error" : undefined}
            >
              <option value="">בחרו את סוג ההסעה</option>
              {[
                "עיריות ומועצות",
                "הסעות נגישות",
                "מוסדות חינוך",
                "הסעות עובדים",
                "אירועים",
                "טיולים וימי גיבוש",
                "אחר",
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            {errors.service && (
              <small className="error" id="service-error">
                {errors.service}
              </small>
            )}
          </div>
          {field("passengers", "מספר נוסעים", "number")}
          {field("date", "תאריך הנסיעה", "date")}
          {field("pickup", "נקודת איסוף")}
          {field("destination", "יעד הנסיעה")}
          <div className="field full">
            <label htmlFor="details">פרטים נוספים</label>
            <textarea id="details" name="details" rows={3} maxLength={2000} />
          </div>
        </div>
        <label className="consent">
          <input
            id="consent"
            type="checkbox"
            name="consent"
            required
            aria-invalid={!!errors.consent}
            aria-describedby={errors.consent ? "consent-error" : undefined}
          />
          <span>
            אני מסכים/ה להעביר את פרטי הפנייה לציפורי הסעות באמצעות WhatsApp
            לצורך קבלת מענה והצעת מחיר.
          </span>
        </label>
        {errors.consent && (
          <p className="error" id="consent-error">
            {errors.consent}
          </p>
        )}
        <p className="privacy-notice">
          מסירת הפרטים היא מבחירה. שם, טלפון וסוג הסעה נדרשים להכנת הפנייה.
          המידע מיועד לציפורי הסעות, חיים ציפורי ודורון ציפורי, לצורך מענה, הצעת
          מחיר ותיאום; פתיחת הקישור מעבירה את תוכן ההודעה ל־WhatsApp. ניתן לבקש
          עיון ותיקון במידע. <a href="/privacy/">למידע על פרטיות ודרכי פנייה</a>
          .
        </p>
        <button className="button submit" type="submit">
          <MessageCircle size={20} aria-hidden="true" focusable="false" />
          המשך לשליחה ב־WhatsApp
        </button>
        <p className="form-note">
          פרטי הפנייה לא נשמרים בשרת האתר. פתיחת הקישור מעבירה את תוכן ההודעה
          ל־WhatsApp; יש ללחוץ שם על שליחה כדי להעבירה לעסק.
        </p>
        {handoff && (
          <p role="status" className="handoff">
            יש ללחוץ ב־WhatsApp על שליחה כדי להעביר את הבקשה לבית העסק.{" "}
            <a href={handoff} target="_blank" rel="noopener noreferrer">
              אם החלון לא נפתח, המשיכו מכאן ל־WhatsApp
            </a>
            .
          </p>
        )}
      </fieldset>
    </form>
  );
}
