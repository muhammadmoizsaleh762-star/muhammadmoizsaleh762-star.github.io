import { memo, useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { binarySearchSectionIndex } from '../utils/spatialDsa';
import { DownloadCvButton } from './DownloadCvButton';

interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenCvPreview: () => void;
}

const NAV_ITEMS = [
  { id: 'work', label: 'Work', href: '#work' },
  { id: 'about', label: 'About', href: '#about' },
  { id: 'credentials', label: 'Journey', href: '#credentials' },
  { id: 'contact', label: 'Contact', href: '#contact' },
];

function HeaderImpl({ theme, onToggleTheme, onOpenCvPreview }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState('');

  useEffect(() => {
    let sectionOffsets: number[] = [];
    let rafId = 0;
    let lastScrolled = false;
    let lastActive = '';

    const measureOffsets = () => {
      sectionOffsets = NAV_ITEMS.map((item) => {
        const el = document.getElementById(item.id);
        return el ? el.offsetTop : Number.POSITIVE_INFINITY;
      });
    };

    const updateFromScroll = () => {
      rafId = 0;
      const y = window.scrollY;
      const nextScrolled = y > 24;
      if (nextScrolled !== lastScrolled) {
        lastScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }

      let nextActive = '';
      if (y >= 260 && sectionOffsets.length > 0) {
        const idx = binarySearchSectionIndex(sectionOffsets, y + 240);
        if (idx >= 0) nextActive = NAV_ITEMS[idx].id;
      }

      if (nextActive !== lastActive) {
        lastActive = nextActive;
        setActiveId(nextActive);
      }
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll);
      }
    };

    const onResize = () => {
      measureOffsets();
      onScroll();
    };

    measureOffsets();
    updateFromScroll();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            measureOffsets();
            onScroll();
          })
        : null;
    resizeObserver?.observe(document.body);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      resizeObserver?.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-4 pt-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
        {/* Compact Original Brand Mark */}
        <a
          href="#top"
          aria-label="Muhammad Moiz — Home"
          className={`font-display inline-flex h-11 items-center gap-2 rounded-2xl border px-4 text-sm font-bold tracking-tight transition-colors ${
            scrolled
              ? 'border-[#E2E2F0] bg-white/90 text-[#111120] shadow-sm backdrop-blur-md dark:border-white/[0.09] dark:bg-[#11111B]/90 dark:text-[#F4F4F8]'
              : 'border-transparent bg-transparent text-[#111120] dark:text-[#F4F4F8]'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#2563EB] to-[#E11D48] dark:from-[#38BDF8] dark:to-[#FB7185]" />
          <span>moiz.dev</span>
        </a>

        {/* Floating Frosted Center Dock (Desktop) */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 rounded-2xl border border-[#E2E2F0] bg-white/88 p-1.5 shadow-[0_8px_30px_-16px_rgba(17,17,32,0.18)] backdrop-blur-md md:flex dark:border-white/[0.09] dark:bg-[#11111B]/88 dark:shadow-[0_12px_36px_-18px_rgba(0,0,0,0.8)]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={item.href}
                className={`whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#111120] text-white shadow-sm dark:bg-white dark:text-[#090910]'
                    : 'text-[#55556D] hover:bg-[#EFEFF8] hover:text-[#111120] dark:text-[#9494AC] dark:hover:bg-white/[0.06] dark:hover:text-[#F4F4F8]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={theme === 'dark'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white/88 text-[#111120] backdrop-blur-md transition-colors hover:border-[#2563EB] hover:text-[#2563EB] dark:border-white/[0.09] dark:bg-[#11111B]/88 dark:text-[#F4F4F8] dark:hover:border-[#38BDF8] dark:hover:text-[#38BDF8]"
          >
            {theme === 'dark' ? (
              <Sun className="h-[17px] w-[17px]" aria-hidden="true" />
            ) : (
              <Moon className="h-[17px] w-[17px]" aria-hidden="true" />
            )}
          </button>

          <DownloadCvButton
            label="CV"
            onError={onOpenCvPreview}
            className="hidden h-10 items-center gap-1.5 rounded-xl bg-[#111120] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2563EB] sm:inline-flex dark:bg-[#F4F4F8] dark:text-[#090910] dark:hover:bg-[#38BDF8]"
          />

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E2E2F0] bg-white/90 text-[#111120] backdrop-blur-md md:hidden dark:border-white/[0.09] dark:bg-[#11111B]/90 dark:text-[#F4F4F8]"
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Sheet */}
      {menuOpen && (
        <div className="animate-dropdown-in mx-auto mt-2.5 max-w-6xl overflow-hidden rounded-2xl border border-[#E2E2F0] bg-white/95 p-4 shadow-xl backdrop-blur-md md:hidden dark:border-white/[0.09] dark:bg-[#11111B]/95">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-semibold text-[#111120] transition-colors hover:bg-[#EFEFF8] hover:text-[#2563EB] dark:text-[#F4F4F8] dark:hover:bg-white/[0.06] dark:hover:text-[#38BDF8]"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <div className="mt-3 flex items-center gap-2 border-t border-[#E2E2F0] pt-3 dark:border-white/[0.08]">
            <DownloadCvButton
              label="Download CV"
              onError={() => {
                setMenuOpen(false);
                onOpenCvPreview();
              }}
              className="dusk-bg inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white dark:text-[#090910]"
            />
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenCvPreview();
              }}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#E2E2F0] px-4 text-xs font-semibold text-[#111120] dark:border-white/10 dark:text-[#F4F4F8]"
            >
              Preview
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

export const Header = memo(HeaderImpl);
