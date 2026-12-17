import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import JourneyStepper from "../components/layout/JourneyStepper";
import { ShieldCheck, ArrowRight, Plus, Trash2 } from "lucide-react";

export default function AssessmentPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    age: 32,
    gender: "Male",
    smoker: false,
    annualIncome: 1200000,
    monthlyExpenses: 45000,
    dependantsCount: 2,
    existingLifeCover: 2500000,
    outstandingLoans: 3500000,
    usableSavings: 800000,
    desiredTenure: 20,
    affordableMonthlyPremium: 2500,
    paymentFrequency: "Annual",
    saveConsent: true,
    goals: [{ goalName: "Child Higher Education", targetAmount: 1500000, targetYears: 12 }],
  });

  const updateField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const addGoal = () =>
    setForm((prev) => ({
      ...prev,
      goals: [...prev.goals, { goalName: "", targetAmount: 500000, targetYears: 10 }],
    }));

  const removeGoal = (idx) =>
    setForm((prev) => ({ ...prev, goals: prev.goals.filter((_, i) => i !== idx) }));

  const handleSubmit = (e) => {
    e.preventDefault();
    sessionStorage.setItem("abhaya_assessment", JSON.stringify(form));
    navigate("/coverage");
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <JourneyStepper currentStep={1} />

        <div className="overflow-hidden rounded-3xl border border-abhaya-peach/60 bg-white shadow-md">
          <div className="bg-abhaya-maroon px-8 py-6 text-white">
            <h1 className="text-2xl font-extrabold">Tell Us About Your Family & Goals</h1>
            <p className="mt-1 text-sm text-abhaya-cream/90">
              We use these numbers to calculate your exact Human Life Value and protection gap.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-8">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { label: "Age", key: "age", type: "number" },
                { label: "Dependants", key: "dependantsCount", type: "number" },
                { label: "Annual Income (₹)", key: "annualIncome", type: "number" },
                { label: "Monthly Expenses (₹)", key: "monthlyExpenses", type: "number" },
                { label: "Existing Life Cover (₹)", key: "existingLifeCover", type: "number" },
                { label: "Outstanding Loans (₹)", key: "outstandingLoans", type: "number" },
                { label: "Usable Savings (₹)", key: "usableSavings", type: "number" },
                { label: "Desired Tenure (Years)", key: "desiredTenure", type: "number" },
                { label: "Affordable Monthly Premium (₹)", key: "affordableMonthlyPremium", type: "number" },
              ].map(({ label, key, type }) => (
                <div key={key}>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                    {label}
                  </label>
                  <input
                    type={type}
                    required
                    value={form[key]}
                    onChange={(e) => updateField(key, Number(e.target.value))}
                    className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] px-3.5 py-2.5 text-sm text-abhaya-ink"
                  />
                </div>
              ))}
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                  Gender
                </label>
                <select
                  value={form.gender}
                  onChange={(e) => updateField("gender", e.target.value)}
                  className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] px-3.5 py-2.5 text-sm text-abhaya-ink"
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-abhaya-maroon">
                  Payment Frequency
                </label>
                <select
                  value={form.paymentFrequency}
                  onChange={(e) => updateField("paymentFrequency", e.target.value)}
                  className="w-full rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] px-3.5 py-2.5 text-sm text-abhaya-ink"
                >
                  <option>Annual</option>
                  <option>Semi-Annual</option>
                  <option>Quarterly</option>
                  <option>Monthly</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl border border-abhaya-peach/80 bg-[#FFF9F2] px-3.5 py-2.5 text-sm font-semibold text-abhaya-maroon">
                  <input
                    type="checkbox"
                    checked={form.smoker}
                    onChange={(e) => updateField("smoker", e.target.checked)}
                    className="h-4 w-4 accent-abhaya-orange"
                  />
                  Tobacco / Smoker
                </label>
              </div>
            </div>

            {/* Goals */}
            <div className="rounded-2xl border border-abhaya-peach/60 bg-abhaya-cream/30 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-abhaya-maroon">Life Goals</h2>
                <button
                  type="button"
                  onClick={addGoal}
                  className="inline-flex items-center gap-1 rounded-full bg-abhaya-orange px-3 py-1 text-xs font-bold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Goal
                </button>
              </div>
              <div className="space-y-3">
                {form.goals.map((g, idx) => (
                  <div key={idx} className="grid gap-3 sm:grid-cols-4">
                    <input
                      type="text"
                      placeholder="Goal name"
                      value={g.goalName}
                      onChange={(e) => {
                        const goals = [...form.goals];
                        goals[idx].goalName = e.target.value;
                        updateField("goals", goals);
                      }}
                      className="rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm sm:col-span-2"
                    />
                    <input
                      type="number"
                      placeholder="Amount (₹)"
                      value={g.targetAmount}
                      onChange={(e) => {
                        const goals = [...form.goals];
                        goals[idx].targetAmount = Number(e.target.value);
                        updateField("goals", goals);
                      }}
                      className="rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm"
                    />
                    <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="Years"
                        value={g.targetYears}
                        onChange={(e) => {
                          const goals = [...form.goals];
                          goals[idx].targetYears = Number(e.target.value);
                          updateField("goals", goals);
                        }}
                        className="w-full rounded-xl border border-abhaya-peach bg-white px-3 py-2 text-sm"
                      />
                      {form.goals.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeGoal(idx)}
                          className="rounded-xl border border-abhaya-peach bg-white px-2.5 text-abhaya-maroon hover:bg-abhaya-cream"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Consent */}
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-abhaya-peach bg-[#FFF5E8] p-4">
              <input
                type="checkbox"
                checked={form.saveConsent}
                onChange={(e) => updateField("saveConsent", e.target.checked)}
                className="mt-1 h-4 w-4 accent-abhaya-maroon"
              />
              <span className="text-xs text-abhaya-ink/80">
                <strong className="text-abhaya-maroon">Save my profile securely</strong> for future
                sessions. Uncheck to use these numbers once without saving them to the database.
              </span>
            </label>

            <div className="flex items-center justify-between pt-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-abhaya-ink/60">
                <ShieldCheck className="h-4 w-4 text-abhaya-orange" /> Consent-first calculation
              </span>
              <button type="submit" className="abhaya-btn-primary inline-flex items-center gap-2 px-8 py-3">
                Calculate My Coverage <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}