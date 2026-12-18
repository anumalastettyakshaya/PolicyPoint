import React, { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import {
  ArrowLeft,
  ArrowRight,
  Sparkles,
  BookOpen,
  BarChart3,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";

const STORAGE_KEY = "abhaya_assessment_form";

const formatINR = (val) => {
  if (!val && val !== 0) return "—";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(val));
};

export default function RecommendationsPage() {
  const [mode, setMode] = useState("beginner");
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  const form = useMemo(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  }, []);

  const userAge = Number(form.age) || 0;
  const userIncome = Number(form.annualIncome) || 0;

  useEffect(() => {
    let mounted = true;
    async function loadProducts() {
      setLoading(true);
      setErrorMsg("");
      const { data, error } = await supabase.from("products").select("*");
      if (!mounted) return;
      if (error) {
        setErrorMsg(error.message || "Could not load plans from Supabase.");
      } else {
        setProducts(data || []);
      }
      setLoading(false);
    }
    loadProducts();
    return () => {
      mounted = false;
    };
  }, []);

  // Temporary frontend scoring until Member C connects her real recommendation engine API
  const rankedPlans = useMemo(() => {
    return products
      .map((p) => {
        const minAge = Number(p.min_entry_age ?? p.min_age) || 18;
        const maxAge = Number(p.max_entry_age ?? p.max_age) || 65;
        const type = String(p.product_type || p.category || p.type || "").toLowerCase();

        let score = 72;
        if (userAge > 0 && userAge >= minAge && userAge <= maxAge) score += 16;
        if (userIncome > 0 && type.includes("term")) score += 8;
        if (type.includes("whole") || type.includes("endowment")) score += 4;
        score = Math.min(98, score);

        return {
          ...p,
          id: p.product_id || p.id,
          name: p.product_name || p.name || "Unnamed Plan",
          type: p.product_type || p.category || p.type || "Life Insurance",
          matchPct: score,
          eligible: userAge === 0 || (userAge >= minAge && userAge <= maxAge),
          minAge,
          maxAge,
          minTerm: p.min_policy_term ?? p.min_tenure ?? "—",
          maxTerm: p.max_policy_term ?? p.max_tenure ?? "—",
          minCover: p.min_sum_assured ?? p.min_cover,
          maxCover: p.max_sum_assured ?? p.max_cover,
        };
      })
      .sort((a, b) => b.matchPct - a.matchPct);
  }, [products, userAge, userIncome]);

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          to="/coverage"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Coverage Analysis
        </Link>

        {/* Banner */}
        <div className="rounded-3xl bg-abhaya-maroon p-8 text-white shadow-md">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
            <Sparkles className="h-3.5 w-3.5" /> Personalized Suggestions
          </span>
          <h1 className="mt-2 text-3xl font-extrabold">Suggested Plans for You</h1>
          <p className="mt-1 text-sm text-abhaya-cream/90">
            Compare match scores visually at a glance, then click any plan for full charts and life-event customization.
          </p>
        </div>

        {/* TOP BAR CHART COMPARING ALL MATCHES */}
        {!loading && !errorMsg && rankedPlans.length > 0 && (
          <div className="mt-8 rounded-3xl border border-abhaya-peach/60 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="flex items-center gap-2 text-base font-extrabold text-abhaya-maroon">
                  <BarChart3 className="h-5 w-5 text-abhaya-orange" /> Match Score Comparison
                </h2>
                <p className="text-xs text-abhaya-ink/65">
                  Side-by-side comparison of all suggested plans ranked by profile match %.
                </p>
              </div>
              <span className="rounded-full bg-abhaya-cream/70 px-3 py-1 text-[11px] font-bold text-abhaya-maroon">
                Top {Math.min(rankedPlans.length, 8)} Plans Shown
              </span>
            </div>

            <div className="space-y-3.5">
              {rankedPlans.slice(0, 8).map((plan, idx) => (
                <div key={plan.id} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                  <div className="sm:col-span-4">
                    <Link
                      to={`/plans/${plan.id}`}
                      className="truncate text-xs font-extrabold text-abhaya-maroon hover:text-abhaya-orange hover:underline"
                    >
                      {plan.name}
                    </Link>
                    <p className="text-[10px] font-semibold text-abhaya-ink/50">{plan.type}</p>
                  </div>
                  <div className="sm:col-span-7">
                    <div className="h-4 w-full overflow-hidden rounded-full bg-abhaya-cream/70">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          idx < 3 ? "bg-abhaya-orange" : "bg-abhaya-maroon/80"
                        }`}
                        style={{ width: `${plan.matchPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="text-right text-xs font-extrabold text-abhaya-maroon sm:col-span-1">
                    {plan.matchPct}%
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Mode Toggle */}
        <div className="mt-8 mb-6 flex w-fit items-center gap-1 rounded-full border border-abhaya-peach bg-white p-1.5 shadow-sm">
          <button
            type="button"
            onClick={() => setMode("beginner")}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
              mode === "beginner"
                ? "bg-abhaya-maroon text-white shadow-sm"
                : "text-abhaya-maroon hover:bg-abhaya-cream/50"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" /> Beginner View
          </button>
          <button
            type="button"
            onClick={() => setMode("experienced")}
            className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-bold transition ${
              mode === "experienced"
                ? "bg-abhaya-orange text-white shadow-sm"
                : "text-abhaya-maroon hover:bg-abhaya-cream/50"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Experienced View
          </button>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            Loading official plans from Supabase...
          </div>
        ) : errorMsg ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
            {errorMsg}
          </div>
        ) : rankedPlans.length === 0 ? (
          <div className="rounded-2xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            No plans found in the Supabase products table.
          </div>
        ) : mode === "beginner" ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rankedPlans.map((plan) => (
              <div key={plan.id} className="abhaya-card flex flex-col justify-between p-6">
                <div>
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="abhaya-badge">{plan.type}</span>
                    <span className="rounded-full bg-abhaya-cream px-2.5 py-0.5 text-xs font-extrabold text-abhaya-maroon">
                      {plan.matchPct}% Match
                    </span>
                  </div>

                  <Link
                    to={`/plans/${plan.id}`}
                    className="group inline-flex items-center gap-1.5 text-lg font-extrabold text-abhaya-maroon underline-offset-4 hover:text-abhaya-orange hover:underline"
                  >
                    {plan.name}
                    <ExternalLink className="h-3.5 w-3.5 opacity-60 group-hover:opacity-100" />
                  </Link>

                  <p className="mt-2 text-sm leading-6 text-abhaya-ink/75">
                    {plan.summary ||
                      plan.description ||
                      plan.death_benefit_summary ||
                      "Designed to provide reliable financial protection for your family."}
                  </p>

                  <div className="mt-4 rounded-xl bg-[#FFF9F2] p-3 text-xs text-abhaya-ink/80">
                    <p className="flex items-center gap-1.5 font-bold text-abhaya-maroon">
                      <ShieldCheck className="h-3.5 w-3.5 text-abhaya-orange" />
                      Why it matches you
                    </p>
                    <p className="mt-1">
                      {plan.eligible
                        ? `Eligible for your age profile (${plan.minAge}–${plan.maxAge} yrs) with flexible term options (${plan.minTerm}–${plan.maxTerm} yrs).`
                        : `Standard entry age is ${plan.minAge}–${plan.maxAge} yrs.`}
                    </p>
                  </div>
                </div>

                <Link
                  to={`/plans/${plan.id}`}
                  className="abhaya-btn-primary mt-5 inline-flex w-full items-center justify-center gap-2"
                >
                  Open Plan & Charts <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-abhaya-peach/60 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-abhaya-maroon text-xs uppercase tracking-wider text-white">
                <tr>
                  <th className="px-4 py-3.5">Plan Name</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5 text-center">Match %</th>
                  <th className="px-4 py-3.5">Entry Age</th>
                  <th className="px-4 py-3.5">Policy Term</th>
                  <th className="px-4 py-3.5">Sum Assured Range</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-abhaya-cream text-abhaya-ink/85">
                {rankedPlans.map((plan) => (
                  <tr key={plan.id} className="transition hover:bg-[#FFF9F2]">
                    <td className="px-4 py-3.5">
                      <Link
                        to={`/plans/${plan.id}`}
                        className="font-extrabold text-abhaya-maroon underline-offset-4 hover:text-abhaya-orange hover:underline"
                      >
                        {plan.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold">{plan.type}</td>
                    <td className="px-4 py-3.5 text-center">
                      <span className="rounded-full bg-abhaya-cream px-2.5 py-0.5 text-xs font-extrabold text-abhaya-maroon">
                        {plan.matchPct}%
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {plan.minAge}–{plan.maxAge} yrs
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {plan.minTerm}–{plan.maxTerm} yrs
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      {formatINR(plan.minCover)} – {formatINR(plan.maxCover)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        to={`/plans/${plan.id}`}
                        className="inline-flex items-center gap-1 rounded-full bg-abhaya-orange px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-abhaya-maroon"
                      >
                        Details <ArrowRight className="h-3 w-3" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}