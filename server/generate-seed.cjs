// Run from the workspace root after changing the frontend demo fixtures.
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const assets = {
  avatars: Object.fromEntries(['aarav','ananya','kabir','rahul','sneha'].map(n => [n, '/assets/avatar-' + n + '.jpg'])),
  venues: {
    rooftopLiveMusic: '/assets/venue-rooftop-live-music.jpg',
    rooftopDining: '/assets/venue-rooftop-dining.jpg',
    toitBrewpub: '/assets/venue-toit-brewpub.jpg',
    standupComedy: '/assets/venue-standup-comedy.jpg',
    courtyardBistro: '/assets/venue-courtyard-bistro.jpg'
  }
};
function load(path, imports) {
  const source = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS }
  }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(source, { module, exports: module.exports, require: name => {
    if (!(name in imports)) throw Error('Unknown import ' + name);
    return imports[name];
  }, Date });
  return module.exports;
}
const mocks = load('src/mocks/index.ts', { '@/assets': { ASSETS: assets } });
const plans = load('src/mocks/seedPlans.ts', { '@/mocks': mocks }).createSeedPlans();
fs.writeFileSync('server/src/data/fixtures.json', JSON.stringify({
  locations: mocks.MOCK_LOCATIONS, experiences: mocks.MOCK_EXPERIENCES,
  activities: mocks.MOCK_ACTIVITIES, plans
}, null, 2) + '\n');
