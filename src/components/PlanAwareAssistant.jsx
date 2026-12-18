import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { aiTrustAdapter } from '../services/aiTrustServiceAdapter.js';
import { useJourney } from '../context/JourneyContext.jsx';
import {
  buildSafeExternalChatHistory,
  extractAssessmentFieldsFromText,
  formatInrPlain,
  getAssessmentMissingFields,
  getAssessmentNextPrompt,
  isAssessmentUpdateMessage,
  isPersonalizedCalculationQuestion,
} from '../ai/conversationAgent.js';
import {
  SUPPORTED_LANGUAGES,
  detectLanguageFromText,
  getLocalizedCopy,
} from '../ai/languages.js';
import VoiceAssistantControls, { VoiceReplyControls } from './VoiceAssistantControls.jsx';
import '../styles/aiTrustTools.css';

const SUGGESTED_QUESTIONS = [
  'How is life cover estimated?',
  'What does sum assured mean?',
  'What exclusions does this plan list?',
  'Why was this plan recommended?',
  'I am 30 years old, I earn ₹12 lakhs annually, I have two dependants, and my monthly expenses are ₹45,000.',
  'How are premiums worked out?',
];

function StructuredMessageBody({ text }) {
  const lines = String(text ?? '').split('\n');
  const blocks = [];
  let idx = 0;

  while (idx < lines.length) {
    const line = lines[idx].trim();
    if (!line) {
      idx += 1;
      continue;
    }

    // Markdown table block
    if (line.startsWith('|') && line.endsWith('|')) {
      const tableLines = [];
      while (idx < lines.length && lines[idx].trim().startsWith('|') && lines[idx].trim().endsWith('|')) {
        tableLines.push(lines[idx].trim());
        idx += 1;
      }
      const rows = tableLines
        .filter((row) => !/^\|[\s:-]+\|/.test(row.replace(/\|/g, '|').trim()) || !row.replace(/[|\s:-]/g, '').length === false)
        .filter((row) => row.replace(/[|\s:-]/g, '').length > 0)
        .map((row) => row.slice(1, -1).split('|').map((cell) => cell.trim()));

      if (rows.length >= 2) {
        const [header, ...body] = rows;
        blocks.push(
          <div className="pp-table-wrap" key={`tbl-${idx}`}>
            <table className="pp-chat-table">
              <thead>
                <tr>
                  {header.map((cell, cIdx) => (
                    <th key={cIdx}>{cell}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {body.map((row, rIdx) => (
                  <tr key={rIdx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>,
        );
        continue;
      }
    }

    // Bullet list block
    if (/^(?:•|-|\*)\s+/.test(line)) {
      const items = [];
      while (idx < lines.length && /^(?:•|-|\*)\s+/.test(lines[idx].trim())) {
        items.push(lines[idx].trim().replace(/^(?:•|-|\*)\s+/, ''));
        idx += 1;
      }
      blocks.push(
        <ul className="pp-chat-list" key={`ul-${idx}`}>
          {items.map((item, itemIdx) => (
            <li key={itemIdx}>{item}</li>
          ))}
        </ul>,
      );
      continue;
    }

    blocks.push(<p key={`p-${idx}`}>{line}</p>);
    idx += 1;
  }

  if (blocks.length === 0) return <p>{text}</p>;
  return <div className="pp-message-blocks">{blocks}</div>;
}

function formatCitation(citation) {
  if (citation === 'Provided calculation result') return 'Your coverage results';
  if (citation === 'Live assessment engine') return 'Your live coverage calculation';
  if (citation.startsWith('Glossary:')) return 'Insurance glossary';
  const sampleSource = citation.match(/^Sample data: (.+)\.csv(?: .+)?$/);
  if (sampleSource) {
    const labels = {
      advisors: 'advisors',
      advisor_slots: 'consultation slots',
      customer_goals: 'customer goals',
      customer_profiles: 'customer profile summary',
      premium_rates: 'premium rates',
      riders: 'riders',
      ulip_funds: 'ULIP funds',
      ulip_mortality_charges: 'ULIP cover charges',
    };
    const key = sampleSource[1].split(' ')[0];
    return `Sample ${labels[key] ?? key.replaceAll('_', ' ')} data`;
  }
  const productName = citation.match(/^Product (?:.*?: )(.+)$/)?.[1];
  if (productName) return `Sample plan details: ${productName}`;
  return citation;
}

export default function PlanAwareAssistant({
  isOpen = true,
  onMinimize,
  onClose,
  selectedProductId = null,
  selectedProductName = null,
  calculationContext = null,
  explanationMode,
  service = aiTrustAdapter,
}) {
  const navigate = useNavigate();
  const journey = useJourney?.() ?? null;
  const effectiveCalculationContext = calculationContext ?? journey?.calculationResult ?? null;
  const [localMessages, setLocalMessages] = useState([{
    role: 'assistant',
    text: getLocalizedCopy('en').greeting,
    citations: [],
    mode: null,
  }]);
  const [localLanguage, setLocalLanguage] = useState('en');
  const messages = journey?.chatMessages ?? localMessages;
  const setMessages = journey?.setChatMessages ?? setLocalMessages;
  const activeLanguage = journey?.chatLanguage ?? localLanguage;
  const setActiveLanguage = journey?.setChatLanguage ?? setLocalLanguage;

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [spokenResponse, setSpokenResponse] = useState('');
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  if (!isOpen) return null;

  async function runLiveCalculationFromChat(formSnapshot, updatedItems = [], langCode = activeLanguage) {
    if (!journey?.evaluateAssessmentForm) return null;
    const copy = getLocalizedCopy(langCode);
    const missing = getAssessmentMissingFields(formSnapshot, langCode);
    if (missing.length > 0) {
      return {
        role: 'assistant',
        text: [
          copy.stillRequired(missing.map((m) => m.label)),
          missing[0].prompt,
        ].join('\n'),
        citations: [],
        mode: 'assessment-assistant',
      };
    }

    const result = await journey.evaluateAssessmentForm(formSnapshot);
    if (!result?.valid) {
      const errs = (result?.validation?.errors ?? []).map((e) => `• ${e.message}`);
      return {
        role: 'assistant',
        text: [
          'Please fix these assessment inputs before calculating:',
          ...(errs.length ? errs : ['• One or more values look invalid.']),
        ].join('\n'),
        citations: [],
        mode: 'assessment-assistant',
      };
    }

    const calc = result.calculation;
    const topRec = result.recommendations?.[0];
    const updatedBullets = updatedItems.map((item) => `• ${item.label}`);
    return {
      role: 'assistant',
      text: [
        ...(updatedBullets.length > 0 ? [copy.updatedHeading, ...updatedBullets, ''] : []),
        copy.calcCompleteHeading,
        `• Human Life Value (HLV): ${formatInrPlain(calc.hlvCover)}`,
        `• Needs Approach: ${formatInrPlain(calc.needsCover)}`,
        `• Required Life Cover: ${formatInrPlain(calc.recommendedRequiredCover)}`,
        `• Existing Life Cover: ${formatInrPlain(calc.existingLifeCover)}`,
        `• Protection Gap: ${formatInrPlain(calc.protectionGap)}`,
        topRec
          ? `• Top matched sample plan: ${topRec.productName} (${topRec.productCategory || topRec.productType}, suggested cover ${formatInrPlain(topRec.recommendedSumAssured)})`
          : copy.noPlanMatch,
        '',
        copy.optionalPrompt,
      ].filter((line) => line !== null).join('\n'),
      citations: ['Live assessment engine'],
      mode: 'assessment-assistant',
    };
  }

  async function sendMessage(value = input) {
    const message = value.trim();
    if (!message || sending) return;
    setError('');
    const detected = detectLanguageFromText(message, activeLanguage);
    const turnLang = detected.code;
    if (detected.switched) {
      setActiveLanguage(turnLang);
    }
    const copy = getLocalizedCopy(turnLang);
    setMessages((current) => [...current, { role: 'user', text: message }]);
    setInput('');
    setSending(true);

    try {
      const isOnAssessmentRoute = typeof window !== 'undefined' && window.location?.pathname === '/assess';
      const currentForm = journey?.assessmentForm ?? {};
      const extraction = journey?.updateAssessmentFields
        ? extractAssessmentFieldsFromText(message, currentForm, messages.slice(-12), turnLang)
        : { updates: {}, goalUpdates: [], mergedForm: currentForm, fieldsMentioned: [], confirmedYes: false, wantsCalculation: false };

      const isRecommendationAsk = /\b(recommend|suggest|which\s+plan|best\s+plan|help\s+me\s+(?:choose|pick|find))\b/i.test(message)
        && !/\b(fill|update|calculate|assessment|form)\b/i.test(message);
      const looksLikeAssessmentTurn = Boolean(journey?.updateAssessmentFields)
        && isAssessmentUpdateMessage(message, extraction, { isOnAssessmentRoute, isRecommendationAsk });

      if (looksLikeAssessmentTurn) {
        if (!isOnAssessmentRoute) navigate('/assess');
        if (Object.keys(extraction.updates).length > 0 || extraction.goalUpdates.length > 0) {
          journey.updateAssessmentFields(extraction.updates, extraction.goalUpdates);
        }
        const nextForm = extraction.mergedForm;
        const missing = getAssessmentMissingFields(nextForm, turnLang);

        if (extraction.declinedOptional) {
          setMessages((current) => [...current, {
            role: 'assistant',
            text: copy.optionalSkipped,
            citations: [],
            mode: 'assessment-assistant',
          }]);
          setSpokenResponse(copy.optionalSkipped);
          return;
        }
        if (extraction.confirmedOptional || extraction.needsOptionalClarification) {
          const prompt = getAssessmentNextPrompt(nextForm, extraction, turnLang);
          setMessages((current) => [...current, {
            role: 'assistant',
            text: prompt,
            citations: [],
            mode: 'assessment-assistant',
          }]);
          setSpokenResponse(prompt);
          return;
        }

        // Automatically run official calculation as soon as all required fields are complete & valid
        if (missing.length === 0 || extraction.wantsCalculation) {
          const calcReply = await runLiveCalculationFromChat(nextForm, extraction.fieldsMentioned, turnLang);
          if (calcReply) {
            setMessages((current) => [...current, calcReply]);
            setSpokenResponse(calcReply.text);
            return;
          }
        }

        const updatedBullets = extraction.fieldsMentioned.map((item) => `• ${item.label}`);
        const nextPrompt = getAssessmentNextPrompt(nextForm, extraction, turnLang);
        const lines = [];
        if (updatedBullets.length > 0) {
          lines.push(copy.updatedHeading);
          lines.push(...updatedBullets);
          lines.push('');
        }
        if (missing.length > 0) {
          lines.push(copy.stillRequired(missing.map((m) => m.label)));
        }
        lines.push(nextPrompt);

        const assistantText = lines.join('\n');
        setMessages((current) => [...current, {
          role: 'assistant',
          text: assistantText,
          citations: [],
          mode: 'assessment-assistant',
        }]);
        setSpokenResponse(assistantText);
        return;
      }

      const response = await service.askPlanChatbot({
        message,
        selectedProductId,
        calculationContext: isPersonalizedCalculationQuestion(message) ? effectiveCalculationContext : null,
        explanationMode,
        language: turnLang,
        history: buildSafeExternalChatHistory(messages),
      });
      if (response.language && response.language !== activeLanguage) {
        setActiveLanguage(response.language);
      }
      setMessages((current) => [...current, {
        role: 'assistant',
        text: response.answer,
        citations: response.citations ?? [],
        notice: response.notice,
        mode: response.mode,
      }]);
      setSpokenResponse(response.answer);
    } catch (requestError) {
      setError(requestError.message || 'The assistant could not answer this question.');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="pp-assistant" aria-label="PolicyPoint plan assistant">
      <header className="pp-panel-header pp-assistant-header">
        <div className="pp-assistant-brand">
          <img
            src="/images/chatbot-launcher.jpg"
            alt=""
            aria-hidden="true"
            className="pp-assistant-avatar"
          />
          <div>
            <span className="pp-eyebrow">PLAN HELPER</span>
            <h2>Ask Bimu</h2>
          </div>
        </div>
        <div className="pp-assistant-actions">
          <select
            aria-label="Conversation language"
            className="pp-lang-select"
            value={activeLanguage}
            onChange={(e) => {
              const nextLang = e.target.value;
              setActiveLanguage(nextLang);
              if (messages.length > 1) {
                const notice = getLocalizedCopy(nextLang).switchNotice;
                setMessages((current) => [...current, {
                  role: 'assistant',
                  text: notice,
                  citations: [],
                  mode: null,
                }]);
                setSpokenResponse(notice);
              }
            }}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.nativeLabel}
              </option>
            ))}
          </select>
          <VoiceReplyControls speechText={spokenResponse} language={activeLanguage} />
          {onMinimize && (
            <button
              type="button"
              className="pp-icon-button"
              onClick={onMinimize}
              aria-label="Minimize assistant"
              title="Minimize to launcher"
            >
              ▾
            </button>
          )}
          {onClose && <button type="button" className="pp-icon-button" onClick={onClose} aria-label="Close assistant">×</button>}
        </div>
      </header>

      <div className="pp-messages" aria-live="polite">
        {messages.map((message, index) => (
          <article className={`pp-message pp-message-${message.role}`} key={`${message.role}-${index}`}>
            {message.role === 'assistant'
              ? <StructuredMessageBody text={message.text} />
              : <p>{message.text}</p>}
            {Array.isArray(message.citations) && message.citations.length > 0 && (
              <p className="pp-citations">Based on: {[...new Set(message.citations.map(formatCitation))].join(' · ')}</p>
            )}
            {message.notice && <p className="pp-notice">{message.notice}</p>}
          </article>
        ))}
        {sending && <p className="pp-status" role="status">Looking up your answer…</p>}
        {error && <p className="pp-error" role="alert">{error}</p>}
        <div ref={messagesEndRef} />
      </div>

      <div className="pp-assistant-composer">
        <div className="pp-question-chips">
          {SUGGESTED_QUESTIONS.map((question) => (
            <button type="button" key={question} onClick={() => sendMessage(question)} disabled={sending}>
              {question}
            </button>
          ))}
        </div>
        <form
          className="pp-chat-form"
          onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
          }}
        >
          <label className="pp-sr-only" htmlFor="pp-question">Type your question</label>
          <input
            id="pp-question"
            maxLength={1000}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Ask in any supported language or share age, income, dependants..."
          />
          <VoiceAssistantControls onTranscript={setInput} language={activeLanguage} />
          <button type="submit" disabled={sending || !input.trim()}>Send</button>
        </form>
      </div>
    </section>
  );
}
