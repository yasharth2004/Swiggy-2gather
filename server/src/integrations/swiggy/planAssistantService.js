'use strict';

/**
 * Deterministic scoring helper for 2gather Plan Assistant.
 * Transparently scores experiences without inventing missing data.
 * Never places bookings autonomously.
 *
 * @param {object} exp
 * @param {object} prefs
 */
function scoreExperience(exp, prefs) {
  let score = 0;
  const reasons = [];
  const flags = [];

  const budget = Number(prefs.budgetPerPerson);
  if (typeof exp.pricePerPerson === 'number') {
    if (Number.isFinite(budget) && budget > 0) {
      if (exp.pricePerPerson <= budget) {
        score += 35;
        reasons.push(`Within ₹${budget}/person budget`);
      } else {
        score += Math.max(0, 20 - Math.round((exp.pricePerPerson - budget) / 50));
        reasons.push(`Slightly above ₹${budget}/person budget`);
      }
    } else {
      score += 15;
    }
  } else {
    flags.push('price_unknown');
  }

  const location = String(prefs.location || '').trim().toLowerCase();
  const neighborhood = String(exp.neighborhood || '').toLowerCase();
  if (location && neighborhood.includes(location)) {
    score += 25;
    reasons.push(`Located in ${exp.neighborhood}`);
  }

  const interests = Array.isArray(prefs.interests)
    ? prefs.interests.map((i) => String(i || '').trim().toLowerCase()).filter(Boolean)
    : [];
  const searchable = `${exp.title || ''} ${exp.venue || ''} ${exp.cuisineOrGenre || ''} ${exp.category || ''}`.toLowerCase();
  const matchedInterests = interests.filter((interest) => searchable.includes(interest));
  if (matchedInterests.length > 0) {
    score += Math.min(30, matchedInterests.length * 15);
    reasons.push(`Matches: ${matchedInterests.join(', ')}`);
  }

  if (Array.isArray(exp.timeSlots) && exp.timeSlots.length > 0) {
    score += 10;
    reasons.push('Slots available');
  } else {
    flags.push('availability_unverified');
  }

  return {
    score,
    reasons: reasons.length > 0 ? reasons : ['Popular group option'],
    flags,
  };
}

/**
 * Generate up to 3 group recommendations using Dineout & Scenes services.
 * Handles partial provider failures gracefully.
 *
 * @param {object} deps
 * @param {import('./dineoutService').DineoutService} deps.dineoutService
 * @param {import('./scenesService').ScenesService} deps.scenesService
 * @param {string} userId
 * @param {object} input
 */
async function getAssistantRecommendations({ dineoutService, scenesService }, userId, input = {}) {
  const experienceTypes = Array.isArray(input.experienceTypes) && input.experienceTypes.length > 0
    ? input.experienceTypes.map((t) => String(t).toLowerCase())
    : ['dineout', 'scenes'];

  const tasks = [];
  const sources = [];

  if (experienceTypes.includes('dineout') || experienceTypes.includes('dining')) {
    tasks.push(
      dineoutService
        .searchRestaurants(userId, { location: input.location, query: input.interests?.join(' ') })
        .then((res) => ({ ok: true, source: res.source || 'DINEOUT', items: Array.isArray(res.data) ? res.data : [] }))
        .catch((err) => ({ ok: false, source: 'DINEOUT', error: err.message }))
    );
  }
  if (experienceTypes.includes('scenes') || experienceTypes.includes('events')) {
    tasks.push(
      scenesService
        .discoverEvents(userId, { location: input.location })
        .then((res) => ({ ok: true, source: res.source || 'SCENES', items: Array.isArray(res.data) ? res.data : [] }))
        .catch((err) => ({ ok: false, source: 'SCENES', error: err.message }))
    );
  }

  const results = await Promise.all(tasks);
  const candidates = [];
  const warnings = [];

  for (const r of results) {
    if (r.ok) {
      sources.push(r.source);
      candidates.push(...r.items);
    } else {
      warnings.push(`${r.source} unavailable: ${r.error}`);
    }
  }

  const ranked = candidates
    .map((exp) => {
      const { score, reasons, flags } = scoreExperience(exp, input);
      return {
        experience: exp,
        source: exp.source || (exp.platform === 'Dineout' ? 'DINEOUT' : 'SCENES'),
        priceInfo:
          typeof exp.pricePerPerson === 'number'
            ? { perPerson: exp.pricePerPerson, currency: 'INR', known: true }
            : { perPerson: null, currency: 'INR', known: false },
        reason: reasons.join(' · '),
        availabilityStatus:
          Array.isArray(exp.timeSlots) && exp.timeSlots.length > 0 ? 'slots_listed' : 'unverified',
        flags,
        score,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return {
    recommendations: ranked,
    totalCandidates: candidates.length,
    sources,
    warnings,
    autonomousBooking: false,
    providerMode: dineoutService.mode,
  };
}

module.exports = {
  scoreExperience,
  getAssistantRecommendations,
};
