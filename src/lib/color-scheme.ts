export type ColorScheme = "light" | "dark";
export type ColorSchemePreference = ColorScheme | "system";

export const COLOR_SCHEME_STORAGE_KEY = "penstack-color-scheme";
/** Where Chakra kept the choice; read once so returning visitors keep theirs. */
const LEGACY_STORAGE_KEY = "chakra-ui-color-mode";

/**
 * Runs in <head> before the page paints: applies the saved choice, or the
 * system setting, as data-theme on <html> so there is no flash of the
 * wrong theme. Kept small and dependency-free on purpose.
 */
export const colorSchemeScript = `(function(){try{var d=document.documentElement,s=localStorage,k=${JSON.stringify(
  COLOR_SCHEME_STORAGE_KEY
)},p=s.getItem(k);if(!p){var l=s.getItem(${JSON.stringify(
  LEGACY_STORAGE_KEY
)});if(l==="light"||l==="dark"){p=l;s.setItem(k,l)}}var t=p==="light"||p==="dark"?p:(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");d.dataset.theme=t;d.style.colorScheme=t}catch(e){}})();`;
