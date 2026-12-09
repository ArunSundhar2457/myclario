# Landing scroll synchronization

# Universal statement importer

- [x] Add private in-browser CSV and digital-PDF statement parsing.
- [x] Add transaction review, editable fields, and a 500-row batch limit.
- [x] Save reviewed entries through the authenticated transaction service.
- [x] Verify parser and batch tests, lint, TypeScript, and the local production build.
- [x] Verify signed-in import readback in a local browser using synthetic CSV and text-based PDF statements and a local test service. Checked edits, selected rows, an interrupted save and retry, the transactions list, and dashboard totals for the imported month.

# Transactions usability

- [x] Keep the Add Transaction button clear of Lhana.
- [x] Default transaction dates to the selected month, including after clearing filters.
- [x] Verify the selected-month date range, tests, lint, and preview build.
- [ ] Verify the signed-in Transactions screen (blocked by user-managed Supabase auth; no test session is available).

- [x] Make Highlights fit typical desktop heights so its scroll hold stays active.
- [x] Apply equal spacing between all landing story sections and verify scroll/reduced-motion behavior.

- [x] Connect every landing story part to reversible scroll progress.
- [x] Verify adaptive section holds, backward scrolling, manual feature selection, and reduced motion.
- [x] Verify phone layouts remain readable without horizontal overflow; taller sections flow instead of pinning.
