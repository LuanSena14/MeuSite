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
const P27_WEIGHT_BASELINE = { date: '2027-01-02', weight: 92 }
const P27_NUTRITION_APPOINTMENTS = { '2027-01': '2027-01-15' }
const P26_MONTHS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
const P26_GOALS = [
  { name: 'Cardio', target: 4, proposedTarget: 4 },
  { name: 'Treino', target: 4, proposedTarget: 4 },
  { name: 'Sono', target: 6, proposedTarget: 6 },
  { name: 'Timescreen', target: 2, proposedTarget: 3 },
  { name: 'Água', target: 7, proposedTarget: 6 },
  { name: 'Dieta', target: 5, proposedTarget: 4 },
  { name: 'Estudo', target: 4, proposedTarget: 2, proposedNote: ', se ainda fizer sentido' },
  { name: 'Mobilidade', target: 3, proposedTarget: 2 },
]
// Weekly counts are deduplicated fulfilled habit/date pairs from the supplied export.
const P26_WEEKLY_COUNTS = [
  [4, 3, 3, 2, 5, 4, 4, 4], [4, 4, 6, 1, 7, 4, 6, 4], [5, 3, 6, 1, 7, 5, 6, 1],
  [5, 3, 6, 2, 7, 4, 7, 2], [3, 3, 6, 2, 7, 3, 7, 1], [5, 4, 5, 1, 7, 3, 6, 2],
  [5, 4, 3, 1, 6, 2, 6, 3], [3, 5, 6, 1, 7, 4, 6, 4], [3, 4, 6, 1, 6, 1, 7, 2],
  [4, 4, 3, 2, 7, 4, 7, 3], [4, 4, 6, 3, 7, 5, 5, 4], [5, 4, 6, 1, 7, 4, 7, 2],
  [4, 4, 6, 0, 5, 1, 6, 2], [3, 4, 5, 3, 6, 1, 6, 2], [5, 4, 4, 1, 7, 2, 7, 1],
  [6, 4, 7, 2, 7, 5, 7, 3], [4, 4, 7, 2, 7, 3, 7, 3], [4, 3, 3, 1, 7, 3, 7, 3],
  [4, 0, 6, 5, 1, 0, 2, 0], [4, 1, 3, 3, 1, 0, 0, 1], [4, 4, 5, 2, 4, 1, 1, 1],
  [4, 4, 6, 1, 4, 4, 1, 2], [6, 4, 6, 2, 4, 4, 3, 1], [4, 4, 5, 1, 5, 4, 1, 1],
  [2, 4, 1, 0, 4, 2, 0, 1], [6, 4, 4, 2, 3, 3, 0, 2], [5, 4, 6, 0, 6, 4, 0, 1],
  [5, 5, 6, 1, 7, 3, 5, 1], [5, 3, 6, 3, 7, 1, 2, 1], [6, 3, 6, 2, 5, 3, 0, 1],
  [6, 5, 6, 2, 7, 3, 0, 1], [6, 4, 6, 4, 6, 7, 1, 3], [6, 5, 6, 3, 7, 4, 0, 1],
  [4, 4, 5, 4, 5, 4, 0, 1], [2, 0, 5, 1, 0, 0, 0, 0], [5, 3, 3, 5, 3, 3, 0, 0],
  [4, 4, 4, 3, 5, 2, 0, 1], [5, 4, 5, 4, 3, 3, 0, 0], [1, 3, 2, 6, 3, 2, 0, 0],
  [6, 4, 5, 3, 3, 4, 0, 0], [5, 4, 5, 3, 2, 2, 0, 1], [2, 4, 4, 3, 4, 3, 0, 1],
  [4, 4, 5, 4, 4, 3, 0, 0], [5, 3, 6, 6, 4, 1, 0, 0], [4, 5, 4, 5, 4, 0, 0, 1],
  [3, 5, 2, 7, 3, 0, 0, 0], [3, 3, 6, 6, 7, 1, 0, 0], [5, 4, 6, 1, 7, 1, 0, 0],
  [5, 4, 7, 5, 5, 2, 0, 0], [6, 3, 6, 5, 7, 1, 0, 0], [4, 5, 6, 3, 4, 1, 0, 0],
]
const P26_MONTHLY_AVERAGES = [
  [4.4, 4.0, 4.1, 4.4, 4.1, 4.2, 5.2, 5.4, 3.7, 3.8, 4.0, 4.9],
  [3.4, 4.0, 3.8, 3.7, 2.5, 4.2, 3.6, 4.3, 3.0, 3.8, 4.0, 3.9],
  [5.4, 4.8, 5.4, 5.6, 4.5, 4.4, 5.9, 5.6, 4.0, 4.3, 4.7, 6.2],
  [1.6, 1.2, 1.6, 1.6, 2.7, 0.9, 1.6, 3.2, 3.7, 3.4, 5.8, 3.6],
  [6.5, 6.8, 6.8, 6.3, 3.6, 4.2, 6.1, 5.6, 3.0, 3.2, 4.4, 5.7],
  [4.1, 3.2, 3.2, 2.3, 1.4, 3.5, 2.9, 4.1, 2.1, 2.9, 0.7, 1.0],
  [5.7, 6.2, 6.5, 6.5, 2.9, 1.2, 1.6, 0.2, 0.0, 0.0, 0.0, 0.0],
  [2.9, 2.2, 2.9, 2.3, 1.1, 1.2, 1.4, 1.4, 0.2, 0.5, 0.2, 0.0],
]
const P26_WEEKDAY_RATES = [
  [65, 69, 39, 61, 41, 84, 76], [75, 37, 86, 45, 57, 29, 39],
  [86, 80, 86, 73, 59, 59, 63], [25, 22, 20, 35, 61, 51, 45],
  [82, 90, 86, 84, 73, 53, 47], [57, 53, 55, 45, 22, 12, 20],
  [35, 45, 41, 37, 31, 33, 31], [4, 45, 8, 39, 14, 18, 8],
]
const P26_WEEKDAYS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']
let _p26WeeklyChart = null
let _p27WeightChart = null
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
function _p27WeightPlanDate(monthKey) {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(year, month - 1, 1)
  date.setDate(1 + ((5 - date.getDay() + 7) % 7))
  if (_p27DateKey(date) < P27_WEIGHT_BASELINE.date) date.setDate(date.getDate() + 7)
  return _p27DateKey(date)
}
function _p27WeightAt(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const date = Date.UTC(year, month - 1, day)
  const [startYear, startMonth, startDay] = P27_WEIGHT_BASELINE.date.split('-').map(Number)
  const [endYear, endMonth, endDay] = '2027-12-31'.split('-').map(Number)
  const start = Date.UTC(startYear, startMonth - 1, startDay)
  const end = Date.UTC(endYear, endMonth - 1, endDay)
  const progress = Math.max(0, Math.min((date - start) / (end - start), 1))
  const target = Number(_p27State?.monthlyConfig?.bodyWeight?.target ?? 85)
  return P27_WEIGHT_BASELINE.weight + (target - P27_WEIGHT_BASELINE.weight) * progress
}
function _p27RoundedWeightAt(dateKey) {
  return Number(_p27WeightAt(dateKey).toFixed(1))
}
function _p27WeightDayIndex(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const [startYear, startMonth, startDay] = P27_WEIGHT_BASELINE.date.split('-').map(Number)
  return (Date.UTC(year, month - 1, day) - Date.UTC(startYear, startMonth - 1, startDay)) / 86400000
}
function _p27WeightDateLabel(dateKey) {
  const [year, month, day] = dateKey.split('-').map(Number)
  const formatted = new Date(year, month - 1, day).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return year === 2027 ? formatted : `${formatted}/${year}`
}
function _p27WeightValue(value) {
  return Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
}
function _p27BodySummary(monthKey) {
  const end = `${monthKey}-31`, entries = _p27BodyData.filter(entry => String(entry.date) <= end).sort((a, b) => String(a.date).localeCompare(String(b.date)))
  const weights = entries.filter(entry => entry.peso != null && Number.isFinite(Number(entry.peso)))
  const weightThisMonth = weights.filter(entry => String(entry.date).startsWith(monthKey)).at(-1) || null
  const observedFat = entries.filter(entry => _p27FatPercent(entry) != null)
  const fatEntry = observedFat.at(-1) || null
  const fatThisMonth = observedFat.filter(entry => String(entry.date).startsWith(monthKey)).at(-1) || null
  return {
    weightCurrent: !!weightThisMonth,
    weightThisMonth: weightThisMonth ? Number(weightThisMonth.peso) : null,
    weightThisMonthDate: weightThisMonth?.date || null,
    fatPercent: fatEntry ? _p27FatPercent(fatEntry) : null,
    fatDate: fatEntry?.date || null,
    fatCurrent: !!fatThisMonth,
    fatThisMonth: !!fatThisMonth,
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
    const plannedDate = _p27WeightPlanDate(key)
    const plannedWeight = _p27RoundedWeightAt(plannedDate)
    const isBaseline = key === '2027-01' && body.weightThisMonth == null
    const recordedWeight = isBaseline ? P27_WEIGHT_BASELINE.weight : body.weightThisMonth
    const recordedDate = isBaseline ? P27_WEIGHT_BASELINE.date : body.weightThisMonthDate
    const difference = !isBaseline && recordedWeight != null ? recordedWeight - plannedWeight : null
    const appointment = P27_NUTRITION_APPOINTMENTS[key]
    const cardio = _p27ExerciseCount('cardio', `${key}-01`, `${key}-31`)
    const cardioWeeks = Math.min(4, Math.floor(cardio / 5))
    return `<tr>
      <th scope="row">${label}</th>
      <td>${_p27WeightDateLabel(plannedDate)}<small>${appointment ? `Nutricionista ${_p27WeightDateLabel(appointment)}` : 'primeira sexta-feira'}</small></td>
      <td>${_p27WeightValue(plannedWeight)} kg</td>
      <td>${recordedWeight != null ? `${_p27WeightValue(recordedWeight)} kg` : '—'}<small>${isBaseline ? 'base informada · 02/01' : recordedDate ? _p27WeightDateLabel(recordedDate) : 'sem pesagem neste mês'}</small></td>
      <td>${difference == null ? (isBaseline ? 'Ponto inicial' : '—') : `${difference > 0 ? '+' : ''}${_p27WeightValue(difference)} kg`}<small>${difference == null ? '' : difference > 0 ? 'acima da previsão' : difference < 0 ? 'abaixo da previsão' : 'igual à previsão'}</small></td>
      <td>${body.fatPercent != null ? `${_p27WeightValue(body.fatPercent)}%` : '—'}<small>${body.fatDate ? `última medida · ${_p27WeightDateLabel(body.fatDate)}` : 'sem medição'}</small></td>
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
  if (tab === 'monthly') requestAnimationFrame(() => {
    if (_p27State) selectP27Month(document.getElementById('p27-month-select').value)
  })
  else _p27DestroyWeightChart()
  if (tab === '2026') requestAnimationFrame(_p26RenderAnalysis)
  else _p26DestroyCharts()
}

function _p26DestroyCharts() {
  if (_p26WeeklyChart) _p26WeeklyChart.destroy()
  _p26WeeklyChart = null
}

function _p26WeekDate(index) {
  return new Date(2026, 0, 5 + index * 7)
}

function _p26DateLabel(date) {
  return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
}

function _p26GetWeekStats() {
  return P26_WEEKLY_COUNTS.map((counts, index) => {
    const goalRates = P26_GOALS.map((goal, goalIndex) => Math.min(counts[goalIndex] / goal.target, 1))
    const goalsMet = P26_GOALS.reduce((total, goal, goalIndex) =>
      total + (counts[goalIndex] >= goal.target ? 1 : 0), 0
    )
    return {
      counts,
      index,
      score: goalRates.reduce((total, rate) => total + rate, 0) / P26_GOALS.length * 100,
      goalsMet,
      quarter: Math.floor(_p26WeekDate(index).getMonth() / 3),
    }
  })
}

function _p26GetGoalStats(weekStats) {
  return P26_GOALS.map((goal, goalIndex) => {
    const counts = weekStats.map(week => week.counts[goalIndex])
    let streak = 0
    let longestStreak = 0
    let weeksMet = 0

    counts.forEach(count => {
      if (count >= goal.target) {
        weeksMet++
        streak++
        longestStreak = Math.max(longestStreak, streak)
      } else {
        streak = 0
      }
    })

    const cappedSessions = counts.reduce((total, count) => total + Math.min(count, goal.target), 0)
    return {
      ...goal,
      adherence: cappedSessions / (goal.target * weekStats.length) * 100,
      average: counts.reduce((total, count) => total + count, 0) / weekStats.length,
      weeksMet,
      longestStreak,
    }
  })
}

function _p26RenderWeeklyMap() {
  const map = document.getElementById('p26-weekly-map')
  if (!map) return

  const ruler = Array.from({ length: P26_WEEKLY_COUNTS.length }, (_, index) =>
    `<span>${index === 50 ? '51' : index % 5 === 0 ? String(index + 1).padStart(2, '0') : ''}</span>`
  ).join('')
  const rows = P26_GOALS.map((goal, goalIndex) => {
    const cells = P26_WEEKLY_COUNTS.map((counts, weekIndex) => {
      const count = counts[goalIndex]
      const rate = Math.min(count / goal.target, 1)
      const level = count === 0 ? 0 : rate < 0.5 ? 1 : rate < 0.75 ? 2 : rate < 1 ? 3 : 4
      const start = _p26WeekDate(weekIndex)
      const end = new Date(start)
      end.setDate(end.getDate() + 6)
      const title = `${goal.name} · semana ${weekIndex + 1} (${_p26DateLabel(start)}–${_p26DateLabel(end)}): ${count}/${goal.target} (${Math.round(rate * 100)}%)`
      return `<span class="p26-map-cell level-${level}" title="${title}" aria-label="${title}"></span>`
    }).join('')
    return `<div class="p26-heat-row"><span class="p26-heat-label">${goal.name}</span><div class="p26-heat-cells">${cells}</div></div>`
  }).join('')

  map.innerHTML = `<div class="p26-week-scroll"><div class="p26-heat-row p26-heat-ruler"><span class="p26-heat-label">Semana</span><div class="p26-heat-cells">${ruler}</div></div>${rows}</div>`
}

function _p26RenderTables(goalStats) {
  const format = (value, digits = 1) => value.toLocaleString('pt-BR', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  const resultsBody = document.getElementById('p26-results-body')
  resultsBody.innerHTML = goalStats.map(goal => {
    const verdict = goal.adherence >= 80
      ? { label: '✓ Funcionou', className: 'is-good' }
      : goal.adherence >= 70
        ? { label: '! Parcial', className: 'is-watch' }
        : { label: '× Não funcionou', className: 'is-low' }
    return `<tr><th scope="row">${goal.name}</th><td>${goal.target}x</td><td>${format(goal.adherence)}%</td><td>${format(goal.average, 2)}</td><td>${goal.weeksMet}/51</td><td>${goal.longestStreak}</td><td><span class="p26-verdict ${verdict.className}">${verdict.label}</span></td></tr>`
  }).join('')

  document.getElementById('p26-monthly-head').innerHTML =
    `<tr><th>Hábito</th>${P26_MONTHS.map(month => `<th>${month}</th>`).join('')}</tr>`
  document.getElementById('p26-monthly-body').innerHTML = P26_GOALS.map((goal, index) =>
    `<tr><th scope="row">${goal.name} <small>${goal.target}x</small></th>${P26_MONTHLY_AVERAGES[index].map(value => `<td>${format(value)}</td>`).join('')}</tr>`
  ).join('')

  document.getElementById('p26-weekday-head').innerHTML =
    `<tr><th>Hábito</th>${P26_WEEKDAYS.map(day => `<th>${day}</th>`).join('')}</tr>`
  document.getElementById('p26-weekday-body').innerHTML = P26_GOALS.map((goal, index) =>
    `<tr><th scope="row">${goal.name}</th>${P26_WEEKDAY_RATES[index].map(value => `<td><span class="p26-day-rate" style="--p26-rate:${value}%">${value}%</span></td>`).join('')}</tr>`
  ).join('')

  document.getElementById('p26-proposal-body').innerHTML = P26_GOALS.map((goal, goalIndex) => {
    const weeksAtTarget = P26_WEEKLY_COUNTS.filter(counts => counts[goalIndex] >= goal.proposedTarget).length
    const note = goal.proposedNote || ''
    return `<tr><th scope="row">${goal.name}</th><td>${goal.target}x</td><td>${goal.proposedTarget}x${note}</td><td>${weeksAtTarget}</td></tr>`
  }).join('')
}

function _p26RenderAnalysis() {
  const canvas = document.getElementById('p26-chart-weeks')
  if (!canvas) return

  _p26DestroyCharts()

  const weekStats = _p26GetWeekStats()
  const weekLabels = weekStats.map((_, index) => _p26DateLabel(_p26WeekDate(index)))
  const goalStats = _p26GetGoalStats(weekStats)
  const quarterScores = [0, 1, 2, 3].map(quarter => {
    const scores = weekStats.filter(week => week.quarter === quarter).map(week => week.score)
    return scores.reduce((total, score) => total + score, 0) / scores.length
  })
  const averageScore = weekStats.reduce((total, week) => total + week.score, 0) / weekStats.length
  const averageGoalsMet = weekStats.reduce((total, week) => total + week.goalsMet, 0) / weekStats.length
  const perfectWeeks = weekStats.filter(week => week.goalsMet === P26_GOALS.length).length
  const stableIndices = P26_GOALS.map((goal, index) =>
    ['Dieta', 'Estudo', 'Mobilidade'].includes(goal.name) ? null : index
  ).filter(index => index !== null)
  const stableQuarterScores = [0, 1, 2, 3].map(quarter => {
    const quarterWeeks = weekStats.filter(week => week.quarter === quarter)
    return quarterWeeks.reduce((total, week) => {
      const score = stableIndices.reduce((sum, goalIndex) => {
        const goal = P26_GOALS[goalIndex]
        return sum + Math.min(week.counts[goalIndex] / goal.target, 1)
      }, 0) / stableIndices.length * 100
      return total + score
    }, 0) / quarterWeeks.length
  })

  document.getElementById('p26-kpi-score').textContent = String(Math.round(averageScore))
  document.getElementById('p26-kpi-goals').textContent = `${averageGoalsMet.toFixed(1)} de 8`
  document.getElementById('p26-kpi-perfect').textContent = String(perfectWeeks)
  document.getElementById('p26-kpi-quarter').textContent = `${Math.round(quarterScores[0])} → ${Math.round(quarterScores[3])}`
  document.getElementById('p26-quarter-scores').innerHTML = quarterScores.map((score, index) =>
    `<span><small>T${index + 1}</small><strong>${Math.round(score)}</strong><small>pontos</small></span>`
  ).join('')
  const stableQuarterText = stableQuarterScores.map(Math.round).join(', ')
  const stableParagraph = document.getElementById('p26-core-quarter-values')
  if (stableParagraph) stableParagraph.textContent = stableQuarterText

  _p26RenderWeeklyMap()
  _p26RenderTables(goalStats)

  _p26WeeklyChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: weekLabels,
      datasets: [{
        label: 'Pontuação semanal',
        data: weekStats.map(week => week.score),
        borderColor: '#c1e86c',
        backgroundColor: 'rgba(193,232,108,.12)',
        pointBackgroundColor: weekStats.map(week => week.score < 50 ? '#f27b62' : '#c1e86c'),
        pointBorderColor: '#1b201d',
        pointRadius: 3,
        pointHoverRadius: 6,
        borderWidth: 2,
        fill: true,
        tension: 0.25,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            title: items => {
              const start = _p26WeekDate(items[0].dataIndex)
              const end = new Date(start)
              end.setDate(end.getDate() + 6)
              return `Semana ${items[0].dataIndex + 1} · ${_p26DateLabel(start)}–${_p26DateLabel(end)}`
            },
            label: context => ` ${Math.round(context.parsed.y)} pontos · ${weekStats[context.dataIndex].goalsMet}/8 metas`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            color: '#737d87',
            maxRotation: 0,
            autoSkip: false,
            callback: (value, index) => index % 4 === 0 || index === 50 ? weekLabels[index] : '',
          },
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: '#343a35' },
          ticks: { color: '#737d87', stepSize: 20 },
        },
      },
    },
  })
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
  if (key === 'bodyWeight') return body.weightThisMonth
  if (key === 'bodyFat') return body.fatThisMonth ? body.fatPercent : null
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
  const entries = _p27BodyData.filter(entry => String(entry.date) <= `${monthKey}-31` && Number.isFinite(fieldValue(entry)) && fieldValue(entry) > 0)
  const beforeYear = entries.filter(entry => String(entry.date) < '2027-01-01')
  const baselineEntry = beforeYear.at(-1) || (entries.length > 1 ? entries[0] : null)
  const baseline = isWeight ? P27_WEIGHT_BASELINE.weight : baselineEntry ? fieldValue(baselineEntry) : NaN
  const target = _p27State.monthlyConfig[id].target
  const measuredThisMonth = isWeight ? body.weightCurrent : body.fatCurrent
  const measurementDate = isWeight ? body.weightThisMonthDate : body.fatDate
  const referenceDate = isWeight ? _p27WeightPlanDate(monthKey) : null
  const referenceValue = isWeight ? _p27RoundedWeightAt(referenceDate) : null
  const baselineDate = isWeight ? P27_WEIGHT_BASELINE.date : baselineEntry?.date
  if (!measuredThisMonth || !measurementDate || !baselineDate || !Number.isFinite(actual) || !Number.isFinite(baseline)) {
    return { available: false, measured: measuredThisMonth, progress: 0, expectedFraction: 0, target, referenceDate, referenceValue }
  }
  if (isWeight && measurementDate < referenceDate) {
    return { available: false, measured: true, progress: 0, expectedFraction: 0, target, referenceDate, referenceValue, measurementDate }
  }
  const [startYear, startMonth, startDay] = (isWeight ? P27_WEIGHT_BASELINE.date : '2027-01-01').split('-').map(Number)
  const [endYear, endMonth, endDay] = '2027-12-31'.split('-').map(Number)
  const progressDate = isWeight ? referenceDate : measurementDate
  const [measureYear, measureMonth, measureDay] = progressDate.split('-').map(Number)
  const startTime = Date.UTC(startYear, startMonth - 1, startDay)
  const endTime = Date.UTC(endYear, endMonth - 1, endDay)
  const measurementTime = Date.UTC(measureYear, measureMonth - 1, measureDay)
  const expectedFraction = Math.max(0, Math.min((measurementTime - startTime) / (endTime - startTime), 1))
  if (expectedFraction <= 0) return { available: false, measured: measuredThisMonth, progress: 0, expectedFraction, target, referenceDate, referenceValue }
  const distance = target - baseline
  const actualProgress = Math.abs(distance) < 0.001 ? (Math.abs(actual - target) < 0.5 ? 1 : 0) : Math.max(0, Math.min((actual - baseline) / distance, 1))
  return { available: true, measured: measuredThisMonth, progress: Math.min(actualProgress / expectedFraction, 1), expectedFraction, target, referenceDate, referenceValue, measurementDate }
}

function _p27RenderWeightPlanSummary(monthKey, body) {
  const plannedDate = _p27WeightPlanDate(monthKey)
  const plannedWeight = _p27RoundedWeightAt(plannedDate)
  const annualTarget = Number(_p27State.monthlyConfig.bodyWeight.target)
  const actual = body.weightThisMonth
  const difference = actual != null ? actual - plannedWeight : null
  const differenceLabel = difference == null
    ? 'Sem pesagem registrada neste mês.'
    : difference > 0.05
      ? `${_p27WeightValue(difference)} kg acima da previsão do mês.`
      : difference < -0.05
        ? `${_p27WeightValue(Math.abs(difference))} kg abaixo da previsão do mês.`
        : 'Peso igual à previsão do mês.'
  const appointment = P27_NUTRITION_APPOINTMENTS[monthKey]
  const fatText = body.fatPercent == null ? 'Sem medição registrada' : `${_p27WeightValue(body.fatPercent)}%`
  const fatDate = body.fatDate ? `Última medição: ${_p27WeightDateLabel(body.fatDate)}.` : 'Atualize no Body quando fizer a avaliação.'

  document.getElementById('p27-weight-plan-title').textContent = `A trajetória até ${_p27WeightValue(annualTarget)} kg`
  document.getElementById('p27-weight-plan-summary').innerHTML = `
    <article class="p27-weight-plan-card">
      <span class="p27-section-index">PESAGEM DO MÊS</span>
      <strong>${_p27WeightValue(plannedWeight)} kg</strong>
      <small>Referência para ${_p27WeightDateLabel(plannedDate)} · primeira sexta-feira</small>
      <span>${actual != null ? `${_p27WeightValue(actual)} kg registrados em ${_p27WeightDateLabel(body.weightThisMonthDate)}. ` : ''}${differenceLabel}</span>
    </article>
    <article class="p27-weight-plan-card">
      <span class="p27-section-index">GORDURA CORPORAL</span>
      <strong>${_p27Escape(fatText)}</strong>
      <small>Meta anual: ${_p27WeightValue(_p27State.monthlyConfig.bodyFat.target)}% até dezembro</small>
      <span>${fatDate} Mês sem medição não conta como atraso.</span>
      <button type="button" onclick="switchSection('body')">Registrar medidas no Body</button>
    </article>
    <article class="p27-weight-plan-card">
      <span class="p27-section-index">REVISÃO DO PLANO</span>
      <strong>${appointment ? _p27WeightDateLabel(appointment) : 'Quando houver consulta'}</strong>
      <small>${appointment ? 'Consulta com nutricionista' : 'Acompanhe as próximas consultas'}</small>
      <span>${appointment ? 'Compare a pesagem e as medidas registradas no Body.' : 'Use as medidas do Body para revisar a trajetória.'}</span>
    </article>`
}

function _p27DestroyWeightChart() {
  if (_p27WeightChart) _p27WeightChart.destroy()
  _p27WeightChart = null
}

function _p27RenderWeightChart() {
  const canvas = document.getElementById('p27-weight-chart')
  if (!canvas || !document.getElementById('p27-panel-monthly').classList.contains('active')) return
  _p27DestroyWeightChart()

  const planPoints = [{ x: _p27WeightDayIndex(P27_WEIGHT_BASELINE.date), y: P27_WEIGHT_BASELINE.weight }]
  P27_MONTHS.forEach(([monthKey]) => {
    const date = _p27WeightPlanDate(monthKey)
    planPoints.push({ x: _p27WeightDayIndex(date), y: _p27WeightAt(date) })
  })
  planPoints.push({ x: _p27WeightDayIndex('2027-12-31'), y: Number(_p27State.monthlyConfig.bodyWeight.target) })
  const recordedPoints = _p27BodyData
    .filter(entry => String(entry.date) >= '2027-01-01' && String(entry.date) <= '2027-12-31' && Number.isFinite(Number(entry.peso)) && Number(entry.peso) > 0)
    .map(entry => ({ x: _p27WeightDayIndex(entry.date), y: Number(entry.peso) }))
    .sort((a, b) => a.x - b.x)
  const target = Number(_p27State.monthlyConfig.bodyWeight.target)

  _p27WeightChart = new Chart(canvas, {
    type: 'line',
    data: {
      datasets: [
        {
          label: 'Trajetória planejada',
          data: planPoints,
          borderColor: '#c1e86c',
          backgroundColor: 'rgba(193,232,108,.12)',
          pointRadius: 3,
          borderWidth: 2,
          fill: false,
          tension: 0.2,
        },
        {
          label: 'Pesagens registradas',
          data: recordedPoints,
          showLine: true,
          borderColor: '#83b9d1',
          backgroundColor: '#83b9d1',
          pointRadius: 4,
          borderWidth: 1,
          borderDash: [4, 4],
          tension: 0.15,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      parsing: false,
      plugins: {
        tooltip: {
          callbacks: {
            title: items => {
              const date = new Date(Date.UTC(2027, 0, 2) + items[0].parsed.x * 86400000)
              return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', timeZone: 'UTC' })
            },
            label: item => ` ${item.dataset.label}: ${_p27WeightValue(item.parsed.y)} kg`,
          },
        },
      },
      scales: {
        x: {
          type: 'linear',
          min: 0,
          max: _p27WeightDayIndex('2027-12-31'),
          grid: { display: false },
          ticks: {
            color: '#737d87',
            maxTicksLimit: 13,
            callback: value => {
              const date = new Date(Date.UTC(2027, 0, 2) + Number(value) * 86400000)
              return date.toLocaleDateString('pt-BR', { month: 'short', timeZone: 'UTC' })
            },
          },
        },
        y: {
          min: Math.floor(Math.min(target, P27_WEIGHT_BASELINE.weight) - 0.5),
          max: Math.ceil(Math.max(target, P27_WEIGHT_BASELINE.weight) + 0.5),
          grid: { color: '#343a35' },
          ticks: { color: '#737d87' },
        },
      },
    },
  })
}

function destroyPlannerCharts() {
  _p27DestroyWeightChart()
  _p26DestroyCharts()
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
      return { id, actual, target: config.target, targetToDate: goal.expectedFraction, referenceDate: goal.referenceDate, referenceValue: goal.referenceValue, measurementDate: id === 'bodyWeight' ? body.weightThisMonthDate : body.fatDate, weight: Number(config.weight) || 0, progress: goal.progress, mode, available: goal.available, measured: goal.measured }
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
      targetText = row.id === 'bodyWeight'
        ? `projeção ${_p27WeightValue(row.referenceValue)} kg em ${_p27WeightDateLabel(row.referenceDate)}`
        : `meta anual ${_p27WeightValue(row.target)}%`
      actualText = Number.isFinite(row.actual) ? `${_p27WeightValue(row.actual)}${row.id === 'bodyWeight' ? ' kg' : '%'}` : '—'
      if (row.id === 'bodyWeight' && row.available) {
        const difference = row.actual - row.referenceValue
        status = Math.abs(difference) <= 0.05
          ? 'No peso previsto para a data da pesagem'
          : `${_p27WeightValue(Math.abs(difference))} kg ${difference > 0 ? 'acima' : 'abaixo'} da projeção`
      } else if (row.id === 'bodyWeight' && row.measured) {
        status = row.measurementDate < row.referenceDate
          ? `Pesagem antecipada; previsão para ${_p27WeightDateLabel(row.referenceDate)}`
          : 'Pesagem registrada; aguarde a data prevista para comparar'
      } else if (row.id === 'bodyFat' && row.measured && !row.available) {
        status = 'Medição registrada; comparação após uma próxima avaliação'
      } else {
        status = row.available ? `Ritmo da meta anual: ${Math.round(row.progress * 100)}%` : 'Sem medição nova no mês · fora da nota'
      }
      progressPercent = row.available ? row.progress * 100 : 0
    } else {
      targetText = row.mode === 'max' ? `máximo ${row.target} no mês` : `${row.target} no mês`
      status = row.mode === 'max' ? (overLimit ? `Passou do limite em ${row.actual - row.target}` : 'Dentro do limite mensal') : (remaining ? `Faltam ${remaining}` : 'Meta do mês cumprida')
      progressPercent = row.mode === 'max' ? (row.actual <= row.target ? 100 : row.target / row.actual * 100) : Math.min(row.actual / Math.max(row.target, 1) * 100, 100)
      actualText = row.actual
    }
    return `<article class="p27-month-metric"><div class="p27-month-metric-top"><b>${P27_MONTHLY_LABELS[row.id]}</b><small>Peso ${row.weight}%</small></div><strong>${actualText} <small>/ ${targetText}</small></strong><div class="p27-metric-progress ${overLimit ? 'over' : ''}"><i style="width:${progressPercent}%"></i></div><span>${status}${isCurrent && row.mode !== 'annual' && row.targetToDate > 0 ? ` · esperado até hoje: ${Math.ceil(row.targetToDate)}` : ''}</span></article>`
  }).join('') + `<article class="p27-month-metric p27-book-bonus"><div class="p27-month-metric-top"><b>Livros concluídos</b><small>Bônus</small></div><strong>${bookCount} <small>neste mês · +${_p27State.bookBonusPoints} pontos por livro</small></strong><span>${bookCount ? `Bônus aplicado: +${bookBonus} pontos` : 'Sem meta mensal fixa; cada conclusão soma bônus.'}</span></article>`
  _p27RenderWeightPlanSummary(monthKey, body)
  _p27RenderWeightChart()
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
