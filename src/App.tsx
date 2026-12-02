import { Route, Routes } from "react-router-dom";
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
import { AboutPage, CheckoutPage, ContactPage, FaqPage, PrivacyPage, ShippingReturnsPage, TermsPage } from "@/pages/site/StaticPages.js";

function NotFound() { return <div className="state-page"><span className="section-number">404</span><h1>Page not<br /><em>found.</em></h1><p>The page you are looking for does not exist or has moved.</p></div>; }

export function App() { return <Routes>
  <Route element={<SiteLayout />}>
    <Route index element={<HomePage />} /><Route path="marketplace" element={<MarketplacePage />} /><Route path="categories" element={<MarketplacePage />} /><Route path="search" element={<MarketplacePage />} /><Route path="products/:slug" element={<ProductPage />} /><Route path="suppliers" element={<SuppliersPage />} /><Route path="suppliers/:slug" element={<SupplierProfilePage />} /><Route path="cart" element={<CartPage />} /><Route path="wishlist" element={<CartPage />} /><Route path="checkout" element={<CheckoutPage />} /><Route path="order-confirmation" element={<CheckoutPage />} /><Route path="login" element={<LoginPage />} /><Route path="register" element={<RegisterPage />} />
    <Route path="about" element={<AboutPage />} /><Route path="contact" element={<ContactPage />} /><Route path="faq" element={<FaqPage />} /><Route path="privacy" element={<PrivacyPage />} /><Route path="shipping-returns" element={<ShippingReturnsPage />} /><Route path="terms" element={<TermsPage />} />
    <Route path="account" element={<RequireAuth role="BUYER"><AccountPage /></RequireAuth>} /><Route path="account/inquiries" element={<RequireAuth role="BUYER"><BuyerInquiriesPage /></RequireAuth>} />
  </Route>
  <Route path="dashboard" element={<RequireAuth role="SUPPLIER"><DashboardLayout /></RequireAuth>}><Route index element={<DashboardOverviewPage />} /><Route path="products" element={<DashboardProductsPage />} /><Route path="products/new" element={<NewProductPage />} /><Route path="products/:id" element={<EditProductPage />} /><Route path="inquiries" element={<DashboardInquiriesPage />} /><Route path="profile" element={<DashboardProfilePage />} /></Route>
  <Route path="admin" element={<RequireAuth role="ADMIN"><AdminLayout /></RequireAuth>}><Route index element={<AdminOverviewPage />} /><Route path="reviews" element={<AdminReviewsPage />} /><Route path="reviews/:id" element={<AdminReviewDetailPage />} /><Route path="products" element={<AdminProductsPage />} /><Route path="users" element={<AdminUsersPage />} /><Route path="categories" element={<AdminCategoriesPage />} /></Route>
  <Route path="*" element={<NotFound />} />
</Routes>; }
