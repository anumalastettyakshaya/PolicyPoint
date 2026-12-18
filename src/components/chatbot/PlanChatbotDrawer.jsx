import React, { useState } from 'react';
import { useJourney } from '../../context/JourneyContext';
import PlanAwareAssistant from '../PlanAwareAssistant.jsx';

export default function PlanChatbotDrawer({ isOpen, onClose }) {
  const {
    selectedProduct,
    calculationResult,
    explanationMode,
    chatbotOpen,
    setChatbotOpen,
  } = useJourney();
  const [launcherOpen, setLauncherOpen] = useState(false);

  const effectiveOpen = Boolean(isOpen || chatbotOpen || launcherOpen);

  const handleClose = () => {
    setLauncherOpen(false);
    setChatbotOpen?.(false);
    onClose?.();
  };

  if (!effectiveOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setLauncherOpen(true);
          setChatbotOpen?.(true);
        }}
        aria-label="Open PolicyPoint assistant"
        title="Ask AbhayaBhima Assistant"
        className="fixed bottom-5 right-5 z-50 flex h-16 w-16 items-center justify-center rounded-full border-2 border-abhaya-orange bg-white p-1 shadow-xl ring-4 ring-abhaya-peach/40 transition-transform duration-200 hover:scale-105 hover:border-abhaya-maroon focus:outline-none focus:ring-4 focus:ring-abhaya-orange/50"
      >
        <img
          src="/images/chatbot-launcher.jpg"
          alt="AbhayaBhima Assistant"
          className="h-full w-full rounded-full object-contain"
        />
      </button>
    );
  }

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-abhaya-peach/70 bg-[#FFF8F0] shadow-2xl">
      <PlanAwareAssistant
        isOpen={effectiveOpen}
        onClose={handleClose}
        selectedProductId={selectedProduct?.productId ?? null}
        selectedProductName={selectedProduct?.productName ?? null}
        calculationContext={calculationResult ?? null}
        explanationMode={explanationMode}
      />
    </div>
  );
}
