// Hearth & Ledger — the catalogue and the sample household.
//
// Categories carry the 50/30/20 bucket each kind of spending belongs to:
// needs (the bills you must pay), wants (the nice-to-haves) and savings
// (money moved out of reach on purpose). The sample figures below are a
// realistic month for a two-earner household; every number on the site is
// computed from entries like these, and visitors can replace them all.

export const BUCKETS = {
  need: { label: 'Needs', target: 50 },
  want: { label: 'Wants', target: 30 },
  saving: { label: 'Savings', target: 20 },
};

export const CATEGORIES = [
  { id: 'housing', label: 'Housing', bucket: 'need', color: '#14665a' },
  { id: 'food', label: 'Food & groceries', bucket: 'need', color: '#5b8c5a' },
  { id: 'utilities', label: 'Utilities & bills', bucket: 'need', color: '#7a6fa0' },
  { id: 'transport', label: 'Transport', bucket: 'need', color: '#4a7fa5' },
  { id: 'health', label: 'Health', bucket: 'need', color: '#c2703e' },
  { id: 'entertainment', label: 'Entertainment & eating out', bucket: 'want', color: '#e8a33d' },
  { id: 'shopping', label: 'Shopping & home', bucket: 'want', color: '#bc4b38' },
  { id: 'savings', label: 'Savings & investments', bucket: 'saving', color: '#2e7d4f' },
  { id: 'other', label: 'Everything else', bucket: 'want', color: '#8a8f6a' },
];

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

let nextId = 1;
export function newId(prefix) {
  nextId += 1;
  return `${prefix}-${Date.now().toString(36)}-${nextId}`;
}

// A fresh copy of the sample month. Entries: type is 'income' or
// 'expense'; expenses carry a category, income does not need one.
export function defaultState() {
  return {
    entries: [
      { id: 'e1', type: 'income', name: 'Salary — Alex (after tax)', category: 'other', amount: 3400 },
      { id: 'e2', type: 'income', name: 'Salary — Sam (after tax)', category: 'other', amount: 2350 },
      { id: 'e3', type: 'income', name: 'Freelance & side work', category: 'other', amount: 380 },
      { id: 'e4', type: 'expense', name: 'Rent', category: 'housing', amount: 2150 },
      { id: 'e5', type: 'expense', name: 'Home insurance', category: 'housing', amount: 74 },
      { id: 'e6', type: 'expense', name: 'Weekly supermarket shop', category: 'food', amount: 720 },
      { id: 'e7', type: 'expense', name: 'Bakery & farmers market', category: 'food', amount: 120 },
      { id: 'e8', type: 'expense', name: 'School lunches & supplies', category: 'food', amount: 160 },
      { id: 'e9', type: 'expense', name: 'Electricity & water', category: 'utilities', amount: 148 },
      { id: 'e10', type: 'expense', name: 'Internet & phones', category: 'utilities', amount: 96 },
      { id: 'e11', type: 'expense', name: 'Car loan payment', category: 'transport', amount: 289 },
      { id: 'e12', type: 'expense', name: 'Fuel & transit passes', category: 'transport', amount: 215 },
      { id: 'e13', type: 'expense', name: 'Car insurance', category: 'transport', amount: 132 },
      { id: 'e14', type: 'expense', name: 'Health insurance top-up', category: 'health', amount: 88 },
      { id: 'e15', type: 'expense', name: 'Gym & sports club', category: 'health', amount: 54 },
      { id: 'e16', type: 'expense', name: 'Restaurants & takeaways', category: 'entertainment', amount: 190 },
      { id: 'e17', type: 'expense', name: 'Streaming & cinema', category: 'entertainment', amount: 68 },
      { id: 'e18', type: 'expense', name: 'Clothes & home bits', category: 'shopping', amount: 145 },
      { id: 'e19', type: 'expense', name: 'Emergency fund transfer', category: 'savings', amount: 500 },
      { id: 'e20', type: 'expense', name: 'Holiday fund transfer', category: 'savings', amount: 250 },
    ],
    goals: [
      { id: 'g1', name: 'Emergency fund', target: 10000, saved: 6400, monthly: 500 },
      { id: 'g2', name: 'Family holiday in Lisbon', target: 2400, saved: 1150, monthly: 250 },
      { id: 'g3', name: 'Deposit for a bigger flat', target: 15000, saved: 3200, monthly: 300 },
    ],
    bills: [
      { id: 'b1', name: 'Rent', day: 1, amount: 2150, category: 'housing' },
      { id: 'b2', name: 'Gym & sports club', day: 5, amount: 54, category: 'health' },
      { id: 'b3', name: 'Streaming bundle', day: 9, amount: 68, category: 'entertainment' },
      { id: 'b4', name: 'Electricity & water', day: 12, amount: 148, category: 'utilities' },
      { id: 'b5', name: 'Internet & phones', day: 18, amount: 96, category: 'utilities' },
      { id: 'b6', name: 'Car insurance', day: 24, amount: 132, category: 'transport' },
    ],
  };
}
