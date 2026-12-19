import React, { useEffect, useState } from 'react';
import { useJourney } from '../../context/JourneyContext';
import PlanAwareAssistant from '../PlanAwareAssistant.jsx';

export default function PlanChatbotDrawer({ isOpen, onClose }) {
  const {
    selectedProduct,
    calculationResult,
    explanationMode,
    chatbotOpen,
    setChatbotOpen,
    chatMessages,
  } = useJourney();
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);

  const effectiveOpen = !minimized && Boolean(isOpen || chatbotOpen || launcherOpen);
  const hasConversation = Array.isArray(chatMessages) && chatMessages.length > 1;

  useEffect(() => {
    if (isOpen || chatbotOpen) setMinimized(false);
  }, [isOpen, chatbotOpen]);

  const handleMinimize = () => {
    setMinimized(true);
    setLauncherOpen(false);
    setChatbotOpen?.(false);
    onClose?.();
  };

  const handleClose = () => {
    setMinimized(false);
    setLauncherOpen(false);
    setChatbotOpen?.(false);
    onClose?.();
  };

  if (!effectiveOpen) {
    return (
      <button
        type="button"
        onClick={() => {
          setMinimized(false);
          setLauncherOpen(true);
          setChatbotOpen?.(true);
        }}
        aria-label={hasConversation ? 'Restore Ask Bimu conversation' : 'Open PolicyPoint assistant'}
        title={hasConversation ? 'Restore Ask Bimu conversation' : 'Ask Bimu Assistant'}
        className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-50 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full border-2 border-abhaya-orange bg-white p-1 shadow-xl ring-4 ring-abhaya-peach/40 transition-transform duration-200 hover:scale-105 hover:border-abhaya-maroon focus:outline-none focus:ring-4 focus:ring-abhaya-orange/50"
      >
        <img
          src="/images/chatbot-launcher.jpg"
          alt="Ask Bimu Assistant"
          className="h-full w-full rounded-full object-contain"
        />
        {hasConversation && (
          <span
            aria-hidden="true"
            className="absolute -right-0.5 -top-0.5 h-4 w-4 rounded-full border-2 border-white bg-abhaya-maroon"
          />
        )}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Ask Bimu assistant drawer"
      className="fixed inset-y-0 right-0 z-50 flex w-full sm:w-[27rem] max-w-full flex-col border-l border-abhaya-peach/70 bg-[#FFF8F0] shadow-2xl"
    >
      <PlanAwareAssistant
        isOpen={effectiveOpen}
        onMinimize={handleMinimize}
        onClose={handleClose}
        selectedProductId={selectedProduct?.productId ?? null}
        selectedProductName={selectedProduct?.productName ?? null}
        calculationContext={calculationResult ?? null}
        explanationMode={explanationMode}
      />
    </div>
  );
}
