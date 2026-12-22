const P27_STORAGE_KEY = 'bodylog-planner-2027-v1'
const P27_MONTHS = [
  ['2027-01', 'Janeiro'], ['2027-02', 'Fevereiro'], ['2027-03', 'Março'],
  ['2027-04', 'Abril'], ['2027-05', 'Maio'], ['2027-06', 'Junho'],
  ['2027-07', 'Julho'], ['2027-08', 'Agosto'], ['2027-09', 'Setembro'],
  ['2027-10', 'Outubro'], ['2027-11', 'Novembro'], ['2027-12', 'Dezembro'],
]
const P27_TASKS = {
  professional: [
    ['feedbacks', 'Realizar 4 feedbacks com o gestor no ano'],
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
const P27_MONTHLY_CONFIG_DEFAULTS = {
  'free-meals': { target: 12, weight: 15, mode: 'max' }, cardio: { target: 20, weight: 18 }, training: { target: 16, weight: 15 },
  water: { target: 28, weight: 8 }, mobility: { target: 4, weight: 5 }, study: { target: 4, weight: 5 }, sleep: { target: 24, weight: 12 },
  dates: { target: 2, weight: 3 }, newDates: { target: 1, weight: 3 }, friends: { target: 2, weight: 3 }, family: { target: 2, weight: 3 },
  bodyWeight: { target: 85, weight: 5, mode: 'annual' }, bodyFat: { target: 16.5, weight: 5, mode: 'annual' },
}
const P27_MONTHLY_LABELS = { 'free-meals': 'Refeições livres', cardio: 'Cardio', training: 'Musculação', water: 'Água', mobility: 'Mobilidade', study: 'Estudo', sleep: 'Sono ≥ 7h30', dates: 'Dates', newDates: 'Dates em lugares novos', friends: 'Encontros com amigos', family: 'Encontros com família', bodyWeight: 'Peso corporal', bodyFat: 'Gordura corporal' }
let _p27ExerciseData = []
let _p27BodyData = []

function _p27ExerciseKind(entry) {
  const group = String(entry.grupo_nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  const name = String(entry.exercicio_nome || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  if (/mobilidade|mobility/.test(group)) return 'mobility'
  if (/aerob|cardio/.test(group) || /run|corrida|bike|cycling|ciclismo|walk|caminhada|futebol|soccer|swim|natacao|spinning/.test(name)) return 'cardio'
  if (/gym|muscul|strength|forca/.test(group)) return 'training'
  return null
}
function _p27ExerciseCount(kind, start, end) {
  const matches = _p27ExerciseData.filter(entry => entry.data >= start && entry.data <= end && _p27ExerciseKind(entry) === kind)
  return kind === 'cardio' ? matches.length : new Set(matches.map(entry => entry.data)).size
}
function _p27BodySummary(monthKey) {
  const end = `${monthKey}-31`, entries = _p27BodyData.filter(entry => String(entry.date) <= end).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const weights = entries.filter(entry => entry.peso != null && Number.isFinite(Number(entry.peso)))
  const weightEntry = weights.at(-1) || null
  const weightThisMonth = weights.filter(entry => String(entry.date).startsWith(monthKey)).at(-1) || null
  const observedFat = entries.filter(entry => _p27FatPercent(entry) != null)
  const fatEntry = observedFat.at(-1) || null
  const fatThisMonth = observedFat.filter(entry => String(entry.date).startsWith(monthKey)).at(-1) || null
  let fatPercent = fatEntry ? _p27FatPercent(fatEntry) : null
  let fatSource = fatThisMonth ? 'medida no Body' : fatEntry ? 'última medida' : null
  let fatDate = fatEntry?.date || null
  if (!fatThisMonth && fatEntry && weightEntry && String(weightEntry.date) >= String(fatEntry.date)) {
    const referenceWeight = Number(fatEntry.peso) || Number(weights.filter(entry => String(entry.date) <= String(fatEntry.date)).at(-1)?.peso)
    const currentWeight = Number(weightEntry.peso)
    if (referenceWeight > 0 && currentWeight > 0) {
      const leanMass = referenceWeight * (1 - fatPercent / 100)
      fatPercent = Math.round(Math.max(0, Math.min(100, (1 - leanMass / currentWeight) * 100)) * 10) / 10
      fatSource = 'estimativa pela última medida e peso atual'
      fatDate = weightEntry.date
    }
  }
  return {
    weight: weightEntry ? Number(weightEntry.peso) : null,
    weightDate: weightEntry?.date || null,
    weightCurrent: !!weightThisMonth,
    fatPercent,
    fatDate,
    fatSource,
    fatCurrent: !!fatThisMonth || (!!weightThisMonth && fatSource === 'estimativa pela última medida e peso atual'),
  }
}
function _p27FatPercent(entry) {
  if (!entry) return null
  for (const field of ['gorduraPct', 'percentual_gordura', 'perc_gordura_dobras']) {
    const value = entry[field] == null || entry[field] === '' ? NaN : Number(entry[field]); if (Number.isFinite(value)) return Math.round(value * 10) / 10
  }
  const weight = Number(entry.peso), fat = entry.gordura == null || entry.gordura === '' ? NaN : Number(entry.gordura)
  if (weight > 0 && fat >= 0) return Math.round(fat / weight * 1000) / 10
  const folds = [entry.dobra_triceps, entry.dobra_supra_iliaca, entry.dobra_abdome].map(Number)
  if (folds.every(Number.isFinite)) return Math.round(((folds[0] + folds[1] + folds[2]) * .153 + 5.783) * 10) / 10
  return null
}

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
      { id: 'free-meals', name: 'Refeições livres', target: 3, mode: 'max_count' }, { id: 'cardio', name: 'Cardio', target: 5 },
      { id: 'sleep', name: 'Sono ≥ 7h30', target: 6, thresholdHours: 7.5 }, { id: 'training', name: 'Musculação', target: 4 },
      { id: 'study', name: 'Estudo', target: 1 }, { id: 'water', name: 'Água · 4 L', target: 7 },
      { id: 'mobility', name: 'Mobilidade', target: 1 },
    ],
    checkins: {},
    monthlyConfig: P27_MONTHLY_CONFIG_DEFAULTS,
    bookBonusPoints: 5,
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
      monthlyConfig: Object.fromEntries(Object.keys(P27_MONTHLY_CONFIG_DEFAULTS).map(key => [key, { ...P27_MONTHLY_CONFIG_DEFAULTS[key], ...(saved.monthlyConfig?.[key] || {}) }])), bookBonusPoints: Number(saved.bookBonusPoints ?? 5),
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
    const body = _p27BodySummary(key)
    const cardio = _p27ExerciseCount('cardio', `${key}-01`, `${key}-31`)
    const cardioWeeks = Math.min(4, Math.floor(cardio / 5))
    return `<tr>
      <th scope="row">${label}</th>
      <td>${body.weight != null ? `${_p27Escape(body.weight)} kg` : '—'}<small>${body.weightDate || ''}</small></td>
      <td>${body.fatPercent != null ? `${body.fatPercent}%` : '—'}<small>${body.fatSource === 'estimativa pela última medida e peso atual' ? 'estimado' : body.fatDate || ''}</small></td>
      <td>${cardioWeeks} / 4 <small>(${cardio} sessões)</small></td>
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
  document.getElementById('p27-month-select').value = _p27DefaultMonth()
  _p27RenderLogs()
  selectP27Month(document.getElementById('p27-month-select').value)
  document.querySelectorAll('[data-status]').forEach(select => { select.value = _p27State.statuses[select.dataset.status] || 'Pendente' })
  _p27UpdateSummary()
}
function _p27DefaultMonth() { const now = new Date(), key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`; return P27_MONTHS.some(([m]) => m === key) ? key : P27_MONTHS[0][0] }
function _p27UpdateSummary() {
  const allTasks = Object.values(P27_TASKS).flat()
  const done = allTasks.filter(([key]) => _p27State.tasks[key]).length
  const percent = Math.round((done / allTasks.length) * 100)
  const feedbacks = P27_MONTHS.reduce((sum, [key]) => sum + (Number(_p27State.months[key].feedbacks) || 0), 0)
  const books = P27_MONTHS.reduce((sum, [key]) => sum + (Number(_p27State.months[key].books) || 0), 0)
  document.getElementById('p27-kpi-progress').textContent = `${percent}%`
  document.getElementById('p27-kpi-progress-sub').textContent = `${done} de ${allTasks.length} ações`
  document.getElementById('p27-kpi-feedbacks').innerHTML = `${feedbacks} <small>/ 4</small>`
  document.getElementById('p27-kpi-books').innerHTML = `${books} <small>/ 5</small>`
}

function _p27HandleChange(event) {
  const target = event.target
  if (target.matches('[data-book-bonus]')) {
    _p27State.bookBonusPoints = Math.max(0, Number(target.value) || 0)
    _p27SaveState()
    selectP27Month(document.getElementById('p27-month-select').value)
    document.getElementById('p27-weight-settings').hidden = false
    return
  }
  if (target.matches('[data-month-config]')) {
    const { monthConfig, configField } = target.dataset
    _p27State.monthlyConfig[monthConfig][configField] = Number(target.value) || 0
    _p27SaveState()
    if (event.type === 'change') selectP27Month(document.getElementById('p27-month-select').value)
    document.getElementById('p27-weight-settings').hidden = false
    return
  }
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
    if (event.type === 'change') selectP27Month(document.getElementById('p27-month-select').value)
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
  grid.innerHTML = _p27State.indicators.map(ind => {
    if (ind.mode === 'linked_exercise') {
      const daily = days.map(d => _p27ExerciseCount(ind.id, _p27DateKey(d), _p27DateKey(d)))
      const count = daily.reduce((sum, n) => sum + n, 0)
      return `<div class="p27-checkin-row"><div class="p27-checkin-name"><b>${_p27Escape(ind.name)}</b><small>${ind.target}x/semana · origem: Exercises</small><em>${count} de ${ind.target} sessões</em></div>${daily.map((n, i) => `<span class="p27-checkin-dot p27-linked-dot ${n ? 'done' : 'unset'}" title="${n} sessão(ões) registrada(s) em Exercises"><small>${labels[i]}</small><b>${n || '·'}</b><time>${days[i].getDate()}</time></span>`).join('')}</div>`
    }
    if (ind.mode === 'max_count') {
      const counts = days.map(d => Number(_p27State.checkins[`${_p27DateKey(d)}:${ind.id}`]) || 0)
      const count = counts.reduce((sum, n) => sum + n, 0)
      return `<div class="p27-checkin-row p27-count-row"><div class="p27-checkin-name"><b>${_p27Escape(ind.name)}</b><small>máximo ${ind.target} por semana</small><em class="${count > ind.target ? 'is-over' : ''}">${count}/${ind.target} utilizadas${count > ind.target ? ' · limite excedido' : ''}</em></div>${days.map((d, i) => { const key = `${_p27DateKey(d)}:${ind.id}`; return `<div class="p27-count-cell"><small>${labels[i]}</small><div><button type="button" aria-label="Remover refeição livre em ${fmt(d)}" onclick="changeP27Count('${key}',-1)">−</button><span>${counts[i]}</span><button type="button" aria-label="Adicionar refeição livre em ${fmt(d)}" onclick="changeP27Count('${key}',1)">+</button></div><time>${d.getDate()}</time></div>` }).join('')}</div>`
    }
    const count = days.filter(d => _p27State.checkins[`${_p27DateKey(d)}:${ind.id}`] === true).length
    return `<div class="p27-checkin-row"><div class="p27-checkin-name"><b>${_p27Escape(ind.name)}</b><small>${ind.target}x/semana</small><em>${count >= ind.target ? '✓ meta cumprida' : `${count} de ${ind.target}`}</em></div>${days.map((d, i) => { const key = `${_p27DateKey(d)}:${ind.id}`, value = _p27State.checkins[key]; return `<button type="button" class="p27-checkin-dot ${value === true ? 'done' : value === false ? 'missed' : 'unset'}" aria-label="${_p27Escape(ind.name)} ${fmt(d)}${ind.id === 'sleep' ? ', meta de pelo menos 7 horas e 30 minutos' : ''}" onclick="toggleP27Checkin('${key}')"><small>${labels[i]}</small><b>${value === true ? '✓' : value === false ? '×' : '·'}</b><time>${d.getDate()}</time></button>` }).join('')}</div>`
  }).join('')
}
function changeP27Count(key, delta) {
  const current = Number(_p27State.checkins[key]) || 0
  _p27State.checkins[key] = Math.max(0, current + delta)
  _p27RenderLogs(); _p27SaveState(); selectP27Month(document.getElementById('p27-month-select').value)
}
function toggleP27Checkin(key) { const value = _p27State.checkins[key]; _p27State.checkins[key] = value === true ? false : true; _p27RenderLogs(); _p27SaveState(); selectP27Month(document.getElementById('p27-month-select').value) }
function shiftP27Week(amount) { _p27WeekDate.setDate(_p27WeekDate.getDate() + amount * 7); _p27RenderLogs() }
function goP27Today() { _p27WeekDate = new Date(); _p27RenderLogs() }
function openP27IndicatorForm() { const form = document.getElementById('p27-indicator-form'); form.hidden = !form.hidden }
function saveP27Indicator(event) {
  event.preventDefault()
  const name = document.getElementById('p27-indicator-name').value.trim(), target = Number(document.getElementById('p27-indicator-target').value)
  if (!name || !target) return
  _p27State.indicators.push({ id: `custom-${Date.now()}`, name, target })
  event.target.reset(); event.target.hidden = true; _p27RenderLogs(); _p27SaveState()
}
function selectP27Month(key) {
  if (!_p27State) return
  const month = _p27State.months[key], label = P27_MONTHS.find(x => x[0] === key)?.[1]
  document.getElementById('p27-monthly-rows-copy').innerHTML = _p27MonthlyRows()
  document.getElementById('p27-review-list-copy').innerHTML = _p27Reviews()
  document.querySelectorAll('#p27-review-list-copy details').forEach((d, i) => d.open = P27_MONTHS[i][0] === key)
  _p27RenderMonthlyDashboard(key, month, label)
}
function _p27MonthActual(key, month, start, end) {
  const body = _p27BodySummary(start.slice(0, 7))
  if (key === 'bodyWeight') return body.weight
  if (key === 'bodyFat') return body.fatPercent
  if (['cardio', 'training', 'mobility'].includes(key)) return _p27ExerciseCount(key, start, end)
  if (['free-meals', 'water', 'study', 'sleep'].includes(key)) {
    return Object.entries(_p27State.checkins).reduce((sum, [checkinKey, value]) => {
      const [date, indicator] = checkinKey.split(':')
      if (indicator !== key || date < start || date > end) return sum
      return sum + (typeof value === 'number' ? value : value === true ? 1 : 0)
    }, 0)
  }
  return Number(month[key]) || 0
}
function _p27BodyGoalProgress(id, monthKey, actual, body) {
  const isWeight = id === 'bodyWeight', fieldValue = entry => isWeight ? Number(entry.peso) : _p27FatPercent(entry)
  const entries = _p27BodyData.filter(entry => String(entry.date) <= `${monthKey}-31` && Number.isFinite(fieldValue(entry)))
  const beforeYear = entries.filter(entry => String(entry.date) < '2027-01-01')
  const baselineEntry = beforeYear.at(-1) || entries[0]
  const baseline = baselineEntry ? fieldValue(baselineEntry) : NaN
  const target = _p27State.monthlyConfig[id].target
  const monthNumber = Number(monthKey.slice(5, 7)), [year, month] = monthKey.split('-').map(Number)
  const days = new Date(year, month, 0).getDate(), now = new Date(), nowKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const elapsedDays = monthKey < nowKey ? days : monthKey === nowKey ? now.getDate() : 0
  const expectedFraction = Math.min((monthNumber - 1 + elapsedDays / days) / 12, 1)
  const measuredThisMonth = isWeight ? body.weightCurrent : body.fatCurrent
  if (!measuredThisMonth || !Number.isFinite(actual) || !Number.isFinite(baseline) || expectedFraction <= 0) return { available: false, progress: 0, expectedFraction, target }
  const distance = target - baseline
  const actualProgress = Math.abs(distance) < 0.001 ? (Math.abs(actual - target) < 0.5 ? 1 : 0) : Math.max(0, Math.min((actual - baseline) / distance, 1))
  return { available: true, progress: Math.min(actualProgress / expectedFraction, 1), expectedFraction, target }
}
function _p27RenderMonthlyDashboard(monthKey, month, label) {
  const [year, monthNumber] = monthKey.split('-').map(Number)
  const daysInMonth = new Date(year, monthNumber, 0).getDate()
  const now = new Date(), currentKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const isPast = monthKey < currentKey, isCurrent = monthKey === currentKey, elapsed = isPast ? daysInMonth : isCurrent ? now.getDate() : 0
  const start = `${monthKey}-01`, end = `${monthKey}-${String(daysInMonth).padStart(2, '0')}`, body = _p27BodySummary(monthKey)
  const rows = Object.entries(P27_MONTHLY_CONFIG_DEFAULTS).map(([id]) => {
    const config = _p27State.monthlyConfig[id], actual = _p27MonthActual(id, month, start, end), mode = config.mode || 'min'
    if (mode === 'annual') {
      const goal = _p27BodyGoalProgress(id, monthKey, actual, body)
      return { id, actual, target: config.target, targetToDate: goal.expectedFraction, weight: Number(config.weight) || 0, progress: goal.progress, mode, available: goal.available }
    }
    const targetToDate = config.target * (isPast ? 1 : elapsed / daysInMonth)
    const progress = targetToDate > 0 ? (mode === 'max' ? Math.min(targetToDate / Math.max(actual, targetToDate), 1) : Math.min(actual / targetToDate, 1)) : 0
    return { id, actual, target: config.target, targetToDate, weight: Number(config.weight) || 0, progress, mode, available: elapsed > 0 }
  })
  const eligible = rows.filter(row => elapsed > 0 && row.available), weightTotal = eligible.reduce((sum, row) => sum + row.weight, 0)
  const baseScore = weightTotal ? Math.round(eligible.reduce((sum, row) => sum + row.progress * row.weight, 0) / weightTotal * 100) : null
  const bookCount = Number(month.books) || 0
  const bookBonus = baseScore == null ? 0 : Math.min(bookCount * Math.max(0, _p27State.bookBonusPoints), 100 - baseScore)
  const score = baseScore == null ? null : Math.min(100, baseScore + bookBonus)
  document.getElementById('p27-month-focus').innerHTML = `<div class="p27-month-score"><div><span class="p27-section-index">NOTA DE ${_p27Escape((label || '').toUpperCase())}</span><strong>${score == null ? '—' : `${score}%`}</strong><small>${score == null ? 'O mês ainda não começou' : `${eligible.length} indicadores · base ${baseScore}%${bookBonus ? ` + ${bookBonus} pontos de bônus por livro` : ''}`}</small></div><div class="p27-score-ring" style="--p27-score:${score || 0}%"><span>${score == null ? '—' : score + '%'}</span></div></div>`
  document.getElementById('p27-month-metrics').innerHTML = rows.map(row => {
    const remaining = Math.max(0, Math.ceil(row.target - (Number(row.actual) || 0)))
    const overLimit = row.mode === 'max' && row.actual > row.target
    let targetText, actualText, status, progressPercent
    if (row.mode === 'annual') {
      targetText = row.id === 'bodyWeight' ? `meta anual ${row.target} kg` : `meta anual ${row.target}%`
      actualText = Number.isFinite(row.actual) ? (row.id === 'bodyWeight' ? `${row.actual} kg` : `${row.actual}%`) : '—'
      status = row.available ? `Ritmo da meta anual: ${Math.round(row.progress * 100)}%` : 'Sem medição nova no mês · fora da nota'
      progressPercent = row.available ? row.progress * 100 : 0
    } else {
      targetText = row.mode === 'max' ? `máximo ${row.target} no mês` : `${row.target} no mês`
      status = row.mode === 'max' ? (overLimit ? `Passou do limite em ${row.actual - row.target}` : 'Dentro do limite mensal') : (remaining ? `Faltam ${remaining}` : 'Meta do mês cumprida')
      progressPercent = row.mode === 'max' ? (row.actual <= row.target ? 100 : row.target / row.actual * 100) : Math.min(row.actual / Math.max(row.target, 1) * 100, 100)
      actualText = row.actual
    }
    return `<article class="p27-month-metric"><div class="p27-month-metric-top"><b>${P27_MONTHLY_LABELS[row.id]}</b><small>Peso ${row.weight}%</small></div><strong>${actualText} <small>/ ${targetText}</small></strong><div class="p27-metric-progress ${overLimit ? 'over' : ''}"><i style="width:${progressPercent}%"></i></div><span>${status}${isCurrent && row.mode !== 'annual' && row.targetToDate > 0 ? ` · esperado até hoje: ${Math.ceil(row.targetToDate)}` : ''}</span></article>`
  }).join('') + `<article class="p27-month-metric p27-book-bonus"><div class="p27-month-metric-top"><b>Livros concluídos</b><small>Bônus</small></div><strong>${bookCount} <small>neste mês · +${_p27State.bookBonusPoints} pontos por livro</small></strong><span>${bookCount ? `Bônus aplicado: +${bookBonus} pontos` : 'Sem meta mensal fixa; cada conclusão soma bônus.'}</span></article>`
  const bodyFatSource = body.fatSource === 'estimativa pela última medida e peso atual' ? `Estimativa a partir da última medição (${body.fatDate}) e do peso atual.` : body.fatSource === 'medida no Body' ? `Medição feita no Body em ${body.fatDate}.` : body.fatSource ? `Última medição disponível: ${body.fatDate}.` : 'Ainda sem dados suficientes para estimar.'
  document.getElementById('p27-body-measurements').innerHTML = `<section class="p27-body-summary"><div><span class="p27-section-index">MEDIDAS VINDAS DO BODY</span><small>Meta para dezembro: ${_p27State.monthlyConfig.bodyWeight.target} kg · ${_p27State.monthlyConfig.bodyFat.target}% de gordura</small></div><strong>${body.weight != null ? `${_p27Escape(body.weight)} kg` : 'Peso —'} <i>·</i> ${body.fatPercent != null ? `${body.fatPercent}% gordura` : 'Gordura —'}</strong><span>${body.weightDate ? `Peso registrado em ${body.weightDate}. ` : ''}${bodyFatSource}</span>${!body.weightCurrent && !body.fatCurrent ? `<button type="button" onclick="switchSection('body')">Registrar medidas no Body</button>` : ''}</section>`
  document.getElementById('p27-weight-settings').innerHTML = rows.map(row => `<label class="p27-weight-row"><b>${P27_MONTHLY_LABELS[row.id]}</b><span>${row.mode === 'max' ? 'Máximo no mês' : row.mode === 'annual' ? 'Meta anual' : 'Meta no mês'}</span><input type="number" min="0" step="${row.id === 'bodyFat' ? '0.1' : '1'}" data-month-config="${row.id}" data-config-field="target" value="${row.target}" aria-label="${row.mode === 'annual' ? 'Meta anual' : 'Meta mensal'} de ${P27_MONTHLY_LABELS[row.id]}"><span>Peso %</span><input type="number" min="0" max="100" step="1" data-month-config="${row.id}" data-config-field="weight" value="${row.weight}" aria-label="Peso de ${P27_MONTHLY_LABELS[row.id]}"></label>`).join('') + `<label class="p27-weight-row p27-book-bonus-setting"><b>Bônus por livro</b><span>Pontos</span><input type="number" min="0" max="100" step="1" data-book-bonus value="${_p27State.bookBonusPoints}" aria-label="Pontos de bônus por livro concluído"><span></span><span></span></label>`
}
function toggleP27Weights() { const settings = document.getElementById('p27-weight-settings'); settings.hidden = !settings.hidden }
function _p27Normalize(saved) {
  const base = _p27ReadState()
  const indicators = (Array.isArray(saved.indicators) ? saved.indicators : base.indicators).map(indicator => {
    if (indicator.id === 'diet' || indicator.id === 'free-meals') return { ...indicator, id: 'free-meals', name: 'Refeições livres', target: 3, mode: 'max_count' }
    if (indicator.id === 'sleep') return { ...indicator, name: 'Sono ≥ 7h30', target: 6, thresholdHours: 7.5 }
    if (['cardio', 'training', 'mobility'].includes(indicator.id)) return { ...indicator, mode: 'linked_exercise' }
    return indicator
  })
  for (const indicator of base.indicators) if (!indicators.some(existing => existing.id === indicator.id)) indicators.push(indicator)
  const checkins = Object.fromEntries(Object.entries(saved.checkins || {}).map(([key, value]) => [key.replace(/:diet$/, ':free-meals'), value]))
  const normalized = { ...base, ...saved, tasks: { ...base.tasks, ...(saved.tasks || {}) }, statuses: { ...base.statuses, ...(saved.statuses || {}) }, logs: Array.isArray(saved.logs) ? saved.logs : [], indicators, checkins, monthlyConfig: Object.fromEntries(Object.keys(P27_MONTHLY_CONFIG_DEFAULTS).map(key => [key, { ...P27_MONTHLY_CONFIG_DEFAULTS[key], ...(saved.monthlyConfig?.[key] || {}) }])), bookBonusPoints: Number(saved.bookBonusPoints ?? 5), months: Object.fromEntries(P27_MONTHS.map(([key]) => [key, { ..._p27EmptyMonth(), ...(saved.months?.[key] || {}) }])) }
  delete normalized.shoppingLists
  delete normalized.activeShoppingListId
  return normalized
}
let _p27State = null
let _p27EventsBound = false

async function initPlanner2027() {
  try {
    const remote = await fetchPlanner2027()
    const [exerciseResult, bodyResult] = await Promise.allSettled([fetchExercicios(), fetchCheckins()])
    _p27ExerciseData = exerciseResult.status === 'fulfilled' ? exerciseResult.value || [] : []
    _p27BodyData = bodyResult.status === 'fulfilled' ? bodyResult.value || [] : []
    if (exerciseResult.status === 'rejected') console.warn('Não foi possível sincronizar exercícios com o Planner.', exerciseResult.reason)
    if (bodyResult.status === 'rejected') console.warn('Não foi possível sincronizar medidas com o Planner.', bodyResult.reason)
    _p27State = _p27Normalize(remote || {})
    const needsNormalize = !Object.keys(remote || {}).length || !remote.monthlyConfig || remote.indicators?.some(indicator => indicator.id === 'diet' || (['cardio', 'training', 'mobility'].includes(indicator.id) && indicator.mode !== 'linked_exercise')) || !remote.indicators?.some(indicator => indicator.id === 'sleep')
    if (needsNormalize) await savePlanner2027(_p27State)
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
