// Hearth & Ledger — the five pages, rendered from the one state.
//
// Dashboard, budget builder, 50/30/20 plan, savings goals and bills are
// all functions of the same state object, so an edit anywhere shows up
// everywhere. Forms and inline inputs carry data-* hooks; main.js wires
// them up once, by delegation, and re-renders after each change.

import { BUCKETS, CATEGORIES, categoryById } from './data.js';
import { daysUntilDue, goalEta, goalProgress, money, pct, totals } from './store.js';
import { categoryBarsSVG, compareBarsSVG, donutSVG } from './charts.js';

export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);

const monthName = () => new Date().toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });

function pageHead(title, lede) {
  return `<div class="page-head"><h1>${title}</h1><p class="lede">${lede}</p></div>`;
}

function categoryOptions(selected) {
  return CATEGORIES.map(
    (c) => `<option value="${c.id}"${c.id === selected ? ' selected' : ''}>${c.label}</option>`,
  ).join('');
}

function bucketTag(bucket) {
  return `<span class="tag ${bucket}">${BUCKETS[bucket].label.slice(0, -1)}</span>`;
}

/* ---------------- dashboard ---------------- */

export function dashboardView(state) {
  const t = totals(state);
  const slices = CATEGORIES.filter((c) => (t.byCategory.get(c.id) ?? 0) > 0).map((c) => ({
    label: c.label,
    value: t.byCategory.get(c.id),
    color: c.color,
  }));
  const legend = slices
    .map(
      (s) => `<li><span class="cat-dot" style="background:${s.color}"></span><span class="grow">${esc(s.label)}</span>
        <span class="pct">${t.outgoings > 0 ? pct((s.value / t.outgoings) * 100) : '0%'}</span><span class="amt">${money(s.value)}</span></li>`,
    )
    .join('');
  const upcoming = [...state.bills]
    .map((b) => ({ ...b, inDays: daysUntilDue(b.day) }))
    .sort((a, b) => a.inDays - b.inDays)
    .slice(0, 3)
    .map(
      (b) => `<li><span class="cat-dot" style="background:${categoryById(b.category).color}"></span>
        <span class="grow">${esc(b.name)} <span class="muted">· due on the ${b.day}${ordinal(b.day)}</span></span>
        <span class="amt">${money(b.amount)}</span></li>`,
    )
    .join('');
  const goalRows = state.goals
    .slice(0, 3)
    .map((g) => {
      const p = goalProgress(g);
      return `<li><span class="grow">${esc(g.name)}<br>
        <span class="bar-track" style="display:block;margin-top:.3rem"><span class="bar-fill green" style="display:block;width:${Math.min(p.pct, 100)}%"></span></span></span>
        <span class="amt">${money(p.saved)} of ${money(p.target)}</span></li>`;
    })
    .join('');

  return `
  ${pageHead(`Your ${monthName()} at a glance`, 'One household, one month, every figure live. Change anything in the budget builder and this page — like all the others — is redrawn from the same numbers.')}
  <div class="grid grid-4" style="margin-bottom:1.1rem">
    <div class="card stat teal"><span class="stat-label">Money in</span><span class="stat-value">${money(t.income)}</span><span class="stat-sub">all income this month</span></div>
    <div class="card stat red"><span class="stat-label">Money out</span><span class="stat-value">${money(t.spent)}</span><span class="stat-sub">${pct(t.spentShare)} of income spent</span></div>
    <div class="card stat green"><span class="stat-label">Into savings</span><span class="stat-value">${money(t.saved)}</span><span class="stat-sub">moved aside on purpose</span></div>
    <div class="card stat amber"><span class="stat-label">Left over</span><span class="stat-value">${money(t.balance)}</span><span class="stat-sub">savings rate ${pct(t.savingsRate)} overall</span></div>
  </div>
  <div class="grid grid-main-side">
    <div class="card">
      <h2>Where the money goes</h2>
      <p class="hint">Every dollar out, split by category — savings transfers included, because they are a choice too.</p>
      <div class="chart-wrap">
        ${donutSVG(slices, { centerTop: money(t.outgoings), centerBottom: 'going out' })}
        <ul class="legend">${legend || '<li class="empty-note">No spending yet — add entries in the budget builder.</li>'}</ul>
      </div>
    </div>
    <div style="display:grid;gap:1.1rem">
      <div class="card">
        <h2>Coming up</h2>
        <p class="hint">The next bills to leave the account.</p>
        <ul class="row-list">${upcoming || '<li class="empty-note">No bills tracked yet.</li>'}</ul>
        <p style="margin:.7rem 0 0"><a href="#/bills">See all bills &amp; reminders →</a></p>
      </div>
      <div class="card">
        <h2>Goals in motion</h2>
        <p class="hint">What the household is saving towards.</p>
        <ul class="row-list">${goalRows || '<li class="empty-note">No goals yet — set one on the goals page.</li>'}</ul>
        <p style="margin:.7rem 0 0"><a href="#/goals">Open the savings goals →</a></p>
      </div>
    </div>
  </div>
  <div class="card" style="margin-top:1.1rem">
    <h2>Income against outgoings</h2>
    <p class="hint">The month in three bars. A healthy month keeps the red bar comfortably shorter than the green one — and gives the difference a job.</p>
    ${compareBarsSVG(t, money)}
    <p style="margin:.6rem 0 0"><a href="#/plan">Check the month against the 50/30/20 rule →</a></p>
  </div>`;
}

function ordinal(n) {
  if (n >= 11 && n <= 13) return 'th';
  return { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th';
}

/* ---------------- budget builder ---------------- */

function entryRow(entry) {
  const cat = categoryById(entry.category);
  if (entry.type === 'income') {
    return `<tr data-entry-row="${entry.id}">
      <td><input class="inline-edit" type="text" value="${esc(entry.name)}" data-entry-field="name" data-entry-id="${entry.id}" aria-label="Entry name"></td>
      <td><span class="tag need">Income</span></td>
      <td class="num"><input class="inline-edit amount-edit" type="number" min="0" step="1" value="${entry.amount}" data-entry-field="amount" data-entry-id="${entry.id}" aria-label="Amount"></td>
      <td><button class="btn danger-ghost" data-action="delete-entry" data-entry-id="${entry.id}" aria-label="Remove ${esc(entry.name)}">✕</button></td>
    </tr>`;
  }
  return `<tr data-entry-row="${entry.id}">
    <td><input class="inline-edit" type="text" value="${esc(entry.name)}" data-entry-field="name" data-entry-id="${entry.id}" aria-label="Entry name"></td>
    <td><select data-entry-field="category" data-entry-id="${entry.id}" aria-label="Category">${categoryOptions(entry.category)}</select> ${bucketTag(cat.bucket)}</td>
    <td class="num"><input class="inline-edit amount-edit" type="number" min="0" step="1" value="${entry.amount}" data-entry-field="amount" data-entry-id="${entry.id}" aria-label="Amount"></td>
    <td><button class="btn danger-ghost" data-action="delete-entry" data-entry-id="${entry.id}" aria-label="Remove ${esc(entry.name)}">✕</button></td>
  </tr>`;
}

export function budgetView(state) {
  const t = totals(state);
  const incomes = state.entries.filter((e) => e.type === 'income');
  const expenses = state.entries.filter((e) => e.type === 'expense');
  const catRows = CATEGORIES.filter((c) => (t.byCategory.get(c.id) ?? 0) > 0).map((c) => ({
    label: c.label,
    value: t.byCategory.get(c.id),
    color: c.color,
  }));

  return `
  ${pageHead('Budget builder', 'The working heart of Hearth & Ledger. Type over any name or amount, move an entry to another category, add your own lines — every total on the site follows at once. Figures are monthly.')}
  <div class="totals-strip" role="status">
    <div><span class="t-label">Income</span><span class="t-value" data-total="income">${money(t.income)}</span></div>
    <div><span class="t-label">Spending</span><span class="t-value" data-total="spent">${money(t.spent)}</span></div>
    <div><span class="t-label">Into savings</span><span class="t-value" data-total="saved">${money(t.saved)}</span></div>
    <div><span class="t-label">Left over</span><span class="t-value" data-total="balance">${money(t.balance)}</span></div>
    <div><span class="t-label">Savings rate</span><span class="t-value" data-total="rate">${pct(t.savingsRate)}</span></div>
  </div>

  <div class="card" style="margin-bottom:1.1rem">
    <h2>Add an entry</h2>
    <form data-form="add-entry" class="form-grid">
      <div><label for="new-name">Name</label><input id="new-name" name="name" type="text" required placeholder="e.g. Weekly market shop"></div>
      <div><label for="new-category">Category</label><select id="new-category" name="category">${categoryOptions('food')}</select></div>
      <div><label for="new-amount">Amount ($)</label><input id="new-amount" name="amount" type="number" min="0" step="1" required placeholder="0"></div>
      <button class="btn" type="submit">Add entry</button>
    </form>
    <p class="hint" style="margin-top:.7rem">Adding to the Savings category counts as money set aside, not money spent. For a new income line, use the income table's add row below.</p>
    <form data-form="add-income" class="form-grid">
      <div><label for="new-inc-name">Income name</label><input id="new-inc-name" name="name" type="text" required placeholder="e.g. Rental income"></div>
      <div><label for="new-inc-kind">Kind</label><select id="new-inc-kind" name="kind"><option>Regular pay</option><option>Side work</option><option>Benefits &amp; credits</option><option>Other income</option></select></div>
      <div><label for="new-inc-amount">Amount ($)</label><input id="new-inc-amount" name="amount" type="number" min="0" step="1" required placeholder="0"></div>
      <button class="btn secondary" type="submit">Add income</button>
    </form>
  </div>

  <div class="grid grid-main-side">
    <div style="display:grid;gap:1.1rem">
      <div class="card">
        <h2>Income — ${money(t.income)} coming in</h2>
        <table class="entries"><thead><tr><th>Entry</th><th>Kind</th><th class="num">Amount</th><th></th></tr></thead>
        <tbody>${incomes.map(entryRow).join('') || '<tr><td colspan="4" class="empty-note">No income lines yet.</td></tr>'}</tbody></table>
      </div>
      <div class="card">
        <h2>Spending &amp; saving — ${money(t.outgoings)} going out</h2>
        <table class="entries"><thead><tr><th>Entry</th><th>Category</th><th class="num">Amount</th><th></th></tr></thead>
        <tbody>${expenses.map(entryRow).join('') || '<tr><td colspan="4" class="empty-note">No expense lines yet.</td></tr>'}</tbody>
        <tfoot><tr><td colspan="2">Total out</td><td class="num">${money(t.outgoings)}</td><td></td></tr></tfoot></table>
      </div>
    </div>
    <div style="display:grid;gap:1.1rem;align-content:start">
      <div class="card">
        <h2>Totals by category</h2>
        <p class="hint">Where this month's outgoings land, biggest first.</p>
        ${catRows.length ? categoryBarsSVG(catRows, money) : '<p class="empty-note">Nothing to chart yet.</p>'}
      </div>
      <div class="card">
        <h2>Start again</h2>
        <p class="hint">Made a mess of the sample month? Put it back exactly as it was.</p>
        <button class="btn secondary" data-action="reset">Restore the sample month</button>
      </div>
    </div>
  </div>`;
}

/* ---------------- 50/30/20 plan ---------------- */

function planRow(bucket, t) {
  const info = BUCKETS[bucket];
  const value = t.byBucket[bucket];
  const share = t.income > 0 ? (value / t.income) * 100 : 0;
  const over = share - info.target;
  const fillClass = bucket === 'saving' ? 'green' : over > 3 ? 'red' : over > -3 ? 'amber' : '';
  return `<div class="plan-row">
    <div class="plan-top"><span class="plan-name">${info.label}</span>
    <span class="plan-figures">${money(value)} · ${pct(share)} of income · guideline ${info.target}%</span></div>
    <div class="target-marker-wrap">
      <div class="bar-track" style="margin-top:1.15rem"><div class="bar-fill ${fillClass}" style="width:${Math.min(share, 100)}%"></div></div>
      <span class="target-marker" style="left:${info.target}%"></span>
    </div>
  </div>`;
}

function verdict(t) {
  if (t.income <= 0) return { cls: 'warn', lines: ['Add your income in the budget builder and this page will read your month against the 50/30/20 guideline.'] };
  const needs = (t.byBucket.need / t.income) * 100;
  const wants = (t.byBucket.want / t.income) * 100;
  const saving = (t.byBucket.saving / t.income) * 100;
  const housing = ((t.byCategory.get('housing') ?? 0) / t.income) * 100;
  const lines = [];
  let cls = 'good';
  if (needs > 55) {
    cls = 'bad';
    lines.push(`Needs take ${pct(needs)} of income — well past the 50% guideline. Housing alone is ${pct(housing)}, so the rent or mortgage is the lever that matters; trimming coffees will not move this number.`);
  } else if (needs > 50) {
    cls = 'warn';
    lines.push(`Needs take ${pct(needs)} of income, just over the 50% guideline — close enough that one cheaper contract (energy, insurance, phone) could pull it back under.`);
  } else {
    lines.push(`Needs take ${pct(needs)} of income, inside the 50% guideline. The fixed costs leave real room to breathe.`);
  }
  if (wants > 30) {
    if (cls === 'good') cls = 'warn';
    lines.push(`Wants are at ${pct(wants)}, over the 30% guideline. That is the gentlest place to find money: eating out and shopping are usually where it hides.`);
  } else {
    lines.push(`Wants sit at ${pct(wants)} of income, under the 30% guideline — the fun is funded without borrowing from the future.`);
  }
  if (saving >= 20) {
    lines.push(`Savings transfers reach ${pct(saving)} of income, meeting the 20% guideline before counting anything left over. With the month's leftover included, the household keeps ${pct(t.savingsRate)} of what it earns.`);
  } else {
    lines.push(`Savings transfers are ${pct(saving)} of income against a 20% guideline. The month still keeps ${pct(t.savingsRate)} overall once the leftover is counted — giving that leftover a named goal would make it likelier to survive the month.`);
  }
  if (t.balance < 0) {
    cls = 'bad';
    lines.push(`Careful: the month is ${money(-t.balance)} over income before savings. Something has to give — start with the wants, then look at the biggest need.`);
  }
  return { cls, lines };
}

export function planView(state) {
  const t = totals(state);
  const v = verdict(t);
  const needRows = CATEGORIES.filter((c) => c.bucket === 'need' && (t.byCategory.get(c.id) ?? 0) > 0).map((c) => ({
    label: c.label,
    value: t.byCategory.get(c.id),
    color: c.color,
  }));
  const unallocated = t.balance > 0
    ? `<div class="plan-row"><div class="plan-top"><span class="plan-name">Not yet given a job</span><span class="plan-figures">${money(t.balance)} · ${pct((t.balance / t.income) * 100)} of income</span></div>
       <div class="bar-track" style="margin-top:.4rem"><div class="bar-fill amber" style="width:${Math.min((t.balance / t.income) * 100, 100)}%"></div></div>
       <p class="hint">Money left over after every entry. It counts towards your savings rate — and it lasts longer with a goal's name on it.</p></div>`
    : '';

  return `
  ${pageHead('The 50/30/20 plan', 'A rule of thumb with a long track record: aim to spend about 50% of after-tax income on needs, 30% on wants, and move 20% into savings. It is a compass, not a law — this page reads your real month against it.')}
  <div class="grid grid-main-side">
    <div class="card">
      <h2>Your split this month</h2>
      <p class="hint">Bars show your actual share of income; the black tick is the guideline.</p>
      ${planRow('need', t)}
      ${planRow('want', t)}
      ${planRow('saving', t)}
      ${unallocated}
    </div>
    <div style="display:grid;gap:1.1rem;align-content:start">
      <div class="verdict ${v.cls}"><h3 style="margin-bottom:.45rem">The verdict</h3>${v.lines.map((l) => `<p>${l}</p>`).join('')}</div>
      <div class="card">
        <h2>What counts as a need here</h2>
        <p class="hint">The needs bucket, itemised by category.</p>
        ${needRows.length ? categoryBarsSVG(needRows, money) : '<p class="empty-note">No needs recorded yet.</p>'}
      </div>
    </div>
  </div>`;
}

/* ---------------- savings goals ---------------- */

function goalCard(goal) {
  const p = goalProgress(goal);
  return `<div class="card" data-goal-card="${goal.id}">
    <div class="goal-head">
      <h2><input class="inline-edit" type="text" value="${esc(goal.name)}" data-goal-field="name" data-goal-id="${goal.id}" aria-label="Goal name" style="font:inherit;font-weight:700"></h2>
      <button class="btn danger-ghost" data-action="delete-goal" data-goal-id="${goal.id}" aria-label="Remove ${esc(goal.name)}">✕</button>
    </div>
    <div class="bar-track progress-big"><div class="bar-fill green" style="width:${Math.min(p.pct, 100)}%"></div></div>
    <div class="goal-figures">
      <div><span>Target</span><strong>$<input class="inline-edit amount-edit" type="number" min="0" step="10" value="${goal.target}" data-goal-field="target" data-goal-id="${goal.id}" aria-label="Target amount" style="display:inline-block;width:6.2rem"></strong></div>
      <div><span>Saved so far</span><strong>$<input class="inline-edit amount-edit" type="number" min="0" step="10" value="${goal.saved}" data-goal-field="saved" data-goal-id="${goal.id}" aria-label="Saved so far" style="display:inline-block;width:6.2rem"></strong></div>
      <div><span>Per month</span><strong>$<input class="inline-edit amount-edit" type="number" min="0" step="10" value="${goal.monthly}" data-goal-field="monthly" data-goal-id="${goal.id}" aria-label="Monthly contribution" style="display:inline-block;width:6.2rem"></strong></div>
      <div><span>Still to go</span><strong>${money(p.remaining)}</strong></div>
    </div>
    <p class="hint" style="margin-bottom:0">${pct(p.pct)} there · ${goalEta(goal)}</p>
  </div>`;
}

export function goalsView(state) {
  const t = totals(state);
  const totalMonthly = state.goals.reduce((s, g) => s + Math.max(Number(g.monthly) || 0, 0), 0);
  const totalRemaining = state.goals.reduce((s, g) => s + goalProgress(g).remaining, 0);
  return `
  ${pageHead('Savings goals', 'Named goals save better than vague intentions. Set a target, say what goes in each month, and the planner works out the rest — how much is left and the month you arrive. Type over any figure to change it.')}
  <div class="totals-strip" role="status">
    <div><span class="t-label">Going to goals</span><span class="t-value">${money(totalMonthly)} / month</span></div>
    <div><span class="t-label">Still to save</span><span class="t-value">${money(totalRemaining)}</span></div>
    <div><span class="t-label">Budgeted to savings</span><span class="t-value">${money(t.saved)} / month</span></div>
    <div><span class="t-label">Active goals</span><span class="t-value">${state.goals.length}</span></div>
  </div>
  <div class="grid grid-2" style="margin-bottom:1.1rem">
    ${state.goals.map(goalCard).join('') || '<div class="card"><p class="empty-note">No goals yet — add your first one below.</p></div>'}
  </div>
  <div class="card">
    <h2>Add a goal</h2>
    <form data-form="add-goal" class="form-grid">
      <div><label for="goal-name">Goal name</label><input id="goal-name" name="name" type="text" required placeholder="e.g. New boiler fund"></div>
      <div><label for="goal-target">Target ($)</label><input id="goal-target" name="target" type="number" min="1" step="10" required placeholder="5000"></div>
      <div><label for="goal-monthly">Per month ($)</label><input id="goal-monthly" name="monthly" type="number" min="0" step="10" required placeholder="200"></div>
      <button class="btn" type="submit">Add goal</button>
    </form>
    <p class="hint" style="margin-top:.7rem">Tip: match the monthly figure to a savings line in the budget builder, so the plan and the goals tell the same story.</p>
  </div>`;
}

/* ---------------- bills ---------------- */

function billRow(bill) {
  const inDays = daysUntilDue(bill.day);
  const tag = inDays === 0 ? '<span class="tag due">Due today</span>' : inDays <= 5 ? `<span class="tag soon">In ${inDays} days</span>` : `<span class="tag later">In ${inDays} days</span>`;
  return `<li>
    <span class="cat-dot" style="background:${categoryById(bill.category).color}"></span>
    <span class="grow"><input class="inline-edit" type="text" value="${esc(bill.name)}" data-bill-field="name" data-bill-id="${bill.id}" aria-label="Bill name" style="max-width:16rem">
    <span class="muted">· ${esc(categoryById(bill.category).label)} · due on the ${bill.day}${ordinal(bill.day)} of each month</span></span>
    ${tag}
    <span class="amt">${money(bill.amount)}</span>
    <button class="btn danger-ghost" data-action="delete-bill" data-bill-id="${bill.id}" aria-label="Remove ${esc(bill.name)}">✕</button>
  </li>`;
}

export function billsView(state) {
  const sorted = [...state.bills].sort((a, b) => a.day - b.day);
  const monthly = state.bills.reduce((s, b) => s + Math.max(Number(b.amount) || 0, 0), 0);
  const next = [...state.bills].map((b) => ({ ...b, inDays: daysUntilDue(b.day) })).sort((a, b) => a.inDays - b.inDays)[0];
  return `
  ${pageHead('Bills & reminders', 'The fixed heartbeat of the month: every recurring bill, the day it leaves the account, and how long you have got. Keep this list honest and no direct debit ever ambushes the grocery money.')}
  <div class="grid grid-3" style="margin-bottom:1.1rem">
    <div class="card stat teal"><span class="stat-label">Bills each month</span><span class="stat-value">${money(monthly)}</span><span class="stat-sub">${state.bills.length} recurring bills</span></div>
    <div class="card stat amber"><span class="stat-label">Bills each year</span><span class="stat-value">${money(monthly * 12)}</span><span class="stat-sub">the same list, twelve times</span></div>
    <div class="card stat"><span class="stat-label">Next bill due</span><span class="stat-value">${next ? esc(next.name) : '—'}</span><span class="stat-sub">${next ? (next.inDays === 0 ? 'today' : `in ${next.inDays} days`) + ' · ' + money(next.amount) : 'nothing tracked yet'}</span></div>
  </div>
  <div class="card" style="margin-bottom:1.1rem">
    <h2>The month's bills, in due order</h2>
    <ul class="row-list">${sorted.map(billRow).join('') || '<li class="empty-note">No bills tracked yet — add the first one below.</li>'}</ul>
  </div>
  <div class="card">
    <h2>Add a bill</h2>
    <form data-form="add-bill" class="form-grid-5">
      <div><label for="bill-name">Bill name</label><input id="bill-name" name="name" type="text" required placeholder="e.g. Council tax"></div>
      <div><label for="bill-category">Category</label><select id="bill-category" name="category">${categoryOptions('utilities')}</select></div>
      <div><label for="bill-day">Due day</label><input id="bill-day" name="day" type="number" min="1" max="31" step="1" required placeholder="15"></div>
      <div><label for="bill-amount">Amount ($)</label><input id="bill-amount" name="amount" type="number" min="0" step="1" required placeholder="0"></div>
      <button class="btn" type="submit">Add bill</button>
    </form>
    <p class="hint" style="margin-top:.7rem">Bills are the reminder list; the same money also belongs in the budget builder as an entry, so the month's totals include it.</p>
  </div>`;
}
