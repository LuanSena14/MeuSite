let _marketLists = []
let _marketProducts = []
let _marketPriceHistory = []
let _marketActiveId = null
let _marketEventsBound = false
let _marketView = 'home'
let _marketChart = null
let _marketStockReviewRows = []
let _marketMenuPerson = 'eu'
let _marketMenuDate = _marketDateToday()
let _marketPendingMenuProduct = null
let _marketCatalogSearch = ''
let _marketCatalogCategory = 'all'
let _marketCatalogStatus = 'all'
let _marketCatalogChannel = 'all'

const _marketMealTypes = [
  'Café da manhã',
  'Almoço',
  'Lanche',
  'Jantar',
]

const _marketSeasoningPrepGroup = 'Tempero / preparo'

const _marketDailyGroups = [
  ..._marketMealTypes,
  _marketSeasoningPrepGroup,
]

const _marketHouseholdGroups = [
  'Higiene',
  'Limpeza',
  'Utensílios',
]

const _marketCategories = [
  'Hortifruti',
  'Proteínas',
  'Grãos e cereais',
  'Laticínios',
  'Alimentos',
  'Temperos',
  'Temperos e auxiliares',
  'Produtos de preparo',
  'Higiene',
  'Higiene pessoal',
  'Limpeza',
  'Limpeza doméstica',
  'Utensílios',
  'Outros',
]

const _marketPurchaseChannels = [
  'Mercado',
  'Farmácia',
  'Loja de produtos naturais',
  'Internet',
]

function _marketEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char])
}

function _marketNumber(value, fallback = 0) {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

function _marketMoney(value) {
  return (Number(value) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

function _marketDateToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

function _marketCurrent() {
  return _marketLists.find(list => list.id === _marketActiveId) || null
}

function _marketIsCompleted(list = _marketCurrent()) {
  return list?.status === 'concluida'
}

function _marketFeedback(message = '', isError = false) {
  const el = document.getElementById('market-feedback')
  if (!el) return
  el.hidden = !message
  el.textContent = message
  el.classList.toggle('error', !!isError)
}

function _marketUnitScale(product) {
  return product?.unidade === 'kg' || product?.unidade === 'L' ? 1000 : 1
}

function _marketIsHouseholdGroup(group) {
  return _marketHouseholdGroups.includes(group)
}

function _marketQuantityInputUnit(product) {
  if (product?.unidade === 'kg' || product?.unidade === 'g') return 'g'
  if (product?.unidade === 'L' || product?.unidade === 'ml') return 'ml'
  return product?.unidade || 'un'
}

function _marketQuantityToBase(value, product, scale = _marketUnitScale(product)) {
  const quantity = _marketPositiveQuantity(value)
  return quantity === null ? null : quantity / scale
}

function _marketQuantityFromBase(value, product, scale = _marketUnitScale(product)) {
  return Number((_marketNumber(value) * scale).toFixed(3))
}

function _marketSupportsCookingWeight(product) {
  return ['g', 'kg'].includes(product?.unidade)
}

function _marketPositiveQuantity(value) {
  const quantity = Number(value)
  return Number.isFinite(quantity) && quantity > 0 ? quantity : null
}

function _marketDisplayQuantity(product, value) {
  const scale = _marketUnitScale(product)
  const unit = scale === 1000 ? (product.unidade === 'kg' ? 'g' : 'ml') : product?.unidade || 'un'
  return `${Number(((_marketNumber(value) * scale)).toFixed(2))} ${unit}`
}

function _marketDailyMenu(list = _marketCurrent()) {
  return (list?.cardapio || []).filter(item => Number(item.dia_semana) === 0)
}

function _marketMenuDateLabel() {
  const date = new Date(`${_marketMenuDate}T12:00:00`)
  return date.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' })
}

function _marketShiftMenuDate(days) {
  const [year, month, day] = _marketMenuDate.split('-').map(Number)
  const date = new Date(year, month - 1, day + days, 12)
  _marketMenuDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function _marketMenuProductDemand(product, list = _marketCurrent()) {
  if (!list) return 0
  const menu = _marketDailyMenu(list)
  const plannedDays = Math.max(1, _marketNumber(list.dias_planejados, 7))
  const dailyOverride = _marketNumber(product?.consumo_medio_dia)
  if (dailyOverride > 0) return dailyOverride * plannedDays
  let demand = 0
  for (const item of menu) {
    if (item.produto_id !== product.id) continue
    if (_marketIsHouseholdGroup(item.tipo_refeicao)) {
      const monthlyOverride = _marketNumber(item.quantidade)
      const durationDays = _marketNumber(product.duracao_embalagem_dias)
      const packageSize = Math.max(_marketNumber(product.quantidade_embalagem, 1), 0.001)
      if (durationDays > 0) demand += packageSize * plannedDays / durationDays
      else if (monthlyOverride > 0) demand += monthlyOverride * plannedDays / 30
      continue
    }
    const servings = item.tipo_refeicao === 'Almoço'
      ? _marketNumber(item.pessoa === 'eu' ? list.marmitas_eu : list.marmitas_leticia)
      : plannedDays
    if (servings <= 0) continue
    const amount = _marketNumber(item.quantidade)
    const yieldFactor = _marketMealTypes.includes(item.tipo_refeicao)
      && item.tipo_peso === 'cozido'
      && _marketSupportsCookingWeight(product)
      ? Math.max(_marketNumber(product.fator_preparo, 1), 0.001)
      : 1
    demand += amount * servings / yieldFactor
  }
  return demand
}

function _marketCatalogDailyConsumption(product, list) {
  if (!list) return null
  const override = _marketNumber(product?.consumo_medio_dia)
  if (override > 0) return { quantity: override, note: 'Consumo médio editado na Base' }
  const days = Math.max(1, _marketNumber(list.dias_planejados, 7))
  const average = _marketMenuProductDemand(product, list) / days
  if (average > 0) return { quantity: average, note: '' }

  const menu = _marketDailyMenu(list).filter(item =>
    item.produto_id === product.id && item.tipo_refeicao === 'Almoço')
  const lunchBoxes = _marketNumber(list.marmitas_eu) + _marketNumber(list.marmitas_leticia)
  if (!menu.length || lunchBoxes > 0) return null

  const oneServingPerPerson = menu.reduce((sum, item) => {
    const yieldFactor = item.tipo_peso === 'cozido' && _marketSupportsCookingWeight(product)
      ? Math.max(_marketNumber(product.fator_preparo, 1), 0.001)
      : 1
    return sum + _marketNumber(item.quantidade) / yieldFactor
  }, 0)
  return oneServingPerPerson > 0
    ? { quantity: oneServingPerPerson, note: '1 almoço por pessoa ao dia; marmitas não definidas' }
    : null
}

function _marketPackCount(product, baseQuantity) {
  const size = Math.max(_marketNumber(product.quantidade_embalagem, 1), 0.001)
  const packages = Math.max(0, baseQuantity) / size
  return product.compra_fracionada
    ? Math.ceil(packages * 1000) / 1000
    : Math.ceil(packages)
}

function _marketHasMenuProduct(productId, list = _marketCurrent()) {
  return _marketDailyMenu(list).some(item => item.produto_id === productId)
}

function _marketReviewProductRows() {
  return _marketProducts.filter(product => product.ativo && _marketHasMenuProduct(product.id))
}

function _marketPlanNeeds(list = _marketCurrent(), products = _marketProducts) {
  if (!list) return []
  const needs = []
  for (const product of products) {
    if (!product.ativo) continue
    const menuItems = _marketDailyMenu(list).filter(item => item.produto_id === product.id)
    if (!menuItems.length) continue
    const packSize = Math.max(_marketNumber(product.quantidade_embalagem, 1), 0.001)
    const stock = product.estoque_conferido ? Math.max(0, _marketNumber(product.estoque_atual)) : 0
    const menuDemand = _marketMenuProductDemand(product, list)
    const hasHouseholdUse = menuItems.some(item => _marketIsHouseholdGroup(item.tipo_refeicao))
    let required = menuDemand
    if (hasHouseholdUse && product.tipo_estoque === 'reserva') {
      required += Math.max(0, _marketNumber(product.reserva_embalagens)) * packSize
    }
    if (hasHouseholdUse && menuDemand <= 0) {
      if (product.tipo_estoque === 'reserva') required = _marketNumber(product.reserva_embalagens) * packSize
      else if (product.tipo_estoque === 'duravel' && product.repor_solicitado) required = packSize
    }
    if (required <= 0) continue
    const needed = Math.max(0, required - stock)
    const packages = _marketPackCount(product, needed)
    if (packages <= 0) continue
    needs.push({
      product,
      needBase: required,
      stockBase: stock,
      buyBase: packages * packSize,
      packages,
    })
  }
  return needs
}

function _marketReferencePrice(product) {
  if (product.preco_medio != null) return _marketNumber(product.preco_medio)
  if (product.preco_ultima_compra != null) return _marketNumber(product.preco_ultima_compra)
  return null
}

function _marketPriceForPackageSize(product, packageSize) {
  const rows = _marketPriceHistory.filter(row => row.produto_id === product.id)
  if (!rows.length) return {}
  const unitPrices = rows.map(row => _marketNumber(row.preco_unitario)
    / Math.max(_marketNumber(row.quantidade_embalagem, 1), 0.001))
  const average = unitPrices.reduce((sum, value) => sum + value, 0) / unitPrices.length
  const latest = rows[rows.length - 1]
  return {
    preco_medio: Number((average * packageSize).toFixed(2)),
    preco_ultima_compra: Number((
      _marketNumber(latest.preco_unitario)
      / Math.max(_marketNumber(latest.quantidade_embalagem, 1), 0.001)
      * packageSize
    ).toFixed(2)),
  }
}

async function initMarketSection(preferredListId = _marketActiveId) {
  try {
    _marketFeedback('Carregando dados do Mercado...')
    const [lists, products, prices] = await Promise.all([
      fetchMarketLists(),
      fetchMarketProducts(true),
      fetchMarketPriceHistory(),
    ])
    _marketLists = lists
    _marketProducts = products
    _marketPriceHistory = prices
    const selected = _marketLists.find(list => list.id === preferredListId)
      || _marketLists.find(list => list.status !== 'concluida')
      || _marketLists[0]
    _marketActiveId = selected?.id || null
    _marketFeedback()
    _marketRender()
  } catch (error) {
    console.error('Erro ao carregar o Mercado:', error)
    _marketFeedback('Não foi possível carregar o Mercado. Aplique as migrações de planejamento e de menu do Mercado no Supabase e tente novamente.', true)
  }

  const root = document.querySelector('#section-market .market-page')
  if (!root || _marketEventsBound) return
  root.addEventListener('change', _marketHandleChange)
  root.addEventListener('input', _marketHandleInput);
  root.addEventListener('click', _marketHandleClick)
  switchMarketTab(_marketView)
  _marketEventsBound = true
}

function _marketRender() {
  const select = document.getElementById('market-list-select')
  const empty = document.getElementById('market-empty')
  const content = document.getElementById('market-content')
  if (!select || !empty || !content) return

  select.innerHTML = _marketLists.length
    ? _marketLists.map(list => `<option value="${_marketEscape(list.id)}">${_marketEscape(list.nome || 'Compra sem nome')} · ${list.status === 'concluida' ? 'registrada' : 'planejada'}</option>`).join('')
    : '<option value="">Nenhum planejamento</option>'
  select.value = _marketActiveId || ''
  renderMarketDailyMenu()
  renderMarketCatalog()

  const list = _marketCurrent()
  empty.hidden = !!list
  content.hidden = !list
  if (!list) return

  const completed = _marketIsCompleted(list)
  document.getElementById('market-plan-title').textContent = completed ? 'Compra registrada' : 'Planejamento rápido'
  document.getElementById('market-plan-eu').value = Math.max(0, _marketNumber(list.marmitas_eu))
  document.getElementById('market-plan-leticia').value = Math.max(0, _marketNumber(list.marmitas_leticia))
  document.getElementById('market-plan-weeks').value = Math.max(1, Math.ceil((_marketNumber(list.dias_planejados, 7) || 7) / 7))
  document.getElementById('market-plan-eu').disabled = completed
  document.getElementById('market-plan-leticia').disabled = completed
  document.getElementById('market-plan-weeks').disabled = completed
  document.querySelector('[data-market-list-field="nome"]').value = list.nome || ''
  document.querySelector('[data-market-list-field="data_compra"]').value = list.data_compra || ''
  document.querySelector('[data-market-list-field="nome"]').disabled = completed
  document.querySelector('[data-market-list-field="data_compra"]').disabled = completed
  document.querySelector('.market-generate-button').disabled = completed
  document.getElementById('market-purchase-close').hidden = completed || !(list.items || []).length
  document.querySelector('.market-add-manual').hidden = completed
  _marketRenderItems(list)
  _marketRenderTotals(list)
}

function _marketRenderItems(list) {
  const container = document.getElementById('market-items')
  if (!container) return
  const items = list.items || []
  const completed = _marketIsCompleted(list)
  if (!items.length) {
    container.innerHTML = '<div class="market-empty market-empty-list"><h3>A lista ainda não foi calculada</h3><p>Informe o plano de marmitas e confira o estoque para gerar a sugestão.</p></div>'
    return
  }

  const channels = new Map()
  for (const item of items) {
    const product = _marketProducts.find(row => row.id === item.produto_id)
    const category = item.categoria_snapshot || product?.categoria || 'Outros'
    const channel = item.canal_compra_snapshot || product?.canal_compra || 'Mercado'
    if (!channels.has(channel)) channels.set(channel, new Map())
    const categoryGroups = channels.get(channel)
    if (!categoryGroups.has(category)) categoryGroups.set(category, [])
    categoryGroups.get(category).push({ item, product })
  }

  const channelOrder = new Map(_marketPurchaseChannels.map((channel, index) => [channel, index]))
  container.innerHTML = [...channels.entries()]
    .sort(([a], [b]) => (channelOrder.get(a) ?? 99) - (channelOrder.get(b) ?? 99) || a.localeCompare(b, 'pt-BR'))
    .map(([channel, categoryGroups]) => `<section class="market-channel-group">
      <header><h3>${_marketEscape(channel)}</h3></header>
      ${[...categoryGroups.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([category, rows]) => `<section class="market-category-group">
      <header><h4>${_marketEscape(category)}</h4><span>${rows.length} ${rows.length === 1 ? 'item' : 'itens'}</span></header>
      ${rows.map(({ item, product }) => {
        const quantity = _marketNumber(item.quantidade)
        const estimatedPrice = item.preco_unitario == null ? null : _marketNumber(item.preco_unitario)
        const estimatedTotal = estimatedPrice == null ? null : estimatedPrice * quantity
        const boughtQuantity = item.quantidade_comprada == null ? quantity : _marketNumber(item.quantidade_comprada)
        const realPrice = item.preco_real_unitario == null ? '' : _marketNumber(item.preco_real_unitario)
        const actualTotal = item.comprado && realPrice !== '' ? boughtQuantity * Number(realPrice) : null
        const baseUnit = item.unidade_base_snapshot || product?.unidade || item.unidade
        const packSize = item.quantidade_embalagem_snapshot || product?.quantidade_embalagem
        const need = item.necessidade_base == null ? null : _marketNumber(item.necessidade_base)
        const stock = item.estoque_snapshot == null ? null : _marketNumber(item.estoque_snapshot)
        const buyAmount = packSize == null ? null : quantity * _marketNumber(packSize)
        const readOnly = completed ? 'disabled' : ''
        const purchaseInputs = item.comprado && !completed
          ? `<label>Qtd. levada (${_marketEscape(item.unidade || 'un')})<input type="number" min="0.001" step="0.001" data-market-item-field="quantidade_comprada" data-market-item="${_marketEscape(item.id)}" value="${boughtQuantity}"></label>
             <label>Preço real / embalagem<input type="number" min="0" step="0.01" inputmode="decimal" data-market-item-field="preco_real_unitario" data-market-item="${_marketEscape(item.id)}" value="${realPrice}" placeholder="Obrigatório"></label>`
          : item.comprado && completed
            ? `<span class="market-item-real">${boughtQuantity} ${_marketEscape(item.unidade || 'un')} × ${realPrice === '' ? 'preço pendente' : _marketMoney(realPrice)}</span>`
            : ''
        return `<article class="market-item ${item.comprado ? 'is-bought' : ''}">
          <label class="market-item-bought"><input type="checkbox" data-market-bought="${_marketEscape(item.id)}" ${item.comprado ? 'checked' : ''} ${readOnly} aria-label="Marcar ${_marketEscape(item.nome)} como comprado"><span>Comprado</span></label>
          <div class="market-item-main"><strong>${_marketEscape(item.nome)}</strong>
            <small>${need == null ? 'Item manual' : `Necessário ${_marketDisplayQuantity({ unidade: baseUnit }, need)} · estoque ${_marketDisplayQuantity({ unidade: baseUnit }, stock)} · comprar ${_marketDisplayQuantity({ unidade: baseUnit }, buyAmount)} (${quantity} ${_marketEscape(item.unidade || 'embalagem')})`}</small>
            ${product?.marca_preferida ? `<small>Preferência: ${_marketEscape(product.marca_preferida)}</small>` : ''}
          </div>
          <label>Embalagens<input type="number" min="0.001" step="0.001" data-market-item-field="quantidade" data-market-item="${_marketEscape(item.id)}" value="${quantity}" ${readOnly}></label>
          <label>Estimativa / embalagem<input type="number" min="0" step="0.01" data-market-item-field="preco_unitario" data-market-item="${_marketEscape(item.id)}" value="${estimatedPrice ?? ''}" placeholder="Sem preço" ${readOnly}></label>
          <div class="market-item-cost">${estimatedTotal == null ? '<span>Preço pendente</span>' : `<span>${_marketMoney(estimatedTotal)} estimado</span>`}${actualTotal == null ? '' : `<strong>${_marketMoney(actualTotal)} real</strong>`}</div>
          ${purchaseInputs}
          ${completed ? '' : `<button type="button" class="market-item-remove" data-market-remove-item="${_marketEscape(item.id)}" aria-label="Remover ${_marketEscape(item.nome)}">×</button>`}
        </article>`
      }).join('')}
    </section>`).join('')}
    </section>`).join('')
}

function _marketRenderTotals(list = _marketCurrent()) {
  const el = document.getElementById('market-totals')
  if (!list || !el) return
  const items = list.items || []
  const estimatedItems = items.filter(item => item.preco_unitario != null)
  const estimated = estimatedItems.reduce((sum, item) => sum + _marketNumber(item.quantidade) * _marketNumber(item.preco_unitario), 0)
  const unpriced = items.length - estimatedItems.length
  const purchased = items.filter(item => item.comprado)
  const estimatedBoughtItems = purchased.filter(item => item.preco_unitario != null)
  const estimatedBought = estimatedBoughtItems.reduce((sum, item) => sum + _marketNumber(item.quantidade) * _marketNumber(item.preco_unitario), 0)
  const unpricedBought = purchased.length - estimatedBoughtItems.length
  const actualEntered = purchased.filter(item => item.quantidade_comprada != null && item.preco_real_unitario != null)
  const actual = list.status === 'concluida' && list.gasto_final != null
    ? _marketNumber(list.gasto_final)
    : actualEntered.length
      ? actualEntered.reduce((sum, item) => sum + _marketNumber(item.quantidade_comprada) * _marketNumber(item.preco_real_unitario), 0)
      : null
  const difference = actual == null ? null : actual - estimatedBought
  el.innerHTML = `<div><span>Total estimado</span><strong>${_marketMoney(estimated)}</strong>${unpriced ? `<small>Estimativa parcial; ${unpriced} item(ns) sem preço salvo</small>` : '<small>Com base nos preços salvos</small>'}</div>
    <div><span>${list.status === 'concluida' ? 'Gasto efetivo' : 'Gasto informado na lista'}</span><strong>${actual == null ? 'Ainda não informado' : _marketMoney(actual)}</strong><small>${list.status === 'concluida' ? 'Compra finalizada' : `${actualEntered.length} de ${purchased.length} item(ns) marcado(s) com preço real; registre para salvar`}</small></div>
    <div><span>Diferença real − estimado dos itens levados</span><strong>${difference == null || list.status !== 'concluida' ? '—' : `${difference > 0 ? '+' : ''}${_marketMoney(difference)}`}</strong><small>${list.status !== 'concluida' ? 'A comparação aparece após registrar a compra' : unpricedBought ? 'Comparação parcial: há itens levados sem estimativa' : 'Valores estimados e reais permanecem separados'}</small></div>
    <div><span>Itens levados</span><strong>${purchased.length} / ${items.length}</strong><small>${list.status === 'concluida' ? 'Itens não levados continuam pendentes' : 'Marque os itens após a compra'}</small></div>`
}

function renderMarketDailyMenu() {
  const container = document.getElementById('market-daily-menu')
  if (!container) return
  const list = _marketCurrent()
  const personButtons = document.querySelectorAll('[data-market-menu-person]')
  personButtons.forEach(button => {
    const active = button.dataset.marketMenuPerson === _marketMenuPerson
    button.classList.toggle('active', active)
    button.setAttribute('aria-pressed', String(active))
  })
  if (!list) {
    container.innerHTML = '<div class="market-empty"><h3>Crie um planejamento primeiro</h3><p>O cardápio diário fica salvo junto com cada planejamento de compra.</p></div>'
    return
  }

  const availableProducts = _marketProducts.filter(product => product.ativo)
  const menu = _marketDailyMenu(list)
  const completed = _marketIsCompleted(list)
  const date = document.getElementById('market-menu-date')
  if (date) date.textContent = _marketMenuDateLabel()
  const productOptions = availableProducts.map(product =>
    `<option value="${_marketEscape(product.nome)}" label="${_marketEscape(`${product.unidade} · ${product.categoria || 'Sem categoria'}`)}"></option>`
  ).join('')
  const sections = [
    ..._marketDailyGroups.map(group => ({ group, person: _marketMenuPerson, daily: true })),
    ..._marketHouseholdGroups.map(group => ({ group, person: 'casa', daily: false })),
  ]
  container.innerHTML = `<datalist id="market-product-options">${productOptions}</datalist>
  <div class="market-daily-meals">
    ${sections.map(({ group, person, daily }) => {
      const items = menu.filter(item =>
        item.tipo_refeicao === group && item.pessoa === person)
      const mealItems = items.length
        ? items.map(item => {
          const product = _marketProducts.find(row => row.id === item.produto_id)
          const name = product?.nome || item.produto_nome
          const unit = product?.unidade || item.unidade_base || 'un'
          const dailyItem = _marketDailyGroups.includes(group)
          const quantityValue = dailyItem
            ? _marketQuantityFromBase(item.quantidade, product)
            : _marketNumber(item.quantidade)
          const quantityUnit = dailyItem ? _marketQuantityInputUnit(product) : unit
          const durationDays = _marketNumber(product?.duracao_embalagem_dias)
          return `<div class="market-menu-food-row">
            <div class="market-menu-food-head"><strong>${_marketEscape(name)}</strong>
              <div class="market-menu-food-actions">
                ${!completed && product ? `<button type="button" class="market-menu-product-edit" data-market-edit-menu-product="${_marketEscape(product.id)}">Detalhes</button>` : ''}
                ${completed ? '' : `<button type="button" class="market-menu-food-remove" data-market-menu-item-remove="${_marketEscape(item.id)}" aria-label="Remover ${_marketEscape(name)} do cardápio">Remover</button>`}
              </div>
            </div>
            ${_marketIsHouseholdGroup(group)
              ? `<small class="market-menu-duration">${durationDays > 0 ? `Uma embalagem dura cerca de ${durationDays} dias.` : 'Configure a duração da embalagem nos detalhes do produto.'}</small>`
              : `<label>Quantidade (${_marketEscape(quantityUnit)})<input type="number" min="0.001" step="0.001" value="${quantityValue}" data-market-menu-item-field="quantidade" data-market-menu-item="${_marketEscape(item.id)}" ${completed ? 'disabled' : ''}></label>`}
          </div>`
        }).join('')
        : `<p class="market-menu-no-foods">${_marketIsHouseholdGroup(group) ? 'Nenhum produto adicionado.' : 'Nenhum alimento adicionado.'}</p>`
      const addForm = availableProducts.length
        ? `<details class="market-menu-add-details" ${completed ? 'hidden' : ''}>
            <summary>+ Adicionar ${_marketIsHouseholdGroup(group) ? 'produto' : 'alimento'}</summary>
            <form class="market-menu-add-food" data-market-menu-group="${_marketEscape(group)}" data-market-quantity-unit="${daily ? 'g' : 'un'}" onsubmit="addMarketMenuItem(event, '${_marketEscape(group)}', '${person}')">
              <input name="product" type="search" list="market-product-options" data-market-product-search placeholder="Pesquisar alimento ou produto..." aria-label="Pesquisar alimento ou produto" autocomplete="off" required>
              ${daily ? `<label><span data-market-quantity-label>Quantidade (g)</span><input name="quantity" type="number" min="0.001" step="0.001" placeholder="Ex.: 150" aria-label="Quantidade em gramas" required></label>` : ''}
              <button type="submit" data-market-menu-submit>Adicionar alimento</button>
            </form>
          </details>`
        : `<p class="market-menu-empty-hint">Cadastre um produto para adicioná-lo ao cardápio. <button type="button" data-market-new-product ${completed ? 'disabled' : ''}>Cadastrar produto</button></p>`
      return `<section class="market-menu-meal">
        <h3>${group}</h3>
        <div class="market-menu-foods">${mealItems}</div>
        ${addForm}
      </section>`
    }).join('')}
  </div>`
}

function renderMarketCatalog() {
  const container = document.getElementById('market-catalog-table')
  const searchInput = document.getElementById('market-catalog-search')
  const categoryFilter = document.getElementById('market-catalog-category')
  const statusFilter = document.getElementById('market-catalog-status')
  const channelFilter = document.getElementById('market-catalog-channel')
  const summary = document.getElementById('market-catalog-summary')
  if (!container || !searchInput || !categoryFilter || !statusFilter || !channelFilter || !summary) return

  _marketCatalogSearch = searchInput.value
  _marketCatalogCategory = categoryFilter.value || _marketCatalogCategory
  _marketCatalogStatus = statusFilter.value || _marketCatalogStatus
  _marketCatalogChannel = channelFilter.value || _marketCatalogChannel
  const categories = [...new Set(_marketProducts.map(product => product.categoria || 'Outros'))]
    .sort((a, b) => a.localeCompare(b, 'pt-BR'))
  categoryFilter.innerHTML = `<option value="all">Todas</option>${categories.map(category =>
    `<option value="${_marketEscape(category)}">${_marketEscape(category)}</option>`
  ).join('')}`
  categoryFilter.value = categories.includes(_marketCatalogCategory) ? _marketCatalogCategory : 'all'
  statusFilter.value = ['all', 'active', 'inactive'].includes(_marketCatalogStatus) ? _marketCatalogStatus : 'all'
  channelFilter.innerHTML = `<option value="all">Todos</option>${_marketPurchaseChannels.map(channel =>
    `<option value="${_marketEscape(channel)}">${_marketEscape(channel)}</option>`).join('')}`
  channelFilter.value = _marketPurchaseChannels.includes(_marketCatalogChannel) ? _marketCatalogChannel : 'all'

  const search = _marketCatalogSearch.trim().toLocaleLowerCase('pt-BR')
  const list = _marketCurrent()
  const products = _marketProducts
    .filter(product => statusFilter.value === 'all'
      || (statusFilter.value === 'active' ? product.ativo : !product.ativo))
    .filter(product => categoryFilter.value === 'all'
      || (product.categoria || 'Outros') === categoryFilter.value)
    .filter(product => channelFilter.value === 'all'
      || (product.canal_compra || 'Mercado') === channelFilter.value)
    .filter(product => !search
      || `${product.nome} ${product.categoria || ''} ${product.canal_compra || 'Mercado'}`.toLocaleLowerCase('pt-BR').includes(search))
    .sort((a, b) => {
      const channelOrder = new Map(_marketPurchaseChannels.map((channel, index) => [channel, index]))
      return (channelOrder.get(a.canal_compra || 'Mercado') ?? 99) - (channelOrder.get(b.canal_compra || 'Mercado') ?? 99)
        || (a.categoria || 'Outros').localeCompare(b.categoria || 'Outros', 'pt-BR')
        || a.nome.localeCompare(b.nome, 'pt-BR')
    })
  const menuGroupsByProduct = new Map()
  for (const item of list?.cardapio || []) {
    if (!menuGroupsByProduct.has(item.produto_id)) menuGroupsByProduct.set(item.produto_id, new Set())
    menuGroupsByProduct.get(item.produto_id).add(item.tipo_refeicao)
  }

  summary.textContent = `${products.length} de ${_marketProducts.length} produtos`
  if (!products.length) {
    container.innerHTML = `<div class="market-empty"><h3>Nenhum produto encontrado</h3>
      <p>${_marketProducts.length ? 'Experimente outra busca ou filtro.' : 'Cadastre o primeiro alimento para começar a montar sua base.'}</p>
      ${_marketProducts.length ? '' : '<button type="button" data-market-new-product>Cadastrar produto</button>'}</div>`
    return
  }

  container.innerHTML = `<div class="market-catalog-table-wrap">
    <table class="market-catalog-table">
      <colgroup>
        <col style="width:38px"><col style="width:105px"><col style="width:105px"><col style="width:190px">
        <col style="width:115px"><col style="width:70px"><col style="width:95px"><col style="width:80px">
        <col style="width:105px"><col style="width:120px">
      </colgroup>
      <thead><tr>
        <th scope="col" class="market-catalog-edit-column">Editar</th>
        <th scope="col">Local de compra</th><th scope="col">Categoria</th><th scope="col" class="market-catalog-name-column">Produto</th>
        <th scope="col">Preço / embalagem</th><th scope="col">Estoque</th>
        <th scope="col">Quantidade / embalagem</th><th scope="col">No cardápio</th>
        <th scope="col">Consumo médio / dia</th><th scope="col">Ações</th>
      </tr></thead>
      <tbody>${products.map(product => {
        const menuGroups = [...(menuGroupsByProduct.get(product.id) || [])]
        const price = _marketReferencePrice(product)
        const packageSize = Math.max(_marketNumber(product.quantidade_embalagem, 1), 0.001)
        const packageSizeLabel = `${packageSize.toLocaleString('pt-BR', { maximumFractionDigits: 3 })} ${product.unidade}`
        const packageLabel = product.unidade_compra && product.unidade_compra !== product.unidade
          ? `${product.unidade_compra} de ${packageSizeLabel}`
          : packageSizeLabel
        const stock = product.estoque_conferido
          ? _marketDisplayQuantity(product, product.estoque_atual)
          : 'Não conferido'
        const consumption = list && menuGroups.length
          ? _marketCatalogDailyConsumption(product, list)
          : null
        const menuState = menuGroups.length ? 'Sim' : 'Não'
        const editButton = `<button type="button" class="market-catalog-icon-action" data-market-edit-catalog-product="${_marketEscape(product.id)}" aria-label="Editar ${_marketEscape(product.nome)}" title="Editar produto">✎</button>`
        const statusAction = product.ativo
          ? ''
          : `<button type="button" class="market-catalog-action" data-market-activate-product="${_marketEscape(product.id)}">Reativar</button>`
        const manualPurchaseItem = list?.items?.find(item =>
          item.produto_id === product.id && !item.automatico)
        const automaticPurchaseItem = list?.items?.find(item =>
          item.produto_id === product.id && item.automatico)
        const menuAction = product.ativo
          ? manualPurchaseItem
            ? `<button type="button" class="market-catalog-added" data-market-remove-catalog-product="${_marketEscape(manualPurchaseItem.id)}" aria-label="Remover ${_marketEscape(product.nome)} da lista de compras" title="Clique para remover da lista">✓ Já na lista</button>`
            : automaticPurchaseItem
            ? '<span class="market-catalog-added" aria-label="Produto na lista automática">Na lista automática</span>'
            : `<button type="button" class="market-catalog-action market-catalog-add-action" data-market-add-catalog-product="${_marketEscape(product.id)}">Adicionar à lista</button>`
          : ''
        const channelOptions = _marketPurchaseChannels.map(channel =>
          `<option value="${_marketEscape(channel)}" ${channel === (product.canal_compra || 'Mercado') ? 'selected' : ''}>${_marketEscape(channel)}</option>`).join('')
        const categoryOptions = [...new Set([..._marketCategories, product.categoria].filter(Boolean))].map(category =>
          `<option value="${_marketEscape(category)}" ${category === (product.categoria || 'Outros') ? 'selected' : ''}>${_marketEscape(category)}</option>`).join('')
        const consumptionUnit = _marketQuantityInputUnit(product)
        const consumptionValue = consumption
          ? _marketQuantityFromBase(consumption.quantity, product)
          : _marketQuantityFromBase(_marketNumber(product.consumo_medio_dia), product)
        return `<tr class="${product.ativo ? '' : 'is-archived'}">
          <td data-label="Editar" class="market-catalog-edit-cell"><div class="market-catalog-actions">${editButton}${statusAction}</div></td>
          <td data-label="Local de compra"><select class="market-catalog-inline-select" data-market-product-field="canal_compra" data-market-product-id="${_marketEscape(product.id)}">${channelOptions}</select></td>
          <td data-label="Categoria"><select class="market-catalog-inline-select" data-market-product-field="categoria" data-market-product-id="${_marketEscape(product.id)}">${categoryOptions}</select></td>
          <td data-label="Produto"><input class="market-catalog-inline-input" type="text" maxlength="80" data-market-product-field="nome" data-market-product-id="${_marketEscape(product.id)}" value="${_marketEscape(product.nome)}"></td>
          <td data-label="Preço / embalagem"><input class="market-catalog-inline-input" type="number" min="0" step="0.01" data-market-product-field="preco_medio" data-market-product-id="${_marketEscape(product.id)}" value="${price ?? ''}" placeholder="Sem preço"><small>${_marketEscape(packageLabel)}</small></td>
          <td data-label="Estoque"><input class="market-catalog-inline-input" type="number" min="0" step="0.001" data-market-product-field="estoque_atual" data-market-product-id="${_marketEscape(product.id)}" value="${_marketNumber(product.estoque_atual)}" aria-label="Estoque em ${_marketEscape(product.unidade)}"><small>${_marketEscape(product.unidade)}</small></td>
          <td data-label="Quantidade / embalagem"><input class="market-catalog-inline-input" type="number" min="0.001" step="0.001" data-market-product-field="quantidade_embalagem" data-market-product-id="${_marketEscape(product.id)}" value="${packageSize}" aria-label="Quantidade por embalagem"><small>${_marketEscape(product.unidade)}</small></td>
          <td data-label="No cardápio"><span class="market-catalog-status">${menuState}</span>${menuGroups.length ? `<small>${_marketEscape(menuGroups.join(' · '))}</small>` : ''}</td>
          <td data-label="Consumo médio / dia"><input class="market-catalog-inline-input" type="number" min="0" step="0.001" data-market-product-field="consumo_medio_dia" data-market-product-id="${_marketEscape(product.id)}" value="${consumptionValue}" aria-label="Consumo médio por dia"><small>${_marketEscape(consumptionUnit)} / dia${consumption?.note ? ` · ${_marketEscape(consumption.note)}` : ''}</small></td>
          <td data-label="Ações"><div class="market-catalog-actions">${menuAction}</div></td>
        </tr>`
      }).join('')}</tbody>
    </table>
  </div>`
}

function renderMarketProducts() {
  const container = document.getElementById('market-products')
  const empty = document.getElementById('market-products-empty')
  const filterControl = document.getElementById('market-stock-filter')
  const filter = filterControl?.value || 'all'
  if (!container || !empty) return
  const activeProducts = _marketProducts.filter(product => product.ativo)
  const categories = [...new Set([
    ..._marketCategories,
    ...activeProducts.map(product => product.categoria).filter(Boolean),
  ])]
  if (filterControl) {
    filterControl.innerHTML = `<option value="all">Todas</option>${categories.map(category => `<option value="${_marketEscape(category)}">${_marketEscape(category)}</option>`).join('')}`
    filterControl.value = filter
  }
  const products = activeProducts.filter(product => filter === 'all' || product.categoria === filter)
  const low = activeProducts.filter(product =>
    _marketHasMenuProduct(product.id) && _marketPlanNeeds(_marketCurrent(), [product]).length > 0)
  const summary = document.getElementById('market-stock-summary')
  if (summary) summary.innerHTML = `<span>${activeProducts.length} produtos ativos</span><span>${low.length} em falta para este plano</span>`
  const count = document.getElementById('market-stock-count')
  if (count) count.textContent = `${products.length} produtos`
  empty.hidden = products.length > 0

  const order = new Map(_marketCategories.map((category, index) => [category, index]))
  const groups = new Map()
  for (const product of products) {
    const category = product.categoria || 'Outros'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(product)
  }
  container.innerHTML = [...groups.entries()].sort(([a], [b]) => (order.get(a) ?? 99) - (order.get(b) ?? 99)).map(([category, rows]) => `
    <section class="market-category-group market-stock-group"><header><h3>${_marketEscape(category)}</h3><span>${rows.length} ${rows.length === 1 ? 'produto' : 'produtos'}</span></header>
      ${rows.map(product => {
        const stock = product.estoque_conferido ? _marketNumber(product.estoque_atual) : null
        const referencePrice = _marketReferencePrice(product)
        const label = product.tipo_estoque === 'calculavel' ? 'Calculável pelo cardápio' : product.tipo_estoque === 'reserva' ? 'Reserva da casa' : 'Durável'
        return `<article class="market-stock-row ${low.includes(product) ? 'is-low' : ''}" data-market-product="${_marketEscape(product.id)}">
          <div class="market-stock-product"><strong>${_marketEscape(product.nome)}</strong><small>${label} · ${_marketEscape(product.unidade)} em estoque · ${_marketEscape(product.unidade_compra || 'embalagem')} de ${_marketNumber(product.quantidade_embalagem, 1)} ${_marketEscape(product.unidade)}</small></div>
          <label>Categoria<select data-market-product-field="categoria" data-market-product-id="${_marketEscape(product.id)}">${[...new Set([..._marketCategories, product.categoria].filter(Boolean))].map(value => `<option ${product.categoria === value ? 'selected' : ''}>${_marketEscape(value)}</option>`).join('')}</select></label>
          <label>Tipo de controle<select data-market-product-field="tipo_estoque" data-market-product-id="${_marketEscape(product.id)}"><option value="calculavel" ${product.tipo_estoque === 'calculavel' ? 'selected' : ''}>Cardápio</option><option value="reserva" ${product.tipo_estoque === 'reserva' ? 'selected' : ''}>Reserva</option><option value="duravel" ${product.tipo_estoque === 'duravel' ? 'selected' : ''}>Durável</option></select></label>
          <label>Estoque (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" data-market-product-field="estoque_atual" data-market-product-id="${_marketEscape(product.id)}" value="${stock ?? ''}" placeholder="Conferir"></label>
          <label>Embalagem<input data-market-product-field="unidade_compra" data-market-product-id="${_marketEscape(product.id)}" value="${_marketEscape(product.unidade_compra || 'embalagem')}" maxlength="30"></label>
          <label>Conteúdo / embalagem (${_marketEscape(product.unidade)})<input type="number" min="0.001" step="0.001" data-market-product-field="quantidade_embalagem" data-market-product-id="${_marketEscape(product.id)}" value="${_marketNumber(product.quantidade_embalagem, 1)}"></label>
          <label class="market-restock-toggle"><input type="checkbox" data-market-product-field="compra_fracionada" data-market-product-id="${_marketEscape(product.id)}" ${product.compra_fracionada ? 'checked' : ''}> Compra fracionada</label>
          ${product.tipo_estoque === 'reserva' ? `<label>Reserva (embalagens)<input type="number" min="0" step="0.5" data-market-product-field="reserva_embalagens" data-market-product-id="${_marketEscape(product.id)}" value="${_marketNumber(product.reserva_embalagens)}"></label>` : ''}
          <label>Preço salvo / embalagem<input type="number" min="0" step="0.01" data-market-product-field="preco_medio" data-market-product-id="${_marketEscape(product.id)}" value="${referencePrice ?? ''}" placeholder="Sem preço"></label>
          <label>Marca preferida<input data-market-product-field="marca_preferida" data-market-product-id="${_marketEscape(product.id)}" value="${_marketEscape(product.marca_preferida || '')}" maxlength="60"></label>
          ${product.tipo_estoque === 'duravel' ? `<label class="market-restock-toggle"><input type="checkbox" data-market-product-field="repor_solicitado" data-market-product-id="${_marketEscape(product.id)}" ${product.repor_solicitado ? 'checked' : ''}> Preciso repor</label>` : ''}
          <span class="market-stock-status ${low.includes(product) ? 'is-low' : ''}">${stock == null ? 'A conferir' : low.includes(product) ? 'Repor' : 'Disponível'}</span>
          <button type="button" class="market-product-archive" data-market-archive-product="${_marketEscape(product.id)}">Arquivar</button>
        </article>`
      }).join('')}
    </section>`).join('')
}

function renderMarketPurchases() {
  const completed = _marketLists
    .filter(list => list.status === 'concluida' && list.gasto_final != null)
    .sort((a, b) => String(b.data_compra).localeCompare(String(a.data_compra)))
  const total = completed.reduce((sum, list) => sum + _marketNumber(list.gasto_final), 0)
  const last = completed[0]
  const monthKey = _marketDateToday().slice(0, 7)
  const monthSpend = completed.filter(list => String(list.data_compra).startsWith(monthKey))
    .reduce((sum, list) => sum + _marketNumber(list.gasto_final), 0)
  const monthSet = new Set(completed.map(list => String(list.data_compra || '').slice(0, 7)).filter(Boolean))
  const monthlyAverage = monthSet.size ? total / monthSet.size : null
  const averagePurchase = completed.length ? total / completed.length : null
  const summary = document.getElementById('market-spending-summary')
  if (summary) summary.innerHTML = `<div><span>Última compra real</span><strong>${last ? _marketMoney(last.gasto_final) : '—'}</strong><small>${last ? _marketEscape(last.data_compra) : 'Nenhuma compra registrada'}</small></div>
    <div><span>Gasto real neste mês</span><strong>${_marketMoney(monthSpend)}</strong><small>Compras finalizadas no mês</small></div>
    <div><span>Média mensal real</span><strong>${monthlyAverage == null ? '—' : _marketMoney(monthlyAverage)}</strong><small>${monthSet.size} mês(es) com compra registrada</small></div>
    <div><span>Média por compra</span><strong>${averagePurchase == null ? '—' : _marketMoney(averagePurchase)}</strong><small>${completed.length} compra(s) real(is), total ${_marketMoney(total)}</small></div>`

  _marketRenderSpendingChart(completed)
  _marketRenderTopProducts()
  _marketRenderPriceChanges()
  _marketRenderPurchaseHistory()
}

function _marketRenderSpendingChart(completed) {
  const canvas = document.getElementById('market-spending-chart')
  const empty = document.getElementById('market-chart-empty')
  if (!canvas || !empty) return
  if (_marketChart) {
    _marketChart.destroy()
    _marketChart = null
  }
  if (!completed.length) {
    canvas.hidden = true
    empty.hidden = false
    return
  }
  canvas.hidden = false
  empty.hidden = true
  if (typeof Chart === 'undefined') {
    empty.hidden = false
    empty.textContent = 'A biblioteca de gráficos não carregou. Atualize a página para tentar novamente.'
    return
  }

  const now = new Date()
  const months = []
  for (let offset = 11; offset >= 0; offset--) {
    const date = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    months.push({ key, label: date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }) })
  }
  const totals = new Map(months.map(month => [month.key, 0]))
  for (const list of completed) {
    const key = String(list.data_compra || '').slice(0, 7)
    if (totals.has(key)) totals.set(key, totals.get(key) + _marketNumber(list.gasto_final))
  }
  const color = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#c5f06f'
  _marketChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels: months.map(month => month.label),
      datasets: [{
        label: 'Gasto real',
        data: months.map(month => totals.get(month.key)),
        backgroundColor: color,
        borderRadius: 5,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: context => _marketMoney(context.raw) } },
      },
      scales: {
        y: { beginAtZero: true, ticks: { callback: value => _marketMoney(value) } },
      },
    },
  })
}

function _marketRenderTopProducts() {
  const container = document.getElementById('market-top-products')
  if (!container) return
  const totals = new Map()
  for (const row of _marketPriceHistory) {
    if (!row.produto_id) continue
    const current = totals.get(row.produto_id) || { name: row.produto_nome, value: 0 }
    current.value += _marketNumber(row.quantidade_comprada, 1) * _marketNumber(row.preco_unitario)
    totals.set(row.produto_id, current)
  }
  const rows = [...totals.values()].sort((a, b) => b.value - a.value).slice(0, 8)
  container.innerHTML = rows.length
    ? rows.map(row => `<div class="market-ranking-row"><span>${_marketEscape(row.name)}</span><strong>${_marketMoney(row.value)}</strong></div>`).join('')
    : '<p class="market-empty-inline">O ranking aparece após registrar compras com preços reais por produto.</p>'
}

function _marketRenderPriceChanges() {
  const container = document.getElementById('market-price-changes')
  if (!container) return
  const historyByProduct = new Map()
  for (const row of _marketPriceHistory) {
    if (!row.produto_id) continue
    if (!historyByProduct.has(row.produto_id)) historyByProduct.set(row.produto_id, [])
    historyByProduct.get(row.produto_id).push(row)
  }
  const changes = []
  for (const rows of historyByProduct.values()) {
    if (rows.length < 2) continue
    const previous = rows[rows.length - 2]
    const current = rows[rows.length - 1]
    const previousUnitPrice = _marketNumber(previous.preco_unitario) / Math.max(_marketNumber(previous.quantidade_embalagem, 1), 0.001)
    const currentUnitPrice = _marketNumber(current.preco_unitario) / Math.max(_marketNumber(current.quantidade_embalagem, 1), 0.001)
    const percent = previousUnitPrice ? (currentUnitPrice - previousUnitPrice) / previousUnitPrice * 100 : null
    changes.push({ name: current.produto_nome, price: currentUnitPrice, unit: current.unidade_base, percent, date: current.comprado_em })
  }
  changes.sort((a, b) => Math.abs(b.percent || 0) - Math.abs(a.percent || 0))
  container.innerHTML = changes.length
    ? changes.slice(0, 8).map(row => `<div class="market-ranking-row"><span>${_marketEscape(row.name)}<small>${_marketMoney(row.price)} / ${_marketEscape(row.unit)} · ${_marketEscape(row.date)}</small></span><strong class="${row.percent > 0 ? 'is-price-up' : row.percent < 0 ? 'is-price-down' : ''}">${row.percent == null ? '—' : `${row.percent > 0 ? '+' : ''}${row.percent.toFixed(1)}%`}</strong></div>`).join('')
    : '<p class="market-empty-inline">A variação é calculada após duas compras reais do mesmo produto.</p>'
}

function _marketRenderPurchaseHistory() {
  const container = document.getElementById('market-purchase-history')
  if (!container) return
  const lists = [..._marketLists].sort((a, b) => String(b.data_compra || '').localeCompare(String(a.data_compra || '')))
  container.innerHTML = lists.length ? lists.map(list => {
    const count = (list.items || []).length
    const completed = list.status === 'concluida'
    return `<article class="market-history-row"><div><strong>${_marketEscape(list.nome || 'Compra sem nome')}</strong><small>${_marketEscape(list.data_compra || 'Sem data')} · ${count} item(ns) · ${completed ? 'compra registrada' : 'planejamento pendente'}</small></div>
      <strong>${completed && list.gasto_final != null ? _marketMoney(list.gasto_final) : 'Sem gasto real'}</strong>
      <button type="button" class="market-button-secondary" data-market-use-list="${_marketEscape(list.id)}">Usar como base</button></article>`
  }).join('') : '<p class="market-empty-inline">O histórico será criado quando uma compra for registrada.</p>'
}

function switchMarketTab(tab) {
  _marketView = ['home', 'menu', 'catalog'].includes(tab) ? tab : 'home'
  document.querySelectorAll('[data-market-tab]').forEach(button => {
    const active = button.dataset.marketTab === _marketView
    button.classList.toggle('active', active)
    button.setAttribute('aria-selected', String(active))
  })
  document.querySelectorAll('.market-panel').forEach(panel => panel.classList.toggle('active', panel.id === `market-panel-${_marketView}`))
}

async function createMarketListFromPage() {
  try {
    const list = await createMarketList({
      nome: `Compra ${new Date().toLocaleDateString('pt-BR')}`,
      data_compra: _marketDateToday(),
      dias_planejados: 7,
      marmitas_eu: 0,
      marmitas_leticia: 0,
      status: 'planejada',
    })
    _marketLists.unshift(list)
    _marketActiveId = list.id
    _marketRender()
    switchMarketTab('home')
    document.getElementById('market-plan-eu')?.focus()
    _marketFeedback('Planejamento criado. Informe as marmitas de almoço e monte o modelo diário na aba Cardápio.')
  } catch (error) {
    console.error('Erro ao criar planejamento de mercado:', error)
    _marketFeedback('Não foi possível criar o planejamento.', true)
  }
}

async function duplicateMarketListFromPage(sourceId = _marketActiveId) {
  if (!sourceId) {
    _marketFeedback('Selecione uma compra anterior para usar como referência.', true)
    return
  }
  try {
    const newId = await duplicateMarketList(sourceId)
    await initMarketSection(newId)
    switchMarketTab('home')
    _marketFeedback('Compra copiada como novo planejamento. O histórico original foi mantido.')
  } catch (error) {
    console.error('Erro ao copiar planejamento de mercado:', error)
    _marketFeedback('Não foi possível copiar essa compra.', true)
  }
}

function startMarketStockReview() {
  const list = _marketCurrent()
  if (!list || _marketIsCompleted(list)) return
  _marketStockReviewRows = _marketReviewProductRows()
  if (!_marketStockReviewRows.length) {
    generateMarketListFromStock()
    return
  }
  const modal = document.getElementById('market-stock-review')
  const container = document.getElementById('market-review-items')
  if (!modal || !container) return
  const groups = new Map()
  for (const product of _marketStockReviewRows) {
    const category = product.categoria || 'Outros'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(product)
  }
  container.innerHTML = [...groups.entries()].map(([category, products]) => `<section class="market-review-category">
    <h3>${_marketEscape(category)}</h3>
    ${products.map(product => `<article class="market-review-row" data-market-review-product="${_marketEscape(product.id)}">
      <div><strong>${_marketEscape(product.nome)}</strong><small>${_marketEscape(product.tipo_estoque === 'calculavel' ? 'Item do cardápio' : product.tipo_estoque === 'reserva' ? `${_marketNumber(product.reserva_embalagens)} embalagem(ns) de reserva` : 'Reposição durável solicitada')}</small></div>
      <label>Estoque atual (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" data-market-review-stock="${_marketEscape(product.id)}" value="${product.estoque_conferido ? _marketNumber(product.estoque_atual) : ''}" placeholder="Informe o estoque"></label>
      <label class="market-review-confirm"><input type="checkbox" data-market-review-confirm="${_marketEscape(product.id)}" ${product.estoque_conferido ? 'checked' : ''}> Confirmar</label>
      <button type="button" class="market-button-secondary" data-market-review-zero="${_marketEscape(product.id)}">Acabou</button>
    </article>`).join('')}
  </section>`).join('')
  modal.hidden = false
  document.body.classList.add('market-review-open')
  updateMarketReviewProgress()
  modal.querySelector('.market-review-close')?.focus()
}

function keepSavedMarketStock() {
  for (const product of _marketStockReviewRows) {
    if (!product.estoque_conferido) continue
    const input = document.querySelector(`[data-market-review-stock="${product.id}"]`)
    const check = document.querySelector(`[data-market-review-confirm="${product.id}"]`)
    if (!input || !check) continue
    input.value = String(_marketNumber(product.estoque_atual))
    check.checked = true
  }
  updateMarketReviewProgress()
}

function setMarketReviewStock(productId, amount) {
  const input = document.querySelector(`[data-market-review-stock="${productId}"]`)
  const check = document.querySelector(`[data-market-review-confirm="${productId}"]`)
  if (!input || !check) return
  input.value = String(amount)
  check.checked = true
  updateMarketReviewProgress()
}

function updateMarketReviewProgress() {
  const modal = document.getElementById('market-stock-review')
  if (!modal) return
  const rows = [...modal.querySelectorAll('[data-market-review-confirm]')]
  const complete = rows.filter(check => check.checked
    && modal.querySelector(`[data-market-review-stock="${check.dataset.marketReviewConfirm}"]`)?.value !== '').length
  const progress = document.getElementById('market-review-progress')
  const submit = document.getElementById('market-review-submit')
  if (progress) progress.textContent = `${complete} de ${rows.length} estoques confirmados`
  if (submit) submit.disabled = complete !== rows.length
}

function closeMarketStockReview() {
  const modal = document.getElementById('market-stock-review')
  if (modal) modal.hidden = true
  document.body.classList.remove('market-review-open')
}

async function saveMarketStockReview() {
  const modal = document.getElementById('market-stock-review')
  if (!modal) return
  const rows = _marketStockReviewRows.map(product => {
    const input = modal.querySelector(`[data-market-review-stock="${product.id}"]`)
    const check = modal.querySelector(`[data-market-review-confirm="${product.id}"]`)
    if (!input || !check?.checked || input.value === '') return null
    return { id: product.id, estoque_atual: Math.max(0, Number(input.value) || 0) }
  })
  if (rows.some(row => row == null)) {
    _marketFeedback('Confirme a quantidade atual de cada produto listado.', true)
    return
  }
  const button = document.getElementById('market-review-submit')
  if (button) {
    button.disabled = true
    button.textContent = 'Salvando estoque...'
  }
  try {
    await saveMarketStockReviewData(rows)
    for (const row of rows) {
      const product = _marketProducts.find(item => item.id === row.id)
      if (!product) continue
      product.estoque_atual = row.estoque_atual
      product.estoque_conferido = true
    }
    closeMarketStockReview()
    await generateMarketListFromStock()
  } catch (error) {
    console.error('Erro ao salvar conferência de estoque:', error)
    _marketFeedback('Não foi possível salvar toda a conferência. Nenhuma lista foi gerada; confira e tente novamente.', true)
  } finally {
    if (button) {
      button.textContent = 'Salvar estoque e gerar lista'
      updateMarketReviewProgress()
    }
  }
}

async function generateMarketListFromStock() {
  const list = _marketCurrent()
  if (!list || _marketIsCompleted(list)) return
  try {
    const needs = _marketPlanNeeds(list)
    const neededByProduct = new Map(needs.map(row => [row.product.id, row]))
    for (const product of _marketProducts) {
      if (list.items.some(item => item.produto_id === product.id && !item.automatico)) continue
      const existing = list.items.find(item => item.produto_id === product.id && item.automatico)
      if (existing?.comprado) continue
      const need = neededByProduct.get(product.id)
      if (!need) {
        if (existing) {
          await deleteMarketItem(existing.id)
          list.items = list.items.filter(item => item.id !== existing.id)
        }
        continue
      }

      const payload = {
        lista_id: list.id,
        produto_id: product.id,
        nome: product.nome,
        unidade: product.unidade_compra || 'embalagem',
        quantidade: need.packages,
        preco_unitario: _marketReferencePrice(product),
        comprado: false,
        ordem: list.items.length,
        necessidade_base: need.needBase,
        estoque_snapshot: need.stockBase,
        quantidade_embalagem_snapshot: product.quantidade_embalagem,
        unidade_base_snapshot: product.unidade,
        categoria_snapshot: product.categoria || 'Outros',
        canal_compra_snapshot: product.canal_compra || 'Mercado',
        automatico: true,
      }
      const previous = list.items.find(item => item.produto_id === product.id)
      if (previous?.comprado) continue
      if (previous) {
        await updateMarketItem(previous.id, payload)
        Object.assign(previous, payload)
      } else {
        const item = await createMarketItem(payload)
        list.items.push(item)
      }
    }
    _marketRender()
    _marketFeedback(needs.length ? 'Lista calculada com o modelo diário, estoque e reservas.' : 'Nenhuma reposição necessária para este plano.')
  } catch (error) {
    console.error('Erro ao gerar lista de mercado:', error)
    _marketFeedback('Não foi possível gerar a lista. Confira a migração do banco e tente recalcular.', true)
  }
}

async function recalculateMarketList() {
  if (!_marketCurrent() || _marketIsCompleted()) return
  await generateMarketListFromStock()
}

function _marketOpenCatalogAddDialog(productId) {
  const product = _marketProducts.find(row => row.id === productId)
  const dialog = document.getElementById('market-catalog-add-dialog')
  if (!product || !dialog) return
  const form = dialog.querySelector('form')
  form.elements.productId.value = product.id
  dialog.querySelector('[data-market-catalog-add-name]').textContent = product.nome
  dialog.querySelector('[data-market-catalog-add-package-label]').textContent =
    `Embalagens (${product.unidade_compra || 'embalagem'})`
  form.elements.quantity.value = '1'
  form.elements.price.value = _marketReferencePrice(product) ?? ''
  dialog.showModal()
}

async function _marketAddCatalogProductToList(event) {
  event.preventDefault()
  const form = event.target
  const list = _marketCurrent()
  const product = _marketProducts.find(row => row.id === form.elements.productId.value)
  if (!list || !product || _marketIsCompleted(list)) return
  const quantity = Math.max(0.001, Number(form.elements.quantity.value) || 0)
  const priceValue = form.elements.price.value
  const price = priceValue === '' ? null : Math.max(0, Number(priceValue) || 0)
  if (!Number.isFinite(quantity) || quantity <= 0) {
    _marketFeedback('Informe uma quantidade de embalagens válida.', true)
    return
  }
  if ((list.items || []).some(item => item.produto_id === product.id)) {
    _marketFeedback(`${product.nome} já está na lista de compras.`, true)
    return
  }
  try {
    const item = await createMarketItem({
      lista_id: list.id,
      produto_id: product.id,
      nome: product.nome,
      unidade: product.unidade_compra || 'embalagem',
      quantidade: quantity,
      preco_unitario: price,
      comprado: false,
      ordem: list.items.length,
      quantidade_embalagem_snapshot: product.quantidade_embalagem,
      unidade_base_snapshot: product.unidade,
      categoria_snapshot: product.categoria || 'Outros',
      canal_compra_snapshot: product.canal_compra || 'Mercado',
      automatico: false,
    })
    list.items = [...(list.items || []), item]
    document.getElementById('market-catalog-add-dialog')?.close()
    _marketRender()
    _marketFeedback(`${product.nome} foi adicionado à lista manualmente.`)
  } catch (error) {
    console.error('Erro ao adicionar produto da Base à lista:', error)
    _marketFeedback('Não foi possível adicionar esse produto à lista de compras.', true)
  }
}

async function addMarketMenuItem(event, meal, person) {
  event.preventDefault()
  const list = _marketCurrent()
  const form = event.target
  const productName = form.elements.product.value.trim()
  const product = _marketFindMenuProduct(productName)
  const isHousehold = _marketIsHouseholdGroup(meal)
  if (!list || _marketIsCompleted(list)) return
  if (!product && productName) {
    _marketOpenProductEditor(null, {
      group: meal,
      person,
      name: productName,
      quantity: form.elements.quantity?.value || '',
      quantityUnit: form.dataset.marketQuantityUnit || 'g',
    })
    return
  }
  const quantity = isHousehold ? 0 : _marketQuantityToBase(form.elements.quantity.value, product)
  if (!product || quantity === null) {
    _marketFeedback('Escolha um produto ativo pelo nome e informe uma quantidade válida.', true)
    return
  }
  if (_marketDailyMenu(list).some(item =>
    item.tipo_refeicao === meal
    && item.pessoa === (isHousehold ? 'casa' : person)
    && item.produto_id === product.id)) {
    _marketFeedback(`${product.nome} já está neste grupo. Altere a quantidade existente.`, true)
    return
  }
  try {
    const item = await createMarketMenuItem({
      lista_id: list.id,
      dia_semana: 0,
      tipo_refeicao: meal,
      pessoa: isHousehold ? 'casa' : person,
      produto_id: product.id,
      produto_nome: product.nome,
      unidade_base: product.unidade,
      quantidade: quantity,
      tipo_peso: _marketSupportsCookingWeight(product)
        && _marketMealTypes.includes(meal)
        && _marketNumber(product.fator_preparo, 1) !== 1 ? 'cozido' : 'cru',
    })
    list.cardapio = [...(list.cardapio || []), item]
    form.reset()
    _marketRender()
    if (!list.items.length) _marketFeedback(`${product.nome} foi adicionado a ${meal.toLocaleLowerCase('pt-BR')}.`)
    else await recalculateMarketList()
  } catch (error) {
    console.error('Erro ao adicionar alimento ao cardápio:', error)
    _marketFeedback('Não foi possível adicionar esse alimento à refeição.', true)
  }
}

function _marketFindMenuProduct(nameOrId) {
  const search = String(nameOrId || '').trim().toLocaleLowerCase('pt-BR')
  if (!search) return null
  return _marketProducts.find(product =>
    product.ativo && product.nome.trim().toLocaleLowerCase('pt-BR') === search) || null
}

function _marketMenuQuantityFromInput(value, product, group) {
  if (!_marketIsHouseholdGroup(group)) return _marketQuantityToBase(value, product)
  const quantity = Number(value)
  return Number.isFinite(quantity) && quantity >= 0 ? quantity : null
}

function _marketUpdateMenuSearch(input) {
  const form = input.closest('[data-market-menu-group]')
  if (!form) return
  const product = _marketFindMenuProduct(input.value)
  const group = form.dataset.marketMenuGroup
  const quantityLabel = form.querySelector('[data-market-quantity-label]')
  const quantityInput = form.elements.quantity
  const isHousehold = _marketIsHouseholdGroup(group)
  const submitButton = form.querySelector('[data-market-menu-submit]')
  const hasSearch = !!input.value.trim()
  const itemName = isHousehold
    ? 'produto'
    : group === _marketSeasoningPrepGroup ? 'tempero' : 'alimento'
  if (product) form.dataset.marketQuantityUnit = _marketQuantityInputUnit(product)
  const quantityUnit = form.dataset.marketQuantityUnit || (isHousehold ? 'un' : 'g')

  if (submitButton) {
    submitButton.textContent = !hasSearch || product
      ? `Adicionar ${itemName}`
      : `Cadastrar ${itemName} novo`
  }

  if (quantityLabel) {
    quantityLabel.textContent = isHousehold
      ? `Consumo estimado por mês (${product?.unidade || 'unidade'})`
      : `Quantidade (${quantityUnit})`
  }
  if (quantityInput) {
    quantityInput.setAttribute('aria-label', isHousehold
      ? 'Consumo estimado por mês'
      : `Quantidade em ${quantityUnit}`)
    quantityInput.placeholder = isHousehold ? '0 = controlar pelo estoque' : 'Informe a quantidade'
  }
}

async function _marketHandleInput(event) {
  const target = event.target
  if (target.matches('#market-catalog-search')) {
    _marketCatalogSearch = target.value
    renderMarketCatalog()
    return
  }
  if (target.matches('[data-market-product-search]')) {
    _marketUpdateMenuSearch(target)
    return
  }
}

function _marketOpenProductEditor(productId, pendingMenuProduct = null) {
  const dialog = document.getElementById('market-product-editor')
  const product = productId
    ? _marketProducts.find(row => row.id === productId)
    : null
  if (!dialog || (productId && !product)) return
  const form = dialog.querySelector('form')
  const defaultCategory = {
    'Tempero / preparo': 'Temperos e auxiliares',
    Higiene: 'Higiene',
    Limpeza: 'Limpeza',
    Utensílios: 'Utensílios',
  }[pendingMenuProduct?.group] || 'Alimentos'
  _marketPendingMenuProduct = product ? null : pendingMenuProduct
  form.reset()
  form.elements.productId.value = product?.id || ''
  form.elements.name.value = product?.nome || pendingMenuProduct?.name || ''
  form.elements.category.value = product?.categoria || defaultCategory
  form.elements.purchaseChannel.value = product?.canal_compra || 'Mercado'
  form.elements.unit.value = product?.unidade || 'g'
  form.elements.control.value = product?.tipo_estoque || 'calculavel'
  form.elements.purchaseUnit.value = product?.unidade_compra || 'pacote'
  form.elements.packSize.value = _marketNumber(product?.quantidade_embalagem, 1)
  form.elements.price.value = product?.preco_medio ?? ''
  form.elements.stock.value = product?.estoque_conferido ? product.estoque_atual : ''
  form.elements.reservePackages.value = _marketNumber(product?.reserva_embalagens, 1)
  form.elements.restock.checked = !!product?.repor_solicitado
  form.elements.duration.value = product?.duracao_embalagem_dias ?? ''
  form.elements.yield.value = _marketNumber(product?.fator_preparo, 1)
  form.elements.fractional.checked = !!product?.compra_fracionada
  form.elements.brand.value = product?.marca_preferida || ''
  form.elements.unit.disabled = false
  form.querySelector('[data-market-product-advanced]').open = false
  dialog.querySelector('#market-product-editor-title').textContent = product ? 'Editar produto' : 'Cadastrar produto'
  dialog.querySelector('[data-market-editor-submit]').textContent = product ? 'Salvar alterações' : 'Cadastrar produto'
  const deleteButton = dialog.querySelector('[data-market-delete-product]')
  if (deleteButton) {
    deleteButton.hidden = !product
    deleteButton.dataset.marketDeleteProduct = product?.id || ''
  }
  _marketUpdateProductEditorControls(form)
  if (!dialog.open) dialog.showModal()
}

function _marketUpdateProductEditorControls(form) {
  const isMass = _marketSupportsCookingWeight({ unidade: form.elements.unit.value })
  const control = form.elements.control.value
  const factorLabel = form.elements.yield.closest('label')
  const reserveLabel = form.elements.reservePackages.closest('label')
  const restockLabel = form.elements.restock.closest('label')
  factorLabel.hidden = !isMass
  form.elements.yield.disabled = !isMass
  reserveLabel.hidden = control !== 'reserva'
  restockLabel.hidden = control !== 'duravel'
  form.querySelector('[data-market-editor-unit-label]').textContent = form.elements.unit.value
  form.querySelector('[data-market-editor-stock-unit]').textContent = form.elements.unit.value
}

async function saveMarketMenuProduct(event) {
  event.preventDefault()
  const form = event.target
  const productId = form.elements.productId.value
  const product = _marketProducts.find(row => row.id === productId)
  const isNew = !productId
  if (!isNew && !product) {
    _marketFeedback('Não foi possível localizar esse produto no catálogo.', true)
    return
  }
  const name = form.elements.name.value.trim()
  const category = form.elements.category.value.trim()
  const purchaseChannel = form.elements.purchaseChannel.value
  const control = form.elements.control.value
  const purchaseUnit = form.elements.purchaseUnit.value.trim()
  const unit = form.elements.unit.value
  const priceText = form.elements.price.value
  const stockText = form.elements.stock.value
  const packSize = Number(form.elements.packSize.value)
  const reserveText = form.elements.reservePackages.value
  const reservePackages = control === 'reserva' && reserveText !== '' ? Number(reserveText) : 0
  const durationText = form.elements.duration.value
  const duration = durationText === '' ? null : Number(durationText)
  const supportsCookingWeight = _marketSupportsCookingWeight({ unidade: unit })
  const factor = Number(form.elements.yield.value)
  const price = priceText === '' ? null : Number(priceText)
  const stock = stockText === '' ? 0 : Number(stockText)
  const duplicate = _marketProducts.some(row => row.ativo && row.id !== productId
    && row.nome.trim().toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))
  if (!name || !category || !purchaseUnit || duplicate
    || !Number.isFinite(packSize) || packSize <= 0
    || !Number.isFinite(reservePackages) || reservePackages < 0
    || (duration !== null && (!Number.isInteger(duration) || duration <= 0))
    || (supportsCookingWeight && (!Number.isFinite(factor) || factor <= 0))
    || (price !== null && (!Number.isFinite(price) || price < 0))
    || !Number.isFinite(stock) || stock < 0) {
    _marketFeedback(duplicate
      ? 'Já existe um produto ativo com esse nome.'
      : 'Confira nome, categoria, embalagem, preço, estoque e duração.', true)
    return
  }

  const payload = {
    nome: name,
    categoria: category,
    canal_compra: purchaseChannel,
    unidade: unit,
    tipo_estoque: control,
    grupo_mercado: control === 'calculavel' ? 'cardapio' : 'bolsao',
    unidade_compra: purchaseUnit,
    quantidade_embalagem: packSize,
    preco_medio: price,
    estoque_atual: stock,
    estoque_conferido: stockText !== '',
    estoque_minimo: reservePackages * packSize,
    reserva_embalagens: reservePackages,
    duracao_embalagem_dias: duration,
    compra_fracionada: form.elements.fractional.checked,
    marca_preferida: form.elements.brand.value.trim() || null,
    repor_solicitado: control === 'duravel' && form.elements.restock.checked,
  }
  if (supportsCookingWeight) payload.fator_preparo = factor
  let productSaved = false
  try {
    const pendingMenuProduct = isNew ? _marketPendingMenuProduct : null
    let savedProduct = product
    if (isNew) {
      savedProduct = await createMarketProduct({
        ...payload,
        unidade: unit,
        essencial: true,
        consumo_diario: 0,
        consumo_leticia: 0,
        fator_preparo: supportsCookingWeight ? factor : 1,
        estoque_conferido: stockText !== '',
        preco_ultima_compra: null,
        frequencia_reposicao_dias: null,
        ativo: true,
      })
      _marketProducts.push(savedProduct)
    } else {
      if (Math.abs(packSize - _marketNumber(product.quantidade_embalagem, 1)) > 0.000001) {
        Object.assign(payload, _marketPriceForPackageSize(product, packSize))
        payload.preco_medio = price
      }
      await updateMarketProduct(product.id, payload)
      Object.assign(product, payload)
    }
    productSaved = true
    if (!isNew && supportsCookingWeight) {
      await updateMarketMenuCookingModeForProduct(product.id, factor === 1 ? 'cru' : 'cozido')
      for (const list of _marketLists) {
        for (const item of list.cardapio || []) {
          if (item.produto_id === product.id) item.tipo_peso = factor === 1 ? 'cru' : 'cozido'
        }
      }
    }
    document.getElementById('market-product-editor').close()
    _marketPendingMenuProduct = null
    _marketRender()
    if (pendingMenuProduct) {
      const addForm = [...document.querySelectorAll('[data-market-menu-group]')]
        .find(row => row.dataset.marketMenuGroup === pendingMenuProduct.group)
      if (addForm) {
        addForm.elements.product.value = savedProduct.nome
        const details = addForm.closest('details')
        if (details) details.open = true
        _marketUpdateMenuSearch(addForm.elements.product)
        if (addForm.elements.quantity) {
          addForm.elements.quantity.value = pendingMenuProduct.quantityUnit === _marketQuantityInputUnit(savedProduct)
            ? pendingMenuProduct.quantity
            : ''
        }
        addForm.elements.quantity?.focus()
      }
      _marketFeedback(`${savedProduct.nome} foi cadastrado. Revise a quantidade e toque em Adicionar para incluí-lo no cardápio.`)
    } else if (!isNew && _marketCurrent()?.items?.length) {
      await recalculateMarketList()
    } else {
      _marketFeedback(`${savedProduct.nome} ${isNew ? 'foi cadastrado' : 'foi atualizado'}.`)
    }
  } catch (error) {
    console.error('Erro ao editar produto do cardápio:', error)
    const errorMessage = error instanceof Error ? error.message : ''
    const missingDurationColumn = /duracao_embalagem_dias/i.test(errorMessage)
      && /(column|schema cache|does not exist|not found)/i.test(errorMessage)
    _marketFeedback(productSaved
      ? 'Produto salvo, mas não foi possível sincronizar o fator com os itens do cardápio.'
      : missingDurationColumn
        ? 'Não foi possível salvar: aplique a migração de duração da embalagem no Supabase e tente novamente.'
        : 'Não foi possível salvar o produto. Confira os dados e tente novamente.', true)
  }
}

async function addMarketItemFromPage(event) {
  event.preventDefault()
  const list = _marketCurrent()
  if (!list || _marketIsCompleted(list)) return
  const name = document.getElementById('market-item-name').value.trim()
  const priceValue = document.getElementById('market-item-price').value
  try {
    const item = await createMarketItem({
      lista_id: list.id,
      produto_id: null,
      nome: name,
      unidade: 'embalagem',
      quantidade: Math.max(0.001, Number(document.getElementById('market-item-quantity').value) || 1),
      preco_unitario: priceValue === '' ? null : Math.max(0, Number(priceValue) || 0),
      comprado: false,
      ordem: list.items.length,
      categoria_snapshot: document.getElementById('market-item-category').value,
      canal_compra_snapshot: document.getElementById('market-item-channel').value,
      automatico: false,
    })
    list.items.push(item)
    event.target.reset()
    document.getElementById('market-item-quantity').value = '1'
    _marketRender()
    _marketFeedback(`${name} foi adicionado à lista.`)
  } catch (error) {
    console.error('Erro ao adicionar item manual:', error)
    _marketFeedback('Não foi possível adicionar o item manual.', true)
  }
}

async function finalizeMarketPurchaseFromPage() {
  const list = _marketCurrent()
  if (!list || _marketIsCompleted(list)) return
  const bought = (list.items || []).filter(item => item.comprado)
  if (!bought.length) {
    _marketFeedback('Marque os itens que realmente comprou antes de registrar.', true)
    return
  }
  const incomplete = bought.find(item => item.quantidade_comprada == null
    || _marketNumber(item.quantidade_comprada) <= 0
    || item.preco_real_unitario == null)
  if (incomplete) {
    _marketFeedback(`Informe quantidade e preço real para ${incomplete.nome}.`, true)
    return
  }
  const button = document.getElementById('market-finalize-button')
  if (button) {
    button.disabled = true
    button.textContent = 'Registrando compra...'
  }
  try {
    await finalizeMarketPurchase(list.id)
    await initMarketSection(list.id)
    switchMarketTab('home')
    _marketFeedback('Compra registrada. Os itens comprados foram adicionados ao estoque e ao histórico real.')
  } catch (error) {
    console.error('Erro ao registrar compra do Mercado:', error)
    _marketFeedback('Não foi possível registrar a compra. Confira os preços reais dos itens marcados e tente novamente.', true)
  } finally {
    if (button) {
      button.disabled = false
      button.textContent = 'Registrar compra e atualizar estoque'
    }
  }
}

async function _marketHandleChange(event) {
  const target = event.target
  try {
    if (target.matches('#market-catalog-category, #market-catalog-status, #market-catalog-channel')) {
      _marketCatalogCategory = document.getElementById('market-catalog-category').value
      _marketCatalogStatus = document.getElementById('market-catalog-status').value
      _marketCatalogChannel = document.getElementById('market-catalog-channel').value
      renderMarketCatalog()
      return
    }
    if (target.matches('[data-market-editor-control], [data-market-editor-unit]')) {
      _marketUpdateProductEditorControls(target.closest('form'))
      return
    }
    if (target.matches('#market-list-select')) {
      _marketActiveId = target.value || null
      _marketRender()
      return
    }
    if (target.matches('[data-market-menu-item-field]')) {
      const list = _marketCurrent()
      if (!list || _marketIsCompleted(list)) return
      const item = (list.cardapio || []).find(row => row.id === target.dataset.marketMenuItem)
      if (!item) return
      const field = target.dataset.marketMenuItemField
      const product = _marketProducts.find(row => row.id === item.produto_id)
      const value = field === 'quantidade'
        ? _marketMenuQuantityFromInput(target.value, product, item.tipo_refeicao)
        : target.value
      if (value === null) {
        _marketFeedback(_marketIsHouseholdGroup(item.tipo_refeicao)
          ? 'Informe uma estimativa mensal válida, igual ou maior que zero.'
          : 'Informe uma quantidade maior que zero.', true)
        return
      }
      await updateMarketMenuItem(item.id, { [field]: value })
      item[field] = value
      _marketRender()
      if (list.items.length) await recalculateMarketList()
      else _marketFeedback('Alimentação do dia salva.')
      return
    }
    if (target.matches('[data-market-list-weeks]')) {
      const list = _marketCurrent()
      if (!list || _marketIsCompleted(list)) return
      const weeks = Math.max(1, Math.min(52, Math.floor(Number(target.value) || 1)))
      await updateMarketList(list.id, { dias_planejados: weeks * 7 })
      list.dias_planejados = weeks * 7
      _marketRender()
      if (list.items.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-list-field]')) {
      const list = _marketCurrent()
      if (!list || _marketIsCompleted(list)) return
      const field = target.dataset.marketListField
      let value = target.value
      if (field === 'marmitas_eu' || field === 'marmitas_leticia') value = Math.max(0, Math.min(500, Math.floor(Number(value) || 0)))
      if (field === 'data_compra') value = value || _marketDateToday()
      await updateMarketList(list.id, { [field]: value })
      list[field] = value
      _marketRender()
      if (field.startsWith('marmitas_') && list.items.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-review-stock]')) {
      const check = document.querySelector(`[data-market-review-confirm="${target.dataset.marketReviewStock}"]`)
      if (check && target.value !== '') check.checked = true
      updateMarketReviewProgress()
      return
    }
    if (target.matches('[data-market-review-confirm]')) {
      updateMarketReviewProgress()
      return
    }
    if (target.matches('[data-market-product-field]')) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketProductId)
      if (!product) return
      const field = target.dataset.marketProductField
      const numericFields = ['estoque_atual', 'quantidade_embalagem', 'reserva_embalagens', 'preco_medio', 'consumo_medio_dia', 'frequencia_reposicao_dias', 'fator_preparo']
      let value = target.type === 'checkbox' ? target.checked : target.value
      if (numericFields.includes(field)) value = value === '' && ['preco_medio', 'frequencia_reposicao_dias'].includes(field) ? null : Math.max(0, Number(value) || 0)
      if (field === 'consumo_medio_dia') value = _marketQuantityToBase(value, product)
      if (field === 'nome') value = String(value).trim()
      if (field === 'estoque_atual') value = value == null ? 0 : value
      if (field === 'marca_preferida' || field === 'unidade_compra') value = String(value).trim()
      const payload = { [field]: value }
      if (field === 'quantidade_embalagem') Object.assign(payload, _marketPriceForPackageSize(product, value))
      if (field === 'estoque_atual') payload.estoque_conferido = true
      await updateMarketProduct(product.id, payload)
      Object.assign(product, payload)
      _marketRender()
      if (_marketCurrent()?.items?.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-item-field]')) {
      const list = _marketCurrent()
      const item = list?.items.find(row => row.id === target.dataset.marketItem)
      if (!item || _marketIsCompleted(list)) return
      const field = target.dataset.marketItemField
      const value = target.value === '' && ['preco_unitario', 'preco_real_unitario', 'quantidade_comprada'].includes(field)
        ? null
        : field === 'quantidade'
          ? Math.max(0.001, Number(target.value) || 0.001)
          : field === 'quantidade_comprada'
            ? Math.max(0, Number(target.value) || 0)
            : Math.max(0, Number(target.value) || 0)
      await updateMarketItem(item.id, { [field]: value })
      item[field] = value
      _marketRender()
      return
    }
    if (target.matches('[data-market-bought]')) {
      const list = _marketCurrent()
      const item = list?.items.find(row => row.id === target.dataset.marketBought)
      if (!item || _marketIsCompleted(list)) return
      const bought = target.checked
      const payload = { comprado: bought }
      if (bought && item.quantidade_comprada == null) payload.quantidade_comprada = item.quantidade
      await updateMarketItem(item.id, payload)
      Object.assign(item, payload)
      _marketRender()
    }
  } catch (error) {
    console.error('Erro ao salvar alteração do Mercado:', error)
    _marketFeedback('Não foi possível salvar essa alteração. O valor anterior foi mantido.', true)
    _marketRender()
  }
}

async function _marketHandleClick(event) {
  const target = event.target.closest('button')
  if (!target) return
  try {
    if (target.dataset.marketDeleteProduct) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketDeleteProduct)
      if (!product) return
      if (!confirm(`Excluir "${product.nome}" da base de produtos? Os registros antigos serão preservados quando possível.`)) return
      await deleteMarketProduct(product.id)
      _marketProducts = _marketProducts.filter(row => row.id !== product.id)
      for (const list of _marketLists) {
        list.cardapio = (list.cardapio || []).filter(item => item.produto_id !== product.id)
        for (const item of list.items || []) {
          if (item.produto_id === product.id) item.produto_id = null
        }
      }
      document.getElementById('market-product-editor')?.close()
      _marketRender()
      _marketFeedback(`${product.nome} foi excluído da base.`)
      return
    }
    if (target.dataset.marketRemoveCatalogProduct) {
      const list = _marketCurrent()
      const item = list?.items?.find(row => row.id === target.dataset.marketRemoveCatalogProduct)
      if (!item || _marketIsCompleted(list) || item.automatico) return
      await deleteMarketItem(item.id)
      list.items = list.items.filter(row => row.id !== item.id)
      _marketRender()
      _marketFeedback(`${item.nome} foi removido da lista manualmente.`)
      return
    }
    if (target.dataset.marketAddCatalogProduct) {
      _marketOpenCatalogAddDialog(target.dataset.marketAddCatalogProduct)
      return
    }
    if (target.dataset.marketCloseCatalogAdd !== undefined) {
      document.getElementById('market-catalog-add-dialog')?.close()
      return
    }
    if (target.dataset.marketNewProduct !== undefined) {
      _marketOpenProductEditor()
      return
    }
    if (target.dataset.marketCloseEditor !== undefined) {
      _marketPendingMenuProduct = null
      document.getElementById('market-product-editor')?.close()
      return
    }
    if (target.dataset.marketEditMenuProduct) {
      _marketOpenProductEditor(target.dataset.marketEditMenuProduct)
      return
    }
    if (target.dataset.marketEditCatalogProduct) {
      _marketOpenProductEditor(target.dataset.marketEditCatalogProduct)
      return
    }
    if (target.dataset.marketActivateProduct) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketActivateProduct)
      if (!product || product.ativo) return
      await updateMarketProduct(product.id, { ativo: true })
      product.ativo = true
      _marketRender()
      _marketFeedback(`${product.nome} foi reativado no catálogo.`)
      return
    }
    if (target.dataset.marketMenuPerson) {
      _marketMenuPerson = target.dataset.marketMenuPerson === 'leticia' ? 'leticia' : 'eu'
      renderMarketDailyMenu()
      return
    }
    if (target.dataset.marketMenuDateShift) {
      _marketShiftMenuDate(Number(target.dataset.marketMenuDateShift))
      renderMarketDailyMenu()
      return
    }
    if (target.dataset.marketReviewZero) {
      setMarketReviewStock(target.dataset.marketReviewZero, 0)
      return
    }
    if (target.dataset.marketMenuItemRemove) {
      const list = _marketCurrent()
      const item = (list?.cardapio || []).find(row => row.id === target.dataset.marketMenuItemRemove)
      if (!item || _marketIsCompleted(list)) return
      await deleteMarketMenuItem(item.id)
      list.cardapio = (list.cardapio || []).filter(row => row.id !== item.id)
      _marketRender()
      if (list.items.length) await recalculateMarketList()
      else _marketFeedback('Alimento removido do cardápio.')
      return
    }
    if (target.dataset.marketRemoveItem) {
      const list = _marketCurrent()
      const item = list?.items.find(row => row.id === target.dataset.marketRemoveItem)
      if (!item || _marketIsCompleted(list)) return
      await deleteMarketItem(item.id)
      list.items = list.items.filter(row => row.id !== item.id)
      _marketRender()
      return
    }
    if (target.dataset.marketArchiveProduct) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketArchiveProduct)
      if (!product || !window.confirm(`Arquivar ${product.nome}? Compras anteriores serão preservadas.`)) return
      const menuUsesProduct = _marketLists.some(list => !_marketIsCompleted(list)
        && (list.cardapio || []).some(item => item.produto_id === product.id))
      if (menuUsesProduct) {
        _marketFeedback('Remova esse alimento dos cardápios planejados antes de arquivar o produto.', true)
        return
      }
      await updateMarketProduct(product.id, { ativo: false })
      product.ativo = false
      _marketRender()
      if (!_marketCurrent()?.items?.length) _marketFeedback(`${product.nome} foi arquivado.`)
      else await recalculateMarketList()
      return
    }
    if (target.dataset.marketUseList) {
      await duplicateMarketListFromPage(target.dataset.marketUseList)
    }
  } catch (error) {
    console.error('Erro ao executar ação do Mercado:', error)
    _marketFeedback('Não foi possível concluir essa ação. Tente novamente.', true)
  }
}
