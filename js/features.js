/**
 * Gospel Spotlight 2027 – Feature Functions
 * Implements all 7 competition objectives as live system features.
 */

// ═══════════════════════════════════════════════════════════════
// GS NAMESPACE – bridges features.js to dashboard.js's Firebase data
// ═══════════════════════════════════════════════════════════════

const GS = {
  /**
   * Returns the current user profile injected by dashboard.js.
   * Dashboard sets window.__gsSession after the Firestore snapshot loads.
   */
  getSession() {
    return window.__gsSession || {};
  },

  /**
   * Returns the full contestant list injected by dashboard.js.
   * Dashboard sets window.__gsUsers after the Firestore snapshot loads.
   */
  getUsers() {
    return window.__gsUsers || [];
  },
};

// ═══════════════════════════════════════════════════════════════
// SHARED DATA – Industry partners, opportunities, inspiration
// ═══════════════════════════════════════════════════════════════

const INDUSTRY_PARTNERS = [
  { id: 'p1', name: 'Muvi TV',           role: 'Television Partner',    icon: 'fa-tv',               desc: 'Zambia\'s leading entertainment TV channel.' },
  { id: 'p2', name: 'Diamond TV',        role: 'Media Partner',         icon: 'fa-broadcast-tower',  desc: 'National broadcast and streaming partner.' },
  { id: 'p3', name: 'Smooth Records',    role: 'Record Label',          icon: 'fa-compact-disc',     desc: 'Zambian gospel and Christian music label.' },
  { id: 'p4', name: 'Nexus Studios',     role: 'Recording Studio',      icon: 'fa-microphone-lines', desc: 'Professional studio offering sessions to contestants.' },
  { id: 'p5', name: 'Airtel Zambia',     role: 'Sponsor',               icon: 'fa-sim-card',         desc: 'Mobile money and connectivity sponsor.' },
  { id: 'p6', name: 'Gospel Events ZM',  role: 'Event Organiser',       icon: 'fa-calendar-star',    desc: 'Organisers of gospel concerts and crusades.' },
  { id: 'p7', name: 'Worship House ZA',  role: 'Mentorship Partner',    icon: 'fa-hands-praying',    desc: 'South African gospel group offering mentorship.' },
  { id: 'p8', name: 'Zambia Daily Mail', role: 'Media Partner',         icon: 'fa-newspaper',        desc: 'Official print and digital media partner.' },
];

const OPPORTUNITIES = [
  {
    id: 'o1', type: 'audition',
    title: 'Provincial Auditions – Lusaka',
    org: 'Gospel Spotlight Organising Committee',
    date: 'March 15, 2027', location: 'Lusaka Playhouse, Cairo Road',
    desc: 'Open auditions for Lusaka Province contestants. All registered singers are eligible.',
    deadline: 'March 10, 2027', icon: 'fa-microphone',
  },
  {
    id: 'o2', type: 'audition',
    title: 'Provincial Auditions – Copperbelt',
    org: 'Gospel Spotlight Organising Committee',
    date: 'March 20, 2027', location: 'Kitwe Civic Centre',
    desc: 'Open auditions for Copperbelt Province contestants.',
    deadline: 'March 15, 2027', icon: 'fa-microphone',
  },
  {
    id: 'o3', type: 'workshop',
    title: 'Vocal Training Masterclass',
    org: 'Nexus Studios',
    date: 'February 28, 2027', location: 'Online – Zoom',
    desc: 'Free vocal coaching session for all registered Gospel Spotlight 2027 contestants. Learn breath control, range extension and performance technique.',
    deadline: 'February 25, 2027', icon: 'fa-chalkboard-user',
  },
  {
    id: 'o4', type: 'workshop',
    title: 'Stage Presence & Performance Workshop',
    org: 'Gospel Events ZM',
    date: 'March 5, 2027', location: 'Lusaka, venue TBC',
    desc: 'Practical workshop on commanding a stage, working with a band and engaging a live audience.',
    deadline: 'March 1, 2027', icon: 'fa-person-chalkboard',
  },
  {
    id: 'o5', type: 'studio',
    title: 'Free Demo Recording Session',
    org: 'Nexus Studios',
    date: 'Rolling – book your slot', location: 'Nexus Studios, Lusaka',
    desc: 'Each fully registered contestant is entitled to one free 2-hour demo recording session. Slots are limited.',
    deadline: 'First come, first served', icon: 'fa-record-vinyl',
  },
  {
    id: 'o6', type: 'event',
    title: 'Gospel Spotlight Launch Concert',
    org: 'Gospel Spotlight 2027',
    date: 'January 31, 2027', location: 'Heroes Stadium, Lusaka',
    desc: 'Official launch concert. Selected registered contestants will perform. National TV broadcast confirmed.',
    deadline: 'January 25, 2027', icon: 'fa-star',
  },
  {
    id: 'o7', type: 'event',
    title: 'Gospel Music Industry Networking Night',
    org: 'Smooth Records & Zambia Daily Mail',
    date: 'April 10, 2027', location: 'Taj Pamodzi Hotel, Lusaka',
    desc: 'Invite-only networking event connecting contestants with producers, sponsors and media personalities.',
    deadline: 'Apply by April 5, 2027', icon: 'fa-champagne-glasses',
  },
];

const INSPIRATION_CARDS = [
  {
    quote: '"Your gift will make room for you and bring you before great men."',
    ref: 'Proverbs 18:16',
    icon: 'fa-bible',
  },
  {
    quote: '"Sing to the LORD a new song; sing to the LORD, all the earth."',
    ref: 'Psalm 96:1',
    icon: 'fa-music',
  },
  {
    quote: '"I can do all things through Christ who strengthens me."',
    ref: 'Philippians 4:13',
    icon: 'fa-hands-praying',
  },
  {
    quote: '"Whatever you do, work at it with all your heart, as working for the Lord."',
    ref: 'Colossians 3:23',
    icon: 'fa-heart',
  },
  {
    quote: '"The LORD is my strength and my song; he has become my salvation."',
    ref: 'Psalm 118:14',
    icon: 'fa-dove',
  },
  {
    quote: '"Let everything that has breath praise the LORD."',
    ref: 'Psalm 150:6',
    icon: 'fa-wind',
  },
];

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 1 – CONTESTANT DIRECTORY
// Discover upcoming Gospel singers across Zambia
// ═══════════════════════════════════════════════════════════════

function initDirectory() {
  filterDirectory();
}

function filterDirectory() {
  const query    = (document.getElementById('dirSearch')?.value || '').toLowerCase();
  const province = document.getElementById('dirProvince')?.value || '';
  const feeF     = document.getElementById('dirFeeFilter')?.value || '';

  const allUsers = GS.getUsers();
  let filtered   = allUsers.filter(u => {
    const name  = `${u.firstName} ${u.lastName} ${u.stageName}`.toLowerCase();
    const pMatch = !province || u.province === province;
    const fMatch = !feeF || (feeF === 'paid' ? u.feePaid : !u.feePaid);
    const qMatch = !query  || name.includes(query);
    return pMatch && fMatch && qMatch;
  });

  // Stats bar
  const statsEl = document.getElementById('dirStats');
  const total   = allUsers.length;
  const paid    = allUsers.filter(u => u.feePaid).length;
  statsEl.innerHTML = `
    <span><i class="fa-solid fa-users"></i> <strong>${total}</strong> Registered</span>
    <span><i class="fa-solid fa-circle-check" style="color:var(--green)"></i> <strong>${paid}</strong> Fully Confirmed</span>
    <span><i class="fa-solid fa-filter"></i> Showing <strong>${filtered.length}</strong></span>
  `;

  const grid  = document.getElementById('dirGrid');
  const empty = document.getElementById('dirEmpty');

  if (filtered.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  grid.innerHTML = filtered.map(u => {
    const initials = (u.firstName[0] + u.lastName[0]).toUpperCase();
    const display  = u.stageName
      ? `${u.firstName} ${u.lastName} <span class="dir-stage">"${u.stageName}"</span>`
      : `${u.firstName} ${u.lastName}`;
    const feeTag = u.feePaid
      ? `<span class="dir-badge paid"><i class="fa-solid fa-circle-check"></i> Confirmed</span>`
      : `<span class="dir-badge pending"><i class="fa-solid fa-clock"></i> Pending</span>`;
    return `
      <div class="dir-card">
        <div class="dir-avatar">${initials}</div>
        <div class="dir-info">
          <p class="dir-name">${display}</p>
          <p class="dir-province"><i class="fa-solid fa-location-dot"></i> ${u.province || 'Province N/A'}</p>
          ${feeTag}
        </div>
      </div>
    `;
  }).join('');
}

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 2 – PUBLIC PROFILE (National Exposure)
// ═══════════════════════════════════════════════════════════════

function initPublicProfile() {
  const session = GS.getSession();
  const stored  = JSON.parse(localStorage.getItem(`gs_pub_${session.id}`) || '{}');

  // Pre-fill form
  if (stored.bio)       document.getElementById('bioInput').value       = stored.bio;
  if (stored.genre)     document.getElementById('genreInput').value     = stored.genre;
  if (stored.social)    document.getElementById('socialInput').value    = stored.social;
  if (stored.influence) document.getElementById('influenceInput').value = stored.influence;

  renderPublicProfileCard(session, stored);
}

function renderPublicProfileCard(session, extras = {}) {
  const initials = (session.firstName[0] + session.lastName[0]).toUpperCase();
  const name     = session.stageName
    ? `${session.firstName} ${session.lastName} <em>"${session.stageName}"</em>`
    : `${session.firstName} ${session.lastName}`;

  document.getElementById('pubProfileCard').innerHTML = `
    <div class="pub-avatar">${initials}</div>
    <h2 class="pub-name">${name}</h2>
    <p class="pub-province"><i class="fa-solid fa-location-dot"></i> ${session.province}</p>
    ${extras.genre ? `<p class="pub-genre"><i class="fa-solid fa-music"></i> ${extras.genre}</p>` : ''}
    ${extras.bio   ? `<p class="pub-bio">${extras.bio}</p>` : '<p class="pub-bio-placeholder">No bio yet. Add one below.</p>'}
    ${extras.influence ? `<p class="pub-influence"><i class="fa-solid fa-star"></i> Influenced by: ${extras.influence}</p>` : ''}
    ${extras.social    ? `<p class="pub-social"><i class="fa-brands fa-instagram"></i> ${extras.social}</p>` : ''}
    <div class="pub-status ${session.feePaid ? 'confirmed' : 'pending'}">
      <i class="fa-solid ${session.feePaid ? 'fa-circle-check' : 'fa-clock'}"></i>
      ${session.feePaid ? 'Fully Registered' : 'Entry Fee Pending'}
    </div>
    <p class="pub-share-hint"><i class="fa-solid fa-share-nodes"></i> Share your profile once fully registered</p>
  `;
}

function savePublicProfile() {
  const session = GS.getSession();
  if (!session || !session.id) return;

  const bio       = document.getElementById('bioInput').value.trim();
  const genre     = document.getElementById('genreInput').value.trim();
  const social    = document.getElementById('socialInput').value.trim();
  const influence = document.getElementById('influenceInput').value.trim();

  // Validation
  const conf = document.getElementById('profileSaveConfirm');
  conf.classList.add('hidden');

  if (bio && bio.length > 500) {
    conf.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color:#e74c3c"></i> Bio must be 500 characters or fewer.';
    conf.style.color = '#e74c3c';
    conf.classList.remove('hidden');
    return;
  }
  if (genre && genre.length > 80) {
    conf.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color:#e74c3c"></i> Genre must be 80 characters or fewer.';
    conf.style.color = '#e74c3c';
    conf.classList.remove('hidden');
    return;
  }
  if (social && !/^@?[\w.\-]{1,50}$/.test(social.replace(/^https?:\/\/\S+/i, '').trim())) {
    conf.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color:#e74c3c"></i> Enter a valid social handle (e.g. @yourname).';
    conf.style.color = '#e74c3c';
    conf.classList.remove('hidden');
    return;
  }
  if (influence && influence.length > 120) {
    conf.innerHTML = '<i class="fa-solid fa-circle-xmark" style="color:#e74c3c"></i> Influences must be 120 characters or fewer.';
    conf.style.color = '#e74c3c';
    conf.classList.remove('hidden');
    return;
  }

  const data = { bio, genre, social, influence };
  localStorage.setItem(`gs_pub_${session.id}`, JSON.stringify(data));
  renderPublicProfileCard(session, data);

  conf.innerHTML   = '<i class="fa-solid fa-circle-check"></i> Saved!';
  conf.style.color = '';
  conf.classList.remove('hidden');
  setTimeout(() => conf.classList.add('hidden'), 2500);
}

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 6 – MEDIA & PERFORMANCE SUBMISSION
// Quality television and online entertainment
// ═══════════════════════════════════════════════════════════════

function initMedia() {
  const session = GS.getSession();
  renderSubmissions(session);
  renderInspiration();

  // Status bar
  const bar = document.getElementById('mediaStatusBar');
  if (!session.feePaid) {
    bar.innerHTML = `
      <div class="media-locked-bar">
        <i class="fa-solid fa-lock"></i>
        Pay your entry fee to unlock performance submissions.
        <button class="btn-inline" onclick="switchPanel('entry-fee')">Pay Now</button>
      </div>`;
  } else {
    bar.innerHTML = `
      <div class="media-open-bar">
        <i class="fa-solid fa-circle-check"></i> Submissions open — your performances will be considered for broadcast.
      </div>`;
  }
}

function submitVideo() {
  const session = GS.getSession();
  if (!session || !session.id) return;

  if (!session.feePaid) {
    alert('Please complete your entry fee payment before submitting a performance.');
    switchPanel('entry-fee');
    return;
  }

  const title  = document.getElementById('videoTitle').value.trim();
  const url    = document.getElementById('videoUrl').value.trim();
  const desc   = document.getElementById('videoDesc').value.trim();
  const errEl  = document.getElementById('videoUrlErr');
  errEl.textContent = '';
  errEl.style.display = 'none';

  const setErr = (msg) => {
    errEl.textContent   = msg;
    errEl.style.display = msg ? 'block' : 'none';
  };

  if (!title) {
    setErr('Please enter a performance title.');
    document.getElementById('videoTitle').focus();
    return;
  }
  if (title.length > 100) {
    setErr('Title must be 100 characters or fewer.');
    document.getElementById('videoTitle').focus();
    return;
  }
  if (!url) {
    setErr('Please enter a video link.');
    document.getElementById('videoUrl').focus();
    return;
  }
  if (!/^https?:\/\/.+/.test(url)) {
    setErr('Enter a valid URL starting with https://');
    document.getElementById('videoUrl').focus();
    return;
  }
  // Only accept YouTube or Google Drive links
  if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be|drive\.google\.com)/i.test(url)) {
    setErr('Only YouTube or Google Drive links are accepted.');
    document.getElementById('videoUrl').focus();
    return;
  }
  if (desc.length > 300) {
    setErr('Description must be 300 characters or fewer.');
    document.getElementById('videoDesc').focus();
    return;
  }

  const key    = `gs_videos_${session.id}`;
  const videos = JSON.parse(localStorage.getItem(key) || '[]');
  videos.unshift({
    id:      'VID-' + Date.now().toString(36).toUpperCase(),
    title,
    url,
    desc,
    status:  'Under Review',
    date:    new Date().toISOString(),
  });
  localStorage.setItem(key, JSON.stringify(videos));

  document.getElementById('videoTitle').value = '';
  document.getElementById('videoUrl').value   = '';
  document.getElementById('videoDesc').value  = '';

  renderSubmissions(session);
  const conf = document.getElementById('videoSubmitConfirm');
  conf.classList.remove('hidden');
  setTimeout(() => conf.classList.add('hidden'), 2500);
}

function renderSubmissions(session) {
  const key    = `gs_videos_${session.id}`;
  const videos = JSON.parse(localStorage.getItem(key) || '[]');
  const list   = document.getElementById('submissionsList');
  if (!list) return;

  if (videos.length === 0) {
    list.innerHTML = '<p class="empty-state"><i class="fa-solid fa-video-slash"></i> No submissions yet.</p>';
    return;
  }

  list.innerHTML = videos.map(v => `
    <div class="submission-item">
      <div class="sub-info">
        <p class="sub-title"><i class="fa-brands fa-youtube"></i> ${v.title}</p>
        <a href="${v.url}" target="_blank" class="sub-link">${v.url.length > 40 ? v.url.slice(0,40)+'…' : v.url}</a>
      </div>
      <span class="sub-status review"><i class="fa-solid fa-clock"></i> ${v.status}</span>
    </div>
  `).join('');
}

function renderInspiration() {
  const grid = document.getElementById('inspirationGrid');
  if (!grid) return;
  grid.innerHTML = INSPIRATION_CARDS.map(c => `
    <div class="inspiration-card">
      <div class="insp-icon"><i class="fa-solid ${c.icon}"></i></div>
      <p class="insp-quote">${c.quote}</p>
      <p class="insp-ref">${c.ref}</p>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 4 – OPPORTUNITIES BOARD
// Create opportunities for emerging musicians
// ═══════════════════════════════════════════════════════════════

function initOpportunities() {
  renderOpportunities('all');
}

function filterOpps(btn) {
  document.querySelectorAll('.opp-filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  renderOpportunities(btn.dataset.type);
}

function renderOpportunities(type) {
  const list   = type === 'all' ? OPPORTUNITIES : OPPORTUNITIES.filter(o => o.type === type);
  const grid   = document.getElementById('oppGrid');
  const session = GS.getSession();

  grid.innerHTML = list.map(o => {
    const applied = isApplied(session.id, o.id);
    return `
      <div class="opp-card" data-type="${o.type}">
        <div class="opp-card-top">
          <div class="opp-icon"><i class="fa-solid ${o.icon}"></i></div>
          <span class="opp-type-badge ${o.type}">${o.type}</span>
        </div>
        <h3 class="opp-title">${o.title}</h3>
        <p class="opp-org"><i class="fa-solid fa-building"></i> ${o.org}</p>
        <p class="opp-date"><i class="fa-solid fa-calendar-days"></i> ${o.date}</p>
        <p class="opp-loc"><i class="fa-solid fa-location-dot"></i> ${o.location}</p>
        <p class="opp-desc">${o.desc}</p>
        <p class="opp-deadline"><i class="fa-solid fa-hourglass-half"></i> Deadline: ${o.deadline}</p>
        ${applied
          ? `<button class="btn-opp applied" disabled><i class="fa-solid fa-circle-check"></i> Applied</button>`
          : `<button class="btn-opp" onclick="applyOpportunity('${o.id}', this)"><i class="fa-solid fa-paper-plane"></i> Express Interest</button>`
        }
      </div>
    `;
  }).join('');
}

function isApplied(userId, oppId) {
  const apps = JSON.parse(localStorage.getItem(`gs_apps_${userId}`) || '[]');
  return apps.includes(oppId);
}

function applyOpportunity(oppId, btn) {
  const session = GS.getSession();
  const key     = `gs_apps_${session.id}`;
  const apps    = JSON.parse(localStorage.getItem(key) || '[]');
  if (!apps.includes(oppId)) {
    apps.push(oppId);
    localStorage.setItem(key, JSON.stringify(apps));
  }
  btn.innerHTML  = '<i class="fa-solid fa-circle-check"></i> Applied';
  btn.disabled   = true;
  btn.classList.add('applied');
}

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 5 – INDUSTRY CONNECT
// Connect contestants with producers, media and sponsors
// ═══════════════════════════════════════════════════════════════

function initIndustry() {
  renderIndustryGrid();
  populateConnectSelect();
  renderSentRequests();
}

function renderIndustryGrid() {
  document.getElementById('industryGrid').innerHTML = INDUSTRY_PARTNERS.map(p => `
    <div class="industry-card">
      <div class="ind-icon"><i class="fa-solid ${p.icon}"></i></div>
      <div class="ind-info">
        <p class="ind-name">${p.name}</p>
        <p class="ind-role">${p.role}</p>
        <p class="ind-desc">${p.desc}</p>
      </div>
    </div>
  `).join('');
}

function populateConnectSelect() {
  const sel = document.getElementById('connectTo');
  if (!sel) return;
  sel.innerHTML = '<option value="">Select a partner…</option>' +
    INDUSTRY_PARTNERS.map(p => `<option value="${p.id}">${p.name} – ${p.role}</option>`).join('');
}

function sendConnectionRequest() {
  const session  = GS.getSession();
  if (!session || !session.id) return;

  const toId   = document.getElementById('connectTo').value;
  const msg    = document.getElementById('connectMsg').value.trim();
  const errEl  = document.getElementById('connectMsgErr');

  errEl.textContent   = '';
  errEl.style.display = 'none';

  const setErr = (m) => {
    errEl.textContent   = m;
    errEl.style.display = m ? 'block' : 'none';
  };

  if (!toId)              { setErr('Please select a partner.');                        return; }
  if (!msg)               { setErr('Please write a message.');                         return; }
  if (msg.length < 20)    { setErr('Message is too short. Add more detail (at least 20 characters).'); return; }
  if (msg.length > 500)   { setErr('Message is too long. Keep it under 500 characters.'); return; }

  const partner = INDUSTRY_PARTNERS.find(p => p.id === toId);
  const key     = `gs_requests_${session.id}`;
  const reqs    = JSON.parse(localStorage.getItem(key) || '[]');
  reqs.unshift({
    id:      'REQ-' + Date.now().toString(36).toUpperCase(),
    toId,
    toName:  partner.name,
    toRole:  partner.role,
    message: msg,
    status:  'Sent',
    date:    new Date().toISOString(),
  });
  localStorage.setItem(key, JSON.stringify(reqs));

  document.getElementById('connectMsg').value = '';
  document.getElementById('connectTo').value  = '';

  renderSentRequests();
  const conf = document.getElementById('connectConfirm');
  conf.classList.remove('hidden');
  setTimeout(() => conf.classList.add('hidden'), 2500);
}

function renderSentRequests() {
  const session = GS.getSession();
  const key     = `gs_requests_${session.id}`;
  const reqs    = JSON.parse(localStorage.getItem(key) || '[]');
  const el      = document.getElementById('sentRequestsList');
  if (!el) return;

  if (reqs.length === 0) {
    el.innerHTML = '<p class="empty-state"><i class="fa-solid fa-inbox"></i> No requests sent yet.</p>';
    return;
  }

  el.innerHTML = reqs.map(r => `
    <div class="req-item">
      <div class="req-info">
        <p class="req-to"><i class="fa-solid fa-building"></i> ${r.toName} <span class="req-role">${r.toRole}</span></p>
        <p class="req-msg">${r.message.length > 80 ? r.message.slice(0,80)+'…' : r.message}</p>
        <p class="req-date"><i class="fa-solid fa-clock"></i> ${new Date(r.date).toLocaleDateString()}</p>
      </div>
      <span class="req-status sent"><i class="fa-solid fa-paper-plane"></i> ${r.status}</span>
    </div>
  `).join('');
}

// ═══════════════════════════════════════════════════════════════
// OBJECTIVE 7 – PRIZES & LEADERBOARD
// Reward exceptional Gospel talent with substantial prizes
// ═══════════════════════════════════════════════════════════════

function initPrizes() {
  renderLeaderboard();
}

function renderLeaderboard() {
  const session = GS.getSession();
  const users   = GS.getUsers();

  // Group by province, rank by count of paid registrations
  const provinceCounts = {};
  users.forEach(u => {
    if (!u.province) return;
    if (!provinceCounts[u.province]) provinceCounts[u.province] = { total: 0, paid: 0 };
    provinceCounts[u.province].total++;
    if (u.feePaid) provinceCounts[u.province].paid++;
  });

  const sorted = Object.entries(provinceCounts)
    .sort((a, b) => b[1].paid - a[1].paid || b[1].total - a[1].total);

  const table = document.getElementById('leaderboardTable');
  if (!table) return;

  if (sorted.length === 0) {
    table.innerHTML = '<p class="empty-state"><i class="fa-solid fa-trophy"></i> No rankings yet. Be the first to register!</p>';
    return;
  }

  const medals = ['🥇', '🥈', '🥉'];

  table.innerHTML = `
    <div class="lb-row lb-head">
      <span>#</span>
      <span>Province</span>
      <span>Confirmed</span>
      <span>Total</span>
    </div>
    ${sorted.map(([province, counts], i) => `
      <div class="lb-row ${session.province === province ? 'lb-mine' : ''}">
        <span class="lb-rank">${medals[i] || (i + 1)}</span>
        <span class="lb-province">${province}</span>
        <span class="lb-paid green"><strong>${counts.paid}</strong></span>
        <span class="lb-total">${counts.total}</span>
      </div>
    `).join('')}
  `;

  // My rank banner
  const myRankIdx = sorted.findIndex(([p]) => p === session.province);
  const banner    = document.getElementById('myRankBanner');
  if (banner && myRankIdx >= 0) {
    banner.innerHTML = `
      <i class="fa-solid fa-location-crosshairs"></i>
      Your province (<strong>${session.province}</strong>) is ranked
      <strong>#${myRankIdx + 1}</strong> with
      <strong>${sorted[myRankIdx][1].paid}</strong> confirmed registrant${sorted[myRankIdx][1].paid !== 1 ? 's' : ''}.
    `;
  }
}

// ═══════════════════════════════════════════════════════════════
// PANEL INIT ROUTER – called whenever a panel becomes active
// ═══════════════════════════════════════════════════════════════

function initPanel(name) {
  switch (name) {
    case 'directory':         initDirectory();       break;
    case 'my-profile-public': initPublicProfile();   break;
    case 'media':             initMedia();           break;
    case 'opportunities':     initOpportunities();   break;
    case 'industry':          initIndustry();        break;
    case 'prizes':            initPrizes();          break;
  }
}

// ═══════════════════════════════════════════════════════════════
// GLOBAL EXPORTS — required for inline onclick/oninput in dashboard.html
// ═══════════════════════════════════════════════════════════════
window.filterDirectory      = filterDirectory;
window.filterOpps           = filterOpps;
window.applyOpportunity     = applyOpportunity;
window.savePublicProfile    = savePublicProfile;
window.submitVideo          = submitVideo;
window.sendConnectionRequest = sendConnectionRequest;
window.initPanel            = initPanel;
