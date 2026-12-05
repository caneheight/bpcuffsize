/**
 * Clinical American Heart Association (AHA) upper-arm blood pressure cuff sizing
 * and home monitor evaluation logic.
 *
 * AHA Bladder Rule:
 * - Inflatable bladder length should cover >= 80% of mid-upper arm circumference.
 * - Inflatable bladder width should equal ~40% of mid-upper arm circumference.
 *
 * AHA Adult Cuff Categories:
 * - Small Adult:              17–22 cm (6.7"–8.7")
 * - Standard Adult:           22–32 cm (8.7"–12.6")
 * - Wide-Range / Large Adult: 32–42 cm (12.6"–16.5", covered by 9"–17" wide cuffs)
 * - Extra-Large (XL):         42–52 cm (16.5"–20.5")
 */

const VALID_UNITS = ['in', 'cm'];
const VALID_FEATURES = [
  'validated-simple',
  'bluetooth-caregiver',
  'afib-irregular',
  'one-piece-tubeless',
];
const VALID_DEXTERITY = ['standard', 'arthritis-preformed'];

export function inchesToCm(inches) {
  return Math.round(Number(inches) * 2.54 * 10) / 10;
}

export function cmToInches(cm) {
  return Math.round((Number(cm) / 2.54) * 10) / 10;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function classifyAhaCuff(armCm) {
  if (armCm < 22) {
    return {
      categoryId: 'small',
      categoryLabel: 'Small Adult (17–22 cm)',
      shortCategory: 'Small Adult',
      rangeCm: '17–22 cm',
      rangeIn: '7"–9"',
      errorAvoidedHeadline: '−5 to −10 mmHg',
      errorAvoidedSummary:
        'Using an oversized standard 22–32 cm cuff on a petite arm (< 22 cm) can falsely lower systolic readings by 5 to 10 mmHg and mask true hypertension.',
      belowMinimumNote:
        armCm < 17
          ? 'Arm measures under 17 cm — consult a clinician for a pediatric/child upper-arm cuff.'
          : null,
    };
  }

  if (armCm <= 32) {
    return {
      categoryId: 'standard',
      categoryLabel: 'Standard Adult (22–32 cm)',
      shortCategory: 'Standard Adult',
      rangeCm: '22–32 cm',
      rangeIn: '9"–13"',
      errorAvoidedHeadline: '±0 mmHg Baseline',
      errorAvoidedSummary:
        'Fits standard adult and wide-range 9"–17" cuffs cleanly. Still avoid wrapping over sleeves or slouching, which adds +5 to +15 mmHg of artifact.',
      belowMinimumNote: null,
    };
  }

  if (armCm <= 42) {
    return {
      categoryId: 'large',
      categoryLabel: 'Wide-Range / Large Adult (32–42 cm)',
      shortCategory: 'Large / Wide-Range',
      rangeCm: '32–42 cm',
      rangeIn: '12.6"–16.5"',
      errorAvoidedHeadline: '+10 to +20 mmHg',
      errorAvoidedSummary:
        'Squeezing an arm over 32 cm into a standard 22–32 cm cuff falsely inflates systolic BP by +10 to +20 mmHg. A validated 9"–17" wide-range cuff eliminates this error.',
      belowMinimumNote: null,
    };
  }

  return {
    categoryId: 'xl',
    categoryLabel: 'Extra-Large (42–52 cm)',
    shortCategory: 'Extra-Large (XL)',
    rangeCm: '42–52 cm',
    rangeIn: '16.5"–20.5"',
    errorAvoidedHeadline: '+15 to +25 mmHg',
    errorAvoidedSummary:
      'Wrapping an arm above 42 cm in a regular or 17" cuff compresses tissue unevenly and can spike systolic BP by +10 to +25 mmHg. Use an Extra-Large 42–52 cm replacement cuff.',
    belowMinimumNote:
      armCm > 52
        ? 'Arm exceeds 52 cm — consult your clinician regarding a validated extra-large conical cuff or forearm/thigh protocol.'
        : null,
  };
}

export function calculateCuffProfile({
  armValue = 13.0,
  unit = 'in',
  users = 1,
  priorityFeature = 'validated-simple',
  dexterity = 'standard',
} = {}) {
  const safeUnit = VALID_UNITS.includes(unit) ? unit : 'in';
  const rawNum = Number(armValue);
  const fallbackVal = safeUnit === 'cm' ? 33.0 : 13.0;
  const numericVal = Number.isFinite(rawNum) && rawNum > 0 ? rawNum : fallbackVal;

  const armIn =
    safeUnit === 'in'
      ? Math.round(clamp(numericVal, 6.0, 22.0) * 10) / 10
      : Math.round(clamp(cmToInches(numericVal), 6.0, 22.0) * 10) / 10;

  const armCm =
    safeUnit === 'cm'
      ? Math.round(clamp(numericVal, 15.2, 55.9) * 10) / 10
      : inchesToCm(armIn);

  const safeUsers = Number(users) === 2 ? 2 : 1;
  const safeFeature = VALID_FEATURES.includes(priorityFeature)
    ? priorityFeature
    : 'validated-simple';
  const safeDexterity = VALID_DEXTERITY.includes(dexterity) ? dexterity : 'standard';

  const aha = classifyAhaCuff(armCm);

  // AHA 80% length / 40% width internal bladder minimums
  const bladderLengthCm = Math.round(armCm * 0.8 * 10) / 10;
  const bladderWidthCm = Math.round(armCm * 0.4 * 10) / 10;

  const preformedRecommendation =
    safeDexterity === 'arthritis-preformed'
      ? aha.categoryId === 'small' || aha.categoryId === 'xl'
        ? 'Specialty Size First (Pre-Formed Limited to 9"–17")'
        : 'Pre-Formed Rigid Cuff (Easy-Wrap ComFit)'
      : aha.categoryId === 'xl'
        ? 'Extra-Large Wide D-Ring Cuff (16.5"–20.5")'
        : aha.categoryId === 'small'
          ? 'Small Adult D-Ring Cuff (7"–9")'
          : 'Wide-Range D-Ring or Pre-Formed Cuff';

  const preformedDetail =
    safeDexterity === 'arthritis-preformed'
      ? aha.categoryId === 'small' || aha.categoryId === 'xl'
        ? 'Most rigid pre-formed cuffs only span 9"–17". Pair a compatible monitor with the exact specialty D-ring cuff and ask a caregiver to pre-loop the D-ring.'
        : 'Rigid pre-formed Easy-Wrap cuffs slide over the upper arm one-handed without threading a floppy fabric strap—ideal for arthritis or limited pinch strength.'
      : 'Both wide-range flexible D-ring cuffs and rigid pre-formed cuffs provide accurate 360-degree compression when snug enough for two fingertips underneath.';

  return {
    armValue: safeUnit === 'in' ? armIn : armCm,
    unit: safeUnit,
    armIn,
    armCm,
    users: safeUsers,
    priorityFeature: safeFeature,
    dexterity: safeDexterity,
    bladderLengthCm,
    bladderWidthCm,
    preformedRecommendation,
    preformedDetail,
    ...aha,
  };
}

export function serializeSizingParams({
  armValue,
  unit,
  users,
  priorityFeature,
  dexterity,
}) {
  const params = new URLSearchParams();
  params.set('arm', String(armValue));
  params.set('u', unit);
  params.set('usr', String(users));
  params.set('feat', priorityFeature);
  params.set('dex', dexterity);
  return params.toString();
}

export function parseSizingParams(searchString) {
  const params = new URLSearchParams(searchString || '');
  const u = params.get('u');
  const unit = VALID_UNITS.includes(u || '') ? u : null;
  const rawArm = params.get('arm') !== null ? Number(params.get('arm')) : null;
  const maxArm = unit === 'cm' ? 56 : 22;
  const minArm = unit === 'cm' ? 15 : 6;
  const armValue =
    rawArm !== null && Number.isFinite(rawArm) && rawArm >= minArm && rawArm <= maxArm
      ? rawArm
      : null;

  const rawUsr = Number(params.get('usr'));
  const users = rawUsr === 1 || rawUsr === 2 ? rawUsr : null;
  const feat = params.get('feat');
  const priorityFeature = VALID_FEATURES.includes(feat || '') ? feat : null;
  const dex = params.get('dex');
  const dexterity = VALID_DEXTERITY.includes(dex || '') ? dex : null;

  return { armValue, unit, users, priorityFeature, dexterity };
}

export function evaluateMonitors(profile, catalog) {
  const needsSpecialtyCuff = profile.armIn < 9.0 || profile.armIn > 17.0;

  const evaluated = catalog.map((item) => {
    const reasons = [];
    const warnings = [];
    const matches = [];

    // 1. Arm circumference vs cuff bounds
    if (profile.armIn > item.maxArmIn) {
      reasons.push(
        `Arm (${profile.armIn}" / ${profile.armCm} cm) exceeds max cuff limit (${item.maxArmIn}"). An undersized cuff can inflate systolic BP by +10 to +20 mmHg.`
      );
    } else if (profile.armIn < item.minArmIn) {
      reasons.push(
        `Arm (${profile.armIn}" / ${profile.armCm} cm) is below min cuff limit (${item.minArmIn}"). An oversized cuff can falsely lower systolic readings by 5–10 mmHg.`
      );
    } else {
      matches.push(
        `Cuff range (${item.minArmIn}"–${item.maxArmIn}") covers your ${profile.armIn}" (${profile.armCm} cm) arm.`
      );
    }

    // Edge-of-range XL overlap warning (16.5" < arm <= 17.0" on 9-17" monitors)
    if (
      reasons.length === 0 &&
      !item.isReplacementCuff &&
      profile.armCm > 42.0 &&
      item.maxArmIn <= 17.0
    ) {
      warnings.push(
        `Near the ${item.maxArmIn}" upper boundary (> 42 cm AHA XL cutoff). Verify the cuff index arrow lands inside the OK zone, or upgrade to a 16.5"–20.5" XL cuff.`
      );
    }

    // Edge-of-range petite overlap warning (arm < 22 cm but >= 8.7" on Welch Allyn)
    if (
      reasons.length === 0 &&
      !item.isReplacementCuff &&
      profile.armCm < 22.0 &&
      item.minArmIn >= 8.5
    ) {
      warnings.push(
        `Right at the lower cuff limit (${item.minArmIn}"). Ensure snug wrap with no sliding, or pair with a dedicated 7"–9" Small Adult cuff.`
      );
    }

    // 2. Replacement cuff guidance vs monitor guidance
    if (item.isReplacementCuff) {
      if (reasons.length === 0) {
        matches.push(
          'Purpose-built specialty replacement cuff — verify air-plug compatibility with your upper-arm monitor.'
        );
      }
    } else {
      // Multi-user memory check
      if (profile.users === 2 && item.users < 2) {
        warnings.push(
          'Single-user onboard memory — two people sharing this unit will mix stored averages unless logged separately.'
        );
      } else if (profile.users === 2 && item.users >= 2) {
        matches.push('Dedicated 2-user memory keeps each partner’s readings separate.');
      }

      // Priority feature check
      if (profile.priorityFeature === 'bluetooth-caregiver' && !item.bluetooth) {
        warnings.push(
          'No Bluetooth app sync — readings must be written in a paper log to share with a doctor or caregiver.'
        );
      } else if (profile.priorityFeature === 'bluetooth-caregiver' && item.bluetooth) {
        matches.push('Includes Bluetooth smartphone app sync for easy caregiver and physician reports.');
      }

      if (
        profile.priorityFeature === 'afib-irregular' &&
        !item.features.includes('afib-irregular')
      ) {
        warnings.push(
          'Standard irregular heartbeat indicator only — lacks expanded dual-display comparison and advanced multi-reading trend tracking.'
        );
      } else if (
        profile.priorityFeature === 'afib-irregular' &&
        item.features.includes('afib-irregular')
      ) {
        matches.push('Supports irregular heartbeat screening and consecutive average tracking.');
      }

      if (
        profile.priorityFeature === 'one-piece-tubeless' &&
        !item.features.includes('one-piece-tubeless')
      ) {
        warnings.push(
          'Tabletop upper-arm unit with air tube — more accurate than wrist units, though bulkier for carry-on travel than a compact monitor.'
        );
      }

      // Dexterity / arthritis pre-formed cuff check
      if (profile.dexterity === 'arthritis-preformed' && item.cuffType !== 'preformed') {
        warnings.push(
          'Uses a flexible fabric D-ring cuff — requires two-handed threading. A rigid pre-formed Easy-Wrap cuff is easier with arthritis.'
        );
      } else if (
        profile.dexterity === 'arthritis-preformed' &&
        item.cuffType === 'preformed'
      ) {
        matches.push('Rigid Easy-Wrap ComFit cuff snaps onto the arm easily with one hand.');
      }
    }

    let verdict = 'fit';
    let verdictLabel = 'BEST FIT';
    if (reasons.length > 0) {
      verdict = 'fail';
      verdictLabel = 'MISMATCH';
    } else if (warnings.length > 0) {
      verdict = 'warn';
      verdictLabel = 'CHECK NOTE';
    }

    const matchesDexterity =
      profile.dexterity === 'arthritis-preformed' && item.cuffType === 'preformed';
    const matchesFeature = item.features.includes(profile.priorityFeature);
    const matchesUsers = profile.users === 1 || item.users >= 2;

    const score =
      (verdict === 'fit' ? 100 : verdict === 'warn' ? 50 : 0) +
      (needsSpecialtyCuff && item.isReplacementCuff && verdict === 'fit' ? 35 : 0) +
      (!needsSpecialtyCuff && !item.isReplacementCuff ? 20 : 0) +
      (matchesDexterity ? 14 : 0) +
      (matchesFeature ? 8 : 0) +
      (matchesUsers ? 6 : 0) +
      (item.validateBp ? 4 : 0);

    return {
      item,
      verdict,
      verdictLabel,
      reasons,
      warnings,
      matches,
      score,
    };
  });

  evaluated.sort((a, b) => b.score - a.score);

  return {
    evaluated,
    needsSpecialtyCuff,
  };
}
