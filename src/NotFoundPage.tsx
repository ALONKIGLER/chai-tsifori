export default function NotFoundPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        דלגו לתוכן המרכזי
      </a>
      <header>
        <div className="container statement-header">
          <a href="/">ציפורי הסעות</a>
          <a href="/">חזרה לאתר</a>
        </div>
      </header>
      <main id="main" tabIndex={-1} className="container statement-page">
        <span className="eyebrow">404</span>
        <h1>העמוד לא נמצא</h1>
        <p>
          הקישור שהגעתם אליו אינו זמין. אפשר לחזור לעמוד הראשי או ליצור איתנו
          קשר.
        </p>
        <p>
          <a href="tel:+972508291077" dir="ltr">
            050-8291077
          </a>{" "}
          · <a href="mailto:ziporitours@gmail.com">ziporitours@gmail.com</a>
        </p>
        <a className="button" href="/">
          חזרה לאתר
        </a>
      </main>
    </>
  );
}
