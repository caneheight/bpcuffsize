import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  calculateCuffProfile,
  cmToInches,
  evaluateMonitors,
  inchesToCm,
  parseSizingParams,
  serializeSizingParams,
} from '../src/lib/calculator.mjs';
import { buildAmazonUrl } from '../src/lib/affiliate.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(
  await fs.readFile(path.resolve(__dirname, '../data/catalog.json'), 'utf8')
);

test('Default 13.0 in (33.0 cm) arm classifies as Wide-Range / Large Adult and flags +10 to +20 mmHg error avoided', () => {
  const profile = calculateCuffProfile({ armValue: 13.0, unit: 'in' });
  assert.equal(profile.armIn, 13.0);
  assert.equal(profile.armCm, 33.0);
  assert.equal(profile.categoryId, 'large');
  assert.equal(profile.categoryLabel, 'Wide-Range / Large Adult (32–42 cm)');
  assert.equal(profile.errorAvoidedHeadline, '+10 to +20 mmHg');
  assert.equal(profile.bladderLengthCm, 26.4);
  assert.equal(profile.bladderWidthCm, 13.2);
});

test('Petite arm (8.0 in / 20.3 cm) classifies as Small Adult and prioritizes 7"-9" Small Adult cuff', () => {
  const profile = calculateCuffProfile({ armValue: 8.0, unit: 'in' });
  assert.equal(profile.categoryId, 'small');
  assert.equal(profile.categoryLabel, 'Small Adult (17–22 cm)');

  const { evaluated, needsSpecialtyCuff } = evaluateMonitors(profile, catalog);
  assert.equal(needsSpecialtyCuff, true);

  const smallCuff = evaluated.find((x) => x.item.id === 'omron-small-adult-cuff');
  const platinum = evaluated.find((x) => x.item.id === 'omron-platinum-bp5450');
  assert.equal(smallCuff.verdict, 'fit');
  assert.equal(smallCuff.verdictLabel, 'BEST FIT');
  assert.equal(evaluated[0].item.id, 'omron-small-adult-cuff');
  assert.equal(platinum.verdict, 'fail');
  assert.equal(platinum.verdictLabel, 'MISMATCH');
});

test('Extra-large arm (46 cm / 18.1 in) classifies as Extra-Large and rejects 17" monitors', () => {
  const profile = calculateCuffProfile({ armValue: 46, unit: 'cm' });
  assert.equal(profile.categoryId, 'xl');
  assert.equal(profile.categoryLabel, 'Extra-Large (42–52 cm)');
  assert.equal(profile.armIn, 18.1);

  const { evaluated } = evaluateMonitors(profile, catalog);
  const xlCuff = evaluated.find((x) => x.item.id === 'xl-cuff-42-52cm');
  const omron10 = evaluated.find((x) => x.item.id === 'omron-10-series-bp7450');

  assert.equal(xlCuff.verdict, 'fit');
  assert.equal(evaluated[0].item.id, 'xl-cuff-42-52cm');
  assert.equal(omron10.verdict, 'fail');
  assert.ok(omron10.reasons.some((r) => r.includes('+10 to +20 mmHg')));
});

test('Arthritis one-handed preference ranks Omron 10 Series pre-formed ComFit cuff as BEST FIT and flags D-ring cuffs', () => {
  const profile = calculateCuffProfile({
    armValue: 12.5,
    unit: 'in',
    users: 2,
    priorityFeature: 'bluetooth-caregiver',
    dexterity: 'arthritis-preformed',
  });
  assert.equal(profile.categoryId, 'standard');
  assert.ok(profile.preformedRecommendation.includes('Pre-Formed'));

  const { evaluated } = evaluateMonitors(profile, catalog);
  const omron10 = evaluated.find((x) => x.item.id === 'omron-10-series-bp7450');
  const platinum = evaluated.find((x) => x.item.id === 'omron-platinum-bp5450');

  assert.equal(omron10.verdict, 'fit');
  assert.equal(evaluated[0].item.id, 'omron-10-series-bp7450');
  assert.equal(platinum.verdict, 'warn');
  assert.equal(platinum.verdictLabel, 'CHECK NOTE');
  assert.ok(platinum.warnings.some((w) => w.includes('pre-formed')));
});

test('2-user Bluetooth requirement flags 1-user non-Bluetooth Omron 3 Series with CHECK NOTE', () => {
  const profile = calculateCuffProfile({
    armValue: 11.5,
    unit: 'in',
    users: 2,
    priorityFeature: 'bluetooth-caregiver',
    dexterity: 'standard',
  });
  const { evaluated } = evaluateMonitors(profile, catalog);
  const series3 = evaluated.find((x) => x.item.id === 'omron-3-series-bp7100');
  const platinum = evaluated.find((x) => x.item.id === 'omron-platinum-bp5450');

  assert.equal(platinum.verdict, 'fit');
  assert.equal(series3.verdict, 'warn');
  assert.ok(series3.warnings.some((w) => w.includes('Single-user')));
  assert.ok(series3.warnings.some((w) => w.includes('Bluetooth')));
});

test('Welch Allyn Home 1700 fits 8.8 in arm cleanly where 9.0 in Omron cuffs flag MISMATCH', () => {
  const profile = calculateCuffProfile({ armValue: 8.8, unit: 'in', users: 1 });
  const { evaluated } = evaluateMonitors(profile, catalog);
  const welch = evaluated.find((x) => x.item.id === 'welch-allyn-home-1700');
  const silver = evaluated.find((x) => x.item.id === 'omron-silver-bp5250');

  assert.equal(welch.verdict, 'fit');
  assert.equal(silver.verdict, 'fail');
});

test('Unit conversions and sizing URL query parameter round-trip preserve all user inputs', () => {
  assert.equal(inchesToCm(13.0), 33.0);
  assert.equal(cmToInches(33.0), 13.0);

  const query = serializeSizingParams({
    armValue: 35.5,
    unit: 'cm',
    users: 2,
    priorityFeature: 'afib-irregular',
    dexterity: 'arthritis-preformed',
  });
  const parsed = parseSizingParams(`?${query}`);
  assert.deepEqual(parsed, {
    armValue: 35.5,
    unit: 'cm',
    users: 2,
    priorityFeature: 'afib-irregular',
    dexterity: 'arthritis-preformed',
  });
});

test('buildAmazonUrl formats searchQuery links with and without affiliate tag using demo-20', () => {
  const tagged = buildAmazonUrl(
    { searchQuery: 'Omron Platinum Upper Arm Blood Pressure Monitor BP5450' },
    'demo-20'
  );
  assert.equal(
    tagged,
    'https://www.amazon.com/s?k=Omron%20Platinum%20Upper%20Arm%20Blood%20Pressure%20Monitor%20BP5450&tag=demo-20'
  );

  const untagged = buildAmazonUrl({ searchQuery: 'Omron 3 Series BP7100' }, '');
  assert.equal(untagged, 'https://www.amazon.com/s?k=Omron%203%20Series%20BP7100');
});

test('Catalog schema contains 7 models with required review pros/cons and zero hardcoded prices', () => {
  assert.equal(catalog.length, 7);
  for (const item of catalog) {
    assert.ok(item.searchQuery, `Missing searchQuery on ${item.id}`);
    assert.ok(item.bestFor, `Missing bestFor on ${item.id}`);
    assert.ok(item.summary, `Missing summary on ${item.id}`);
    assert.ok(Array.isArray(item.pros) && item.pros.length >= 2, `Missing pros on ${item.id}`);
    assert.ok(Array.isArray(item.cons) && item.cons.length >= 2, `Missing cons on ${item.id}`);
    const serialized = JSON.stringify(item);
    assert.equal(serialized.includes('$'), false, `Hardcoded price found in ${item.id}`);
  }
});
