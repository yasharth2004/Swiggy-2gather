import type { ReactNode } from 'react';
import { Avatar } from './Avatar';
import { Badge } from './Badge';
import type { Friend } from '@/types';
import { cn } from '@/utils/cn';

export interface FriendStatusCardProps {
  friend: Friend;
  layout?: 'compact' | 'row';
  action?: ReactNode;
  onClick?: (friend: Friend) => void;
}

export function FriendStatusCard({
  friend,
  layout = 'compact',
  action,
  onClick,
}: FriendStatusCardProps) {
  const status = friend.status ?? (friend.availableTonight ? 'available' : 'busy');
  const ring = status === 'available' ? 'sunset' : 'none';
  const isInteractive = Boolean(onClick);

  if (layout === 'row') {
    return (
      <div className="g-friend-card g-friend-card--row">
        <div className="g-friend-card__info">
          <Avatar
            src={friend.avatarUrl}
            name={friend.name}
            size="md"
            ring={ring}
            status={status}
          />
          <div className="g-friend-card__text">
            <span className="g-friend-card__name">{friend.name}</span>
            <span className="g-friend-card__vibe">{friend.subtitle ?? friend.vibe}</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <Badge tone={status === 'available' ? 'mint' : status === 'pending' ? 'amber' : 'neutral'} size="sm">
            {status === 'available' ? 'Free tonight' : status === 'pending' ? 'Pending' : 'Busy'}
          </Badge>
          {action}
        </div>
      </div>
    );
  }

  const content = (
    <>
      <Avatar
        src={friend.avatarUrl}
        name={friend.name}
        size="lg"
        ring={ring}
        status={status}
      />
      <span className="g-friend-card__name">
        {friend.name} · {friend.vibe}
      </span>
    </>
  );

  if (isInteractive) {
    return (
      <button
        type="button"
        onClick={() => onClick?.(friend)}
        className={cn('g-friend-card g-friend-card--interactive')}
        aria-label={`${friend.name}, ${friend.vibe}, ${status}`}
      >
        {content}
      </button>
    );
  }

  return <div className="g-friend-card">{content}</div>;
}
