import { useCallback, useEffect, useState } from 'react';
import { userService } from '@/services';

/**
 * Manages the user's "Down for tonight" live availability toggle,
 * synced with GET/PATCH /users/me/presence.
 */
export function useAvailability(initialValue = true) {
  const [isDownTonight, setIsDownTonight] = useState(initialValue);

  useEffect(() => {
    let active = true;
    void userService
      .getPresence()
      .then((presence) => {
        if (active && typeof presence?.availableTonight === 'boolean') {
          setIsDownTonight(presence.availableTonight);
        }
      })
      .catch(() => {
        // Keep initial state if presence request fails
      });
    return () => {
      active = false;
    };
  }, []);

  const updateAvailability = useCallback((nextValue: boolean, neighborhood?: string) => {
    setIsDownTonight(nextValue);
    void userService
      .updatePresence({
        availableTonight: nextValue,
        status: nextValue ? 'available' : 'busy',
        ...(neighborhood ? { neighborhood } : {}),
      })
      .catch(() => {
        // Revert only if backend explicitly fails
        setIsDownTonight((prev) => (prev === nextValue ? !nextValue : prev));
      });
  }, []);

  const toggleAvailability = useCallback(
    (neighborhood?: string) => {
      setIsDownTonight((prev) => {
        const next = !prev;
        void userService
          .updatePresence({
            availableTonight: next,
            status: next ? 'available' : 'busy',
            ...(neighborhood ? { neighborhood } : {}),
          })
          .catch(() => {
            setIsDownTonight(prev);
          });
        return next;
      });
    },
    []
  );

  return {
    isDownTonight,
    setIsDownTonight: updateAvailability,
    toggleAvailability,
  };
}
