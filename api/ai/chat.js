import { createAiChatHandler } from '../../src/server/aiChatRoute.js';
import chatService from '../../server/aiChatService.js';

const handleChat = createAiChatHandler({ chatService });

export default function chat(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }
  return handleChat(req, res);
}
