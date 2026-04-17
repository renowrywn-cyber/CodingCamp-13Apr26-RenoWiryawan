// Expense & Budget Visualizer — app.js
// Organized into: State, Storage, Validator, Render, Chart Manager, Event Handlers, Initialisation
// Data flow: User Action -> Validator -> State Mutation -> Storage.save() -> renderAll()

// =============================================================================
// SECTION 1 — STATE
// =============================================================================

/** @type {Array<{id: string, name: string, amount: number, category: string}>} */
let transactions = [];

/** @type {string[]} */
let customCategories = [];

const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun'];

/** @type {'default'|'amount-asc'|'amount-desc'|'category-az'} */
let activeSortOrder = 'default';

// =============================================================================
// SECTION 2 — STORAGE MODULE
// =============================================================================

const Storage = {};

Storage.STORAGE_KEY = 'ebv_transactions';

/**
 * Reads and parses transactions from localStorage.
 * On any error returns [] and sets Storage._loadFailed = true.
 * @returns {Array}
 */
Storage.load = function () {
  try {
    const raw = localStorage.getItem(Storage.STORAGE_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    Storage._loadFailed = true;
    return [];
  }
};

/**
 * Serializes and writes the full transactions array to localStorage.
 * @param {Array} transactions
 */
Storage.save = function (transactions) {
  try {
    localStorage.setItem(Storage.STORAGE_KEY, JSON.stringify(transactions));
  } catch (err) {
    // Silently ignore — storage may be unavailable or quota exceeded
  }
};

Storage.CATEGORIES_KEY = 'ebv_categories';

/**
 * Reads and parses custom categories from localStorage.
 * On any error returns [].
 * @returns {string[]}
 */
Storage.loadCategories = function () {
  try {
    const raw = localStorage.getItem(Storage.CATEGORIES_KEY);
    if (raw === null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
};

/**
 * Serializes and writes the custom categories array to localStorage.
 * @param {string[]} cats
 */
Storage.saveCategories = function (cats) {
  try {
    localStorage.setItem(Storage.CATEGORIES_KEY, JSON.stringify(cats));
  } catch (err) {
    // Silently ignore
  }
};

// =============================================================================
// SECTION 3 — VALIDATOR MODULE
// =============================================================================

/**
 * Returns all available categories (defaults + user-defined custom categories).
 * @returns {string[]}
 */
function getAllCategories() {
  return DEFAULT_CATEGORIES.concat(customCategories);
}

const Validator = {};

Validator.VALID_CATEGORIES = ['Food', 'Transport', 'Fun'];

/**
 * Validates form inputs before creating a transaction.
 * @param {string} name
 * @param {string|number} amount
 * @param {string} category
 * @returns {{ valid: boolean, errors: { name?: string, amount?: string, category?: string } }}
 */
Validator.validate = function (name, amount, category) {
  const errors = {};

  if (!name || name.trim().length === 0) {
    errors.name = 'Item name is required.';
  }

  const parsedAmount = parseFloat(amount);
  if (!isFinite(parsedAmount) || parsedAmount <= 0) {
    errors.amount = 'Amount must be a positive number.';
  }

  if (!getAllCategories().includes(category)) {
    errors.category = 'Please select a category.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors: errors
  };
};

// =============================================================================
// SECTION 4 — RENDER
// =============================================================================

/**
 * Formats a number as a currency string (e.g. 12.5 -> "$12.50").
 * @param {number} amount
 * @returns {string}
 */
function formatCurrency(amount) {
  return '$' + amount.toFixed(2);
}

/**
 * Sums all transaction amounts and updates #balance-display.
 * @param {Array} transactions
 */
function renderBalance(transactions) {
  const total = transactions.reduce(function (sum, t) { return sum + t.amount; }, 0);
  const el = document.getElementById('balance-display');
  if (el) el.textContent = formatCurrency(total);
}

/**
 * Rebuilds the entire #transaction-list <ul> from scratch.
 * @param {Array} transactions
 */
function renderTransactionList(transactions) {
  const ul = document.getElementById('transaction-list');
  if (!ul) return;

  ul.innerHTML = '';

  SortManager.getSortedTransactions(transactions).forEach(function (t) {
    const li = document.createElement('li');
    li.className = 'transaction-item';

    const nameSpan = document.createElement('span');
    nameSpan.className = 'transaction-name';
    nameSpan.textContent = t.name;

    const amountSpan = document.createElement('span');
    amountSpan.className = 'transaction-amount';
    amountSpan.textContent = formatCurrency(t.amount);

    const categorySpan = document.createElement('span');
    categorySpan.className = 'category-badge category-' + t.category.toLowerCase();
    categorySpan.textContent = t.category;

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.dataset.id = t.id;
    deleteBtn.textContent = 'Delete';

    li.appendChild(nameSpan);
    li.appendChild(amountSpan);
    li.appendChild(categorySpan);
    li.appendChild(deleteBtn);

    ul.appendChild(li);
  });
}

/**
 * Re-renders all output components using the global transactions array.
 */
function renderAll() {
  renderTransactionList(transactions);
  renderBalance(transactions);
  ChartManager.update(transactions);
  renderMonthlySummary(transactions);
}

// =============================================================================
// SECTION 5 — CHART MANAGER
// =============================================================================

/**
 * Reduces a transactions array into an object of category totals.
 * @param {Array} transactions
 * @returns {Object} e.g. { Food: 25.50, Transport: 30.00 }
 */
function computeCategoryTotals(transactions) {
  return transactions.reduce(function (acc, t) {
    acc[t.category] = (acc[t.category] || 0) + t.amount;
    return acc;
  }, {});
}

const ChartManager = {};

ChartManager._chart = null;

ChartManager.COLORS = {
  Food: '#f97316',
  Transport: '#3b82f6',
  Fun: '#a855f7'
};

/**
 * Creates a Chart.js pie chart on the given canvas element.
 * @param {HTMLCanvasElement} canvasEl
 */
ChartManager.init = function (canvasEl) {
  ChartManager._chart = new Chart(canvasEl, {
    type: 'pie',
    data: {
      labels: [],
      datasets: [{
        data: [],
        backgroundColor: []
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'bottom' }
      }
    }
  });
};

/**
 * Updates the chart with current transaction data.
 * Empty: destroy + show placeholder. Non-empty: update data + chart.update().
 * @param {Array} transactions
 */
ChartManager.update = function (transactions) {
  const canvas = document.getElementById('spending-chart');
  const placeholder = document.getElementById('chart-placeholder');

  if (transactions.length === 0) {
    if (ChartManager._chart) {
      ChartManager._chart.destroy();
      ChartManager._chart = null;
    }
    if (placeholder) placeholder.classList.remove('hidden');
    if (canvas) canvas.classList.add('hidden');
    return;
  }

  if (placeholder) placeholder.classList.add('hidden');
  if (canvas) canvas.classList.remove('hidden');

  const totals = computeCategoryTotals(transactions);
  const labels = Object.keys(totals);
  const data = labels.map(function (label) { return totals[label]; });
  const colors = labels.map(function (label) { return ChartManager.COLORS[label] || '#6b7280'; });

  if (!ChartManager._chart) {
    ChartManager.init(canvas);
  }

  ChartManager._chart.data.labels = labels;
  ChartManager._chart.data.datasets[0].data = data;
  ChartManager._chart.data.datasets[0].backgroundColor = colors;
  ChartManager._chart.update();
};

// =============================================================================
// SECTION 6 — EVENT HANDLERS
// =============================================================================

/**
 * Task 7.1 — Handles form submission: validates, creates transaction, saves, renders.
 * Requirements: 1.1–1.6, 2.1–2.3
 * @param {Event} event
 */
function handleFormSubmit(event) {
  event.preventDefault();

  const name = document.getElementById('input-name').value;
  const amount = document.getElementById('input-amount').value;
  const category = document.getElementById('input-category').value;

  // Clear all error spans first
  var errorFields = ['name', 'amount', 'category'];
  errorFields.forEach(function (field) {
    var span = document.getElementById('error-' + field);
    if (span) {
      span.textContent = '';
      span.classList.add('hidden');
    }
  });

  var result = Validator.validate(name, amount, category);

  if (!result.valid) {
    Object.keys(result.errors).forEach(function (field) {
      var span = document.getElementById('error-' + field);
      if (span) {
        span.textContent = result.errors[field];
        span.classList.remove('hidden');
      }
    });
    return;
  }

  var transaction = {
    id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Date.now().toString(),
    name: name.trim(),
    amount: parseFloat(amount),
    category: category,
    date: new Date().toISOString().slice(0, 10)
  };

  transactions.push(transaction);
  Storage.save(transactions);
  renderAll();
  event.target.reset();
}

/**
 * Task 7.2 — Handles delete via event delegation on #transaction-list.
 * Requirements: 4.2–4.5
 * @param {Event} event
 */
function handleDeleteClick(event) {
  var target = event.target;
  if (target.tagName !== 'BUTTON' || !target.dataset.id) return;

  var idToDelete = target.dataset.id;
  transactions = transactions.filter(function (t) { return t.id !== idToDelete; });
  Storage.save(transactions);
  renderAll();
}

// =============================================================================
// SECTION 9 — MONTHLY SUMMARY
// =============================================================================

var MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/**
 * Groups transactions by calendar month and computes totals.
 * Transactions without a date field fall into the "unknown" bucket.
 * Returns array sorted reverse-chronologically.
 * @param {Array} transactions
 * @returns {Array<{month: string, label: string, expenses: number}>}
 */
function computeMonthlySummary(transactions) {
  var map = {};
  transactions.forEach(function (t) {
    var month = (t.date && t.date.length >= 7) ? t.date.slice(0, 7) : 'unknown';
    if (!map[month]) map[month] = { month: month, expenses: 0 };
    map[month].expenses += t.amount;
  });
  return Object.values(map).sort(function (a, b) {
    if (a.month === 'unknown') return 1;
    if (b.month === 'unknown') return -1;
    return b.month.localeCompare(a.month);
  }).map(function (entry) {
    var label = entry.month;
    if (entry.month !== 'unknown') {
      var parts = entry.month.split('-');
      var year = parts[0];
      var monthIdx = parseInt(parts[1], 10) - 1;
      label = MONTH_NAMES[monthIdx] + ' ' + year;
    }
    return { month: entry.month, label: label, expenses: entry.expenses };
  });
}

/**
 * Rebuilds the #monthly-summary section contents.
 * @param {Array} transactions
 */
function renderMonthlySummary(transactions) {
  var container = document.getElementById('monthly-summary-body');
  if (!container) return;
  container.innerHTML = '';

  var summary = computeMonthlySummary(transactions);

  if (summary.length === 0) {
    var p = document.createElement('p');
    p.className = 'summary-placeholder';
    p.textContent = 'No monthly data yet.';
    container.appendChild(p);
    return;
  }

  summary.forEach(function (entry) {
    var row = document.createElement('div');
    row.className = 'summary-row';

    var labelEl = document.createElement('span');
    labelEl.className = 'summary-month';
    labelEl.textContent = entry.label;

    var expEl = document.createElement('span');
    expEl.className = 'summary-expenses';
    expEl.textContent = formatCurrency(entry.expenses);

    row.appendChild(labelEl);
    row.appendChild(expEl);
    container.appendChild(row);
  });
}

// =============================================================================
// SECTION 10 — SORT MANAGER
// =============================================================================

const SortManager = {};

/**
 * Returns the current active sort order.
 * @returns {string}
 */
SortManager.getOrder = function () {
  return activeSortOrder;
};

/**
 * Sets the active sort order and triggers a full re-render.
 * @param {string} order
 */
SortManager.setOrder = function (order) {
  activeSortOrder = order;
  renderAll();
};

/**
 * Returns a sorted shallow copy of the transactions array.
 * Never mutates the source array.
 * @param {Array} txns
 * @returns {Array}
 */
SortManager.getSortedTransactions = function (txns) {
  var copy = txns.slice();
  if (activeSortOrder === 'amount-asc') {
    copy.sort(function (a, b) { return a.amount - b.amount; });
  } else if (activeSortOrder === 'amount-desc') {
    copy.sort(function (a, b) { return b.amount - a.amount; });
  } else if (activeSortOrder === 'category-az') {
    copy.sort(function (a, b) { return a.category.localeCompare(b.category); });
  }
  // 'default': no sort — insertion order preserved
  return copy;
};

// =============================================================================
// SECTION 8 — CATEGORY MANAGER
// =============================================================================

const CategoryManager = {};

CategoryManager.renderDropdown = function () {
  var select = document.getElementById('input-category');
  if (!select) return;
  var current = select.value;
  select.innerHTML = '<option value="">-- Select category --</option>';
  getAllCategories().forEach(function (cat) {
    var opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    if (cat === current) opt.selected = true;
    select.appendChild(opt);
  });
};

CategoryManager.renderList = function () {
  var ul = document.getElementById('custom-category-list');
  if (!ul) return;
  ul.innerHTML = '';
  customCategories.forEach(function (cat) {
    var li = document.createElement('li');
    li.className = 'category-item';
    var nameSpan = document.createElement('span');
    nameSpan.textContent = cat;
    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.dataset.category = cat;
    delBtn.textContent = 'Remove';
    li.appendChild(nameSpan);
    li.appendChild(delBtn);
    ul.appendChild(li);
  });
};

CategoryManager.add = function (name) {
  var trimmed = (name || '').trim();
  var errorSpan = document.getElementById('error-custom-category');
  if (errorSpan) { errorSpan.textContent = ''; errorSpan.classList.add('hidden'); }

  if (!trimmed) {
    if (errorSpan) { errorSpan.textContent = 'Category name is required.'; errorSpan.classList.remove('hidden'); }
    return;
  }
  var lower = trimmed.toLowerCase();
  var exists = getAllCategories().some(function (c) { return c.toLowerCase() === lower; });
  if (exists) {
    if (errorSpan) { errorSpan.textContent = 'Category already exists.'; errorSpan.classList.remove('hidden'); }
    return;
  }
  customCategories.push(trimmed);
  Storage.saveCategories(customCategories);
  CategoryManager.renderDropdown();
  CategoryManager.renderList();
  var input = document.getElementById('custom-category-input');
  if (input) input.value = '';
};

CategoryManager.delete = function (name) {
  var inUse = transactions.some(function (t) { return t.category === name; });
  var errorSpan = document.getElementById('error-custom-category');
  if (errorSpan) { errorSpan.textContent = ''; errorSpan.classList.add('hidden'); }
  if (inUse) {
    if (errorSpan) { errorSpan.textContent = 'Cannot remove "' + name + '" — it is used by existing transactions.'; errorSpan.classList.remove('hidden'); }
    return;
  }
  customCategories = customCategories.filter(function (c) { return c !== name; });
  Storage.saveCategories(customCategories);
  CategoryManager.renderDropdown();
  CategoryManager.renderList();
};

// =============================================================================
// SECTION 7 — INITIALISATION
// =============================================================================

document.addEventListener('DOMContentLoaded', function () {
  transactions = Storage.load();
  customCategories = Storage.loadCategories();

  if (Storage._loadFailed) {
    var warning = document.getElementById('storage-warning');
    if (warning) warning.classList.remove('hidden');
  }

  document.getElementById('transaction-form').addEventListener('submit', handleFormSubmit);
  document.getElementById('transaction-list').addEventListener('click', handleDeleteClick);

  CategoryManager.renderDropdown();
  CategoryManager.renderList();
  document.getElementById('btn-add-category').addEventListener('click', function () {
    var input = document.getElementById('custom-category-input');
    CategoryManager.add(input ? input.value : '');
  });
  document.getElementById('custom-category-list').addEventListener('click', function (e) {
    if (e.target.tagName === 'BUTTON' && e.target.dataset.category) {
      CategoryManager.delete(e.target.dataset.category);
    }
  });

  document.getElementById('sort-control').addEventListener('change', function (e) {
    SortManager.setOrder(e.target.value);
  });

  renderAll();
});
