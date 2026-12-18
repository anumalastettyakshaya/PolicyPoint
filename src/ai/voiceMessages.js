const VOICE_MESSAGES = {
  en: {
    unsupported: 'Voice typing is not supported in this browser. You can still type your question.',
    denied: 'Microphone access was not allowed. Allow microphone access for this site, then try again.',
    noMicrophone: 'No microphone was found. Connect a microphone and try again.',
    noSpeech: 'No speech was detected. Check your microphone input and try again.',
    network: 'The browser speech-recognition service is unreachable. Check your internet connection or try Chrome/Edge; you can still type your question.',
    languageUnsupported: (language) => `This browser cannot recognize ${language} speech. Choose another language or type your answer.`,
    failed: 'Voice typing could not start. Check microphone permissions and try again, or type your question.',
    cancelled: 'Voice typing was cancelled. You can try again or type your question.',
    missingVoice: (language) => `This device has no ${language} text-to-speech voice installed. The app will not use another language's voice because it would sound incorrect. Check Windows Settings > Time & language > Language & region > language options for speech features, then restart the browser.`,
    speechFailed: 'Read-aloud could not play. Check the device audio output and installed speech voices.',
  },
  hi: {
    unsupported: 'इस ब्राउज़र में आवाज़ से लिखना समर्थित नहीं है। आप अपना सवाल टाइप कर सकते हैं।',
    denied: 'माइक्रोफ़ोन की अनुमति नहीं मिली। इस साइट के लिए माइक्रोफ़ोन अनुमति दें और फिर कोशिश करें।',
    noMicrophone: 'माइक्रोफ़ोन नहीं मिला। माइक्रोफ़ोन जोड़कर फिर कोशिश करें।',
    noSpeech: 'कोई आवाज़ नहीं मिली। माइक्रोफ़ोन इनपुट जाँचकर फिर कोशिश करें।',
    network: 'ब्राउज़र की वाक्-पहचान सेवा तक पहुँचा नहीं जा सका। इंटरनेट जाँचें या Chrome/Edge आज़माएँ। आप सवाल टाइप भी कर सकते हैं।',
    languageUnsupported: (language) => `यह ब्राउज़र ${language} भाषा की आवाज़ पहचान नहीं सकता। दूसरी भाषा चुनें या जवाब टाइप करें।`,
    failed: 'आवाज़ से लिखना शुरू नहीं हो सका। माइक्रोफ़ोन अनुमति जाँचें या सवाल टाइप करें।',
    cancelled: 'आवाज़ से लिखना रद्द किया गया। फिर कोशिश करें या सवाल टाइप करें।',
    missingVoice: (language) => `इस डिवाइस पर ${language} टेक्स्ट-टू-स्पीच आवाज़ इंस्टॉल नहीं है। गलत उच्चारण से बचने के लिए दूसरी भाषा की आवाज़ से पढ़ना रोक दिया गया है। Windows Settings > Time & language > Language & region में भाषा के speech विकल्प देखें और ब्राउज़र फिर शुरू करें।`,
    speechFailed: 'जोर से पढ़ना नहीं चल पाया। डिवाइस का ऑडियो आउटपुट और इंस्टॉल की गई आवाज़ें जाँचें।',
  },
  te: {
    unsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ టైపింగ్‌కు మద్దతు లేదు. మీరు మీ ప్రశ్నను టైప్ చేయవచ్చు.',
    denied: 'మైక్రోఫోన్ అనుమతి రాలేదు. ఈ సైట్‌కు మైక్రోఫోన్ అనుమతించి మళ్లీ ప్రయత్నించండి.',
    noMicrophone: 'మైక్రోఫోన్ కనబడలేదు. మైక్రోఫోన్‌ను కనెక్ట్ చేసి మళ్లీ ప్రయత్నించండి.',
    noSpeech: 'మాట వినబడలేదు. మైక్రోఫోన్ ఇన్‌పుట్‌ను తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
    network: 'బ్రౌజర్ స్పీచ్-రికగ్నిషన్ సేవను చేరుకోలేకపోయింది. ఇంటర్నెట్‌ను తనిఖీ చేయండి లేదా Chrome/Edge ప్రయత్నించండి. ప్రశ్నను టైప్ కూడా చేయవచ్చు.',
    languageUnsupported: (language) => `ఈ బ్రౌజర్ ${language} మాటను గుర్తించలేకపోయింది. మరో భాషను ఎంచుకోండి లేదా సమాధానాన్ని టైప్ చేయండి.`,
    failed: 'వాయిస్ టైపింగ్ ప్రారంభం కాలేదు. మైక్రోఫోన్ అనుమతులను తనిఖీ చేయండి లేదా ప్రశ్నను టైప్ చేయండి.',
    cancelled: 'వాయిస్ టైపింగ్ రద్దు చేయబడింది. మళ్లీ ప్రయత్నించండి లేదా ప్రశ్నను టైప్ చేయండి.',
    missingVoice: (language) => `ఈ పరికరంలో ${language} టెక్స్ట్-టు-స్పీచ్ వాయిస్ ఇన్‌స్టాల్ కాలేదు. తప్పు ఉచ్చారణ రాకుండా మరో భాష వాయిస్‌తో చదవడాన్ని ఆపాము. Windows Settings > Time & language > Language & region లో ఆ భాష speech options చూడండి; తర్వాత బ్రౌజర్‌ను మళ్లీ ప్రారంభించండి.`,
    speechFailed: 'చదివి వినిపించడం సాధ్యం కాలేదు. పరికర ఆడియో అవుట్‌పుట్ మరియు ఇన్‌స్టాల్ చేసిన వాయిస్‌లను తనిఖీ చేయండి.',
  },
};

function getMessages(language) {
  return VOICE_MESSAGES[language] ?? VOICE_MESSAGES.en;
}

export function getVoiceRecognitionMessage(errorCode, language = 'en', languageLabel = language) {
  const messages = getMessages(language);
  if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') return messages.denied;
  if (errorCode === 'audio-capture') return messages.noMicrophone;
  if (errorCode === 'no-speech') return messages.noSpeech;
  if (errorCode === 'network') return messages.network;
  if (errorCode === 'language-not-supported') return messages.languageUnsupported(languageLabel);
  if (errorCode === 'aborted') return messages.cancelled;
  return messages.failed;
}

export function getMissingVoiceMessage(language = 'en', languageLabel = language) {
  return getMessages(language).missingVoice(languageLabel);
}

export function getSpeechSynthesisErrorMessage(language = 'en') {
  return getMessages(language).speechFailed;
}

export function getVoiceUnsupportedMessage(language = 'en') {
  return getMessages(language).unsupported;
}
