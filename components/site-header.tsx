"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GridOverlayToggle } from "@/components/grid-overlay-toggle";
import { CharacterDebugToggle } from "@/components/character-debug-toggle";
import { DevFeaturesToggle, useDevFeaturesEnabled } from "@/components/dev-features-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { DEFAULT_THEME_MOTION } from "@/lib/theme-transition";
import { SignatureLogo } from "@/components/signature-logo";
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
    <svg
      className={styles.menuIcon}
      aria-hidden="true"
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <g className={styles.menuBarFirstWrap}>
        <rect className={styles.menuBarFirst} x="1" y="7.5" width="14" height="1" rx="0.5" />
      </g>
      <g className={styles.menuBarSecondWrap}>
        <rect className={styles.menuBarSecond} x="1" y="7.5" width="14" height="1" rx="0.5" />
      </g>
    </svg>
  );
}

export function SiteHeader({
  navCopy,
  showGridOverlayToggle,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const devFeaturesEnabled = useDevFeaturesEnabled();
  const showDevControls = showGridOverlayToggle || devFeaturesEnabled;
  const [menuPathname, setMenuPathname] = useState<string | null>(null);
  const [menuClosing, setMenuClosing] = useState(false);
  const [themeMotion, setThemeMotion] = useState(DEFAULT_THEME_MOTION);
  const menuOpen = menuPathname === pathname;
  const headerRef = useRef<HTMLElement>(null);
  const menuDialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const openViaKeyboardRef = useRef(false);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let lastScrollY = window.scrollY;
    const showHeader = () => {
      header.dataset.scrollHidden = "false";
      lastScrollY = window.scrollY;
    };
    const handleScroll = () => {
      // Clamp rubber-band scrolling so bouncing at either edge cannot flip direction.
      const scrollY = Math.max(0, Math.min(window.scrollY,
        document.documentElement.scrollHeight - window.innerHeight));
      if (menuOpen || scrollY <= header.offsetHeight || header.querySelector(":focus-visible")) {
        showHeader();
        return;
      }
      // Accumulate small deltas without reacting to trackpad/touch jitter.
      if (Math.abs(scrollY - lastScrollY) < 8) return;
      header.dataset.scrollHidden = String(scrollY > lastScrollY);
      lastScrollY = scrollY;
    };

    showHeader();
    window.addEventListener("scroll", handleScroll, { passive: true });
    header.addEventListener("focusin", showHeader);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      header.removeEventListener("focusin", showHeader);
    };
  }, [pathname, menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const dialog = menuDialogRef.current;
    if (!dialog) return;

    // Native showModal() auto-focuses the first focusable descendant (the brand logo link),
    // which can trigger a visible focus outline on pointer/touch opens. Focus the close
    // button on keyboard opens, or the dialog container itself on pointer/touch opens.
    dialog.showModal();
    // Keep the autograph logo animation seamless across the header and top-layer dialog
    // by locking the dialog logo onto the exact timeline origin of the header logo.
    const sourceLogoAnim = headerRef.current
      ?.querySelector(`.${styles.brand} svg`)
      ?.getAnimations?.()[0];
    const dialogLogoAnim = dialog
      .querySelector(`.${styles.mobileTop} .${styles.logo} svg`)
      ?.getAnimations?.()[0];
    if (sourceLogoAnim && dialogLogoAnim) {
      if (sourceLogoAnim.startTime !== null) {
        dialogLogoAnim.startTime = sourceLogoAnim.startTime;
      } else if (sourceLogoAnim.currentTime !== null) {
        dialogLogoAnim.currentTime = sourceLogoAnim.currentTime;
      }
    }
    if (openViaKeyboardRef.current) {
      closeButtonRef.current?.focus();
    } else {
      dialog.focus();
    }
    openViaKeyboardRef.current = false;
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
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const timer = window.setTimeout(() => setMenuPathname(null), reduced ? 180 : 510);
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
      {showDevControls ? (
        <Link
          aria-current={pathname?.startsWith("/prototypes") ? "page" : undefined}
          className={styles.navLink}
          data-dev-feature=""
          href="/prototypes"
          onClick={(event) => handleNavClick(event, "/prototypes")}
          prefetch={false}
        >
          <span className={styles.navLabelReserve} aria-hidden="true">
            {navCopy.prototypes ?? "Prototypes"}
          </span>
          <span className={styles.navLabel}>{navCopy.prototypes ?? "Prototypes"}</span>
        </Link>
      ) : null}
    </>
  );

  return (
    <header ref={headerRef} className={styles.header}>
      <div className={`${styles.inner} layout-frame`}>
        <div className={styles.brand}>
          <Link href="/" aria-label="YMKim" className={styles.logo} onClick={(event) => handleNavClick(event, "/")}>
            <SignatureLogo />
          </Link>
        </div>

        <button
          className={styles.menuToggle}
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen && !menuClosing}
          aria-controls="site-mobile-menu"
          onClick={(event) => {
            openViaKeyboardRef.current =
              event.detail === 0 && event.currentTarget.matches(":focus-visible");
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
          {showDevControls ? <GridOverlayToggle /> : null}
          {showDevControls ? <CharacterDebugToggle /> : null}
          <ThemeToggle
            motion={themeMotion}
            onMotionChange={showDevControls ? setThemeMotion : undefined}
            enableViewTransitionNames={!menuOpen}
          />
          {showDevControls ? <DevFeaturesToggle /> : null}
        </div>
      </div>
      <dialog
        ref={menuDialogRef}
        id="site-mobile-menu"
        className={styles.mobileMenu}
        aria-label="Menu"
        tabIndex={-1}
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
              <Link href="/" aria-label="YMKim" className={styles.logo} onClick={(event) => handleNavClick(event, "/")}>
                <SignatureLogo />
              </Link>
              <button
                ref={closeButtonRef}
                className={styles.menuToggle}
                type="button"
                aria-label={menuClosing ? "Open menu" : "Close menu"}
                aria-expanded={!menuClosing}
                onClick={() => setMenuClosing(!menuClosing)}
              >
                <MenuIcon />
              </button>
            </div>
            <div className={styles.mobileBody}>
              <nav className={styles.mobileNav} aria-label="Primary">
                {navLinks}
              </nav>
              <div className={styles.mobileControls}>
                {showDevControls ? <DevFeaturesToggle /> : null}
                {showDevControls ? <GridOverlayToggle /> : null}
                {showDevControls ? <CharacterDebugToggle /> : null}
                <ThemeToggle
                  motion={themeMotion}
                  onMotionChange={showDevControls ? setThemeMotion : undefined}
                  enableViewTransitionNames={menuOpen}
                />
              </div>
            </div>
            <div className={styles.mobileBackdrop} aria-hidden="true" />
          </>
        ) : null}
      </dialog>
    </header>
  );
}
