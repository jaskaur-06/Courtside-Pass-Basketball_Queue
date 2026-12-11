// Courtside Pass — Basketball Ticket Queue (FIFO Data Structure)

const TOTAL_ARENA_CAPACITY = 250;
const STORAGE_KEY = 'courtsidePassQueueState_v1';

const TIER_PRICES = {
  'Courtside VIP ($280)': 280,
  'Lower Bowl ($135)': 135,
  'Club Level ($95)': 95,
  'Upper Deck ($45)': 45
};

const JERSEY_COLORS = ['#ea580c', '#2563eb', '#dc2626', '#7c3aed', '#059669', '#d97706'];

const ROSTER_FANS = [
  { name: 'Darius Cole', jersey: '23' },
  { name: 'Maya Lin', jersey: '11' },
  { name: 'Jalen Brooks', jersey: '0' },
  { name: 'Elena Ortiz', jersey: '34' },
  { name: 'Marcus Vance', jersey: '7' },
  { name: 'Tessa Grant', jersey: '15' },
  { name: 'Devon Brooks', jersey: '32' },
  { name: 'Chloe Bennett', jersey: '4' },
  { name: 'Andre Morales', jersey: '10' },
  { name: 'Sienna Park', jersey: '21' }
];

let ticketQueue = [];
let ticketsSold = 0;
let totalRevenue = 0;
let nextOrderNumber = 101;
let auditEntries = [];
let autoServeTimer = null;
let shotClockSeconds = 24;
let toastTimeout = null;

// DOM Elements
const ticketForm = document.getElementById('ticketForm');
const fanNameInput = document.getElementById('fanName');
const seatingTierSelect = document.getElementById('seatingTier');
const ticketQtySelect = document.getElementById('ticketQty');
const mvpFastPassCheckbox = document.getElementById('mvpFastPass');
const courtLineTrack = document.getElementById('courtLineTrack');
const emptyState = document.getElementById('emptyState');
const waitingCountEl = document.getElementById('waitingCount');
const soldCountEl = document.getElementById('soldCount');
const seatsLeftEl = document.getElementById('seatsLeft');
const shotClockEl = document.getElementById('shotClock');
const boxOfficeStatus = document.getElementById('boxOfficeStatus');
const statusText = document.getElementById('statusText');
const revenueDisplay = document.getElementById('revenueDisplay');
const nextOrderBadge = document.getElementById('nextOrderBadge');
const ticketStubContainer = document.getElementById('ticketStubContainer');
const auditLogEl = document.getElementById('auditLog');
const toastEl = document.getElementById('toast');

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

function addLog(type, text) {
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  auditEntries.unshift({ type, text, time });
  if (auditEntries.length > 25) auditEntries.pop();
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    ticketQueue,
    ticketsSold,
    totalRevenue,
    nextOrderNumber,
    auditEntries
  }));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    ticketQueue = Array.isArray(data.ticketQueue) ? data.ticketQueue : [];
    ticketsSold = Number(data.ticketsSold) || 0;
    totalRevenue = Number(data.totalRevenue) || 0;
    nextOrderNumber = Number(data.nextOrderNumber) || 101;
    auditEntries = Array.isArray(data.auditEntries) ? data.auditEntries : [];
    return true;
  } catch (err) {
    return false;
  }
}

function seedInitialLineup() {
  const starters = [
    { name: 'Darius Cole', tier: 'Courtside VIP ($280)', qty: 2, mvp: true, jersey: '23' },
    { name: 'Maya Lin', tier: 'Lower Bowl ($135)', qty: 3, mvp: false, jersey: '11' },
    { name: 'Jalen Brooks', tier: 'Club Level ($95)', qty: 2, mvp: false, jersey: '0' }
  ];
  starters.forEach((fan, idx) => {
    ticketQueue.push({
      id: nextOrderNumber++,
      name: fan.name,
      tier: fan.tier,
      qty: fan.qty,
      mvp: fan.mvp,
      jersey: fan.jersey,
      color: JERSEY_COLORS[idx % JERSEY_COLORS.length]
    });
  });
  addLog('ENQUEUE', 'Tip-off lineup initialized with 3 fans');
  saveState();
}

// Enqueue: Add fan to rear (or front if MVP Fast-Pass)
function enqueueFan(name, tier, qty, mvp) {
  const seatsRemaining = TOTAL_ARENA_CAPACITY - ticketsSold;
  if (seatsRemaining <= 0) {
    showToast('Arena is SOLD OUT!');
    return;
  }
  if (qty > seatsRemaining) {
    showToast(`Only ${seatsRemaining} seat(s) left in the arena!`);
    return;
  }

  const fanObj = {
    id: nextOrderNumber++,
    name: name.trim(),
    tier,
    qty,
    mvp,
    jersey: String(Math.floor(Math.random() * 99)),
    color: JERSEY_COLORS[Math.floor(Math.random() * JERSEY_COLORS.length)]
  };

  if (mvp) {
    ticketQueue.unshift(fanObj);
    addLog('PRIORITY', `${fanObj.name} (#${fanObj.id}) entered via MVP Fast-Pass`);
    showToast(`⭐ MVP Fast-Pass! ${fanObj.name} moved to front.`);
  } else {
    ticketQueue.push(fanObj);
    addLog('ENQUEUE', `${fanObj.name} (#${fanObj.id}) joined line for ${qty}x ${tier.split(' (')[0]}`);
    showToast(`🏀 ${fanObj.name} joined the queue!`);
  }

  saveState();
  renderAll();
}

// Dequeue: Remove and serve the front fan (FIFO)
function serveNextFan() {
  if (ticketQueue.length === 0) {
    showToast('No fans waiting in line.');
    return;
  }

  const frontFan = ticketQueue.shift();
  const unitPrice = TIER_PRICES[frontFan.tier] || 95;
  const orderTotal = unitPrice * frontFan.qty;

  ticketsSold += frontFan.qty;
  totalRevenue += orderTotal;

  addLog('DEQUEUE', `Served ${frontFan.name} (#${frontFan.id}) • ${frontFan.qty} tix ($${orderTotal})`);
  renderTicketStub(frontFan, orderTotal);
  showToast(`🎟️ Issued ${frontFan.qty} ticket(s) to ${frontFan.name}!`);

  saveState();
  renderAll();
}

// Peek: Inspect front fan without removing
function peekFrontFan() {
  if (ticketQueue.length === 0) {
    showToast('Queue is empty — nobody at the front.');
    return;
  }
  const front = ticketQueue[0];
  addLog('PEEK', `Front of line: ${front.name} (#${front.id}) — ${front.qty}x ${front.tier.split(' (')[0]}`);
  showToast(`👀 Next up: ${front.name} (${front.qty} tickets)`);
  saveState();
  renderAll();

  const firstCard = courtLineTrack.querySelector('.jersey-card');
  if (firstCard) {
    firstCard.classList.add('is-peeked');
    setTimeout(() => firstCard.classList.remove('is-peeked'), 900);
  }
}

function cancelFan(id) {
  const idx = ticketQueue.findIndex((f) => f.id === id);
  if (idx === -1) return;
  const [removed] = ticketQueue.splice(idx, 1);
  addLog('CLEAR', `${removed.name} (#${removed.id}) left the line`);
  showToast(`Removed ${removed.name} from line.`);
  saveState();
  renderAll();
}

function renderTicketStub(fan, total) {
  const secNum = fan.tier.includes('Courtside') ? 'FLOOR-A' : fan.tier.includes('Lower') ? 'SEC 108' : fan.tier.includes('Club') ? 'CLUB 214' : 'UPPER 312';
  const rowChar = String.fromCharCode(65 + (fan.id % 12));
  const seatStart = (fan.id % 18) + 1;
  const seatRange = fan.qty === 1 ? `SEAT ${seatStart}` : `SEATS ${seatStart}-${seatStart + fan.qty - 1}`;

  ticketStubContainer.innerHTML = `
    <div class="holo-ticket">
      <div class="holo-top">
        <span>OFFICIAL ARENA PASS</span>
        <span>ORDER #${fan.id}</span>
      </div>
      <div class="holo-fan">${fan.name}</div>
      <div class="holo-details">${fan.qty}x ${fan.tier} &bull; Paid $${total}</div>
      <div class="holo-seat-row">
        <span>${secNum}</span>
        <span>ROW ${rowChar}</span>
        <span>${seatRange}</span>
      </div>
    </div>
  `;
}

function renderAll() {
  const seatsRemaining = Math.max(0, TOTAL_ARENA_CAPACITY - ticketsSold);
  waitingCountEl.textContent = ticketQueue.length;
  soldCountEl.textContent = ticketsSold;
  seatsLeftEl.textContent = seatsRemaining;
  revenueDisplay.textContent = `Gate: $${totalRevenue.toLocaleString()}`;
  nextOrderBadge.textContent = `Next #${nextOrderNumber}`;

  if (seatsRemaining === 0) {
    boxOfficeStatus.classList.add('sold-out');
    statusText.textContent = 'ARENA SOLD OUT';
  } else {
    boxOfficeStatus.classList.remove('sold-out');
    statusText.textContent = 'BOX OFFICE OPEN';
  }

  // Render Jersey Cards in Hardwood Court
  courtLineTrack.querySelectorAll('.jersey-card').forEach((card) => card.remove());
  emptyState.style.display = ticketQueue.length === 0 ? 'block' : 'none';

  ticketQueue.forEach((fan, index) => {
    const card = document.createElement('div');
    card.className = `jersey-card${index === 0 ? ' is-front' : ''}`;
    card.style.borderTop = `6px solid ${fan.color}`;

    const tierShort = fan.tier.split(' (')[0];
    card.innerHTML = `
      <span class="jersey-pos">#${index + 1}</span>
      <button type="button" class="jersey-cancel" title="Remove fan" aria-label="Remove ${fan.name}">&times;</button>
      <div class="jersey-number" style="color:${fan.color}">#${fan.jersey}</div>
      <div class="jersey-name">${fan.name}</div>
      <div class="jersey-meta">${fan.qty}x ${tierShort}</div>
      ${fan.mvp ? '<span class="mvp-badge">⭐ MVP PASS</span>' : ''}
    `;

    card.querySelector('.jersey-cancel').addEventListener('click', () => cancelFan(fan.id));
    courtLineTrack.appendChild(card);
  });

  // Render Audit Log
  auditLogEl.innerHTML = auditEntries
    .map(
      (item) => `
      <li>
        <div>
          <span class="log-tag ${item.type}">${item.type}</span>
          <span>${item.text}</span>
        </div>
        <small style="color:#64748b">${item.time}</small>
      </li>
    `
    )
    .join('');
}

// Event Listeners
ticketForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = fanNameInput.value.trim();
  if (!name) return;
  enqueueFan(name, seatingTierSelect.value, Number(ticketQtySelect.value), mvpFastPassCheckbox.checked);
  fanNameInput.value = '';
  mvpFastPassCheckbox.checked = false;
});

document.getElementById('fillRandomBtn').addEventListener('click', () => {
  const pick = ROSTER_FANS[Math.floor(Math.random() * ROSTER_FANS.length)];
  const tiers = Object.keys(TIER_PRICES);
  fanNameInput.value = pick.name;
  seatingTierSelect.value = tiers[Math.floor(Math.random() * tiers.length)];
  ticketQtySelect.value = String(Math.floor(Math.random() * 4) + 1);
  mvpFastPassCheckbox.checked = Math.random() < 0.25;
});

document.getElementById('serveNextBtn').addEventListener('click', serveNextFan);
document.getElementById('peekBtn').addEventListener('click', peekFrontFan);

document.getElementById('clearQueueBtn').addEventListener('click', () => {
  if (ticketQueue.length === 0) return;
  if (confirm('Clear all waiting fans from the ticket line?')) {
    ticketQueue = [];
    addLog('CLEAR', 'Box office line cleared');
    saveState();
    renderAll();
    showToast('Queue cleared.');
  }
});

document.getElementById('autoServeBtn').addEventListener('click', (e) => {
  const btn = e.currentTarget;
  if (autoServeTimer) {
    clearInterval(autoServeTimer);
    autoServeTimer = null;
    shotClockSeconds = 24;
    shotClockEl.textContent = '24';
    btn.textContent = '⏱️ Auto-Serve: OFF';
    btn.classList.remove('active');
  } else {
    shotClockSeconds = 5;
    shotClockEl.textContent = String(shotClockSeconds);
    btn.textContent = '⏱️ Auto-Serve: ON';
    btn.classList.add('active');
    autoServeTimer = setInterval(() => {
      shotClockSeconds--;
      if (shotClockSeconds <= 0) {
        if (ticketQueue.length > 0) serveNextFan();
        shotClockSeconds = 5;
      }
      shotClockEl.textContent = String(shotClockSeconds);
    }, 1000);
  }
});

// Initialize App
if (!loadState()) {
  seedInitialLineup();
}
renderAll();
