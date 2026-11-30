import { renderToString } from "react-dom/server";
import Site from "./Site";
export function render(pathname = "/") {
  return renderToString(<Site pathname={pathname} />);
}
