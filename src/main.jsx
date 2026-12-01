import React from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";
import "./styles.css";
import "./party.css";
import "./arcade.css";
import "./spot.css";

const root = createRoot(document.getElementById("root"));
const isMoon = /^\/moon(?:\/(?:practice|[0-9a-f]{16}))?\/?$/.test(location.pathname);
const isPoora = /^\/poora-scene(?:\/|$)/i.test(location.pathname);
if (isPoora) {
  import("./poora/Poora.jsx").then(({ Poora }) => root.render(<React.StrictMode><Poora /></React.StrictMode>));
} else if (isMoon) {
  import("./moon/Moon.jsx").then(({ Moon }) => root.render(<React.StrictMode><Moon /></React.StrictMode>));
} else {
  root.render(<React.StrictMode><App /></React.StrictMode>);
}
