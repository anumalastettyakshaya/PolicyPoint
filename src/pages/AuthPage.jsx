import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ShieldCheck, Mail, Lock, User } from "lucide-react";
import { authService } from "../services/authService.js";

export default function AuthPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [mode, setMode] = useState(searchParams.get("mode") || "login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const m = searchParams.get("mode");
    if (m === "login" || m === "signup") {
      setMode(m);
      setError("");
    }
  }, [searchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const result =
        mode === "signup"
          ? await authService.signup(form)
          : await authService.login(form);

      if (result.user) {
        sessionStorage.setItem("abhaya_user", JSON.stringify(result.user));
      }
      navigate("/explore");
    } catch (err) {
      setError(err.message || "Authentication failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-[calc(100vh-64px)] items-center justify-center overflow-hidden bg-abhaya-maroon px-4 py-12">
      <img
        src="/images/bg-family-glow.jpg"
        alt="Family protection"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="relative w-full max-w-md rounded-3xl border border-abhaya-peach/40 bg-white/95 p-8 shadow-2xl backdrop-blur-md">
        <div className="mb-6 text-center">
          <img
            src="/images/logo.png"
            alt="AbhayaBhima"
            className="mx-auto mb-3 h-12 w-auto object-contain"
          />
          <h1 className="text-2xl font-extrabold text-abhaya-maroon">
            {mode === "login" ? "Welcome Back" : "Create Your Account"}
          </h1>
          <p className="mt-1 text-sm text-abhaya-ink/70">
            {mode === "login"
              ? "Sign in to access your AbhayaBhima dashboard."
              : "Join AbhayaBhima for transparent, personalized plans."}
          </p>
        </div>

        <div className="mb-6 grid grid-cols-2 rounded-full bg-abhaya-cream/60 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`rounded-full py-2 text-sm font-bold transition ${
              mode === "login"
                ? "bg-abhaya-maroon text-white shadow"
                : "text-abhaya-maroon hover:text-abhaya-orange"
            }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            className={`rounded-full py-2 text-sm font-bold transition ${
              mode === "signup"
                ? "bg-abhaya-maroon text-white shadow"
                : "text-abhaya-maroon hover:text-abhaya-orange"
            }`}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "signup" && (
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-abhaya-orange" />
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Enter your name"
                  className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] py-2.5 pl-10 pr-4 text-sm text-abhaya-ink"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-abhaya-orange" />
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] py-2.5 pl-10 pr-4 text-sm text-abhaya-ink"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-abhaya-orange" />
              <input
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] py-2.5 pl-10 pr-4 text-sm text-abhaya-ink"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-full bg-abhaya-orange py-3 text-sm font-bold text-white shadow-lg transition hover:bg-abhaya-maroon disabled:opacity-60"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Sign In"
              : "Create Account"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-abhaya-ink/60">
          <ShieldCheck className="h-4 w-4 text-abhaya-orange" />
          <span>Consent-first • Your data is never shared</span>
        </div>
      </div>
    </div>
  );
}
