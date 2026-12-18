import React, { useEffect, useRef, useState } from 'react';
import { detectLanguageFromText, getLanguageMeta } from '../ai/languages.js';

function getRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition ?? window.webkitSpeechRecognition ?? null;
}

export default function VoiceAssistantControls({ onTranscript, language = 'en' }) {
  const [listening, setListening] = useState(false);
  const [message, setMessage] = useState('');
  const recognitionRef = useRef(null);
  const Recognition = getRecognitionConstructor();
  const langMeta = getLanguageMeta(language);

  useEffect(() => () => {
    recognitionRef.current?.stop();
  }, []);

  function startListening() {
    if (!Recognition) {
      setMessage('Voice typing is not supported in this browser. You can still type your question.');
      return;
    }

    setMessage(`Listening in ${langMeta.label} (${langMeta.nativeLabel})… Allow microphone access if prompted.`);
    const recognition = new Recognition();
    recognition.lang = langMeta.bcp47;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        onTranscript(transcript);
        setMessage(`Voice captured (${langMeta.label}). Review it, then send.`);
      }
    };
    recognition.onerror = (event) => {
      setListening(false);
      setMessage(event.error === 'not-allowed' || event.error === 'service-not-allowed'
        ? 'Microphone access was not allowed. You can still type your question.'
        : event.error === 'language-not-supported'
          ? `This browser cannot recognize ${langMeta.label} speech. Choose another language or type your answer.`
        : 'Voice typing could not start. You can still type your question.');
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setListening(false);
      setMessage('The microphone could not be started. You can still type your question.');
    }
  }

  return (
    <>
      <button
        type="button"
        className="pp-mic-button"
        onClick={listening ? () => recognitionRef.current?.stop() : startListening}
        aria-label={listening ? 'Stop voice typing' : 'Use voice typing'}
        title={listening ? 'Stop voice typing' : 'Speak your question'}
      >
        <span aria-hidden="true">{listening ? '■' : '🎙'}</span>
      </button>
      {message && <span className="pp-voice-status" role="status">{message}</span>}
      {!Recognition && !message && (
        <span className="pp-voice-status" role="status">Voice typing is not available; type your question.</span>
      )}
    </>
  );
}

function cleanTextForSpeech(raw) {
  return String(raw ?? '')
    .replace(/\|[\s-]+\|/g, ' ')
    .replace(/\|/g, ', ')
    .replace(/[•]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickMatchingVoice(bcp47) {
  if (typeof window === 'undefined' || !window.speechSynthesis?.getVoices) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices?.length) return null;
  const exact = voices.find((v) => v.lang?.toLowerCase() === bcp47.toLowerCase());
  if (exact) return exact;
  const prefix = bcp47.split('-')[0].toLowerCase();
  return voices.find((v) => v.lang?.toLowerCase().startsWith(prefix)) ?? null;
}

export function VoiceReplyControls({ speechText, language = 'en' }) {
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [voicesReady, setVoicesReady] = useState(0);
  const [voiceNotice, setVoiceNotice] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis?.addEventListener) return undefined;
    const onVoicesChanged = () => setVoicesReady((n) => n + 1);
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
  }, []);

  useEffect(() => {
    if (!speechText || muted || typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    window.speechSynthesis.cancel();
    setPaused(false);
    const spoken = cleanTextForSpeech(speechText);
    if (!spoken) return undefined;
    const detectedCode = detectLanguageFromText(speechText, language).code;
    const bcp47 = getLanguageMeta(detectedCode).bcp47;
    const utterance = new SpeechSynthesisUtterance(spoken);
    utterance.lang = bcp47;
    const matchedVoice = pickMatchingVoice(bcp47);
    if (matchedVoice) utterance.voice = matchedVoice;
    setVoiceNotice(matchedVoice ? '' : `No installed ${getLanguageMeta(detectedCode).label} voice was found. Your browser may use its default voice.`);
    // Slightly slower rate so explanations remain clear for all listeners
    utterance.rate = 0.9;
    utterance.onend = () => setPaused(false);
    utterance.onerror = () => setPaused(false);
    window.speechSynthesis.speak(utterance);
    return () => window.speechSynthesis.cancel();
  }, [speechText, muted, language, voicesReady]);

  useEffect(() => () => {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
  }, []);

  function togglePause() {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    if (paused) {
      window.speechSynthesis.resume();
      setPaused(false);
    } else if (window.speechSynthesis.speaking) {
      window.speechSynthesis.pause();
      setPaused(true);
    }
  }

  function stopSpeaking() {
    if (typeof window !== 'undefined') window.speechSynthesis?.cancel();
    setPaused(false);
  }

  return (
    <div className="pp-speech-output-controls">
      <button
        type="button"
        className="pp-icon-button pp-speech-button"
        aria-pressed={!muted}
        onClick={() => {
          setMuted((value) => !value);
          setPaused(false);
        }}
      >
        {muted ? 'Read aloud' : 'Mute'}
      </button>
      {!muted && (
        <button
          type="button"
          className="pp-icon-button pp-speech-button"
          onClick={togglePause}
        >
          {paused ? 'Resume' : 'Pause'}
        </button>
      )}
      {!muted && voiceNotice && <span className="pp-voice-status" role="status">{voiceNotice}</span>}
      <button type="button" className="pp-icon-button pp-speech-button" onClick={stopSpeaking}>Stop audio</button>
      {typeof window !== 'undefined' && !window.speechSynthesis && (
        <p className="pp-status">Text-to-speech is unsupported in this browser.</p>
      )}
    </div>
  );
}
