import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient.js";
import { AuthProvider } from "@/hooks/auth.js";
import { CartProvider } from "@/hooks/cart.js";
import { App } from "./App.js";

import "./styles/fonts.css";
import "./styles/globals.css";
import "./styles/northstar.css";
import "./styles/home.css";
import "./styles/pages.css";
import "./styles/brand.css";
import "./styles/dashboard.css";
import "./styles/buyer.css";
import "./styles/admin.css";

function dismissBootLoader() {
  const loader = document.getElementById("hi-loader");
  if (!loader) return;
  loader.classList.add("is-done");
  window.setTimeout(() => loader.remove(), 560);
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider><CartProvider>
          <App />
        </CartProvider></AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);

requestAnimationFrame(() => {
  requestAnimationFrame(dismissBootLoader);
});
