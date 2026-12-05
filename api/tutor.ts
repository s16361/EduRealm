import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) return res.status(503).json({ error: 'AI tutor is not configured' });
  const { message, grade } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) return res.status(400).json({ error: 'Message is required' });
  try {
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'HTTP-Referer': 'https://edurealm.vercel.app', 'X-Title': 'EduRealm' },
      body: JSON.stringify({ model: 'openai/gpt-4o-mini', messages: [{ role: 'system', content: `You are EduRealm, a friendly educational tutor. Explain clearly at the learner's level: ${grade || 'general'}. Encourage understanding, show steps, and never just give unexplained answers.` }, { role: 'user', content: message }], temperature: 0.6 })
    });
    if (!response.ok) return res.status(502).json({ error: 'AI provider request failed' });
    const data = await response.json();
    return res.status(200).json({ reply: data.choices?.[0]?.message?.content ?? 'I could not create a reply.' });
  } catch { return res.status(500).json({ error: 'Tutor request failed' }); }
}
