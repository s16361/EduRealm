import type { VercelRequest, VercelResponse } from '@vercel/node';

const MODEL = 'gemini-3.1-flash-lite';
const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/interactions';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'Gemini is not configured. Add GEMINI_API_KEY to Vercel.' });

  const { message, grade } = req.body ?? {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'Message is required' });
  }
  if (message.length > 6000) {
    return res.status(400).json({ error: 'Please keep each question under 6,000 characters.' });
  }

  const prompt = [
    'You are EduRealm, a helpful, patient educational tutor.',
    `Explain concepts clearly for a learner studying at ${typeof grade === 'string' ? grade.slice(0, 40) : 'their school level'}.`,
    'Use age-appropriate language. Break difficult ideas into simple steps and examples.',
    'Help the learner understand instead of only giving an unexplained answer.',
    'If the question is unclear, ask one short clarifying question.',
    'Do not ask for personal information such as a full name, address, school login, password, or phone number.',
    '',
    'Learner question:',
    message.trim()
  ].join('\n');

  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'x-goog-api-key': key,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        input: prompt
      })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      console.error('Gemini API request failed:', response.status);
      if (response.status === 429) {
        return res.status(429).json({ error: 'Gemini free-tier limit reached. Please wait a little and try again.' });
      }
      if (response.status === 401 || response.status === 403) {
        return res.status(503).json({ error: 'Gemini rejected the API key. Check GEMINI_API_KEY in Vercel.' });
      }
      return res.status(502).json({ error: 'Gemini could not answer right now. Please try again.' });
    }

    const reply = typeof data?.output_text === 'string' ? data.output_text.trim() : '';
    if (!reply) return res.status(502).json({ error: 'Gemini returned an empty answer. Please try again.' });

    return res.status(200).json({ reply });
  } catch (error) {
    console.error('EduRealm tutor request failed:', error);
    return res.status(500).json({ error: 'Tutor request failed. Please try again.' });
  }
}
