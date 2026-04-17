# Design Document

## Expense & Budget Visualizer

---

## Overview

The Expense & Budget Visualizer is a zero-dependency, client-side single-page application (SPA) built with plain HTML, CSS, and Vanilla JavaScript. It allows users to record personal expense transactions, view a running total balance, and explore spending distribution via a live pie chart. All data is persisted in the browser's `localStorage` — no server, build step, or installation required.

The app is intentionally minimal: one HTML file, one CSS file, one JS file, and Chart.js loaded via CDN. This keeps the architecture flat and the delivery frictionless (open `index.html` → done).

**Key design decisions:**
- **No framework**: Vanilla JS with direct DOM manipulation keeps the bundle zero and the mental model simple.
- **Chart.js via CDN**: Provides a production-quality pie chart without a build pipeline. Version 4.5.x (latest stable) is used.
- **localStorage as the data store**: Transactions are serialized as a JSON array and stored under a single key (`ebv_transactions`). The entire array is rewritten on every mutation — acceptable for the expected data volume. Custom categories are stored under a separate key (`ebv_categories`).
- **Module pattern**: `app.js` is organized into clearly separated concerns (state, storage, rendering, validation, chart) using plain functions and a single shared state object, avoiding global variable sprawl.
- **Additive feature design**: Custom categories, monthly summary, and sort are implemented as additive modules that extend existing state and render functions without modifying the core transaction flow.

---

## Architecture

The app follows a unidirectional data flow:

```
User Action
    │
    ▼
Event Handler (app.js)
    │
    ├─► Validator  ──(invalid)──► Show error messages
    │
    ▼ (valid)
State Mutation (add / delete transaction)
    │
    ├─► Storage.save()  ──► localStorage
    │
    └─► Render()
            ├─► renderTransactionList()
            ├─► renderBalance()
            └─► renderChart()
```

On app initialisation:

```
DOMContentLoaded
    │
    ├─► Storage.load()  ──► parse localStorage ──(error)──► warn + empty state
    │
    └─► Render()
```

There is no virtual DOM, no reactive framework, and no event bus. State is a plain in-memory array of transaction objects. Every mutation triggers a full re-render of all three output components (list, balance, chart). Given the expected data volume (tens to low hundreds of transactions), this is fast enough to comfortably meet the 100ms update requirement.

---

## Components and Interfaces

### File Structure

```
index.html
css/
  style.css
js/
  app.js
```

### `index.html`

Provides the static shell. Contains:
- `<link>` to `css/style.css`
- Chart.js CDN `<script>` tag (loaded before `app.js`)
- `<script src="js/app.js" defer>`
- Semantic HTML layout: `<header>`, `<main>`, `<section>` elements with stable `id` attributes used as DOM anchors

Key element IDs (used by `app.js`):
| ID | Purpose |
|----|---------|
| `balance-display` | Shows total balance |
| `transaction-form` | The input form |
| `input-name` | Item name text field |
| `input-amount` | Amount number field |
| `input-category` | Category `<select>` |
| `transaction-list` | `<ul>` for transaction rows |
| `spending-chart` | `<canvas>` for Chart.js |
| `storage-warning` | Hidden warning banner for localStorage errors |
| `sort-control` | `<select>` for sort order |
| `category-manager` | Section containing custom category form + list |
| `custom-category-input` | Text field for new category name |
| `custom-category-list` | `<ul>` listing current custom categories |
| `monthly-summary` | Section containing the monthly summary table/list |

### `js/app.js` — Internal Module Breakdown

The single JS file is organized into logical sections:

#### State

```js
// Single source of truth
let transactions = []; // Transaction[]
let customCategories = []; // string[]  — user-defined category names
let activeSortOrder = 'default'; // 'default' | 'amount-asc' | 'amount-desc' | 'category-az'
```

#### Transaction Object Shape

```js
{
  id: string,       // crypto.randomUUID() or Date.now().toString()
  name: string,     // item name
  amount: number,   // positive float
  category: string, // any value from getAllCategories()
  date: string      // ISO 8601 date string, e.g. "2026-04-17"
}
```

#### Storage Module

```js
Storage.load()                    // → Transaction[] | []   (reads + parses localStorage; catches errors)
Storage.save(transactions)        // → void      (serializes + writes to localStorage)
Storage.loadCategories()          // → string[]  (reads custom categories from 'ebv_categories'; catches errors)
Storage.saveCategories(cats)      // → void      (serializes + writes custom categories)
```

Keys: `'ebv_transactions'`, `'ebv_categories'`

#### Validator Module

```js
Validator.validate(name, amount, category)
// → { valid: boolean, errors: { name?: string, amount?: string, category?: string } }
```

Rules:
- `name`: must be non-empty after trimming
- `amount`: must parse to a finite number greater than 0
- `category`: must be one of `getAllCategories()` (default + custom)

#### Category Module

```js
const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

getAllCategories()                  // → string[]  — DEFAULT_CATEGORIES + customCategories
CategoryManager.add(name)          // → { ok: boolean, error?: string }  — validates + pushes + saves + re-renders dropdown + re-renders custom list
CategoryManager.delete(name)       // → { ok: boolean, error?: string }  — checks no transactions use it, removes + saves + re-renders
CategoryManager.renderDropdown()   // → void  — rebuilds #input-category <select> options
CategoryManager.renderList()       // → void  — rebuilds #custom-category-list <ul>
```

#### Sort Module

```js
SortManager.getOrder()             // → activeSortOrder
SortManager.setOrder(order)        // → void  — sets activeSortOrder, calls renderAll()
SortManager.getSortedTransactions(transactions)
// → Transaction[]  — returns a sorted copy; never mutates the source array
```

Sort orders:
- `'default'` — insertion order (original array order)
- `'amount-asc'` — ascending by amount
- `'amount-desc'` — descending by amount
- `'category-az'` — alphabetical by category name

#### Monthly Summary Module

```js
computeMonthlySummary(transactions)
// → MonthlySummary[]  sorted reverse-chronologically

renderMonthlySummary(transactions)
// → void  — rebuilds #monthly-summary contents
```

#### Render Module

```js
renderAll()                          // calls all renderers using global state
renderTransactionList(transactions)  // rebuilds <ul> contents — uses SortManager.getSortedTransactions() internally
renderBalance(transactions)          // updates balance text
renderMonthlySummary(transactions)   // updates monthly summary section
```

#### Chart Module

```js
ChartManager.init(canvasEl)      // creates Chart.js instance
ChartManager.update(transactions) // recomputes category data + calls chart.update()
```

Chart.js instance is stored in a module-level variable and reused (`.update()` rather than destroy/recreate) to avoid canvas flicker.

#### Event Handlers

```js
handleFormSubmit(event)   // validates → mutates state → saves → renders
handleDeleteClick(event)  // event delegation on <ul> → mutates state → saves → renders
```

Delete uses event delegation on the `<ul>` element (single listener, not one per row).

### `css/style.css`

Responsibilities:
- CSS custom properties for color palette and typography
- Responsive two-column layout (form + list left, chart right) collapsing to single column below ~600px via CSS Grid / media query
- Scrollable transaction list (`overflow-y: auto; max-height: ...`)
- Visual feedback: `:hover`, `:focus-visible` states on interactive elements
- Error message styles (inline, red, hidden by default via `.hidden` class)
- Placeholder state for empty chart

---

## Data Models

### Transaction

```ts
interface Transaction {
  id: string;          // unique identifier (UUID or timestamp string)
  name: string;        // item name, non-empty, trimmed
  amount: number;      // positive finite number
  category: string;    // any value from getAllCategories()
  date: string;        // ISO 8601 date string, e.g. "2026-04-17"
}
```

### localStorage Schema

```
Key:   'ebv_transactions'
Value: JSON.stringify(Transaction[])

Key:   'ebv_categories'
Value: JSON.stringify(string[])   // custom category names only
```

Example:
```json
// ebv_transactions
[
  { "id": "1720000000000", "name": "Lunch", "amount": 12.50, "category": "Food", "date": "2026-04-17" },
  { "id": "1720000001000", "name": "Bus pass", "amount": 30.00, "category": "Transport", "date": "2026-04-17" }
]

// ebv_categories
["Groceries", "Healthcare"]
```

### MonthlySummary (computed, not stored)

```ts
interface MonthlySummary {
  month: string;      // "YYYY-MM", e.g. "2026-04"
  label: string;      // human-readable, e.g. "April 2026"
  expenses: number;   // sum of all transaction amounts in this month
  balance: number;    // same as expenses (all entries are expenses in MVP)
}
```

Computed by `computeMonthlySummary(transactions)`:

```js
function computeMonthlySummary(transactions) {
  const map = {};
  transactions.forEach(t => {
    const month = t.date.slice(0, 7); // "YYYY-MM"
    if (!map[month]) map[month] = { month, expenses: 0 };
    map[month].expenses += t.amount;
  });
  return Object.values(map)
    .sort((a, b) => b.month.localeCompare(a.month)); // reverse-chronological
}
```

### Validation Result

```ts
interface ValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    amount?: string;
    category?: string;
  };
}
```

### Chart Data (computed, not stored)

```ts
interface CategoryTotals {
  Food: number;
  Transport: number;
  Fun: number;
}
```

Computed on every render from the current `transactions` array:

```js
function computeCategoryTotals(transactions) {
  return transactions.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});
}
```

Only categories with at least one transaction appear as chart segments.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transaction submission adds to list

*For any* valid transaction (non-empty name, positive amount, valid category), submitting it via the form should result in the transaction appearing in the transaction list, and the list length increasing by exactly one.

**Validates: Requirements 1.2**

---

### Property 2: Invalid submission is rejected and list is unchanged

*For any* form submission where at least one field is empty or the amount is not a positive number, the transaction list should remain unchanged and at least one error message should be visible in the DOM.

**Validates: Requirements 2.1, 2.2, 2.3**

---

### Property 3: Balance invariant — balance equals sum of all transaction amounts

*For any* sequence of add and delete operations on the transaction list, the value displayed in the Balance_Display should always equal the arithmetic sum of the `amount` fields of all transactions currently in the list (and 0 when the list is empty).

**Validates: Requirements 1.4, 4.4, 5.2, 5.3**

---

### Property 4: Chart data invariant — segments match category totals

*For any* set of transactions, the Chart's dataset values should equal the sum of amounts grouped by category, and the number of chart segments should equal the number of distinct categories that have at least one transaction.

**Validates: Requirements 1.5, 4.5, 6.1, 6.2, 6.3**

---

### Property 5: Form resets after valid submission

*For any* valid transaction submission, all Input_Form fields (name, amount, category) should be reset to their default empty/unselected state after the transaction is added.

**Validates: Requirements 1.6**

---

### Property 6: Transaction list renders all required fields

*For any* transaction in the transaction list, its rendered DOM row should contain the item name, the amount, and the category.

**Validates: Requirements 3.1, 4.1**

---

### Property 7: localStorage persistence round-trip on add

*For any* valid transaction that is added, reading and parsing `localStorage['ebv_transactions']` should return an array that contains a transaction with the same name, amount, and category as the one that was added.

**Validates: Requirements 1.3, 7.2**

---

### Property 8: localStorage persistence round-trip on delete

*For any* transaction that is deleted from the list, reading and parsing `localStorage['ebv_transactions']` should return an array that does not contain a transaction with that transaction's `id`.

**Validates: Requirements 4.3, 7.3**

---

### Property 9: App restore from localStorage on initialisation

*For any* non-empty set of transactions previously persisted to `localStorage['ebv_transactions']`, initialising the app should result in all those transactions being rendered in the Transaction_List.

**Validates: Requirements 3.3, 7.1**

---

### Property 10: Custom category persists and appears in dropdown

*For any* valid custom category name (non-empty, not a duplicate), adding it should result in: (a) the category appearing in `getAllCategories()`, (b) the `#input-category` dropdown containing the new option, and (c) `localStorage['ebv_categories']` containing the new name.

**Validates: Requirements 11.2, 11.3, 11.7**

---

### Property 11: Duplicate custom category is rejected

*For any* category name that already exists in `getAllCategories()` (case-insensitive), attempting to add it again should leave the category list unchanged and return an error.

**Validates: Requirements 11.9**

---

### Property 12: Custom category with associated transactions cannot be deleted

*For any* custom category that has at least one transaction assigned to it, attempting to delete that category should leave both the category list and the transaction list unchanged.

**Validates: Requirements 11.6**

---

### Property 13: Monthly summary totals match transaction amounts

*For any* set of transactions, the sum of all `expenses` values across all months in the Monthly_Summary should equal the sum of all transaction amounts. Each transaction should appear in exactly the month corresponding to its `date` field.

**Validates: Requirements 12.1, 12.2, 12.4**

---

### Property 14: Sort does not mutate the transactions array

*For any* sort order applied via `SortManager.getSortedTransactions(transactions)`, the original `transactions` array should remain in its original insertion order after the call.

**Validates: Requirements 13.5**

---

### Property 15: Sort order is stable and correct

*For any* set of transactions sorted by amount ascending, each consecutive pair in the result should satisfy `a.amount <= b.amount`. For amount descending, `a.amount >= b.amount`. For category A–Z, `a.category <= b.category` lexicographically.

**Validates: Requirements 13.1, 13.2**

---

## Error Handling

### localStorage Unavailable or Corrupt

`Storage.load()` wraps the read in a `try/catch`:
- If `localStorage` throws (e.g. private browsing quota exceeded, security error) or `JSON.parse` fails, the function returns `[]` and sets a flag.
- After initialisation, if the flag is set, the `#storage-warning` banner is made visible with a non-blocking message: *"Your data could not be loaded. Changes will not be saved this session."*
- The app continues to function normally in-memory for the session.

### Validation Errors

- Errors are displayed inline next to each field using `<span class="error-msg">` elements.
- All error spans are hidden by default (`.hidden` class / `display: none`).
- On each submission attempt, all errors are cleared first, then re-evaluated.
- The form is not submitted (default prevented) when validation fails.

### Chart Rendering — Empty State

- When `transactions` is empty, `ChartManager.update()` destroys the existing chart instance (if any) and shows a `<p id="chart-placeholder">` element with the text *"No spending data yet."*
- When the first transaction is added, the placeholder is hidden and the chart is (re)created.

### Invalid Amount Edge Cases

- `amount` field is `type="number"` in HTML, but the validator also checks `parseFloat` result to guard against browser inconsistencies.
- Zero and negative values are explicitly rejected with the message: *"Amount must be a positive number."*

---

## Testing Strategy

### Approach

This app uses a **dual testing approach**:
- **Unit / example-based tests**: verify specific behaviors, edge cases, and error conditions
- **Property-based tests**: verify universal invariants across randomly generated inputs

The property-based testing library used is **[fast-check](https://github.com/dubzzz/fast-check)** (JavaScript), loaded as a dev dependency or via CDN in the test environment. Tests are run with a minimum of **100 iterations per property**.

Since the core logic (validation, state mutation, balance computation, chart data computation, localStorage serialization) consists of pure or near-pure functions, PBT is well-suited here.

### Test File Structure

```
tests/
  unit/
    validator.test.js       // example-based tests for Validator
    storage.test.js         // example-based tests for Storage (mocked localStorage)
    render.test.js          // example-based tests for render helpers
  property/
    transactions.property.js  // property-based tests for all 9 correctness properties
```

### Property-Based Test Configuration

Each property test:
- Uses `fc.assert(fc.property(...))` with `{ numRuns: 100 }` minimum
- Is tagged with a comment referencing the design property:
  ```js
  // Feature: expense-budget-visualizer, Property 3: Balance invariant
  ```

### Arbitraries (Generators)

```js
// Valid transaction
const validTransaction = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }).map(s => s.trim()).filter(s => s.length > 0),
  amount: fc.float({ min: 0.01, max: 100000, noNaN: true }),
  category: fc.constantFrom('Food', 'Transport', 'Fun')
});

// Invalid amount values
const invalidAmount = fc.oneof(
  fc.constant(0),
  fc.float({ max: -0.01 }),
  fc.constant(NaN),
  fc.constant(Infinity),
  fc.constant('')
);

// Incomplete form inputs (at least one field missing)
const incompleteInput = fc.record({
  name: fc.oneof(fc.constant(''), fc.string()),
  amount: fc.oneof(fc.constant(''), fc.string()),
  category: fc.oneof(fc.constant(''), fc.constantFrom('Food', 'Transport', 'Fun'))
}).filter(({ name, amount, category }) => !name || !amount || !category);
```

### Unit Test Coverage

| Area | Tests |
|------|-------|
| `Validator.validate` | All field combinations, boundary amounts, whitespace-only name |
| `Storage.load` | Valid JSON, empty, corrupt JSON, localStorage throws |
| `Storage.save` | Serialization correctness |
| `computeCategoryTotals` | Empty array, single category, all three categories |
| `renderBalance` | Zero, single transaction, multiple transactions |
| Chart empty state | Placeholder shown when transactions = [] |
| Chart restore | Placeholder hidden when transactions added |

### Integration / Smoke Tests (Manual)

- Open `index.html` in Chrome, Firefox, Edge, Safari — verify no console errors
- Verify layout at 320px, 768px, 1440px viewport widths
- Verify localStorage persistence across page reload
- Verify 100ms update responsiveness (DevTools Performance panel)
