import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, ShieldAlert, ArrowRight, Info } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { authAdapter } from '../../services/authServiceAdapter';
import { engineAdapter } from '../../services/engineServiceAdapter';

export default function AssessmentForm() {
  const navigate = useNavigate();
  const {
    assessment,
    setAssessment,
    setCalculationResult,
    setRecommendations,
    explanationMode,
  } = useJourney();

  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  const updateField = (field, value) => {
    setAssessment((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const addGoal = () => {
    setAssessment((prev) => ({
      ...prev,
      goals: [...prev.goals, { goalName: '', targetAmount: '', targetYears: '' }],
    }));
  };

  const updateGoal = (idx, key, val) => {
    setAssessment((prev) => {
      const updated = [...prev.goals];
      updated[idx] = { ...updated[idx], [key]: val };
      return { ...prev, goals: updated };
    });
  };

  const removeGoal = (idx) => {
    setAssessment((prev) => ({
      ...prev,
      goals: prev.goals.filter((_, i) => i !== idx),
    }));
  };

  const validate = () => {
    const nextErrors = {};
    const age = Number(assessment.age);
    const income = Number(assessment.annualIncome);
    const expenses = Number(assessment.monthlyExpenses);
    const dependants = Number(assessment.dependantsCount);
    const existingCover = Number(assessment.existingLifeCover || 0);
    const loans = Number(assessment.outstandingLoans || 0);
    const savings = Number(assessment.usableSavings || 0);
    const tenure = Number(assessment.desiredTenure);
    const premiumBudget = Number(assessment.affordableMonthlyPremium);

    if (!assessment.age || Number.isNaN(age) || age < 18 || age > 75) {
      nextErrors.age = 'Enter a valid applicant age between 18 and 75 years.';
    }
    if (!assessment.annualIncome || Number.isNaN(income) || income <= 0) {
      nextErrors.annualIncome = 'Annual income must be greater than 0.';
    }
    if (assessment.monthlyExpenses === '' || Number.isNaN(expenses) || expenses < 0) {
      nextErrors.monthlyExpenses = 'Enter valid monthly household expenses (0 or more).';
    } else if (income > 0 && expenses * 12 > income * 1.5) {
      nextErrors.monthlyExpenses = 'Annualized expenses appear unusually high relative to stated income.';
    }
    if (assessment.dependantsCount === '' || Number.isNaN(dependants) || dependants < 0 || !Number.isInteger(dependants)) {
      nextErrors.dependantsCount = 'Dependants must be a whole number (0 or more).';
    }
    if (existingCover < 0) {
      nextErrors.existingLifeCover = 'Existing life insurance cover cannot be negative.';
    }
    if (loans < 0) {
      nextErrors.outstandingLoans = 'Outstanding loans/liabilities cannot be negative.';
    }
    if (savings < 0) {
      nextErrors.usableSavings = 'Usable savings and assets cannot be negative.';
    }
    if (!tenure || tenure < 5 || tenure > 50) {
      nextErrors.desiredTenure = 'Policy tenure must be between 5 and 50 years.';
    }
    if (!assessment.affordableMonthlyPremium || Number.isNaN(premiumBudget) || premiumBudget <= 0) {
      nextErrors.affordableMonthlyPremium = 'Enter a realistic monthly premium budget greater than 0.';
    }

    assessment.goals.forEach((g, idx) => {
      if (!g.goalName.trim() || Number(g.targetAmount) <= 0 || Number(g.targetYears) <= 0) {
        nextErrors[`goal_${idx}`] = 'Each goal requires a title, positive target amount, and years to goal.';
      }
    });

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    const normalizedPayload = {
      age: Number(assessment.age),
      gender: assessment.gender,
      smoker: Boolean(assessment.smoker),
      annualIncome: Number(assessment.annualIncome),
      monthlyExpenses: Number(assessment.monthlyExpenses),
      dependantsCount: Number(assessment.dependantsCount),
      existingLifeCover: Number(assessment.existingLifeCover || 0),
      outstandingLoans: Number(assessment.outstandingLoans || 0),
      usableSavings: Number(assessment.usableSavings || 0),
      desiredTenure: Number(assessment.desiredTenure),
      affordableMonthlyPremium: Number(assessment.affordableMonthlyPremium),
      paymentFrequency: assessment.paymentFrequency,
      goals: assessment.goals.map((g) => ({
        goalName: g.goalName.trim(),
        targetAmount: Number(g.targetAmount),
        targetYears: Number(g.targetYears),
      })),
      saveConsent: Boolean(assessment.saveConsent),
    };

    setSubmitting(true);
    try {
      // 1. Respect Save vs Do Not Save consent rule (Member A API)
      await authAdapter.saveProfile(normalizedPayload);

      // 2. Call Member C's deterministic HLV + Needs + Recommendation API
      const evalResponse = await engineAdapter.calculateCoverageAndRecommend(normalizedPayload);
      setCalculationResult(evalResponse.calculation || evalResponse);
      setRecommendations(evalResponse.recommendations || []);
      navigate('/coverage');
    } catch (err) {
      setServerError(
        `${err.message} — Member B UI validation succeeded; connect Member A (/api/profiles) & Member C (/api/engine/evaluate) to receive live outputs.`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Stage 1: Customer Assessment Questionnaire</h2>
          <p className="text-sm text-slate-600">
            Data-minimized intake for Human Life Value (HLV) and Needs Approach calculations. No Aadhaar or ID documents required.
          </p>
        </div>
      </div>

      {serverError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <div>{serverError}</div>
        </div>
      )}

      {/* Personal & Eligibility Inputs */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-slate-800">Age (Years) *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Determines remaining working years for HLV and age-band rates.</p>
          )}
          <input
            type="number"
            min="18"
            max="75"
            value={assessment.age}
            onChange={(e) => updateField('age', e.target.value)}
            placeholder="e.g., 32"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.age && <p className="mt-1 text-xs text-rose-600">{errors.age}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Gender *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Used strictly to match official mortality and premium rate tables.</p>
          )}
          <select
            value={assessment.gender}
            onChange={(e) => updateField('gender', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Tobacco / Smoker Status *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Affects underwriting eligibility and premium rate slab.</p>
          )}
          <select
            value={assessment.smoker ? 'yes' : 'no'}
            onChange={(e) => updateField('smoker', e.target.value === 'yes')}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="no">Non-Smoker</option>
            <option value="yes">Smoker / Tobacco User</option>
          </select>
        </div>
      </div>

      {/* Income, Expenses & Dependants */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-slate-800">Annual Income (₹) *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Core input for estimating your future economic contribution (HLV).</p>
          )}
          <input
            type="number"
            min="0"
            value={assessment.annualIncome}
            onChange={(e) => updateField('annualIncome', e.target.value)}
            placeholder="e.g., 1200000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.annualIncome && <p className="mt-1 text-xs text-rose-600">{errors.annualIncome}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Monthly Household Expenses (₹) *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Used in Needs Approach to ensure family living costs are covered.</p>
          )}
          <input
            type="number"
            min="0"
            value={assessment.monthlyExpenses}
            onChange={(e) => updateField('monthlyExpenses', e.target.value)}
            placeholder="e.g., 45000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.monthlyExpenses && <p className="mt-1 text-xs text-rose-600">{errors.monthlyExpenses}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Number of Dependants *</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Spouse, children, or parents relying on your income.</p>
          )}
          <input
            type="number"
            min="0"
            step="1"
            value={assessment.dependantsCount}
            onChange={(e) => updateField('dependantsCount', e.target.value)}
            placeholder="e.g., 2"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.dependantsCount && <p className="mt-1 text-xs text-rose-600">{errors.dependantsCount}</p>}
        </div>
      </div>

      {/* Existing Cover, Loans & Savings */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-slate-800">Existing Life Cover Only (₹)</label>
          <p className="mb-1 flex items-center gap-1 text-xs text-slate-500">
            <Info className="h-3.5 w-3.5 text-brand-600" />
            Exclude health, motor, or home policies.
          </p>
          <input
            type="number"
            min="0"
            value={assessment.existingLifeCover}
            onChange={(e) => updateField('existingLifeCover', e.target.value)}
            placeholder="e.g., 2500000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.existingLifeCover && <p className="mt-1 text-xs text-rose-600">{errors.existingLifeCover}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Outstanding Loans & Liabilities (₹)</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Home, education, or personal loans your cover should pay off.</p>
          )}
          <input
            type="number"
            min="0"
            value={assessment.outstandingLoans}
            onChange={(e) => updateField('outstandingLoans', e.target.value)}
            placeholder="e.g., 3500000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.outstandingLoans && <p className="mt-1 text-xs text-rose-600">{errors.outstandingLoans}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Usable Savings & Liquid Assets (₹)</label>
          {explanationMode === 'beginner' && (
            <p className="mb-1 text-xs text-slate-500">Deducted in Needs Approach to prevent over-insuring.</p>
          )}
          <input
            type="number"
            min="0"
            value={assessment.usableSavings}
            onChange={(e) => updateField('usableSavings', e.target.value)}
            placeholder="e.g., 800000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.usableSavings && <p className="mt-1 text-xs text-rose-600">{errors.usableSavings}</p>}
        </div>
      </div>

      {/* Policy Preferences */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label className="block text-sm font-semibold text-slate-800">Desired Policy Tenure (Years) *</label>
          <input
            type="number"
            min="5"
            max="50"
            value={assessment.desiredTenure}
            onChange={(e) => updateField('desiredTenure', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.desiredTenure && <p className="mt-1 text-xs text-rose-600">{errors.desiredTenure}</p>}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Affordable Monthly Budget (₹) *</label>
          <input
            type="number"
            min="1"
            value={assessment.affordableMonthlyPremium}
            onChange={(e) => updateField('affordableMonthlyPremium', e.target.value)}
            placeholder="e.g., 2500"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          />
          {errors.affordableMonthlyPremium && (
            <p className="mt-1 text-xs text-rose-600">{errors.affordableMonthlyPremium}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-800">Preferred Mode of Premium Payment</label>
          <select
            value={assessment.paymentFrequency}
            onChange={(e) => updateField('paymentFrequency', e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-600 focus:outline-none"
          >
            <option value="Annual">Annual</option>
            <option value="Half-Yearly">Half-Yearly</option>
            <option value="Quarterly">Quarterly</option>
            <option value="Monthly">Monthly</option>
          </select>
        </div>
      </div>

      {/* Future Financial Goals */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Future Financial Goals (Optional)</h3>
            <p className="text-xs text-slate-600">Child education, marriage, or milestone obligations included in Needs Approach.</p>
          </div>
          <button
            type="button"
            onClick={addGoal}
            className="flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 shadow-sm ring-1 ring-slate-200 hover:bg-brand-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Goal
          </button>
        </div>

        {assessment.goals.length === 0 ? (
          <p className="text-xs italic text-slate-500">No future goals added yet.</p>
        ) : (
          <div className="space-y-2.5">
            {assessment.goals.map((goal, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 rounded-lg bg-white p-3 shadow-sm sm:grid-cols-12">
                <input
                  type="text"
                  placeholder="Goal name (e.g., Child Higher Education)"
                  value={goal.goalName}
                  onChange={(e) => updateGoal(idx, 'goalName', e.target.value)}
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-5"
                />
                <input
                  type="number"
                  placeholder="Target Amount (₹)"
                  value={goal.targetAmount}
                  onChange={(e) => updateGoal(idx, 'targetAmount', e.target.value)}
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <input
                  type="number"
                  placeholder="Years Away"
                  value={goal.targetYears}
                  onChange={(e) => updateGoal(idx, 'targetYears', e.target.value)}
                  className="rounded border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
                />
                <button
                  type="button"
                  onClick={() => removeGoal(idx)}
                  className="flex items-center justify-center rounded border border-rose-200 text-rose-600 hover:bg-rose-50 sm:col-span-1"
                  aria-label="Remove goal"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
                {errors[`goal_${idx}`] && (
                  <p className="text-xs text-rose-600 sm:col-span-12">{errors[`goal_${idx}`]}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Explicit Consent Path: Save vs Do Not Save */}
      <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
        <p className="mb-2 text-xs font-bold uppercase tracking-wider text-brand-900">Data Storage Consent Choice</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label
            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs ${
              !assessment.saveConsent ? 'border-brand-600 bg-white shadow-sm' : 'border-slate-200 bg-white/60'
            }`}
          >
            <input
              type="radio"
              name="saveConsent"
              checked={!assessment.saveConsent}
              onChange={() => updateField('saveConsent', false)}
              className="mt-0.5"
            />
            <div>
              <span className="font-bold text-slate-900">Use once — don't save</span>
              <p className="mt-0.5 text-slate-600">Keep details in current browser session only; nothing is written to Supabase.</p>
            </div>
          </label>

          <label
            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-3 text-xs ${
              assessment.saveConsent ? 'border-brand-600 bg-white shadow-sm' : 'border-slate-200 bg-white/60'
            }`}
          >
            <input
              type="radio"
              name="saveConsent"
              checked={assessment.saveConsent}
              onChange={() => updateField('saveConsent', true)}
              className="mt-0.5"
            />
            <div>
              <span className="font-bold text-slate-900">Save my details</span>
              <p className="mt-0.5 text-slate-600">Store profile securely in my account so I can reload, edit, or delete it later.</p>
            </div>
          </label>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="flex items-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60"
        >
          {submitting ? 'Calculating Coverage...' : 'Calculate Coverage & Find Plans'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
