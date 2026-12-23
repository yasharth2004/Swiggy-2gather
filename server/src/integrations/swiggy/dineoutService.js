'use strict';

const { getExperiences } = require('../../data/store');
const { ERROR_CODES, SwiggyMcpError } = require('./errors');

/**
 * Map a raw Dineout restaurant payload into Gather's Experience shape.
 * Never fabricates ratings, prices, images, or availability — missing fields
 * are explicitly represented as null / unavailable.
 *
 * @param {object} raw
 * @param {string} [fetchedAt]
 */
function mapDineoutRestaurantToExperience(raw, fetchedAt = new Date().toISOString()) {
  const item = raw && typeof raw === 'object' ? raw : {};
  const externalId = String(item.id ?? item.restaurantId ?? item.restaurant_id ?? '').trim();
  if (!externalId) return null;

  return {
    id: externalId.startsWith('dineout:') ? externalId : `dineout:${externalId}`,
    source: 'DINEOUT',
    externalId,
    platform: 'Dineout',
    category: 'dining',
    title: item.name ?? item.title ?? null,
    venue: item.name ?? item.venue ?? null,
    neighborhood: item.area ?? item.neighborhood ?? item.locality ?? null,
    cuisineOrGenre: Array.isArray(item.cuisines)
      ? item.cuisines.join(', ')
      : item.cuisineOrGenre ?? null,
    dateLabel: item.dateLabel ?? null,
    timeWindow: item.timeWindow ?? null,
    distanceKm: typeof item.distanceKm === 'number' ? item.distanceKm : null,
    pricePerPerson:
      typeof item.pricePerPerson === 'number'
        ? item.pricePerPerson
        : typeof item.costForTwo === 'number'
          ? Math.round(item.costForTwo / 2)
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
 * Application-facing service for Swiggy Dineout.
 * Exposes only explicitly allowed Dineout tools and supports mock mode seamlessly.
 */
class DineoutService {
  /**
   * @param {import('./client').SwiggyMcpClientManager} clientManager
   */
  constructor(clientManager) {
    this.clientManager = clientManager;
  }

  get mode() {
    return this.clientManager.config.mode;
  }

  async searchRestaurants(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const items = getExperiences().filter((e) => e.platform === 'Dineout');
      this.clientManager.traceStore?.record({
        userId,
        server: 'dineout',
        toolName: 'search_restaurants_dineout',
        origin: 'local-adapter',
        status: 'ok',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: `Returned ${items.length} Dineout venues`,
        args: {
          query: params.query || '',
          ...(params.location ? { locality: params.location } : {}),
        },
      });
      return { data: items, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(
      userId,
      'dineout',
      'search_restaurants_dineout',
      params
    );
    const list = Array.isArray(result.data)
      ? result.data
      : Array.isArray(result.data?.restaurants)
        ? result.data.restaurants
        : Array.isArray(result.data?.items)
          ? result.data.items
          : [];
    const fetchedAt = new Date().toISOString();
    const mapped = list.map((r) => mapDineoutRestaurantToExperience(r, fetchedAt)).filter(Boolean);
    return { ...result, data: mapped, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  async getRestaurantDetails(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const item = getExperiences().find((e) => e.id === params.restaurantId && e.platform === 'Dineout');
      this.clientManager.traceStore?.record({
        userId,
        server: 'dineout',
        toolName: 'get_restaurant_details',
        origin: 'local-adapter',
        status: item ? 'ok' : 'error',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: item ? `Loaded ${item.title}` : `Restaurant not found: ${params.restaurantId}`,
        args: { restaurantId: params.restaurantId || '' },
        errorCode: item ? null : 'NOT_FOUND',
      });
      return { data: item || null, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(
      userId,
      'dineout',
      'get_restaurant_details',
      params
    );
    return {
      ...result,
      data: mapDineoutRestaurantToExperience(result.data),
      providerMode: this.mode,
      source: 'swiggy-dineout-mcp',
    };
  }

  async getAvailableSlots(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      const startedAt = Date.now();
      const item = getExperiences().find((e) => e.id === params.restaurantId);
      const slots = item?.timeSlots || ['7:30 PM', '8:00 PM', '9:00 PM'];
      const partySize = Number(params.partySize) || 4;
      this.clientManager.traceStore?.record({
        userId,
        server: 'dineout',
        toolName: 'get_available_slots',
        origin: 'local-adapter',
        status: 'ok',
        durationMs: Date.now() - startedAt,
        providerMode: 'mock',
        summary: `${slots.length} open slots for party of ${partySize}`,
        args: {
          restaurantId: params.restaurantId || 'exp-toit',
          partySize,
          ...(params.date ? { date: params.date } : {}),
        },
      });
      return {
        data: slots,
        providerMode: 'mock',
        source: 'local-fixtures',
        cached: false,
      };
    }
    const result = await this.clientManager.callTool(
      userId,
      'dineout',
      'get_available_slots',
      params
    );
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp', cached: false };
  }

  /**
   * Create a free Dineout reservation via book_table.
   * Requires explicit userConfirmation === true in non-mock modes.
   */
  async createReservation(userId, params = {}, options = {}) {
    if (this.clientManager.config.isMock) {
      return {
        data: { status: 'confirmed', simulated: true, ...params },
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    if (options.userConfirmation !== true) {
      throw new SwiggyMcpError(
        ERROR_CODES.INVALID_TOOL_ARGS,
        'Explicit user confirmation is required before creating a real Dineout reservation.',
        { status: 400, server: 'dineout', toolName: 'book_table' }
      );
    }
    const result = await this.clientManager.callTool(userId, 'dineout', 'book_table', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  /**
   * Alias retained for compatibility.
   */
  async bookTable(userId, params = {}, options = {}) {
    return this.createReservation(userId, params, options);
  }

  async createBookingCart(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return {
        data: { cartId: `mock-cart-${Date.now()}`, status: 'pending', simulated: true, ...params },
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    const result = await this.clientManager.callTool(userId, 'dineout', 'create_cart', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  async createCart(userId, params = {}) {
    return this.createBookingCart(userId, params);
  }

  async getPaymentOptions(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: [], providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'dineout', 'get_payment_options', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  async checkPaymentStatus(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'pending', simulated: true }, providerMode: 'mock', source: 'local-fixtures' };
    }
    const result = await this.clientManager.callTool(userId, 'dineout', 'check_payment_status', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  async confirmOrder(userId, params = {}, options = {}) {
    if (this.clientManager.config.isMock) {
      return { data: { status: 'confirmed', simulated: true, ...params }, providerMode: 'mock', source: 'local-fixtures' };
    }
    if (options.userConfirmation !== true) {
      throw new SwiggyMcpError(
        ERROR_CODES.INVALID_TOOL_ARGS,
        'Explicit user confirmation is required before confirming a paid Dineout order.',
        { status: 400, server: 'dineout', toolName: 'confirm_order' }
      );
    }
    const result = await this.clientManager.callTool(userId, 'dineout', 'confirm_order', params);
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }

  async getBookingStatus(userId, params = {}) {
    if (this.clientManager.config.isMock) {
      return {
        data: { status: 'confirmed', simulated: true, ...params },
        providerMode: 'mock',
        source: 'local-fixtures',
      };
    }
    const result = await this.clientManager.callTool(
      userId,
      'dineout',
      'get_booking_status',
      params
    );
    return { ...result, providerMode: this.mode, source: 'swiggy-dineout-mcp' };
  }
}

module.exports = {
  DineoutService,
  mapDineoutRestaurantToExperience,
};
