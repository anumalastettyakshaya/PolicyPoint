export default function status(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method not allowed.', code: 'METHOD_NOT_ALLOWED' });
    return;
  }

  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);
  res.status(200).json({
    mode: geminiConfigured ? 'gemini-configured' : 'grounded-fallback',
    geminiConfigured,
    providerValidation: 'not-checked',
    model: geminiConfigured ? process.env.GEMINI_MODEL ?? 'gemini-3.1-flash-lite' : null,
  });
}
