# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses by category. Users can add and delete transactions, view a running total balance, and see a live pie chart of spending distribution by category. The app runs entirely in the browser with no backend, persists data via Local Storage, and is delivered as a single-page app using HTML, CSS, and Vanilla JavaScript only.

## Glossary

- **App**: The Expense & Budget Visualizer single-page web application.
- **Transaction**: A single expense entry consisting of an item name, a monetary amount, and a category.
- **Category**: A spending label. The default categories are Food, Transport, and Fun. Users may add custom categories.
- **Custom_Category**: A user-defined category name stored alongside the default categories.
- **Category_Manager**: The UI component and logic for adding and deleting custom categories.
- **Transaction_List**: The scrollable UI component that displays all saved transactions.
- **Balance_Display**: The UI element at the top of the App that shows the current total of all transaction amounts.
- **Input_Form**: The UI form component used to create a new Transaction.
- **Chart**: The pie chart component that visualises spending distribution by Category.
- **Monthly_Summary**: A view that groups transactions by calendar month and displays income, expenses, and net balance per month.
- **Sort_Control**: The UI control that allows the user to sort the Transaction_List by amount or category.
- **Local_Storage**: The browser's built-in `localStorage` API used for client-side data persistence.
- **Validator**: The client-side logic responsible for checking Input_Form field completeness before submission.

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with an item name, amount, and category and submit it, so that the transaction is recorded and immediately reflected in the app.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for item name, a numeric field for amount, and a dropdown selector for category populated with all available categories (default and custom).
2. WHEN the user submits the Input_Form with all fields filled, THE App SHALL add the Transaction to the Transaction_List.
3. WHEN the user submits the Input_Form with all fields filled, THE App SHALL persist the new Transaction to Local_Storage.
4. WHEN the user submits the Input_Form with all fields filled, THE Balance_Display SHALL update to reflect the new total.
5. WHEN the user submits the Input_Form with all fields filled, THE Chart SHALL update to reflect the new spending distribution.
6. WHEN the user submits the Input_Form with all fields filled, THE Input_Form SHALL reset all fields to their default empty state.

---

### Requirement 2: Validate Input Before Submission

**User Story:** As a user, I want the form to prevent submission when fields are empty, so that I don't accidentally add incomplete transactions.

#### Acceptance Criteria

1. WHEN the user submits the Input_Form with one or more empty fields, THE Validator SHALL prevent the Transaction from being added.
2. WHEN the user submits the Input_Form with one or more empty fields, THE Validator SHALL display an inline error message indicating which fields are missing.
3. WHEN the user submits the Input_Form with an amount value that is not a positive number, THE Validator SHALL prevent the Transaction from being added and display a descriptive error message.

---

### Requirement 3: View Transaction List

**User Story:** As a user, I want to see all my recorded transactions in a scrollable list, so that I can review my spending history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display each Transaction's item name, amount, and category.
2. WHILE the number of Transactions exceeds the visible area of the Transaction_List, THE Transaction_List SHALL be scrollable.
3. WHEN the App loads, THE Transaction_List SHALL render all Transactions previously persisted in Local_Storage.

---

### Requirement 4: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can correct mistakes or remove outdated entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a delete control for each Transaction.
2. WHEN the user activates the delete control for a Transaction, THE App SHALL remove that Transaction from the Transaction_List.
3. WHEN the user activates the delete control for a Transaction, THE App SHALL remove that Transaction from Local_Storage.
4. WHEN the user activates the delete control for a Transaction, THE Balance_Display SHALL update to reflect the revised total.
5. WHEN the user activates the delete control for a Transaction, THE Chart SHALL update to reflect the revised spending distribution.

---

### Requirement 5: Display Total Balance

**User Story:** As a user, I want to see the total of all my expenses at the top of the page, so that I always know my current spending total at a glance.

#### Acceptance Criteria

1. THE Balance_Display SHALL be visible at the top of the App at all times.
2. THE Balance_Display SHALL show the sum of the amounts of all Transactions currently in the Transaction_List.
3. WHEN the Transaction_List is empty, THE Balance_Display SHALL show a total of 0.

---

### Requirement 6: Visualise Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending broken down by category, so that I can understand where my money is going.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart with one segment per Category that has at least one Transaction.
2. THE Chart SHALL label each segment with its Category name and the percentage of total spending it represents.
3. WHEN a Transaction is added or deleted, THE Chart SHALL re-render to reflect the current spending distribution.
4. WHEN the Transaction_List is empty, THE Chart SHALL display a placeholder state indicating no data is available.

---

### Requirement 7: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I don't lose my data when I close or refresh the page.

#### Acceptance Criteria

1. WHEN the App initialises, THE App SHALL read all Transactions from Local_Storage and restore them to the Transaction_List.
2. WHEN a Transaction is added, THE App SHALL write the updated Transaction collection to Local_Storage.
3. WHEN a Transaction is deleted, THE App SHALL write the updated Transaction collection to Local_Storage.
4. IF Local_Storage is unavailable or returns a parse error, THEN THE App SHALL initialise with an empty Transaction_List and display a non-blocking warning to the user.

---

### Requirement 8: Technical Constraints

**User Story:** As a developer, I want the app to be built with plain HTML, CSS, and Vanilla JavaScript, so that it has no build tooling, no framework dependencies, and can run as a standalone file or browser extension.

#### Acceptance Criteria

1. THE App SHALL be implemented using HTML, CSS, and Vanilla JavaScript with no external frameworks or libraries except a charting library (e.g. Chart.js) loaded via CDN.
2. THE App SHALL contain exactly one CSS file located at `css/style.css`.
3. THE App SHALL contain exactly one JavaScript file located at `js/app.js`.
4. THE App SHALL function correctly in the current stable releases of Chrome, Firefox, Edge, and Safari without polyfills or transpilation.
5. THE App SHALL require no server, build step, or installation to run — opening `index.html` directly in a browser SHALL be sufficient.

---

### Requirement 9: Performance and Responsiveness

**User Story:** As a user, I want the app to feel fast and work on any screen size, so that I can use it comfortably on desktop or mobile.

#### Acceptance Criteria

1. WHEN the user adds or deletes a Transaction, THE App SHALL update the Balance_Display, Transaction_List, and Chart within 100ms on a modern device.
2. THE App SHALL render a usable layout on viewport widths from 320px to 2560px without horizontal scrolling.
3. THE App SHALL load and become interactive within 3 seconds on a standard broadband connection.

---

### Requirement 10: Visual Design and Usability

**User Story:** As a user, I want a clean, readable interface with clear visual hierarchy, so that the app is easy to understand and pleasant to use without any setup.

#### Acceptance Criteria

1. THE App SHALL use a minimal visual design with sufficient colour contrast between text and background to meet WCAG AA contrast ratios.
2. THE App SHALL apply consistent typography with a readable font size of at least 14px for body text.
3. THE App SHALL present the Balance_Display, Input_Form, Transaction_List, and Chart in a clear visual hierarchy that requires no instructions to navigate.
4. THE App SHALL provide visual feedback (e.g. hover state, focus ring) on all interactive controls.

---

### Requirement 11: Custom Categories

**User Story:** As a user, I want to create and manage my own spending categories, so that I can organise transactions in a way that reflects my personal budget.

#### Acceptance Criteria

1. THE App SHALL provide a Category_Manager UI that allows the user to add a new custom category by entering a name and confirming.
2. WHEN the user adds a custom category, THE Input_Form category dropdown SHALL immediately include the new category as a selectable option.
3. WHEN the user adds a custom category, THE App SHALL persist the updated category list to Local_Storage.
4. THE Category_Manager SHALL display all current custom categories with a delete control for each.
5. WHEN the user deletes a custom category that has no associated transactions, THE App SHALL remove it from the category list and from Local_Storage.
6. WHEN the user attempts to delete a custom category that has one or more associated transactions, THE App SHALL prevent deletion and display an inline warning message.
7. WHEN the App initialises, THE App SHALL restore all custom categories from Local_Storage so they are available in the Input_Form dropdown.
8. THE Validator SHALL accept any category that exists in the current category list (default or custom) as valid.
9. WHEN the user attempts to add a custom category with a name that already exists (case-insensitive), THE App SHALL prevent the duplicate and display an inline error message.
10. WHEN the user attempts to add a custom category with an empty name, THE App SHALL prevent the addition and display an inline error message.

---

### Requirement 12: Monthly Summary View

**User Story:** As a user, I want to see a summary of my income and expenses grouped by month, so that I can track my financial trends over time.

#### Acceptance Criteria

1. THE App SHALL provide a Monthly_Summary view that groups all transactions by calendar month (YYYY-MM).
2. THE Monthly_Summary SHALL display, for each month: the month label, total expenses, and net balance for that month.
3. THE Monthly_Summary SHALL be sorted in reverse-chronological order (most recent month first).
4. WHEN a Transaction is added or deleted, THE Monthly_Summary SHALL update automatically to reflect the change.
5. WHEN the Transaction_List is empty, THE Monthly_Summary SHALL display a placeholder message indicating no data is available.
6. THE Transaction object SHALL include a `date` field (ISO 8601 date string, e.g. `"2026-04-17"`) recorded at the time of creation, used to assign the transaction to a calendar month.
7. WHEN the App initialises, THE Monthly_Summary SHALL be computed from the restored transactions in Local_Storage.

---

### Requirement 13: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category, so that I can quickly find and review specific entries.

#### Acceptance Criteria

1. THE App SHALL provide a Sort_Control that allows the user to select a sort field: Amount (ascending), Amount (descending), or Category (A–Z).
2. WHEN the user selects a sort option, THE Transaction_List SHALL re-render immediately in the selected order.
3. THE default sort order SHALL be the insertion order (most recently added last).
4. THE Sort_Control SHALL preserve the selected sort option across add and delete operations within the same session (i.e. the list re-renders in the active sort order after each mutation).
5. THE sort operation SHALL NOT mutate the underlying `transactions` array; it SHALL only affect the rendered order.
6. WHEN the user resets the sort to default order, THE Transaction_List SHALL render transactions in insertion order.
