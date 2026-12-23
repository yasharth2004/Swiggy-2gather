import {
  Activity,
  ArrowLeft,
  BarChart3,
  Layers,
  Menu,
  Shield,
  TrendingUp,
} from 'lucide-react';
import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import {
  AppHeader,
  Badge,
  Button,
  IconButton,
  PersonaSwitcher,
  Sidebar,
  type SidebarItem,
} from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { ROUTES } from '@/routes/paths';

export interface AdminOutletContext {
  activeSection: string;
}

const ADMIN_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: <BarChart3 size={18} /> },
  { id: 'funnel', label: 'Conversion funnel', icon: <TrendingUp size={18} /> },
  { id: 'crossplatform', label: 'Cross-platform', icon: <Layers size={18} /> },
  { id: 'momentum', label: 'Momentum Engine', icon: <Activity size={18} /> },
] as const;

export function AdminLayout() {
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { role, toggleRole } = useDemoRole();
  const navigate = useNavigate();

  const sidebarItems: SidebarItem[] = ADMIN_SECTIONS.map((section) => ({
    id: section.id,
    label: section.label,
    icon: section.icon,
    active: activeSection === section.id,
    onClick: () => {
      setActiveSection(section.id);
      const target = document.getElementById(`bi-${section.id}`);
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
  }));

  return (
    <div className="admin-shell">
      <AppHeader
        logoTo={ROUTES.ADMIN_ANALYTICS}
        brandSubtitle="Business intelligence"
        containerClassName="container--admin"
        leftSlot={
          <span className="sidebar-toggle-btn">
            <IconButton
              label="Open analytics navigation"
              icon={<Menu size={18} />}
              variant="surface"
              size="sm"
              onClick={() => setSidebarOpen(true)}
            />
          </span>
        }
        rightSlot={
          <>
            <Button
              size="sm"
              variant="soft"
              leftIcon={<Shield size={14} />}
              onClick={toggleRole}
              title="Toggle mock role for demo"
            >
              <span className="desktop-only-inline">
                Role: {role === 'admin' ? 'Demo Admin' : 'Customer'}
              </span>
              <span className="sr-only">Toggle simulated role</span>
            </Button>
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<ArrowLeft size={15} />}
              onClick={() => navigate(ROUTES.HOME)}
            >
              <span className="desktop-only-inline">Back to app</span>
              <span className="sr-only">Back to consumer app</span>
            </Button>
            <PersonaSwitcher />
          </>
        }
      />

      <div className="admin-body">
        <Sidebar
          title="BI Sections"
          items={sidebarItems}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          footer={
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Badge tone="amber" size="sm">Simulated demo data</Badge>
              <p style={{ fontSize: 'var(--text-body-sm)', color: 'var(--color-on-surface-muted)' }}>
                Mock role check only. Enforce real authorization on the backend.
              </p>
            </div>
          }
        />

        <main className="admin-main">
          <div className="container container--admin">
            <Outlet context={{ activeSection } satisfies AdminOutletContext} />
          </div>
        </main>
      </div>
    </div>
  );
}
