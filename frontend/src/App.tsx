import { useEffect, useLayoutEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import "boxicons/css/boxicons.min.css";
import { trackPageView } from "./lib/analytics.ts";

import Home from "./pages/Home.tsx";
import Events from "./pages/Events.tsx";
import EventDetail from "./pages/EventDetail.tsx";
import Accommodation from "./pages/Accommodation.tsx";
import ContactUs from "./pages/ContactUs.tsx";
import Committee from "./pages/Committee.tsx";
import AdminOverview from "./pages/admin/AdminOverview.tsx";
import AdminEvents from "./pages/admin/AdminEvents.tsx";
import AdminSectionPlaceholder from "./pages/admin/AdminSectionPlaceholder.tsx";
import CustomCursor from "./components/CustomCursor.tsx";
import Register from "./pages/Register.tsx";
import RegistrationPaused from "./pages/RegistrationPaused.tsx";
import { REGISTRATION_PAUSED } from "./config/serviceAvailability.ts";
import Dev from "./pages/Dev.tsx";
import NotFound from "./pages/NotFound.tsx";

type PaymentsPage = "verification" | "records";

function AdminPaymentsRoute() {
  const { paymentPage } = useParams();
  if (!paymentPage) {
    let lastPage: PaymentsPage = "verification";
    try {
      const savedPage = window.localStorage.getItem(
        "sristi-admin-payments-last-page",
      );
      if (savedPage === "records" || savedPage === "verification") {
        lastPage = savedPage;
      }
    } catch {
      // Keep the default page if browser storage is unavailable.
    }
    return <Navigate to={`/admin/payments/${lastPage}`} replace />;
  }

  if (paymentPage !== "verification" && paymentPage !== "records") {
    return <NotFound />;
  }

  return (
    <AdminSectionPlaceholder
      section="payments"
      paymentPage={paymentPage as PaymentsPage}
    />
  );
}

function AppRoutes() {
  const { pathname } = useLocation();
  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  return (
    <>
      {!isAdminRoute && <CustomCursor />}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/events" element={<Events />} />
        <Route path="/events/:eventSlug" element={<EventDetail />} />
        <Route path="/accommodation" element={<Accommodation />} />
        <Route path="/contact_us" element={<ContactUs />} />
        <Route path="/committee" element={<Committee />} />
        <Route path="/dev" element={<Dev />} />
        <Route path="/register" element={REGISTRATION_PAUSED ? <RegistrationPaused /> : <Register />} />
        {/* Public leaderboard route paused until the results page is scheduled. */}
        <Route path="/admin" element={<AdminOverview />} />
        <Route path="/admin/events" element={<AdminEvents />} />
        <Route
          path="/admin/registrations"
          element={<AdminSectionPlaceholder section="registrations" />}
        />
        <Route
          path="/admin/attendance"
          element={<AdminSectionPlaceholder section="attendance" />}
        />
        <Route
          path="/admin/results"
          element={<AdminSectionPlaceholder section="results" />}
        />
        <Route
          path="/admin/payments/:paymentPage?"
          element={<AdminPaymentsRoute />}
        />
        <Route
          path="/admin/admins"
          element={<AdminSectionPlaceholder section="admins" />}
        />
        <Route
          path="/admin/settings"
          element={<AdminSectionPlaceholder section="settings" />}
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
