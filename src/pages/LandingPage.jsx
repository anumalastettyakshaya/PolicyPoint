import React from "react";
import { Link } from "react-router-dom";
import {
  ShieldCheck,
  Scale,
  Sparkles,
  CheckCircle2,
  Calculator,
  CalendarCheck,
  TrendingUp,
  FileSearch,
  Award,
} from "lucide-react";

const MARQUEE_ITEMS = [
  "Standardized Life Cover Comparison",
  "Human Life Value (HLV) Calculator",
  "Needs-Based Protection Gap Engine",
  "Zero Hidden Jargon & Dark Patterns",
  "Life Events Cover Simulator",
  "Claims Trust & Eligibility Check",
  "Verified Advisor Slot Booking",
  "Consent-First Privacy Protection",
];

const ALL_FEATURES = [
  {
    icon: ShieldCheck,
    title: "14-Plan Standardized Catalogue",
    desc: "Filter and inspect Term, Whole Life, Endowment, and ULIP options side by side with uniform rules.",
  },
  {
    icon: Calculator,
    title: "HLV & Needs Gap Calculator",
    desc: "Enter income, loans, savings, and goals to see your exact protection gap in seconds.",
  },
  {
    icon: Sparkles,
    title: "Rule-Based Plan Matching",
    desc: "Switch between Beginner and Experienced views to understand premiums, tenure, and riders clearly.",
  },
  {
    icon: TrendingUp,
    title: "Life Events Simulator",
    desc: "Preview how marriage, a new child, or buying a home changes your required life coverage.",
  },
  {
    icon: FileSearch,
    title: "Claims Trust Check",
    desc: "Test any claim scenario before you buy so your family knows exactly what documentation is needed.",
  },
  {
    icon: CalendarCheck,
    title: "Verified Advisor Booking",
    desc: "Schedule a zero-spam consultation slot directly with a certified specialist when you're ready.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FFF8F0] text-abhaya-ink">
      {/* 1. HERO BAND WITH HANDS LINE-ART BACKGROUND */}
      <section className="relative overflow-hidden border-b border-abhaya-peach/50 bg-[#FFF5E8]">
        <img
          src="/images/bg-hands-lineart.jpg"
          alt="Hands protecting family"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
        />
        <div className="relative mx-auto max-w-5xl px-6 py-24 text-center sm:py-32">
          <div className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-abhaya-peach bg-white/95 px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-abhaya-maroon shadow-sm">
            <img src="/images/logo.png" alt="" className="h-4 w-4 object-contain" />
            AbhayaBhima • Transparent Digital Insurance Advisory
          </div>
          <h1 className="mx-auto max-w-3xl text-4xl font-extrabold leading-tight tracking-tight text-abhaya-maroon sm:text-6xl">
            Protect What Matters Most with{" "}
            <span className="text-abhaya-orange">Clarity & Confidence</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base font-medium text-abhaya-ink/85 sm:text-lg">
            One unified, jargon-free platform to calculate your real coverage gap, compare
            standardized life insurance plans, and book verified advisor support.
          </p>

          {/* Strictly 2 functional buttons */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/auth?mode=login"
              className="rounded-full bg-abhaya-maroon px-10 py-3.5 text-sm font-extrabold text-white shadow-lg transition hover:bg-abhaya-orange"
            >
              Login
            </Link>
            <Link
              to="/auth?mode=signup"
              className="rounded-full border-2 border-abhaya-maroon bg-white px-10 py-3.5 text-sm font-extrabold text-abhaya-maroon shadow-sm transition hover:bg-abhaya-cream"
            >
              Sign Up
            </Link>
          </div>
        </div>
      </section>

      {/* 2. SCROLLING FEATURE MARQUEE BAR */}
      <div className="overflow-hidden border-y border-abhaya-peach/50 bg-abhaya-orange py-3.5 text-white shadow-inner">
        <div className="animate-marquee flex items-center gap-10">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
            <span
              key={idx}
              className="inline-flex shrink-0 items-center gap-2 text-sm font-extrabold uppercase tracking-wide"
            >
              <CheckCircle2 className="h-4 w-4 text-abhaya-cream" />
              {item}
            </span>
          ))}
        </div>
      </div>

      {/* 3. HOW IT WORKS (4-STAGE JOURNEY) */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="mb-12 text-center">
          <span className="abhaya-badge mb-3">Simple 4-Step Flow</span>
          <h2 className="text-3xl font-extrabold text-abhaya-maroon sm:text-4xl">
            How AbhayaBhima Works
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-abhaya-ink/75">
            Sign in to explore plans immediately, or personalize your entire journey in minutes.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-4">
          {[
            { step: "01", title: "Sign In or Sign Up", desc: "Access the standardized catalogue with full privacy control." },
            { step: "02", title: "Quick Assessment", desc: "Share income, loans, savings, and family goals with consent." },
            { step: "03", title: "Compare Suggestions", desc: "View your HLV protection gap and matched policy shortlists." },
            { step: "04", title: "Consult an Advisor", desc: "Book a verified specialist slot for unbiased review." },
          ].map((s) => (
            <div key={s.step} className="abhaya-card relative overflow-hidden p-6">
              <span className="text-4xl font-black text-abhaya-peach/70">{s.step}</span>
              <h3 className="mt-2 text-lg font-extrabold text-abhaya-maroon">{s.title}</h3>
              <p className="mt-2 text-sm text-abhaya-ink/75">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ALL FEATURES GRID ON ORANGE BAND */}
      <section className="bg-abhaya-orange py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-extrabold sm:text-4xl">
              Everything You Need in One Platform
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-sm text-abhaya-cream">
              Built for transparency, accuracy, and everyday Indian families.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ALL_FEATURES.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl bg-white p-6 text-abhaya-ink shadow-md">
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-abhaya-cream text-abhaya-maroon">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-extrabold text-abhaya-maroon">{title}</h3>
                <p className="mt-2 text-sm text-abhaya-ink/75">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. DARK MAROON TRUST BAND WITH GLOWING FAMILY PHOTO */}
      <section className="relative overflow-hidden bg-abhaya-maroon py-20 text-white">
        <img
          src="/images/bg-family-glow.jpg"
          alt="Protected family"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <Award className="mx-auto mb-4 h-10 w-10 text-abhaya-peach" />
          <h2 className="text-3xl font-extrabold sm:text-4xl">
            No Dark Patterns. No Pressure. Just Clear Numbers.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-sm text-abhaya-cream/90">
            Your personal data is never sold or saved without explicit consent. Compare coverage
            honestly before making any commitment.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-6 text-sm font-bold text-abhaya-cream">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-abhaya-peach" /> Consent-First Saving
            </span>
            <span className="inline-flex items-center gap-2">
              <Scale className="h-4 w-4 text-abhaya-peach" /> Unbiased Comparison
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-abhaya-peach" /> Verified Advisors
            </span>
          </div>
        </div>
      </section>

      {/* 6. BIMA-SUGAM-STYLE FOOTER (Re-branded to AbhayaBhima) */}
      <footer className="border-t-4 border-abhaya-orange bg-[#FFF5E8] text-abhaya-ink">
        <div className="mx-auto max-w-6xl px-6 py-14">
          {/* Top Brand Row */}
          <div className="mb-10 flex flex-wrap items-center justify-between gap-6 border-b border-abhaya-peach/60 pb-8">
            <div className="flex items-center gap-3">
              <img src="/images/logo.png" alt="AbhayaBhima" className="h-11 w-auto object-contain" />
              <div>
                <p className="text-2xl font-extrabold text-abhaya-maroon">
                  Abhaya<span className="text-abhaya-orange">Bhima</span>
                </p>
                <p className="text-xs font-semibold text-abhaya-ink/60">Insurance for All</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <span className="rounded-full border border-abhaya-peach bg-white px-4 py-2 text-xs font-bold text-abhaya-maroon shadow-sm">
                Backed by Transparent Advisory Standards
              </span>
              <span className="rounded-full border border-abhaya-maroon bg-abhaya-maroon px-4 py-2 text-xs font-bold text-white shadow-sm">
                Consent-First Security
              </span>
            </div>
          </div>

          {/* 4-Column Links Grid */}
          <div className="grid gap-8 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <h4 className="mb-4 text-base font-extrabold text-abhaya-maroon">About Us</h4>
              <ul className="space-y-2.5 text-abhaya-ink/75">
                <li>About AbhayaBhima</li>
                <li>Vision, Mission & Values</li>
                <li>Advisory Principles</li>
                <li>Risk Management</li>
                <li>Committees</li>
                <li>Technical Advisory</li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-base font-extrabold text-abhaya-maroon">Media</h4>
              <ul className="space-y-2.5 text-abhaya-ink/75">
                <li>Walkthrough Videos</li>
                <li>Frequently Asked Questions</li>
                <li>Regulatory Guidelines</li>
                <li>Press Releases</li>
                <li>Latest Circulars</li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-base font-extrabold text-abhaya-maroon">Quick Links</h4>
              <ul className="space-y-2.5 text-abhaya-ink/75">
                <li>Bima Bharosa</li>
                <li>Bima Vahan</li>
                <li>Terms and Conditions</li>
                <li>Privacy Policy</li>
                <li>Privacy Notice</li>
                <li>WhistleBlower Policy</li>
              </ul>
            </div>

            <div>
              <h4 className="mb-4 text-base font-extrabold text-abhaya-maroon">Head Office</h4>
              <p className="leading-relaxed text-abhaya-ink/75">
                Unit No. 602, 6th Floor, Tower B, Prima Bay, Gate No. 5, TC-II, Saki Vihar Road,
                Powai, Mumbai - 400072
              </p>
            </div>
          </div>

          {/* Bottom Copyright Row */}
          <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-abhaya-peach/60 pt-6 text-xs font-semibold text-abhaya-ink/65">
            <p>© 2025-2026 AbhayaBhima. All Rights Reserved.</p>
            <p>Last Updated: 17th December 2026</p>
          </div>
        </div>
      </footer>
    </div>
  );
}