const KEY = 'todo.tasks';
const $ = id => document.getElementById(id);
const list = $('list');

// State: the single source of truth
let tasks = load();
let filter = 'all';
let editing = null;

function load() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(data) ? data.filter(t => t && typeof t.text === 'string') : [];
  } catch { return []; }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(tasks)); $('warn').textContent = ''; }
  catch { $('warn').textContent = 'Could not save. Changes will be lost on reload.'; }
}

function el(tag, props) { return Object.assign(document.createElement(tag), props); }

function button(action, label, text) {
  const b = el('button', { type: 'button', textContent: label });
  b.dataset.action = action;
  b.setAttribute('aria-label', `${label} task: ${text}`);
  return b;
}

// Read: rebuild the view from state
function render() {
  const shown = tasks.filter(t => filter === 'all' || t.done === (filter === 'completed'));
  list.replaceChildren(...shown.map(t => {
    const li = el('li', { className: t.done ? 'done' : '' });
    li.dataset.id = t.id;
    const box = el('input', { type: 'checkbox', checked: t.done });
    box.setAttribute('aria-label', `Completed: ${t.text}`);
    if (t.id === editing) {
      const field = el('input', { className: 'edit', value: t.text, maxLength: 200 });
      field.setAttribute('aria-label', 'Edit task');
      li.append(field, button('save', 'Save', t.text), button('cancel', 'Cancel', t.text));
    } else {
      li.append(box, el('span', { textContent: t.text }), button('edit', 'Edit', t.text), button('delete', 'Delete', t.text));
    }
    return li;
  }));
  $('empty').textContent = shown.length ? '' : 'No tasks here. Add one above or change the filter.';
  const left = tasks.filter(t => !t.done).length;
  $('count').textContent = `${left} ${left === 1 ? 'task' : 'tasks'} left`;
  document.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === filter));
  list.querySelector('.edit')?.focus();
}

function update() { save(); render(); }

// Create
$('form').addEventListener('submit', e => {
  e.preventDefault();
  const text = $('input').value.trim();
  if (!text) return;
  tasks.push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2), text, done: false });
  $('input').value = '';
  update();
});

// Update (edit) helper: an empty edit keeps the old text
function commit(li) {
  const task = tasks.find(t => t.id === li.dataset.id);
  task.text = li.querySelector('.edit').value.trim() || task.text;
  editing = null;
  update();
}

// Delegated listeners: one per event type on the list
list.addEventListener('click', e => {
  const action = e.target.dataset.action;
  if (!action) return;
  const li = e.target.closest('li');
  const id = li.dataset.id;
  if (action === 'save') return commit(li);
  if (action === 'delete') { tasks = tasks.filter(t => t.id !== id); return update(); }
  editing = action === 'edit' ? id : null;
  render();
});

list.addEventListener('change', e => {
  if (e.target.type !== 'checkbox') return;
  tasks.find(t => t.id === e.target.closest('li').dataset.id).done = e.target.checked;
  update();
});

list.addEventListener('keydown', e => {
  if (!e.target.classList.contains('edit')) return;
  if (e.key === 'Enter') commit(e.target.closest('li'));
  if (e.key === 'Escape') { editing = null; render(); }
});

$('filters').addEventListener('click', e => {
  if (!e.target.dataset.filter) return;
  filter = e.target.dataset.filter;
  editing = null;
  render();
});

$('clear').addEventListener('click', () => { tasks = tasks.filter(t => !t.done); update(); });

// Keep several open tabs in sync
addEventListener('storage', e => { if (e.key === KEY) { tasks = load(); render(); } });

render();
