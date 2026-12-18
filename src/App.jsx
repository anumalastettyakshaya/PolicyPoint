import React, { useEffect, useState } from "react";
import { Routes, Route } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import PlanChatbotDrawer from "./components/chatbot/PlanChatbotDrawer";
import LandingPage from "./pages/LandingPage";
import AuthPage from "./pages/AuthPage";
import ExploreCataloguePage from "./pages/ExploreCataloguePage";
import AssessmentPage from "./pages/AssessmentPage";
import CoverageResultsPage from "./pages/CoverageResultsPage";
import RecommendationsPage from "./pages/RecommendationsPage";
import PlanDetailPage from "./pages/PlanDetailPage";
import AdvisorsBookingPage from "./pages/AdvisorsBookingPage";
import LifeEventsSimulatorPage from "./pages/LifeEventsSimulatorPage";
import ClaimsTrustTestPage from "./pages/ClaimsTrustTestPage";
import { ProtectionPassportModal } from "./components/profile/ProtectionPassportModal";
import { supabase } from "./lib/supabaseClient.js";
import { apiRequest } from "./services/apiClient";
import { useTranslation } from "react-i18next";

let apiHealthProbe = null;

function checkApiHealth() {
  if (!apiHealthProbe) {
    apiHealthProbe = apiRequest("/health").finally(() => {
      apiHealthProbe = null;
    });
  }
  return apiHealthProbe;
}

function buildPassportFromStorage() {
  let user = {};
  let grants = [];

  try {
    user = JSON.parse(sessionStorage.getItem("abhaya_user")) || {};
  } catch {
    user = {};
  }

  try {
    grants = JSON.parse(sessionStorage.getItem("abhaya_passport_grants")) || [];
  } catch {
    grants = [];
  }

  return {
    passportId: user.passportId || "",
    version: "1.0.0",
    lastUpdatedIso: new Date().toISOString(),
    insurerNeutral: true,
    ownerControlled: true,
    personal: {
      fullName: user.name || "",
      email: user.email || "",
      dateOfBirth: user.dateOfBirth || user.dob || "",
      gender: user.gender || "",
      phone: user.phone || "",
      cityCountry: user.city || user.location || "",
      citizenshipOrResidency: user.residency || "",
    },
    health: {
      heightCm: user.heightCm || "",
      weightKg: user.weightKg || "",
      bloodGroup: user.bloodGroup || "",
      preExistingConditions: user.preExistingConditions || [],
      medications: user.medications || [],
      surgeriesLast5Years: user.surgeriesLast5Years || [],
      familyHistoryNotes: user.familyHistoryNotes || "",
    },
    lifestyle: {
      smokingStatus: user.smokingStatus || "",
      alcoholFrequency: user.alcoholFrequency || "",
      exerciseDaysPerWeek: user.exerciseDaysPerWeek || "",
      occupation: user.occupation || "",
      hazardousActivities: user.hazardousActivities || [],
    },
    sharedGrants: grants,
  };
}

export default function App() {
  const [chatOpen, setChatOpen] = useState(false);
  const [passport, setPassport] = useState(buildPassportFromStorage);
  const [isPassportOpen, setIsPassportOpen] = useState(false);
  const [apiUnavailable, setApiUnavailable] = useState(false);
  const { t } = useTranslation();

  useEffect(() => {
    let active = true;
    checkApiHealth()
      .then(() => {
        if (active) setApiUnavailable(false);
      })
      .catch(() => {
        if (active) setApiUnavailable(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleOpenPassport = () => {
    setPassport(buildPassportFromStorage());
    setIsPassportOpen(true);
  };

  const handleToggleGrant = (insurerName) => {
    setPassport((prev) => {
      const nextGrants = prev.sharedGrants.map((grant) =>
        grant.insurerName === insurerName
          ? { ...grant, active: !grant.active }
          : grant
      );
      sessionStorage.setItem("abhaya_passport_grants", JSON.stringify(nextGrants));
      return {
        ...prev,
        lastUpdatedIso: new Date().toISOString(),
        sharedGrants: nextGrants,
      };
    });
  };

  const handleSavePassport = async (updatedPassport) => {
    // 1. Update UI state + sessionStorage immediately
    setPassport(updatedPassport);

    let existingUser = {};
    try {
      existingUser = JSON.parse(sessionStorage.getItem("abhaya_user")) || {};
    } catch {
      existingUser = {};
    }

    const mergedUser = {
      ...existingUser,
      name: updatedPassport.personal.fullName,
      email: updatedPassport.personal.email,
      dateOfBirth: updatedPassport.personal.dateOfBirth,
      gender: updatedPassport.personal.gender,
      phone: updatedPassport.personal.phone,
      city: updatedPassport.personal.cityCountry,
      residency: updatedPassport.personal.citizenshipOrResidency,
      ...updatedPassport.health,
      ...updatedPassport.lifestyle,
    };
    sessionStorage.setItem("abhaya_user", JSON.stringify(mergedUser));

    // 2. Sync to Supabase DB when configured and logged in with a user ID
    let syncedToDb = false;
    if (supabase && existingUser.id) {
      const { error } = await supabase
        .from("profiles")
        .upsert({
          id: existingUser.id,
          full_name: updatedPassport.personal.fullName,
          email: updatedPassport.personal.email,
          date_of_birth: updatedPassport.personal.dateOfBirth || null,
          gender: updatedPassport.personal.gender || null,
          phone: updatedPassport.personal.phone || null,
          city_country: updatedPassport.personal.cityCountry || null,
          residency: updatedPassport.personal.citizenshipOrResidency || null,
          passport_data: updatedPassport,
          updated_at: new Date().toISOString(),
        });

      if (error) throw new Error(`Database update failed: ${error.message}`);
      syncedToDb = true;
    }

    return { syncedToDb };
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar
        onToggleChat={() => setChatOpen((prev) => !prev)}
        passportName={passport.personal.fullName}
        onOpenPassport={handleOpenPassport}
      />
      <main className="w-full">
        {apiUnavailable && (
          <div
            role="status"
            className="mx-auto my-3 max-w-7xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950 sm:mx-6 lg:mx-auto"
          >
            {t("app.apiUnavailable")}
          </div>
        )}
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/explore" element={<ExploreCataloguePage />} />
          <Route path="/assess" element={<AssessmentPage />} />
          <Route path="/coverage" element={<CoverageResultsPage />} />
          <Route path="/recommendations" element={<RecommendationsPage />} />
          <Route path="/plans/:productId" element={<PlanDetailPage />} />
          <Route path="/advisors" element={<AdvisorsBookingPage />} />
          <Route path="/life-events" element={<LifeEventsSimulatorPage />} />
          <Route path="/claims-check" element={<ClaimsTrustTestPage />} />
        </Routes>
      </main>
      <PlanChatbotDrawer isOpen={chatOpen} onClose={() => setChatOpen(false)} />
      <ProtectionPassportModal
        passport={passport}
        isOpen={isPassportOpen}
        onClose={() => setIsPassportOpen(false)}
        onToggleGrant={handleToggleGrant}
        onSavePassport={handleSavePassport}
      />
    </div>
  );
}