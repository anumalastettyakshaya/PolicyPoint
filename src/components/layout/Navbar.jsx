import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, UserCircle, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../LanguageSwitcher";

const NAV_TABS = [
  { key: "plans", label: "Plans", to: "/explore" },
  { key: "getPlan", label: "Get a Plan", to: "/assess" },
  { key: "advisorBooking", label: "Advisor Booking", to: "/advisors" },
  { key: "claimStressTest", label: "Claim Stress Test", to: "/claims-check" },
];

export default function Navbar({ passportName, onOpenPassport }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_user"));
    } catch {
      return null;
    }
  })();

  const isLoggedIn = Boolean(storedUser);
  const isLanding = pathname === "/";

  const displayName =
    passportName || storedUser?.name || storedUser?.email || "Member";

  const handleLogout = () => {
    sessionStorage.removeItem("abhaya_user");
    setMenuOpen(false);
    navigate("/");
  };

  return (
    <header translate="no" className="notranslate sticky top-0 z-50 w-full border-b border-abhaya-peach/50 bg-[#FFF5E8]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link to={isLoggedIn ? "/explore" : "/"} className="flex items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="AbhayaBima Logo"
            className="h-9 w-auto object-contain"
          />
          <div>
            <span translate="no" className="notranslate text-xl font-extrabold tracking-tight text-abhaya-maroon">
              Abhaya<span className="text-abhaya-orange">Bima</span>
            </span>
            <p className="text-[9px] font-bold uppercase tracking-normal text-abhaya-ink/55">
              {t("nav.tagline", "Life Insurance Clarity")}
            </p>
          </div>
        </Link>

        {/* Landing page anchor links */}
        {isLanding && !isLoggedIn && (
          <nav className="hidden items-center gap-8 xl:flex">
            <a href="#how-it-works" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.howItWorks", "How it works")}
            </a>
            <a href="#features" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.features", "Features")}
            </a>
            <a href="#why-us" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.whyUs", "Why AbhayaBima")}
            </a>
          </nav>
        )}

        {/* Logged-in: Strictly 4 Clean Tabs */}
        {isLoggedIn && (
          <nav className="hidden items-center gap-1 xl:flex">
            {NAV_TABS.map((tab) => {
              const active =
                pathname === tab.to ||
                (tab.to === "/assess" &&
                  ["/coverage", "/recommendations"].includes(pathname)) ||
                (tab.to === "/assess" && pathname.startsWith("/plans/"));

              return (
                <Link
                  key={tab.to}
                  to={tab.to}
                  className={`whitespace-nowrap rounded-full px-3 py-2 text-sm font-bold leading-relaxed transition ${
                    active
                      ? "bg-abhaya-maroon text-white shadow-sm"
                      : "text-abhaya-ink/80 hover:bg-abhaya-cream hover:text-abhaya-maroon"
                  }`}
                >
                  {t(`nav.${tab.key}`, tab.label)}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Right Actions */}
        {isLoggedIn ? (
          <div className="hidden items-center gap-3 xl:flex">
            <div translate="no" className="notranslate">
              <LanguageSwitcher />
            </div>
            <button
              type="button"
              onClick={onOpenPassport}
              aria-label={`Open profile for ${displayName}`}
              className="hidden items-center gap-1.5 rounded-full bg-abhaya-cream/70 px-3 py-1.5 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-cream sm:inline-flex"
            >
              <UserCircle className="h-4 w-4 text-abhaya-orange" />
              <span translate="no" className="notranslate max-w-[120px] truncate">{displayName}</span>
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon px-4 py-1.5 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> {t("nav.logout", "Logout")}
            </button>
          </div>
        ) : (
          <div className="hidden items-center gap-2.5 xl:flex">
            <div translate="no" className="notranslate">
              <LanguageSwitcher />
            </div>
            <Link
              to="/auth?mode=login"
              className="rounded-full border border-abhaya-maroon px-5 py-1.5 text-sm font-bold text-abhaya-maroon transition hover:bg-abhaya-cream/60"
            >
              {t("nav.login", "Login")}
            </Link>
            <Link
              to="/auth?mode=signup"
              className="rounded-full bg-abhaya-maroon px-5 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-abhaya-orange"
            >
              {t("nav.signup", "Sign Up")}
            </Link>
          </div>
        )}

        <button
          type="button"
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-abhaya-peach bg-white text-abhaya-maroon shadow-sm transition hover:bg-abhaya-cream xl:hidden"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div id="mobile-navigation" className="border-t border-abhaya-peach/50 bg-[#FFF8F0] px-4 py-4 shadow-lg xl:hidden">
          <nav className="mx-auto flex max-w-7xl flex-col gap-2">
            {isLoggedIn
              ? NAV_TABS.map((tab) => {
                  const active =
                    pathname === tab.to ||
                    (tab.to === "/assess" &&
                      ["/coverage", "/recommendations"].includes(pathname)) ||
                    (tab.to === "/assess" && pathname.startsWith("/plans/"));
                  return (
                    <Link
                      key={tab.to}
                      to={tab.to}
                      onClick={() => setMenuOpen(false)}
                      className={`rounded-xl px-4 py-3 text-sm font-bold transition ${
                        active
                          ? "bg-abhaya-maroon text-white"
                          : "text-abhaya-ink/80 hover:bg-abhaya-cream hover:text-abhaya-maroon"
                      }`}
                    >
                      {t(`nav.${tab.key}`, tab.label)}
                    </Link>
                  );
                })
              : isLanding && (
                  <>
                    <a href="#how-it-works" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-abhaya-ink/80 hover:bg-abhaya-cream">
                      {t("nav.howItWorks", "How it works")}
                    </a>
                    <a href="#features" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-abhaya-ink/80 hover:bg-abhaya-cream">
                      {t("nav.features", "Features")}
                    </a>
                    <a href="#why-us" onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 text-sm font-bold text-abhaya-ink/80 hover:bg-abhaya-cream">
                      {t("nav.whyUs", "Why AbhayaBima")}
                    </a>
                  </>
                )}
            <div className="mt-2 flex flex-wrap items-center gap-3 border-t border-abhaya-peach/50 pt-4">
              <LanguageSwitcher />
              {isLoggedIn ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPassport?.();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-abhaya-cream/70 px-3 py-2 text-xs font-bold text-abhaya-maroon"
                  >
                    <UserCircle className="h-4 w-4 text-abhaya-orange" />
                    <span translate="no" className="notranslate max-w-[180px] truncate">{displayName}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon px-4 py-2 text-xs font-bold text-abhaya-maroon"
                  >
                    <LogOut className="h-3.5 w-3.5" /> {t("nav.logout", "Logout")}
                  </button>
                </>
              ) : (
                <>
                  <Link onClick={() => setMenuOpen(false)} to="/auth?mode=login" className="rounded-full border border-abhaya-maroon px-5 py-2 text-sm font-bold text-abhaya-maroon">
                    {t("nav.login", "Login")}
                  </Link>
                  <Link onClick={() => setMenuOpen(false)} to="/auth?mode=signup" className="rounded-full bg-abhaya-maroon px-5 py-2 text-sm font-bold text-white">
                    {t("nav.signup", "Sign Up")}
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

