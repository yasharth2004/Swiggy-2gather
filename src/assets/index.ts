import avatarAarav from './avatar-aarav.jpg';
import avatarAnanya from './avatar-ananya.jpg';
import avatarKabir from './avatar-kabir.jpg';
import avatarRahul from './avatar-rahul.jpg';
import avatarSneha from './avatar-sneha.jpg';
import cityBengaluruNightlife from './city-bengaluru-nightlife.jpg';
import venueCourtyardBistro from './venue-courtyard-bistro.jpg';
import venueRooftopDining from './venue-rooftop-dining.jpg';
import venueRooftopLiveMusic from './venue-rooftop-live-music.jpg';
import venueStandupComedy from './venue-standup-comedy.jpg';
import venueToitBrewpub from './venue-toit-brewpub.jpg';

export const ASSETS = {
  avatars: {
    aarav: avatarAarav,
    ananya: avatarAnanya,
    kabir: avatarKabir,
    rahul: avatarRahul,
    sneha: avatarSneha,
  },
  venues: {
    rooftopLiveMusic: venueRooftopLiveMusic,
    rooftopDining: venueRooftopDining,
    toitBrewpub: venueToitBrewpub,
    standupComedy: venueStandupComedy,
    courtyardBistro: venueCourtyardBistro,
  },
  city: {
    bengaluruNightlife: cityBengaluruNightlife,
  },
} as const;
