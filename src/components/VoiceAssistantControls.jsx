import React, { useEffect, useRef, useState } from 'react';
import { detectLanguageFromText, getLanguageMeta } from '../ai/languages.js';
import {
  getMissingVoiceMessage,
  getSpeechSynthesisErrorMessage,
  getVoiceRecognitionMessage,
  getVoiceUnsupportedMessage,
} from '../ai/voiceMessages.js';
import { findMatchingSpeechVoice, splitSpeechText } from '../ai/voiceSupport.js';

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
      setMessage(getVoiceUnsupportedMessage(language));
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
      setMessage(getVoiceRecognitionMessage(event.error, language, langMeta.label));
    };
    recognition.onend = () => setListening(false);
    recognitionRef.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch (error) {
      setListening(false);
      const errorName = error?.name;
      const errorCode = errorName === 'NotAllowedError' || errorName === 'SecurityError'
        ? 'not-allowed'
        : errorName === 'NotFoundError' || errorName === 'DevicesNotFoundError'
          ? 'audio-capture'
          : errorName === 'InvalidStateError'
            ? 'aborted'
            : 'unknown';
      setMessage(getVoiceRecognitionMessage(errorCode, language, langMeta.label));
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

export function VoiceReplyControls({ speechText, language = 'en' }) {
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [voicesReady, setVoicesReady] = useState(0);
  const [voiceNotice, setVoiceNotice] = useState('');
  const playbackRef = useRef(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis?.addEventListener) return undefined;
    const onVoicesChanged = () => setVoicesReady((n) => n + 1);
    window.speechSynthesis.addEventListener('voiceschanged', onVoicesChanged);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', onVoicesChanged);
  }, []);

  useEffect(() => {
    if (!speechText || muted || typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    playbackRef.current = null;
    window.speechSynthesis.cancel();
    setPaused(false);
    setVoiceNotice('');
    const spoken = cleanTextForSpeech(speechText);
    if (!spoken) return undefined;
    const detectedCode = detectLanguageFromText(speechText, language).code;
    const detectedLanguage = getLanguageMeta(detectedCode);
    const bcp47 = detectedLanguage.bcp47;
    const matchedVoice = findMatchingSpeechVoice(window.speechSynthesis.getVoices(), bcp47);
    if (!matchedVoice) {
      setVoiceNotice(getMissingVoiceMessage(detectedCode, detectedLanguage.label));
      return undefined;
    }

    const chunks = splitSpeechText(spoken);
    const playback = { chunkIndex: 0, utterance: null };
    playbackRef.current = playback;
    setVoiceNotice('');

    const speakNextChunk = () => {
      if (playbackRef.current !== playback) return;
      if (playback.chunkIndex >= chunks.length) {
        playbackRef.current = null;
        setPaused(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(chunks[playback.chunkIndex]);
      playback.chunkIndex += 1;
      playback.utterance = utterance;
      utterance.lang = bcp47;
      utterance.voice = matchedVoice;
      utterance.rate = 0.9;
      utterance.onend = speakNextChunk;
      utterance.onerror = () => {
        if (playbackRef.current !== playback) return;
        playbackRef.current = null;
        setPaused(false);
        setVoiceNotice(getSpeechSynthesisErrorMessage(detectedCode));
      };
      window.speechSynthesis.speak(utterance);
    };

    speakNextChunk();
    return () => {
      if (playbackRef.current !== playback) return;
      playbackRef.current = null;
      window.speechSynthesis.cancel();
    };
  }, [speechText, muted, language, voicesReady]);

  useEffect(() => () => {
    playbackRef.current = null;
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
    playbackRef.current = null;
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
