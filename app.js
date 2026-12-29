import {
  LEVEL_TIERS,
  MULTIPLIER_TIERS,
  calculateRaffleProgress,
  classifyTransfer,
  fetchWalletTransfers,
  getLevelTier,
} from './calculator.js';
import { TRANSLATIONS } from './i18n.js';
import { renderShareTicketCanvas, buildXShareIntentUrl } from './share-card.js';

const CHAIN_NAMES = {
  1: 'Ethereum',
  10: 'Optimism',
  56: 'BNB',
  100: 'Gnosis',
  130: 'Unichain',
  137: 'Polygon',
  143: 'Monad',
  146: 'Sonic',
  250: 'Fantom',
  324: 'zkSync',
  999: 'HyperEVM',
  1101: 'Polygon zkEVM',
  1284: 'Moonbeam',
  1329: 'Sei',
  2741: 'Abstract',
  5000: 'Mantle',
  8453: 'Base',
  34443: 'Mode',
  42161: 'Arbitrum',
  43114: 'Avalanche',
  59144: 'Linea',
  80094: 'Berachain',
  81457: 'Blast',
  534352: 'Scroll',
};

function getChainLabel(chainId) {
  return CHAIN_NAMES[Number(chainId)] || `Chain #${chainId}`;
}

const fmtUsd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const fmtUsdExact = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

const fmtNum = new Intl.NumberFormat('en-US');
const TX_PAGE_SIZE = 10;

const state = {
  lang: 'en',
  activeTab: 'wallet',
  sourceKind: 'empty', // 'empty' | 'example' | 'manual' | 'wallet'
  lastWalletResult: null,
  lastRawTxs: null,
  lastClassifiedTxs: [],
  txPage: 1,
  currentProgress: null,
  activeAbortController: null,
};

const els = {
  langBtns: document.querySelectorAll('.lang-btn'),
  tabs: document.querySelectorAll('.tab'),
  panels: document.querySelectorAll('.tab-panel'),
  workspaceGrid: document.getElementById('workspace-grid'),

  manualLevel: document.getElementById('manual-level'),
  manualLevelNum: document.getElementById('manual-level-num'),
  manualLevelHint: document.getElementById('manual-level-hint'),
  levelChips: document.getElementById('level-chips'),
  manualStable: document.getElementById('manual-stable'),
  manualNonstable: document.getElementById('manual-nonstable'),
  manualRwa: document.getElementById('manual-rwa'),
  loadExampleBtn: document.getElementById('load-example-btn'),
  resetManualBtn: document.getElementById('reset-manual-btn'),

  walletForm: document.getElementById('wallet-form'),
  walletAddress: document.getElementById('wallet-address'),
  pasteWalletBtn: document.getElementById('paste-wallet-btn'),
  clearWalletBtn: document.getElementById('clear-wallet-btn'),
  walletLevel: document.getElementById('wallet-level'),
  walletLevelPill: document.getElementById('wallet-level-pill'),
  walletLevelHint: document.getElementById('wallet-level-hint'),
  dateStart: document.getElementById('date-start'),
  dateEnd: document.getElementById('date-end'),
  filterJumperOnly: document.getElementById('filter-jumper-only'),
  excludeWraps: document.getElementById('exclude-wraps'),
  excludeEarn: document.getElementById('exclude-earn'),
  checkBtn: document.getElementById('check-btn'),
  cancelCheckBtn: document.getElementById('cancel-check-btn'),
  copyToManualBtn: document.getElementById('copy-to-manual-btn'),
  walletStatus: document.getElementById('wallet-status'),

  resultsSection: document.getElementById('results-section'),
  liveAnnouncer: document.getElementById('live-announcer'),
  heroEmptyCard: document.getElementById('hero-empty-card'),
  previewExampleBtn: document.getElementById('preview-example-btn'),
  heroResultsCard: document.getElementById('hero-results-card'),
  breakdownCard: document.getElementById('breakdown-card'),
  xRepostCheck: document.getElementById('x-repost-check'),

  resultSourceLabel: document.getElementById('result-source-label'),
  resTotalTickets: document.getElementById('res-total-tickets'),
  resTicketUnit: document.getElementById('res-ticket-unit'),
  resEligibilityBadge: document.getElementById('res-eligibility-badge'),
  resBaseTickets: document.getElementById('res-base-tickets'),
  resLevelLabel: document.getElementById('res-level-label'),
  resMultiplier: document.getElementById('res-multiplier'),
  resEligibleLabel: document.getElementById('res-eligible-label'),

  bar1x: document.getElementById('bar-1x'),
  bar3x: document.getElementById('bar-3x'),
  bar5x: document.getElementById('bar-5x'),
  bdRaw1x: document.getElementById('bd-raw-1x'),
  bdRaw3x: document.getElementById('bd-raw-3x'),
  bdRaw5x: document.getElementById('bd-raw-5x'),
  bdRawTotal: document.getElementById('bd-raw-total'),
  bdElig1x: document.getElementById('bd-elig-1x'),
  bdElig3x: document.getElementById('bd-elig-3x'),
  bdElig5x: document.getElementById('bd-elig-5x'),
  bdEligTotal: document.getElementById('bd-elig-total'),

  nextTierTitle: document.getElementById('next-tier-title'),
  nextTierPct: document.getElementById('next-tier-pct'),
  nextTierTrack: document.getElementById('next-tier-track'),
  nextTierFill: document.getElementById('next-tier-fill'),
  shortcutGrid: document.getElementById('shortcut-grid'),
  sc1x: document.getElementById('sc-1x'),
  sc3x: document.getElementById('sc-3x'),
  sc5x: document.getElementById('sc-5x'),

  txCard: document.getElementById('tx-card'),
  txSummary: document.getElementById('tx-summary'),
  txFilterSelect: document.getElementById('tx-filter-select'),
  txTbody: document.getElementById('tx-tbody'),
  txPagination: document.getElementById('tx-pagination'),
  txPageInfo: document.getElementById('tx-page-info'),
  txPageControls: document.getElementById('tx-page-controls'),

  levelTiersTable: document.querySelector('#level-tiers-table tbody'),
  multiplierTiersTable: document.querySelector('#multiplier-tiers-table tbody'),
  rulesList: document.getElementById('rules-list'),

  openShareBtn: document.getElementById('open-share-btn'),
  shareModal: document.getElementById('share-modal'),
  closeShareBtn: document.getElementById('close-share-btn'),
  shareCanvas: document.getElementById('share-canvas'),
  shareShimmer: document.getElementById('share-shimmer'),
  sharePreviewImg: document.getElementById('share-preview-img'),
  downloadCardBtn: document.getElementById('download-card-btn'),
  copyCardBtn: document.getElementById('copy-card-btn'),
  postXBtn: document.getElementById('post-x-btn'),
  shareFeedback: document.getElementById('share-feedback'),
};

function t() {
  return TRANSLATIONS[state.lang];
}

function getReasonLabel(tx) {
  const dict = t();
  switch (tx.reasonCode) {
    case 'non_evm': return dict.reasonNonEvm;
    case 'non_jumper': return dict.reasonNonJumper(tx.integrator);
    case 'wrap': return dict.reasonWrap;
    case 'earn': return dict.reasonEarn;
    case 'no_usd': return dict.reasonNoUsd;
    case 'rwa_5x': return dict.reasonRwa5x;
    case 'stable_1x': return dict.reasonStable1x;
    case 'rwa_no_tag_3x': return dict.reasonRwaNoTag3x;
    default: return dict.reasonNonStable3x;
  }
}

function applyLanguage() {
  state.lang = 'en';
  document.documentElement.lang = 'en';

  const dict = t();
  document.title = dict.pageTitle;

  els.langBtns.forEach((btn) => {
    const active = btn.dataset.lang === state.lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  document.querySelectorAll('[data-i18n]').forEach((node) => {
    const key = node.dataset.i18n;
    if (typeof dict[key] === 'string') {
      node.textContent = dict[key];
    }
  });

  document.querySelectorAll('[data-i18n-html]').forEach((node) => {
    const key = node.dataset.i18nHtml;
    if (typeof dict[key] === 'string') {
      node.innerHTML = dict[key];
    }
  });

  // Rules list (contains safe static strong/code formatting from local i18n dictionary)
  els.rulesList.replaceChildren();
  dict.rulesItems.forEach((html) => {
    const li = document.createElement('li');
    li.innerHTML = html;
    els.rulesList.appendChild(li);
  });

  if (state.activeTab === 'wallet') {
    if (state.lastWalletResult) {
      showHeroResults(true);
      renderProgress(state.lastWalletResult.progress);
      renderTransactionsTable();
    } else {
      showHeroResults(false);
      renderReferenceTables(null);
    }
  } else {
    showHeroResults(true);
    recalcManual(state.sourceKind === 'example');
  }
  updateWalletLevelPill();
}

function showHeroResults(visible) {
  els.heroEmptyCard.hidden = visible;
  els.heroResultsCard.hidden = !visible;
  els.breakdownCard.hidden = !visible;
}

function updateWalletLevelPill() {
  const lvl = Math.max(0, Number(els.walletLevel.value) || 0);
  const { tier } = getLevelTier(lvl);
  if (els.walletLevelPill) {
    els.walletLevelPill.textContent = t().walletLevelPill(tier.tickets, tier.label);
  }
}

function announce(message) {
  if (!els.liveAnnouncer) return;
  els.liveAnnouncer.textContent = '';
  requestAnimationFrame(() => {
    els.liveAnnouncer.textContent = message;
  });
}

function renderLevelChips(currentLevel) {
  els.levelChips.replaceChildren();
  LEVEL_TIERS.forEach((tier) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = currentLevel >= tier.min && currentLevel <= tier.max;
    btn.className = `tier-chip${isActive ? ' active' : ''}`;
    btn.textContent = `${tier.label.replace('Level ', '')} (${tier.tickets})`;
    btn.addEventListener('click', () => {
      const targetLvl = tier.min === 0 ? 1 : tier.min;
      els.manualLevel.value = String(Math.min(40, targetLvl));
      els.manualLevelNum.value = String(targetLvl);
      state.sourceKind = 'manual';
      recalcManual(false);
    });
    els.levelChips.appendChild(btn);
  });
}

function switchTab(tabName) {
  state.activeTab = tabName;
  els.tabs.forEach((btn) => {
    const isActive = btn.dataset.tab === tabName;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  const isRules = tabName === 'rules';
  els.workspaceGrid.hidden = isRules;

  els.panels.forEach((panel) => {
    const isActive = panel.id === `panel-${tabName}`;
    panel.classList.toggle('active', isActive);
    panel.hidden = !isActive;
  });

  if (tabName === 'manual') {
    els.txCard.hidden = true;
    showHeroResults(true);
    recalcManual(state.sourceKind === 'example' || state.sourceKind === 'empty');
  } else if (tabName === 'wallet') {
    if (state.lastWalletResult) {
      state.sourceKind = 'wallet';
      showHeroResults(true);
      renderProgress(state.lastWalletResult.progress);
      els.txCard.hidden = false;
    } else {
      state.sourceKind = 'empty';
      showHeroResults(false);
      els.txCard.hidden = true;
    }
  } else {
    els.txCard.hidden = true;
  }
}

function setStatus(message, type = 'info') {
  els.walletStatus.textContent = message;
  els.walletStatus.className = `status-banner${type !== 'info' ? ` ${type}` : ''}`;
  els.walletStatus.hidden = !message;
}

function renderReferenceTables(progress) {
  els.levelTiersTable.replaceChildren();
  LEVEL_TIERS.forEach((tier) => {
    const tr = document.createElement('tr');
    if (progress && progress.levelTier.label === tier.label) {
      tr.className = 'active-tier';
    }
    const td1 = document.createElement('td');
    td1.textContent = tier.label;
    const td2 = document.createElement('td');
    td2.textContent = String(tier.tickets);
    tr.append(td1, td2);
    els.levelTiersTable.appendChild(tr);
  });

  els.multiplierTiersTable.replaceChildren();
  MULTIPLIER_TIERS.forEach((tier) => {
    const tr = document.createElement('tr');
    if (progress && progress.multiplierTier && progress.multiplierTier.label === tier.label) {
      tr.className = 'active-tier';
    }
    const td1 = document.createElement('td');
    td1.textContent = tier.label;
    const td2 = document.createElement('td');
    td2.textContent = `${tier.multiplier}x`;
    tr.append(td1, td2);
    els.multiplierTiersTable.appendChild(tr);
  });
}

function renderProgress(progress) {
  state.currentProgress = progress;
  const dict = t();

  if (state.sourceKind === 'wallet' && state.lastWalletResult) {
    const { shortAddr, eligibleCount, totalCount } = state.lastWalletResult;
    els.resultSourceLabel.textContent = dict.sourceWallet(shortAddr, eligibleCount, totalCount);
  } else if (state.sourceKind === 'example') {
    els.resultSourceLabel.textContent = dict.sourceExample;
  } else {
    els.resultSourceLabel.textContent = dict.sourceManual;
  }

  els.resTotalTickets.textContent = fmtNum.format(progress.totalTickets);
  els.resTicketUnit.textContent = progress.totalTickets === 1 ? dict.unitTicketOne : dict.unitTickets;
  els.resBaseTickets.textContent = fmtNum.format(progress.baseTickets);
  els.resLevelLabel.textContent = dict.formulaLevelSub(progress.level, progress.levelTier.label);
  els.resMultiplier.textContent = `${progress.multiplier}x`;
  els.resEligibleLabel.textContent = dict.formulaEligSub(
    fmtUsd.format(progress.eligible.totalUsd),
    fmtUsd.format(progress.raw.totalUsd),
  );

  if (progress.isEligible) {
    els.resEligibilityBadge.textContent = dict.badgeEligible;
    els.resEligibilityBadge.className = 'badge badge-success';
  } else {
    const need = Math.ceil(1000 - progress.eligible.totalUsd);
    els.resEligibilityBadge.textContent = dict.badgeNotEligible(fmtUsd.format(need));
    els.resEligibilityBadge.className = 'badge badge-warn';
  }

  // Breakdown bars
  const totalElig = progress.eligible.totalUsd || 1;
  const p1 = (progress.eligible.stable1xUsd / totalElig) * 100;
  const p3 = (progress.eligible.nonStable3xUsd / totalElig) * 100;
  const p5 = (progress.eligible.rwa5xUsd / totalElig) * 100;

  els.bar1x.style.width = `${progress.eligible.totalUsd ? p1 : 0}%`;
  els.bar3x.style.width = `${progress.eligible.totalUsd ? p3 : 0}%`;
  els.bar5x.style.width = `${progress.eligible.totalUsd ? p5 : 0}%`;

  els.bdRaw1x.textContent = fmtUsd.format(progress.raw.stable1xUsd);
  els.bdRaw3x.textContent = fmtUsd.format(progress.raw.nonStable3xUsd);
  els.bdRaw5x.textContent = fmtUsd.format(progress.raw.rwa5xUsd);
  els.bdRawTotal.textContent = fmtUsd.format(progress.raw.totalUsd);
  els.bdElig1x.textContent = fmtUsd.format(progress.eligible.stable1xUsd);
  els.bdElig3x.textContent = fmtUsd.format(progress.eligible.nonStable3xUsd);
  els.bdElig5x.textContent = fmtUsd.format(progress.eligible.rwa5xUsd);
  els.bdEligTotal.textContent = fmtUsd.format(progress.eligible.totalUsd);

  // Compact next multiplier progress
  if (progress.nextTierProgress) {
    const nt = progress.nextTierProgress;
    const pct = Math.round(nt.progressPct);
    els.nextTierTitle.textContent = dict.nextTierHeader(
      nt.multiplier,
      fmtUsd.format(nt.requiredEligibleUsd),
      fmtNum.format(nt.ticketGain),
    );
    els.nextTierPct.textContent = `${pct}%`;
    els.nextTierTrack.setAttribute('aria-valuenow', String(pct));
    els.nextTierFill.style.width = `${pct}%`;
    els.shortcutGrid.hidden = false;
    els.sc1x.textContent = fmtUsd.format(nt.equivalentRawUsd.stable1x);
    els.sc3x.textContent = fmtUsd.format(nt.equivalentRawUsd.nonStable3x);
    els.sc5x.textContent = fmtUsd.format(nt.equivalentRawUsd.rwa5x);
  } else {
    els.nextTierTitle.textContent = dict.nextTierMaxTitle;
    els.nextTierPct.textContent = '100%';
    els.nextTierTrack.setAttribute('aria-valuenow', '100');
    els.nextTierFill.style.width = '100%';
    els.shortcutGrid.hidden = true;
  }

  renderReferenceTables(progress);
}

function renderTransactionsTable() {
  const dict = t();
  if (state.lastWalletResult) {
    const { totalCount, eligibleCount } = state.lastWalletResult;
    els.txSummary.textContent = dict.txSummary(totalCount, eligibleCount, totalCount - eligibleCount);
  }

  const filter = els.txFilterSelect.value;
  const rows = state.lastClassifiedTxs.filter((tx) => {
    if (filter === 'all') return true;
    if (filter === 'eligible') return tx.weight > 0;
    return String(tx.weight) === filter;
  });

  els.txTbody.replaceChildren();

  if (rows.length === 0) {
    els.txPagination.hidden = true;
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 7;
    td.className = 'muted';
    td.textContent = dict.txEmpty;
    tr.appendChild(td);
    els.txTbody.appendChild(tr);
    return;
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / TX_PAGE_SIZE));
  state.txPage = Math.min(Math.max(1, state.txPage), totalPages);
  const startIdx = (state.txPage - 1) * TX_PAGE_SIZE;
  const pageRows = rows.slice(startIdx, startIdx + TX_PAGE_SIZE);

  pageRows.forEach((tx) => {
    const tr = document.createElement('tr');
    const reasonText = getReasonLabel(tx);

    const tdDate = document.createElement('td');
    tdDate.textContent = tx.timestamp
      ? new Date(tx.timestamp * 1000).toISOString().replace('T', ' ').slice(0, 16)
      : '—';

    const tdRoute = document.createElement('td');
    tdRoute.textContent = `${tx.fromSymbol} (${getChainLabel(tx.fromChainId)}) → ${tx.toSymbol} (${getChainLabel(tx.toChainId)})`;

    const tdInt = document.createElement('td');
    tdInt.textContent = tx.integrator || '—';

    const tdRaw = document.createElement('td');
    tdRaw.textContent = fmtUsdExact.format(tx.rawUsd);

    const tdWeight = document.createElement('td');
    const pill = document.createElement('span');
    pill.className = `weight-pill w-${tx.weight}`;
    pill.textContent = tx.weight > 0 ? `${tx.weight}x` : '0x';
    pill.title = reasonText;
    tdWeight.appendChild(pill);

    const tdElig = document.createElement('td');
    tdElig.textContent = tx.weight > 0 ? fmtUsdExact.format(tx.eligibleUsd) : reasonText;

    const tdLink = document.createElement('td');
    if (tx.explorerUrl) {
      const a = document.createElement('a');
      a.href = tx.explorerUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = 'LI.FI Scan ↗';
      tdLink.appendChild(a);
    } else {
      tdLink.textContent = '—';
    }

    tr.append(tdDate, tdRoute, tdInt, tdRaw, tdWeight, tdElig, tdLink);
    els.txTbody.appendChild(tr);
  });

  renderTransactionsPagination(rows.length, startIdx + 1, startIdx + pageRows.length, totalPages);
}

function getVisiblePageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push('…');
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push('…');
  pages.push(total);
  return pages;
}

function renderTransactionsPagination(totalRows, startNum, endNum, totalPages) {
  if (totalPages <= 1) {
    els.txPagination.hidden = true;
    return;
  }

  const dict = t();
  els.txPagination.hidden = false;
  els.txPageInfo.textContent = dict.txPageInfo(startNum, endNum, totalRows);
  els.txPageControls.replaceChildren();

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'page-btn';
  prevBtn.textContent = dict.txPrev;
  prevBtn.disabled = state.txPage <= 1;
  prevBtn.addEventListener('click', () => {
    if (state.txPage > 1) {
      state.txPage -= 1;
      renderTransactionsTable();
    }
  });
  els.txPageControls.appendChild(prevBtn);

  getVisiblePageNumbers(state.txPage, totalPages).forEach((item) => {
    if (item === '…') {
      const span = document.createElement('span');
      span.className = 'page-ellipsis';
      span.textContent = '…';
      els.txPageControls.appendChild(span);
      return;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `page-btn${item === state.txPage ? ' active' : ''}`;
    btn.textContent = String(item);
    btn.setAttribute('aria-current', item === state.txPage ? 'page' : 'false');
    btn.addEventListener('click', () => {
      if (state.txPage !== item) {
        state.txPage = item;
        renderTransactionsTable();
      }
    });
    els.txPageControls.appendChild(btn);
  });

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'page-btn';
  nextBtn.textContent = dict.txNext;
  nextBtn.disabled = state.txPage >= totalPages;
  nextBtn.addEventListener('click', () => {
    if (state.txPage < totalPages) {
      state.txPage += 1;
      renderTransactionsTable();
    }
  });
  els.txPageControls.appendChild(nextBtn);
}

function recalcManual(isExample = false) {
  state.sourceKind = isExample ? 'example' : 'manual';
  const level = Math.max(0, Number(els.manualLevelNum.value) || 0);
  const progress = calculateRaffleProgress({
    level,
    rawStableUsd: Number(els.manualStable.value) || 0,
    rawNonStableUsd: Number(els.manualNonstable.value) || 0,
    rawRwaUsd: Number(els.manualRwa.value) || 0,
  });

  els.manualLevelHint.textContent = t().levelHintText(progress.baseTickets, progress.levelTier.label);
  renderLevelChips(level);
  renderProgress(progress);
}

function classifyAndRenderWallet(wallet, rawTxs, { shouldTrack = false } = {}) {
  const dict = t();
  const opts = {
    jumperOnly: els.filterJumperOnly.checked,
    excludeWraps: els.excludeWraps.checked,
    excludeEarn: els.excludeEarn.checked,
  };

  const classified = rawTxs.map((tx) => classifyTransfer(tx, opts));
  classified.sort((a, b) => b.timestamp - a.timestamp);

  let rawStableUsd = 0;
  let rawNonStableUsd = 0;
  let rawRwaUsd = 0;
  let eligibleCount = 0;

  classified.forEach((tx) => {
    if (tx.weight === 1) {
      rawStableUsd += tx.rawUsd;
      eligibleCount += 1;
    } else if (tx.weight === 3) {
      rawNonStableUsd += tx.rawUsd;
      eligibleCount += 1;
    } else if (tx.weight === 5) {
      rawRwaUsd += tx.rawUsd;
      eligibleCount += 1;
    }
  });

  const level = Math.max(0, Number(els.walletLevel.value) || 0);
  const progress = calculateRaffleProgress({
    level,
    rawStableUsd,
    rawNonStableUsd,
    rawRwaUsd,
  });

  const shortAddr = `${wallet.slice(0, 6)}…${wallet.slice(-4)}`;
  state.lastRawTxs = rawTxs;
  state.lastClassifiedTxs = classified;
  state.txPage = 1;
  state.lastWalletResult = {
    wallet,
    shortAddr,
    eligibleCount,
    totalCount: classified.length,
    progress,
  };
  state.sourceKind = 'wallet';

  showHeroResults(true);
  renderProgress(progress);
  els.txCard.hidden = false;
  els.copyToManualBtn.hidden = false;
  renderTransactionsTable();

  const statusMsg =
    classified.length > 0 ? dict.statusDone(classified.length, eligibleCount) : dict.statusEmpty;
  setStatus(statusMsg, 'success');
  announce(`${progress.totalTickets} raffle tickets. ${statusMsg}`);

  if (shouldTrack) {
    trackWalletCheck({
      wallet,
      jumperPassLevel: progress.level,
      baseTickets: progress.baseTickets,
      totalTickets: progress.totalTickets,
      rawVolumeUsd: {
        stable: progress.raw.stable1xUsd,
        nonStable: progress.raw.nonStable3xUsd,
        rwa: progress.raw.rwa5xUsd,
        total: progress.raw.totalUsd,
      },
      eligibleVolumeUsd: progress.eligible.totalUsd,
      multiplier: progress.multiplier,
      eligibleTxCount: eligibleCount,
      totalTxCount: classified.length,
      lang: state.lang,
    });
  }
}

async function handleWalletCheck(event) {
  event.preventDefault();
  const dict = t();
  const wallet = els.walletAddress.value.trim();

  if (!/^0x[a-fA-F0-9]{40}$/.test(wallet)) {
    setStatus(dict.statusInvalidAddr, 'error');
    els.walletAddress.focus();
    return;
  }

  const startMs = Date.parse(`${els.dateStart.value}Z`);
  const endMs = Date.parse(`${els.dateEnd.value}Z`);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || startMs >= endMs) {
    setStatus(dict.statusInvalidDates, 'error');
    return;
  }

  localStorage.setItem('jcr_wallet_address', wallet);
  localStorage.setItem('jcr_wallet_level', String(els.walletLevel.value || '1'));

  if (state.activeAbortController) state.activeAbortController.abort();
  const controller = new AbortController();
  state.activeAbortController = controller;

  els.checkBtn.disabled = true;
  els.checkBtn.textContent = 'Checking…';
  els.cancelCheckBtn.hidden = false;
  els.resultsSection.classList.add('is-loading');
  els.resultsSection.setAttribute('aria-busy', 'true');
  setStatus(dict.statusLoading);

  try {
    const rawTxs = await fetchWalletTransfers({
      wallet,
      fromTimestampSec: Math.floor(startMs / 1000),
      toTimestampSec: Math.floor(endMs / 1000),
      signal: controller.signal,
      onProgress: ({ page, count }) => {
        setStatus(dict.statusLoadingPage(page, count));
      },
    });

    classifyAndRenderWallet(wallet, rawTxs, { shouldTrack: true });

    if (window.innerWidth <= 920) {
      els.resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  } catch (err) {
    if (err && err.name === 'AbortError') {
      setStatus(dict.statusCancelled, 'info');
    } else {
      setStatus(dict.statusError(err.message), 'error');
    }
  } finally {
    state.activeAbortController = null;
    els.checkBtn.disabled = false;
    els.checkBtn.textContent = t().btnCheckWallet;
    els.cancelCheckBtn.hidden = true;
    els.resultsSection.classList.remove('is-loading');
    els.resultsSection.removeAttribute('aria-busy');
  }
}

function trackWalletCheck(payload) {
  try {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Analytics must never interrupt wallet checking
  }
}

// Event listeners
els.langBtns.forEach((btn) => {
  btn.addEventListener('click', () => applyLanguage(btn.dataset.lang));
});

els.tabs.forEach((btn, idx) => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  btn.addEventListener('keydown', (e) => {
    const tabArr = Array.from(els.tabs);
    let nextIdx = null;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabArr.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabArr.length) % tabArr.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = tabArr.length - 1;
    if (nextIdx !== null) {
      e.preventDefault();
      tabArr[nextIdx].focus();
      switchTab(tabArr[nextIdx].dataset.tab);
    }
  });
});

els.previewExampleBtn.addEventListener('click', () => {
  state.sourceKind = 'example';
  switchTab('manual');
});

els.cancelCheckBtn.addEventListener('click', () => {
  if (state.activeAbortController) state.activeAbortController.abort();
});

function syncClearBtn() {
  els.clearWalletBtn.hidden = !els.walletAddress.value.trim();
}

els.walletAddress.addEventListener('input', () => {
  syncClearBtn();
  localStorage.setItem('jcr_wallet_address', els.walletAddress.value.trim());
});

els.pasteWalletBtn.addEventListener('click', async () => {
  try {
    const text = (await navigator.clipboard.readText()).trim();
    if (text) {
      els.walletAddress.value = text;
      syncClearBtn();
      localStorage.setItem('jcr_wallet_address', text);
      els.walletAddress.focus();
    }
  } catch {
    els.walletAddress.focus();
  }
});

els.clearWalletBtn.addEventListener('click', () => {
  els.walletAddress.value = '';
  syncClearBtn();
  localStorage.removeItem('jcr_wallet_address');
  state.lastWalletResult = null;
  state.lastRawTxs = null;
  state.lastClassifiedTxs = [];
  state.sourceKind = 'empty';
  showHeroResults(false);
  els.txCard.hidden = true;
  els.copyToManualBtn.hidden = true;
  setStatus('');
  els.walletAddress.focus();
});

[els.filterJumperOnly, els.excludeWraps, els.excludeEarn].forEach((cb) => {
  cb.addEventListener('change', () => {
    if (state.lastWalletResult && state.lastRawTxs) {
      classifyAndRenderWallet(state.lastWalletResult.wallet, state.lastRawTxs, { shouldTrack: false });
    }
  });
});

els.xRepostCheck.addEventListener('change', () => {
  localStorage.setItem('jcr_x_reposted', els.xRepostCheck.checked ? '1' : '0');
});

els.manualLevel.addEventListener('input', () => {
  els.manualLevelNum.value = els.manualLevel.value;
  recalcManual(false);
});

els.manualLevelNum.addEventListener('input', () => {
  const val = Math.max(0, Math.min(100, Number(els.manualLevelNum.value) || 0));
  els.manualLevel.value = String(Math.min(40, val));
  recalcManual(false);
});

[els.manualStable, els.manualNonstable, els.manualRwa].forEach((input) => {
  input.addEventListener('input', () => recalcManual(false));
});

document.querySelectorAll('.quick-adds').forEach((group) => {
  const targetInput = document.getElementById(group.dataset.target);
  group.querySelectorAll('.chip-add').forEach((btn) => {
    btn.addEventListener('click', () => {
      const current = Math.max(0, Number(targetInput.value) || 0);
      targetInput.value = String(current + Number(btn.dataset.add));
      recalcManual(false);
    });
  });
});

els.loadExampleBtn.addEventListener('click', () => {
  els.manualLevel.value = '23';
  els.manualLevelNum.value = '23';
  els.manualStable.value = '40000';
  els.manualNonstable.value = '30000';
  els.manualRwa.value = '10000';
  recalcManual(true);
});

els.resetManualBtn.addEventListener('click', () => {
  els.manualLevel.value = '1';
  els.manualLevelNum.value = '1';
  els.manualStable.value = '0';
  els.manualNonstable.value = '0';
  els.manualRwa.value = '0';
  recalcManual(false);
});

els.walletForm.addEventListener('submit', handleWalletCheck);

let levelSyncTimer = null;
els.walletLevel.addEventListener('input', () => {
  updateWalletLevelPill();
  localStorage.setItem('jcr_wallet_level', String(els.walletLevel.value || '1'));
  if (state.lastWalletResult) {
    const { raw } = state.lastWalletResult.progress;
    const progress = calculateRaffleProgress({
      level: Number(els.walletLevel.value) || 0,
      rawStableUsd: raw.stable1xUsd,
      rawNonStableUsd: raw.nonStable3xUsd,
      rawRwaUsd: raw.rwa5xUsd,
    });
    state.lastWalletResult.progress = progress;
    renderProgress(progress);

    clearTimeout(levelSyncTimer);
    levelSyncTimer = setTimeout(() => {
      if (!state.lastWalletResult) return;
      const p = state.lastWalletResult.progress;
      trackWalletCheck({
        wallet: state.lastWalletResult.wallet,
        updateOnly: true,
        jumperPassLevel: p.level,
        baseTickets: p.baseTickets,
        totalTickets: p.totalTickets,
        rawVolumeUsd: {
          stable: p.raw.stable1xUsd,
          nonStable: p.raw.nonStable3xUsd,
          rwa: p.raw.rwa5xUsd,
          total: p.raw.totalUsd,
        },
        eligibleVolumeUsd: p.eligible.totalUsd,
        multiplier: p.multiplier,
        eligibleTxCount: state.lastWalletResult.eligibleCount,
        totalTxCount: state.lastWalletResult.totalCount,
        lang: state.lang,
      });
    }, 600);
  }
});

els.copyToManualBtn.addEventListener('click', () => {
  if (!state.lastWalletResult) return;
  const { progress } = state.lastWalletResult;
  els.manualLevel.value = String(Math.min(40, progress.level));
  els.manualLevelNum.value = String(progress.level);
  els.manualStable.value = String(Math.round(progress.raw.stable1xUsd));
  els.manualNonstable.value = String(Math.round(progress.raw.nonStable3xUsd));
  els.manualRwa.value = String(Math.round(progress.raw.rwa5xUsd));
  state.sourceKind = 'manual';
  switchTab('manual');
});

els.txFilterSelect.addEventListener('change', () => {
  state.txPage = 1;
  renderTransactionsTable();
});

// Shareable X Ticket Card modal
async function openShareModal() {
  if (!state.currentProgress) return;
  const shortAddr = state.sourceKind === 'wallet' && state.lastWalletResult
    ? state.lastWalletResult.shortAddr
    : null;

  els.postXBtn.href = buildXShareIntentUrl({
    progress: state.currentProgress,
    lang: state.lang,
  });
  els.shareFeedback.hidden = true;
  els.sharePreviewImg.hidden = true;
  els.shareShimmer.hidden = false;
  els.shareModal.showModal();

  // Wait briefly for web fonts so canvas text renders crisply on mobile
  if (document.fonts && document.fonts.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 400)),
    ]);
  }

  await renderShareTicketCanvas(els.shareCanvas, {
    progress: state.currentProgress,
    shortAddr,
    sourceKind: state.sourceKind,
  });

  // Render into a real <img> and swap out shimmer cleanly (no broken-image flash)
  els.sharePreviewImg.src = els.shareCanvas.toDataURL('image/png');
  els.sharePreviewImg.hidden = false;
  els.shareShimmer.hidden = true;
}

els.openShareBtn.addEventListener('click', openShareModal);
els.closeShareBtn.addEventListener('click', () => els.shareModal.close());
els.shareModal.addEventListener('click', (e) => {
  if (e.target === els.shareModal) els.shareModal.close();
});

els.downloadCardBtn.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `jumper-christmas-raffle-${state.currentProgress?.totalTickets ?? 0}-tickets.png`;
  link.href = els.shareCanvas.toDataURL('image/png');
  link.click();
});

els.copyCardBtn.addEventListener('click', async () => {
  const dict = t();
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') {
      throw new Error('ClipboardItem unsupported');
    }
    const blob = await new Promise((resolve) => els.shareCanvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Canvas export failed');
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
    els.shareFeedback.textContent = dict.shareCopied;
    els.shareFeedback.hidden = false;
  } catch {
    els.shareFeedback.textContent = dict.shareCopyFailed;
    els.shareFeedback.hidden = false;
  }
});

// Restore persisted wallet inputs & X repost checkbox
const savedAddr = localStorage.getItem('jcr_wallet_address');
if (savedAddr) els.walletAddress.value = savedAddr;
const savedLvl = localStorage.getItem('jcr_wallet_level');
if (savedLvl) els.walletLevel.value = savedLvl;
if (localStorage.getItem('jcr_x_reposted') === '1') els.xRepostCheck.checked = true;
syncClearBtn();

// Init
applyLanguage(state.lang);
