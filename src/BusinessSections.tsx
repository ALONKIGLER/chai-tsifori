import {
  Accessibility,
  BusFront,
  Check,
  MoonStar,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";

type PhotoName =
  | "accessible-entry"
  | "accessible-rear"
  | "accessible-interior"
  | "accessible-coast";
export function VehiclePhoto({
  name,
  alt,
  sizes,
}: {
  name: PhotoName;
  alt: string;
  sizes: string;
}) {
  const dimensions: Record<PhotoName, [number, number]> = {
    "accessible-entry": [1206, 1608],
    "accessible-rear": [1206, 1608],
    "accessible-interior": [1166, 578],
    "accessible-coast": [1206, 679],
  };
  const [width, height] = dimensions[name];
  return (
    <img
      src={`/media/${name}-800.webp`}
      srcSet={[480, 800, width]
        .map((w) => `/media/${name}-${w}.webp ${w}w`)
        .join(", ")}
      sizes={sizes}
      width={width}
      height={height}
      alt={alt}
      loading="lazy"
      decoding="async"
      className="vehicle-photo"
    />
  );
}

export function AccessibleTransport() {
  return (
    <section
      className="section accessible-transport"
      id="accessible-transport"
      tabIndex={-1}
      aria-labelledby="accessible-title"
    >
      <div className="container accessible-grid">
        <div className="accessible-copy">
          <span className="eyebrow">
            <Accessibility size={20} aria-hidden="true" /> הסעות נגישות
          </span>
          <h2 id="accessible-title">
            מענה אישי.
            <br />
            דרך נגישה יותר.
          </h2>
          <p>
            שירותי הסעות נגישות לאנשים עם מוגבלות, כולל מיניבוס עם מעלון לכיסאות
            גלגלים, תוך התאמת פתרון ההסעה לצורכי הנוסעים. מתכננים יחד את המסלול
            ואת פרטי הנסיעה, כדי להתאים את השירות לצרכים שלכם.
          </p>
          <p>
            המיניבוס שבתמונה הוא מרכבי העסק המיועדים להסעות נגישות. התאמת הרכב
            וההסעה לכל נוסע תתואם ישירות עם הצוות.
          </p>
          <a href="#contact" className="button">
            לתיאום הסעה נגישה
          </a>
        </div>
        <figure className="accessible-photo">
          <VehiclePhoto
            name="accessible-entry"
            alt="הכניסה האחורית למיניבוס של ציפורי הסעות המיועד להסעות נגישות, עם דלתות פתוחות ומעלון לכיסאות גלגלים"
            sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 42vw, 430px"
          />
          <figcaption>מבט מקרוב על המיניבוס להסעות נגישות של העסק</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function FleetSection() {
  return (
    <section
      className="section fleet-section"
      id="fleet"
      tabIndex={-1}
      aria-labelledby="fleet-title"
    >
      <div className="container">
        <div className="section-heading fleet-heading">
          <div>
            <span className="eyebrow">
              <BusFront size={20} aria-hidden="true" /> צי הרכבים
            </span>
            <h2 id="fleet-title">
              צי רכבים מתקדם.
              <br />
              חוויית נסיעה ברמה גבוהה.
            </h2>
          </div>
          <div>
            <p>
              ציפורי הסעות מעמידה לרשות לקוחותיה צי רכבים חדש ומפואר, הכולל
              מגוון כלי רכב המותאמים לצורכי הנסיעה, מיניבוסים עד 20 מקומות
              ופתרונות להסעות נגישות לאנשים עם מוגבלות.
            </p>
            <p>
              אנו מקפידים על תחזוקה שוטפת, ניקיון, נוחות הנוסעים והתאמת הרכב
              לצורכי כל לקוח.
            </p>
          </div>
        </div>
        <ul className="fleet-features">
          {[
            "מיניבוסים עד 20 מקומות",
            "פתרונות להסעות נגישות",
            "תחזוקה שוטפת וניקיון",
          ].map((text) => (
            <li key={text}>
              <Check size={18} aria-hidden="true" />
              {text}
            </li>
          ))}
        </ul>
        <div
          className="fleet-gallery"
          aria-label="תמונות אמיתיות של מיניבוסים המיועדים להסעות נגישות"
        >
          <figure className="fleet-rear">
            <VehiclePhoto
              name="accessible-rear"
              alt="מיניבוס לבן של העסק במבט מהצד ומאחור, עם סימון נגישות"
              sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 42vw, 440px"
            />
            <figcaption>מבט חיצוני על מיניבוס להסעות נגישות</figcaption>
          </figure>
          <figure>
            <VehiclePhoto
              name="accessible-coast"
              alt="מיניבוס לבן של העסק במבט קדמי וצדי, על רקע הים"
              sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 50vw, 680px"
            />
            <figcaption>מתאימים את הרכב למסלול ולצורכי הנוסעים</figcaption>
          </figure>
          <figure>
            <VehiclePhoto
              name="accessible-interior"
              alt="פנים המיניבוס: שורות מושבים מרופדים ומעבר ביניהן"
              sizes="(max-width: 767px) calc(100vw - 40px), (max-width: 1023px) 50vw, 680px"
            />
            <figcaption>נוחות הנסיעה מתחילה בפרטים הקטנים</figcaption>
          </figure>
        </div>
        <p className="gallery-context">
          התמונות מציגות מיניבוסים של העסק המיועדים להסעות נגישות, ואינן מייצגות
          את כלל צי הרכבים.
        </p>
      </div>
    </section>
  );
}

export function SafetySection() {
  const points = [
    {
      icon: ShieldCheck,
      title: "קצין בטיחות במשרה מלאה",
      text: "קצין בטיחות האחראי לבדיקת כלי הרכב, מעקב אחר תקינותם ובקרת הבטיחות של צי החברה.",
    },
    {
      icon: UserCheck,
      title: "נהגים מקצועיים ומיומנים",
      text: "נהגי החברה עוברים הכשרה והדרכה אחת לחודש, כחלק מהמחויבות לשירות מקצועי ולבטיחות הנוסעים.",
    },
    {
      icon: Wrench,
      title: "צי רכבים מתוחזק",
      text: "הקפדה על תחזוקת הרכבים, תקינותם ונוחות הנסיעה.",
    },
  ];
  return (
    <section className="section safety-section" aria-labelledby="safety-title">
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="eyebrow">בטיחות ומקצועיות</span>
            <h2 id="safety-title">הבטיחות שלכם היא האחריות שלנו.</h2>
          </div>
        </div>
        <div className="safety-grid">
          {points.map(({ icon: Icon, title, text }) => (
            <article className="safety-card" key={title}>
              <span className="service-icon">
                <Icon size={28} aria-hidden="true" />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function NightSection() {
  return (
    <section className="night-section" aria-labelledby="night-title">
      <div className="container night-grid">
        <span className="night-icon">
          <MoonStar size={54} aria-hidden="true" />
        </span>
        <div>
          <span className="eyebrow">מענה למפעלים ולארגונים · 24/7</span>
          <h2 id="night-title">
            גם כשהיום נגמר,
            <br />
            אנחנו ממשיכים לנסוע.
          </h2>
          <p>
            ציפורי הסעות מציעה שירותי מוניות בשעות הלילה ומענה של סדרן זמין גם
            בשעות הלילה, כחלק מפתרונות התחבורה למפעלים, ארגונים ולקוחות הזקוקים
            לשירות מסביב לשעון.
          </p>
          <a href="#contact" className="button">
            לתיאום שירותי לילה
          </a>
        </div>
      </div>
    </section>
  );
}
