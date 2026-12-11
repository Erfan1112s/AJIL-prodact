// components/MobileMenu.tsx
// منوی کشویی موبایل با پالت قهوه‌ای و طلایی

'use client';

import { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { MenuIcon, CloseIcon } from '@/components/icons';
import type { CategoryWithChildren } from '@/lib/types';

interface Props {
  categories: CategoryWithChildren[];
}

const subscribePortalRoot = () => () => {};
const getPortalRoot = (): HTMLElement | null => document.body;
const getServerPortalRoot = (): HTMLElement | null => null;

export default function MobileMenu({ categories }: Props) {
  const [open, setOpen] = useState(false);
  const portalRoot = useSyncExternalStore(
    subscribePortalRoot,
    getPortalRoot,
    getServerPortalRoot
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    if (open) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      closeButtonRef.current?.focus();
    } else if (wasOpen.current) {
      triggerRef.current?.focus();
    }

    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        return;
      }

      if (event.key !== 'Tab') return;

      const menu = document.getElementById('site-mobile-menu');
      const focusable = menu?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (!focusable?.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const desktopBreakpoint = window.matchMedia('(min-width: 80rem)');
    function closeAtDesktop(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false);
    }

    desktopBreakpoint.addEventListener('change', closeAtDesktop);
    return () => desktopBreakpoint.removeEventListener('change', closeAtDesktop);
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        className="xl:hidden rounded-lg p-2 transition-colors hover:bg-coffee-100"
        aria-label="منو"
        aria-expanded={open}
        aria-controls="site-mobile-menu"
      >
        <MenuIcon className="w-5 h-5 text-coffee-700" />
      </button>

      {portalRoot &&
        createPortal(
          <>
            {open && (
              <div
                className="fixed inset-0 z-50 bg-coffee-900/50 xl:hidden"
                onClick={() => setOpen(false)}
                aria-hidden="true"
              />
            )}

            <aside
              id="site-mobile-menu"
              role="dialog"
              aria-label="منوی اصلی"
              aria-modal={open || undefined}
              aria-hidden={!open}
              inert={!open}
              className={`fixed inset-y-0 right-0 z-50 flex w-80 max-w-[85vw] flex-col bg-cream-50 shadow-2xl transition-transform duration-300 xl:hidden ${
                open ? 'translate-x-0' : 'translate-x-full'
              }`}
            >
              <div className="flex h-16 shrink-0 items-center justify-between border-b border-coffee-200 bg-coffee-800 px-5">
                <span className="font-bold text-gold-400">منو</span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-2 hover:bg-coffee-700 rounded-lg transition-colors"
                  aria-label="بستن"
                >
                  <CloseIcon className="w-5 h-5 text-cream-100" />
                </button>
              </div>

              <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto overscroll-contain p-4">
                <Link
                  href="/products"
                  onClick={() => setOpen(false)}
                  className="block px-3 py-3 rounded-lg text-coffee-800 hover:bg-gold-50 hover:text-gold-700 font-medium transition-colors"
                >
                  همه محصولات
                </Link>

                {categories.map((cat) => (
                  <div key={cat.id}>
                    <Link
                      href={`/categories/${cat.slug}`}
                      onClick={() => setOpen(false)}
                      className="block px-3 py-3 rounded-lg text-coffee-800 hover:bg-gold-50 hover:text-gold-700 font-medium transition-colors"
                    >
                      {cat.name}
                    </Link>

                    {cat.children.length > 0 && (
                      <div className="pr-4 mt-0.5 space-y-0.5">
                        {cat.children.map((child) => (
                          <Link
                            key={child.id}
                            href={`/categories/${child.slug}`}
                            onClick={() => setOpen(false)}
                            className="block px-3 py-2 rounded-lg text-sm text-coffee-600 hover:bg-gold-50 hover:text-gold-700 transition-colors"
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
            </aside>
          </>,
          portalRoot
        )}
    </>
  );
}
