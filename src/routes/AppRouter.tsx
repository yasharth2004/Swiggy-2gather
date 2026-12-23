import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AdminLayout, AppLayout, PublicLayout } from '@/layouts';
import {
  AdminAnalyticsPage,
  BookingConfirmationPage,
  CreateSharedPlanPage,
  DesignSystemPage,
  ExplorePage,
  GroupCheckoutPage,
  HomeDiscoverPage,
  LandingPage,
  LoginPage,
  NotFoundPage,
  PlanRoomPage,
  ProfilePage,
} from '@/pages';
import { ROUTES } from '@/routes/paths';

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Marketing Entry Point (no app nav or mobile bottom nav) */}
        <Route element={<PublicLayout />}>
          <Route path={ROUTES.LANDING} element={<LandingPage />} />
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
        </Route>

        {/* Consumer Application */}
        <Route element={<AppLayout />}>
          <Route path={ROUTES.HOME} element={<HomeDiscoverPage />} />
          <Route path={ROUTES.EXPLORE} element={<ExplorePage />} />
          <Route path={ROUTES.CREATE_PLAN} element={<CreateSharedPlanPage />} />
          <Route path={ROUTES.PLAN_ROOM_BY_ID} element={<PlanRoomPage />} />
          <Route path={ROUTES.GROUP_CHECKOUT_BY_PLAN} element={<GroupCheckoutPage />} />
          <Route path={ROUTES.GROUP_CHECKOUT} element={<GroupCheckoutPage />} />
          <Route path={ROUTES.BOOKING_BY_ID} element={<BookingConfirmationPage />} />
          <Route path={ROUTES.BOOKING_CONFIRMATION} element={<BookingConfirmationPage />} />
          <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
          <Route path={ROUTES.DESIGN_SYSTEM} element={<DesignSystemPage />} />
        </Route>

        {/* Admin BI Dashboard (separate layout & mock RBAC gate) */}
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.ADMIN_ANALYTICS} element={<AdminAnalyticsPage />} />
        </Route>

        {/* Global 404 Fallback */}
        <Route element={<PublicLayout />}>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
