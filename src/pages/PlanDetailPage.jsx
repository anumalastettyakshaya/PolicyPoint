import React, { useState, useEffect } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import {
  ArrowLeft,
  CalendarCheck,
  ShieldCheck,
  CheckCircle2,
  BookOpen,
  AlertCircle,
} from "lucide-react";

const LIFE_EVENTS = [
  { id: "marriage", label: "Marriage", desc: "New financial responsibilities and spouse dependency.", extraLakhs: 25 },
  { id: "child", label: "Having a Child", desc: "Increased expenses and long-term financial responsibilities.", extraLakhs: 50 },
  { id: "house", label: "Buying a House (Home Loan)", desc: "Additional loan liability that needs protection.", extraLakhs: 75 },
  { id: "salary_up", label: "Salary Increase", desc: "Higher income and lifestyle requiring more cover.", extraLakhs: 40 },
  { id: "salary_down", label: "Salary Decrease", desc: "Lower income — keep premiums lean and affordable.", extraLakhs: -20 },
  { id: "retirement", label: "Retirement", desc: "Reduced regular income and changing responsibilities.", extraLakhs: -35 },
];

export default function PlanDetailPage() {
  const { productId } = useParams();
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [baseCover, setBaseCover] = useState(100);
  const [tenure, setTenure] = useState(20);
  const [selectedEvents, setSelectedEvents] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadPlan() {
      setLoading(true);
      const { data } = await supabase
        .from("products")
        .select("*")
        .or(`product_id.eq.${productId},id.eq.${productId}`)
        .limit(1)
        .maybeSingle();

      if (mounted) {
        setPlan(data || null);
        setLoading(false);
      }
    }
    loadPlan();
    return () => {
      mounted = false;
    };
  }, [productId]);

  const toggleEvent = (id) => {
    setSelectedEvents((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const eventAdjustment = selectedEvents.reduce((sum, id) => {
    const found = LIFE_EVENTS.find((e) => e.id === id);
    return sum + (found ? found.extraLakhs : 0);
  }, 0);

  const adjustedCover = Math.max(25, baseCover + eventAdjustment);
  const maxBar = Math.max(baseCover, adjustedCover, 150);

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          to="/explore"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-bold text-abhaya-maroon hover:text-abhaya-orange"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Plans
        </Link>

        {loading ? (
          <div className="rounded-3xl border border-abhaya-peach/60 bg-white p-12 text-center text-sm text-abhaya-ink/70">
            Loading plan details from Supabase...
          </div>
        ) : (
          <div className="overflow-hidden rounded-3xl border border-abhaya-peach/60 bg-white shadow-md">
            {/* Header */}
            <div className="bg-abhaya-maroon p-8 text-white">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-abhaya-peach">
                <ShieldCheck className="h-3.5 w-3.5" />{" "}
                {plan?.product_type || plan?.category || "Life Insurance"} • ID: {productId}
              </span>
              <h1 className="mt-2 text-3xl font-extrabold">
                {plan?.product_name || plan?.name || `Plan ${productId}`}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-abhaya-cream/90">
                {plan?.summary ||
                  plan?.description ||
                  "Beginner-friendly overview: understand what this policy covers, who it suits best, and how your needs change with life events."}
              </p>
            </div>

            <div className="space-y-8 p-8">
              {/* Full Beginner Explanation Box */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="rounded-2xl border border-abhaya-peach/60 bg-[#FFF9F2] p-5">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-abhaya-maroon">
                    <BookOpen className="h-4 w-4 text-abhaya-orange" /> How This Plan Works (Simple Explanation)
                  </h2>
                  <p className="text-sm leading-6 text-abhaya-ink/80">
                    {plan?.death_benefit_summary ||
                      plan?.key_features ||
                      "You pay a regular premium for the chosen policy term. If anything happens to you during the term, the insurer pays the Sum Assured (cover amount) to your nominee so your family's income, loans, and daily expenses stay protected."}
                  </p>
                </div>

                <div className="rounded-2xl border border-abhaya-peach/60 bg-[#FFF9F2] p-5">
                  <h2 className="mb-2 flex items-center gap-2 text-sm font-extrabold text-abhaya-maroon">
                    <AlertCircle className="h-4 w-4 text-abhaya-orange" /> Things to Keep in Mind
                  </h2>
                  <ul className="space-y-1.5 text-sm text-abhaya-ink/80">
                    <li>• <strong>Entry Age:</strong> {plan?.min_entry_age ?? "18"} – {plan?.max_entry_age ?? "65"} years</li>
                    <li>• <strong>Policy Term:</strong> {plan?.min_policy_term ?? "10"} – {plan?.max_policy_term ?? "40"} years</li>
                    <li>• <strong>Payment Mode:</strong> {plan?.payment_frequency || "Annual / Monthly options"}</li>
                    <li>• <strong>Exclusions:</strong> Standard waiting period and policy terms apply.</li>
                  </ul>
                </div>
              </div>

              {/* Visual Comparison Chart */}
              <div className="rounded-2xl border border-abhaya-peach/60 bg-abhaya-cream/30 p-6">
                <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wide text-abhaya-maroon">
                  Cover Comparison Chart (Now vs. Selected Life Events)
                </h2>
                <div className="space-y-4">
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold text-abhaya-ink/80">
                      <span>Base Cover (Right Now)</span>
                      <span>₹{baseCover} Lakhs</span>
                    </div>
                    <div className="h-5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-abhaya-maroon transition-all duration-300"
                        style={{ width: `${Math.min(100, (baseCover / maxBar) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs font-bold text-abhaya-orange">
                      <span>Adjusted Cover (With Selected Life Events)</span>
                      <span>₹{adjustedCover} Lakhs</span>
                    </div>
                    <div className="h-5 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-abhaya-orange transition-all duration-300"
                        style={{ width: `${Math.min(100, (adjustedCover / maxBar) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive Sliders */}
              <div className="grid gap-6 md:grid-cols-2">
                <div>
                  <div className="mb-2 flex justify-between text-sm font-bold text-abhaya-maroon">
                    <span>Base Sum Assured</span>
                    <span>₹{baseCover} Lakhs</span>
                  </div>
                  <input
                    type="range"
                    min="25"
                    max="300"
                    step="25"
                    value={baseCover}
                    onChange={(e) => setBaseCover(Number(e.target.value))}
                    className="w-full accent-abhaya-orange"
                  />
                </div>
                <div>
                  <div className="mb-2 flex justify-between text-sm font-bold text-abhaya-maroon">
                    <span>Policy Tenure</span>
                    <span>{tenure} Years</span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="40"
                    step="5"
                    value={tenure}
                    onChange={(e) => setTenure(Number(e.target.value))}
                    className="w-full accent-abhaya-maroon"
                  />
                </div>
              </div>

              {/* Life-Event Constraints */}
              <div>
                <h2 className="mb-3 text-base font-extrabold text-abhaya-maroon">
                  Personalize Based on Life Events
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {LIFE_EVENTS.map((ev) => {
                    const active = selectedEvents.includes(ev.id);
                    return (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => toggleEvent(ev.id)}
                        className={`flex items-start gap-3 rounded-2xl border p-4 text-left transition ${
                          active
                            ? "border-abhaya-orange bg-abhaya-cream/70 shadow-sm"
                            : "border-abhaya-peach/60 bg-white hover:bg-[#FFF9F2]"
                        }`}
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-5 w-5 shrink-0 ${
                            active ? "text-abhaya-orange" : "text-abhaya-peach"
                          }`}
                        />
                        <div>
                          <p className="text-sm font-extrabold text-abhaya-maroon">
                            {ev.label}{" "}
                            <span className="text-xs font-bold text-abhaya-orange">
                              ({ev.extraLakhs > 0 ? `+₹${ev.extraLakhs}L` : `₹${ev.extraLakhs}L`})
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-abhaya-ink/70">{ev.desc}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Bottom CTA */}
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-abhaya-cream/60 p-6">
                <div>
                  <p className="text-xs font-bold uppercase text-abhaya-maroon">
                    Ready to discuss this plan?
                  </p>
                  <p className="text-sm text-abhaya-ink/80">
                    Adjusted Cover: <strong>₹{adjustedCover} Lakhs</strong> • Term:{" "}
                    <strong>{tenure} Years</strong>
                  </p>
                </div>
                <Link
                  to="/advisors"
                  className="abhaya-btn-primary inline-flex items-center gap-2 px-8 py-3.5"
                >
                  <CalendarCheck className="h-4 w-4" /> Book Advisor
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}