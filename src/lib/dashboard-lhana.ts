export const LHANA_OPEN = "clario:open-lhana";
export const LHANA_START_ENTRY = "clario:start-entry";
export const LHANA_ENTRY_SAVED = "clario:entry-saved";

export function openDashboardLhana(question?: string, trigger?: HTMLElement) {
  (trigger ?? window).dispatchEvent(
    new CustomEvent<string | undefined>(LHANA_OPEN, { detail: question, bubbles: true }),
  );
}
