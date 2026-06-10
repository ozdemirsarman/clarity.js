# @clarity/ui (starter)

The beginning of an official Clarity component library — the equivalent of shadcn/ui or MUI for
React. Three of the highest-demand data components, built in Clarity, fully reactive, no virtual DOM.

## View

Open `UIShowcase.html` (self-contained — runtime + components inlined). If your browser blocks
`file://` module scripts, run `python3 -m http.server` here and open `localhost`.

## Components

| Component | Source | Features |
|---|---|---|
| **DataTable** | `src/UIComponents.clarity` | Click any header to sort (asc/desc), status pills, tabular figures. |
| **Combobox** | `src/UIComponents.clarity` | Searchable select with live filtering and empty state. |
| **SignupForm** | `src/UIComponents.clarity` | Live per-field validation (name / email / password) + disabled-until-valid submit. |

## Next for a real library

Pagination, Drawer, DatePicker, Tooltip, Skeleton, Breadcrumb, Progress — plus theming tokens.
Each compiles clean on `@ozsarman/clarityjs` v0.7.0 and passes `node --check`.
