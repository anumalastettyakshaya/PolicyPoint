import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Calculator,
  Sparkles,
  Layers,
  MessageSquareHeart,
  FileSearch,
  CalendarCheck,
  ShieldAlert,
  IdCard,
  Scale,
  CalendarClock,
} from "lucide-react";

const MARQUEE_ITEMS = [
  "Intelligent Insurance Needs Finder (HLV + Needs Approach)",
  "Personalized Plan Recommendations",
  "Beginner & Experienced Modes",
  "AI-Powered Plan-Aware Chatbot",
  "Claims Trust & Stress Test",
  "Protection Passport Profile",
  "Cover Rent-or-Buy Calculator",
  "Life Stage Cover Calendar",
  "Verified Advisor Booking",
];

const CORE_FEATURES = [
  {
    icon: Calculator,
    tag: "Core Feature 01",
    title: "Intelligent Insurance Needs Finder",
    description:
      "Calculates required coverage using HLV and Needs Approach, identifying the customer's estimated protection gap.",
  },
  {
    icon: Sparkles,
    tag: "Core Feature 02",
    title: "Personalized Plan Recommendations",
    description:
      "Matches customer profiles with suitable products based on financial needs, eligibility, coverage and affordability.",
  },
  {
    icon: Layers,
    tag: "Core Feature 03",
    title: "Beginner & Experienced Modes",
    description:
      "Offers simple explanations for beginners and concise comparisons and visual insights for experienced users.",
  },
  {
    icon: MessageSquareHeart,
    tag: "Core Feature 04",
    title: "AI-Powered Assistance",
    description:
      "A plan-aware chatbot helps users understand insurance products, terms, benefits and exclusions.",
  },
  {
    icon: FileSearch,
    tag: "Core Feature 05",
    title: "Claims Trust Test",
    description:
      "Uses document text extraction to identify possible mismatches between entered information and policy documents.",
  },
  {
    icon: CalendarCheck,
    tag: "Core Feature 06",
    title: "Advisor Booking & Customer Feedback",
    description:
      "Enables users to book consultations with advisors and explore customer reviews.",
  },
];

const USPS = [
  {
    icon: ShieldAlert,
    number: "01",
    title: "Claim Stress Test",
    description:
      "Checks whether a policyholder's nominee is prepared for the claim process by identifying missing documents, incorrect or mismatched details, and outdated information before settlement.",
  },
  {
    icon: IdCard,
    number: "02",
    title: "Protection Passport",
    description:
      "A clean, unified profile tab that keeps your financial profile, coverage history, and preferences organized in one place.",
  },
  {
    icon: Scale,
    number: "03",
    title: "Cover Rent-or-Buy Calculator",
    description:
      "Helps users understand how much life cover they actually need based on income, family responsibilities, loans and affordability — showing the real risk of being underinsured.",
  },
  {
    icon: CalendarClock,
    number: "04",
    title: "Personalized Life Stage Cover Calendar",
    description:
      "A graphical timeline where users add milestones — marriage, children, home purchase, loans, salary hikes, career changes and retirement — dynamically adjusting required cover over time.",
  },
];

const CHALLENGES = [
  "Lack of awareness about actual life coverage needed",
  "Complex HLV and Needs Approach calculations",
  "Information overload comparing premiums, benefits & exclusions",
  "Generic recommendations ignoring income & liabilities",
  "Limited guidance on policy terminology",
  "Lack of transparency in recommendations & conditions",
];

const IMPACT = [
  {
    title: "Customers",
    text: "Understand how much cover they actually need, and why, before they buy — reducing both under-insurance and over-buying.",
  },
  {
    title: "Advisors",
    text: "Start each conversation with a transparent, pre-computed case instead of doing the maths by hand.",
  },
  {
    title: "Insurers",
    text: "Get better-matched customers, fewer mis-selling complaints, and a trust advantage from transparency.",
  },
  {
    title: "Scalability",
    text: "Data-driven rules let new products or rate tables be added without rewriting core logic.",
  },
];

const FUTURE_SCOPE = [
  "Health underwriting with BMI & condition loadings",
  "Tax-benefit calculations & surrender values",
  "Live insurer APIs & expanded product catalogue",
  "Policy tracking & periodic life-event review reminders",
  "Auto-filling profiles from financial data with consent",
  "Joint family & multi-life planning",
  "Voice & regional-language advisor handoff support",
  "Scoring tuned continuously from real outcomes",
];

function SectionHeading({ eyebrow, title, description, light = false }) {
  return (
    <div className="mx-auto mb-12 max-w-3xl text-center">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.22em] text-abhaya-orange">
        {eyebrow}
      </p>
      <h2
        className={`text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl ${
          light ? "text-white" : "text-abhaya-ink"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-base leading-7 ${
            light ? "text-white/75" : "text-abhaya-ink/70"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="w-full min-w-full overflow-x-hidden bg-abhaya-cream/40 text-abhaya-ink">
      {/* 1. HERO BAND (Full-width + bg-hands-lineart.jpeg) */}
      <section className="relative isolate w-full overflow-hidden bg-[#FFF5E8]">
        <img
          src="/images/bg-hands-lineart.jpeg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-100"
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-[#FFF5E8]/95 via-[#FFF5E8]/85 to-[#FFF5E8]/60" />

        <div className="mx-auto flex min-h-[85vh] max-w-6xl flex-col items-center justify-center px-5 py-24 text-center sm:px-8">

          <h1 className="mx-auto max-w-4xl text-6xl font-black leading-[1.11] tracking-tight text-abhaya-maroon sm:text-6xl">
            Get the Best {" "} 
            <span className="text-abhaya-orange">Personalized</span> <br></br>
            Plan in Seconds
          </h1>

          <p className="mx-auto mt-6 max-w-4xl text-base font-medium leading-8 text-abhaya-ink/80 sm:text-lg">
            Understand your family's protection needs, explore plans that align with your goals, and make confident, informed life insurance decisions — all in one place.
          </p>
        </div>
      </section>

      {/* 2. SCROLLING MARQUEE BAR */}
      <div className="w-full overflow-hidden border-y border-abhaya-peach/50 bg-abhaya-orange py-3.5 text-white shadow-inner">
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

      {/* 3. PROBLEM STATEMENT & KEY CHALLENGES */}
      <section id="how-it-works" className="w-full bg-[#FFF5E8] px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="The Problem We Solve"
            title="Why Choosing Life Insurance Feels Confusing"
            description="Choosing the right life insurance policy is often confusing because customers struggle to understand their actual financial protection requirements and compare available products."
          />

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {CHALLENGES.map((item) => (
              <div
                key={item}
                className="flex items-start gap-3 rounded-2xl border border-abhaya-maroon/10 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-abhaya-orange" />
                <p className="text-sm font-semibold leading-6 text-abhaya-ink/80">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. CORE FEATURES (6 Cards with crisp icons) */}
      <section id="features" className="w-full bg-white px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Core Platform Features"
            title="Everything You Need to Make a More Informed Choice"
            description="Personalized calculations, explainable recommendations, and guided support in one unified flow."
          />

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {CORE_FEATURES.map(({ icon: Icon, tag, title, description }) => (
              <div
                key={title}
                className="group rounded-3xl border border-abhaya-maroon/10 bg-[#FFF8F0] p-7 transition duration-300 hover:-translate-y-2 hover:border-abhaya-orange/50 hover:bg-white hover:shadow-xl hover:shadow-abhaya-maroon/10"
              >
                <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-abhaya-maroon text-white shadow-md transition duration-300 group-hover:rotate-3 group-hover:bg-abhaya-orange">
                  <Icon className="h-7 w-7" />
                </div>
                <p className="mb-2 inline-flex rounded-full bg-abhaya-peach/70 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-abhaya-maroon">
                  {tag}
                </p>
                <h3 className="text-lg font-extrabold text-abhaya-maroon">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-abhaya-ink/70">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. 4 UNIQUE USPs (Full-width cream/peach band + crisp icons) */}
      <section className="w-full bg-[#FFF5E8] px-5 py-20 sm:px-8 lg:py-24">
        <div className="mx-auto max-w-7xl">
          <SectionHeading
            eyebrow="Our USP"
            title="Dynamic Protection That Evolves With Your Life"
            description="Four unique features designed to keep your insurance plan aligned with your life, income, and responsibilities."
          />

          <div className="grid gap-6 md:grid-cols-2">
            {USPS.map(({ icon: Icon, number, title, description }) => (
              <div
                key={title}
                className="group flex items-start gap-5 rounded-3xl border border-abhaya-peach/70 bg-white p-7 shadow-sm transition duration-300 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-abhaya-maroon/10"
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-abhaya-peach/60 text-abhaya-maroon transition duration-300 group-hover:bg-abhaya-maroon group-hover:text-white">
                  <Icon className="h-8 w-8" />
                </div>
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-abhaya-orange">
                    USP {number}
                  </span>
                  <h3 className="mt-1 text-xl font-extrabold text-abhaya-maroon">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-abhaya-ink/70">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. IMPACT & FUTURE SCOPE (Full-width + bg-family-glow.jpeg) */}
      <section
        id="why-us"
        className="relative isolate w-full overflow-hidden bg-abhaya-maroon"
      >
        <img
          src="/images/bg-family-glow.jpeg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 h-full w-full object-cover opacity-100"
        />
        <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-r from-abhaya-maroon/95 via-abhaya-maroon/90 to-abhaya-maroon/80" />

        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-24">
          <SectionHeading
            eyebrow="Why AbhayaBhima"
            title="Real Impact Across Every Stakeholder"
            light
          />

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {IMPACT.map(({ title, text }) => (
              <div
                key={title}
                className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-sm transition hover:-translate-y-1 hover:bg-white/15"
              >
                <h3 className="text-lg font-extrabold text-abhaya-peach">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-white/80">{text}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 rounded-3xl border border-white/15 bg-white/10 p-8 backdrop-blur-sm">
            <h3 className="mb-5 text-center text-xl font-extrabold text-white">
              Future Scope
            </h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {FUTURE_SCOPE.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 text-sm text-abhaya-cream/90"
                >
                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-abhaya-peach" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. DARK BROWN FOOTER */}
      <footer className="w-full bg-abhaya-ink px-5 py-12 text-white sm:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="grid gap-10 border-b border-white/10 pb-10 md:grid-cols-2">
            <div>
              <div className="flex items-center gap-3">
                <img
                  src="/images/logo.png"
                  alt="AbhayaBhima"
                  className="h-10 w-auto object-contain"
                />
                <div>
                  <h2 className="text-xl font-extrabold">AbhayaBhima</h2>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">
                    Life insurance clarity
                  </p>
                </div>
              </div>
              <p className="mt-5 max-w-md text-sm leading-7 text-white/60">
                Helping individuals and families understand their protection
                needs, explore life insurance options and make more informed
                decisions.
              </p>
            </div>

            <div className="md:justify-self-end">
              <h3 className="mb-4 text-sm font-extrabold text-white">
                Explore
              </h3>
              <div className="grid grid-cols-1 gap-x-10 gap-y-3 text-sm text-white/65">
                <a href="#how-it-works" className="transition hover:text-abhaya-peach">
                  How it works
                </a>
                <a href="#why-us" className="transition hover:text-abhaya-peach">
                  Why AbhayaBhima
                </a>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 pt-7 text-center text-xs text-white/45 sm:flex-row sm:text-left">
            <p>© 2026 AbhayaBhima. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}