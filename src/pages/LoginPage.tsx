import { ArrowLeft, ArrowRight, ChevronDown, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar, Badge, BrandLogo } from '@/components';
import { useDemoRole } from '@/context/DemoRoleContext';
import { ROUTES } from '@/routes/paths';

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

export function LoginPage() {
  const navigate = useNavigate();
  const { user, demoUsers, backendStatus, loginAsDemoUser, refreshDemoUsers } = useDemoRole();

  const [selectedUserId, setSelectedUserId] = useState<string>(
    () => user?.id || demoUsers[0]?.id || 'u-aarav'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void refreshDemoUsers().then((users) => {
      if (users.length > 0 && !users.some((item) => item.id === selectedUserId)) {
        setSelectedUserId(users[0].id);
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selectedUser =
    demoUsers.find((item) => item.id === selectedUserId) ?? demoUsers[0] ?? user;
  const selectedFirstName = firstNameOf(selectedUser.name);
  const isSelectedAdmin = selectedUser.role === 'admin';

  const statusMeta =
    backendStatus === 'live'
      ? { label: 'Backend connected', className: 'login-status-pill--live' }
      : backendStatus === 'mock'
        ? { label: 'Mock mode', className: 'login-status-pill--mock' }
        : { label: 'Backend offline', className: 'login-status-pill--offline' };

  const handleContinue = async (destination: string) => {
    setError(null);
    setIsSubmitting(true);
    try {
      await loginAsDemoUser(selectedUser.id);
      navigate(destination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not start a demo session. Please check the backend server.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-shell">
        <div className="login-topbar">
          <BrandLogo to={ROUTES.LANDING} height={36} />
          <Link to={ROUTES.HOME} className="login-back-link">
            <ArrowLeft size={15} aria-hidden="true" />
            <span>Back to app</span>
          </Link>
        </div>

        <section className="login-card" aria-labelledby="demo-login-title">
          <header className="login-header">
            <div className="login-badge-row">
              <span className="login-proto-badge">
                <Sparkles size={13} aria-hidden="true" />
                <span>Prototype mode · No password required</span>
              </span>
            </div>

            <h1 id="demo-login-title" className="login-title">
              Choose a demo account
            </h1>
            <p className="login-subtitle">
              Switch between seeded Swiggy 2gather personas to test group planning, live sync, and
              role-based admin analytics.
            </p>
          </header>

          <div className="login-field-group">
            <div className="login-field-header">
              <label htmlFor="demo-user-select" className="login-field-label">
                Select persona
              </label>
              <span
                className={`login-status-pill ${statusMeta.className}`}
                role="status"
                aria-live="polite"
              >
                <span className="login-status-dot" aria-hidden="true" />
                <span>{statusMeta.label}</span>
              </span>
            </div>

            <div className="login-select-wrap">
              <select
                id="demo-user-select"
                className="login-select"
                value={selectedUser.id}
                onChange={(event) => {
                  setError(null);
                  setSelectedUserId(event.target.value);
                }}
              >
                {demoUsers.map((person) => {
                  const displayLabel =
                    person.label ||
                    `${firstNameOf(person.name)} — ${
                      person.role === 'admin' ? 'Admin (Host)' : 'Member'
                    }`;
                  return (
                    <option key={person.id} value={person.id}>
                      {displayLabel}
                    </option>
                  );
                })}
              </select>
              <ChevronDown size={18} className="login-select-chevron" aria-hidden="true" />
            </div>
          </div>

          <div className="login-preview" aria-label="Selected persona details">
            <Avatar
              src={selectedUser.avatarUrl}
              name={selectedUser.name}
              size="lg"
              ring={isSelectedAdmin ? 'sunset' : 'none'}
            />
            <div className="login-preview__info">
              <div className="login-preview__name-row">
                <p className="login-preview__name">{selectedUser.name}</p>
                <Badge tone={isSelectedAdmin ? 'orange' : 'neutral'} size="sm">
                  {isSelectedAdmin ? 'Admin' : 'Member'}
                </Badge>
              </div>
              <p className="login-preview__email">{selectedUser.email}</p>
              <p className="login-preview__meta">
                {selectedUser.neighborhood}, {selectedUser.city}
              </p>
            </div>
          </div>

          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}

          <div className="login-actions">
            <button
              type="button"
              className="login-submit-btn"
              disabled={isSubmitting}
              onClick={() => void handleContinue(ROUTES.HOME)}
            >
              <span>{isSubmitting ? 'Starting session…' : `Continue as ${selectedFirstName}`}</span>
              {!isSubmitting && <ArrowRight size={17} aria-hidden="true" />}
            </button>

            {isSelectedAdmin && (
              <button
                type="button"
                className="login-admin-link"
                disabled={isSubmitting}
                onClick={() => void handleContinue(ROUTES.ADMIN_ANALYTICS)}
              >
                <ShieldCheck size={16} aria-hidden="true" />
                <span>Open admin dashboard</span>
              </button>
            )}
          </div>
        </section>

        <p className="login-footnote">
          Sessions are stored per browser tab so you can open two tabs logged in as different
          users simultaneously to verify live sync.
        </p>
      </div>
    </main>
  );
}
