import {
  CalendarCheck2,
  Compass,
  Home,
  Plus,
  UserRound,
} from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  AppHeader,
  Button,
  MobileBottomNavigation,
  PersonaSwitcher,
  type AppHeaderNavItem,
} from '@/components';
import { useAvailability } from '@/hooks';
import { useLocationContext } from '@/context/LocationContext';
import { ROUTES } from '@/routes/paths';

const PRIMARY_NAV: AppHeaderNavItem[] = [
  { label: 'Home', to: ROUTES.HOME, icon: <Home size={18} />, end: true },
  { label: 'Explore', to: ROUTES.EXPLORE, icon: <Compass size={18} /> },
  { label: 'Plans', to: ROUTES.PLAN_ROOM, icon: <CalendarCheck2 size={18} />, showDot: true },
  { label: 'Profile', to: ROUTES.PROFILE, icon: <UserRound size={18} /> },
];

export function AppLayout() {
  const { isDownTonight, toggleAvailability } = useAvailability(true);
  const { location, openLocationPicker } = useLocationContext();
  const navigate = useNavigate();

  return (
    <div className="app-shell">
      <AppHeader
        logoTo={ROUTES.LANDING}
        locationLabel={location.label}
        onLocationClick={openLocationPicker}
        navItems={PRIMARY_NAV}
        rightSlot={
          <>
            <button
              type="button"
              className="status-toggle"
              aria-pressed={isDownTonight}
              onClick={() => toggleAvailability(location.neighborhood)}
            >
              <span
                className={
                  isDownTonight
                    ? 'status-dot status-dot--online'
                    : 'status-dot status-dot--offline'
                }
                aria-hidden="true"
              />
              <span className="wide-only-inline">
                {isDownTonight ? 'Down for tonight' : 'Busy tonight'}
              </span>
              <span className="sr-only">
                {isDownTonight ? 'Currently down for tonight' : 'Currently busy tonight'}
              </span>
            </button>

            <Button
              size="sm"
              variant="primary"
              leftIcon={<Plus size={15} />}
              onClick={() => navigate(ROUTES.CREATE_PLAN)}
            >
              Plan
            </Button>

            <PersonaSwitcher />
          </>
        }
      />

      <main className="app-main">
        <div className="container">
          <Outlet />
        </div>
      </main>

      <MobileBottomNavigation items={PRIMARY_NAV} />
    </div>
  );
}
