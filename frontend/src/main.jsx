import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import "./styles.css";

// ─── Google Fonts: CSP-safe async loading ──────────────────────────────────
// The <link rel="preload" as="style"> in index.html fetches the font CSS bytes
// in parallel without applying them (no inline onload handler → no CSP
// violation). Here we create the actual <link rel="stylesheet"> from the JS
// bundle, which is loaded via <script type="module"> (CSP-safe). The browser
// reuses the preloaded response from cache, so the stylesheet applies instantly.
// display=swap ensures text is visible with fallback fonts until the web fonts
// arrive.
if (typeof document !== "undefined") {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=Inter:wght@400;500;600&family=Instrument+Serif:ital@0;1&display=swap";
  document.head.appendChild(link);
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
