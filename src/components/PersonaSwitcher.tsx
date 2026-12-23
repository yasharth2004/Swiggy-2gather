import { Check, ChevronDown, LogIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import { useToast } from './Toast';
import { useDemoRole } from '@/context/DemoRoleContext';
import { ROUTES } from '@/routes/paths';
import { cn } from '@/utils/cn';

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] || name;
}

function roleLabel(role: 'admin' | 'customer'): string {
  return role === 'admin' ? 'Admin' : 'Member';
}

export interface PersonaSwitcherProps {
  className?: string;
}

/**
 * Compact header dropdown allowing judges/invigilators to switch between all
 * 5 seeded demo personas from any screen without navigating back to /login.
 */
export function PersonaSwitcher({ className }: PersonaSwitcherProps) {
  const { user, demoUsers, backendStatus, loginAsDemoUser, isSwitching } = useDemoRole();
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelect = async (userId: string) => {
    const target = demoUsers.find((item) => item.id === userId);
    setOpen(false);
    if (!target || target.id === user.id) return;

    try {
      const session = await loginAsDemoUser(userId);
      showToast({
        title: `Switched to ${firstNameOf(session.user.name)}`,
        description: `Viewing as ${roleLabel(session.user.role)} (${session.simulated ? 'mock mode' : 'live session'}).`,
        tone: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Could not switch user',
        description: err instanceof Error ? err.message : 'Backend session request failed.',
        tone: 'error',
      });
    }
  };

  const statusText =
    backendStatus === 'live'
      ? 'Connected'
      : backendStatus === 'mock'
        ? 'Mock mode'
        : 'Offline';

  const statusTone =
    backendStatus === 'live' ? 'mint' : backendStatus === 'mock' ? 'orange' : 'amber';

  return (
    <div ref={containerRef} className={cn('persona-switcher', className)}>
      <button
        type="button"
        className="persona-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Switch user (current: ${user.name}, ${roleLabel(user.role)})`}
        onClick={() => setOpen((prev) => !prev)}
        disabled={isSwitching}
      >
        <Avatar
          src={user.avatarUrl}
          name={user.name}
          size="xs"
          ring={user.role === 'admin' ? 'sunset' : 'none'}
        />
        <span className="persona-trigger__text">
          <span className="persona-trigger__name">{firstNameOf(user.name)}</span>
          <span className="persona-trigger__action">Switch user</span>
        </span>
        <ChevronDown size={14} className="persona-trigger__chevron" aria-hidden="true" />
      </button>

      {open && (
        <div className="persona-menu" role="menu" aria-label="Switch demo user">
          <div className="persona-menu__header">
            <span className="persona-menu__title">Switch demo user</span>
            <Badge tone={statusTone} size="sm">
              {statusText}
            </Badge>
          </div>

          <div className="persona-menu__list">
            {demoUsers.map((person) => {
              const isActive = person.id === user.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isActive}
                  className={cn('persona-option', isActive && 'persona-option--active')}
                  onClick={() => void handleSelect(person.id)}
                >
                  <Avatar
                    src={person.avatarUrl}
                    name={person.name}
                    size="sm"
                    ring={person.role === 'admin' ? 'sunset' : 'none'}
                  />
                  <span className="persona-option__info">
                    <span className="persona-option__name">{person.name}</span>
                    <span className="persona-option__role">
                      {person.role === 'admin' ? 'Admin (Host)' : 'Member'} · {person.neighborhood}
                    </span>
                  </span>
                  {isActive && (
                    <Check size={16} className="persona-option__check" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="persona-menu__footer">
            <Link
              to={ROUTES.LOGIN}
              className="persona-menu__link"
              onClick={() => setOpen(false)}
            >
              <LogIn size={14} aria-hidden="true" />
              <span>Open login screen</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
