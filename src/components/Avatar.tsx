import { cn } from '@/utils/cn';
import type { FriendStatus } from '@/types';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarRing = 'none' | 'sunset' | 'emerald';

export interface AvatarProps {
  src?: string;
  name: string;
  size?: AvatarSize;
  ring?: AvatarRing;
  status?: FriendStatus;
  className?: string;
  decorative?: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function Avatar({
  src,
  name,
  size = 'md',
  ring = 'none',
  status,
  className,
  decorative = false,
}: AvatarProps) {
  const statusLabel =
    status === 'available'
      ? 'available'
      : status === 'pending'
        ? 'pending response'
        : status === 'busy'
          ? 'busy'
          : undefined;

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : statusLabel ? `${name}, ${statusLabel}` : name}
      className={cn(
        'g-avatar',
        `g-avatar--${size}`,
        ring === 'sunset' && 'g-avatar--ring',
        ring === 'emerald' && 'g-avatar--ring-emerald',
        className
      )}
    >
      <span className="g-avatar__frame">
        {src ? (
          <img src={src} alt={decorative ? '' : name} className="g-avatar__img" />
        ) : (
          <span aria-hidden="true">{getInitials(name)}</span>
        )}
      </span>
      {status && (
        <span className={cn('g-avatar__status', `g-avatar__status--${status}`)} aria-hidden="true" />
      )}
    </span>
  );
}
