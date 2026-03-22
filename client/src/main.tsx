import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { warnProductionEnv } from "./env";
import "./index.css";

warnProductionEnv();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
