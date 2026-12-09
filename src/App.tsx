import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "@/components/guards/RequireAuth.js";
import { AdminLayout } from "@/layouts/AdminLayout.js";
import { DashboardLayout } from "@/layouts/DashboardLayout.js";
import { SiteLayout } from "@/layouts/SiteLayout.js";
import { AccountPage } from "@/pages/account/AccountPage.js";
import { BuyerInquiriesPage } from "@/pages/account/BuyerInquiriesPage.js";
import { AdminCategoriesPage } from "@/pages/admin/AdminCategoriesPage.js";
import { AdminOverviewPage } from "@/pages/admin/AdminOverviewPage.js";
import { AdminProductsPage } from "@/pages/admin/AdminProductsPage.js";
import { AdminReviewDetailPage } from "@/pages/admin/AdminReviewDetailPage.js";
import { AdminReviewsPage } from "@/pages/admin/AdminReviewsPage.js";
import { AdminUsersPage } from "@/pages/admin/AdminUsersPage.js";
import { AdminReferenceDataPage } from "@/pages/admin/AdminReferenceDataPage.js";
import { DashboardInquiriesPage } from "@/pages/dashboard/DashboardInquiriesPage.js";
import { DashboardOverviewPage } from "@/pages/dashboard/DashboardOverviewPage.js";
import { DashboardProductsPage } from "@/pages/dashboard/DashboardProductsPage.js";
import { DashboardProfilePage } from "@/pages/dashboard/DashboardProfilePage.js";
import { EditProductPage } from "@/pages/dashboard/EditProductPage.js";
import { NewProductPage } from "@/pages/dashboard/NewProductPage.js";
import { CartPage } from "@/pages/site/CartPage.js";
import { HomePage } from "@/pages/site/HomePage.js";
import { LoginPage } from "@/pages/site/LoginPage.js";
import { MarketplacePage } from "@/pages/site/MarketplacePage.js";
import { ProductPage } from "@/pages/site/ProductPage.js";
import { RegisterPage } from "@/pages/site/RegisterPage.js";
import { SupplierProfilePage } from "@/pages/site/SupplierProfilePage.js";
import { SuppliersPage } from "@/pages/site/SuppliersPage.js";
import { CheckoutPage } from "@/pages/site/StaticPages.js";
import { ProductsPage } from "@/pages/site/ProductsPage.js";
import { CategoryPage } from "@/pages/site/CategoryPage.js";
import { AboutPage } from "@/pages/site/AboutPage.js";
import { ServicesPage } from "@/pages/site/ServicesPage.js";
import { CareersPage } from "@/pages/site/CareersPage.js";
import { MachineryPage } from "@/pages/site/MachineryPage.js";
import { IndustriesPage } from "@/pages/site/IndustriesPage.js";
import { BrandsPage } from "@/pages/site/BrandsPage.js";
import { ContactPage } from "@/pages/site/ContactPage.js";
import { QuotePage } from "@/pages/site/QuotePage.js";
import { PrivacyPage, TermsPage } from "@/pages/site/LegalPages.js";

/** Preserve the query string when redirecting legacy search URLs. */
function RedirectWithQuery({ to }: { to: string }) {
  const { search } = useLocation();
  return <Navigate to={`${to}${search}`} replace />;
}

function NotFound() {
  return (
    <div className="ns-container pg-notfound">
      <span className="ns-eyebrow"><span />404</span>
      <h1>Page not <em>found.</em></h1>
      <p>The page you are looking for does not exist or has moved. Use the navigation above or start from the products catalogue.</p>
      <div className="pg-hero__actions">
        <Link to="/products" className="ns-btn ns-btn--primary">Browse products</Link>
        <Link to="/" className="ns-btn ns-btn--ghost">Back to home</Link>
      </div>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        {/* Public sitemap */}
        <Route index element={<HomePage />} />

        <Route path="products" element={<ProductsPage />} />
        <Route path="products/all" element={<MarketplacePage />} />
        <Route path="products/category/:categorySlug" element={<CategoryPage />} />
        <Route path="products/:slug" element={<ProductPage />} />

        <Route path="about" element={<AboutPage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="careers" element={<CareersPage />} />

        <Route path="machinery" element={<MachineryPage />} />
        <Route path="industries" element={<IndustriesPage />} />
        <Route path="brands" element={<BrandsPage />} />

        <Route path="contact" element={<ContactPage />} />
        <Route path="quote" element={<QuotePage />} />

        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />

        {/* Utility pages used by the quote-list and account features */}
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="suppliers/:slug" element={<SupplierProfilePage />} />
        <Route path="account" element={<RequireAuth role="BUYER"><AccountPage /></RequireAuth>} />
        <Route path="account/inquiries" element={<RequireAuth role="BUYER"><BuyerInquiriesPage /></RequireAuth>} />

        {/* Legacy / duplicate URLs consolidated into the new structure */}
        <Route path="parts-search" element={<RedirectWithQuery to="/products/all" />} />
        <Route path="marketplace" element={<RedirectWithQuery to="/products/all" />} />
        <Route path="search" element={<RedirectWithQuery to="/products/all" />} />
        <Route path="categories" element={<Navigate to="/products" replace />} />
        <Route path="company" element={<Navigate to="/about" replace />} />
        <Route path="markets" element={<Navigate to="/industries" replace />} />
        <Route path="market" element={<Navigate to="/industries" replace />} />
        <Route path="industry" element={<Navigate to="/industries" replace />} />
        <Route path="wishlist" element={<Navigate to="/cart" replace />} />
        <Route path="quote-list" element={<Navigate to="/cart" replace />} />
        <Route path="order-confirmation" element={<Navigate to="/checkout" replace />} />
        <Route path="faq" element={<Navigate to="/contact" replace />} />
        <Route path="shipping-returns" element={<Navigate to="/terms" replace />} />
        <Route path="privacy-policy" element={<Navigate to="/privacy" replace />} />
        <Route path="terms-conditions" element={<Navigate to="/terms" replace />} />

        <Route path="*" element={<NotFound />} />
      </Route>

      <Route path="dashboard" element={<RequireAuth role="SUPPLIER"><DashboardLayout /></RequireAuth>}>
        <Route index element={<DashboardOverviewPage />} />
        <Route path="products" element={<DashboardProductsPage />} />
        <Route path="products/new" element={<NewProductPage />} />
        <Route path="products/:id" element={<EditProductPage />} />
        <Route path="inquiries" element={<DashboardInquiriesPage />} />
        <Route path="profile" element={<DashboardProfilePage />} />
      </Route>

      <Route path="admin" element={<RequireAuth role="ADMIN"><AdminLayout /></RequireAuth>}>
        <Route index element={<AdminOverviewPage />} />
        <Route path="reviews" element={<AdminReviewsPage />} />
        <Route path="reviews/:id" element={<AdminReviewDetailPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="inventory" element={<AdminReferenceDataPage kind="inventory" />} />
        <Route path="manufacturers" element={<AdminReferenceDataPage kind="manufacturers" />} />
        <Route path="brands" element={<AdminReferenceDataPage kind="brands" />} />
        <Route path="machinery" element={<AdminReferenceDataPage kind="machinery" />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
      </Route>
    </Routes>
  );
}
