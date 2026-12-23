import assert from 'node:assert/strict';
import { buildSync } from 'esbuild';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gather-tests-'));

function bundle(entryRelPath, outName) {
  const outfile = path.join(tmpDir, outName);
  buildSync({
    entryPoints: [path.join(root, entryRelPath)],
    bundle: true,
    format: 'esm',
    platform: 'node',
    tsconfig: path.join(root, 'tsconfig.app.json'),
    loader: { '.jpg': 'dataurl', '.png': 'dataurl' },
    outfile,
  });
  return import(pathToFileURL(outfile).href);
}

let planEngine;
let validation;
let submissionGuard;
let paymentMod;
let apiClientMod;
let analyticsMod;

before(async () => {
  planEngine = await bundle('src/services/planEngine.ts', 'planEngine.mjs');
  validation = await bundle('src/utils/validation.ts', 'validation.mjs');
  submissionGuard = await bundle('src/utils/submissionGuard.ts', 'submissionGuard.mjs');
  paymentMod = await bundle('src/services/paymentService.ts', 'paymentService.mjs');
  apiClientMod = await bundle('src/services/apiClient.ts', 'apiClient.mjs');
  analyticsMod = await bundle('src/services/analyticsService.ts', 'analyticsService.mjs');
});

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('End-to-end Gather planning domain flow', () => {
  const currentUser = {
    id: 'u-aarav',
    name: 'Aarav Sharma',
    vibe: 'Music',
    avatarUrl: '/aarav.png',
    availableTonight: true,
  };
  const friends = [
    { id: 'u-rahul', name: 'Rahul', vibe: 'Music', avatarUrl: '/r.png', availableTonight: true },
    { id: 'u-ananya', name: 'Ananya', vibe: 'Dinner', avatarUrl: '/a.png', availableTonight: true },
    { id: 'u-kabir', name: 'Kabir', vibe: 'Free', avatarUrl: '/k.png', availableTonight: true },
  ];
  const experiences = [
    {
      id: 'exp-1',
      title: 'Indie Live Music Night',
      venue: 'Indiranagar Social',
      neighborhood: 'Indiranagar',
      cuisineOrGenre: 'Live indie',
      category: 'music',
      platform: 'Scenes',
      dateLabel: 'Sat, 7:30 PM',
      timeWindow: 'tonight',
      distanceKm: 1.2,
      pricePerPerson: 499,
      rating: 4.7,
      matchPercent: 89,
      imageUrl: '/m.png',
      timeSlots: ['7:30 PM'],
      availabilityLabel: 'Instant pass',
      interestedFriendIds: ['u-rahul'],
    },
    {
      id: 'exp-2',
      title: 'Toit Brewpub',
      venue: 'Toit',
      neighborhood: 'Indiranagar',
      cuisineOrGenre: 'Craft beer',
      category: 'dining',
      platform: 'Dineout',
      dateLabel: 'Sat, 8:30 PM',
      timeWindow: 'tonight',
      distanceKm: 1.4,
      pricePerPerson: 600,
      rating: 4.6,
      matchPercent: 88,
      imageUrl: '/t.png',
      timeSlots: ['8:30 PM'],
      availabilityLabel: 'Tables open',
      interestedFriendIds: ['u-ananya'],
    },
  ];

  it('creates plan, votes, updates RSVP, sends chat, invites friend, and locks for checkout', () => {
    let plan = planEngine.createPlanFromDraft(
      {
        title: 'Saturday night out',
        date: '2026-12-19',
        time: '19:30',
        budgetMin: 300,
        budgetMax: 650,
        selectedExperience: experiences[0],
        invitedFriendIds: ['u-rahul', 'u-ananya'],
      },
      currentUser,
      friends,
      experiences
    );

    assert.equal(plan.status, 'voting');
    assert.equal(plan.participants.length, 3);
    assert.equal(planEngine.getTotalVotes(plan), 1);

    // Vote switch to second option
    plan = planEngine.toggleVenueVote(plan, 'opt-exp-2', currentUser.id);
    assert.equal(planEngine.getWinningOption(plan).id, 'opt-exp-2');

    // Invite Kabir
    plan = planEngine.inviteFriendsToPlan(plan, [friends[2]]);
    assert.equal(plan.participants.length, 4);

    // Change RSVP to maybe then going
    plan = planEngine.updateParticipantRsvp(plan, friends[2].id, 'maybe');
    assert.equal(planEngine.getRsvpCounts(plan).maybe, 1);
    plan = planEngine.updateParticipantRsvp(plan, friends[2].id, 'going');
    assert.equal(planEngine.getRsvpCounts(plan).going, 2);

    // Chat message
    const msgCountBefore = plan.messages.length;
    plan = planEngine.addChatMessage(plan, currentUser, 'See you all at 7:30!');
    assert.equal(plan.messages.length, msgCountBefore + 1);
    assert.equal(plan.messages.at(-1).text, 'See you all at 7:30!');

    // Lock for checkout
    plan = planEngine.lockPlanForCheckout(plan, 'opt-exp-2');
    assert.equal(plan.status, 'checkout');
    assert.equal(plan.winnerOptionId, 'opt-exp-2');
  });
});

describe('Validation helpers', () => {
  it('validates plan drafts and catches empty/short titles and inverted budgets', () => {
    assert.equal(
      validation.validatePlanDraft({
        title: 'ab',
        date: '2026-12-19',
        time: '19:30',
        budgetMin: 500,
        budgetMax: 300,
      }).valid,
      false
    );
    assert.equal(
      validation.validatePlanDraft({
        title: 'Sunday Rooftop',
        date: '2026-12-20',
        time: '19:30',
        budgetMin: 300,
        budgetMax: 700,
      }).valid,
      true
    );
  });

  it('validates chat messages', () => {
    assert.equal(validation.validateChatMessage('   ').valid, false);
    assert.equal(validation.validateChatMessage('a'.repeat(501)).valid, false);
    assert.equal(validation.validateChatMessage('On my way!').valid, true);
  });
});

describe('Payment simulation & duplicate submission guard', () => {
  it('calculates group discount and deduplicates payments by idempotency key', async () => {
    const share = paymentMod.paymentService.calculateShare(499, 4);
    assert.equal(share.groupDiscount, 50);
    assert.equal(share.totalAmount, 449);

    const key = submissionGuard.createIdempotencyKey('pay');
    const first = await paymentMod.paymentService.processSimulatedPayment({
      planId: 'p1',
      userId: 'u1',
      amount: 449,
      methodId: 'upi-demo',
      idempotencyKey: key,
    });
    const second = await paymentMod.paymentService.processSimulatedPayment({
      planId: 'p1',
      userId: 'u1',
      amount: 449,
      methodId: 'upi-demo',
      idempotencyKey: key,
    });

    assert.equal(first.simulated, true);
    assert.equal(first.transactionId, second.transactionId);
  });

  it('prevents concurrent duplicate submissions', async () => {
    const guard = submissionGuard.createSubmissionGuard();
    let calls = 0;
    const task = async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 30));
      return 'done';
    };

    const [a, b] = await Promise.all([guard.run('submit', task), guard.run('submit', task)]);
    assert.equal(calls, 1);
    assert.equal(a, 'done');
    assert.equal(b, undefined);
  });
});

describe('API errors & mock admin authorization', () => {
  it('rejects non-admin analytics requests with ApiError 403', async () => {
    await assert.rejects(
      () => analyticsMod.analyticsService.getDashboardSnapshot('30d', { role: 'customer' }),
      (error) => {
        assert.equal(error.name, 'ApiError');
        assert.equal(error.status, 403);
        assert.equal(error.code, 'FORBIDDEN');
        return true;
      }
    );

    const err401 = new apiClientMod.ApiError(401, { code: 'UNAUTHORIZED', message: 'Expired' });
    assert.equal(apiClientMod.isUnauthorizedError(err401), true);
    const err400 = new apiClientMod.ApiError(400, { code: 'VALIDATION_ERROR', message: 'Bad' });
    assert.equal(apiClientMod.isValidationError(err400), true);
    const err409 = new apiClientMod.ApiError(409, { code: 'CONFLICT', message: 'Duplicate' });
    assert.equal(apiClientMod.isConflictError(err409), true);

    const snapshot = await analyticsMod.analyticsService.getDashboardSnapshot('30d', {
      role: 'admin',
    });
    assert.equal(snapshot.range, '30d');
    assert.equal(snapshot.kpis.length, 4);
  });
});
