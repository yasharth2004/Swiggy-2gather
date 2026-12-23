const fixtures = require('./fixtures.json');
const { listDemoUsers } = require('./store');
const clone = x => structuredClone(x);
const defaults = { visibility: 'friends', autoExpireHours: 4, showActivityToFriends: true, allowNudges: true, showNearbyAvailability: true };
let state;
function reset() {
  const exp = fixtures.experiences[0];
  const members = listDemoUsers().slice(0,4).map(u=>({id:u.id,name:u.name,avatarUrl:u.avatarUrl,paid:true}));
  const booking = {id:'bk-past-1',reference:'GTH-7314',planId:'past-indiranagar-social',
    planTitle:'Saturday night out · Indiranagar Social',experienceId:exp.id,experienceTitle:exp.title,
    venue:exp.venue,platform:exp.platform,dateLabel:'12 Dec · 7:30 PM',imageUrl:exp.imageUrl,
    amountPaid:449,paymentMethodLabel:'UPI · Demo Sandbox',paidCount:4,totalSpots:4,members,
    rating:4.8,status:'completed',createdAt:'2026-12-12T14:00:00.000Z',simulatedPayment:true};
  state = { plans: clone(fixtures.plans), bookings: [booking], presence: {}, preferences: {}, saved: {}, keys: new Map() };
}
reset();
function friends(userId) {
  return listDemoUsers().filter(u => u.id !== userId).map(u => ({
    id: u.id, name: u.name, avatarUrl: u.avatarUrl, vibe: u.vibes[0],
    availableTonight: state.presence[u.id]?.availableTonight ?? true,
    status: state.presence[u.id]?.status ?? 'available', subtitle: u.neighborhood
  }));
}
function presence(user) {
  return state.presence[user.id] ?? { userId: user.id, status: 'available', availableTonight: true,
    neighborhood: user.neighborhood, note: 'Down for tonight', updatedAt: new Date().toISOString() };
}
module.exports = { get state() { return state; }, reset, fixtures, friends, presence, defaults };
