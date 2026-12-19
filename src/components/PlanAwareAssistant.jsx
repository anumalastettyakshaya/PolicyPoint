import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { aiTrustAdapter } from '../services/aiTrustServiceAdapter.js';
import { useJourney } from '../context/JourneyContext.jsx';
import {
  buildSafeExternalChatHistory,
  buildAssessmentReviewSummary,
  extractAssessmentFieldsFromText,
  formatInrPlain,
  getAssessmentClarification,
  getAssessmentMissingFields,
  getAssessmentResumePrompt,
  isAssessmentConfirmationMessage,
  isAssessmentDeclineMessage,
  isAssessmentStartMessage,
  isAssessmentUpdateMessage,
  isPersonalizedCalculationQuestion,
} from '../ai/conversationAgent.js';
import {
  detectLanguageFromText,
  getSuggestedQuestions,
  getSuggestedQuestionsLabel,
  getLocalizedCopy,
  isPureLanguageSwitchRequest,
} from '../ai/languages.js';
import { getNavigationTarget, isAllowedNavigationTarget } from '../ai/chatIntent.js';
import { getAppLanguage, setAppLanguage } from '../i18n/i18n.js';
import VoiceAssistantControls, { VoiceReplyControls } from './VoiceAssistantControls.jsx';
import '../styles/aiTrustTools.css';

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

  if (blocks.length === 0) return <p className="notranslate">{text}</p>;
  return <div className="pp-message-blocks notranslate">{blocks}</div>;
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
  const { i18n } = useTranslation();
  const journey = useJourney?.() ?? null;
  const effectiveCalculationContext = calculationContext ?? journey?.calculationResult ?? null;
  const [localMessages, setLocalMessages] = useState([{
    role: 'assistant',
    text: getLocalizedCopy(getAppLanguage(i18n.language)).greeting,
    citations: [],
    mode: null,
  }]);
  const messages = journey?.chatMessages ?? localMessages;
  const setMessages = journey?.setChatMessages ?? setLocalMessages;
  const activeLanguage = getAppLanguage(i18n.language);
  const suggestedQuestions = getSuggestedQuestions(activeLanguage, {
    selectedProductName,
    hasCalculationResult: Boolean(effectiveCalculationContext),
  });

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [spokenResponse, setSpokenResponse] = useState('');
  const [suggestionsExpanded, setSuggestionsExpanded] = useState(true);
  const [error, setError] = useState('');
  const [assistantStatus, setAssistantStatus] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  useEffect(() => {
    if (typeof service.getPlanChatbotStatus !== 'function') return undefined;
    let active = true;
    service.getPlanChatbotStatus()
      .then((status) => {
        if (active) setAssistantStatus(status);
      })
      .catch((statusError) => {
        if (active) setAssistantStatus({ error: statusError.message });
      });
    return () => {
      active = false;
    };
  }, [service]);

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
          copy.assessmentValidationHeading,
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
      ].filter((line) => line !== null).join('\n'),
      citations: ['Live assessment engine'],
      mode: 'assessment-assistant',
      completed: true,
    };
  }

  async function sendMessage(value = input) {
    const message = value.trim();
    if (!message || sending) return;
    setError('');
    const detected = isPureLanguageSwitchRequest(message)
      ? detectLanguageFromText(message, activeLanguage)
      : { code: activeLanguage, switched: false };
    const turnLang = detected.code;
    if (detected.switched) {
      setAppLanguage(turnLang);
    }
    const copy = getLocalizedCopy(turnLang);
    setMessages((current) => [...current, { role: 'user', text: message }]);
    setInput('');
    setSending(true);

    try {
      const isOnAssessmentRoute = typeof window !== 'undefined' && window.location?.pathname === '/assess';
      const currentForm = journey?.assessmentForm ?? {};
      const currentFlow = journey?.assessmentConversation ?? { status: 'idle', pendingField: null };
      const assessmentIsActive = ['collecting', 'optional', 'confirming', 'paused'].includes(currentFlow.status);
      const explicitStart = isAssessmentStartMessage(message);
      const extraction = journey?.updateAssessmentFields
        ? extractAssessmentFieldsFromText(
          message,
          currentForm,
          messages.slice(-12),
          turnLang,
          { pendingField: assessmentIsActive ? currentFlow.pendingField : null },
        )
        : { updates: {}, goalUpdates: [], mergedForm: currentForm, fieldsMentioned: [], clarifications: [], confirmedYes: false, wantsCalculation: false };

      const isRecommendationAsk = /\b(recommend|suggest|which\s+plan|best\s+plan|help\s+me\s+(?:choose|pick|find))\b/i.test(message)
        && !/\b(fill|update|calculate|assessment|form)\b/i.test(message);
      const isFlowConfirmation = currentFlow.status === 'confirming'
        && (isAssessmentConfirmationMessage(message) || isAssessmentDeclineMessage(message));
      const isOptionalDecision = currentFlow.status === 'optional'
        && (isAssessmentConfirmationMessage(message) || isAssessmentDeclineMessage(message));
      const looksLikeAssessmentTurn = Boolean(journey?.updateAssessmentFields)
        && (explicitStart || isFlowConfirmation || isOptionalDecision
          || isAssessmentUpdateMessage(message, extraction, { isOnAssessmentRoute, isRecommendationAsk }));

      if (looksLikeAssessmentTurn) {
        if (!isOnAssessmentRoute) navigate('/assess');
        const hasUpdates = Object.keys(extraction.updates).length > 0 || extraction.goalUpdates.length > 0;
        if (hasUpdates) {
          journey.updateAssessmentFields(extraction.updates, extraction.goalUpdates);
        }
        const nextForm = extraction.mergedForm;
        const missing = getAssessmentMissingFields(nextForm, turnLang);
        const currentStatus = explicitStart || currentFlow.status === 'idle' || currentFlow.status === 'completed'
          ? 'collecting'
          : currentFlow.status;
        const clarification = getAssessmentClarification(extraction, turnLang);

        const appendAssessmentReply = (text, mode = 'assessment-assistant', citations = []) => {
          setMessages((current) => [...current, { role: 'assistant', text, citations, mode }]);
          setSpokenResponse(text);
        };
        const setFlow = (status, pendingField = null, needsClarification = false) => {
          journey.setAssessmentConversation?.({ status, pendingField, needsClarification });
        };
        const showReview = (intro = '') => {
          setFlow('confirming', 'confirmation');
          const text = [intro, buildAssessmentReviewSummary(nextForm, turnLang)].filter(Boolean).join('\n\n');
          appendAssessmentReply(text);
        };

        if (clarification) {
          const field = extraction.clarifications[0].field;
          const nextStatus = currentStatus === 'confirming'
            ? 'confirming'
            : currentStatus === 'optional'
              ? 'optional'
              : 'collecting';
          setFlow(nextStatus, field, true);
          const updated = extraction.fieldsMentioned.map((item) => `• ${item.label}`);
          appendAssessmentReply([
            ...(updated.length ? [copy.updatedHeading, ...updated, ''] : []),
            clarification,
          ].join('\n'));
          return;
        }

        if (currentStatus === 'confirming') {
          if (hasUpdates) {
            showReview(copy.updatedHeading);
            return;
          }
          if (isAssessmentConfirmationMessage(message)) {
            if (missing.length > 0) {
              setFlow('collecting', missing[0].key);
              appendAssessmentReply(`${copy.stillRequired([missing[0].label])}\n${missing[0].prompt}`);
              return;
            }
            const calcReply = await runLiveCalculationFromChat(nextForm, [], turnLang);
            if (calcReply) {
              if (calcReply.completed) setFlow('completed');
              setMessages((current) => [...current, calcReply]);
              setSpokenResponse(calcReply.text);
            }
            return;
          }
          setFlow('confirming', 'confirmation');
          appendAssessmentReply(copy.askCorrection);
          return;
        }

        if (currentStatus === 'optional') {
          if (isAssessmentDeclineMessage(message)) {
            showReview(copy.optionalSkipped);
            return;
          }
          if (extraction.wantsCalculation) {
            showReview();
            return;
          }
          if (isAssessmentConfirmationMessage(message) && !hasUpdates) {
            setFlow('optional', 'optional_detail');
            appendAssessmentReply(copy.askOptionalDetail);
            return;
          }
          if (hasUpdates) {
            setFlow('optional', 'optional_detail');
            const updated = extraction.fieldsMentioned.map((item) => `• ${item.label}`);
            appendAssessmentReply([
              copy.updatedHeading,
              ...updated,
              '',
              copy.assessmentOptionalContinue,
            ].join('\n'));
            return;
          }
          setFlow('optional', currentFlow.pendingField);
          appendAssessmentReply(copy.assessmentOptionalOffer);
          return;
        }

        if (currentFlow.status === 'completed' && hasUpdates && missing.length === 0) {
          showReview(copy.updatedHeading);
          return;
        }

        if (missing.length === 0) {
          if (extraction.wantsCalculation) {
            showReview();
          } else {
            setFlow('optional');
            appendAssessmentReply(copy.assessmentOptionalOffer);
          }
          return;
        }

        const updatedBullets = extraction.fieldsMentioned.map((item) => `• ${item.label}`);
        const nextMissing = missing[0];
        setFlow('collecting', nextMissing.key);
        const nextPrompt = nextMissing.prompt;
        const lines = [];
        if (updatedBullets.length > 0) {
          lines.push(copy.updatedHeading);
          lines.push(...updatedBullets);
          lines.push('');
        }
        lines.push(copy.stillRequired([nextMissing.label]));
        lines.push(nextPrompt);

        const assistantText = lines.join('\n');
        appendAssessmentReply(assistantText);
        return;
      }

      const navigationTarget = getNavigationTarget(message, { selectedProductId });
      if (navigationTarget) {
        navigate(navigationTarget);
        const label = copy.navigationLabels?.[navigationTarget] ?? getLocalizedCopy('en').navigationLabels[navigationTarget];
        const navigationText = (copy.navigationOpening ?? getLocalizedCopy('en').navigationOpening)(label);
        const resumeText = assessmentIsActive ? getAssessmentResumePrompt(currentFlow, currentForm, turnLang) : '';
        const assistantText = [navigationText, resumeText].filter(Boolean).join('\n\n');
        if (assessmentIsActive) {
          journey.setAssessmentConversation?.({ ...currentFlow, status: currentFlow.status === 'paused' ? 'collecting' : currentFlow.status });
        }
        setMessages((current) => [...current, {
          role: 'assistant',
          text: assistantText,
          citations: [],
          mode: assessmentIsActive ? 'assessment-assistant' : 'navigation',
        }]);
        setSpokenResponse(assistantText);
        return;
      }

      if (assessmentIsActive) {
        journey.setAssessmentConversation?.({ ...currentFlow, status: 'paused' });
      }
      const response = await service.askPlanChatbot({
        message,
        selectedProductId,
        calculationContext: isPersonalizedCalculationQuestion(message) ? effectiveCalculationContext : null,
        explanationMode,
        language: turnLang,
        history: buildSafeExternalChatHistory(messages),
      });
      if (isAllowedNavigationTarget(response.route)) {
        navigate(response.route);
      }
      const replyLanguage = response.language ?? turnLang;
      const resumeText = assessmentIsActive
        ? getAssessmentResumePrompt(currentFlow, currentForm, replyLanguage)
        : '';
      const assistantText = [response.answer, resumeText].filter(Boolean).join('\n\n');
      if (assessmentIsActive) {
        journey.setAssessmentConversation?.({ ...currentFlow, status: currentFlow.status === 'paused' ? 'collecting' : currentFlow.status });
      }
      setMessages((current) => [...current, {
        role: 'assistant',
        text: assistantText,
        citations: response.citations ?? [],
        notice: response.notice,
        mode: assessmentIsActive ? 'assessment-assistant' : response.mode,
      }]);
      setSpokenResponse(assistantText);
    } catch (requestError) {
      setError(requestError.message || 'The assistant could not answer this question.');
      const flow = journey?.assessmentConversation ?? { status: 'idle', pendingField: null };
      if (['collecting', 'optional', 'confirming', 'paused'].includes(flow.status)) {
        const resume = getAssessmentResumePrompt(flow, journey?.assessmentForm ?? {}, turnLang);
        setMessages((current) => [...current, {
          role: 'assistant',
          text: resume,
          citations: [],
          mode: 'assessment-assistant',
        }]);
        journey.setAssessmentConversation?.({ ...flow, status: flow.status === 'paused' ? 'collecting' : flow.status });
        setSpokenResponse(resume);
      }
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

      <div className="pp-messages notranslate" aria-live="polite">
        {assistantStatus?.error && (
          <p className="pp-notice" role="status">{assistantStatus.error}</p>
        )}
        {messages.map((message, index) => (
          <article className={`pp-message pp-message-${message.role}`} key={`${message.role}-${index}`}>
            {message.role === 'assistant'
              ? <StructuredMessageBody text={message.text} />
              : <p className="notranslate">{message.text}</p>}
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

      <div className="pp-assistant-composer notranslate">
        <section className="pp-suggestion-section" aria-label={getSuggestedQuestionsLabel(activeLanguage)}>
          <button
            type="button"
            className="pp-suggestion-toggle"
            aria-expanded={suggestionsExpanded}
            aria-controls="pp-question-chips"
            onClick={() => setSuggestionsExpanded((expanded) => !expanded)}
          >
            <span>{getSuggestedQuestionsLabel(activeLanguage)}</span>
            <ChevronDown
              className={`pp-suggestion-chevron${suggestionsExpanded ? ' is-expanded' : ''}`}
              size={17}
              aria-hidden="true"
            />
          </button>
          <div
            id="pp-question-chips"
            className={`pp-question-chips-panel${suggestionsExpanded ? ' is-expanded' : ''}`}
            aria-hidden={!suggestionsExpanded}
          >
            <div className="pp-question-chips-panel-inner">
              <div className="pp-question-chips">
                {suggestedQuestions.map((question) => (
                  <button
                    type="button"
                    key={question}
                    onClick={() => sendMessage(question)}
                    disabled={sending}
                    tabIndex={suggestionsExpanded ? 0 : -1}
                  >
                    {question}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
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
            className="notranslate"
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
