import React, { createContext, useContext, useState } from 'react';

const JourneyContext = createContext(null);

const initialAssessment = {
  age: '',
  gender: 'Male',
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
  goals: [], // Connected to customer_goals schema from Member C
  saveConsent: false, // false = "Use once — don't save"
};

export function JourneyProvider({ children }) {
  const [user, setUser] = useState(null);
  const [explanationMode, setExplanationMode] = useState('beginner'); // 'beginner' | 'experienced'
  const [assessment, setAssessment] = useState(initialAssessment);

  // Outputs strictly populated from Member C's engine / API (never hardcoded)
  const [calculationResult, setCalculationResult] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState(null);

  // Output strictly populated from Member A's booking API
  const [bookingConfirmation, setBookingConfirmation] = useState(null);

  // Shared integration status banner for missing teammate contracts
  const [apiNotice, setApiNotice] = useState(null);

  const resetJourney = () => {
    setAssessment(initialAssessment);
    setCalculationResult(null);
    setRecommendations([]);
    setSelectedProduct(null);
    setBookingConfirmation(null);
  };

  return (
    <JourneyContext.Provider
      value={{
        user,
        setUser,
        explanationMode,
        setExplanationMode,
        assessment,
        setAssessment,
        calculationResult,
        setCalculationResult,
        recommendations,
        setRecommendations,
        selectedProduct,
        setSelectedProduct,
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
