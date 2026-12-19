import { readFile } from 'node:fs/promises';
import { createPlanChatService } from '../src/ai/answerEngine.js';

const knowledgeBase = {
  products: JSON.parse(await readFile(new URL('../src/ai/knowledge-base/products.json', import.meta.url), 'utf8')),
  glossary: await readFile(new URL('../src/ai/knowledge-base/glossary.md', import.meta.url), 'utf8'),
  assistantData: JSON.parse(await readFile(new URL('../src/ai/knowledge-base/assistant-data.json', import.meta.url), 'utf8')),
};

const chatService = createPlanChatService({
  apiKey: process.env.GEMINI_API_KEY ?? '',
  model: process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite',
  fallbackModels: ['gemini-3-flash-preview', 'gemini-flash-lite-latest'],
  knowledgeBase,
  onProviderError: (error) => console.error(`[assistant] ${error.message}`),
});

export default chatService;
