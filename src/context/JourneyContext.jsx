import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { engineAdapter } from '../services/engineServiceAdapter';
import { getLocalizedCopy } from '../ai/languages';
import i18n, { getAppLanguage } from '../i18n/i18n.js';

const JourneyContext = createContext(null);

export const ASSESSMENT_STORAGE_KEY = 'abhaya_assessment_form';
const EVALUATION_STORAGE_KEY = 'abhaya_evaluation_result';
export const ACTIVE_ADVISOR_BOOKING_STORAGE_KEY = 'abhaya_active_advisor_booking';
export const BOOKED_ADVISOR_SLOTS_STORAGE_KEY = 'abhaya_booked_advisor_slots';

export const EMPTY_ASSESSMENT_FORM = {
  age: '',
  dependants: '',
  annualIncome: '',
  monthlyExpenses: '',
  existingCover: '',
  outstandingLoans: '',
  usableSavings: '',
  desiredTenure: '',
  affordableMonthlyPremium: '',
  gender: '',
  paymentFrequency: 'Annual',
  isSmoker: false,
  isSmokerConfirmed: false,
  goals: [{ name: '', targetYear: '', estimatedAmount: '' }],
};

export const INITIAL_ASSESSMENT_CONVERSATION = Object.freeze({
  status: 'idle',
  pendingField: null,
  needsClarification: false,
});

const initialAssessment = {
  age: '',
  gender: '',
  smoker: false,
  annualIncome: '',
  monthlyExpenses: '',
  dependantsCount: '',
  existingLifeCover: '',
  outstandingLoans: '',
  usableSavings: '',
  desiredTenure: 20,
  affordableMonthlyPremium: '',
  paymentFrequency: 'Annual',
  goals: [{ name: '', targetYear: '', estimatedAmount: '' }], // Connected to customer_goals schema from Member C
  saveConsent: false, // false = "Use once — don't save"
};

function readStoredJson(key, fallback) {
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(key) : null;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function readLocalStorageJson(key, fallback) {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

export function toEngineFormPayload(form = {}) {
  const currentYear = new Date().getFullYear();
  const numOrZero = (value) => (value === '' || value == null ? 0 : Number(value));
  const rawGoals = Array.isArray(form.goals) ? form.goals : [];
  const goals = rawGoals
    .filter((g) => g && g.name?.trim() && Number(g.estimatedAmount) > 0 && Number(g.targetYear) >= currentYear)
    .map((g) => ({
      goalName: g.name.trim(),
      targetAmount: Number(g.estimatedAmount),
      targetYears: Math.max(1, Number(g.targetYear) - currentYear),
    }));

  return {
    age: form.age === '' || form.age == null ? '' : Number(form.age),
    gender: form.gender || '',
    smoker: Boolean(form.isSmoker),
    annualIncome: form.annualIncome === '' || form.annualIncome == null ? '' : Number(form.annualIncome),
    monthlyExpenses: form.monthlyExpenses === '' || form.monthlyExpenses == null ? '' : Number(form.monthlyExpenses),
    dependantsCount: form.dependants === '' || form.dependants == null ? 0 : Number(form.dependants),
    existingLifeCover: numOrZero(form.existingCover),
    outstandingLoans: numOrZero(form.outstandingLoans),
    usableSavings: numOrZero(form.usableSavings),
    desiredTenure: form.desiredTenure ? Number(form.desiredTenure) : null,
    affordableMonthlyPremium: numOrZero(form.affordableMonthlyPremium),
    paymentFrequency: form.paymentFrequency || 'Annual',
    goals,
  };
}

export function JourneyProvider({ children }) {
  const [user, setUser] = useState(null);
  const [explanationMode, setExplanationMode] = useState('beginner'); // 'beginner' | 'experienced'
  const [assessmentForm, setAssessmentForm] = useState(() => ({
    ...EMPTY_ASSESSMENT_FORM,
    ...readStoredJson(ASSESSMENT_STORAGE_KEY, {}),
  }));
  const [assessmentConversation, setAssessmentConversation] = useState(INITIAL_ASSESSMENT_CONVERSATION);
  const [assessment, setAssessment] = useState(() => ({
    ...initialAssessment,
    ...toEngineFormPayload(readStoredJson(ASSESSMENT_STORAGE_KEY, {})),
  }));

  // Outputs strictly populated from Member C's engine / API (never hardcoded)
  const storedEval = readStoredJson(EVALUATION_STORAGE_KEY, null);
  const [calculationResult, setCalculationResult] = useState(storedEval?.calculation ?? null);
  const [recommendations, setRecommendations] = useState(storedEval?.recommendations ?? []);
  const [evaluationMeta, setEvaluationMeta] = useState(storedEval?.meta ?? null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState(() => [{
    role: 'assistant',
    text: getLocalizedCopy(getAppLanguage(i18n.language)).greeting,
    citations: [],
    mode: null,
  }]);
  const [autoScrollNonce, setAutoScrollNonce] = useState(0);
  const [activeAdvisorBooking, setActiveAdvisorBooking] = useState(() =>
    readLocalStorageJson(ACTIVE_ADVISOR_BOOKING_STORAGE_KEY, null),
  );
  const [bookedAdvisorSlots, setBookedAdvisorSlots] = useState(() => {
    const storedSlots = readLocalStorageJson(BOOKED_ADVISOR_SLOTS_STORAGE_KEY, []);
    return Array.isArray(storedSlots) ? storedSlots : [];
  });

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        if (activeAdvisorBooking) {
          localStorage.setItem(
            ACTIVE_ADVISOR_BOOKING_STORAGE_KEY,
            JSON.stringify(activeAdvisorBooking),
          );
        } else {
          localStorage.removeItem(ACTIVE_ADVISOR_BOOKING_STORAGE_KEY);
        }
        localStorage.setItem(
          BOOKED_ADVISOR_SLOTS_STORAGE_KEY,
          JSON.stringify(bookedAdvisorSlots),
        );
      }
    } catch {
      // Ignore local storage errors cleanly
    }
  }, [activeAdvisorBooking, bookedAdvisorSlots]);

  // Output strictly populated from Member A's booking API
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  // Shared integration status banner for missing teammate contracts
  const [apiNotice, setApiNotice] = useState(null);

  useEffect(() => {
    try {
      sessionStorage.setItem(ASSESSMENT_STORAGE_KEY, JSON.stringify(assessmentForm));
    } catch {
      // Ignore storage quota errors cleanly
    }
    setAssessment((prev) => ({
      ...prev,
      ...toEngineFormPayload(assessmentForm),
    }));
  }, [assessmentForm]);

  const updateAssessmentFields = useCallback((updates = {}, goalUpdates = []) => {
    setAssessmentForm((prev) => {
      const next = { ...prev, ...updates };
      if (Array.isArray(goalUpdates) && goalUpdates.length > 0) {
        const existingGoals = Array.isArray(prev.goals)
          ? prev.goals.filter((g) => g && (g.name || g.targetYear || g.estimatedAmount))
          : [];
        for (const nextGoal of goalUpdates) {
          const idx = existingGoals.findIndex(
            (g) => g.name.toLowerCase() === String(nextGoal.name ?? '').toLowerCase(),
          );
          if (idx >= 0) existingGoals[idx] = nextGoal;
          else existingGoals.push(nextGoal);
        }
        next.goals = existingGoals.length ? existingGoals : [{ name: '', targetYear: '', estimatedAmount: '' }];
      }
      return next;
    });
    setCalculationResult(null);
    setRecommendations([]);
    setEvaluationMeta(null);
    try {
      sessionStorage.removeItem(EVALUATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const evaluateAssessmentForm = useCallback(async (formOverride = null) => {
    const targetForm = formOverride ?? assessmentForm;
    const payload = toEngineFormPayload(targetForm);
    const localErrors = [];
    if (payload.age === '' || !Number.isInteger(payload.age) || payload.age < 18 || payload.age > 99) {
      localErrors.push({ field: 'age', message: 'Enter an age between 18 and 99 years.' });
    }
    if (!['Male', 'Female', 'male', 'female'].includes(String(payload.gender).trim())) {
      localErrors.push({ field: 'gender', message: 'Select Male or Female (used by official rate tables).' });
    }
    if (targetForm.isSmokerConfirmed !== true) {
      localErrors.push({ field: 'isSmokerConfirmed', message: 'Confirm whether you use tobacco or smoke.' });
    }
    if (payload.annualIncome === '' || !Number.isFinite(payload.annualIncome) || payload.annualIncome < 0) {
      localErrors.push({ field: 'annualIncome', message: 'Enter your annual income (0 or higher).' });
    }
    if (payload.monthlyExpenses === '' || !Number.isFinite(payload.monthlyExpenses) || payload.monthlyExpenses < 0) {
      localErrors.push({ field: 'monthlyExpenses', message: 'Enter your monthly household expenses (0 or higher).' });
    }
    if (localErrors.length > 0) {
      return { valid: false, validation: { valid: false, errors: localErrors, warnings: [] } };
    }

    const result = await engineAdapter.calculateCoverageAndRecommend(payload);
    if (!result?.valid) {
      return result;
    }

    const topRec = result.recommendations?.[0];
    const enrichedCalculation = {
      ...result.calculation,
      recommendationExplanation: result.message || topRec?.matchReason || '',
      recommendationReasons: result.recommendations?.slice(0, 2).flatMap((r) => r.reasons ?? []) ?? [],
    };
    const notProvidedOptional = [
      ['existingCover', 'Existing life cover'],
      ['outstandingLoans', 'Outstanding loans'],
      ['usableSavings', 'Usable savings'],
      ['desiredTenure', 'Desired policy tenure'],
      ['affordableMonthlyPremium', 'Monthly premium budget'],
    ]
      .filter(([key]) => targetForm[key] === '' || targetForm[key] == null)
      .map(([, label]) => label);
    if (!(targetForm.goals ?? []).some((goal) => goal?.name?.trim() && Number(goal.estimatedAmount) > 0)) {
      notProvidedOptional.push('Future life goals');
    }
    const meta = {
      basket: result.basket ?? null,
      notRecommended: result.notRecommended ?? [],
      message: result.message ?? '',
      warnings: result.validation?.warnings ?? [],
      notProvidedOptional,
    };

    setCalculationResult(enrichedCalculation);
    setRecommendations(result.recommendations ?? []);
    setEvaluationMeta(meta);
    setAutoScrollNonce((n) => n + 1);
    try {
      sessionStorage.setItem(
        EVALUATION_STORAGE_KEY,
        JSON.stringify({ calculation: enrichedCalculation, recommendations: result.recommendations ?? [], meta }),
      );
    } catch {
      // Ignore storage quota errors
    }
    return { ...result, calculation: enrichedCalculation };
  }, [assessmentForm]);

  const resetJourney = () => {
    setAssessmentForm(EMPTY_ASSESSMENT_FORM);
    setAssessmentConversation(INITIAL_ASSESSMENT_CONVERSATION);
    setAssessment(initialAssessment);
    setCalculationResult(null);
    setRecommendations([]);
    setEvaluationMeta(null);
    setSelectedProduct(null);
    setBookingConfirmation(null);
    try {
      sessionStorage.removeItem(ASSESSMENT_STORAGE_KEY);
      sessionStorage.removeItem(EVALUATION_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <JourneyContext.Provider
      value={{
        user,
        setUser,
        explanationMode,
        setExplanationMode,
        assessmentForm,
        setAssessmentForm,
        updateAssessmentFields,
        assessmentConversation,
        setAssessmentConversation,
        evaluateAssessmentForm,
        assessment,
        setAssessment,
        calculationResult,
        setCalculationResult,
        recommendations,
        setRecommendations,
        evaluationMeta,
        selectedProduct,
        setSelectedProduct,
        chatbotOpen,
        setChatbotOpen,
        chatMessages,
        setChatMessages,
        autoScrollNonce,
        activeAdvisorBooking,
        setActiveAdvisorBooking,
        bookedAdvisorSlots,
        setBookedAdvisorSlots,
        bookingConfirmation,
        setBookingConfirmation,
        apiNotice,
        setApiNotice,
        resetJourney,
      }}
    >
      {children}
    </JourneyContext.Provider>
  );
}

export const useJourney = () => useContext(JourneyContext);
