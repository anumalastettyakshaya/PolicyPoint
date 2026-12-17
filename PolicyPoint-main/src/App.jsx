import React, { useState } from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/layout/Navbar';
import PlanChatbotDrawer from './components/chatbot/PlanChatbotDrawer';
import LandingPage from './pages/LandingPage';
import AuthPage from './pages/AuthPage';
import ExploreCataloguePage from './pages/ExploreCataloguePage';
import AssessmentPage from './pages/AssessmentPage';
import CoverageResultsPage from './pages/CoverageResultsPage';
import RecommendationsPage from './pages/RecommendationsPage';
import PlanDetailPage from './pages/PlanDetailPage';
import AdvisorsBookingPage from './pages/AdvisorsBookingPage';
import LifeEventsSimulatorPage from './pages/LifeEventsSimulatorPage';
import ClaimsTrustTestPage from './pages/ClaimsTrustTestPage';

export default function App() {
  const [chatOpen, setChatOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar onToggleChat={() => setChatOpen((prev) => !prev)} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6">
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
    </div>
  );
}
