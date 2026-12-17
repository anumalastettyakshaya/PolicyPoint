import React from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, UserCircle } from "lucide-react";

export default function Navbar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const storedUser = (() => {
    try {
      return JSON.parse(sessionStorage.getItem("abhaya_user"));
    } catch {
      return null;
    }
  })();

  const isLoggedIn = Boolean(storedUser);
  const isLanding = pathname === "/";

  const handleLogout = () => {
    sessionStorage.removeItem("abhaya_user");
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-abhaya-peach/50 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link to={isLoggedIn ? "/explore" : "/"} className="flex items-center gap-2.5">
          <img
            src="/images/logo.png"
            alt="AbhayaBhima Logo"
            className="h-9 w-auto object-contain"
          />
          <span className="text-xl font-extrabold tracking-tight text-abhaya-maroon">
            Abhaya<span className="text-abhaya-orange">Bhima</span>
          </span>
        </Link>

        {/* Show navigation links ONLY when logged in */}
        {isLoggedIn && !isLanding && (
          <nav className="hidden items-center gap-6 text-sm font-bold text-abhaya-ink/80 md:flex">
            <Link to="/explore" className="hover:text-abhaya-orange">Plans</Link>
            <Link to="/assess" className="hover:text-abhaya-orange">Personalize</Link>
            <Link to="/coverage" className="hover:text-abhaya-orange">Coverage</Link>
            <Link to="/recommendations" className="hover:text-abhaya-orange">Suggestions</Link>
            <Link to="/life-events" className="hover:text-abhaya-orange">Life Events</Link>
            <Link to="/claims-check" className="hover:text-abhaya-orange">Claims Check</Link>
            <Link to="/advisors" className="hover:text-abhaya-orange">Advisors</Link>
          </nav>
        )}

        {/* Right Actions: Login/Sign Up ONLY when logged out */}
        {isLoggedIn ? (
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full bg-abhaya-cream/70 px-3 py-1.5 text-xs font-bold text-abhaya-maroon sm:inline-flex">
              <UserCircle className="h-4 w-4 text-abhaya-orange" />
              {storedUser.name || storedUser.email || "Member"}
            </span>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-abhaya-maroon px-4 py-1.5 text-xs font-bold text-abhaya-maroon transition hover:bg-abhaya-maroon hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <Link
              to="/auth?mode=login"
              className="rounded-full border border-abhaya-maroon px-4 py-1.5 text-sm font-bold text-abhaya-maroon transition hover:bg-abhaya-cream/60"
            >
              Login
            </Link>
            <Link
              to="/auth?mode=signup"
              className="rounded-full bg-abhaya-maroon px-4 py-1.5 text-sm font-bold text-white shadow-sm transition hover:bg-abhaya-orange"
            >
              Sign Up
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}