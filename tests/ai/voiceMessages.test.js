import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getMissingVoiceMessage,
  getSpeechSynthesisErrorMessage,
  getVoiceRecognitionMessage,
  getVoiceUnsupportedMessage,
} from '../../src/ai/voiceMessages.js';
import { findMatchingSpeechVoice, splitSpeechText } from '../../src/ai/voiceSupport.js';

test('reports browser speech-recognition network failures with an actionable fallback', () => {
  const message = getVoiceRecognitionMessage('network', 'en', 'English');
  assert.match(message, /speech-recognition service is unreachable/i);
  assert.match(message, /type your question/i);
});

test('localizes speech-recognition errors for Hindi and Telugu', () => {
  assert.match(getVoiceRecognitionMessage('no-speech', 'hi'), /कोई आवाज़ नहीं मिली/);
  assert.match(getVoiceRecognitionMessage('network', 'te'), /ఇంటర్నెట్‌ను తనిఖీ చేయండి/);
});

test('reports missing Hindi and Telugu synthesis voices and rejects wrong-language fallback', () => {
  const hindi = getMissingVoiceMessage('hi', 'Hindi');
  const telugu = getMissingVoiceMessage('te', 'Telugu');
  assert.match(hindi, /Windows Settings/);
  assert.match(telugu, /Windows Settings/);
  assert.match(telugu, /తప్పు ఉచ్చారణ/);
  assert.equal(findMatchingSpeechVoice([{ lang: 'en-US' }], 'te-IN'), null);
});

test('selects only exact or same-language speech synthesis voices', () => {
  const voices = [
    { name: 'English Voice', lang: 'en-US' },
    { name: 'Telugu Voice', lang: 'te-IN' },
    { name: 'Telugu Voice Variant', lang: 'te' },
  ];
  assert.equal(findMatchingSpeechVoice(voices, 'te-IN'), voices[1]);
  assert.equal(findMatchingSpeechVoice([voices[2]], 'te-XX'), voices[2]);
  assert.equal(findMatchingSpeechVoice(voices, 'hi-IN'), null);
});

test('splits long speech into bounded chunks without dropping text', () => {
  const text = `${'HLV helps families plan. '.repeat(30)}తెలుగు వాక్యం.`;
  const chunks = splitSpeechText(text, 80);

  assert.ok(chunks.length > 1);
  assert.ok(chunks.every((chunk) => chunk.length <= 80));
  assert.equal(chunks.join(' '), text.trim());
});

test('uses the Telugu locale and never substitutes an English voice for Telugu speech', () => {
  const voices = [
    { name: 'English Voice', lang: 'en-US' },
    { name: 'Telugu Voice', lang: 'te-IN' },
  ];
  assert.equal(findMatchingSpeechVoice(voices, 'te-IN'), voices[1]);
  assert.equal(findMatchingSpeechVoice([voices[0]], 'te-IN'), null);
});

test('provides messages for unavailable APIs and synthesis playback failures', () => {
  assert.match(getVoiceUnsupportedMessage('en'), /not supported/i);
  assert.match(getSpeechSynthesisErrorMessage('en'), /audio output/i);
});
