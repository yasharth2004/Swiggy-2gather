import { Check, MapPin } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Modal } from '@/components';
import { discoveryService } from '@/services';
import type { CityLocation } from '@/types';

const FALLBACK_LOCATION: CityLocation = {
  id: 'indiranagar',
  label: 'Indiranagar, Bengaluru',
  neighborhood: 'Indiranagar',
  city: 'Bengaluru',
  freeFriendsCount: 4,
};

interface LocationContextValue {
  location: CityLocation;
  locations: CityLocation[];
  setLocationById: (id: string) => void;
  openLocationPicker: () => void;
}

const LocationContext = createContext<LocationContextValue | null>(null);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [locations, setLocations] = useState<CityLocation[]>([FALLBACK_LOCATION]);
  const [selectedId, setSelectedId] = useState<string>(FALLBACK_LOCATION.id);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void discoveryService
      .getLocations()
      .then((items) => {
        if (!active || items.length === 0) return;
        setLocations(items);
        setSelectedId((prev) => (items.some((loc) => loc.id === prev) ? prev : items[0].id));
      })
      .catch(() => {
        // Keep fallback location if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const location = useMemo(
    () => locations.find((item) => item.id === selectedId) ?? locations[0] ?? FALLBACK_LOCATION,
    [locations, selectedId]
  );

  const setLocationById = useCallback((id: string) => {
    setSelectedId(id);
    setPickerOpen(false);
  }, []);

  const openLocationPicker = useCallback(() => {
    setPickerOpen(true);
  }, []);

  const value = useMemo(
    () => ({
      location,
      locations,
      setLocationById,
      openLocationPicker,
    }),
    [location, locations, setLocationById, openLocationPicker]
  );

  return (
    <LocationContext.Provider value={value}>
      {children}
      <Modal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        title="Choose neighborhood"
        description="See friends free nearby and curated Dineout & Scenes picks."
        size="sm"
      >
        <div className="location-list" role="radiogroup" aria-label="Select neighborhood">
          {locations.map((item) => {
            const isSelected = item.id === location.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setLocationById(item.id)}
                className={
                  isSelected
                    ? 'location-option location-option--selected'
                    : 'location-option'
                }
              >
                <span className="location-option__icon" aria-hidden="true">
                  <MapPin size={16} />
                </span>
                <span className="location-option__text">
                  <span className="location-option__title">{item.neighborhood}</span>
                  <span className="location-option__meta">
                    {item.city} · {item.freeFriendsCount} friend{item.freeFriendsCount === 1 ? '' : 's'} free
                  </span>
                </span>
                {isSelected && (
                  <Check size={17} className="location-option__check" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </Modal>
    </LocationContext.Provider>
  );
}

export function useLocationContext(): LocationContextValue {
  const ctx = useContext(LocationContext);
  if (!ctx) {
    throw new Error('useLocationContext must be used within a LocationProvider');
  }
  return ctx;
}
