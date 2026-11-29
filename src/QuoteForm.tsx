import { useRef, useState, type FormEvent } from "react";
import { MessageCircle } from "lucide-react";
import { track } from "./analytics";
const whatsapp = "https://wa.me/972508291077";
export default function QuoteForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [handoff, setHandoff] = useState(false);
  const started = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const get = (key: string) => String(data.get(key) || "").trim();
    const next: Record<string, string> = {};
    if (get("name").length < 2)
      next.name = "יש להזין שם מלא (לפחות שני תווים).";
    if (
      !/^(?:\+972|0)[\d\s-]{8,14}$/.test(get("phone")) ||
      get("phone").replace(/\D/g, "").length < 9
    )
      next.phone = "יש להזין מספר טלפון תקין.";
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
    window.open(
      `${whatsapp}?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer",
    );
    track("whatsapp_form_handoff", { source: "quote_form" });
    setHandoff(true);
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
      <div className="form-heading">
        <h3>בקשה להצעת מחיר</h3>
        <span>השדות המסומנים ב־* הם חובה</span>
      </div>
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
          <textarea
            id="details"
            name="details"
            rows={3}
            maxLength={2000}
            placeholder="כל מה שחשוב שנדע לקראת הנסיעה שלכם"
          />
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
          אני מסכים/ה להעביר את פרטי הפנייה לציפורי הסעות באמצעות WhatsApp לצורך
          קבלת מענה והצעת מחיר.
        </span>
      </label>
      {errors.consent && (
        <p className="error" id="consent-error">
          {errors.consent}
        </p>
      )}
      <button className="button submit" type="submit">
        <MessageCircle size={20} />
        המשך לשליחה ב־WhatsApp
      </button>
      <p className="form-note">
        הפרטים לא נשלחים לשרת ולא נשמרים באתר. השליחה מתבצעת על ידכם ב־WhatsApp.
      </p>
      {handoff && (
        <p role="status" className="handoff">
          נפתח קישור ל־WhatsApp עם פרטי הבקשה. יש ללחוץ שם על שליחה כדי להעביר
          אותה לבית העסק.
        </p>
      )}
    </form>
  );
}
