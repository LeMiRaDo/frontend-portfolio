"use strict";
const initial = () => ({ nodes: [{ id: 'a', title: 'Редизайн сервиса', kind: 'Проект', note: 'Собрать понятное рабочее пространство для команды.' }, { id: 'b', title: 'Исследование', kind: 'Задача', note: 'Проверить сценарии и собрать обратную связь.' }, { id: 'c', title: 'Дизайн-система', kind: 'Источник', note: 'Токены, типографика и компоненты.' }, { id: 'd', title: 'Контекстные панели', kind: 'Идея', note: 'Показывать свойства выбранного объекта.' }, { id: 'e', title: 'Проверка UX', kind: 'Задача', note: 'Клавиатура, мобильный экран, пустые состояния.' }, { id: 'f', title: 'Референсы', kind: 'Источник', note: 'Примеры организации рабочих пространств.' }], edges: [['a', 'b'], ['a', 'c'], ['a', 'd'], ['b', 'e'], ['c', 'f'], ['d', 'e']] });
const key = 'portfolio-atlas-v1';
const kinds = ['Проект', 'Задача', 'Источник', 'Идея'];
const $ = (id) => document.getElementById(id);
const make = (tag, value) => { const n = document.createElement(tag); if (value !== undefined)
    n.textContent = value; return n; };
function valid(x) { if (!x || typeof x !== 'object')
    return false; const s = x; if (!Array.isArray(s.nodes) || !Array.isArray(s.edges) || s.nodes.length < 1 || s.nodes.length > 12)
    return false; const ids = new Set(s.nodes.map(n => n?.id)); return ids.size === s.nodes.length && s.nodes.every(n => n && typeof n.id === 'string' && typeof n.title === 'string' && n.title.length > 0 && n.title.length <= 60 && kinds.includes(n.kind) && typeof n.note === 'string' && n.note.length <= 1000) && s.edges.length <= 66 && s.edges.every(e => Array.isArray(e) && e.length === 2 && e[0] !== e[1] && ids.has(e[0]) && ids.has(e[1])) && new Set(s.edges.map(e => JSON.stringify([...e].sort()))).size === s.edges.length; }
let state = initial();
try {
    const stored = JSON.parse(localStorage.getItem(key) || 'null');
    if (valid(stored))
        state = stored;
}
catch { }
let selected = state.nodes[0].id;
let previous = null;
const current = () => state.nodes.find(n => n.id === selected);
function save(message) { try {
    localStorage.setItem(key, JSON.stringify(state));
    $('status').textContent = message + ' · сохранено локально';
}
catch {
    $('status').textContent = message + ' · хранилище недоступно';
} }
function select(id) { selected = id; render(); if ($('inspector').hidden)
    toggle(true); }
function remember() { previous = { state: JSON.parse(JSON.stringify(state)), selected }; $('undo').disabled = false; }
function matches(x) { const q = $('search').value.toLowerCase().trim(), kind = $('kind-filter').value; return (!kind || x.kind === kind) && (!q || `${x.title} ${x.kind} ${x.note}`.toLowerCase().includes(q)); }
const ns = 'http://www.w3.org/2000/svg';
function svg(tag, attrs) { const e = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(attrs))
    e.setAttribute(k, String(v)); return e; }
function renderGraph() { const graph = document.getElementById('graph'); graph.replaceChildren(); const n = state.nodes.length, positions = new Map(); state.nodes.forEach((x, i) => { const a = -Math.PI / 2 + 2 * Math.PI * i / n; positions.set(x.id, n === 1 ? [340, 240] : n > 8 ? [115 + (i % 4) * 150, 100 + Math.floor(i / 4) * 140] : [340 + 222 * Math.cos(a), 240 + 165 * Math.sin(a)]); }); for (const [a, b] of state.edges) {
    const p = positions.get(a), q = positions.get(b);
    graph.append(svg('path', { d: `M${p[0]},${p[1]} L${q[0]},${q[1]}`, class: 'edge' + (a === selected || b === selected ? ' active' : '') }));
} const query = $('search').value.toLowerCase().trim(); for (const x of state.nodes) {
    const [px, py] = positions.get(x.id);
    const g = svg('g', { transform: `translate(${px - 65},${py - 27})`, class: 'graph-node' + (x.id === selected ? ' selected' : '') + (!matches(x) ? ' dim' : ''), tabindex: 0, role: 'button', 'aria-label': x.title, 'aria-pressed': String(x.id === selected) });
    g.append(svg('rect', { width: 130, height: 54 }));
    const label = svg('text', { x: 10, y: 23 });
    label.textContent = x.title.length > 14 ? x.title.slice(0, 13) + '…' : x.title;
    if (label.textContent !== x.title) {
        const tooltip = svg('title', {});
        tooltip.textContent = x.title;
        g.append(tooltip);
    }
    const sub = svg('text', { x: 10, y: 40, class: 'sub' });
    sub.textContent = ' ' + x.kind;
    g.setAttribute('aria-label', label.textContent + ' ' + x.kind + (label.textContent !== x.title ? ' — ' + x.title : ''));
    g.append(label, sub);
    g.addEventListener('click', () => select(x.id));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        select(x.id);
        graph.querySelector(`[aria-pressed="true"]`)?.focus();
    } });
    graph.append(g);
} $('stats').textContent = `${n} объектов / ${state.edges.length} связей`; }
function renderList() { const list = $('list'), q = $('search').value.toLowerCase().trim(); list.replaceChildren(); for (const x of state.nodes.filter(matches)) {
    const b = make('button');
    b.append(make('b', x.title), make('small', x.kind));
    b.setAttribute('aria-pressed', String(x.id === selected));
    b.onclick = () => { select(x.id); list.querySelector('[aria-pressed="true"]')?.focus(); };
    list.append(b);
} if (!list.children.length)
    list.append(make('p', 'Нет совпадений')); }
function render() { const x = current(); $('selected-name').textContent = x.title; $('title').value = x.title; $('type').value = x.kind; $('note').value = x.note; $('delete').disabled = state.nodes.length === 1; const related = state.edges.filter(e => e.includes(x.id)).map(e => e[0] === x.id ? e[1] : e[0]); const links = $('links'); links.replaceChildren(); for (const id of related) {
    const row = make('div');
    row.className = 'linkrow';
    const open = make('button', state.nodes.find(n => n.id === id).title);
    open.onclick = () => select(id);
    const remove = make('button', '×');
    remove.setAttribute('aria-label', 'Удалить связь с ' + state.nodes.find(n => n.id === id).title);
    remove.onclick = () => { remember(); state.edges = state.edges.filter(e => !(e.includes(x.id) && e.includes(id))); render(); save('Связь удалена'); };
    row.append(open, remove);
    links.append(row);
} if (!related.length)
    links.append(make('small', 'Связей пока нет')); const target = $('target'); target.replaceChildren(); for (const node of state.nodes.filter(n => n.id !== x.id && !related.includes(n.id))) {
    const opt = make('option', node.title);
    opt.value = node.id;
    target.append(opt);
} $('connect').disabled = !target.options.length; $('new').disabled = state.nodes.length >= 12; renderGraph(); renderList(); }
function toggle(on) { $('inspector').hidden = !on; $('workspace').classList.toggle('single', !on); $('toggle').setAttribute('aria-expanded', String(on)); $('toggle').textContent = on ? 'Скрыть свойства' : 'Показать свойства'; }
$('toggle').onclick = () => toggle($('inspector').hidden);
$('search').oninput = () => { renderGraph(); renderList(); };
$('kind-filter').onchange = () => { renderGraph(); renderList(); };
$('edit').onsubmit = e => { e.preventDefault(); const name = $('title').value.trim(); if (!name) {
    $('status').textContent = 'Введите название';
    return;
} remember(); Object.assign(current(), { title: name, kind: $('type').value, note: $('note').value }); render(); save('Объект обновлён'); };
$('connect').onclick = () => { const target = $('target').value; if (target && target !== selected && !state.edges.some(e => e.includes(target) && e.includes(selected))) {
    remember();
    state.edges.push([selected, target]);
    render();
    save('Связь добавлена');
} };
$('delete').onclick = () => { if (state.nodes.length <= 1)
    return; remember(); state.nodes = state.nodes.filter(n => n.id !== selected); state.edges = state.edges.filter(e => !e.includes(selected)); selected = state.nodes[0].id; render(); save('Объект удалён'); };
const dialog = $('create');
$('new').onclick = () => { $('new-title').value = ''; dialog.showModal(); $('new-title').focus(); };
$('cancel').onclick = () => dialog.close();
$('create-form').onsubmit = e => { e.preventDefault(); const title = $('new-title').value.trim(); if (!title || state.nodes.length >= 12)
    return; const id = 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); remember(); state.nodes.push({ id, title, kind: $('new-type').value, note: '' }); selected = id; dialog.close(); toggle(true); render(); save('Объект создан'); };
$('reset').onclick = () => { remember(); state = initial(); selected = state.nodes[0].id; render(); save('Демо сброшено'); };
$('export').onclick = () => { const a = make('a'), url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })); a.href = url; a.download = 'atlas.json'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000); };
render();
$('undo').onclick = () => { if (!previous)
    return; state = previous.state; selected = previous.selected; previous = null; $('undo').disabled = true; render(); save('Последнее изменение отменено'); };
const importDialog = $('import-dialog');
let importCandidate = null;
function invalidateImport(message) { importCandidate = null; $('import-apply').disabled = true; $('import-status').textContent = message; }
$('import-open').onclick = () => { invalidateImport('Выберите файл экспорта Atlas (до 128 КБ).'); $('import-file').value = ''; importDialog.showModal(); };
$('import-cancel').onclick = () => importDialog.close();
$('import-file').onchange = async () => { const field = $('import-file'), f = field.files?.[0]; invalidateImport('Проверка файла…'); if (!f) {
    invalidateImport('Выберите файл.');
    return;
} if (f.size > 128 * 1024) {
    invalidateImport('Файл больше 128 КБ.');
    return;
} try {
    const x = JSON.parse(await f.text());
    if (field.files?.[0] !== f || !importDialog.open)
        return;
    if (!valid(x)) {
        invalidateImport('Некорректная структура, дубли связей или недопустимый размер графа.');
        return;
    }
    importCandidate = x;
    $('import-status').textContent = `${x.nodes.length} объектов, ${x.edges.length} связей. Текущий граф будет заменён, последнее изменение можно отменить.`;
    $('import-apply').disabled = false;
}
catch {
    if (field.files?.[0] === f)
        invalidateImport('Невалидный JSON.');
} };
$('import-apply').onclick = () => { if (!importCandidate)
    return; remember(); state = importCandidate; selected = state.nodes[0].id; importCandidate = null; importDialog.close(); $('search').value = ''; $('kind-filter').value = ''; render(); save('Граф импортирован'); };
