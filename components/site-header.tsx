"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GridOverlayToggle } from "@/components/grid-overlay-toggle";
import { CharacterDebugToggle } from "@/components/character-debug-toggle";
import { DevFeaturesToggle } from "@/components/dev-features-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  buildCookieAssignment,
  COOKIE_PENDING_TRANSITION,
  COOKIE_SEEN_TRANSITIONS,
  hasSeenTransition,
  markTransitionSeen,
  readCookieValue,
} from "@/lib/transition-cookies";
import type { NavCopy } from "@/types/site";
import styles from "./site-header.module.css";

interface SiteHeaderProps {
  navCopy: NavCopy;
  showGridOverlayToggle: boolean;
}

const FIRST_VISIT_ROUTE_KEYS: Record<string, string> = {
  "/about": "page:about",
  "/projects": "page:projects",
  "/contact": "page:contact",
};

const SEEN_TRANSITIONS_MAX_AGE = 60 * 60 * 24 * 365;
const PENDING_TRANSITION_MAX_AGE = 90;

function MenuIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
      <rect className={styles.menuBarFirst} x="1" y="7.5" width="14" height="1" rx="0.5" />
      <rect className={styles.menuBarSecond} x="1" y="7.5" width="14" height="1" rx="0.5" />
    </svg>
  );
}

export function SiteHeader({
  navCopy,
  showGridOverlayToggle,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [menuPathname, setMenuPathname] = useState<string | null>(null);
  const [menuClosing, setMenuClosing] = useState(false);
  const menuOpen = menuPathname === pathname;
  const menuDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const dialog = menuDialogRef.current;
    if (!dialog) return;

    dialog.showModal();
    const desktop = window.matchMedia("(min-width: 48.001rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setMenuPathname(null);
    };
    desktop.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      dialog.close();
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen || !menuClosing) return;
    const timer = window.setTimeout(() => setMenuPathname(null), 180);
    return () => window.clearTimeout(timer);
  }, [menuOpen, menuClosing]);

  function handleNavClick(
    event: React.MouseEvent<HTMLAnchorElement>,
    pathname: string,
  ) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    setMenuPathname(null);
    const transitionKey = FIRST_VISIT_ROUTE_KEYS[pathname];

    if (!transitionKey || window.location.pathname === pathname) {
      return;
    }

    const seenTransitionCookie = readCookieValue(
      document.cookie,
      COOKIE_SEEN_TRANSITIONS,
    );

    if (hasSeenTransition(transitionKey, seenTransitionCookie)) {
      return;
    }

    document.cookie = buildCookieAssignment(
      COOKIE_PENDING_TRANSITION,
      pathname,
      PENDING_TRANSITION_MAX_AGE,
    );
    document.cookie = buildCookieAssignment(
      COOKIE_SEEN_TRANSITIONS,
      markTransitionSeen(transitionKey, seenTransitionCookie),
      SEEN_TRANSITIONS_MAX_AGE,
    );
  }

  const navLinks = (
    <>
      <Link
        aria-current={pathname === "/" ? "page" : undefined}
        className={styles.navLink}
        href="/"
        onClick={(event) => handleNavClick(event, "/")}
      >
        <span className={styles.navLabelReserve} aria-hidden="true">
          {navCopy.home}
        </span>
        <span className={styles.navLabel}>{navCopy.home}</span>
      </Link>
      <Link
        aria-current={pathname === "/about" ? "page" : undefined}
        className={styles.navLink}
        href="/about"
        onClick={(event) => handleNavClick(event, "/about")}
        prefetch={false}
      >
        <span className={styles.navLabelReserve} aria-hidden="true">
          {navCopy.about}
        </span>
        <span className={styles.navLabel}>{navCopy.about}</span>
      </Link>
      <Link
        aria-current={pathname === "/projects" ? "page" : undefined}
        className={styles.navLink}
        href="/projects"
        onClick={(event) => handleNavClick(event, "/projects")}
        prefetch={false}
      >
        <span className={styles.navLabelReserve} aria-hidden="true">
          {navCopy.projects}
        </span>
        <span className={styles.navLabel}>{navCopy.projects}</span>
      </Link>
      <Link
        aria-current={pathname === "/contact" ? "page" : undefined}
        className={styles.navLink}
        href="/contact"
        onClick={(event) => handleNavClick(event, "/contact")}
        prefetch={false}
      >
        <span className={styles.navLabelReserve} aria-hidden="true">
          {navCopy.contact}
        </span>
        <span className={styles.navLabel}>{navCopy.contact}</span>
      </Link>
    </>
  );

  return (
    <header className={styles.header}>
      <div className={`${styles.inner} layout-frame`}>
        <div className={styles.brand}>
          <Link href="/" className={styles.logo} onClick={(event) => handleNavClick(event, "/")}>
            YMKim
          </Link>
          {showGridOverlayToggle ? <DevFeaturesToggle /> : null}
        </div>

        <button
          className={styles.menuToggle}
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen && !menuClosing}
          aria-controls="site-mobile-menu"
          onClick={() => {
            setMenuClosing(false);
            setMenuPathname(pathname);
          }}
        >
          <MenuIcon />
        </button>

        <nav id="site-navigation" className={styles.nav} aria-label="Primary">
          {navLinks}
        </nav>

        <div id="site-controls" className={styles.controls}>
          {showGridOverlayToggle ? <GridOverlayToggle /> : null}
          {showGridOverlayToggle ? <CharacterDebugToggle /> : null}
          <ThemeToggle />
        </div>
      </div>
      <dialog
        ref={menuDialogRef}
        id="site-mobile-menu"
        className={styles.mobileMenu}
        aria-label="Menu"
        data-closing={menuClosing ? "true" : undefined}
        onCancel={(event) => {
          event.preventDefault();
          setMenuClosing(true);
        }}
        onClose={(event) => {
          if (!event.currentTarget.open) setMenuPathname(null);
        }}
      >
        {menuOpen ? (
          <>
            <div className={styles.mobileTop}>
              <Link href="/" className={styles.logo} onClick={(event) => handleNavClick(event, "/")}>
                YMKim
              </Link>
              <button
                className={styles.menuToggle}
                type="button"
                aria-label={menuClosing ? "Open menu" : "Close menu"}
                aria-expanded={!menuClosing}
                onClick={() => setMenuClosing(!menuClosing)}
                autoFocus
              >
                <MenuIcon />
              </button>
            </div>
            <div className={styles.mobileBody}>
              <nav className={styles.mobileNav} aria-label="Primary">
                {navLinks}
              </nav>
              <div className={styles.mobileControls}>
                {showGridOverlayToggle ? <DevFeaturesToggle /> : null}
                {showGridOverlayToggle ? <GridOverlayToggle /> : null}
                {showGridOverlayToggle ? <CharacterDebugToggle /> : null}
                <ThemeToggle />
              </div>
            </div>
          </>
        ) : null}
      </dialog>
    </header>
  );
}
