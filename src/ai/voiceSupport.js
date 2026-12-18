export function findMatchingSpeechVoice(voices, bcp47) {
  const requested = String(bcp47 ?? '').toLowerCase();
  if (!requested || !Array.isArray(voices)) return null;

  const exactMatch = voices.find((voice) => voice.lang?.toLowerCase() === requested);
  if (exactMatch) return exactMatch;

  const languageCode = requested.split('-')[0];
  return voices.find((voice) => voice.lang?.toLowerCase().split('-')[0] === languageCode) ?? null;
}

export function splitSpeechText(text, maxLength = 220) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences = normalized.match(/[^.!?।॥]+[.!?।॥]?/gu) ?? [normalized];
  const chunks = [];
  let current = '';

  const appendWord = (word) => {
    if (Array.from(word).length > maxLength) {
      if (current) chunks.push(current);
      current = '';
      const characters = Array.from(word);
      for (let index = 0; index < characters.length; index += maxLength) {
        chunks.push(characters.slice(index, index + maxLength).join(''));
      }
      return;
    }

    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxLength && current) {
      chunks.push(current);
      current = word;
    } else {
      current = candidate;
    }
  };

  sentences.forEach((sentence) => {
    const words = sentence.trim().split(/\s+/).filter(Boolean);
    for (const word of words) {
      appendWord(word);
    }
  });
  if (current) chunks.push(current);

  return chunks;
}
