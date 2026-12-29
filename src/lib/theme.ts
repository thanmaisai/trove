export type Theme = 'light' | 'dark';

export const THEME_KEY = 'theme';

const BROWSER_BAR_COLORS: Record<Theme, string> = { light: '#ffffff', dark: '#131314' };

const darkQuery = () => window.matchMedia('(prefers-color-scheme: dark)');
const systemTheme = (): Theme => (darkQuery().matches ? 'dark' : 'light');

/** The theme on screen: the visitor's choice, or else the one of their device. */
export function currentTheme(): Theme {
  return (document.documentElement.dataset.theme as Theme | undefined) ?? systemTheme();
}

/** Applies a stored choice. Anything else follows the device. */
export function applyTheme(stored: string | null) {
  const choice = stored === 'light' || stored === 'dark' ? stored : undefined;
  if (choice) document.documentElement.dataset.theme = choice;
  else delete document.documentElement.dataset.theme;

  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach(meta => {
    meta.content = BROWSER_BAR_COLORS[choice ?? (meta.media.includes('dark') ? 'dark' : 'light')];
  });
}

export function readStoredTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

/** Switches to the other theme. Switching back to the theme of the device follows the device again. */
export function toggleTheme() {
  const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
  const choice = next === systemTheme() ? null : next;
  applyTheme(choice);
  try {
    if (choice) localStorage.setItem(THEME_KEY, choice);
    else localStorage.removeItem(THEME_KEY);
  } catch {
    // Storage can be blocked. The theme then lasts until the page closes
  }
}

/** Reports every change of the theme on screen, from the button, the device or another tab. */
export function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  const query = darkQuery();
  query.addEventListener('change', onChange);
  return () => {
    observer.disconnect();
    query.removeEventListener('change', onChange);
  };
}
