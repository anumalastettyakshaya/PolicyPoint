import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useJourney } from '../context/JourneyContext';
import JourneyStepper from '../components/layout/JourneyStepper';
import CoverageCharts from '../components/coverage/CoverageCharts';
import EmptyContractNotice from '../components/layout/EmptyContractNotice';

export default function CoverageResultsPage() {
  const { calculationResult } = useJourney();

  return (
    <div className="space-y-6">
      <JourneyStepper currentStage={2} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Stage 2: Coverage Calculation & Visual Breakdown</h1>
          <p className="text-sm text-slate-600">
            Transparent Human Life Value (HLV) and Needs Approach analysis.
          </p>
        </div>
        <Link
          to="/recommendations"
          className="flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          Proceed to Recommended Plans
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {!calculationResult ? (
        <EmptyContractNotice
          title="No Calculation Output Available Yet"
          owner="Member C (feature/recommendation-engine)"
          expectedEndpoint="POST /api/engine/evaluate"
          details="Complete Stage 1 Assessment with Member C's calculation engine connected to view live HLV, Needs Approach, Protection Gap, and documented assumptions."
        />
      ) : (
        <CoverageCharts calculation={calculationResult} />
      )}
    </div>
  );
}
