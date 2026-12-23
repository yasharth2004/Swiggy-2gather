import { Avatar, type AvatarSize } from './Avatar';
import { cn } from '@/utils/cn';

export interface AvatarGroupMember {
  id: string;
  name: string;
  avatarUrl?: string;
}

export interface AvatarGroupProps {
  members: AvatarGroupMember[];
  max?: number;
  size?: Extract<AvatarSize, 'xs' | 'sm' | 'md'>;
  label?: string;
  className?: string;
}

export function AvatarGroup({
  members,
  max = 4,
  size = 'xs',
  label,
  className,
}: AvatarGroupProps) {
  const visible = members.slice(0, max);
  const overflowCount = Math.max(0, members.length - visible.length);
  const accessibleLabel = label ?? members.map((member) => member.name).join(', ');

  return (
    <div
      className={cn('g-avatar-group', className)}
      role="group"
      aria-label={accessibleLabel}
    >
      {visible.map((member) => (
        <Avatar
          key={member.id}
          src={member.avatarUrl}
          name={member.name}
          size={size}
          decorative
        />
      ))}
      {overflowCount > 0 && (
        <span
          className={cn('g-avatar-group__overflow', `g-avatar-group__overflow--${size}`)}
          aria-label={`${overflowCount} more people`}
        >
          +{overflowCount}
        </span>
      )}
    </div>
  );
}
