// Hearth & Ledger — the router and the wiring.
//
// One page, five views, chosen by the hash in the address (#/, #/budget,
// #/plan, #/goals, #/bills). Every control on every view is wired here,
// once, by event delegation on <main>: forms add entries, goals and
// bills; inline inputs edit them in place; totals are recomputed from
// the state and the view is redrawn. Typing in an amount box updates the
// running totals live without a redraw, so the caret never jumps.

import { newId } from './data.js';
import { loadState, money, pct, resetState, saveState, totals } from './store.js';
import { billsView, budgetView, dashboardView, goalsView, planView } from './views.js';

let state = loadState();
const view = document.getElementById('view');
const navLinks = [...document.querySelectorAll('#main-nav a')];

const ROUTES = {
  '': dashboardView,
  budget: budgetView,
  plan: planView,
  goals: goalsView,
  bills: billsView,
};

function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '').split('/')[0];
  return Object.hasOwn(ROUTES, hash) ? hash : '';
}

function render() {
  const route = currentRoute();
  view.innerHTML = ROUTES[route](state);
  for (const link of navLinks) link.classList.toggle('active', link.dataset.route === route);
  document.title =
    route === '' ? 'Hearth & Ledger — Household Budget Planner' : `Hearth & Ledger — ${route[0].toUpperCase()}${route.slice(1)}`;
}

function commit() {
  saveState(state);
  render();
}

// While a number is being typed, refresh only the totals strip / stat
// figures (marked with data-total) instead of redrawing the whole view.
function refreshTotals() {
  const t = totals(state);
  const values = {
    income: money(t.income),
    spent: money(t.spent),
    saved: money(t.saved),
    balance: money(t.balance),
    rate: pct(t.savingsRate),
  };
  for (const el of view.querySelectorAll('[data-total]')) {
    const key = el.dataset.total;
    if (key in values) el.textContent = values[key];
  }
}

function findById(list, id) {
  return list.find((item) => item.id === id);
}

/* ----- forms: add entry / income / goal / bill ----- */

view.addEventListener('submit', (event) => {
  const form = event.target.closest('form[data-form]');
  if (!form) return;
  event.preventDefault();
  const data = new FormData(form);
  const name = String(data.get('name') ?? '').trim();
  const amount = Math.max(Number(data.get('amount')) || 0, 0);
  if (!name) return;

  if (form.dataset.form === 'add-entry') {
    state.entries.push({ id: newId('e'), type: 'expense', name, category: String(data.get('category')), amount });
  } else if (form.dataset.form === 'add-income') {
    state.entries.push({ id: newId('e'), type: 'income', name, category: 'other', amount });
  } else if (form.dataset.form === 'add-goal') {
    state.goals.push({
      id: newId('g'),
      name,
      target: Math.max(Number(data.get('target')) || 0, 0),
      saved: 0,
      monthly: Math.max(Number(data.get('monthly')) || 0, 0),
    });
  } else if (form.dataset.form === 'add-bill') {
    const day = Math.min(Math.max(Math.round(Number(data.get('day')) || 1), 1), 31);
    state.bills.push({ id: newId('b'), name, day, amount, category: String(data.get('category')) });
  } else {
    return;
  }
  commit();
});

/* ----- buttons: delete and reset ----- */

view.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action;
  if (action === 'delete-entry') {
    state.entries = state.entries.filter((e) => e.id !== button.dataset.entryId);
  } else if (action === 'delete-goal') {
    state.goals = state.goals.filter((g) => g.id !== button.dataset.goalId);
  } else if (action === 'delete-bill') {
    state.bills = state.bills.filter((b) => b.id !== button.dataset.billId);
  } else if (action === 'reset') {
    state = resetState();
  } else {
    return;
  }
  commit();
});

/* ----- inline editing: entries, goals, bills ----- */

function applyField(list, id, field, raw, isNumber) {
  const item = findById(list, id);
  if (!item) return false;
  item[field] = isNumber ? Math.max(Number(raw) || 0, 0) : String(raw);
  return true;
}

// 'input' fires per keystroke: update the state and the totals strip,
// but leave the DOM (and the caret) alone.
view.addEventListener('input', (event) => {
  const el = event.target;
  if (el.dataset.entryField === 'amount') {
    if (applyField(state.entries, el.dataset.entryId, 'amount', el.value, true)) {
      saveState(state);
      refreshTotals();
    }
  } else if (el.dataset.goalField && el.dataset.goalField !== 'name') {
    if (applyField(state.goals, el.dataset.goalId, el.dataset.goalField, el.value, true)) saveState(state);
  }
});

// 'change' fires when an edit is finished: save and redraw so every
// derived figure (shares, ETAs, verdicts) catches up.
view.addEventListener('change', (event) => {
  const el = event.target;
  let done = false;
  if (el.dataset.entryField) {
    done = applyField(state.entries, el.dataset.entryId, el.dataset.entryField, el.value, el.dataset.entryField === 'amount');
  } else if (el.dataset.goalField) {
    done = applyField(state.goals, el.dataset.goalId, el.dataset.goalField, el.value, el.dataset.goalField !== 'name');
  } else if (el.dataset.billField) {
    done = applyField(state.bills, el.dataset.billId, el.dataset.billField, el.value, el.dataset.billField !== 'name');
  }
  if (done) commit();
});

window.addEventListener('hashchange', render);
render();
