export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { answers } = req.body || {};
  let score = 0;
  const feedback = [];

  if (Array.isArray(answers)) {
    for (const a of answers) {
      if (a.questionId === 'work-unit') {
        if (typeof a.answer === 'string' && a.answer.toLowerCase() === 'joule') {
          score = 1;
        } else {
          feedback.push('Review work, energy and SI units: the SI unit of work is joule (J).');
        }
      }
    }
  }

  if (score === 1) {
    feedback.push('Correct: work is measured in joules. Keep practising units and formula applications.');
  }

  res.json({ score, maxMarks: 1, feedback });
}
