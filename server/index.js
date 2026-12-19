import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { readFile } from 'node:fs/promises';
import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import advisorRoutes from './routes/advisorRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import productRoutes from './routes/productRoutes.js';
import engineRoutes from './routes/engineRoutes.js';
import { createPlanChatService } from '../src/ai/answerEngine.js';
import { createAiChatHandler } from '../src/server/aiChatRoute.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const aiKnowledgeBase = {
  products: JSON.parse(await readFile(new URL('../src/ai/knowledge-base/products.json', import.meta.url), 'utf8')),
  glossary: await readFile(new URL('../src/ai/knowledge-base/glossary.md', import.meta.url), 'utf8'),
  assistantData: JSON.parse(await readFile(new URL('../src/ai/knowledge-base/assistant-data.json', import.meta.url), 'utf8')),
};
const chatService = createPlanChatService({
  apiKey: process.env.GEMINI_API_KEY ?? '',
  model: process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite',
  fallbackModels: ['gemini-3-flash-preview', 'gemini-flash-lite-latest'],
  knowledgeBase: aiKnowledgeBase,
  onProviderError: (error) => console.error(`[assistant] ${error.message}`),
});

app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'PolicyPlan Backend (Member A)', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/advisors', advisorRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/products', productRoutes);
app.use('/api/engine', engineRoutes);

app.get('/api/ai/status', (_req, res) => {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  res.json({
    mode: geminiConfigured ? 'gemini-configured' : 'grounded-fallback',
    geminiConfigured,
    providerValidation: 'not-checked',
    model: geminiConfigured ? process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite' : null,
  });
});
app.post('/api/ai/chat', createAiChatHandler({ chatService }));

app.use((err, req, res, next) => {
  console.error('[PolicyPlan Backend Error]:', err);
  res.status(err.status || 500).json({ message: err.message || 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`PolicyPlan Express API running on http://localhost:${PORT}/api`);
});
