// StudyFlow - Vanilla JS
// Functions required by the specification are provided and commented.

const USER_KEY = 'studyflow_user';
const TASKS_KEY = 'studyflow_tasks';
const SHOP_KEY = 'studyflow_shop';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

// Filter state
let currentFilters = { subject: 'All', importance: 'All' };
let currentSortMode = 'soonest';

const SHOP_CATALOG = {
  themes: [
    { id: 'classic-dark', name: 'Classic Dark', cost: 0, accent: '🌙', description: 'La base limpia y equilibrada.' },
    { id: 'space', name: 'Space', cost: 100, accent: '✨', description: 'Gradientes profundos y brillo sutil.' },
    { id: 'ocean', name: 'Ocean', cost: 150, accent: '🌊', description: 'Azules suaves y sensación de calma.' },
    { id: 'forest', name: 'Forest', cost: 200, accent: '🌿', description: 'Tonos verdes y aire natural.' },
    { id: 'volcanic', name: 'Volcanic', cost: 300, accent: '🔥', description: 'Contrastes cálidos y energía intensa.' },
  ],
  styles: [
    { id: 'classic', name: 'Classic', cost: 0, accent: '◻️', description: 'El estilo base, limpio y neutral.' },
    { id: 'shiny', name: 'Shiny', cost: 100, accent: '✦', description: 'Sombras suaves y brillo pulido.' },
    { id: 'minimalist', name: 'Minimalist', cost: 150, accent: '—', description: 'Más aire, menos ruido visual.' },
    { id: 'futuristic', name: 'Futuristic', cost: 250, accent: '◌', description: 'Bordes nítidos y acento tecnológico.' },
    { id: 'pixel', name: 'Pixel Art', cost: 300, accent: '▣', description: 'Toque retro con esquinas marcadas.' },
  ],
  decorations: [
    { id: 'stars', name: 'Stars', cost: 0, accent: '⭐' },
    { id: 'flames', name: 'Flames', cost: 0, accent: '🔥' },
    { id: 'crystals', name: 'Crystals', cost: 0, accent: '💎' },
    { id: 'gears', name: 'Gears', cost: 0, accent: '⚙️' },
    { id: 'moon', name: 'Moon', cost: 0, accent: '🌙' },
  ]
};

const DEFAULT_SHOP_STATE = {
  purchased: {
    themes: ['classic-dark'],
    styles: ['classic'],
    decorations: ['stars', 'flames', 'crystals', 'gears', 'moon']
  },
  equipped: {
    theme: 'classic-dark',
    cardStyle: 'classic',
    decoration: 'stars'
  }
};

// --- Utility helpers ---
function qs(id){ return document.getElementById(id); }
function saveUser(user){ localStorage.setItem(USER_KEY, JSON.stringify(user)); }
function loadUser(){
  const raw = localStorage.getItem(USER_KEY);
  return raw ? JSON.parse(raw) : null;
}
function loadTasks(){
  const raw = localStorage.getItem(TASKS_KEY);
  return raw ? JSON.parse(raw) : [];
}
function saveTasks(tasks){ localStorage.setItem(TASKS_KEY, JSON.stringify(tasks)); }
function saveShopState(state){ localStorage.setItem(SHOP_KEY, JSON.stringify(state)); }
function cloneDefaultShopState(){ return JSON.parse(JSON.stringify(DEFAULT_SHOP_STATE)); }
function loadShopState(){
  const raw = localStorage.getItem(SHOP_KEY);
  if(!raw){
    const state = cloneDefaultShopState();
    saveShopState(state);
    return state;
  }
  try{
    const parsed = JSON.parse(raw);
    const state = cloneDefaultShopState();
    state.purchased.themes = Array.from(new Set([...(parsed.purchased?.themes || []), ...state.purchased.themes]));
    state.purchased.styles = Array.from(new Set([...(parsed.purchased?.styles || []), ...state.purchased.styles]));
    state.purchased.decorations = Array.from(new Set([...(parsed.purchased?.decorations || []), ...state.purchased.decorations]));
    state.equipped.theme = parsed.equipped?.theme || state.equipped.theme;
    state.equipped.cardStyle = parsed.equipped?.cardStyle || state.equipped.cardStyle;
    state.equipped.decoration = parsed.equipped?.decoration || state.equipped.decoration;
    saveShopState(state);
    return state;
  } catch {
    const state = cloneDefaultShopState();
    saveShopState(state);
    return state;
  }
}

function getShopItem(category, id){
  return SHOP_CATALOG[category].find(item => item.id === id);
}

function getShopState(){
  return loadShopState();
}

function getShopSpentPoints(state = getShopState()){
  const paidThemeCosts = state.purchased.themes.reduce((total, id) => total + (getShopItem('themes', id)?.cost || 0), 0);
  const paidStyleCosts = state.purchased.styles.reduce((total, id) => total + (getShopItem('styles', id)?.cost || 0), 0);
  return paidThemeCosts + paidStyleCosts;
}

function getShopLabel(category, id){
  const item = getShopItem(category, id);
  return item ? item.name : 'Classic';
}

function getDecorationAccent(id){
  const item = getShopItem('decorations', id);
  return item ? item.accent : '⭐';
}

function isUnlocked(category, id, state = getShopState()){
  return state.purchased[category].includes(id);
}

function applyShopCosmetics(){
  const state = getShopState();
  const body = document.body;
  const themeClasses = SHOP_CATALOG.themes.map(item => `shop-theme-${item.id}`);
  const styleClasses = SHOP_CATALOG.styles.map(item => `card-style-${item.id}`);
  body.classList.remove(...themeClasses, ...styleClasses);
  body.classList.add(`card-style-${state.equipped.cardStyle}`);
  body.dataset.decoration = state.equipped.decoration;
  if(body.classList.contains('dark')){
    body.classList.add(`shop-theme-${state.equipped.theme}`);
  }
  const accent = getDecorationAccent(state.equipped.decoration);
  document.querySelectorAll('[data-decoration-slot]').forEach(slot => {
    slot.textContent = accent;
  });
}
function pad2(value){ return String(value).padStart(2, '0'); }
function getLocalDateTimeValue(date = new Date()){
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}
function parseDateOnly(dateString){
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
}
function parseTaskDueDate(task){
  if(task.dueAt) return new Date(task.dueAt);
  if(task.date && task.time) return new Date(`${task.date}T${task.time}`);
  if(task.date) return new Date(`${task.date}T23:59:59`);
  return new Date(NaN);
}
function getTaskDueLabel(task){
  const dueDate = parseTaskDueDate(task);
  if(Number.isNaN(dueDate.getTime())) return 'Sin fecha';
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  }).format(dueDate);
}
function getHoursLeft(dueDate){
  return Math.round((dueDate.getTime() - Date.now()) / (60 * 60 * 1000));
}
function getDaysLeft(dateString){
  const dueDate = parseDateOnly(dateString);
  const today = new Date();
  const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((dueDate - todayStart) / MS_PER_DAY);
}
function getAutoImportance(task){
  if(task.completed) return 'Low';
  const dueDate = parseTaskDueDate(task);
  if(Number.isNaN(dueDate.getTime())) return task.importance || 'Medium';
  const hoursLeft = getHoursLeft(dueDate);
  if(hoursLeft <= 24) return 'High';
  if(hoursLeft <= 72) return 'Medium';
  return 'Low';
}
function getPriorityRank(task){
  const importance = getAutoImportance(task);
  if(importance === 'High') return 3;
  if(importance === 'Medium') return 2;
  return 1;
}
function getRelativeDueText(task){
  const dueDate = parseTaskDueDate(task);
  if(Number.isNaN(dueDate.getTime())) return 'Sin fecha';
  const minutesLeft = Math.round((dueDate.getTime() - Date.now()) / (60 * 1000));
  if(task.completed) return 'Completada';
  if(minutesLeft <= 0){
    const overdueHours = Math.abs(Math.round(minutesLeft / 60));
    if(overdueHours < 24) return overdueHours <= 1 ? 'Vencida hace 1 hora' : `Vencida hace ${overdueHours} horas`;
    const overdueDays = Math.ceil(overdueHours / 24);
    return overdueDays === 1 ? 'Vencida hace 1 día' : `Vencida hace ${overdueDays} días`;
  }
  if(minutesLeft < 60) return minutesLeft === 1 ? 'Queda 1 minuto' : `Quedan ${minutesLeft} minutos`;
  const hoursLeft = Math.round(minutesLeft / 60);
  if(hoursLeft < 24) return hoursLeft === 1 ? 'Queda 1 hora' : `Quedan ${hoursLeft} horas`;
  const daysLeft = Math.ceil(hoursLeft / 24);
  return daysLeft === 1 ? 'Queda 1 día' : `Quedan ${daysLeft} días`;
}

// --- Registration ---
function createUser(){
  const name = qs('nameInput').value.trim();
  const grade = qs('gradeInput').value.trim();
  if(!name || !grade){
    alert('Por favor completa Nombre y Grado.');
    return;
  }
  const user = { name, grade };
  saveUser(user);
  loadShopState();
  // initialize empty tasks
  if(!localStorage.getItem(TASKS_KEY)) saveTasks([]);
  showHome();
}

// --- Navigation / UI ---
function hideAll(){
  ['register-section','home-section','create-task-section','profile-section','shop-section'].forEach(id=>qs(id).classList.add('hidden'));
}

function showRegister(){
  hideAll();
  qs('register-section').classList.remove('hidden');
}

function showHome(){
  const user = loadUser();
  if(!user){ showRegister(); return; }
  hideAll();
  qs('home-section').classList.remove('hidden');
  qs('greeting').textContent = `Hola, ${user.name} 👋`;
  renderDashboard();
  renderTasks();
}

function showShop(){
  const user = loadUser();
  if(!user){ showRegister(); return; }
  hideAll();
  qs('shop-section').classList.remove('hidden');
  renderShop();
}

function showCreateTask(){
  hideAll();
  qs('create-task-section').classList.remove('hidden');
  setMinTaskDate();
  // reset form
  qs('taskTitle').value = '';
  qs('taskSubject').value = '';
  qs('taskDateTime').value = '';
  updateAutoImportancePreview();
}

function getTodayDate(){
  const today = new Date();
  return today.toISOString().split('T')[0];
}

function setMinTaskDate(){
  const dateInput = qs('taskDateTime');
  if(dateInput){
    const min = getLocalDateTimeValue();
    dateInput.setAttribute('min', min);
  }
}

function showProfile(){
  const user = loadUser();
  if(!user){ showRegister(); return; }
  hideAll();
  qs('profile-section').classList.remove('hidden');
  qs('profileName').textContent = user.name;
  qs('profileGrade').textContent = user.grade;
  qs('editProfileForm').classList.add('hidden');
  renderProfileStats();
}

function getTaskStats(){
  const tasks = loadTasks();
  const shopState = getShopState();
  let completed = 0;
  let overdue = 0;
  let left = 0;
  tasks.forEach(task => {
    if(task.completed) completed += 1;
    else {
      left += 1;
      const due = parseTaskDueDate(task);
      if(!Number.isNaN(due.getTime()) && due < new Date()) overdue += 1;
    }
  });
  return {
    completed,
    overdue,
    left,
    earnedPoints: Math.max(0, (completed * 10) - (overdue * 5)),
    spentPoints: getShopSpentPoints(shopState),
    points: Math.max(0, Math.max(0, (completed * 10) - (overdue * 5)) - getShopSpentPoints(shopState))
  };
}

function renderProfileStats(){
  const stats = getTaskStats();
  qs('completedCount').textContent = stats.completed;
  qs('overdueCount').textContent = stats.overdue;
  qs('leftCount').textContent = stats.left;
  qs('pointsCount').textContent = stats.points;
}

function renderDashboard(){
  const user = loadUser();
  if(!user) return;
  const stats = getTaskStats();
  const avatar = qs('dashboardAvatar');
  const username = qs('dashboardUsername');
  const points = qs('dashboardPoints');
  const pending = qs('dashboardPending');
  const completed = qs('dashboardCompleted');
  const spent = qs('dashboardSpent');
  if(avatar) avatar.textContent = (user.name || '?').trim().charAt(0).toUpperCase();
  if(username) username.textContent = user.name;
  if(points) points.textContent = stats.points;
  if(pending) pending.textContent = stats.left;
  if(completed) completed.textContent = stats.completed;
  if(spent) spent.textContent = stats.spentPoints;
}

function renderShop(){
  const state = getShopState();
  const balance = getTaskStats().points;
  const equippedTheme = qs('equippedThemeLabel');
  const equippedStyle = qs('equippedStyleLabel');
  const equippedDecoration = qs('equippedDecorationLabel');
  if(equippedTheme) equippedTheme.textContent = getShopLabel('themes', state.equipped.theme);
  if(equippedStyle) equippedStyle.textContent = getShopLabel('styles', state.equipped.cardStyle);
  if(equippedDecoration) equippedDecoration.textContent = getShopLabel('decorations', state.equipped.decoration);
  if(qs('shopBalance')) qs('shopBalance').textContent = balance;

  renderShopCategory('shopThemesList', 'themes', balance);
  renderShopCategory('shopStylesList', 'styles', balance);
  renderShopCategory('shopDecorationsList', 'decorations', balance);
  applyShopCosmetics();
}

function renderShopCategory(containerId, category, balance){
  const container = qs(containerId);
  if(!container) return;
  const state = getShopState();
  container.innerHTML = '';
  SHOP_CATALOG[category].forEach(item => {
    const owned = isUnlocked(category, item.id, state);
    const active = category === 'themes' ? state.equipped.theme === item.id : category === 'styles' ? state.equipped.cardStyle === item.id : state.equipped.decoration === item.id;
    const card = document.createElement('div');
    card.className = 'shop-item';
    if(active) card.classList.add('active');

    const badge = document.createElement('div');
    badge.className = 'shop-item-badge';
    badge.textContent = item.accent;

    const title = document.createElement('h4');
    title.textContent = item.name;

    const description = document.createElement('p');
    description.className = 'muted';
    description.textContent = item.description || 'Cosmético y ligero.';

    const footer = document.createElement('div');
    footer.className = 'shop-item-footer';

    const cost = document.createElement('span');
    cost.className = 'shop-cost';
    cost.textContent = item.cost === 0 ? 'Free' : `${item.cost} pts`;

    const button = document.createElement('button');
    button.className = 'btn small primary';
    if(active){
      button.textContent = 'Active';
      button.disabled = true;
    } else if(owned || item.cost === 0){
      button.textContent = 'Equip';
      button.addEventListener('click', ()=>equipShopItem(category, item.id));
    } else {
      button.textContent = item.cost > balance ? 'Need points' : 'Buy';
      button.disabled = item.cost > balance;
      button.addEventListener('click', ()=>buyShopItem(category, item.id));
    }

    footer.appendChild(cost);
    footer.appendChild(button);
    card.appendChild(badge);
    card.appendChild(title);
    card.appendChild(description);
    card.appendChild(footer);
    container.appendChild(card);
  });
}

function refreshAfterShopChange(){
  applyShopCosmetics();
  renderDashboard();
  renderProfileStats();
  if(qs('home-section') && !qs('home-section').classList.contains('hidden')) renderTasks();
  if(qs('shop-section') && !qs('shop-section').classList.contains('hidden')) renderShop();
}

function equipShopItem(category, id){
  const state = getShopState();
  if(!isUnlocked(category, id, state)) return;
  if(category === 'themes') state.equipped.theme = id;
  if(category === 'styles') state.equipped.cardStyle = id;
  if(category === 'decorations') state.equipped.decoration = id;
  saveShopState(state);
  refreshAfterShopChange();
}

function buyShopItem(category, id){
  const state = getShopState();
  const item = getShopItem(category, id);
  if(!item || isUnlocked(category, id, state)){
    equipShopItem(category, id);
    return;
  }
  const balance = getTaskStats().points;
  if(item.cost > balance){
    alert('No tienes puntos suficientes para comprar este artículo.');
    return;
  }
  state.purchased[category].push(id);
  if(category === 'themes') state.equipped.theme = id;
  if(category === 'styles') state.equipped.cardStyle = id;
  if(category === 'decorations') state.equipped.decoration = id;
  saveShopState(state);
  refreshAfterShopChange();
}

function renderNotifications(){
  const container = qs('notificationsContainer');
  if(!container) return;
  const tasks = loadTasks();
  const sortedTasks = sortTasks(tasks, 'soonest');

  container.innerHTML = '';

  if(sortedTasks.length === 0){
    const empty = document.createElement('div');
    empty.className = 'notification-item empty';
    empty.textContent = 'No hay tareas todavía.';
    container.appendChild(empty);
    return;
  }

  sortedTasks.forEach(task => {
    const item = document.createElement('div');
    item.className = 'notification-item';

    const title = document.createElement('strong');
    title.textContent = task.title;

    const message = document.createElement('span');
    message.textContent = getRelativeDueText(task);
    if(task.completed){
      item.classList.add('done');
    } else if(getAutoImportance(task) === 'High'){
      item.classList.add('overdue');
    } else {
      item.classList.add('soon');
    }

    item.appendChild(title);
    item.appendChild(message);
    container.appendChild(item);
  });
}

// --- Tasks ---
function createTask(){
  // called when Save Task pressed
  const title = qs('taskTitle').value.trim();
  const subject = qs('taskSubject').value.trim();
  const dueAt = qs('taskDateTime').value;
  if(!title || !subject || !dueAt){ alert('Por favor completa todos los campos de la tarea.'); return; }
  if(new Date(dueAt) < new Date()){ alert('La fecha y hora deben ser ahora o después.'); return; }
  const task = { title, subject, dueAt, completed: false };
  const tasks = loadTasks();
  tasks.push(task);
  saveTasks(tasks);
  showHome();
}

function sortTasks(tasks, mode = currentSortMode){
  const sorted = tasks.slice().sort((a, b) => parseTaskDueDate(a) - parseTaskDueDate(b));
  if(mode === 'latest') sorted.reverse();
  return sorted;
}

function updateAutoImportancePreview(){
  const preview = qs('autoImportancePreview');
  const input = qs('taskDateTime');
  if(!preview || !input) return;
  if(!input.value){
    preview.textContent = 'Media';
    return;
  }
  const importance = getAutoImportance({ dueAt: input.value, completed: false });
  preview.textContent = getImportanceLabel(importance);
}

function renderTasks(){
  renderNotifications();
  renderDashboard();
  populateSubjectFilter();
  const container = qs('tasksContainer');
  container.innerHTML = '';
  const tasks = loadTasks();
  const sortedTasks = sortTasks(tasks);
  const filtered = applyFilters(sortedTasks);
  if(!tasks || tasks.length === 0){
    const el = document.createElement('div');
    el.className = 'no-tasks';
    el.innerHTML = `<p>No hay tareas aún</p><div style="margin-top:8px"><button id="addTaskEmptyBtn" class="btn primary">Agregar tarea</button></div>`;
    container.appendChild(el);
    // add listener for empty add
    setTimeout(()=>{
      const btn = qs('addTaskEmptyBtn'); if(btn) btn.addEventListener('click', showCreateTask);
    },0);
    return;
  }
  if(filtered.length === 0){
    const el = document.createElement('div');
    el.className = 'no-tasks';
    el.innerHTML = `<p>No se encontraron tareas con estos filtros.</p><div style="margin-top:8px"><button id="clearFilterNoTasksBtn" class="btn ghost">Limpiar filtros</button></div>`;
    container.appendChild(el);
    setTimeout(()=>{
      const btn = qs('clearFilterNoTasksBtn'); if(btn) btn.addEventListener('click', clearFilters);
    },0);
    return;
  }
  filtered.forEach((t, idx)=>{
    const card = document.createElement('div');
    card.className = 'task-card';
    if(t.completed) card.classList.add('completed');

    const top = document.createElement('div'); top.className = 'task-top';
    const left = document.createElement('div');
    const title = document.createElement('div'); title.className = 'task-title'; title.textContent = t.title;
    const importance = getAutoImportance(t);
    const importanceLabel = getImportanceLabel(importance);
    const meta = document.createElement('div'); meta.className = 'task-meta'; meta.textContent = `${t.subject} • Entrega ${getTaskDueLabel(t)} • ${importanceLabel}`;
    left.appendChild(title); left.appendChild(meta);

    const right = document.createElement('div'); right.className = 'task-actions';
    const realIndex = getRealIndex(idx, filtered, tasks);
    const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!t.completed;
    cb.setAttribute('aria-label', `${t.title} - alternar completado`);
    cb.addEventListener('change', ()=>toggleTask(realIndex));
    right.appendChild(cb);

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn danger small';
    deleteBtn.textContent = 'Eliminar';
    deleteBtn.setAttribute('aria-label', `Eliminar ${t.title}`);
    deleteBtn.addEventListener('click', ()=>deleteTask(realIndex));
    right.appendChild(deleteBtn);

    // make card focusable for keyboard navigation
    card.tabIndex = 0;
    card.setAttribute('role','article');
    card.setAttribute('aria-label', `${t.title}, ${t.subject}, entrega ${getTaskDueLabel(t)}, importancia ${importanceLabel}`);
    // arrow-key navigation: left/right/up/down
    card.addEventListener('keydown', (ev)=>{
      if(ev.target !== card) return;
      if(ev.key === 'ArrowRight' || ev.key === 'ArrowDown'){
        ev.preventDefault(); focusNextCard(card, 1);
      } else if(ev.key === 'ArrowLeft' || ev.key === 'ArrowUp'){
        ev.preventDefault(); focusNextCard(card, -1);
      } else if(ev.key === 'Enter'){
        // toggle checkbox on Enter when card itself is focused
        ev.preventDefault(); const realIndex = getRealIndex(idx, filtered, tasks); toggleTask(realIndex);
      }
    });

    top.appendChild(left); top.appendChild(right);

    // footer: status
    const footer = document.createElement('div'); footer.className = 'task-meta';
    footer.textContent = t.completed ? 'Completada' : 'Pendiente';

    card.appendChild(top); card.appendChild(footer);
    container.appendChild(card);
  });
}

function getRealIndex(filteredIdx, filteredArray, fullArray){
  const item = filteredArray[filteredIdx];
  return fullArray.findIndex(t => t === item);
}

function applyFilters(tasks){
  return tasks.filter(t => {
    if(currentFilters.subject && currentFilters.subject !== 'All' && t.subject !== currentFilters.subject) return false;
    if(currentFilters.importance && currentFilters.importance !== 'All' && getAutoImportance(t) !== currentFilters.importance) return false;
    return true;
  });
}

function getImportanceLabel(value){
  if(value === 'High') return 'Alta';
  if(value === 'Low') return 'Baja';
  return 'Media';
}

function populateSubjectFilter(){
  const select = qs('filterSubject');
  if(!select) return;
  const tasks = loadTasks();
  const subjects = Array.from(new Set(tasks.map(t=>t.subject))).filter(Boolean).sort();
  // clear existing (keep 'All')
  select.innerHTML = '<option value="All">Todas</option>' + subjects.map(s=>`<option value="${s}">${s}</option>`).join('');
  select.value = currentFilters.subject || 'All';
}

function clearFilters(){
  currentFilters = { subject: 'All', importance: 'All' };
  qs('filterSubject').value = 'All';
  qs('filterImportance').value = 'All';
  renderTasks();
}

function setSortMode(mode){
  currentSortMode = mode;
  renderTasks();
}

function toggleTask(index){
  const tasks = loadTasks();
  if(!tasks || !tasks[index]) return;
  tasks[index].completed = !tasks[index].completed;
  saveTasks(tasks);
  renderTasks();
}

function deleteTask(index){
  const tasks = loadTasks();
  if(!tasks || !tasks[index]) return;
  if(!confirm(`¿Eliminar "${tasks[index].title}"? Esta acción no se puede deshacer.`)) return;
  tasks.splice(index, 1);
  saveTasks(tasks);
  renderTasks();
}

// --- Profile actions ---
function deleteAccount(){
  if(!confirm('¿Eliminar cuenta y todas las tareas? Esto no puede deshacerse.')) return;
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(TASKS_KEY);
  localStorage.removeItem(SHOP_KEY);
  showRegister();
}

function editProfile(){
  const user = loadUser(); if(!user) return;
  qs('editProfileForm').classList.remove('hidden');
  qs('editName').value = user.name; qs('editGrade').value = user.grade;
}

function saveProfile(){
  const name = qs('editName').value.trim();
  const grade = qs('editGrade').value.trim();
  if(!name || !grade){ alert('Por favor completa ambos campos.'); return; }
  const user = { name, grade };
  saveUser(user);
  showProfile();
}

// --- Event bindings ---
document.addEventListener('DOMContentLoaded', ()=>{
  // Elements
  qs('createAccountBtn').addEventListener('click', createUser);
  qs('addTaskBtn').addEventListener('click', showCreateTask);
  qs('saveTaskBtn').addEventListener('click', createTask);
  qs('cancelTaskBtn').addEventListener('click', showHome);
  // filters
  if(qs('filterSubject')) qs('filterSubject').addEventListener('change', (e)=>{ currentFilters.subject = e.target.value; renderTasks(); });
  if(qs('filterImportance')) qs('filterImportance').addEventListener('change', (e)=>{ currentFilters.importance = e.target.value; renderTasks(); });
  if(qs('clearFiltersBtn')) qs('clearFiltersBtn').addEventListener('click', clearFilters);
  if(qs('sortTasksBy')) qs('sortTasksBy').addEventListener('change', (e)=>{ setSortMode(e.target.value); });
  if(qs('openShopBtn')) qs('openShopBtn').addEventListener('click', showShop);
  if(qs('closeShopBtn')) qs('closeShopBtn').addEventListener('click', showHome);
  qs('profileBtn').addEventListener('click', showProfile);
  qs('closeProfileBtn').addEventListener('click', showHome);
  qs('deleteAccountBtn').addEventListener('click', deleteAccount);
  qs('editProfileBtn').addEventListener('click', editProfile);
  qs('saveProfileBtn').addEventListener('click', saveProfile);
  qs('cancelEditProfileBtn').addEventListener('click', ()=>{ qs('editProfileForm').classList.add('hidden'); });
  qs('themeToggleBtn').addEventListener('click', toggleTheme);

  // If user exists, show home, otherwise register
  const user = loadUser();
  if(user) showHome(); else showRegister();

  // populate filters initially
  populateSubjectFilter();
  loadShopState();
  applySavedTheme();
  applyShopCosmetics();
  if(qs('sortTasksBy')) qs('sortTasksBy').value = currentSortMode;
  if(qs('taskDateTime')) qs('taskDateTime').addEventListener('input', updateAutoImportancePreview);

  // Keyboard accessibility: shortcuts (when not typing in inputs)
  document.addEventListener('keydown', (e)=>{
    const tag = (e.target && e.target.tagName) || '';
    const typing = ['INPUT','TEXTAREA','SELECT'].includes(tag) || e.target.isContentEditable;
    if(typing) return; // don't intercept when typing
    if(e.key === 'n' || e.key === 'N'){
      e.preventDefault(); showCreateTask();
    } else if(e.key === 'p' || e.key === 'P'){
      e.preventDefault(); showProfile();
    } else if(e.key === 'Escape'){
      e.preventDefault(); showHome();
    }
  });

  // helper to move focus between cards
  window.focusNextCard = function(currentCard, offset){
    const cards = Array.from(document.querySelectorAll('.task-card'));
    if(!cards.length) return;
    const idx = cards.indexOf(currentCard);
    let next = idx + offset;
    if(next < 0) next = cards.length - 1;
    if(next >= cards.length) next = 0;
    const target = cards[next];
    if(target) target.focus();
  }
});

function toggleTheme(){
  const isDark = document.body.classList.toggle('dark');
  localStorage.setItem('studyflow_theme', isDark ? 'dark' : 'light');
  const button = qs('themeToggleBtn');
  if(button) button.textContent = isDark ? 'Modo claro' : 'Modo oscuro';
}

function applySavedTheme(){
  const saved = localStorage.getItem('studyflow_theme') || 'light';
  if(saved === 'dark'){
    document.body.classList.add('dark');
    if(qs('themeToggleBtn')) qs('themeToggleBtn').textContent = 'Modo claro';
  } else {
    document.body.classList.remove('dark');
    if(qs('themeToggleBtn')) qs('themeToggleBtn').textContent = 'Modo oscuro';
  }
  applyShopCosmetics();
}
