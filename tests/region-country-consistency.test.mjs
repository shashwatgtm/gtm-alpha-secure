import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readGeo } from '../netlify/lib/epic-advanced.js';
import { epicInputs } from '../netlify/lib/epic-inputs.js';
import { readRegionContext, regionNotes } from '../netlify/lib/region-reader.js';
import { COUNTRY_SEEDS } from '../netlify/lib/region-scope.js';
import { REGION_DATA } from "../netlify/lib/regions.js";

const context = market => ({ product_description: 'We sell lending software in ' + market + '.' });
const codes = {
  india: 'india', 'southeast-asia': 'southeast_asia', 'middle-east': 'middle_east_africa',
  'north-america': 'united_states', uk: 'united_kingdom', 'western-europe': 'western_europe'
};

test('every named market agrees across the scorer, challenge parser and regional notes', () => {
  for (const [region,code,[market]] of COUNTRY_SEEDS) {
    const args = context(market);
    assert.equal(readGeo(market), codes[region], market);
    assert.equal(epicInputs({challenge:args.product_description}).args.geography, codes[region], market);
    assert.deepEqual(readRegionContext(args).regions.map(r => [r.region_id,r.countries]), [[region,[code]]], market);
  }
});

for (const market of ['Tunisia','Algeria']) {
  test(market + ' is in scope with a gap in sourced guidance', () => {
    const notes = regionNotes(context(market));
    assert.ok(notes.includes('### Middle East and Africa · ' + market));
    assert.match(notes, /No sourced note is available/);
    assert.doesNotMatch(notes, /outside the regions|Source:|Egypt|Morocco/);
  });
}

test('broad geography requests never substitute an individual country', () => {
  for (const [market,region] of [
    ['Africa','middle-east'], ['East Africa','middle-east'], ['West Africa','middle-east'], ['Nordics','western-europe']
  ]) {
    assert.deepEqual(readRegionContext(context(market)).regions.map(r=>[r.region_id,r.countries]), [[region,[]]], market);
    assert.match(regionNotes(context(market)), /Which buyer country applies/);
  }
});

test('outside markets stay outside even when part of the name is a supported region', () => {
  for (const market of ['Vietnam','Thailand','Denmark','Iceland','Ireland','South Africa','Israel','Central Europe']) {
    assert.equal(readGeo(market), 'other', market);
    assert.deepEqual(readRegionContext(context(market)).regions, [], market);
    assert.match(regionNotes(context(market)), /outside the regions/, market);
  }
});

test('the six regional lists match all sourced countries and the two explicit gaps', () => {
  const sourced = REGION_DATA.flatMap(r =>
    r.reader_hints.countries.map(c => r.region_id + ':' + c.code)
  );
  assert.equal(sourced.length, 31);
  assert.deepEqual(
    COUNTRY_SEEDS.map(([region, country]) => region + ':' + country).sort(),
    [...sourced, 'middle-east:TN', 'middle-east:DZ'].sort()
  );
});
