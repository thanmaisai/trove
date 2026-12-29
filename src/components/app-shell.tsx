'use client';

import { ReactNode, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { AccountButton } from '@/components/account-button';
import { BrandMark } from '@/components/brand-mark';
import { Icon, type IconName } from '@/components/icon';
import { focusSearchOnArrival } from '@/components/search-box';
import { SignInDialog } from '@/components/sign-in';
import { ToolDetails } from '@/components/tool-details';
import { useAuth } from '@/context/auth-context';

const THEME_COLORS = { light: '#ffffff', dark: '#131314' };

function toggleTheme() {
  const theme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
  document.documentElement.classList.remove('light', 'dark');
  document.documentElement.classList.add(theme);
  localStorage.setItem('theme', theme);
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach(meta => meta.setAttribute('content', THEME_COLORS[theme]));
}

/** Material press ripple for every element with a state layer. */
function showRipple(event: PointerEvent) {
  const target = (event.target as Element).closest<HTMLElement>('.state');
  if (!target) return;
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

  useEffect(() => {
    document.addEventListener('pointerdown', showRipple);
    return () => document.removeEventListener('pointerdown', showRipple);
  }, []);

  // The home page handles the shortcut itself
  useEffect(() => {
    if (pathname === '/') return;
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
    { href: '/bookmarks', label: 'Saved', icon: 'bookmark', activeIcon: 'bookmark-fill' },
    { href: '/about', label: 'About', icon: 'info', activeIcon: 'info-fill' },
  ];
  if (isAdmin) {
    destinations.push({ href: '/admin', label: 'Manage', icon: 'shield_person', activeIcon: 'shield_person-fill' });
  }

  return (
    <div className="app">
      <header className="app-top">
        <Link href="/" className="brand mr-auto">
          <BrandMark />
          Trove
        </Link>
        <button type="button" className="icon-btn state" onClick={toggleTheme} aria-label="Switch between light and dark theme">
          <Icon name="dark_mode" className="dark:hidden" />
          <Icon name="light_mode" className="hidden dark:block" />
        </button>
        <AccountButton />
      </header>

      <nav className="app-nav" aria-label="Main">
        {destinations.map(({ href, label, icon, activeIcon }) => {
          const isActive = pathname === href;
          return (
            <Link key={href} href={href} className="nav-item" aria-current={isActive ? 'page' : undefined}>
              <span className="nav-indicator state">
                <Icon name={isActive ? activeIcon : icon} />
              </span>
              {label}
            </Link>
          );
        })}
      </nav>

      <main ref={mainRef} className="app-main" tabIndex={-1}>
        {children}
      </main>

      <div id="sheet-slot" className="sheet-slot" />
      <ToolDetails />
      <SignInDialog />
    </div>
  );
}
