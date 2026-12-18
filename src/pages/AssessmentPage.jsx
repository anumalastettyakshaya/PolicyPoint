import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, ArrowRight, AlertCircle } from "lucide-react";

const STORAGE_KEY = "abhaya_assessment_form";

const EMPTY_FORM = {
  age: "",
  dependants: "",
  annualIncome: "",
  monthlyExpenses: "",
  existingCover: "",
  outstandingLoans: "",
  usableSavings: "",
  desiredTenure: "",
  affordableMonthlyPremium: "",
  gender: "",
  paymentFrequency: "Annual",
  isSmoker: false,
  goals: [{ name: "", targetYear: "", estimatedAmount: "" }],
};

const REQUIRED_FIELDS = [
  { key: "age", label: "Age (Years)", placeholder: "e.g. 30" },
  { key: "dependants", label: "Number of Dependants", placeholder: "e.g. 2" },
  { key: "annualIncome", label: "Annual Income (₹)", placeholder: "e.g. 1200000" },
  { key: "monthlyExpenses", label: "Monthly Expenses (₹)", placeholder: "e.g. 45000" },
  { key: "existingCover", label: "Existing Life Cover (₹)", placeholder: "e.g. 2500000" },
  { key: "outstandingLoans", label: "Outstanding Loans (₹)", placeholder: "e.g. 3500000" },
  { key: "usableSavings", label: "Usable Savings (₹)", placeholder: "e.g. 800000" },
  { key: "desiredTenure", label: "Desired Tenure (Years)", placeholder: "e.g. 20" },
  { key: "affordableMonthlyPremium", label: "Affordable Monthly Premium (₹)", placeholder: "e.g. 2500" },
];

export default function AssessmentPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : EMPTY_FORM;
    } catch {
      return EMPTY_FORM;
    }
  });

  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(form));
  }, [form]);

  const handleChange = (field, value) => {
    if (value !== "" && !/^\d*\.?\d*$/.test(value)) return;
    setForm((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field as soon as user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: false }));
      setFormError("");
    }
  };

  const handleGoalChange = (index, field, value) => {
    const updated = [...form.goals];
    updated[index] = { ...updated[index], [field]: value };
    setForm((prev) => ({ ...prev, goals: updated }));
  };

  const addGoal = () => {
    setForm((prev) => ({
      ...prev,
      goals: [...prev.goals, { name: "", targetYear: "", estimatedAmount: "" }],
    }));
  };

  const removeGoal = (index) => {
    setForm((prev) => ({
      ...prev,
      goals: prev.goals.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();

    // Check every required financial profile field
    const newErrors = {};
    const missingLabels = [];

    REQUIRED_FIELDS.forEach(({ key, label }) => {
      if (String(form[key] ?? "").trim() === "") {
        newErrors[key] = true;
        missingLabels.push(label);
      }
    });

    if (missingLabels.length > 0) {
      setErrors(newErrors);
      setFormError(
        `Please enter your details first before calculating your coverage gap. Missing: ${missingLabels.join(", ")}.`
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setErrors({});
    setFormError("");
    navigate("/coverage");
  };

  return (
    <div className="min-h-screen bg-[#FFF8F0] px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <div className="overflow-hidden rounded-3xl border border-abhaya-peach/60 bg-white shadow-md">
          <div className="bg-abhaya-maroon p-8 text-white">
            <h1 className="text-3xl font-extrabold">Tell Us About Your Family & Goals</h1>
            <p className="mt-1 text-sm text-abhaya-cream/90">
              All fields in your financial profile are required to calculate your exact coverage gap.
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-8 p-8">
            {/* Validation Error Banner */}
            {formError && (
              <div className="flex items-start gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-sm font-semibold text-red-700">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <span>{formError}</span>
              </div>
            )}

            {/* Personal & Financial Profile */}
            <div>
              <h2 className="mb-4 text-sm font-extrabold uppercase tracking-wider text-abhaya-maroon">
                1. Your Financial Profile <span className="text-red-600">*</span>
              </h2>
              <div className="grid gap-5 sm:grid-cols-3">
                {REQUIRED_FIELDS.map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <label className="mb-1.5 block text-xs font-bold uppercase text-abhaya-maroon">
                      {label} <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={form[key]}
                      onChange={(e) => handleChange(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm text-abhaya-ink placeholder:text-abhaya-ink/40 focus:outline-none ${
                        errors[key]
                          ? "border-red-500 bg-red-50/40 focus:border-red-600"
                          : "border-abhaya-peach bg-[#FFF9F2] focus:border-abhaya-orange"
                      }`}
                    />
                    {errors[key] && (
                      <p className="mt-1 text-[11px] font-bold text-red-600">Required</p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Life Goals Section */}
            <div className="rounded-2xl border border-abhaya-peach/60 bg-[#FFF9F2] p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-extrabold uppercase tracking-wider text-abhaya-maroon">
                    2. Future Life Goals (Optional)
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

            <div className="flex justify-end">
              <button
                type="submit"
                className="abhaya-btn-primary inline-flex items-center gap-2 px-8 py-3.5"
              >
                Calculate Coverage Gap <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}