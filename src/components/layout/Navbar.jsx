import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, UserCircle } from "lucide-react";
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
    navigate("/");
  };

  return (
    <header translate="no" className="notranslate sticky top-0 z-50 w-full border-b border-abhaya-peach/50 bg-[#FFF5E8]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
        <Link to={isLoggedIn ? "/explore" : "/"} className="flex items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="AbhayaBhima Logo"
            className="h-9 w-auto object-contain"
          />
          <div>
            <span translate="no" className="notranslate text-xl font-extrabold tracking-tight text-abhaya-maroon">
              Abhaya<span className="text-abhaya-orange">Bhima</span>
            </span>
            <p className="text-[9px] font-bold uppercase tracking-normal text-abhaya-ink/55">
              {t("nav.tagline", "Life Insurance Clarity")}
            </p>
          </div>
        </Link>

        {/* Landing page anchor links */}
        {isLanding && !isLoggedIn && (
          <nav className="hidden items-center gap-8 md:flex">
            <a href="#how-it-works" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.howItWorks", "How it works")}
            </a>
            <a href="#features" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.features", "Features")}
            </a>
            <a href="#why-us" className="text-sm font-bold text-abhaya-ink/75 hover:text-abhaya-maroon">
              {t("nav.whyUs", "Why AbhayaBhima")}
            </a>
          </nav>
        )}

        {/* Logged-in: Strictly 4 Clean Tabs */}
        {isLoggedIn && (
          <nav className="hidden items-center gap-2 md:flex">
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
                  className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold leading-relaxed transition ${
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
          <div className="flex items-center gap-3">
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
              <span translate="no" className="notranslate">{displayName}</span>
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon px-4 py-1.5 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> {t("nav.logout", "Logout")}
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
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
      </div>
    </header>
  );
}

