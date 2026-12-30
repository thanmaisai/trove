'use client';

import { type CSSProperties, ReactNode, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AccountButton } from '@/components/layout/account-button';
import { BrandMark } from '@/components/ui/brand-mark';
import { Icon, type IconName } from '@/components/ui/icon';
import { focusSearchOnArrival } from '@/components/browse/search-box';
import { ReportDialog } from '@/components/tool/report-dialog';
import { SignInDialog } from '@/components/layout/sign-in';
import { ToolDetails } from '@/components/tool/tool-details';
import { useAuth } from '@/context/auth-context';
import { KIND_LIST, KINDS } from '@/lib/kinds';
import { applyTheme, readStoredTheme, THEME_KEY, toggleTheme } from '@/lib/theme';

/** Material press ripple for every element with a state layer. */
function showRipple(event: PointerEvent) {
  const target = (event.target as Element).closest<HTMLElement>('.state');
  if (!target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = target.getBoundingClientRect();
  const size = Math.hypot(box.width, box.height) * 2;
  const ripple = document.createElement('span');
  ripple.className = 'ripple';
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${event.clientX - box.left - size / 2}px`;
  ripple.style.top = `${event.clientY - box.top - size / 2}px`;
  ripple.addEventListener('animationend', () => ripple.remove());
  target.append(ripple);
}

const RESTORE_FRAMES = 20;

/** Pages with a search box, which handles Cmd+K itself. */
const SEARCH_PAGES = ['/', ...KIND_LIST.map(kind => KINDS[kind].path)];

/** The browser restores scrolling for the page only, so the main panel needs its own on Back and Forward. */
function useScrollRestoration() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = ref.current;
    if (!main) return;
    const positions = new Map<string, number>();
    const save = () => positions.set(window.location.href, main.scrollTop);
    const restore = () => {
      const top = positions.get(window.location.href) ?? 0;
      let frames = RESTORE_FRAMES;
      // The content of the page can take a few frames to render
      const step = () => {
        main.scrollTop = top;
        if (--frames > 0) requestAnimationFrame(step);
      };
      step();
    };
    main.addEventListener('scroll', save, { passive: true });
    window.addEventListener('popstate', restore);
    return () => {
      main.removeEventListener('scroll', save);
      window.removeEventListener('popstate', restore);
    };
  }, []);
  return ref;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin } = useAuth();
  const mainRef = useScrollRestoration();

  // The bar reacts to a tap at once, while the page itself is still loading
  const [tapped, setTapped] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  const [previous, setPrevious] = useState<string | null>(null);
  if (lastPathname !== pathname) {
    setPrevious(lastPathname);
    setLastPathname(pathname);
    setTapped(null);
  }
  const current = tapped ?? pathname;

  useEffect(() => {
    document.addEventListener('pointerdown', showRipple);
    return () => document.removeEventListener('pointerdown', showRipple);
  }, []);

  useEffect(() => {
    applyTheme(readStoredTheme());
    // Another tab changed the theme, or cleared everything, which has no key
    const follow = ({ key, newValue }: StorageEvent) => {
      if (key === THEME_KEY || key === null) applyTheme(newValue);
    };
    window.addEventListener('storage', follow);
    return () => window.removeEventListener('storage', follow);
  }, []);

  // Everywhere else the shortcut opens the search on the home page
  useEffect(() => {
    if (SEARCH_PAGES.includes(pathname)) return;
    const openSearch = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return;
      event.preventDefault();
      focusSearchOnArrival();
      router.push('/');
    };
    window.addEventListener('keydown', openSearch);
    return () => window.removeEventListener('keydown', openSearch);
  }, [pathname, router]);

  const destinations: { href: string; label: string; icon: IconName; activeIcon: IconName }[] = [
    { href: '/', label: 'Home', icon: 'home', activeIcon: 'home-fill' },
    ...KIND_LIST.map(kind => {
      const { path, label, icon, activeIcon } = KINDS[kind];
      return { href: path, label, icon, activeIcon };
    }),
    { href: '/bookmarks', label: 'Saved', icon: 'bookmark', activeIcon: 'bookmark-fill' },
  ];
  if (isAdmin) {
    destinations.push({ href: '/admin', label: 'Manage', icon: 'shield_person', activeIcon: 'shield_person-fill' });
  }

  // The favorites are a tab of the Saved page, and the admin page has tabs too
  const indexOf = (path: string) =>
    destinations.findIndex(
      ({ href }) => href === path || (href !== '/' && path.startsWith(`${href}/`)) || (href === '/bookmarks' && path === '/favorites')
    );
  const activeIndex = indexOf(current);
  // Phones have no item for the admin page
  const isOnBar = activeIndex !== -1 && destinations[activeIndex].href !== '/admin';

  // A new page comes in from the side that its item is on. The first page of a visit just shows
  const [from, to] = [previous === null ? -1 : indexOf(previous), indexOf(pathname)];
  const enter = previous === null ? undefined : from === -1 || to === -1 || from === to ? 'fade' : to > from ? 'next' : 'back';

  return (
    <div className="app">
      <a href="#main" className="btn btn-filled skip-link">Skip to content</a>
      <header className="app-top">
        <Link href="/" className="brand mr-auto">
          <BrandMark />
          Trove
        </Link>
        <button type="button" className="icon-btn state" onClick={toggleTheme} aria-label="Switch between light and dark theme">
          <Icon name="dark_mode" className="dark:hidden" />
          <Icon name="light_mode" className="hidden dark:block" />
        </button>
        <Link href="/about" className="icon-btn state" aria-label="About Trove and its developer" title="About">
          <Icon name="info" />
        </Link>
        <AccountButton />
      </header>

      <nav className="app-nav" aria-label="Main" data-active={isOnBar} style={{ '--active': Math.max(activeIndex, 0) } as CSSProperties}>
        <span className="nav-pill" aria-hidden="true" />
        {destinations.map(({ href, label, icon, activeIcon }, index) => (
          <Link
            key={href}
            href={href}
            className="nav-item"
            style={{ '--index': index } as CSSProperties}
            aria-current={index === activeIndex ? (current === href ? 'page' : 'true') : undefined}
            onNavigate={() => setTapped(href)}
          >
            <span className="nav-indicator state">
              <Icon name={icon} className="nav-icon" />
              <Icon name={activeIcon} className="nav-icon nav-icon-active" />
            </span>
            <span className="nav-label">{label}</span>
          </Link>
        ))}
      </nav>

      <main id="main" ref={mainRef} className="app-main" tabIndex={-1}>
        <div key={pathname} className="route" data-enter={enter} data-leaving={tapped !== null && tapped !== pathname}>
          {children}
        </div>
      </main>

      <div id="sheet-slot" className="sheet-slot" />
      <ToolDetails />
      <ReportDialog />
      <SignInDialog />
    </div>
  );
}
