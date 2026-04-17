# Implementation Plan: Expense & Budget Visualizer

## Overview

Implement a zero-dependency, client-side SPA using plain HTML, CSS, and Vanilla JavaScript. The app records expense transactions, displays a running balance, and renders a live pie chart via Chart.js (CDN). Data is persisted in `localStorage`. The implementation follows a unidirectional data flow: user action → validation → state mutation → storage → render.

## Tasks

- [x] 1. Scaffold project structure and static HTML shell
  - Create `index.html` with semantic layout (`<header>`, `<main>`, `<section>`)
  - Add all required element IDs: `balance-display`, `transaction-form`, `input-name`, `input-amount`, `input-category`, `transaction-list`, `spending-chart`, `storage-warning`
  - Include Chart.js CDN `<script>` tag and `<script src="js/app.js" defer>`
  - Add `<link>` to `css/style.css`
  - Create empty `css/style.css` and `js/app.js` placeholder files
  - _Requirements: 8.1, 8.2, 8.3, 8.5_

- [x] 2. Implement CSS layout and visual design
  - Define CSS custom properties for colour palette and typography
  - Implement responsive two-column grid layout (form + list left, chart right) collapsing to single column below ~600px
  - Style `Balance_Display`, `Input_Form`, `Transaction_List`, and `Chart` sections with clear visual hierarchy
  - Add scrollable transaction list (`overflow-y: auto; max-height`)
  - Add `:hover` and `:focus-visible` states on all interactive controls
  - Add `.hidden` utility class and inline error message styles
  - Ensure body text is at least 14px and colour contrast meets WCAG AA ratios
  - _Requirements: 9.2, 10.1, 10.2, 10.3, 10.4_

- [x] 3. Implement core state, Storage module, and app initialisation
  - [x] 3.1 Implement state and Storage module in `js/app.js`
    - Define `let transactions = []` as the single source of truth
    - Implement `Storage.load()` — reads and JSON-parses `localStorage['ebv_transactions']`; on error returns `[]` and sets an error flag
    - Implement `Storage.save(transactions)` — serializes and writes the full array to `localStorage['ebv_transactions']`
    - On `DOMContentLoaded`, call `Storage.load()`, populate `transactions`, show `#storage-warning` banner if load failed, then call `renderAll()`
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

  - [ ]* 3.2 Write unit tests for Storage module
    - Test `Storage.load()` with valid JSON, empty storage, corrupt JSON, and `localStorage` throwing
    - Test `Storage.save()` serialization correctness
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 4. Implement Validator module
  - [x] 4.1 Implement `Validator.validate(name, amount, category)` in `js/app.js`
    - Return `{ valid: boolean, errors: { name?, amount?, category? } }`
    - `name`: non-empty after trimming
    - `amount`: `parseFloat` result must be a finite number greater than 0; reject 0, negatives, NaN, Infinity, empty string
    - `category`: must be one of `['Food', 'Transport', 'Fun']`
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ]* 4.2 Write unit tests for Validator module
    - Test all field combinations, boundary amounts (0, -1, 0.01, NaN, Infinity), whitespace-only name
    - _Requirements: 2.1, 2.2, 2.3_

  - [ ]* 4.3 Write property test for invalid submission rejection (Property 2)
    - **Property 2: Invalid submission is rejected and list is unchanged**
    - **Validates: Requirements 2.1, 2.2, 2.3**

- [x] 5. Implement render functions
  - [x] 5.1 Implement `renderBalance(transactions)` in `js/app.js`
    - Sum all `amount` fields; update `#balance-display` text; show `0` when list is empty
    - _Requirements: 5.1, 5.2, 5.3_

  - [x] 5.2 Implement `renderTransactionList(transactions)` in `js/app.js`
    - Rebuild `<ul#transaction-list>` contents; each row shows item name, amount, category, and a delete button with a `data-id` attribute
    - _Requirements: 3.1, 3.2, 4.1_

  - [ ]* 5.3 Write unit tests for render helpers
    - Test `renderBalance` with zero, single, and multiple transactions
    - Test `renderTransactionList` row content (name, amount, category, delete button present)
    - _Requirements: 3.1, 4.1, 5.2, 5.3_

  - [ ]* 5.4 Write property test for balance invariant (Property 3)
    - **Property 3: Balance invariant — balance equals sum of all transaction amounts**
    - **Validates: Requirements 1.4, 4.4, 5.2, 5.3**

  - [ ]* 5.5 Write property test for transaction list rendering (Property 6)
    - **Property 6: Transaction list renders all required fields**
    - **Validates: Requirements 3.1, 4.1**

- [x] 6. Implement ChartManager module
  - [x] 6.1 Implement `computeCategoryTotals(transactions)` helper
    - Reduce transactions into `{ Food, Transport, Fun }` totals; only include categories with at least one transaction
    - _Requirements: 6.1, 6.2_

  - [x] 6.2 Implement `ChartManager.init(canvasEl)` and `ChartManager.update(transactions)`
    - `init`: creates a Chart.js pie chart instance stored in a module-level variable
    - `update`: recomputes category totals, updates chart datasets and labels, calls `chart.update()`; when `transactions` is empty, destroys chart instance and shows `<p id="chart-placeholder">` with text "No spending data yet."; hides placeholder when first transaction is added
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 6.3 Write unit tests for computeCategoryTotals
    - Test empty array, single category, all three categories, mixed amounts
    - _Requirements: 6.1, 6.2_

  - [ ]* 6.4 Write property test for chart data invariant (Property 4)
    - **Property 4: Chart data invariant — segments match category totals**
    - **Validates: Requirements 1.5, 4.5, 6.1, 6.2, 6.3**

- [x] 7. Implement event handlers and wire everything together
  - [x] 7.1 Implement `handleFormSubmit(event)` in `js/app.js`
    - Prevent default; read field values; call `Validator.validate()`
    - On invalid: display inline error messages next to failing fields; do not mutate state
    - On valid: generate `id` via `crypto.randomUUID()` (fallback `Date.now().toString()`); push new transaction to `transactions`; call `Storage.save()`; call `renderAll()`; reset form fields
    - Attach listener to `#transaction-form` on `DOMContentLoaded`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3_

  - [x] 7.2 Implement `handleDeleteClick(event)` via event delegation on `<ul#transaction-list>`
    - Identify delete button by `data-id`; filter transaction out of `transactions`; call `Storage.save()`; call `renderAll()`
    - _Requirements: 4.2, 4.3, 4.4, 4.5_

  - [x] 7.3 Implement `renderAll(transactions)` to call `renderTransactionList`, `renderBalance`, and `ChartManager.update` in sequence
    - _Requirements: 1.4, 1.5, 4.4, 4.5_

  - [ ]* 7.4 Write property test for valid transaction submission (Property 1)
    - **Property 1: Valid transaction submission adds to list**
    - **Validates: Requirements 1.2**

  - [ ]* 7.5 Write property test for form reset after valid submission (Property 5)
    - **Property 5: Form resets after valid submission**
    - **Validates: Requirements 1.6**

  - [ ]* 7.6 Write property test for localStorage persistence on add (Property 7)
    - **Property 7: localStorage persistence round-trip on add**
    - **Validates: Requirements 1.3, 7.2**

  - [ ]* 7.7 Write property test for localStorage persistence on delete (Property 8)
    - **Property 8: localStorage persistence round-trip on delete**
    - **Validates: Requirements 4.3, 7.3**

  - [ ]* 7.8 Write property test for app restore from localStorage (Property 9)
    - **Property 9: App restore from localStorage on initialisation**
    - **Validates: Requirements 3.3, 7.1**

- [x] 8. Checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 9. Final polish and cross-browser validation
  - Verify layout renders correctly at 320px, 768px, and 1440px viewport widths
  - Confirm `index.html` opens directly in Chrome, Firefox, Edge, and Safari with no console errors
  - Confirm add/delete operations update Balance_Display, Transaction_List, and Chart within 100ms
  - Confirm localStorage persistence survives a page reload
  - _Requirements: 8.4, 8.5, 9.1, 9.2, 9.3_

---

## New Features

### Feature A: Custom Categories

- [x] 10. Extend state and Storage for custom categories
  - [x] 10.1 Add `let customCategories = []` to state in `js/app.js`
    - Add `Storage.CATEGORIES_KEY = 'ebv_categories'`
    - Implement `Storage.loadCategories()` — reads and JSON-parses `localStorage['ebv_categories']`; returns `[]` on error
    - Implement `Storage.saveCategories(cats)` — serializes and writes to `localStorage['ebv_categories']`
    - On `DOMContentLoaded`, call `Storage.loadCategories()` and assign to `customCategories`
    - _Requirements: 11.3, 11.7_

  - [x] 10.2 Implement `getAllCategories()` helper
    - Returns `[...DEFAULT_CATEGORIES, ...customCategories]` where `DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun']`
    - Used by Validator and category dropdown render
    - _Requirements: 11.8_

  - [x] 10.3 Update `Validator.validate()` to accept any category from `getAllCategories()`
    - Replace the hardcoded `['Food', 'Transport', 'Fun']` check with `getAllCategories().includes(category)`
    - _Requirements: 11.8_

  - [ ]* 10.4 Write property test for custom category persistence (Property 10)
    - **Property 10: Custom category persists and appears in dropdown**
    - **Validates: Requirements 11.2, 11.3, 11.7**

- [x] 11. Implement Category_Manager UI and logic
  - [x] 11.1 Add Category_Manager HTML to `index.html`
    - Add a `<section id="category-manager">` with: a text input `#custom-category-input`, an "Add Category" button, an error span `#error-custom-category`, and a `<ul id="custom-category-list">`
    - _Requirements: 11.1, 11.4_

  - [x] 11.2 Implement `CategoryManager.renderDropdown()` in `js/app.js`
    - Rebuilds `#input-category` `<select>` options from `getAllCategories()`
    - Preserves the blank default option `-- Select category --`
    - _Requirements: 11.2_

  - [x] 11.3 Implement `CategoryManager.renderList()` in `js/app.js`
    - Rebuilds `#custom-category-list` `<ul>` — each item shows the category name and a delete button with `data-category` attribute
    - Only lists custom categories (not defaults)
    - _Requirements: 11.4_

  - [x] 11.4 Implement `CategoryManager.add(name)` in `js/app.js`
    - Trim and validate: reject empty name (error: "Category name is required.") and case-insensitive duplicate (error: "Category already exists.")
    - Push to `customCategories`, call `Storage.saveCategories()`, call `CategoryManager.renderDropdown()`, call `CategoryManager.renderList()`, clear input
    - _Requirements: 11.1, 11.2, 11.3, 11.9, 11.10_

  - [x] 11.5 Implement `CategoryManager.delete(name)` in `js/app.js`
    - Check if any transaction in `transactions` uses this category; if so, show inline warning and return
    - Otherwise remove from `customCategories`, call `Storage.saveCategories()`, call `CategoryManager.renderDropdown()`, call `CategoryManager.renderList()`
    - _Requirements: 11.5, 11.6_

  - [x] 11.6 Wire Category_Manager event handlers in `DOMContentLoaded`
    - Attach click handler to "Add Category" button → calls `CategoryManager.add()`
    - Attach click handler (event delegation) to `#custom-category-list` → calls `CategoryManager.delete()` on delete button click
    - _Requirements: 11.1, 11.4_

  - [x] 11.7 Add CSS styles for Category_Manager section
    - Style the category manager section, input, button, list items, and error message consistently with existing design
    - _Requirements: 10.3, 10.4_

  - [ ]* 11.8 Write property test for duplicate category rejection (Property 11)
    - **Property 11: Duplicate custom category is rejected**
    - **Validates: Requirements 11.9**

  - [ ]* 11.9 Write property test for category-with-transactions deletion prevention (Property 12)
    - **Property 12: Custom category with associated transactions cannot be deleted**
    - **Validates: Requirements 11.6**

---

### Feature B: Monthly Summary View

- [x] 12. Implement Monthly Summary
  - [x] 12.1 Add `date` field to new transactions in `handleFormSubmit`
    - Set `date: new Date().toISOString().slice(0, 10)` (e.g. `"2026-04-17"`) when creating a transaction object
    - Existing transactions without a `date` field should be treated as having `date: "unknown"` in the summary
    - _Requirements: 12.6_

  - [x] 12.2 Implement `computeMonthlySummary(transactions)` in `js/app.js`
    - Group transactions by `t.date.slice(0, 7)` (YYYY-MM)
    - For each month compute: `expenses` (sum of amounts), `balance` (same as expenses for MVP)
    - Return array sorted reverse-chronologically by month string
    - _Requirements: 12.1, 12.2, 12.3_

  - [x] 12.3 Implement `renderMonthlySummary(transactions)` in `js/app.js`
    - Rebuilds `#monthly-summary` contents
    - When empty: show placeholder "No monthly data yet."
    - When non-empty: render a row per month showing month label, total expenses formatted as currency
    - _Requirements: 12.2, 12.3, 12.5_

  - [x] 12.4 Add Monthly Summary HTML to `index.html`
    - Add `<section id="monthly-summary">` with a heading "Monthly Summary" and a container for the rendered rows
    - _Requirements: 12.1_

  - [x] 12.5 Wire `renderMonthlySummary` into `renderAll()`
    - Add `renderMonthlySummary(transactions)` call inside `renderAll()` so it updates on every add/delete
    - _Requirements: 12.4, 12.7_

  - [x] 12.6 Add CSS styles for Monthly Summary section
    - Style the monthly summary rows with clear month label, expenses column, consistent with existing card design
    - _Requirements: 10.3_

  - [ ]* 12.7 Write property test for monthly summary totals invariant (Property 13)
    - **Property 13: Monthly summary totals match transaction amounts**
    - **Validates: Requirements 12.1, 12.2, 12.4**

---

### Feature C: Sort Transactions

- [x] 13. Implement Sort Transactions
  - [x] 13.1 Add `let activeSortOrder = 'default'` to state in `js/app.js`
    - _Requirements: 13.3_

  - [x] 13.2 Implement `SortManager.getSortedTransactions(transactions)` in `js/app.js`
    - Returns a sorted shallow copy of the transactions array based on `activeSortOrder`
    - `'default'`: original insertion order (no sort)
    - `'amount-asc'`: sort by `amount` ascending
    - `'amount-desc'`: sort by `amount` descending
    - `'category-az'`: sort by `category` alphabetically A–Z
    - Never mutates the source array
    - _Requirements: 13.1, 13.2, 13.5_

  - [x] 13.3 Update `renderTransactionList(transactions)` to use `SortManager.getSortedTransactions()`
    - Replace direct iteration over `transactions` with `SortManager.getSortedTransactions(transactions)`
    - _Requirements: 13.2, 13.4_

  - [x] 13.4 Add Sort_Control HTML to `index.html`
    - Add a `<select id="sort-control">` with options: Default Order, Amount (Low → High), Amount (High → Low), Category (A–Z)
    - Place it above or near the transaction list heading
    - _Requirements: 13.1_

  - [x] 13.5 Wire Sort_Control change event in `DOMContentLoaded`
    - On change: read selected value, call `SortManager.setOrder(value)` which sets `activeSortOrder` and calls `renderAll()`
    - _Requirements: 13.2, 13.4_

  - [x] 13.6 Add CSS styles for Sort_Control
    - Style the sort control consistently with existing form select elements
    - _Requirements: 10.4_

  - [ ]* 13.7 Write property test for sort immutability (Property 14)
    - **Property 14: Sort does not mutate the transactions array**
    - **Validates: Requirements 13.5**

  - [ ]* 13.8 Write property test for sort correctness (Property 15)
    - **Property 15: Sort order is stable and correct**
    - **Validates: Requirements 13.1, 13.2**

---

- [x] 14. Final integration checkpoint for new features
  - Verify custom categories persist across page reload
  - Verify monthly summary updates when transactions are added or deleted
  - Verify sort control preserves selected order after add/delete
  - Verify no existing functionality (balance, chart, delete, validation) is broken
  - _Requirements: 11.7, 12.7, 13.4_

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- Each task references specific requirements for traceability
- Property tests use **fast-check** with a minimum of 100 iterations per property (`{ numRuns: 100 }`)
- Unit tests and property tests are complementary — both are needed for full coverage
- Checkpoints ensure incremental validation before moving to the next phase
- Tasks 1–9 are the original MVP implementation (all completed)
- Tasks 10–14 are the new additive features — they extend existing modules without modifying completed tasks
- The `date` field added in Task 12.1 is backward-compatible: existing transactions without it fall back to `"unknown"` in the summary
