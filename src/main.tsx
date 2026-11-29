import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import "@fontsource-variable/heebo";
import "./style.css";
import App from "./App";
const root = document.getElementById("root")!;
const app = (
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
if (root.querySelector("main")) hydrateRoot(root, app);
else createRoot(root).render(app);
