const P27_STORAGE_KEY = 'bodylog-planner-2027-v1'
const P27_MONTHS = [
  ['2027-01', 'Janeiro'], ['2027-02', 'Fevereiro'], ['2027-03', 'Março'],
  ['2027-04', 'Abril'], ['2027-05', 'Maio'], ['2027-06', 'Junho'],
  ['2027-07', 'Julho'], ['2027-08', 'Agosto'], ['2027-09', 'Setembro'],
  ['2027-10', 'Outubro'], ['2027-11', 'Novembro'], ['2027-12', 'Dezembro'],
]
const P27_TASKS = {
  professional: [
    ['feedbacks', 'Realizar 6 feedbacks com o gestor no ano'],
    ['priorities', 'Revisar prioridades em pelo menos 3 semanas de cada mês'],
    ['improvements', 'Registrar pontos de melhoria e acompanhar a evolução'],
  ],
  housing: [
    ['case', 'Acompanhar o processo judicial'],
    ['alternative', 'Preparar um plano alternativo'],
    ['april', 'Decidir sobre a espera em abril'],
    ['property', 'Se necessário, buscar outro imóvel'],
    ['movein', 'Estar morando no apartamento até julho'],
  ],
  learning: [
    ['books', 'Ler 5 livros no ano'],
    ['study', 'Estudar 1 vez por semana'],
    ['research', 'Pesquisar pós/MBA em janeiro'],
    ['enroll', 'Matricular-se até fevereiro'],
    ['finish', 'Tentar concluir a formação até dezembro'],
  ],
}
const P27_REVIEW_FIELDS = [
  { key: 'feedbacks', label: 'Feedbacks com gestor', suffix: 'realizados', type: 'number' },
  { key: 'priorityWeeks', label: 'Semanas com prioridades revisadas', suffix: 'de 4', type: 'number', max: 4 },
  { key: 'dates', label: 'Dates', suffix: 'realizados', type: 'number' },
  { key: 'newDates', label: 'Dates em lugares novos', suffix: 'realizados', type: 'number' },
  { key: 'friends', label: 'Encontros com amigos', suffix: 'realizados', type: 'number' },
  { key: 'family', label: 'Encontros com família', suffix: 'realizados', type: 'number' },
  { key: 'trips', label: 'Viagens', suffix: 'planejadas ou realizadas', type: 'number' },
  { key: 'books', label: 'Livros concluídos', suffix: 'no mês', type: 'number' },
  { key: 'studySessions', label: 'Sessões de estudo', suffix: 'realizadas', type: 'number' },
  { key: 'mba', label: 'Pós/MBA', placeholder: 'Pesquisa, matrícula ou andamento da formação', type: 'text' },
  { key: 'housing', label: 'Moradia: situação e próximos passos', placeholder: 'Registre atualizações e decisões', type: 'textarea' },
  { key: 'professional', label: 'Profissional: feedback e organização', placeholder: 'Pontos de evolução e próximos passos', type: 'textarea' },
]

function _p27EmptyMonth() {
  return {
    weight: '', bodyFat: '', cardioWeeks: '', feedbacks: '', priorityWeeks: '',
    dates: '', newDates: '', friends: '', family: '', trips: '', books: '',
    studySessions: '', mba: '', housing: '', professional: '',
  }
}

function _p27ReadState() {
  const defaults = {
    tasks: {},
    logs: [],
    indicators: [
      { id: 'diet', name: 'Dieta', target: 5 }, { id: 'cardio', name: 'Cardio', target: 4 },
      { id: 'sleep', name: 'Sono', target: 6 }, { id: 'training', name: 'Treino', target: 4 },
      { id: 'study', name: 'Estudo', target: 4 }, { id: 'water', name: 'Água', target: 7 },
      { id: 'mobility', name: 'Mobilidade', target: 3 }, { id: 'screen', name: 'Timescreen', target: 4 },
    ],
    checkins: {},
    statuses: { professional: 'Pendente', housing: 'Pendente', personal: 'Pendente', learning: 'Pendente' },
    months: Object.fromEntries(P27_MONTHS.map(([key]) => [key, _p27EmptyMonth()])),
  }
  try {
    const saved = JSON.parse(localStorage.getItem(P27_STORAGE_KEY) || '{}')
    return {
      ...defaults,
      ...saved,
      tasks: { ...defaults.tasks, ...(saved.tasks || {}) },
      logs: Array.isArray(saved.logs) ? saved.logs : [],
      indicators: Array.isArray(saved.indicators) ? saved.indicators : defaults.indicators,
      checkins: saved.checkins || {},
      statuses: { ...defaults.statuses, ...(saved.statuses || {}) },
      months: Object.fromEntries(P27_MONTHS.map(([key]) => [key, { ..._p27EmptyMonth(), ...(saved.months?.[key] || {}) }])),
    }
  } catch (error) {
    console.warn('Não foi possível ler o planner 2027 salvo.', error)
    return defaults
  }
}

let _p27SaveQueue = Promise.resolve()
function _p27SaveState() {
  const snapshot = JSON.parse(JSON.stringify(_p27State))
  _p27SaveQueue = _p27SaveQueue.then(() => savePlanner2027(snapshot)).catch(error => {
    console.error('Planner save failed', error)
    if (typeof showAppToast === 'function') showAppToast('Não foi possível salvar os dados do planner.', 'error')
  })
}
function _p27Escape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

function _p27TaskMarkup(group) {
  return P27_TASKS[group].map(([key, label]) => `
    <label class="p27-task">
      <input type="checkbox" data-task="${key}" data-group="${group}" ${_p27State.tasks[key] ? 'checked' : ''}>
      <span class="p27-task-box" aria-hidden="true"></span>
      <span>${label}</span>
    </label>`).join('')
}

function _p27MonthlyRows() {
  return P27_MONTHS.map(([key, label]) => {
    const month = _p27State.months[key]
    return `<tr>
      <th scope="row">${label}</th>
      <td><input type="number" inputmode="decimal" step="0.1" min="0" data-month="${key}" data-month-field="weight" value="${_p27Escape(month.weight)}" aria-label="Peso em ${label}"></td>
      <td><input type="number" inputmode="decimal" step="0.1" min="0" max="100" data-month="${key}" data-month-field="bodyFat" value="${_p27Escape(month.bodyFat)}" aria-label="Gordura corporal em ${label}"></td>
      <td><input type="number" inputmode="numeric" step="1" min="0" max="4" data-month="${key}" data-month-field="cardioWeeks" value="${_p27Escape(month.cardioWeeks)}" aria-label="Semanas de cardio cumpridas em ${label}"></td>
    </tr>`
  }).join('')
}

function _p27ReviewFieldMarkup(monthKey, month, field) {
  const value = _p27Escape(month[field.key])
  const placeholder = _p27Escape(field.placeholder || '')
  if (field.type === 'textarea') {
    return `<label class="p27-review-note"><span>${field.label}</span><textarea data-month="${monthKey}" data-month-field="${field.key}" rows="3" placeholder="${placeholder}">${value}</textarea></label>`
  }
  const type = field.type === 'number' ? 'number' : 'text'
  const limits = field.type === 'number' ? `min="0" ${field.max ? `max="${field.max}"` : ''} inputmode="numeric"` : ''
  return `<label class="p27-review-field"><span>${field.label}</span><input type="${type}" ${limits} data-month="${monthKey}" data-month-field="${field.key}" value="${value}" placeholder="${placeholder}"><small>${field.suffix || ''}</small></label>`
}

function _p27Reviews() {
  return P27_MONTHS.map(([key, label], index) => {
    const month = _p27State.months[key]
    const summary = `${month.feedbacks || 0} feedbacks · ${month.dates || 0} dates · ${month.friends || 0} encontros com amigos`
    return `<details class="p27-review" ${index === 0 ? 'open' : ''}>
      <summary><span class="p27-review-month">${label}</span><span class="p27-review-summary">${summary}</span><span class="p27-review-chevron" aria-hidden="true">+</span></summary>
      <div class="p27-review-body">
        <div class="p27-review-fields">${P27_REVIEW_FIELDS.filter(field => field.type === 'number').map(field => _p27ReviewFieldMarkup(key, month, field)).join('')}</div>
        <div class="p27-review-notes">${P27_REVIEW_FIELDS.filter(field => field.type !== 'number').map(field => _p27ReviewFieldMarkup(key, month, field)).join('')}</div>
      </div>
    </details>`
  }).join('')
}

function _p27Render() {
  document.getElementById('p27-professional-tasks').innerHTML = _p27TaskMarkup('professional')
  document.getElementById('p27-housing-tasks').innerHTML = _p27TaskMarkup('housing')
  document.getElementById('p27-learning-tasks').innerHTML = _p27TaskMarkup('learning')
  document.getElementById('p27-monthly-rows').innerHTML = _p27MonthlyRows()
  document.getElementById('p27-review-list').innerHTML = _p27Reviews()
  document.getElementById('p27-monthly-rows-copy').innerHTML = _p27MonthlyRows()
  document.getElementById('p27-review-list-copy').innerHTML = _p27Reviews()
  document.getElementById('p27-month-select').innerHTML = P27_MONTHS.map(([key, name]) => `<option value="${key}">${name}</option>`).join('')
  document.getElementById('p27-log-date').value = new Date().toISOString().slice(0, 10)
  _p27RenderLogs()
  selectP27Month(document.getElementById('p27-month-select').value)
  document.querySelectorAll('[data-status]').forEach(select => { select.value = _p27State.statuses[select.dataset.status] || 'Pendente' })
  _p27UpdateSummary()
}
function _p27UpdateSummary() {
  const allTasks = Object.values(P27_TASKS).flat()
  const done = allTasks.filter(([key]) => _p27State.tasks[key]).length
  const percent = Math.round((done / allTasks.length) * 100)
  const feedbacks = P27_MONTHS.reduce((sum, [key]) => sum + (Number(_p27State.months[key].feedbacks) || 0), 0)
  const books = P27_MONTHS.reduce((sum, [key]) => sum + (Number(_p27State.months[key].books) || 0), 0)
  document.getElementById('p27-kpi-progress').textContent = `${percent}%`
  document.getElementById('p27-kpi-progress-sub').textContent = `${done} de ${allTasks.length} ações`
  document.getElementById('p27-kpi-feedbacks').innerHTML = `${feedbacks} <small>/ 6</small>`
  document.getElementById('p27-kpi-books').innerHTML = `${books} <small>/ 5</small>`
}

function _p27HandleChange(event) {
  const target = event.target
  if (target.matches('[data-task]')) {
    _p27State.tasks[target.dataset.task] = target.checked
    _p27SaveState()
    _p27UpdateSummary()
    return
  }
  if (target.matches('[data-status]')) {
    _p27State.statuses[target.dataset.status] = target.value
    _p27SaveState()
    return
  }
  if (target.matches('[data-month-field]')) {
    const { month, monthField } = target.dataset
    _p27State.months[month][monthField] = target.value
    _p27SaveState()
    _p27UpdateSummary()
    const review = target.closest('details')
    if (review) {
      const summary = review.querySelector('.p27-review-summary')
      const monthData = _p27State.months[month]
      summary.textContent = `${monthData.feedbacks || 0} feedbacks · ${monthData.dates || 0} dates · ${monthData.friends || 0} encontros com amigos`
    }
  }
}

function switchP27Tab(tab) {
  document.querySelectorAll('[data-p27-tab]').forEach(b => { const active = b.dataset.p27Tab === tab; b.classList.toggle('active', active); b.setAttribute('aria-selected', String(active)) })
  document.querySelectorAll('.p27-tab-panel').forEach(p => p.classList.toggle('active', p.id === `p27-panel-${tab}`))
}
let _p27WeekDate = new Date()
function _p27WeekStart(date) { const d = new Date(date); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d }
function _p27DateKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }
function _p27RenderLogs() {
  const grid = document.getElementById('p27-checkin-grid'); if (!grid || !_p27State) return
  const start = _p27WeekStart(_p27WeekDate), days = Array.from({ length: 7 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d })
  const labels = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'], fmt = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`
  document.getElementById('p27-week-label').textContent = `${fmt(days[0])} – ${fmt(days[6])}`
  grid.innerHTML = `<div class="p27-checkin-header"><span></span>${days.map((d, i) => `<span>${labels[i]}<small>${d.getDate()}</small></span>`).join('')}</div>` + _p27State.indicators.map(ind => {
    const count = days.filter(d => _p27State.checkins[`${_p27DateKey(d)}:${ind.id}`] === true).length
    return `<div class="p27-checkin-row"><div class="p27-checkin-name"><b>${_p27Escape(ind.name)}</b><small>${ind.target}x/semana</small><em>${count >= ind.target ? '✓ meta cumprida' : `${count} de ${ind.target}`}</em></div>${days.map(d => { const key = `${_p27DateKey(d)}:${ind.id}`, value = _p27State.checkins[key]; return `<button type="button" class="p27-checkin-dot ${value === true ? 'done' : value === false ? 'missed' : 'unset'}" aria-label="${_p27Escape(ind.name)} ${fmt(d)}" onclick="toggleP27Checkin('${key}')">${value === true ? '✓' : value === false ? '×' : '·'}</button>` }).join('')}</div>`
  }).join('')
}
function toggleP27Checkin(key) { const value = _p27State.checkins[key]; _p27State.checkins[key] = value === true ? false : true; _p27RenderLogs(); _p27SaveState() }
function shiftP27Week(amount) { _p27WeekDate.setDate(_p27WeekDate.getDate() + amount * 7); _p27RenderLogs() }
function goP27Today() { _p27WeekDate = new Date(); _p27RenderLogs() }
function openP27IndicatorForm() { const form = document.getElementById('p27-indicator-form'); form.hidden = !form.hidden }
function saveP27Indicator(event) {
  event.preventDefault()
  const name = document.getElementById('p27-indicator-name').value.trim(), target = Number(document.getElementById('p27-indicator-target').value)
  if (!name || !target) return
  _p27State.indicators.push({ id: `custom-${Date.now()}`, name, target })
  event.target.reset(); event.target.hidden = true; _p27RenderLogs(); _p27SaveState()
}function selectP27Month(key) {
  if (!_p27State) return
  const month = _p27State.months[key], label = P27_MONTHS.find(x => x[0] === key)?.[1]
  document.getElementById('p27-month-focus').innerHTML = `<div class="p27-month-focus"><strong>${label}</strong><span>Peso: ${_p27Escape(month.weight || '—')} kg</span><span>Gordura: ${_p27Escape(month.bodyFat || '—')}%</span><span>Cardio: ${_p27Escape(month.cardioWeeks || '0')} / 4 semanas</span></div>`
  document.querySelectorAll('#p27-review-list-copy details').forEach((d, i) => d.open = P27_MONTHS[i][0] === key)
}
function _p27Normalize(saved) {
  const base = _p27ReadState()
  return { ...base, ...saved, tasks: { ...base.tasks, ...(saved.tasks || {}) }, statuses: { ...base.statuses, ...(saved.statuses || {}) }, logs: Array.isArray(saved.logs) ? saved.logs : [], indicators: Array.isArray(saved.indicators) ? saved.indicators : base.indicators, checkins: saved.checkins || {}, months: Object.fromEntries(P27_MONTHS.map(([key]) => [key, { ..._p27EmptyMonth(), ...(saved.months?.[key] || {}) }])) }
}
let _p27State = null
let _p27EventsBound = false

async function initPlanner2027() {
  try {
    const remote = await fetchPlanner2027()
    _p27State = Object.keys(remote || {}).length ? _p27Normalize(remote) : _p27ReadState()
    if (!Object.keys(remote || {}).length && localStorage.getItem(P27_STORAGE_KEY)) await savePlanner2027(_p27State)
  } catch (error) {
    console.error(error)
    if (typeof showAppToast === 'function') showAppToast('Não foi possível carregar o planner do banco de dados.', 'error')
    return
  }
  _p27Render()
  const root = document.querySelector('#section-planner2027 .p27-page')
  if (!root || _p27EventsBound) return
  root.addEventListener('change', _p27HandleChange)
  root.addEventListener('input', event => {
    if (event.target.matches('[data-month-field]')) _p27HandleChange(event)
  })
  _p27EventsBound = true
}
