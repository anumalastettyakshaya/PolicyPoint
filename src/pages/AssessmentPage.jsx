import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ArrowRight, MessageSquare, ShieldCheck, AlertCircle, Sparkles } from "lucide-react";
import { useJourney } from "../context/JourneyContext";
import { evaluateWeb } from "../engine/webAdapter";

function formatInr(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return "₹0";
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export default function AssessmentPage() {
  const navigate = useNavigate();
  const resultsRef = useRef(null);
  const {
    assessmentForm: form,
    setAssessmentForm: setForm,
    evaluateAssessmentForm,
    calculationResult,
    recommendations,
    evaluationMeta,
    setChatbotOpen,
    autoScrollNonce,
  } = useJourney();

  const [submitting, setSubmitting] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);
  const [autoScrollNeeded, setAutoScrollNeeded] = useState(false);

  useEffect(() => {
    if (calculationResult) {
      setValidationErrors([]);
    }
  }, [calculationResult]);

  useEffect(() => {
    if ((autoScrollNeeded || autoScrollNonce > 0) && calculationResult && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      setAutoScrollNeeded(false);
    }
  }, [autoScrollNeeded, autoScrollNonce, calculationResult]);

  // Keep raw string so backspacing never injects an automatic "0"
  const handleChange = (field, value) => {
    if (field === "isSmoker") {
      if (value === "") {
        setForm((prev) => ({ ...prev, isSmoker: false, isSmokerConfirmed: false }));
        return;
      }
      const boolVal = value === true || value === "smoker";
      setForm((prev) => ({ ...prev, isSmoker: boolVal, isSmokerConfirmed: true }));
      return;
    }
    if (["gender", "paymentFrequency", "isSmokerConfirmed"].includes(field)) {
      setForm((prev) => ({ ...prev, [field]: value }));
      return;
    }
    if (value !== "" && !/^\d*\.?\d*$/.test(value)) return;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleGoalChange = (index, field, value) => {
    const updated = [...(form.goals ?? [])];
    updated[index] = { ...updated[index], [field]: value };
    setForm((prev) => ({ ...prev, goals: updated }));
  };

  const addGoal = () => {
    setForm((prev) => ({
      ...prev,
      goals: [...(prev.goals ?? []), { name: "", targetYear: "", estimatedAmount: "" }],
    }));
  };

  const removeGoal = (index) => {
    setForm((prev) => ({
      ...prev,
      goals: (prev.goals ?? []).filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationErrors([]);
    setSubmitting(true);
    try {
      const result = await evaluateAssessmentForm();
      if (!result?.valid) {
        setValidationErrors(result?.validation?.errors ?? [{ message: "Please review the highlighted fields before calculating." }]);
        return;
      }
      navigate("/coverage");
    } catch (err) {
      setValidationErrors([{ message: err?.message || "Unable to calculate coverage right now. Please try again." }]);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="overflow-hidden rounded-3xl border border-abhaya-peach/60 bg-white shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4 bg-abhaya-maroon p-8 text-white">
            <div>
              <h1 className="text-3xl font-extrabold">Tell Us About Your Family &amp; Goals</h1>
              <p className="mt-1 text-sm text-abhaya-cream/90">
                Enter your details manually or speak / type naturally with Ask Bimu to fill your form and calculate automatically.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setChatbotOpen?.(true)}
              className="inline-flex items-center gap-2 rounded-full border border-abhaya-peach bg-white px-4 py-2 text-xs font-extrabold text-abhaya-maroon shadow-sm transition hover:bg-abhaya-cream"
            >
              <MessageSquare className="h-4 w-4 text-abhaya-orange" />
              Fill with Ask Bimu (Type or Voice)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-8 p-8">
            {/* Personal & Financial Profile */}
            <div>
              <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-abhaya-maroon">
                1. Your Financial Profile
              </h2>
              <div className="grid gap-5 sm:grid-cols-3">
                {[
                  { key: "age", label: "Age (Years) *", placeholder: "e.g. 30" },
                  { key: "dependants", label: "Number of Dependants *", placeholder: "e.g. 2" },
                  { key: "annualIncome", label: "Annual Income (₹) *", placeholder: "e.g. 1200000" },
                  { key: "monthlyExpenses", label: "Monthly Expenses (₹) *", placeholder: "e.g. 45000" },
                  { key: "existingCover", label: "Existing Life Cover (₹)", placeholder: "e.g. 2500000" },
                  { key: "outstandingLoans", label: "Outstanding Loans (₹)", placeholder: "e.g. 3500000" },
                  { key: "usableSavings", label: "Usable Savings (₹)", placeholder: "e.g. 800000" },
                  { key: "desiredTenure", label: "Desired Tenure (Years)", placeholder: "e.g. 20" },
                  { key: "affordableMonthlyPremium", label: "Affordable Monthly Premium (₹)", placeholder: "e.g. 2500" },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label htmlFor={`assess-${key}`} className="mb-1.5 block text-xs font-bold uppercase text-abhaya-maroon">
                      {label}
                    </label>
                    <input
                      id={`assess-${key}`}
                      name={key}
                      type="text"
                      inputMode="numeric"
                      value={form[key] ?? ""}
                      onChange={(e) => handleChange(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-abhaya-ink placeholder:text-abhaya-ink/40 focus:outline-none ${
                        validationErrors.some((err) => err.field === key)
                          ? "border-red-500 bg-red-50/40 focus:border-red-600"
                          : "border-abhaya-peach bg-[#FFF9F2] focus:border-abhaya-orange"
                      }`}
                    />
                  </div>
                ))}

                <div>
                  <label htmlFor="assess-gender" className="mb-1.5 block text-xs font-bold uppercase text-abhaya-maroon">
                    Gender *
                  </label>
                  <select
                    id="assess-gender"
                    name="gender"
                    value={form.gender ?? ""}
                    onChange={(e) => handleChange("gender", e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-abhaya-ink focus:outline-none ${
                      validationErrors.some((err) => err.field === "gender")
                        ? "border-red-500 bg-red-50/40 focus:border-red-600"
                        : "border-abhaya-peach bg-[#FFF9F2] focus:border-abhaya-orange"
                    }`}
                  >
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="assess-paymentFrequency" className="mb-1.5 block text-xs font-bold uppercase text-abhaya-maroon">
                    Mode of Premium Payment
                  </label>
                  <select
                    id="assess-paymentFrequency"
                    name="paymentFrequency"
                    value={form.paymentFrequency ?? "Annual"}
                    onChange={(e) => handleChange("paymentFrequency", e.target.value)}
                    className="w-full rounded-xl border border-abhaya-peach bg-[#FFF9F2] px-3.5 py-2.5 text-sm text-abhaya-ink focus:border-abhaya-orange focus:outline-none"
                  >
                    <option value="Annual">Annual</option>
                    <option value="Half-Yearly">Half-Yearly</option>
                    <option value="Quarterly">Quarterly</option>
                    <option value="Monthly">Monthly</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="assess-isSmoker" className="mb-1.5 block text-xs font-bold uppercase text-abhaya-maroon">
                    Tobacco / Smoker Status
                  </label>
                  <select
                    id="assess-isSmoker"
                    name="isSmoker"
                    value={!form.isSmokerConfirmed ? "" : form.isSmoker ? "smoker" : "non_smoker"}
                    onChange={(e) => handleChange("isSmoker", e.target.value)}
                    className={`w-full rounded-xl border bg-[#FFF9F2] px-3.5 py-2.5 text-sm text-abhaya-ink focus:border-abhaya-orange focus:outline-none ${
                      validationErrors.some((err) => err.field === "isSmokerConfirmed")
                        ? "border-red-500 bg-red-50/40"
                        : "border-abhaya-peach"
                    }`}
                  >
                    <option value="">Select tobacco / smoking status</option>
                    <option value="non_smoker">Non-smoker</option>
                    <option value="smoker">Smoker / Tobacco user</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Life Goals Section with Clear Headings */}
            <div className="rounded-2xl border border-abhaya-peach/60 bg-[#FFF9F2] p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-abhaya-maroon">
                    2. Future Life Goals
                  </h2>
                  <p className="text-xs text-abhaya-ink/70">
                    Add major upcoming expenses you want your life cover to protect (education, marriage, home, retirement).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addGoal}
                  className="inline-flex items-center gap-1 rounded-full bg-abhaya-orange px-4 py-1.5 text-xs font-bold text-white transition hover:bg-abhaya-maroon"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Goal
                </button>
              </div>

              {/* Column Headings */}
              <div className="mb-2 hidden grid-cols-12 gap-3 px-1 text-[11px] font-extrabold uppercase tracking-wide text-abhaya-maroon sm:grid">
                <span className="col-span-5">Goal Name (What is it for?)</span>
                <span className="col-span-3">Target Year (When?)</span>
                <span className="col-span-3">Estimated Cost (₹)</span>
                <span className="col-span-1 text-center">Remove</span>
              </div>

              <div className="space-y-3">
                {form.goals.map((goal, idx) => (
                  <div key={idx} className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="mb-1 block text-[11px] font-bold text-abhaya-maroon sm:hidden">
                        Goal Name
                      </label>
                      <input
                        type="text"
                        value={goal.name}
                        onChange={(e) => handleGoalChange(idx, "name", e.target.value)}
                        placeholder="e.g. Child's College Education"
                        className="w-full rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-bold text-abhaya-maroon sm:hidden">
                        Target Year
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={goal.targetYear}
                        onChange={(e) => handleGoalChange(idx, "targetYear", e.target.value)}
                        placeholder="e.g. 2036"
                        className="w-full rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[11px] font-bold text-abhaya-maroon sm:hidden">
                        Estimated Cost (₹)
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={goal.estimatedAmount}
                        onChange={(e) => handleGoalChange(idx, "estimatedAmount", e.target.value)}
                        placeholder="e.g. 2000000"
                        className="w-full rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm"
                      />
                    </div>
                    <div className="flex justify-end sm:col-span-1 sm:justify-center">
                      <button
                        type="button"
                        onClick={() => removeGoal(idx)}
                        disabled={form.goals.length === 1}
                        className="rounded-lg p-2 text-abhaya-maroon/60 hover:bg-white hover:text-red-600 disabled:opacity-30"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {validationErrors.length > 0 && (
              <div
                role="alert"
                className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900"
              >
                <div className="mb-1 flex items-center gap-2 font-bold">
                  <AlertCircle className="h-4 w-4 text-red-700" />
                  Please fix these details before calculating:
                </div>
                <ul className="list-disc pl-5 text-xs space-y-1">
                  {validationErrors.map((err, i) => (
                    <li key={i}>{err.message || String(err)}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-abhaya-ink/70">
                * Required to run the official coverage &amp; product matching engine.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="abhaya-btn-primary inline-flex items-center gap-2 px-8 py-3.5 disabled:opacity-60"
              >
                {submitting ? "Calculating..." : "Recommend"}{" "}
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}