import { lazy } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { RequireAuth } from "@/components/guards/RequireAuth.js";
import { AdminLayout } from "@/layouts/AdminLayout.js";
import { BuyerLayout } from "@/layouts/BuyerLayout.js";
import { DashboardLayout } from "@/layouts/DashboardLayout.js";
import { SiteLayout } from "@/layouts/SiteLayout.js";
import { HomePage } from "@/pages/site/HomePage.js";

const AccountPage = lazy(() => import("@/pages/account/AccountPage.js").then((m) => ({ default: m.AccountPage })));
const BuyerInquiriesPage = lazy(() => import("@/pages/account/BuyerInquiriesPage.js").then((m) => ({ default: m.BuyerInquiriesPage })));
const BuyerOrdersPage = lazy(() => import("@/pages/account/BuyerOrdersPage.js").then((m) => ({ default: m.BuyerOrdersPage })));
const BuyerProfilePage = lazy(() => import("@/pages/account/BuyerProfilePage.js").then((m) => ({ default: m.BuyerProfilePage })));
const BuyerQuotationsPage = lazy(() => import("@/pages/account/BuyerQuotationsPage.js").then((m) => ({ default: m.BuyerQuotationsPage })));
const BuyerSavedPage = lazy(() => import("@/pages/account/BuyerSavedPage.js").then((m) => ({ default: m.BuyerSavedPage })));
const BuyerSecurityPage = lazy(() => import("@/pages/account/BuyerSecurityPage.js").then((m) => ({ default: m.BuyerSecurityPage })));
const AdminCategoriesPage = lazy(() => import("@/pages/admin/AdminCategoriesPage.js").then((m) => ({ default: m.AdminCategoriesPage })));
const AdminLoginPage = lazy(() => import("@/pages/admin/AdminLoginPage.js").then((m) => ({ default: m.AdminLoginPage })));
const AdminOverviewPage = lazy(() => import("@/pages/admin/AdminOverviewPage.js").then((m) => ({ default: m.AdminOverviewPage })));
const AdminProductsPage = lazy(() => import("@/pages/admin/AdminProductsPage.js").then((m) => ({ default: m.AdminProductsPage })));
const AdminNewProductPage = lazy(() => import("@/pages/admin/AdminNewProductPage.js").then((m) => ({ default: m.AdminNewProductPage })));
const AdminReviewDetailPage = lazy(() => import("@/pages/admin/AdminReviewDetailPage.js").then((m) => ({ default: m.AdminReviewDetailPage })));
const AdminUsersPage = lazy(() => import("@/pages/admin/AdminUsersPage.js").then((m) => ({ default: m.AdminUsersPage })));
const AdminSupplierQuotationsPage = lazy(() => import("@/pages/admin/AdminSupplierQuotationsPage.js").then((m) => ({ default: m.AdminSupplierQuotationsPage })));
const AdminQuotationLeadsPage = lazy(() => import("@/pages/admin/AdminQuotationLeadsPage.js").then((m) => ({ default: m.AdminQuotationLeadsPage })));
const AdminLeadUsersPage = lazy(() => import("@/pages/admin/AdminLeadUsersPage.js").then((m) => ({ default: m.AdminLeadUsersPage })));
const AdminSuppliersPage = lazy(() => import("@/pages/admin/AdminSuppliersPage.js").then((m) => ({ default: m.AdminSuppliersPage })));
const AdminBuyersPage = lazy(() => import("@/pages/admin/AdminBuyersPage.js").then((m) => ({ default: m.AdminBuyersPage })));
const AdminOrdersPage = lazy(() => import("@/pages/admin/AdminOrdersPage.js").then((m) => ({ default: m.AdminOrdersPage })));
const DashboardInquiriesPage = lazy(() => import("@/pages/dashboard/DashboardInquiriesPage.js").then((m) => ({ default: m.DashboardInquiriesPage })));
const DashboardOverviewPage = lazy(() => import("@/pages/dashboard/DashboardOverviewPage.js").then((m) => ({ default: m.DashboardOverviewPage })));
const DashboardProductsPage = lazy(() => import("@/pages/dashboard/DashboardProductsPage.js").then((m) => ({ default: m.DashboardProductsPage })));
const DashboardProfilePage = lazy(() => import("@/pages/dashboard/DashboardProfilePage.js").then((m) => ({ default: m.DashboardProfilePage })));
const EditProductPage = lazy(() => import("@/pages/dashboard/EditProductPage.js").then((m) => ({ default: m.EditProductPage })));
const NewProductPage = lazy(() => import("@/pages/dashboard/NewProductPage.js").then((m) => ({ default: m.NewProductPage })));
const PendingProductsPage = lazy(() => import("@/pages/dashboard/PendingProductsPage.js").then((m) => ({ default: m.PendingProductsPage })));
const RejectedProductsPage = lazy(() => import("@/pages/dashboard/RejectedProductsPage.js").then((m) => ({ default: m.RejectedProductsPage })));
const OrdersPage = lazy(() => import("@/pages/dashboard/OrdersPage.js").then((m) => ({ default: m.OrdersPage })));
const OrderDetailPage = lazy(() => import("@/pages/dashboard/OrderDetailPage.js").then((m) => ({ default: m.OrderDetailPage })));
const QuotationsPage = lazy(() => import("@/pages/dashboard/QuotationsPage.js").then((m) => ({ default: m.QuotationsPage })));
const MessagesPage = lazy(() => import("@/pages/dashboard/MessagesPage.js").then((m) => ({ default: m.MessagesPage })));
const PaymentsPage = lazy(() => import("@/pages/dashboard/PaymentsPage.js").then((m) => ({ default: m.PaymentsPage })));
const SettingsPage = lazy(() => import("@/pages/dashboard/SettingsPage.js").then((m) => ({ default: m.SettingsPage })));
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
        <Route path="cart" element={<CartPage />} />
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="admin-login" element={<AdminLoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route path="suppliers" element={<SuppliersPage />} />
        <Route path="suppliers/:slug" element={<SupplierProfilePage />} />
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

      <Route path="account" element={<RequireAuth role="BUYER"><BuyerLayout /></RequireAuth>}>
        <Route index element={<AccountPage />} />
        <Route path="inquiries" element={<BuyerInquiriesPage />} />
        <Route path="quotations" element={<BuyerQuotationsPage />} />
        <Route path="orders" element={<BuyerOrdersPage />} />
        <Route path="saved" element={<BuyerSavedPage />} />
        <Route path="profile" element={<BuyerProfilePage />} />
        <Route path="security" element={<BuyerSecurityPage />} />
      </Route>

      <Route path="dashboard" element={<RequireAuth role="SUPPLIER"><DashboardLayout /></RequireAuth>}>
        <Route index element={<DashboardOverviewPage />} />
        <Route path="products" element={<DashboardProductsPage />} />
        <Route path="products/new" element={<NewProductPage />} />
        <Route path="products/pending" element={<PendingProductsPage />} />
        <Route path="products/rejected" element={<RejectedProductsPage />} />
        <Route path="products/:id" element={<EditProductPage />} />
        <Route path="orders" element={<OrdersPage />} />
        <Route path="orders/:id" element={<OrderDetailPage />} />
        <Route path="quotations" element={<QuotationsPage />} />
        <Route path="messages" element={<MessagesPage />} />
        <Route path="inquiries" element={<MessagesPage />} />
        <Route path="payments" element={<PaymentsPage />} />
        <Route path="profile" element={<DashboardProfilePage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>

      <Route path="admin" element={<RequireAuth role="ADMIN"><AdminLayout /></RequireAuth>}>
        <Route index element={<AdminOverviewPage />} />
        <Route path="supplier-quotations" element={<AdminSupplierQuotationsPage />} />
        <Route path="supplier-quotations/:id" element={<AdminReviewDetailPage />} />
        <Route path="lead-quotation" element={<AdminQuotationLeadsPage key="lead-quotation" sourceMode="GUEST" />} />
        <Route path="registered-buyers-quotations" element={<AdminQuotationLeadsPage key="registered-buyers-quotations" sourceMode="REGISTERED" />} />
        <Route path="lead-users" element={<AdminLeadUsersPage />} />
        <Route path="guest-leads" element={<Navigate to="/admin/lead-quotation" replace />} />
        <Route path="registered-buyer-leads" element={<Navigate to="/admin/registered-buyers-quotations" replace />} />
        <Route path="quotation-leads" element={<Navigate to="/admin/lead-quotation" replace />} />
        <Route path="buyer-quotations" element={<Navigate to="/admin/lead-quotation" replace />} />
        <Route path="suppliers" element={<AdminSuppliersPage />} />
        <Route path="buyers" element={<AdminBuyersPage />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="products/new" element={<AdminNewProductPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="reviews" element={<Navigate to="/admin/supplier-quotations" replace />} />
        <Route path="reviews/:id" element={<AdminReviewDetailPage />} />
        <Route path="users" element={<Navigate to="/admin/suppliers" replace />} />
        <Route path="inventory" element={<Navigate to="/admin/products" replace />} />
        <Route path="manufacturers" element={<Navigate to="/admin/products" replace />} />
        <Route path="brands" element={<Navigate to="/admin/products" replace />} />
        <Route path="machinery" element={<Navigate to="/admin/products" replace />} />
      </Route>
    </Routes>
  );
}
