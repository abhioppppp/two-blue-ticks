/** Id of the page's single polite live region for explicit actions ("Link copied"). Never used for passive scroll. */
export const ANNOUNCER_ID = "announcer";

const RESET_MS = 50;

export function announce(message: string): void {
  const region = document.getElementById(ANNOUNCER_ID);
  if (!region) return;
  region.textContent = "";
  window.setTimeout(() => {
    region.textContent = message;
  }, RESET_MS);
}
