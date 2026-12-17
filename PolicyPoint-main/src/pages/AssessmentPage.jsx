import React from 'react';
import JourneyStepper from '../components/layout/JourneyStepper';
import AssessmentForm from '../components/assessment/AssessmentForm';

export default function AssessmentPage() {
  return (
    <div>
      <JourneyStepper currentStage={1} />
      <AssessmentForm />
    </div>
  );
}
