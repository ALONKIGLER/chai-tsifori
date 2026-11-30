import { useVisibleFocus } from "./useVisibleFocus";
import App from "./App";
import NotFoundPage from "./NotFoundPage";
import AccessibilityPage from "./AccessibilityPage";
import PrivacyPage from "./PrivacyPage";
import AccessibilityTools from "./components/accessibility/AccessibilityTools";
export default function Site({ pathname = "/" }: { pathname?: string }) {
  useVisibleFocus();
  const isHome = pathname === "/" || pathname === "/index.html";
  const isStatement = pathname.replace(/\/$/, "") === "/accessibility";
  const isPrivacy = pathname.replace(/\/$/, "") === "/privacy";
  return (
    <>
      {isHome ? (
        <App />
      ) : isStatement ? (
        <AccessibilityPage />
      ) : isPrivacy ? (
        <PrivacyPage />
      ) : (
        <NotFoundPage />
      )}
      <AccessibilityTools
        statementHref="/accessibility/"
        reportEmail="ziporitours@gmail.com"
        storageKey="zipori:accessibility:v1"
      />
    </>
  );
}
