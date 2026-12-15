import { lazy } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "@/components/guards/RequireAuth.js";
import { AdminLayout } from "@/layouts/AdminLayout.js";
import { DashboardLayout } from "@/layouts/DashboardLayout.js";
import { SiteLayout } from "@/layouts/SiteLayout.js";
import { HomePage } from "@/pages/site/HomePage.js";

const AccountPage = lazy(() => import("@/pages/account/AccountPage.js").then((m) => ({ default: m.AccountPage })));
const BuyerInquiriesPage = lazy(() => import("@/pages/account/BuyerInquiriesPage.js").then((m) => ({ default: m.BuyerInquiriesPage })));
const AdminCategoriesPage = lazy(() => import("@/pages/admin/AdminCategoriesPage.js").then((m) => ({ default: m.AdminCategoriesPage })));
const AdminOverviewPage = lazy(() => import("@/pages/admin/AdminOverviewPage.js").then((m) => ({ default: m.AdminOverviewPage })));
const AdminProductsPage = lazy(() => import("@/pages/admin/AdminProductsPage.js").then((m) => ({ default: m.AdminProductsPage })));
const AdminReviewDetailPage = lazy(() => import("@/pages/admin/AdminReviewDetailPage.js").then((m) => ({ default: m.AdminReviewDetailPage })));
const AdminReviewsPage = lazy(() => import("@/pages/admin/AdminReviewsPage.js").then((m) => ({ default: m.AdminReviewsPage })));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage.js").then((m) => ({ default: m.AdminUsersPage })));
const AdminReferenceDataPage = lazy(() => import("@/pages/admin/AdminReferenceDataPage.js").then((m) => ({ default: m.AdminReferenceDataPage })));
const DashboardInquiriesPage = lazy(() => import("@/pages/dashboard/DashboardInquiriesPage.js").then((m) => ({ default: m.DashboardInquiriesPage })));
const DashboardOverviewPage = lazy(() => import("@/pages/dashboard/DashboardOverviewPage.js").then((m) => ({ default: m.DashboardOverviewPage })));
const DashboardProductsPage = lazy(() => import("@/pages/dashboard/DashboardProductsPage.js").then((m) => ({ default: m.DashboardProductsPage })));
const DashboardProfilePage = lazy(() => import("@/pages/dashboard/DashboardProfilePage.js").then((m) => ({ default: m.DashboardProfilePage })));
const EditProductPage = lazy(() => import("@/pages/dashboard/EditProductPage.js").then((m) => ({ default: m.EditProductPage })));
const NewProductPage = lazy(() => import("@/pages/dashboard/NewProductPage.js").then((m) => ({ default: m.NewProductPage })));
const CartPage = lazy(() => import("@/pages/site/CartPage.js").then((m) => ({ default: m.CartPage })));
const LoginPage = lazy(() => import("@/pages/site/LoginPage.js").then((m) => ({ default: m.LoginPage })));
const MarketplacePage = lazy(() => import("@/pages/site/MarketplacePage.js").then((m) => ({ default: m.MarketplacePage })));
const ProductPage = lazy(() => import("@/pages/site/ProductPage.js").then((m) => ({ default: m.ProductPage })));
const RegisterPage = lazy(() => import("@/pages/site/RegisterPage.js").then((m) => ({ default: m.RegisterPage })));
const SupplierProfilePage = lazy(() => import("@/pages/site/SupplierProfilePage.js").then((m) => ({ default: m.SupplierProfilePage })));
const SuppliersPage = lazy(() => import("@/pages/site/SuppliersPage.js").then((m) => ({ default: m.SuppliersPage })));
const CheckoutPage = lazy(() => import("@/pages/site/StaticPages.js").then((m) => ({ default: m.CheckoutPage })));
const ProductsPage = lazy(() => import("@/pages/site/ProductsPage.js").then((m) => ({ default: m.ProductsPage })));
const CategoryPage = lazy(() => import("@/pages/site/CategoryPage.js").then((m) => ({ default: m.CategoryPage })));
const AboutPage = lazy(() => import("@/pages/site/AboutPage.js").then((m) => ({ default: m.AboutPage })));
const ServicesPage = lazy(() => import("@/pages/site/ServicesPage.js").then((m) => ({ default: m.ServicesPage })));
const CareersPage = lazy(() => import("@/pages/site/CareersPage.js").then((m) => ({ default: m.CareersPage })));
const MachineryPage = lazy(() => import("@/pages/site/MachineryPage.js").then((m) => ({ default: m.MachineryPage })));
const IndustriesPage = lazy(() => import("@/pages/site/IndustriesPage.js").then((m) => ({ default: m.IndustriesPage })));
const BrandsPage = lazy(() => import("@/pages/site/BrandsPage.js").then((m) => ({ default: m.BrandsPage })));
const ContactPage = lazy(() => import("@/pages/site/ContactPage.js").then((m) => ({ default: m.ContactPage })));
const QuotePage = lazy(() => import("@/pages/site/QuotePage.js").then((m) => ({ default: m.QuotePage })));
const PrivacyPage = lazy(() => import("@/pages/site/LegalPages.js").then((m) => ({ default: m.PrivacyPage })));
const TermsPage = lazy(() => import("@/pages/site/LegalPages.js").then((m) => ({ default: m.TermsPage })));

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
