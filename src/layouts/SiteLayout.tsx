import { Suspense, useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo.js";
import { SiteHeader } from "@/components/SiteHeader.js";
import { SiteFooter } from "@/components/SiteFooter.js";

export function SiteLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname]);

  return (
    <div className="site-shell">
      <SiteHeader />
      <main>
        <Suspense
          fallback={
            <div className="ns-route-loading" aria-live="polite" aria-label="Loading page">
              <BrandLogo className="ns-route-loading__logo" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
