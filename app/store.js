// Hearth & Ledger — state keeping and the arithmetic every page shares.
//
// The whole household lives in one state object: entries, goals and
// bills. It is persisted to localStorage so a visitor's own figures
// survive a reload; nothing ever leaves the device. Every total on the
// site is derived here, in one place, so the dashboard, the builder and
// the plan can never disagree with each other.

import { categoryById, defaultState } from './data.js';

const STORAGE_KEY = 'hearth-ledger-v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.entries) || !Array.isArray(parsed.goals) || !Array.isArray(parsed.bills)) {
      return defaultState();
    }
    return parsed;
  } catch {
    return defaultState();
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the site keeps working for this visit.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to remove.
  }
  return defaultState();
}

const clean = (n) => (Number.isFinite(n) && n > 0 ? n : 0);

// All the sums the pages render, computed from the entries list.
export function totals(state) {
  let income = 0;
  let spent = 0; // expenses excluding the savings category
  let saved = 0; // expenses in the savings category
  const byCategory = new Map();
  const byBucket = { need: 0, want: 0, saving: 0 };

  for (const entry of state.entries) {
    const amount = clean(Number(entry.amount));
    if (entry.type === 'income') {
      income += amount;
      continue;
    }
    const category = categoryById(entry.category);
    byCategory.set(category.id, (byCategory.get(category.id) ?? 0) + amount);
    byBucket[category.bucket] += amount;
    if (category.bucket === 'saving') saved += amount;
    else spent += amount;
  }

  const outgoings = spent + saved;
  const balance = income - outgoings;
  // The savings rate counts both the money deliberately moved into
  // savings and whatever is left unspent at the end of the month.
  const kept = saved + Math.max(balance, 0);
  return {
    income,
    spent,
    saved,
    outgoings,
    balance,
    byCategory,
    byBucket,
    savingsRate: income > 0 ? (kept / income) * 100 : 0,
    spentShare: income > 0 ? (spent / income) * 100 : 0,
  };
}

export function goalProgress(goal) {
  const target = clean(Number(goal.target));
  const saved = Math.min(clean(Number(goal.saved)), target);
  const monthly = clean(Number(goal.monthly));
  const remaining = Math.max(target - saved, 0);
  const months = remaining === 0 ? 0 : monthly > 0 ? Math.ceil(remaining / monthly) : Infinity;
  return {
    target,
    saved,
    monthly,
    remaining,
    months,
    pct: target > 0 ? (saved / target) * 100 : 0,
    done: remaining === 0 && target > 0,
  };
}

// The calendar date a goal lands on, counting whole months from today.
export function goalEta(goal, from = new Date()) {
  const { months, done } = goalProgress(goal);
  if (done) return 'Reached — well done';
  if (!Number.isFinite(months)) return 'Add a monthly amount to see a date';
  const eta = new Date(from.getFullYear(), from.getMonth() + months, 1);
  const when = eta.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  return months === 1 ? `About 1 month away (${when})` : `About ${months} months away (${when})`;
}

// Days from today until a bill's next due date (its day of the month).
export function daysUntilDue(day, from = new Date()) {
  const wanted = Math.min(Math.max(Math.round(Number(day)) || 1, 1), 31);
  const year = from.getFullYear();
  const month = from.getMonth();
  const thisMonth = new Date(year, month, Math.min(wanted, daysInMonth(year, month)));
  if (thisMonth >= startOfDay(from)) return Math.round((thisMonth - startOfDay(from)) / 86400000);
  const next = new Date(year, month + 1, Math.min(wanted, daysInMonth(year, month + 1)));
  return Math.round((next - startOfDay(from)) / 86400000);
}

function daysInMonth(year, month) {
  return new Date(year, month + 1, 0).getDate();
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// $1,234 — whole dollars everywhere; cents would only add noise.
export function money(n) {
  const value = Math.round(Number(n) || 0);
  const sign = value < 0 ? '−' : '';
  return `${sign}$${Math.abs(value).toLocaleString('en-US')}`;
}

export function pct(n) {
  return `${Math.round(n)}%`;
}
