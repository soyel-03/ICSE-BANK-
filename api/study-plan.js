export default function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const {
    examDate,
    physicsRemaining,
    chemistryRemaining,
    mathematicsRemaining,
    hoursPerDay,
    studyDays
  } = req.body || {};

  if (!examDate) return res.status(400).json({ error: 'examDate is required' });

  const exam = new Date(examDate + 'T23:59:59');
  const now  = new Date();
  const daysLeft = Math.max(0, Math.ceil((exam - now) / 86400000));

  const p     = clamp(physicsRemaining);
  const c     = clamp(chemistryRemaining);
  const m     = clamp(mathematicsRemaining);
  const total = Math.max(1, p + c + m);
  const hours = Math.max(1, Math.min(12, Number(hoursPerDay) || 3));
  const sd    = Math.max(5, Math.min(7,  Number(studyDays)   || 6));
  const weeklyHours = round(hours * sd);

  const subjectHours = {
    Physics:     round(weeklyHours * p / total),
    Chemistry:   round(weeklyHours * c / total),
    Mathematics: round(weeklyHours * m / total)
  };

  const weeklyPlan = [
    { day: 'Mon', task: 'Physics concepts + recall' },
    { day: 'Tue', task: 'Mathematics methods + practice' },
    { day: 'Wed', task: 'Chemistry concepts + equations' },
    { day: 'Thu', task: 'Mixed problem practice' },
    { day: 'Fri', task: 'Chapter completion + revision' },
    { day: 'Sat', task: 'Weekly test + error corrections' },
    { day: 'Sun', task: 'Light recall, planning or rest' }
  ];

  res.json({
    daysLeft,
    weeklyHours,
    subjectHours,
    weeklyPlan,
    note: 'Allocation is weighted by reported syllabus remaining. Adjust for school classes, assessment dates, rest and chapter difficulty.'
  });
}

function clamp(n) { return Math.max(0, Math.min(100, Number(n) || 0)); }
function round(n) { return Math.round(n * 10) / 10; }
