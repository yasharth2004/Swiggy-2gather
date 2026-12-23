'use strict';

const { getExperiences, getLocations } = require('../../data/store');
const { ERROR_CODES, SwiggyMcpError } = require('./errors');

/**
 * Map a raw Swiggy Scenes event payload into Gather's Experience model.
 * Preserves event/venue/show/ticket identifiers where returned.
 * Never fabricates prices, ratings, images, seat assignments, or confirmation codes.
 *
 * @param {object} raw
 * @param {string} [fetchedAt]
 */
function mapScenesEventToExperience(raw, fetchedAt = new Date().toISOString()) {
  const item = raw && typeof raw === 'object' ? raw : {};
  const externalId = String(item.id ?? item.eventId ?? item.event_id ?? '').trim();
  if (!externalId) return null;

  return {
    id: externalId.startsWith('scenes:') ? externalId : `scenes:${externalId}`,
    source: 'SCENES',
    externalId,
    venueId: item.venueId ?? item.venue_id ?? null,
    platform: 'Scenes',
    category: item.category ?? 'events',
    title: item.title ?? item.name ?? null,
    venue: item.venueName ?? item.venue ?? null,
    neighborhood: item.area ?? item.neighborhood ?? item.locality ?? null,
    cuisineOrGenre: item.genre ?? item.cuisineOrGenre ?? null,
    dateLabel: item.dateLabel ?? item.scheduleLabel ?? null,
    timeWindow: item.timeWindow ?? null,
    distanceKm: typeof item.distanceKm === 'number' ? item.distanceKm : null,
    pricePerPerson:
      typeof item.pricePerPerson === 'number'
        ? item.pricePerPerson
        : typeof item.minPrice === 'number'
          ? item.minPrice
          : null,
    rating: typeof item.rating === 'number' ? item.rating : null,
    matchPercent: typeof item.matchPercent === 'number' ? item.matchPercent : null,
    imageUrl: item.imageUrl ?? item.image ?? null,
    timeSlots: Array.isArray(item.timeSlots) ? item.timeSlots : null,
    availabilityLabel: item.availabilityLabel ?? null,
    interestedFriendIds: Array.isArray(item.interestedFriendIds) ? item.interestedFriendIds : [],
    lastFetchedAt: fetchedAt,
    providerMetadata: item,
  };
}

/**
 * Application-facing service for Swiggy Scenes.
 * Exposes only explicitly allowed Scenes tools and supports mock mode seamlessly.
 */
class ScenesService {
  /**
   * @param {import('./client').SwiggyMcpClientManager} clientManager
   */
  constructor(clientManager) {
    this.clientManager = clientManager;
  }

  get mode() {
    return this.clientManager.config.mode;
  }

  async discoverEvents(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const items = getExperiences().filter((e) => e.platform === 'Scenes');
      this.clientManager.traceStore?.record({
        userId,
        server: 'scenes',
        toolName: 'discover_events',
        origin: 'local-adapter',
        status: 'ok',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: `Returned ${items.length} Scenes events`,
        args: {
          ...(params.location ? { location: params.location } : {}),
        },
      });
      return { data: items, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'discover_events', params);
    const list = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.events)
        ? result.data.events
        : Array.isArray(result.data?.items)
          ? result.data.items
          : [];
    const fetchedAt = new Date().toISOString();
    const mapped = list.map((e) => mapScenesEventToExperience(e, fetchedAt)).filter(Boolean);
    return { ...result, data: mapped, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async searchEvents(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const q = String(params.query || params.q || '').trim().toLowerCase();
      const items = getExperiences().filter(
        (e) =>
          e.platform === 'Scenes' &&
          (!q || `${e.title} ${e.venue} ${e.cuisineOrGenre}`.toLowerCase().includes(q))
      );
      this.clientManager.traceStore?.record({
        userId,
        server: 'scenes',
        toolName: 'search_events',
        origin: 'local-adapter',
        status: 'ok',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: `Returned ${items.length} Scenes events`,
        args: { query: q, ...(params.location ? { locality: params.location } : {}) },
      });
      return { data: items, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'search_events', params);
    const list = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.events)
        ? result.data.events
        : Array.isArray(result.data?.items)
          ? result.data.items
          : [];
    const fetchedAt = new Date().toISOString();
    const mapped = list.map((e) => mapScenesEventToExperience(e, fetchedAt)).filter(Boolean);
    return { ...result, data: mapped, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getEventDetails(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const item = getExperiences().find((e) => e.id === params.eventId && e.platform === 'Scenes');
      this.clientManager.traceStore?.record({
        userId,
        server: 'scenes',
        toolName: 'get_event_details',
        origin: 'local-adapter',
        status: item ? 'ok' : 'error',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: item ? `Loaded ${item.title}` : `Event not found: ${params.eventId}`,
        args: { eventId: params.eventId || '' },
        errorCode: item ? null : 'NOT_FOUND',
      });
      return { data: item || null, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_event_details', params);
    return {
      ...result,
      data: mapScenesEventToExperience(result.data),
      providerMode: this.mode,
      source: 'swiggy-scenes-mcp',
    };
  }

  async getEventVenueInfo(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const item = getExperiences().find((e) => e.id === params.eventId && e.platform === 'Scenes');
      return {
        data: item ? { venue: item.venue, neighborhood: item.neighborhood } : null,
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_event_venue_info', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getEventsCollection(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const items = getExperiences().filter((e) => e.platform === 'Scenes');
      return { data: items, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_events_collection', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getSavedLocations(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: getLocations(), providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_saved_locations', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getEventShows(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const item = getExperiences().find((e) => e.id === params.eventId);
      const shows = item?.timeSlots || ['7:30 PM', '8:30 PM', '9:30 PM'];
      this.clientManager.traceStore?.record({
        userId,
        server: 'scenes',
        toolName: 'list_event_shows',
        origin: 'local-adapter',
        status: 'ok',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: `${shows.length} show times available`,
        args: {
          eventId: params.eventId || 'exp-indie-music',
          ...(params.venueId ? { venueId: params.venueId } : {}),
        },
      });
      return {
        data: shows,
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'list_event_shows', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async listEventShows(userId, params = {}) {
    return this.getEventShows(userId, params);
  }

  async createEventCart(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return {
        data: { cartId: `mock-event-cart-${Date.now()}`, status: 'pending', simulated: true, ...params },
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'create_event_cart', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getEventCart(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { cartId: params.cartId, status: 'pending', simulated: true }, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_event_cart', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getPaymentOptions(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: [], providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'get_payment_options', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async checkPaymentStatus(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'pending', simulated: true }, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'check_payment_status', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async confirmOrder(userId, params = {}, options = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'confirmed', simulated: true, ...params }, providerMode: 'mock', source: 'local-fixtures' };
    }
    if (options.userConfirmation !== true) {
      throw new SwiggyMcpError(
        ERROR_CODES.INVALID_TOOL_ARGS,
        'Explicit user confirmation is required before confirming a real Scenes order.',
        { status: 400, server: 'scenes', toolName: 'confirm_order' }
      );
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'confirm_order', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async placeEventOrder(userId, params = {}, options = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'pending', simulated: true, ...params }, providerMode: 'mock', source: 'local-fixtures' };
    }
    if (options.userConfirmation !== true) {
      throw new SwiggyMcpError(
        ERROR_CODES.INVALID_TOOL_ARGS,
        'Explicit user confirmation is required before placing a real Scenes order.',
        { status: 400, server: 'scenes', toolName: 'place_event_order' }
      );
    }
    const result = await this.clientManager.callTool(userId, 'scenes', 'place_event_order', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }

  async getEventBookingStatus(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'confirmed', simulated: true, ...params }, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(
      userId,
      'scenes',
      'get_event_booking_status',
      params
    );
    return { ...result, providerMode: this.mode, source: 'swiggy-scenes-mcp' };
  }
}

module.exports = {
  ScenesService,
  mapScenesEventToExperience,
};
