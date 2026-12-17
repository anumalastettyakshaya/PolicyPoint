// Adapter for Member D (feature/ai-trust-tools) — Grounded RAG Chatbot & Claims Trust Test
import { apiRequest } from './apiClient';

export const aiTrustAdapter = {
  async askPlanChatbot({ message, selectedProductId, calculationContext, explanationMode }) {
    return apiRequest('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({
        message,
        selectedProductId,
        calculationContext,
        explanationMode,
      }),
    });
  },
  async runClaimsTrustCheck(formData) {
    // formData includes fictional policy fields + uploaded sample document
    const baseUrl = import.meta.env.VITE_API_BASE_URL || '/api';
    const res = await fetch(`${baseUrl}/claims-check/verify`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) {
      throw new Error(`Claims Trust Test API returned HTTP ${res.status}.`);
    }
    return res.json();
  },
};
