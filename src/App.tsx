import { useEffect, useRef, useState } from "react";
import {
  Phone,
  MessageCircle,
  Menu,
  X,
  Clock3,
  Users,
  Accessibility,
  Building2,
  School,
  BriefcaseBusiness,
  Sparkles,
  Route,
  Check,
  MapPin,
  Mail,
  ChevronDown,
} from "lucide-react";
import QuoteForm from "./QuoteForm";
import { services, faqs } from "./data";
import { track } from "./analytics";
const phone = "tel:+972508291077";
const whatsapp = "https://wa.me/972508291077";
const nav = [
  ["ראשי", "#home"],
  ["השירותים שלנו", "#services"],
  ["אודות", "#about"],
  ["שאלות נפוצות", "#faq"],
  ["יצירת קשר", "#contact"],
];
const icons = [
  Building2,
  Accessibility,
  School,
  BriefcaseBusiness,
  Sparkles,
  Route,
];
function Logo() {
  return (
    <span className="logo">
      <img
        className="logo-image"
        src="/brand/logo.png?v=d502770fc1cd"
        alt="ציפורי הסעות — Zipori Tours"
        width={2172}
        height={724}
      />
    </span>
  );
}
function Call({
  children = "התקשרו אלינו",
  source = "website",
}: {
  children?: React.ReactNode;
  source?: string;
}) {
  return (
    <a
      className="button button-outline"
      href={phone}
      onClick={() => track("phone_clicked", { source })}
    >
      <Phone size={18} />
      {children}
    </a>
  );
}
function WhatsApp({
  children = "שלחו WhatsApp",
  source = "website",
}: {
  children?: React.ReactNode;
  source?: string;
}) {
  return (
    <a
      className="wa-link"
      href={whatsapp}
      target="_blank"
      rel="noreferrer"
      onClick={() => track("whatsapp_clicked", { source })}
    >
      <MessageCircle size={19} />
      {children}
    </a>
  );
}
export default function App() {
  const [menu, setMenu] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    track("page_viewed");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            track("service_viewed", {
              service: entry.target.getAttribute("data-service") || "",
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 },
    );
    document
      .querySelectorAll("[data-service]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <a className="skip-link" href="#main">
        דלגו לתוכן המרכזי
      </a>
      <header>
        <div className="container header-inner">
          <a href="#home" aria-label="ציפורי הסעות — ראשי">
            <Logo />
          </a>
          <nav
            aria-label="ניווט ראשי"
            className={menu ? "nav open" : "nav"}
            id="navigation"
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setMenu(false);
                menuRef.current?.focus();
              }
            }}
          >
            {nav.map(([label, url]) => (
              <a key={url} href={url} onClick={() => setMenu(false)}>
                {label}
              </a>
            ))}
          </nav>
          <a className="button header-quote" href="#contact">
            קבלת הצעת מחיר
          </a>
          <button
            ref={menuRef}
            className="menu-button"
            aria-label={menu ? "סגירת תפריט" : "פתיחת תפריט"}
            aria-expanded={menu}
            aria-controls="navigation"
            onClick={() => setMenu(!menu)}
          >
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </header>
      <main id="main">
        <section id="home" className="hero">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="eyebrow">
                <span />
                ציפורי הסעות · חדרה והסביבה
              </span>
              <h1>
                הדרך שלכם.
                <br />
                <em>האחריות שלנו.</em>
              </h1>
              <p className="hero-lead">
                פתרונות תחבורה והסעות לעיריות, מועצות,
                <br className="desktop-break" /> מוסדות, עסקים ולקוחות פרטיים.
              </p>
              <p className="hero-detail">
                שירות אישי ומקצועי, מיניבוסים עד 20 מקומות ופתרונות הסעה
                המותאמים לצרכים שלכם.
              </p>
              <div className="hero-actions">
                <a className="button" href="#contact">
                  קבלת הצעת מחיר
                </a>
                <Call source="hero" />
              </div>
              <div className="hero-foot">
                <span className="tiny-line" />
                מכל צורך ליעד. עם אנשים שאפשר לסמוך עליהם.
              </div>
            </div>
            <div className="route-art" aria-hidden="true">
              <div className="art-grid" />
              <span className="art-label">בכל נסיעה, אתם במרכז.</span>
              <svg viewBox="0 0 540 530" fill="none">
                <path
                  className="road-border"
                  d="M-80 470H165Q240 470 240 390V210Q240 130 320 130H620"
                />
                <path
                  className="road"
                  d="M-80 470H165Q240 470 240 390V210Q240 130 320 130H620"
                />
                <path
                  className="road-dash"
                  d="M-80 470H165Q240 470 240 390V210Q240 130 320 130H620"
                />
                <circle cx="240" cy="322" r="37" fill="#d8f578" />
                <circle cx="240" cy="322" r="13" fill="#163f35" />
                <path
                  d="m393 107 21 23-21 23"
                  stroke="#d8f578"
                  strokeWidth="6"
                />
              </svg>
              <div className="route-card">
                <span className="route-icon">
                  <MapPin />
                </span>
                <div>
                  <strong>מכאן, לכל דרך שלכם.</strong>
                  <small>שירות אישי. פתרון מותאם.</small>
                </div>
              </div>
              <div className="art-bottom">
                <span>תכנון. תיאום. נסיעה.</span>
                <span>24 / 7</span>
              </div>
            </div>
          </div>
        </section>
        <section className="benefits" aria-label="היתרונות שלנו">
          <div className="container benefits-grid">
            {[
              [Clock3, "זמינות 24/7", "כאן בשבילכם, מסביב לשעון"],
              [Users, "עד 20 מקומות", "מיניבוסים ואוטובוסים זעירים"],
              [Accessibility, "פתרונות הסעה נגישים", "בהתאם לצורכי הנוסעים"],
              [Building2, "ציבורי ופרטי", "מענה לארגונים ולאנשים"],
            ].map(([Icon, title, sub]) => {
              const I = Icon as typeof Clock3;
              return (
                <div className="benefit" key={String(title)}>
                  <I size={27} />
                  <div>
                    <strong>{String(title)}</strong>
                    <span>{String(sub)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section className="section" id="services">
          <div className="container">
            <div className="section-heading">
              <div>
                <span className="eyebrow">השירותים שלנו</span>
                <h2>פתרונות הסעה לכל צורך</h2>
              </div>
              <p>
                נסיעה חד־פעמית או דרך משותפת לאורך זמן.
                <br />
                אנחנו כאן כדי להתאים לכם את ההסעה הנכונה.
              </p>
            </div>
            <div className="services-grid">
              {services.map((service, i) => {
                const Icon = icons[i];
                return (
                  <article
                    className="service-card"
                    key={service.title}
                    data-service={service.title}
                  >
                    <span className="service-icon">
                      <Icon size={26} />
                    </span>
                    <h3>{service.title}</h3>
                    <p>{service.text}</p>
                    <a href="#contact" aria-label={`לתיאום ${service.title}`}>
                      נדבר על ההסעה שלכם
                    </a>
                  </article>
                );
              })}
            </div>
          </div>
        </section>
        <section className="public-section">
          <div className="container public-grid">
            <div>
              <span className="eyebrow">לרשויות, למוסדות ולארגונים</span>
              <h2>
                שותפים לדרך
                <br />
                של הרשויות המקומיות
              </h2>
              <p>
                ציפורי הסעות מציעה פתרונות תחבורה המותאמים לצורכי עיריות, מועצות
                מקומיות ואזוריות, מוסדות וארגונים. החל מהסעות קבועות ועד
                לפעילויות, אירועים וצרכים משתנים.
              </p>
              <a href="#contact" className="button">
                לתיאום שירותי הסעות לארגונים
              </a>
            </div>
            <div className="public-points">
              {[
                [
                  "פתרון שמתחיל בצרכים שלכם",
                  "התאמת שירותי ההסעה לאופי הפעילות ולצורכי הארגון.",
                ],
                [
                  "תיאום אישי, לאורך הדרך",
                  "תקשורת ישירה ושירות אישי לתכנון ההסעה.",
                ],
                [
                  "מענה לשגרה ולאירועים מיוחדים",
                  "הסעות קבועות, פעילויות קהילתיות וצרכים משתנים.",
                ],
              ].map(([title, text]) => (
                <div key={title}>
                  <span>
                    <Check size={19} />
                  </span>
                  <div>
                    <h3>{title}</h3>
                    <p>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section id="about" className="section about-section">
          <div className="container about-grid">
            <div>
              <span className="eyebrow">נעים להכיר, ציפורי הסעות</span>
              <h2>ניסיון, מקצועיות ושירות אישי בכל נסיעה</h2>
              <p>
                ציפורי הסעות, בהנהלת חי ציפורי, מספקת שירותי הסעות בחדרה והסביבה
                למגוון לקוחות במגזר הציבורי, העסקי והפרטי.
              </p>
              <p>
                החברה שמה דגש על שירות אישי, מקצועיות, נוחות הנוסעים והתאמת
                פתרונות התחבורה לצרכים של כל לקוח.
              </p>
              <p>
                בין אם מדובר בהסעה חד־פעמית, אירוע מיוחד או מערך הסעות קבוע,
                אנחנו כאן כדי לעזור לכם להגיע ליעד.
              </p>
              <div className="signature">
                <span className="signature-line" />
                <strong>חי ציפורי</strong>
                <span>הבעלים, והאיש שלכם לדרך</span>
              </div>
            </div>
            <div className="why">
              <Route size={38} />
              <h3>למה נוסעים איתנו?</h3>
              <ul>
                {[
                  "שירות אישי ומקצועי",
                  "התאמה לצורכי הלקוח",
                  "זמינות מסביב לשעון",
                  "פתרונות למגוון סוגי הסעות",
                  "שירות למוסדות, ארגונים ולקוחות פרטיים",
                  "דגש על נוחות ובטיחות",
                ].map((t) => (
                  <li key={t}>
                    <Check size={18} />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
        <section id="faq" className="section faq-section">
          <div className="container faq-grid">
            <div>
              <span className="eyebrow">טוב לדעת לפני שיוצאים</span>
              <h2>שאלות בדרך</h2>
              <p>
                ריכזנו תשובות לכמה שאלות נפוצות.
                <br />
                לכל שאלה נוספת, אנחנו במרחק שיחה.
              </p>
              <Call source="faq" />
            </div>
            <div className="faq-list">
              {faqs.map(([question, answer]) => (
                <details key={question}>
                  <summary>
                    {question}
                    <ChevronDown size={19} />
                  </summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
        <section id="contact" className="section contact-section">
          <div className="container contact-grid">
            <div className="contact-copy">
              <span className="eyebrow">הדרך מתחילה בשיחה</span>
              <h2>
                מתכננים נסיעה?
                <br />
                <em>בואו נדבר.</em>
              </h2>
              <p>
                ספרו לנו לאן, מתי ועם מי.
                <br />
                נשמח להתאים לכם פתרון הסעה אישי.
              </p>
              <a
                className="contact-phone"
                href={phone}
                onClick={() => track("phone_clicked", { source: "contact" })}
              >
                <Phone size={23} />
                <b dir="ltr">050-8291077</b>
              </a>
              <span className="contact-name">
                חי ציפורי · זמינים עבורכם 24/7
              </span>
              <div className="contact-links">
                <WhatsApp source="contact" />
                <a
                  href="mailto:ziporitours@gmail.com"
                  onClick={() => track("email_clicked", { source: "contact" })}
                >
                  <Mail size={19} />
                  ziporitours@gmail.com
                </a>
                <span>
                  <MapPin size={19} />
                  חדרה והסביבה
                </span>
              </div>
              <div className="contact-route" aria-hidden="true">
                <span />
                <i />
                <span />
              </div>
            </div>
            <QuoteForm />
          </div>
        </section>
      </main>
      <footer>
        <div className="container">
          <div className="footer-top">
            <div>
              <a href="#home">
                <Logo />
              </a>
              <p>הדרך שלכם. האחריות שלנו.</p>
            </div>
            <nav aria-label="ניווט תחתון">
              {nav.map(([label, url]) => (
                <a href={url} key={url}>
                  {label}
                </a>
              ))}
            </nav>
            <div className="footer-contact">
              <a
                href={phone}
                dir="ltr"
                onClick={() => track("phone_clicked", { source: "footer" })}
              >
                050-8291077
              </a>
              <WhatsApp source="footer" />
              <a
                href="mailto:ziporitours@gmail.com"
                onClick={() => track("email_clicked", { source: "footer" })}
              >
                ziporitours@gmail.com
              </a>
              <span>חדרה והסביבה · זמינות 24/7</span>
            </div>
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} ציפורי הסעות. כל הזכויות שמורות.
            </span>
            <span>
              עיצוב ופיתוח האתר: <a href="mailto:kiglerr@gmail.com">אלון קיגלר</a>
            </span>
          </div>
        </div>
      </footer>
      <div className="mobile-actions">
        <Call source="mobile_bar">התקשרו עכשיו</Call>
        <WhatsApp source="mobile_bar" />
      </div>
    </>
  );
}
