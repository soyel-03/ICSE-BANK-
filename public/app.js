/* =============================================================
   ICSE BANK 2027 — app.js
   Supabase-powered: auth · study-plan persistence · leaderboard
   ============================================================= */

// ─── Supabase client ──────────────────────────────────────────────────────────
const sb = supabase.createClient(
  'https://leosxeskzrtrvfgrcfqz.supabase.co',
  'sb_publishable_TvPcsE04P-f2SepMJ-HXfg_nbXMys08'
);

let currentUser = null;

// ─── Auth state listener ──────────────────────────────────────────────────────
sb.auth.onAuthStateChange(async (_event, session) => {
  currentUser = session?.user || null;
  updateAuthUI();
  if (currentUser) await loadSavedPlan();
  await loadLeaderboard();
});

function updateAuthUI() {
  const navBtn    = document.querySelector('.nav-btn');
  const regMsg    = document.getElementById('regMsg');
  const submitBtn = document.getElementById('authSubmitBtn');

  if (currentUser) {
    const name = currentUser.user_metadata?.display_name
      || currentUser.email?.split('@')[0] || 'Student';

    navBtn.textContent = `👤 ${name}`;
    navBtn.removeAttribute('href');
    navBtn.onclick = e => { e.preventDefault(); document.getElementById('register').scrollIntoView({ behavior: 'smooth' }); };

    if (regMsg) regMsg.innerHTML = `
      <div class="auth-success">
        <b>✓ Signed in as ${esc(name)}</b>
        <small>${esc(currentUser.email)}</small>
        <button class="btn primary" onclick="handleSignOut()" style="margin-top:12px;font-size:12px;padding:10px 18px;width:100%">Sign out</button>
      </div>`;
    if (submitBtn) submitBtn.style.display = 'none';

  } else {
    navBtn.textContent = 'Get started ↗';
    navBtn.setAttribute('href', '#register');
    navBtn.onclick = null;
    if (regMsg) regMsg.innerHTML = '';
    if (submitBtn) submitBtn.style.display = '';
  }
}

async function handleSignOut() { await sb.auth.signOut(); }

function esc(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])
  );
}

// ─── Study plan persistence ───────────────────────────────────────────────────
async function loadSavedPlan() {
  if (!currentUser) return;
  try {
    const { data } = await sb.from('study_plans').select('*').eq('user_id', currentUser.id).single();
    if (!data) return;
    document.getElementById('examDate').value = data.exam_date || '';
    document.getElementById('pRemain').value  = data.physics_remaining    ?? 60;
    document.getElementById('cRemain').value  = data.chemistry_remaining  ?? 60;
    document.getElementById('mRemain').value  = data.mathematics_remaining?? 60;
    document.getElementById('hours').value    = data.hours_per_day        ?? 3;
    document.getElementById('days').value     = data.study_days           ?? 6;
  } catch (_) {}
}

async function savePlan(d) {
  if (!currentUser) return;
  try {
    await sb.from('study_plans').upsert({
      user_id:               currentUser.id,
      exam_date:             d.examDate,
      physics_remaining:     d.physicsRemaining,
      chemistry_remaining:   d.chemistryRemaining,
      mathematics_remaining: d.mathematicsRemaining,
      hours_per_day:         d.hoursPerDay,
      study_days:            d.studyDays,
      updated_at:            new Date().toISOString()
    }, { onConflict: 'user_id' });
  } catch (_) {}
}

// ─── Leaderboard ──────────────────────────────────────────────────────────────
async function loadLeaderboard() {
  try {
    const { data } = await sb.from('test_results')
      .select('display_name, score, max_marks')
      .order('score', { ascending: false })
      .limit(10);
    renderLeaderboard(data || []);
  } catch (_) { renderLeaderboard([]); }
}

function renderLeaderboard(results) {
  const card = document.querySelector('.rank-card');
  if (!card) return;
  const disc = card.querySelector('.disclaimer');
  card.querySelectorAll('.leader-row').forEach(r => r.remove());
  card.querySelectorAll('.lb-empty').forEach(r => r.remove());

  if (results.length === 0) {
    const el = document.createElement('div');
    el.className = 'lb-empty';
    el.style.cssText = 'padding:24px 0;text-align:center;color:#78837a;font-size:12px;line-height:1.7';
    el.textContent = 'No scores yet — take the sample test to be first!';
    disc ? card.insertBefore(el, disc) : card.appendChild(el);
  } else {
    results.forEach((r, i) => {
      const row = document.createElement('div');
      row.className = 'leader-row';
      row.innerHTML = `<span class="medal">${String(i+1).padStart(2,'0')}</span><span>${esc(r.display_name)}</span><b>${r.score} / ${r.max_marks}</b>`;
      disc ? card.insertBefore(row, disc) : card.appendChild(row);
    });
  }
  if (disc) disc.textContent = results.length > 0
    ? 'Live rankings · Take the test to appear here.'
    : 'Take a test to appear on the leaderboard.';
}

async function saveTestResult(score, maxMarks, subject = 'Physics') {
  if (!currentUser) return;
  const displayName = currentUser.user_metadata?.display_name
    || currentUser.email?.split('@')[0] || 'Anonymous';
  try {
    await sb.from('test_results').insert({ user_id: currentUser.id, display_name: displayName, score, max_marks: maxMarks, subject });
    await loadLeaderboard();
  } catch (_) {}
}

// ─── Chapter library modal ────────────────────────────────────────────────────
const chapterMap = {
  physics:     ['Force','Work, Energy and Power','Machines','Refraction of Light at Plane Surfaces','Refraction Through Lenses','Spectrum','Sound','Electricity','Electricity in the Home','Electromagnetism','Radioactivity'],
  chemistry:   ['Periodic Table','Chemical Bonding','Acids, Bases and Salts','Analytical Chemistry','Electrolysis','Metallurgy','Study of Compounds','Organic Chemistry','Mole Concept and Stoichiometry'],
  mathematics: ['Goods and Services Tax','Banking','Shares and Dividends','Linear Inequations','Quadratic Equations','Ratio and Proportion','Rational Expressions','Remainder and Factor Theorems','Matrices','Coordinate Geometry','Similarity','Circles','Trigonometry','Mensuration','Statistics','Probability']
};
const subNames = { physics:'Physics', chemistry:'Chemistry', mathematics:'Mathematics' };

document.querySelectorAll('[data-subject]').forEach(a =>
  a.addEventListener('click', e => { e.preventDefault(); openSubject(a.dataset.subject); })
);

const modal = document.getElementById('chapterModal');
document.getElementById('modalClose').addEventListener('click', () => modal.classList.remove('open'));
modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });

function openSubject(id) {
  const chapters = chapterMap[id] || [];
  document.getElementById('chapterContent').innerHTML = `
    <div class="kicker">STUDY LIBRARY / ${esc(subNames[id]?.toUpperCase() || '')}</div>
    <h2>${esc(subNames[id] || '')} · Class 10</h2>
    <p style="color:#627268;line-height:1.6">Full reviewed notes, diagrams and question sets are being developed chapter by chapter.</p>
    <div class="chapter-list">
      ${chapters.map((c,i) => `<div class="chapter-item"><b>${String(i+1).padStart(2,'0')} · ${esc(c)}</b><small>Concepts · Visual guide · Formulae / reactions · Worked examples · Practice</small></div>`).join('')}
    </div>
    <div class="chapter-note"><b>Content integrity note:</b> This list is a provisional topic map. Verify against the official ICSE 2027 syllabus and your prescribed book edition before marking complete.</div>`;
  modal.classList.add('open');
}

// ─── Study planner ────────────────────────────────────────────────────────────
const examDateEl = document.getElementById('examDate');
const todayDate  = new Date();
todayDate.setMinutes(todayDate.getMinutes() - todayDate.getTimezoneOffset());
examDateEl.min   = todayDate.toISOString().slice(0, 10);

document.getElementById('planForm').addEventListener('submit', async e => {
  e.preventDefault();
  const data = {
    examDate:             examDateEl.value,
    physicsRemaining:     Number(document.getElementById('pRemain').value),
    chemistryRemaining:   Number(document.getElementById('cRemain').value),
    mathematicsRemaining: Number(document.getElementById('mRemain').value),
    hoursPerDay:          Number(document.getElementById('hours').value),
    studyDays:            Number(document.getElementById('days').value)
  };

  let plan;
  try {
    const res = await fetch('/api/study-plan', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) });
    if (res.ok) plan = await res.json();
  } catch (_) {}
  if (!plan) plan = makePlan(data);

  renderPlan(plan, data);

  if (currentUser) {
    await savePlan(data);
    const msg = document.getElementById('planSaveMsg');
    if (msg) { msg.style.opacity = '1'; msg.textContent = '✓ Plan saved to your account'; setTimeout(() => msg.style.opacity='0', 3000); }
  }
});

function makePlan(d) {
  const days = Math.max(1, Math.ceil((new Date(d.examDate + 'T23:59:59') - new Date()) / 86400000));
  const rem  = { Physics: d.physicsRemaining, Chemistry: d.chemistryRemaining, Mathematics: d.mathematicsRemaining };
  const sum  = Object.values(rem).reduce((a,b) => a+b, 0) || 1;
  const hrs  = Object.fromEntries(Object.entries(rem).map(([s,r]) => [s, Math.round(d.hoursPerDay * d.studyDays * r / sum * 10) / 10]));
  return {
    daysLeft:    days,
    weeklyHours: Math.round(d.hoursPerDay * d.studyDays * 10) / 10,
    subjectHours: hrs,
    weeklyPlan: ['Concept learning','Practice & numericals','Concept learning','Revision + mixed practice','Concept learning','Weekly test + corrections','Light review / rest']
      .map((task,i) => ({ day:['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i], task }))
  };
}

function renderPlan(p, d) {
  const hrs    = p.subjectHours || {};
  const weekly = p.weeklyPlan   || [];
  const saveNote = currentUser
    ? `<span id="planSaveMsg" style="font-size:11px;color:#1f6849;font-weight:700;opacity:0;transition:opacity .4s"></span>`
    : `<small style="font-size:10px;color:#849087"><a href='#register' style='color:#1f6849'>Sign in</a> to save</small>`;

  document.getElementById('planOutput').innerHTML = `
    <div class="routine-summary">
      <h3>${p.daysLeft ?? '—'} days remaining</h3>
      <p>Weekly target: ${p.weeklyHours ?? (d.hoursPerDay * d.studyDays)} study hours. Keep breaks and sleep protected.</p>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin:16px 0 8px">
      <h3 style="font:700 16px Manrope;margin:0">Weekly subject allocation</h3>${saveNote}
    </div>
    ${['Physics','Chemistry','Mathematics'].map(s => `<div class="alloc-row"><span>${s}</span><strong>${hrs[s] ?? '—'} hrs / week</strong></div>`).join('')}
    <h3 style="font:700 16px Manrope;margin:22px 0 8px">Weekly rhythm</h3>
    <div class="weekly-grid">${weekly.map(x => `<div class="week-day ${/test/i.test(x.task)?'test':''}"><b>${x.day}</b>${x.task}</div>`).join('')}</div>
    <div class="plan-advice"><b>How to follow:</b> Use each allocated subject hour for focused chapter learning, recall without looking, then questions. Test day: sit a chapter test, mark it, correct every error, and schedule weak concepts into the next week. This plan is an adjustable starting point—not a guarantee of coverage.</div>`;
}

// ─── Sample test ──────────────────────────────────────────────────────────────
document.getElementById('sampleTest').addEventListener('click', () => {
  document.getElementById('testDemo').innerHTML = `
    <div class="question">
      <p>Sample MCQ · Physics: The SI unit of work is:</p>
      <div class="options">
        <button data-answer="a">A. Watt</button>
        <button data-answer="b">B. Joule</button>
        <button data-answer="c">C. Newton</button>
        <button data-answer="d">D. Pascal</button>
      </div>
      <div id="testFeedback"></div>
    </div>`;

  document.getElementById('testDemo').querySelectorAll('[data-answer]').forEach(btn =>
    btn.addEventListener('click', async () => {
      document.getElementById('testDemo').querySelectorAll('[data-answer]').forEach(x => x.disabled = true);
      btn.classList.add('selected');
      const correct = btn.dataset.answer === 'b';
      const extra = currentUser
        ? (correct ? '<br><small style="opacity:.8">✓ Score saved — check the leaderboard!</small>' : '')
        : `<br><small><a href="#register" style="color:inherit;text-decoration:underline">Sign in</a> to save scores to the leaderboard</small>`;

      document.getElementById('testFeedback').innerHTML = `
        <div class="feedback ${correct ? 'good' : 'bad'}">
          <b>${correct ? 'Correct!' : 'Not quite.'}</b> The SI unit of work is the joule (J). Work = force × displacement in the direction of force.${extra}
        </div>`;

      if (currentUser) await saveTestResult(correct ? 1 : 0, 1, 'Physics');
    })
  );
});

// ─── Auth form: Sign up / Sign in tabs ───────────────────────────────────────
document.querySelectorAll('.auth-tab').forEach(tab =>
  tab.addEventListener('click', () => {
    document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const isSignup = tab.dataset.mode === 'signup';
    document.getElementById('signupFields').style.display = isSignup ? '' : 'none';
    const btn = document.getElementById('authSubmitBtn');
    btn.textContent  = isSignup ? 'Create account →' : 'Sign in →';
    btn.dataset.mode = tab.dataset.mode;
  })
);

document.getElementById('registration').addEventListener('submit', async e => {
  e.preventDefault();
  const msg      = document.getElementById('regMsg');
  const mode     = document.getElementById('authSubmitBtn').dataset.mode || 'signup';
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('authPassword').value;

  msg.innerHTML = '<span style="color:#849087;font-size:12px">Please wait…</span>';

  try {
    if (mode === 'signup') {
      const displayName = document.getElementById('displayName').value.trim();
      const consent     = document.getElementById('consent').checked;
      if (!displayName) { msg.textContent = 'Please enter a display name.'; return; }
      if (!consent)     { msg.textContent = 'Please confirm the notice before creating an account.'; return; }

      const { data, error } = await sb.auth.signUp({
        email, password,
        options: { data: { display_name: displayName } }
      });
      if (error) throw error;

      msg.innerHTML = data.user && !data.session
        ? `<div class="auth-success"><b>✓ Check your email!</b><small>Confirmation link sent to ${esc(email)}. Click it to activate, then sign in.</small></div>`
        : `<div class="auth-success"><b>✓ Account created!</b><small>Signed in as ${esc(displayName)}. Your plan will now be saved automatically.</small></div>`;

    } else {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      msg.innerHTML = `<div class="auth-success"><b>✓ Signed in!</b><small>Welcome back. Your saved plan has been loaded.</small></div>`;
    }
  } catch (err) {
    msg.innerHTML = `<div class="auth-error"><b>Error:</b> ${esc(err.message || 'Something went wrong. Please try again.')}</div>`;
  }
});

// ─── Mobile menu ──────────────────────────────────────────────────────────────
document.querySelector('.menu').addEventListener('click', () => {
  const nav = document.querySelector('.nav nav');
  nav.style.display = nav.style.display === 'flex' ? 'none' : 'flex';
});
