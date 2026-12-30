/**
 * monetization.js — 《저승창구 49번》 Free-Trial Funnel, Billing & Optional Rewarded-Ad Adapter
 * - Web build: Days 1–3 + Daily Challenge ('오늘의 창구') are 100% free with ZERO forced ads.
 * - Full Unlock SKU ('desk49_full_unlock'): ₩4,900 regular / ₩3,300 72h early-bird, 1-time purchase,
 *   all future cases / Season 2 / ending updates included.
 * - Native Capacitor plugins plug directly into window.__desk49Billing and window.__desk49Ads.
 * - Owner/QA bypass: append ?full=1 to URL or call window.__desk49.unlockFullForTest().
 */

export const SKU_FULL_UNLOCK = 'desk49_full_unlock';
export const DEMO_MAX_DAY = 3;
export const PRICE_REGULAR_KRW = 4900;
export const PRICE_EARLYBIRD_KRW = 3300;
export const DAILY_AD_LIMIT = 2;

const PREORDER_KEY = 'desk49_preorder_v1';
const FULL_UNLOCK_KEY = 'desk49_full_unlocked_v1';
const AD_QUOTA_KEY = 'desk49_ad_quota_v1';
const FUNNEL_KEY = 'desk49_funnel_v1';

let _sessionFullUnlock = false;

function hasQueryFullBypass() {
  try {
    if (typeof window === 'undefined' || !window.location?.search) return false;
    return new URLSearchParams(window.location.search).get('full') === '1';
  } catch {
    return false;
  }
}

export function isFullUnlocked() {
  if (_sessionFullUnlock || hasQueryFullBypass()) return true;
  try {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(FULL_UNLOCK_KEY) === '1') {
      return true;
    }
  } catch { /* ignore */ }
  return false;
}

export function setSessionFullUnlock(flag = true) {
  _sessionFullUnlock = !!flag;
}

export function canAdvanceToDay(nextDay, mode = 'act1') {
  if (mode === 'daily') return true;
  if (isFullUnlocked()) return true;
  if (mode === 'act2') return false;
  return Number(nextDay || 1) <= DEMO_MAX_DAY;
}

export function isPreorderChecked() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(PREORDER_KEY) === '1';
  } catch {
    return false;
  }
}

export function markPreorderChecked() {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(PREORDER_KEY, '1');
  } catch { /* ignore */ }
  trackFunnelEvent('preorder_click');
  return true;
}

export function isNativeBillingReady() {
  return typeof window !== 'undefined' && typeof window.__desk49Billing?.purchaseFull === 'function';
}

export async function purchaseFullUnlock() {
  trackFunnelEvent('purchase_click');
  if (isNativeBillingReady()) {
    try {
      const ok = await window.__desk49Billing.purchaseFull(SKU_FULL_UNLOCK);
      if (ok) {
        try { localStorage.setItem(FULL_UNLOCK_KEY, '1'); } catch { /* ignore */ }
        trackFunnelEvent('purchase_success');
        return { ok: true, mode: 'native' };
      }
      return { ok: false, mode: 'cancelled' };
    } catch {
      return { ok: false, mode: 'error' };
    }
  }
  return { ok: false, mode: 'web_upcoming' };
}

export function isRewardedAdReady() {
  return typeof window !== 'undefined' && typeof window.__desk49Ads?.showRewarded === 'function';
}

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDailyAdRemaining() {
  if (isFullUnlocked()) return 0;
  try {
    const raw = localStorage.getItem(AD_QUOTA_KEY);
    if (!raw) return DAILY_AD_LIMIT;
    const p = JSON.parse(raw);
    if (p?.date !== getTodayKey()) return DAILY_AD_LIMIT;
    return Math.max(0, DAILY_AD_LIMIT - (Number(p?.used) || 0));
  } catch {
    return DAILY_AD_LIMIT;
  }
}

export async function requestRewardedAd(slot = 'spirit_refill') {
  if (isFullUnlocked() || getDailyAdRemaining() <= 0 || !isRewardedAdReady()) {
    return { ok: false, reason: 'unavailable' };
  }
  try {
    const ok = await window.__desk49Ads.showRewarded(slot);
    if (!ok) return { ok: false, reason: 'dismissed' };
    const date = getTodayKey();
    const used = DAILY_AD_LIMIT - getDailyAdRemaining() + 1;
    try { localStorage.setItem(AD_QUOTA_KEY, JSON.stringify({ date, used })); } catch { /* ignore */ }
    trackFunnelEvent(`ad_${slot}`);
    return { ok: true, remaining: Math.max(0, DAILY_AD_LIMIT - used) };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function trackFunnelEvent(name) {
  try {
    if (typeof localStorage === 'undefined') return;
    const raw = localStorage.getItem(FUNNEL_KEY);
    const data = raw ? JSON.parse(raw) : {};
    data[name] = (Number(data[name]) || 0) + 1;
    data._lastAt = Date.now();
    localStorage.setItem(FUNNEL_KEY, JSON.stringify(data));
  } catch { /* ignore */ }
}

export function getFunnelSnapshot() {
  try {
    const raw = localStorage.getItem(FUNNEL_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}
