const form = document.getElementById('orderForm');
const nameInput = document.getElementById('customerName');
const flavorSelect = document.getElementById('flavor');
const queueList = document.getElementById('queueList');
const emptyState = document.getElementById('emptyState');
const servedList = document.getElementById('servedList');
const waitingCount = document.getElementById('waitingCount');
const servedCount = document.getElementById('servedCount');
const nextTicket = document.getElementById('nextTicket');
const queueBadge = document.getElementById('queueBadge');
const clearQueueButton = document.getElementById('clearQueue');
const toast = document.getElementById('toast');

let queue = [];
let served = [];
let ticketNumber = 1;
let toastTimer;

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem('scoopsQueueState'));
    if (saved) {
      queue = Array.isArray(saved.queue) ? saved.queue : [];
      served = Array.isArray(saved.served) ? saved.served : [];
      ticketNumber = Number(saved.ticketNumber) || 1;
    }
  } catch (error) {
    console.warn('Could not load saved queue.', error);
  }
}
function saveState() {
  localStorage.setItem('scoopsQueueState', JSON.stringify({ queue, served, ticketNumber }));
}
function ticketLabel(number) { return '#' + String(number).padStart(3, '0'); }
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}
function render() {
  queueList.innerHTML = '';
  emptyState.style.display = queue.length ? 'none' : 'block';
  queue.forEach((order, index) => {
    const row = document.createElement('article');
    row.className = 'order-row';

    const ticket = document.createElement('div');
    ticket.className = 'ticket';
    ticket.textContent = ticketLabel(order.ticket);

    const details = document.createElement('div');
    const customer = document.createElement('div');
    customer.className = 'order-name';
    customer.textContent = order.name;
    const orderDetail = document.createElement('div');
    orderDetail.className = 'order-detail';
    orderDetail.textContent = `${order.flavor} · ${order.size}`;
    details.append(customer, orderDetail);

    const actions = document.createElement('div');
    actions.className = 'order-actions';
    const position = document.createElement('span');
    position.className = 'position';
    position.textContent = `#${index + 1} IN LINE`;
    const remove = document.createElement('button');
    remove.className = 'remove-button';
    remove.type = 'button';
    remove.title = 'Cancel this order';
    remove.setAttribute('aria-label', `Cancel order for ${order.name}`);
    remove.textContent = '×';
    remove.addEventListener('click', () => {
      queue = queue.filter(item => item.id !== order.id);
      saveState();
      render();
      showToast(`${order.name}'s order was canceled.`);
    });
    actions.append(position, remove);
    row.append(ticket, details, actions);
    queueList.appendChild(row);
  });

  servedList.innerHTML = '';
  if (!served.length) {
    const note = document.createElement('p');
    note.className = 'served-empty';
    note.textContent = 'Your completed orders will show up here.';
    servedList.appendChild(note);
  } else {
    served.slice(0, 5).forEach(order => {
      const chip = document.createElement('div');
      chip.className = 'served-chip';
      const strong = document.createElement('strong');
      strong.textContent = `${ticketLabel(order.ticket)} ${order.name}`;
      const detail = document.createTextNode(` · ${order.flavor}`);
      chip.append(strong, detail);
      servedList.appendChild(chip);
    });
  }

  waitingCount.textContent = queue.length;
  servedCount.textContent = served.length;
  nextTicket.textContent = ticketLabel(ticketNumber);
  queueBadge.textContent = queue.length;
  saveState();
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const name = nameInput.value.trim();
  if (!name) {
    nameInput.focus();
    return;
  }
  const size = document.querySelector('input[name="size"]:checked').value;
  queue.push({
    id: `${Date.now()}-${ticketNumber}`,
    ticket: ticketNumber,
    name,
    flavor: flavorSelect.value,
    size,
    createdAt: new Date().toISOString()
  });
  ticketNumber += 1;
  form.reset();
  nameInput.focus();
  render();
  showToast(`${name} was added to the queue!`);
});
document.getElementById('serveNext')?.addEventListener('click', serveNext);
function serveNext() {
  if (!queue.length) {
    showToast('The queue is empty!');
    return;
  }
  const order = queue.shift(); // FIFO: serve the earliest order first.
  served.unshift({ ...order, servedAt: new Date().toISOString() });
  render();
  showToast(`Now serving ${order.name}!`);
}
clearQueueButton.addEventListener('click', () => {
  if (!queue.length) {
    showToast('There are no orders to clear.');
    return;
  }
  if (confirm('Clear all waiting orders? This cannot be undone.')) {
    queue = [];
    render();
    showToast('The waiting line was cleared.');
  }
});

// Add a prominent serve-next control to the queue heading.
const heading = document.querySelector('.queue-heading');
const serveButton = document.createElement('button');
serveButton.className = 'serve-button';
serveButton.type = 'button';
serveButton.textContent = 'Serve next →';
serveButton.addEventListener('click', serveNext);
heading.appendChild(serveButton);

loadState();
render();
