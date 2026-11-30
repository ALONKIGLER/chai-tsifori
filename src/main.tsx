import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource-variable/heebo";
import "./style.css";
import Site from "./Site";
const root = document.getElementById("root")!;
const app = (
  <React.StrictMode>
    <Site pathname={window.location.pathname} />
  </React.StrictMode>
);
if (root.querySelector("main")) hydrateRoot(root, app);
else createRoot(root).render(app);
