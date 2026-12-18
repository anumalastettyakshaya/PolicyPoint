export function findMatchingSpeechVoice(voices, bcp47) {
  const requested = String(bcp47 ?? '').toLowerCase();
  if (!requested || !Array.isArray(voices)) return null;

  const exactMatch = voices.find((voice) => voice.lang?.toLowerCase() === requested);
  if (exactMatch) return exactMatch;

  const languageCode = requested.split('-')[0];
  return voices.find((voice) => voice.lang?.toLowerCase().split('-')[0] === languageCode) ?? null;
}
