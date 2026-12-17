import React from 'react';
import { useJourney } from '../../context/JourneyContext';
import PlanAwareAssistant from '../PlanAwareAssistant.jsx';

export default function PlanChatbotDrawer({ isOpen, onClose }) {
  const { selectedProduct, calculationResult, explanationMode } = useJourney();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl">
      <PlanAwareAssistant
        isOpen={isOpen}
        onClose={onClose}
        selectedProductId={selectedProduct?.productId ?? null}
        selectedProductName={selectedProduct?.productName ?? null}
        calculationContext={calculationResult ?? null}
        explanationMode={explanationMode}
      />
    </div>
  );
}
