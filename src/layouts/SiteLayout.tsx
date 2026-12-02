import { Outlet } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader.js";
import { SiteFooter } from "@/components/SiteFooter.js";

export function SiteLayout() {
  return (
    <div className="site-shell">
      <SiteHeader />
      <main>
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}
