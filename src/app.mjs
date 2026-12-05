import {
  calculateCuffProfile,
  cmToInches,
  evaluateMonitors,
  inchesToCm,
  parseSizingParams,
  serializeSizingParams,
} from './lib/calculator.mjs';
import { buildAmazonUrl } from './lib/affiliate.mjs';
import { AMAZON_AFFILIATE_TAG } from './runtime-config.js';

const els = {
  armInput: document.getElementById('in-arm'),
  armConvertBadge: document.getElementById('arm-convert-badge'),
  unitInBtn: document.getElementById('unit-in'),
  unitCmBtn: document.getElementById('unit-cm'),
  users: document.getElementById('in-users'),
  dexterity: document.getElementById('in-dexterity'),
  feature: document.getElementById('in-feature'),
  outCategory: document.getElementById('out-category'),
  outCategoryRange: document.getElementById('out-category-range'),
  outArmDual: document.getElementById('out-arm-dual'),
  outBladder: document.getElementById('out-bladder'),
  outError: document.getElementById('out-error'),
  outErrorNote: document.getElementById('out-error-note'),
  outStyle: document.getElementById('out-style'),
  outStyleNote: document.getElementById('out-style-note'),
  svgWrap: document.getElementById('arm-svg-wrap'),
  clinicalTip: document.getElementById('clinical-tip'),
  comparisonTbody: document.getElementById('comparison-tbody'),
  reviewCards: document.getElementById('review-cards'),
  printBtn: document.getElementById('print-btn'),
  copyLinkBtn: document.getElementById('copy-link-btn'),
};

let currentUnit = 'in';
let catalog = [];

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function renderArmCuffSvg(profile) {
  const W = 540;
  const H = 305;

  // Map arm size (17..52 cm) to visual arm width & bladder gauge fill
  const norm = Math.min(1, Math.max(0, (profile.armCm - 17) / 35));
  const armThickness = Math.round(34 + norm * 24);
  const cuffThickness = armThickness + 12;
  const badgeColor =
    profile.categoryId === 'xl'
      ? '#991b1b'
      : profile.categoryId === 'small'
        ? '#1e3a5f'
        : profile.categoryId === 'large'
          ? '#9f1d2c'
          : '#0f6b4b';

  const gaugeX = 295;
  const gaugeW = 210;
  const bladderBarW = Math.round(gaugeW * 0.8);

  return `
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="AHA mid-upper arm measurement and 80 percent cuff bladder diagram">
      <defs>
        <linearGradient id="cuffFill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#1e3a5f"/>
          <stop offset="100%" stop-color="#2c5385"/>
        </linearGradient>
      </defs>

      <!-- Heart-Level Datum Line -->
      <line x1="20" y1="140" x2="275" y2="140" stroke="#9f1d2c" stroke-width="2" stroke-dasharray="6 4" />
      <rect x="20" y="114" width="118" height="20" rx="10" fill="#fcebef" stroke="#9f1d2c" stroke-width="1" />
      <text x="79" y="128" text-anchor="middle" font-size="10.5" font-weight="700" font-family="sans-serif" fill="#9f1d2c">HEART LEVEL</text>

      <!-- Shoulder to Elbow Anatomy Bracket -->
      <line x1="158" y1="54" x2="158" y2="212" stroke="#50586a" stroke-width="1.5" stroke-dasharray="3 3" />
      <circle cx="195" cy="58" r="14" fill="#e7dcdd" stroke="#171a26" stroke-width="2" />
      <text x="148" y="62" text-anchor="end" font-size="11" font-weight="700" font-family="monospace" fill="#50586a">SHOULDER</text>

      <!-- Upper Arm Silhouette -->
      <rect
        x="${195 - Math.round(armThickness / 2)}"
        y="62"
        width="${armThickness}"
        height="148"
        rx="${Math.round(armThickness / 2)}"
        fill="#f1dede"
        stroke="#171a26"
        stroke-width="2.5"
      />

      <!-- Forearm Resting on Table -->
      <path
        d="M195 204 L268 204"
        stroke="#f1dede"
        stroke-width="26"
        stroke-linecap="round"
      />
      <path
        d="M195 204 L268 204"
        stroke="#171a26"
        stroke-width="2.5"
        stroke-dasharray="0"
        fill="none"
        opacity="0"
      />
      <rect x="180" y="191" width="94" height="26" rx="13" fill="#f1dede" stroke="#171a26" stroke-width="2.5" />

      <!-- Table Surface -->
      <line x1="145" y1="220" x2="290" y2="220" stroke="#171a26" stroke-width="4" stroke-linecap="round" />
      <text x="218" y="238" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="#50586a">SUPPORTED TABLE REST</text>
      <text x="148" y="208" text-anchor="end" font-size="11" font-weight="700" font-family="monospace" fill="#50586a">ELBOW</text>

      <!-- Cuff Sleeve Centered at Midpoint -->
      <rect
        x="${195 - Math.round(cuffThickness / 2)}"
        y="102"
        width="${cuffThickness}"
        height="74"
        rx="10"
        fill="url(#cuffFill)"
        stroke="#142842"
        stroke-width="2.5"
      />
      <!-- Midpoint Tape Indicator -->
      <line
        x1="${195 - Math.round(cuffThickness / 2) - 8}"
        y1="139"
        x2="${195 + Math.round(cuffThickness / 2) + 8}"
        y2="139"
        stroke="#ffffff"
        stroke-width="3"
        stroke-dasharray="5 3"
      />
      <text x="195" y="128" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="#ffffff">MIDPOINT</text>
      <text x="195" y="160" text-anchor="middle" font-size="11.5" font-weight="800" font-family="monospace" fill="#ffffff">${profile.armIn}"</text>

      <!-- Right Clinical Data Card -->
      <rect x="285" y="24" width="234" height="252" rx="14" fill="#ffffff" stroke="#e7dcdd" stroke-width="1.5" />

      <rect x="301" y="40" width="202" height="30" rx="15" fill="${badgeColor}" />
      <text x="402" y="59" text-anchor="middle" font-size="12" font-weight="800" font-family="sans-serif" fill="#ffffff">
        ${escapeHtml(profile.shortCategory.toUpperCase())}
      </text>

      <text x="301" y="96" font-size="11" font-weight="700" font-family="monospace" fill="#50586a">ARM CIRCUMFERENCE</text>
      <text x="301" y="122" font-size="24" font-weight="800" font-family="monospace" fill="#171a26">
        ${profile.armIn}" <tspan font-size="15" fill="#50586a">(${profile.armCm} cm)</tspan>
      </text>

      <!-- AHA 80% Bladder Coverage Gauge -->
      <text x="301" y="152" font-size="11" font-weight="700" font-family="monospace" fill="#50586a">AHA 80% BLADDER COVERAGE</text>
      <rect x="${gaugeX + 6}" y="162" width="${gaugeW - 12}" height="20" rx="10" fill="#eaf1f8" stroke="#d0bcc0" stroke-width="1" />
      <rect x="${gaugeX + 6}" y="162" width="${bladderBarW - 12}" height="20" rx="10" fill="#9f1d2c" />
      <text x="${gaugeX + 14}" y="176" font-size="10.5" font-weight="800" font-family="monospace" fill="#ffffff">≥ 80% BLADDER</text>

      <text x="301" y="204" font-size="12.5" font-family="sans-serif" fill="#171a26">
        Min Length: <tspan font-weight="800">${profile.bladderLengthCm} cm</tspan> (80%)
      </text>
      <text x="301" y="224" font-size="12.5" font-family="sans-serif" fill="#171a26">
        Target Width: <tspan font-weight="800">${profile.bladderWidthCm} cm</tspan> (40%)
      </text>
      <text x="301" y="254" font-size="11.5" font-weight="700" font-family="sans-serif" fill="${badgeColor}">
        Error avoided: ${escapeHtml(profile.errorAvoidedHeadline)}
      </text>
    </svg>
  `;
}

function setUnit(nextUnit, convertExisting = true) {
  if (nextUnit !== 'in' && nextUnit !== 'cm') return;
  const prevUnit = currentUnit;
  const currentNum = Number(els.armInput.value);

  currentUnit = nextUnit;
  els.unitInBtn.setAttribute('aria-pressed', String(nextUnit === 'in'));
  els.unitCmBtn.setAttribute('aria-pressed', String(nextUnit === 'cm'));

  if (nextUnit === 'cm') {
    els.armInput.min = '15';
    els.armInput.max = '56';
    els.armInput.step = '0.5';
    if (convertExisting && prevUnit === 'in' && Number.isFinite(currentNum) && currentNum > 0) {
      els.armInput.value = String(inchesToCm(currentNum));
    }
  } else {
    els.armInput.min = '6';
    els.armInput.max = '22';
    els.armInput.step = '0.5';
    if (convertExisting && prevUnit === 'cm' && Number.isFinite(currentNum) && currentNum > 0) {
      els.armInput.value = String(cmToInches(currentNum));
    }
  }
}

function renderComparisonTable(evaluated) {
  els.comparisonTbody.innerHTML = evaluated
    .map(({ item, verdict, verdictLabel }) => {
      const tagClass = verdict === 'fit' ? 'tag-fit' : verdict === 'warn' ? 'tag-warn' : 'tag-fail';
      const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);
      return `
        <tr>
          <td class="model-cell">${escapeHtml(item.shortName)}</td>
          <td><span class="verdict-tag ${tagClass}">${verdictLabel}</span></td>
          <td class="mono-cell">${escapeHtml(item.cuffRangeLabel)}</td>
          <td>${escapeHtml(item.cuffStyleLabel)}</td>
          <td class="mono-cell">${escapeHtml(item.memoryLabel)}</td>
          <td>${item.bluetooth ? 'Yes (App Sync)' : 'No'}</td>
          <td><span class="best-for-pill">${escapeHtml(item.bestFor)}</span></td>
          <td class="no-print">
            <a class="table-link" href="${url}" target="_blank" rel="sponsored noopener noreferrer">
              View on Amazon
            </a>
          </td>
        </tr>
      `;
    })
    .join('');
}

function renderReviewCards(evaluated) {
  els.reviewCards.innerHTML = '';

  for (const row of evaluated) {
    const { item, verdict, verdictLabel, reasons, warnings, matches } = row;
    const tagClass = verdict === 'fit' ? 'tag-fit' : verdict === 'warn' ? 'tag-warn' : 'tag-fail';
    const cardState =
      verdict === 'fit' ? 'is-best-fit' : verdict === 'warn' ? 'is-check-note' : 'is-mismatch';
    const url = buildAmazonUrl(item, AMAZON_AFFILIATE_TAG);

    const noteTitle =
      reasons.length > 0
        ? 'Sizing Mismatch Note:'
        : warnings.length > 0
          ? 'Fit Check Notes:'
          : 'Why It Matches Your Profile:';
    const noteItems =
      reasons.length > 0 ? [...reasons, ...warnings] : warnings.length > 0 ? warnings : matches;

    const card = document.createElement('article');
    card.className = `review-card ${cardState}`;
    card.innerHTML = `
      <div class="review-header">
        <div>
          <div class="review-badges">
            <span class="verdict-tag ${tagClass}">${verdictLabel}</span>
            <span class="best-for-pill">Best For: ${escapeHtml(item.bestFor)}</span>
            ${item.validateBp ? '<span class="validated-pill">ValidateBP.org Listed</span>' : ''}
          </div>
          <h3>${escapeHtml(item.name)}</h3>
        </div>
        <a class="btn-large no-print" href="${url}" target="_blank" rel="sponsored noopener noreferrer">
          Check Availability on Amazon
        </a>
      </div>

      <div class="spec-line">
        Cuff Range: ${escapeHtml(item.cuffRangeLabel)} · Style: ${escapeHtml(item.cuffStyleLabel)} · ${escapeHtml(item.memoryLabel)} · Display: ${escapeHtml(item.display)}
      </div>

      <p class="review-summary">${escapeHtml(item.summary)}</p>

      <div class="pros-cons-grid">
        <div class="pros-box">
          <strong>Pros</strong>
          <ul class="pros-list">
            ${item.pros.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}
          </ul>
        </div>
        <div class="cons-box">
          <strong>Cons</strong>
          <ul class="cons-list">
            ${item.cons.map((c) => `<li>${escapeHtml(c)}</li>`).join('')}
          </ul>
        </div>
      </div>

      ${
        noteItems.length > 0
          ? `<div class="fit-notes">
              <strong>${noteTitle}</strong>
              <ul>${noteItems.map((m) => `<li>${escapeHtml(m)}</li>`).join('')}</ul>
            </div>`
          : ''
      }
    `;
    els.reviewCards.appendChild(card);
  }
}

function update() {
  const rawInputs = {
    armValue: Number(els.armInput.value) || (currentUnit === 'cm' ? 33.0 : 13.0),
    unit: currentUnit,
    users: Number(els.users.value) === 2 ? 2 : 1,
    priorityFeature: els.feature.value,
    dexterity: els.dexterity.value,
  };

  const profile = calculateCuffProfile(rawInputs);

  els.armConvertBadge.textContent =
    currentUnit === 'in' ? `${profile.armCm} cm` : `${profile.armIn}"`;

  const query = serializeSizingParams({
    armValue: profile.armValue,
    unit: profile.unit,
    users: profile.users,
    priorityFeature: profile.priorityFeature,
    dexterity: profile.dexterity,
  });
  if (typeof window !== 'undefined' && window.history?.replaceState) {
    window.history.replaceState(null, '', `?${query}`);
  }

  els.outCategory.textContent = profile.shortCategory;
  els.outCategoryRange.textContent = profile.categoryLabel;

  els.outArmDual.textContent = `${profile.armIn}" · ${profile.armCm} cm`;
  els.outBladder.textContent = `AHA 80% bladder ≥ ${profile.bladderLengthCm} cm long × ${profile.bladderWidthCm} cm wide`;

  els.outError.textContent = profile.errorAvoidedHeadline;
  els.outErrorNote.textContent =
    profile.categoryId === 'large' || profile.categoryId === 'xl'
      ? 'Avoids undersized-cuff false high BP spike'
      : profile.categoryId === 'small'
        ? 'Avoids oversized-cuff false low reading'
        : 'Matches baseline adult cuff bladder geometry';

  els.outStyle.textContent =
    profile.dexterity === 'arthritis-preformed' &&
    profile.categoryId !== 'small' &&
    profile.categoryId !== 'xl'
      ? 'Pre-Formed Rigid'
      : profile.categoryId === 'xl'
        ? 'XL Replacement Cuff'
        : profile.categoryId === 'small'
          ? 'Small 7"–9" Cuff'
          : 'Wide D-Ring / Rigid';
  els.outStyleNote.textContent = profile.preformedRecommendation;

  els.svgWrap.innerHTML = renderArmCuffSvg(profile);
  els.clinicalTip.textContent = `${profile.errorAvoidedSummary} ${profile.preformedDetail}${
    profile.belowMinimumNote ? ` ${profile.belowMinimumNote}` : ''
  }`;

  const { evaluated } = evaluateMonitors(profile, catalog);
  renderComparisonTable(evaluated);
  renderReviewCards(evaluated);
}

async function init() {
  const parsed = parseSizingParams(window.location.search);
  if (parsed.unit) {
    setUnit(parsed.unit, false);
  }
  if (parsed.armValue !== null) {
    els.armInput.value = String(parsed.armValue);
  }
  if (parsed.users) els.users.value = String(parsed.users);
  if (parsed.priorityFeature) els.feature.value = parsed.priorityFeature;
  if (parsed.dexterity) els.dexterity.value = parsed.dexterity;

  const res = await fetch('./data/catalog.json');
  catalog = await res.json();

  els.unitInBtn.addEventListener('click', () => {
    setUnit('in', true);
    update();
  });
  els.unitCmBtn.addEventListener('click', () => {
    setUnit('cm', true);
    update();
  });

  for (const el of [els.armInput, els.users, els.dexterity, els.feature]) {
    el.addEventListener('input', update);
    el.addEventListener('change', update);
  }

  els.printBtn.addEventListener('click', () => window.print());
  els.copyLinkBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      els.copyLinkBtn.textContent = 'Link Copied!';
      setTimeout(() => {
        els.copyLinkBtn.textContent = 'Copy Sizing Link';
      }, 1800);
    } catch {
      els.copyLinkBtn.textContent = 'Copy URL from Address Bar';
    }
  });

  update();
}

for (const btn of document.querySelectorAll('.yt-facade')) {
  btn.addEventListener('click', () => {
    const id = btn.dataset.ytId;
    const title = btn.dataset.ytTitle || 'YouTube Video Guide';
    if (!id) return;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
    iframe.title = title;
    iframe.allow =
      'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
    iframe.allowFullscreen = true;
    iframe.className = 'yt-iframe';
    btn.replaceWith(iframe);
  });
}

init();
