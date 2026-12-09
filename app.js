const STORAGE_KEY = 'mindgarden.notes.v1';
const TOPICS_KEY = 'mindgarden.topics.v1';
const palette = ['#eaf0e8', '#f5e8dc', '#eceaf4', '#f4efd9'];
let notes = readStored(STORAGE_KEY, []);
let customTopics = readStored(TOPICS_KEY, []);
let currentView = 'all';
let currentTopic = '';
let sortNewest = true;
let editingId = null;
let toastTimer;

const $ = (selector) => document.querySelector(selector);
const grid = $('#notes-grid');
const dialog = $('#note-dialog');
const form = $('#note-form');

function readStored(key, fallback) {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}
function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  localStorage.setItem(TOPICS_KEY, JSON.stringify(customTopics));
}
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function dateLabel(timestamp) {
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(date);
}
function allTopics() {
  return [...new Set([...customTopics, ...notes.flatMap((note) => note.tags || [])])].sort((a, b) => a.localeCompare(b));
}
function renderTopics() {
  const list = $('#topic-list');
  list.innerHTML = allTopics().map((topic, index) => `<button class="nav-item topic-item ${currentTopic === topic ? 'active' : ''}" data-topic="${escapeHTML(topic)}"><span class="topic-dot" style="background:${palette[index % palette.length]}"></span>${escapeHTML(topic)}</button>`).join('');
  list.querySelectorAll('[data-topic]').forEach((button) => button.addEventListener('click', () => {
    currentTopic = button.dataset.topic;
    currentView = 'topic';
    $('.nav-item[data-view="all"]').classList.remove('active');
    $('.nav-item[data-view="pinned"]').classList.remove('active');
    $('#view-title').textContent = currentTopic;
    $('#notes-heading').textContent = currentTopic;
    $('#notes-subheading').textContent = 'Thoughts gathered around this topic.';
    renderTopics();
    renderNotes();
  }));
}
function filteredNotes() {
  const search = $('#search-input').value.trim().toLowerCase();
  return notes.filter((note) => {
    const matchesView = currentView === 'pinned' ? note.pinned : currentView === 'topic' ? (note.tags || []).includes(currentTopic) : true;
    const haystack = `${note.title} ${note.body} ${(note.tags || []).join(' ')}`.toLowerCase();
    return matchesView && haystack.includes(search);
  }).sort((a, b) => sortNewest ? b.updatedAt - a.updatedAt : a.updatedAt - b.updatedAt);
}
function renderNotes() {
  const visible = filteredNotes();
  $('#all-count').textContent = notes.length;
  grid.innerHTML = visible.map((note) => `
    <article class="note-card" data-id="${escapeHTML(note.id)}">
      ${note.pinned ? '<span class="pin-mark" title="Pinned">⌑</span>' : ''}
      <div class="note-card-top"><span class="note-kind">${note.title ? 'NOTE' : 'QUICK THOUGHT'}</span><button class="note-menu" data-action="menu" aria-label="Note options">···</button></div>
      ${note.title ? `<h3 class="note-title">${escapeHTML(note.title)}</h3>` : ''}
      <p class="note-body">${escapeHTML(note.body)}</p>
      <div class="note-footer"><div class="tag-list">${(note.tags || []).slice(0, 3).map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join('')}</div><span class="note-date">${dateLabel(note.updatedAt)}</span></div>
    </article>`).join('');
  const isEmpty = visible.length === 0;
  $('#empty-state').hidden = !isEmpty;
  grid.hidden = isEmpty;
  if (isEmpty) {
    const searching = $('#search-input').value.trim() !== '';
    $('#empty-title').textContent = searching ? 'Nothing found yet.' : currentView === 'pinned' ? 'Nothing pinned just yet.' : 'A fresh page.';
    $('#empty-copy').textContent = searching ? 'Try another phrase or topic.' : currentView === 'pinned' ? 'Pin the thoughts you want close at hand.' : 'Capture a thought above. Your future self will thank you.';
  }
}
function selectView(view) {
  currentView = view;
  currentTopic = '';
  document.querySelectorAll('.nav-item[data-view]').forEach((item) => item.classList.toggle('active', item.dataset.view === view));
  $('#view-title').textContent = view === 'pinned' ? 'Pinned' : 'All notes';
  $('#notes-heading').textContent = view === 'pinned' ? 'Close at hand' : 'Recently gathered';
  $('#notes-subheading').textContent = view === 'pinned' ? 'The thoughts you want to keep in view.' : 'The little things that make up a big picture.';
  renderTopics();
  renderNotes();
}
function openEditor(note = null) {
  editingId = note?.id ?? null;
  $('#note-title').value = note?.title ?? '';
  $('#note-body').value = note?.body ?? '';
  $('#note-tags').value = (note?.tags ?? []).join(', ');
  $('#save-note').innerHTML = note ? 'Save changes <span>→</span>' : 'Save thought <span>→</span>';
  dialog.showModal();
  setTimeout(() => (note ? $('#note-title') : $('#note-body')).focus(), 0);
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2300);
}
function parseTags(value) {
  return [...new Set(value.split(',').map((tag) => tag.trim().replace(/^#/, '').slice(0, 30)).filter(Boolean))].slice(0, 8);
}

form.addEventListener('submit', (event) => {
  if (event.submitter?.value === 'cancel') return;
  event.preventDefault();
  const title = $('#note-title').value.trim();
  const body = $('#note-body').value.trim();
  const tags = parseTags($('#note-tags').value);
  if (!title && !body) { $('#note-body').focus(); return; }
  const now = Date.now();
  if (editingId) {
    notes = notes.map((note) => note.id === editingId ? { ...note, title, body, tags, updatedAt: now } : note);
    showToast('Your thought has been updated.');
  } else {
    notes.unshift({ id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(16).slice(2)}`, title, body, tags, pinned: false, createdAt: now, updatedAt: now });
    showToast('Thought gathered.');
  }
  save();
  renderTopics();
  renderNotes();
  dialog.close();
});

document.querySelectorAll('.nav-item[data-view]').forEach((button) => button.addEventListener('click', () => selectView(button.dataset.view)));
$('#new-note-button').addEventListener('click', () => openEditor());
$('#empty-create').addEventListener('click', () => openEditor());
$('.close-dialog').addEventListener('click', () => dialog.close());
$('#search-input').addEventListener('input', renderNotes);
$('#sort-button').addEventListener('click', () => {
  sortNewest = !sortNewest;
  $('#sort-button').querySelector('span').textContent = sortNewest ? 'Newest first' : 'Oldest first';
  renderNotes();
});
$('#quick-capture').addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  const body = event.currentTarget.value.trim();
  if (!body) return;
  const now = Date.now();
  notes.unshift({ id: crypto.randomUUID?.() ?? `${now}-${Math.random().toString(16).slice(2)}`, title: '', body, tags: [], pinned: false, createdAt: now, updatedAt: now });
  event.currentTarget.value = '';
  save(); renderTopics(); renderNotes(); showToast('Thought gathered.');
});
grid.addEventListener('click', (event) => {
  const card = event.target.closest('.note-card');
  if (!card) return;
  const note = notes.find((item) => item.id === card.dataset.id);
  if (event.target.closest('[data-action="menu"]')) {
    const action = prompt('Type “edit”, “pin” or “delete” for this thought:');
    if (!action) return;
    if (action.toLowerCase() === 'edit') openEditor(note);
    else if (action.toLowerCase() === 'pin') {
      note.pinned = !note.pinned; note.updatedAt = Date.now(); save(); renderNotes(); showToast(note.pinned ? 'Pinned for later.' : 'Unpinned.');
    } else if (action.toLowerCase() === 'delete' && confirm('Delete this thought? This cannot be undone.')) {
      notes = notes.filter((item) => item.id !== note.id); save(); renderTopics(); renderNotes(); showToast('Thought deleted.');
    }
  } else openEditor(note);
});
$('#add-topic').addEventListener('click', () => {
  const topic = prompt('Name your new topic:')?.trim().replace(/^#/, '').slice(0, 30);
  if (!topic) return;
  if (!customTopics.some((item) => item.toLowerCase() === topic.toLowerCase())) customTopics.push(topic);
  save(); renderTopics(); showToast(`Topic “${topic}” added.`);
});
$('#export-button').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), notes, topics: customTopics }, null, 2)], { type: 'application/json' });
  const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = `mindgarden-backup-${new Date().toISOString().slice(0, 10)}.json`; link.click(); URL.revokeObjectURL(link.href); showToast('Your backup is ready.');
});
$('#import-button').addEventListener('click', () => $('#import-file').click());
$('#import-file').addEventListener('change', async (event) => {
  const file = event.target.files?.[0]; if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data.notes) || !data.notes.every((note) => note && typeof note.body === 'string')) throw new Error('Invalid backup');
    if (!confirm(`Import ${data.notes.length} notes? This replaces the notes in this browser.`)) return;
    notes = data.notes.map((note) => ({ id: note.id || `${Date.now()}-${Math.random()}`, title: String(note.title || ''), body: note.body, tags: Array.isArray(note.tags) ? note.tags.map(String) : [], pinned: Boolean(note.pinned), createdAt: Number(note.createdAt) || Date.now(), updatedAt: Number(note.updatedAt) || Date.now() }));
    customTopics = Array.isArray(data.topics) ? data.topics.map(String) : [];
    save(); selectView('all'); showToast('Backup imported.');
  } catch { showToast('That backup file could not be read.'); }
  event.target.value = '';
});
document.addEventListener('keydown', (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); $('#search-input').focus(); }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') { event.preventDefault(); openEditor(); }
  if (event.key === 'Escape' && dialog.open) dialog.close();
});
const today = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());
$('#today-label').textContent = today.toUpperCase();
renderTopics();
renderNotes();
