import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { Toaster } from "@/components/ui/sonner";
import { useEffect } from "react";

// ─── Scroll-to-top on route change ───────────────────────────────────────────
// React Router does not reset scroll position when navigating between routes.
// Without this, clicking a card on a scrolled-down page leaves the new page
// scrolled to the same offset. behavior:"instant" bypasses the
// scroll-behavior:smooth in styles.css so the jump is immediate.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

// ─── Eagerly-loaded shell components ─────────────────────────────────────────
// These are needed on the very first render of every page, so they stay in the
// initial bundle. Lazy-loading them would add a waterfall on every navigation.
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WhatsAppFloat from "@/components/WhatsAppFloat";
import ProtectedRoute from "@/components/ProtectedRoute";
import AdminLayout from "@/components/AdminLayout";

// ─── Eagerly-loaded home page ─────────────────────────────────────────────────
// Home is the entry point for most visitors. Keeping it eager means the initial
// JS chunk renders the full homepage without any additional network request.
import Home from "@/pages/Home";

// ─── Lazily-loaded public pages ───────────────────────────────────────────────
// Each lazy() call becomes a separate JS chunk. The browser fetches a chunk only
// when the user actually navigates to that route.
const CategoryPage    = lazy(() => import("@/pages/CategoryPage"));
const ServicePage     = lazy(() => import("@/pages/ServicePage"));
const About           = lazy(() => import("@/pages/About"));
const TemplateDetails = lazy(() => import("@/pages/TemplateDetails"));
const SearchPage      = lazy(() => import("@/pages/SearchPage"));
const BlogList        = lazy(() => import("@/pages/BlogList"));
const BlogDetail      = lazy(() => import("@/pages/BlogDetail"));
const NotFound        = lazy(() => import("@/pages/NotFound"));

// ─── Lazily-loaded auth page ──────────────────────────────────────────────────
const Login           = lazy(() => import("@/pages/Login"));

// ─── Lazily-loaded admin pages ────────────────────────────────────────────────
// These carry the richest dependencies (form libraries, blog editor, etc.) and
// are never needed by a regular visitor, so they are the highest-value split.
const AdminDashboard    = lazy(() => import("@/pages/AdminDashboard"));
const AdminTemplates    = lazy(() => import("@/pages/AdminTemplates"));
const AdminCategories   = lazy(() => import("@/pages/AdminCategories"));
const AdminTemplateForm = lazy(() => import("@/pages/AdminTemplateForm"));
const AdminServices     = lazy(() => import("@/pages/AdminServices"));
const AdminBlogs        = lazy(() => import("@/pages/AdminBlogs"));
const AdminBlogForm     = lazy(() => import("@/pages/AdminBlogForm"));
const AdminEnquiries    = lazy(() => import("@/pages/AdminEnquiries"));

// ─── Minimal loading fallback ─────────────────────────────────────────────────
// Shown only while a lazy chunk is still downloading (typically <200 ms on a
// fast connection, a second or two on a slow one). Fixed-position so it adds
// zero layout space and cannot cause CLS.
function PageLoader() {
  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.5rem",
        right: "1.5rem",
        zIndex: 9999,
        width: "1.25rem",
        height: "1.25rem",
        borderRadius: "9999px",
        border: "2px solid transparent",
        borderTopColor: "#c9a227",
        animation: "spin 0.7s linear infinite",
      }}
      aria-label="Loading page…"
      role="status"
    />
  );
}

export default function App() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith("/om-admin");

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <ScrollToTop />
      {!isAdmin && <Navbar />}
      <main className="flex-1">
        {/*
          Suspense is placed INSIDE AnimatePresence so that:
          - AnimatePresence can still play exit animations for the previous page
            while the next page's chunk is loading.
          - The PageLoader fallback is only shown if the chunk hasn't arrived yet
            by the time AnimatePresence is ready to mount the next route.
          Nesting: AnimatePresence → Suspense → Routes
        */}
        <AnimatePresence mode="wait">
          <Suspense fallback={<PageLoader />}>
            <Routes location={location} key={location.pathname}>
              <Route path="/" element={<Home />} />
              <Route path="/category/:slug" element={<CategoryPage />} />
              <Route path="/collection/:type" element={<CategoryPage />} />
              <Route path="/service/:slug" element={<ServicePage />} />
              <Route path="/template/:slug" element={<TemplateDetails />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/about" element={<About />} />
              <Route path="/blog" element={<BlogList />} />
              <Route path="/blog/:slug" element={<BlogDetail />} />

              <Route path="/om-admin/login" element={<Login />} />
              <Route
                path="/om-admin"
                element={
                  <ProtectedRoute>
                    <AdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<AdminDashboard />} />
                <Route path="templates" element={<AdminTemplates />} />
                <Route path="templates/new" element={<AdminTemplateForm />} />
                <Route path="templates/:id/edit" element={<AdminTemplateForm />} />
                <Route path="categories" element={<AdminCategories />} />
                <Route path="services" element={<AdminServices />} />
                <Route path="blogs" element={<AdminBlogs />} />
                <Route path="blogs/new" element={<AdminBlogForm />} />
                <Route path="blogs/:id/edit" element={<AdminBlogForm />} />
                <Route path="enquiries" element={<AdminEnquiries />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </AnimatePresence>
      </main>
      {!isAdmin && <Footer />}
      {!isAdmin && <WhatsAppFloat />}
      <Toaster position="top-center" />
    </div>
  );
}
