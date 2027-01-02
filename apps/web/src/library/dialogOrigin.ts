/** Local UI-only origin for library overlays. Never retains a closed/removed page or profile data. */
let origin: HTMLButtonElement | null = null;
export function rememberLibraryDialogOrigin(button: HTMLButtonElement): void { origin = button; }
export function libraryDialogOrigin(): HTMLButtonElement | null { if (origin && !origin.isConnected) origin = null; return origin; }
