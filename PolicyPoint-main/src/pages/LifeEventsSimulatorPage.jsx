import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useJourney } from '../context/JourneyContext';
import { engineAdapter } from '../services/engineServiceAdapter';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

const LIFE_EVENTS = [
  { id: 'marriage', label: 'Getting Married' },
  { id: 'child', label: 'Having a Child' },
  { id: 'home_loan', label: 'Taking a New Home Loan' },
  { id: 'income_increase', label: 'Significant Income Growth' },
  { id: 'education_goal', label: 'Adding Child Education Goal' },
];

export default function LifeEventsSimulatorPage() {
  const { assessment, calculationResult } = useJourney();
  const [selectedEvent, setSelectedEvent] = useState('child');
  const [deltaAmount, setDeltaAmount] = useState('');
  const [simResult, setSimResult] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const runSimulation = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await engineAdapter.simulateLifeEvent({
        baseAssessment: assessment,
        eventType: selectedEvent,
        eventDelta: Number(deltaAmount || 0),
      });
      setSimResult(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900">
          <Sparkles className="h-6 w-6 text-brand-600" />
          Interactive Life-Event Simulator (P1 Differentiator)
        </h1>
        <p className="text-sm text-slate-600">
          Model how major milestones shift your HLV, Needs Approach cover, and protection gap. Scenario outputs are planning estimates only.
        </p>
      </div>

      <form onSubmit={runSimulation} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700">Life Event Scenario</label>
          <select
            value={selectedEvent}
            onChange={(e) => setSelectedEvent(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            {LIFE_EVENTS.map((ev) => (
              <option key={ev.id} value={ev.id}>{ev.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700">Financial Impact / Loan / Goal Delta (₹)</label>
          <input
            type="number"
            value={deltaAmount}
            onChange={(e) => setDeltaAmount(e.target.value)}
            placeholder="e.g., 2500000"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-brand-600 py-2.5 text-xs font-bold text-white hover:bg-brand-700"
          >
            {loading ? 'Simulating...' : 'Simulate Before vs. After'}
          </button>
        </div>
      </form>

      {error && (
        <EmptyContractNotice
          title="Life-Event Simulator Endpoint Not Connected"
          owner="Member C (feature/recommendation-engine)"
          expectedEndpoint="POST /api/engine/simulate-event"
          details={error}
        />
      )}

      {simResult && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs font-bold uppercase text-slate-400">Before Life Event</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              ₹{Number(simResult.beforeGap ?? calculationResult?.protectionGap ?? 0).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500">Baseline Net Protection Gap</p>
          </div>
          <div className="rounded-2xl border border-brand-200 bg-brand-50 p-5">
            <p className="text-xs font-bold uppercase text-brand-700">After Life Event (Estimate)</p>
            <p className="mt-2 text-2xl font-extrabold text-brand-900">
              ₹{Number(simResult.afterGap ?? 0).toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-brand-700">Updated Net Protection Gap</p>
          </div>
        </div>
      )}
    </div>
  );
}
