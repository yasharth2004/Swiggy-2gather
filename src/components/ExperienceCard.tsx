import { Star } from 'lucide-react';
import { AvatarGroup, type AvatarGroupMember } from './AvatarGroup';
import { Badge } from './Badge';
import { Button } from './Button';
import { Card } from './Card';
import type { Experience } from '@/types';

export interface ExperienceCardProps {
  experience: Experience;
  interestedFriends?: AvatarGroupMember[];
  actionLabel?: string;
  onAction?: (experience: Experience) => void;
  onSelect?: (experience: Experience) => void;
  showCuisine?: boolean;
}

function formatInterestedCopy(friends: AvatarGroupMember[], fallback: string): string {
  if (friends.length === 0) return fallback;
  if (friends.length === 1) return `${friends[0].name} interested`;
  if (friends.length === 2) return `${friends[0].name} & ${friends[1].name}`;
  return `${friends[0].name} & ${friends.length - 1} others`;
}

export function ExperienceCard({
  experience,
  interestedFriends = [],
  actionLabel = 'Create plan',
  onAction,
  onSelect,
  showCuisine = true,
}: ExperienceCardProps) {
  return (
    <Card
      as="article"
      variant="sunset"
      padding="none"
      interactive={Boolean(onSelect)}
      className="g-exp-card"
      tabIndex={onSelect ? 0 : undefined}
      onClick={onSelect ? () => onSelect(experience) : undefined}
      onKeyDown={
        onSelect
          ? (event) => {
              if (
                event.target === event.currentTarget &&
                (event.key === 'Enter' || event.key === ' ')
              ) {
                event.preventDefault();
                onSelect(experience);
              }
            }
          : undefined
      }
    >
      <div className="g-exp-card__media">
        <img
          src={experience.imageUrl}
          alt={experience.title}
          className="g-exp-card__img"
          loading="lazy"
        />

        <span className="g-exp-card__top-left">
          <Badge tone="glass" size="sm">
            {experience.platform}
          </Badge>
        </span>

        <div className="g-exp-card__top-right">
          <Badge tone="glass" size="sm" aria-label={`Rated ${experience.rating} out of 5`}>
            <Star size={12} fill="currentColor" aria-hidden="true" />
            <span className="tabular-nums">{experience.rating.toFixed(1)}</span>
          </Badge>
          <Badge tone="orange" size="sm">
            <span className="tabular-nums">{experience.matchPercent}% match</span>
          </Badge>
        </div>
      </div>

      <div className="g-exp-card__body">
        <div>
          <h3 className="g-exp-card__title">{experience.title}</h3>
          <p className="g-exp-card__meta">
            {showCuisine ? `${experience.cuisineOrGenre} · ` : `${experience.dateLabel} · `}
            {experience.neighborhood} · {experience.distanceKm} km · ₹{experience.pricePerPerson}/person
          </p>
        </div>

        <div className="g-exp-card__chips">
          {experience.timeSlots.slice(0, 3).map((slot) => (
            <span key={slot} className="g-slot-pill">
              {slot}
            </span>
          ))}
          {experience.urgencyNote ? (
            <Badge tone="amber" size="sm">
              {experience.urgencyNote}
            </Badge>
          ) : (
            <Badge tone="mint" size="sm">
              {experience.availabilityLabel}
            </Badge>
          )}
        </div>

        <footer className="g-exp-card__footer">
          <div className="g-exp-card__social">
            {interestedFriends.length > 0 && (
              <AvatarGroup members={interestedFriends} size="xs" max={3} />
            )}
            <span className="g-exp-card__social-text">
              {formatInterestedCopy(interestedFriends, experience.neighborhood)}
            </span>
          </div>

          {onAction && (
            <Button
              size="sm"
              variant="primary"
              onClick={(event) => {
                event.stopPropagation();
                onAction(experience);
              }}
            >
              {actionLabel}
            </Button>
          )}
        </footer>
      </div>
    </Card>
  );
}
