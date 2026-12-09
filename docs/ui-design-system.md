# UI Design System & Shared Components

## Overview

The Equipment Checkout application uses a shared UI design system established during Sprint 5 (Issue #113).

All developers should use the existing shared CSS classes, React components, and utility functions to maintain a consistent appearance throughout the application.

## File Structure

- `src/index.css` — Global design variables and defaults.
- `src/App.css` — Shared component styles.
- `src/components/` — Reusable React components.
- `src/utils/formatDisplay.mjs` — Human-readable values.
- `src/utils/dates.mjs` — Shared date formatting.
- `src/MyLoans.jsx` — Working implementation example.

## Color Palette

| Purpose           | Color   | CSS Variable          |
| ----------------- | ------- | --------------------- |
| Page background   | #131416 | --color-background    |
| Surface           | #181A1D | --color-surface       |
| Border            | #2A2E33 | --color-border        |
| Primary text      | #E6E6E6 | --color-text          |
| Muted text        | #A8B0B8 | --color-muted         |
| Primary button    | #3D7A5A | --color-primary       |
| Primary hover     | #32664B | --color-primary-hover |
| Active navigation | #6FBF8E | --color-active        |
| Links             | #7AA7F0 | --color-link          |
| Success           | #6FBF8E | --color-success       |
| Error             | #F87171 | --color-error         |
| Warning           | #FBBF24 | --color-warning       |

Use existing CSS variables instead of hardcoded colors.

## Typography

Font family: system-ui, Segoe UI, Roboto, sans-serif.

| Element      | Desktop | Mobile |
| ------------ | ------- | ------ |
| Base text    | 16px    | 16px   |
| Small text   | 14px    | 14px   |
| Page heading | 28px    | 24px   |
| Subheading   | 20px    | 18px   |

## Spacing and Layout

| Variable          | Value  |
| ----------------- | ------ |
| --spacing-xs      | 4px    |
| --spacing-sm      | 8px    |
| --spacing-md      | 16px   |
| --spacing-lg      | 24px   |
| --spacing-xl      | 32px   |
| --container-width | 1200px |
| --form-width      | 480px  |
| --header-height   | 60px   |
| --border-radius   | 6px    |

The responsive layout breakpoint is 768px.

## Shared CSS Classes

### Page Layout

| Class            | Purpose                           |
| ---------------- | --------------------------------- |
| page-container   | Standard page width and padding   |
| page-header      | Heading and primary action layout |
| page-description | Muted page description            |

### Buttons

| Class         | Purpose                    |
| ------------- | -------------------------- |
| btn           | Required base button class |
| btn-primary   | Primary actions            |
| btn-secondary | Secondary actions          |
| btn-danger    | Destructive actions        |

Example:

```jsx
<button className="btn btn-primary">
  Add Equipment
</button>

<button className="btn btn-secondary">
  Edit
</button>

<button className="btn btn-danger">
  Delete
</button>
```

### Tables

| Class           | Purpose                     |
| --------------- | --------------------------- |
| table-container | Responsive table wrapper    |
| data-table      | Shared table appearance     |
| cell-number     | Right-aligned numbers       |
| cell-date       | Right-aligned dates         |
| cell-actions    | Right-aligned action column |
| row-actions     | Grouped row action buttons  |
| cell-muted      | Muted or missing values     |

Tables should use horizontal dividers, consistent padding, readable column headings, and no visible database ID columns.

### Forms

| Class              | Purpose                             |
| ------------------ | ----------------------------------- |
| data-form          | Standard form container             |
| form-group         | Label and input grouping            |
| form-control       | Input, select, and textarea styling |
| required-indicator | Required field indicator            |
| field-error        | Inline validation error             |
| field-help         | Supplemental instructions           |
| form-actions       | Grouped form buttons                |

Add and Edit operations for the same resource should reuse the same form.

## Shared React Components

### PageHeader

Provides consistent page headings, descriptions, and primary actions.

```jsx
import PageHeader from "./components/PageHeader";

<PageHeader title="Equipment" description="Manage equipment inventory.">
  <button className="btn btn-primary">Add Equipment</button>
</PageHeader>;
```

Wrap page content in a container using `className="page-container"`.

### DataTable

Provides consistent table styling, horizontal scrolling, and empty states.

```jsx
import DataTable from "./components/DataTable";

<DataTable isEmpty={equipment.length === 0} emptyMessage="No equipment found.">
  <thead>
    <tr>
      <th scope="col">Equipment</th>
      <th scope="col">Asset Tag</th>
    </tr>
  </thead>
  <tbody>
    {equipment.map((item) => (
      <tr key={item.id}>
        <td>{item.name}</td>
        <td>{item.asset_tag}</td>
      </tr>
    ))}
  </tbody>
</DataTable>;
```

Use the `cell-date`, `cell-number`, and `cell-actions` classes on the appropriate table headers and cells.

### StatusBadge

Converts stored status values into readable, consistently styled badges.

```jsx
import StatusBadge from "./components/StatusBadge";

<StatusBadge status={equipment.status} />
<StatusBadge status={loan.status} />
```

Supported statuses:

| Stored Value | Display Label | Background | Text    |
| ------------ | ------------- | ---------- | ------- |
| available    | Available     | #203D2B    | #8BDFA8 |
| checked_out  | Checked out   | #473719    | #F0CE8A |
| maintenance  | Maintenance   | #49301E    | #F3BA88 |
| retired      | Retired       | #35383D    | #BFC5CE |
| active       | Active        | #203D2B    | #8BDFA8 |
| inactive     | Inactive      | #35383D    | #BFC5CE |
| overdue      | Overdue       | #481F25    | #FCA5A5 |
| returned     | Returned      | #20334D    | #93C5FD |

Unrecognized statuses display as Unknown.

### Feedback

Provides consistent feedback and application states.

```jsx
import { Message, LoadingState, EmptyState } from "./components/Feedback";
```

```jsx
<Message type="success">
  Equipment updated successfully.
</Message>

<Message type="error">
  Failed to retrieve equipment.
</Message>

<Message type="warning">
  Equipment is unavailable.
</Message>

<LoadingState>
  Loading equipment...
</LoadingState>

<EmptyState>
  No equipment found.
</EmptyState>
```

Only display empty states after a successful request returns no records. API failures should display an error message.

### FormField

Provides accessible labels, required indicators, and inline validation messages.

```jsx
import FormField from "./components/FormField";

<FormField
  label="Equipment name"
  id="equipment-name"
  required
  error={errors.name}
>
  <input
    id="equipment-name"
    name="name"
    className="form-control"
    required
    aria-invalid={Boolean(errors.name)}
    aria-describedby={errors.name ? "equipment-name-error" : undefined}
  />
</FormField>;
```

The page developer remains responsible for validation logic, input values, and event handlers.

### ConfirmDialog

Provides a consistent confirmation dialog for destructive actions.

```jsx
import ConfirmDialog from "./components/ConfirmDialog";

<ConfirmDialog
  open={showDeleteDialog}
  title="Delete equipment?"
  message="This action cannot be undone."
  confirmLabel="Delete"
  onConfirm={handleDelete}
  onCancel={() => setShowDeleteDialog(false)}
/>;
```

The parent component manages dialog state and the confirmed action. Close the dialog after cancellation or successful confirmation.

## Shared Utilities

### Human-Readable Values

Use `formatDisplay` to convert stored values into readable labels.

```jsx
import { formatDisplay } from "./utils/formatDisplay.mjs";

<td>{formatDisplay(user.role)}</td>
<td>{formatDisplay(equipment.condition)}</td>
```

Examples:

- lab_staff becomes Lab staff.
- department_lead becomes Department lead.
- checked_out becomes Checked out.
- excellent becomes Excellent.
- Missing values become an em dash.

Use `cell-muted` when displaying missing table values.

### Date Formatting

Continue using the existing shared date helper.

```jsx
import { formatDate } from "./utils/dates.mjs";

<td className="cell-date">{formatDate(loan.due_date)}</td>;
```

Do not introduce additional date-formatting functions or independently convert calendar due dates into JavaScript Date objects.

## Accessibility and Responsive Design

All developers should:

- Provide descriptive form labels.
- Associate validation errors with their inputs.
- Preserve visible keyboard focus indicators.
- Use semantic HTML elements.
- Provide alternative text for meaningful images.
- Maintain readable color contrast.
- Use descriptive buttons and links.
- Verify keyboard navigation.
- Verify mobile layouts.
- Allow wide tables to scroll horizontally.

## Developer Guidelines

- Use shared components and CSS classes.
- Avoid unnecessary inline styling.
- Avoid duplicated CSS and formatting utilities.
- Preserve existing API functionality.
- Use readable values instead of database IDs.
- Provide confirmation before destructive actions.
- Handle loading, error, success, and empty states.
- Coordinate shared CSS changes with the team.
- Reference MyLoans.jsx for a working implementation.

Import paths in these examples assume the page is located directly inside src/. Adjust relative paths when necessary.

## Verification

The My Loans implementation was verified through:

- Desktop layout testing.
- Mobile responsiveness testing.
- Horizontal table scrolling.
- Keyboard navigation.
- Visible keyboard focus.
- Loading, error, and empty-state testing.
- Network failure and recovery testing.
- Automated regression testing.
- Lighthouse accessibility audit: 96/100.

The missing main landmark is pending under Story 1 – Header, Navigation & Layout.

Application-wide visual consistency and accessibility should be verified again after all UI stories are merged.

## Formatting and Testing

Before submitting a pull request, run:

```bash
npm run format
npm run format:check
npm run lint
npm run build
npm test
npm run test:dates
npm run test:loan-display
```

The database must be running when executing database-dependent tests.

## Related Issue

Issue #113 – Shared Styling & Components

Sprint 5, Phase 2 – UI Redesign and Application Polish.
