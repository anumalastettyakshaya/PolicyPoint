import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, UserCircle, LogOut } from "lucide-react";
import { useTranslation } from "react-i18next";
import LanguageSwitcher from "../LanguageSwitcher";

const NAV_LINKS = [
  { to: "/explore", labelKey: "nav.plans" },
  { to: "/assess", labelKey: "nav.getPlan" },
  { to: "/advisors", labelKey: "nav.advisorBooking" },
  { to: "/claims-check", labelKey: "nav.claimStressTest" },
];

const PUBLIC_LINKS = [
  { id: "how-it-works", label: "How It Works" },
  { id: "features", label: "Features" },
  { id: "why-us", label: "Why AbhayaBima" },
];

export default function Navbar({ language, onLanguageChange }) {
  const { t, i18n } = useTranslation();
  const activeLanguage = language || i18n.resolvedLanguage || i18n.language || "en";
  const handleLanguageChange = (code) => {
    i18n.changeLanguage(code);
    if (onLanguageChange) onLanguageChange(code);
  };
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_user")) || null;
    } catch {
      return null;
    }
  })();

  const handleLogout = () => {
    sessionStorage.removeItem("abhaya_user");
    setMenuOpen(false);
    navigate("/auth?mode=login");
  };

  const handleSectionClick = (sectionId) => {
    setMenuOpen(false);
    const scrollToEl = () => {
      const el = document.getElementById(sectionId);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    };
    if (location.pathname !== "/") {
      navigate("/");
      setTimeout(scrollToEl, 150);
    } else {
      scrollToEl();
    }
  };

  return (
    <header className="sticky top-0 z-50 border-b border-abhaya-peach/60 bg-[#FFF8F0]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Logo */}
        <Link
          to="/"
          onClick={() => setMenuOpen(false)}
          className="flex shrink-0 items-center gap-2.5"
        >
          <img
            src="/images/logo.png"
            alt="AbhayaBima"
            className="h-9 w-9 rounded-lg object-contain"
          />
          <div className="leading-tight">
            <p className="text-lg font-extrabold tracking-tight text-abhaya-maroon">
              Abhaya<span className="text-abhaya-orange">Bima</span>
            </p>
            <p className="hidden text-[9px] font-bold uppercase tracking-widest text-abhaya-ink/60 sm:block">
              {t("nav.tagline")}
            </p>
          </div>
        </Link>

        {/* Desktop Nav Links (all visible, no clipping) */}
        <nav className="hidden items-center gap-5 lg:flex">
          {storedUser
            ? NAV_LINKS.map((link) => {
                const active = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`whitespace-nowrap text-sm font-bold transition ${
                      active
                        ? "text-abhaya-orange underline decoration-2 underline-offset-8"
                        : "text-abhaya-maroon hover:text-abhaya-orange"
                    }`}
                  >
                    {t(link.labelKey)}
                  </Link>
                );
              })
            : PUBLIC_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSectionClick(link.id)}
                  className="whitespace-nowrap text-sm font-bold text-abhaya-maroon transition hover:text-abhaya-orange"
                >
                  {link.label}
                </button>
              ))}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
          <LanguageSwitcher value={activeLanguage} onChange={handleLanguageChange} />
          {storedUser ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFEAD6] px-4 py-1.5 text-sm font-bold text-abhaya-maroon">
                <UserCircle className="h-4 w-4 text-abhaya-orange" />
                {storedUser.name || storedUser.email?.split("@")[0] || "User"}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon bg-transparent px-4 py-1.5 text-sm font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
              >
                <LogOut className="h-4 w-4" /> {t("nav.logout")}
              </button>
            </>
          ) : (
            <Link
              to="/auth?mode=login"
              className="rounded-full bg-abhaya-maroon px-4 py-1.5 text-xs font-bold text-white transition hover:bg-abhaya-orange"
            >
              {t("nav.login")}
            </Link>
          )}
        </div>

        {/* Mobile / Tablet Hamburger Button */}
        <div className="flex items-center gap-2 lg:hidden">
          <LanguageSwitcher value={activeLanguage} onChange={handleLanguageChange} />
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-abhaya-peach bg-white text-abhaya-maroon shadow-sm transition hover:border-abhaya-orange"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown Menu */}
      {menuOpen && (
        <div className="border-t border-abhaya-peach/60 bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav className="flex flex-col space-y-2">
            {storedUser
            ? NAV_LINKS.map((link) => {
                const active = location.pathname === link.to;
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className={`whitespace-nowrap text-sm font-bold transition ${
                      active
                        ? "text-abhaya-orange underline decoration-2 underline-offset-8"
                        : "text-abhaya-maroon hover:text-abhaya-orange"
                    }`}
                  >
                    {t(link.labelKey)}
                  </Link>
                );
              })
            : PUBLIC_LINKS.map((link) => (
                <button
                  key={link.id}
                  type="button"
                  onClick={() => handleSectionClick(link.id)}
                  className="whitespace-nowrap text-sm font-bold text-abhaya-maroon transition hover:text-abhaya-orange"
                >
                  {link.label}
                </button>
              ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-abhaya-peach/50 pt-4">
            {storedUser ? (
              <>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-[#FFEAD6] px-4 py-1.5 text-sm font-bold text-abhaya-maroon">
                  <UserCircle className="h-4 w-4 text-abhaya-orange" />
                  {storedUser.name || storedUser.email || "User"}
                </span>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-abhaya-maroon bg-transparent px-4 py-2 text-sm font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
                >
                  <LogOut className="h-4 w-4" /> {t("nav.logout")}
                </button>
              </>
            ) : (
              <Link
                to="/auth?mode=login"
                onClick={() => setMenuOpen(false)}
                className="w-full rounded-full bg-abhaya-maroon px-4 py-2.5 text-center text-xs font-bold text-white transition hover:bg-abhaya-orange"
              >
                {t("nav.login")} / {t("nav.signup")}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

