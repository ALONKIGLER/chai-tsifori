export type AnalyticsEvent =
  | "page_viewed"
  | "service_viewed"
  | "phone_clicked"
  | "whatsapp_clicked"
  | "email_clicked"
  | "form_started"
  | "whatsapp_form_handoff";
type Properties = { source?: string; service?: string };
// No provider, persistence, personal data, or third-party SDK. Subscribe only after future consent requirements are implemented.
export function track(event: AnalyticsEvent, properties: Properties = {}) {
  window.dispatchEvent(
    new CustomEvent("zipori:analytics", { detail: { event, properties } }),
  );
}
