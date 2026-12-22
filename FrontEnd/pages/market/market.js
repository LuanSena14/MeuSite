let _marketLists = []
let _marketProducts = []
let _marketPreparations = []
let _marketActiveId = null
let _marketEventsBound = false
let _marketView = 'list'
let _marketMenuDraft = {}
let _marketMenuPerson = 'eu'
const _marketMeals = ['Café da manhã', 'Almoço', 'Lanche da tarde', 'Jantar']

function _marketEscape(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])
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
function _marketFeedback(message = '', isError = false) {
  const el = document.getElementById('market-feedback')
  if (!el) return
  el.hidden = !message
  el.textContent = message
  el.classList.toggle('error', !!isError)
}

async function initMarketSection() {
  try {
    _marketFeedback('Carregando listas...')
    const [lists, products, preparations] = await Promise.all([fetchMarketLists(), fetchMarketProducts(), fetchMarketPreparations()])
    _marketLists = lists
    _marketProducts = products
    _marketPreparations = preparations.filter(item => item.nome === 'Itens para preparo')
    if (!_marketPreparations.length) {
      const prep = await createMarketPreparation({ nome: 'Itens para preparo', vezes_semana: 1 })
      _marketPreparations = [prep]
    }
    if (!_marketLists.length) {
      const nextList = await createMarketList({ nome: `Próxima compra ${new Date().toLocaleDateString('pt-BR')}`, data_compra: _marketDateToday() })
      _marketLists = [nextList]
    }
    _marketMenuDraft = Object.fromEntries(products.map(product => [product.id, {
      eu: { consumo_diario: Number(product.consumo_diario) || 0, refeicao: product.refeicao || '', base_peso: product.base_peso || 'cru' },
      leticia: { consumo_diario: Number(product.consumo_leticia) || 0, refeicao: product.refeicao_leticia || '', base_peso: product.base_peso_leticia || 'cru' },
    }]))
    if (!_marketLists.some(list => list.id === _marketActiveId)) _marketActiveId = _marketLists[0]?.id || null
    _marketFeedback()
    _marketRender()
  } catch (error) {
    console.error('Erro ao carregar listas de mercado:', error)
    _marketFeedback('Não foi possível carregar as listas. Confira a migração do banco e tente novamente.', true)
  }
  const root = document.querySelector('#section-market .market-page')
  if (!root || _marketEventsBound) return
  root.addEventListener('change', _marketHandleChange)
  switchMarketTab(_marketView)
  _marketEventsBound = true
}

function _marketRender() {
  const select = document.getElementById('market-list-select')
  const empty = document.getElementById('market-empty')
  const content = document.getElementById('market-content')
  if (!select || !empty || !content) return
  select.innerHTML = _marketLists.length
    ? _marketLists.map(list => `<option value="${_marketEscape(list.id)}">${_marketEscape(list.nome || 'Lista sem nome')}</option>`).join('')
    : '<option value="">Nenhuma lista</option>'
  select.value = _marketActiveId || ''
  const productSelect = document.getElementById('market-add-product')
  if (productSelect) {
    productSelect.innerHTML = '<option value="">Escolher do catálogo...</option>' + _marketProducts.map(product => `<option value="${_marketEscape(product.id)}">${_marketEscape(_marketPurchaseName(product))} · ${product.essencial ? 'essencial' : 'ocasional'} · ${_marketEscape(product.unidade_compra || product.unidade)} &#183; ${product.preco_medio == null ? 'pre&#231;o a informar' : _marketMoney(product.preco_medio)}</option>`).join('') + '<option value="__loose">Item pontual (fora do catálogo)</option>'
    toggleMarketLooseItem()
  }
  renderMarketProducts()
  renderMarketMenu()
  renderMarketPreparations()
  const list = _marketCurrent()
  empty.hidden = !!list
  content.hidden = !list
  if (!list) return
  content.querySelector('[data-market-list-field="nome"]').value = list.nome || ''
  content.querySelector('[data-market-list-field="data_compra"]').value = list.data_compra || ''
  content.querySelector('[data-market-list-field="orcamento"]').value = list.orcamento ?? ''
  content.querySelector('[data-market-list-field="dias_planejados"]').value = Math.max(1, Math.round((Number(list.dias_planejados) || 7) / 7))
  content.querySelector('[data-market-list-field="gasto_final"]').value = list.gasto_final ?? ''
  const itemContainer = document.getElementById('market-items')
  const itemGroups = new Map()
  for (const item of list.items || []) {
    const product = _marketProducts.find(row => row.id === item.produto_id)
    const category = product?.categoria || 'Compras pontuais'
    if (!itemGroups.has(category)) itemGroups.set(category, [])
    itemGroups.get(category).push({ item, product })
  }
  itemContainer.innerHTML = itemGroups.size ? [...itemGroups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR'))
    .map(([category, rows]) => `<section class="market-category-group"><header><h4>${_marketEscape(category)}</h4><span>${rows.length} ${rows.length === 1 ? 'item' : 'itens'}</span></header>${rows.map(({ item, product }) => {
      const quantity = Number(item.quantidade) || 0
      const price = Number(item.preco_unitario) || 0
      const unit = item.unidade || 'un'
      const itemName = product ? _marketPurchaseName(product) : item.nome
      const stock = product?.estoque_conferido ? `${Number(product.estoque_atual) || 0} ${_marketEscape(product.unidade)}` : 'Ainda não conferido'
      const stockEditor = product ? `<details class="market-item-stock-editor"><summary>Estoque: ${stock}</summary><div><label>Quantidade atual (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" value="${product.estoque_conferido ? Number(product.estoque_atual) || 0 : ''}" placeholder="Informe o que tem" data-market-stock-input="${_marketEscape(product.id)}"></label><button type="button" onclick="updateMarketStockFromList('${_marketEscape(product.id)}')">Salvar estoque</button></div></details>` : ''
      return `<article class="market-item ${item.comprado ? 'is-bought' : ''}"><input class="market-item-check" type="checkbox" data-market-bought="${_marketEscape(item.id)}" ${item.comprado ? 'checked' : ''} aria-label="Marcar ${_marketEscape(itemName)} como comprado"><div class="market-item-main"><strong class="market-item-name">${_marketEscape(itemName)}</strong><span>${item.preco_unitario == null ? 'Sem preço' : `${_marketMoney(quantity * price)} estimado`}</span>${stockEditor}</div><label class="market-item-number">Comprar (${_marketEscape(unit)})<input type="number" min="0.001" step="0.001" data-market-item-field="quantidade" data-market-item="${_marketEscape(item.id)}" value="${quantity}"></label><label class="market-item-number">R$ / ${_marketEscape(unit)}<input type="number" min="0" step="0.01" inputmode="decimal" data-market-item-field="preco_unitario" data-market-item="${_marketEscape(item.id)}" value="${item.preco_unitario ?? ''}"></label><button type="button" class="market-item-remove" aria-label="Remover ${_marketEscape(itemName)}" onclick="removeMarketItemFromPage('${_marketEscape(item.id)}')">&#215;</button></article>`
    }).join('')}</section>`).join('') : '<div class="market-empty market-empty-list"><h3>A lista ainda est&#225; vazia</h3><p>Escolha as semanas e gere a lista necess&#225;ria.</p></div>'
  _marketRenderTotals()
}

function renderMarketMenu() {
  const container = document.getElementById('market-menu-groups')
  const picker = document.getElementById('market-menu-add-product')
  if (!container || !picker) return
  const openMeals = new Set([...container.querySelectorAll('.market-menu-group[open]')].map(group => group.dataset.meal))
  for (const product of _marketProducts) {
    _marketMenuDraft[product.id] ||= {
      eu: { consumo_diario: Number(product.consumo_diario) || 0, refeicao: product.refeicao || '', base_peso: product.base_peso || 'cru' },
      leticia: { consumo_diario: Number(product.consumo_leticia) || 0, refeicao: product.refeicao_leticia || '', base_peso: product.base_peso_leticia || 'cru' },
    }
  }
  const selected = picker.value
  const available = _marketProducts.filter(product => !_marketMenuDraft[product.id]?.[_marketMenuPerson]?.refeicao)
  picker.innerHTML = '<option value="">Escolha um produto...</option>' + available.map(product => `<option value="${_marketEscape(product.id)}">${_marketEscape(product.nome)} · ${_marketEscape(_marketMenuDisplayUnit(product))}</option>`).join('')
  picker.value = available.some(product => product.id === selected) ? selected : ''
  const groups = new Map()
  for (const product of _marketProducts) {
    const draft = _marketMenuDraft[product.id]?.[_marketMenuPerson]
    if (!draft?.refeicao) continue
    if (!groups.has(draft.refeicao)) groups.set(draft.refeicao, [])
    groups.get(draft.refeicao).push({ product, draft })
  }
  const meals = [...groups.entries()].sort(([a], [b]) => _marketMeals.indexOf(a) - _marketMeals.indexOf(b))
  const overview = document.getElementById('market-menu-overview')
  if (overview) overview.innerHTML = meals.map(([meal, rows]) => `<button type="button" onclick="openMarketMeal('market-meal-${_marketEscape(meal.replace(/\s+/g, '-').toLowerCase())}')" class="market-menu-chip"><span>${_marketEscape(meal)}</span><small>${rows.length} ${rows.length === 1 ? 'item' : 'itens'}</small></button>`).join('')
  container.innerHTML = meals.length ? meals.map(([meal, rows], index) => {
    const anchor = `market-meal-${meal.replace(/\s+/g, '-').toLowerCase()}`
    return `<details class="market-menu-group" data-meal="${_marketEscape(meal)}" id="${_marketEscape(anchor)}" ${openMeals.has(meal) || (!openMeals.size || index === 0) ? 'open' : ''}><summary><span class="market-menu-meal-icon">${_marketMealIcon(meal)}</span><span class="market-menu-meal-title"><strong>${_marketEscape(meal)}</strong><small>${rows.length} ${rows.length === 1 ? 'alimento' : 'alimentos'}</small></span><span class="market-menu-chevron"></span></summary><div class="market-menu-rows">${rows.map(({ product, draft }) => {
      const display = _marketMenuDisplayValue(product, draft.consumo_diario)
      const hasYield = Number(product.fator_preparo) !== 1
      const basePeso = draft.base_peso || 'cru'
      const amountLabel = hasYield ? `Peso ${basePeso}` : 'Quantidade diária'
      const basePicker = hasYield ? `<select class="market-menu-weight-mode" aria-label="Informar peso cru ou cozido" data-market-menu-base="${_marketEscape(product.id)}"><option value="cru" ${basePeso === 'cru' ? 'selected' : ''}>Cru</option><option value="cozido" ${basePeso === 'cozido' ? 'selected' : ''}>Cozido</option></select>` : ''
      const hint = hasYield ? (basePeso === 'cozido' ? 'Lista converte para peso cru de compra' : 'Peso cru já pronto para compra') : 'Consumo diário'
      return `<article class="market-menu-row"><div class="market-menu-food-icon">${_marketProductIcon(product)}</div><div class="market-menu-food"><strong>${_marketEscape(_marketMenuProductName(product))}</strong><small>${hint}</small><button type="button" class="market-menu-remove" aria-label="Remover ${_marketEscape(_marketMenuProductName(product))} do cardápio" title="Remover do cardápio" onclick="removeMarketMenuProduct('${_marketEscape(product.id)}')">&#128465;</button></div><label class="market-menu-quantity"><span>${amountLabel}</span><span class="market-menu-input-wrap"><input type="number" min="0" step="${display.step}" value="${display.value}" data-market-menu-consumo="${_marketEscape(product.id)}"><em>${_marketEscape(display.unit)}</em></span>${basePicker}</label><details class="market-menu-row-options"><summary aria-label="Opções de alimento">•••</summary><div><label>Refeição<select data-market-menu-meal="${_marketEscape(product.id)}">${_marketMeals.map(option => `<option value="${_marketEscape(option)}" ${option === meal ? 'selected' : ''}>${_marketEscape(option)}</option>`).join('')}</select></label></div></details></article>`
    }).join('')}<button type="button" class="market-meal-add" onclick="addMarketFoodToMeal('${_marketEscape(meal)}')">+ Adicionar alimento</button></div></details>`
  }).join('') : '<div class="market-menu-empty"><span>+</span><h3>Seu cardápio começa aqui</h3><p>Adicione os alimentos que fazem parte da rotina. Você pode ajustar as porções e mover itens entre refeições.</p></div>'
  renderMarketPantry()
  const dirty = _marketProducts.some(product => {
    return Object.entries({ eu: ['consumo_diario', 'refeicao', 'base_peso'], leticia: ['consumo_leticia', 'refeicao_leticia', 'base_peso_leticia'] }).some(([person, [consumptionField, mealField, weightField]]) => {
      const personDraft = _marketMenuDraft[product.id]?.[person] || { consumo_diario: 0, refeicao: '' }
      return Number(personDraft.consumo_diario) !== (Number(product[consumptionField]) || 0) || (personDraft.refeicao || '') !== (product[mealField] || '') || (personDraft.base_peso || 'cru') !== (product[weightField] || 'cru')
    })
  })
  document.getElementById('market-menu-confirm').disabled = !dirty
  document.getElementById('market-menu-status').textContent = dirty ? 'Alterações pendentes' : 'Cardápio confirmado'
  document.querySelectorAll('[data-market-menu-person]').forEach(button => {
    const active = button.dataset.marketMenuPerson === _marketMenuPerson
    button.classList.toggle('active', active)
    button.setAttribute('aria-pressed', String(active))
  })
}

function addMarketFoodToMeal(meal) {
  const mealPicker = document.getElementById('market-menu-add-meal')
  const productPicker = document.getElementById('market-menu-add-product')
  if (mealPicker) mealPicker.value = meal
  productPicker?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  productPicker?.focus({ preventScroll: true })
}
function switchMarketMenuPerson(person) {
  _marketMenuPerson = person === 'leticia' ? 'leticia' : 'eu'
  renderMarketMenu()
}

async function removeMarketMenuProduct(productId) {
  const product = _marketProducts.find(row => row.id === productId)
  const draft = _marketMenuDraft[productId]?.[_marketMenuPerson]
  if (!product || !draft) return
  try {
    const isOwner = _marketMenuPerson === 'eu'
    const consumptionField = isOwner ? 'consumo_diario' : 'consumo_leticia'
    const mealField = isOwner ? 'refeicao' : 'refeicao_leticia'
    const otherPerson = isOwner ? _marketMenuDraft[productId]?.leticia : _marketMenuDraft[productId]?.eu
    const stillUsed = !!otherPerson?.refeicao || Number(otherPerson?.consumo_diario) > 0 || _marketHasScheduledRecipe(product)
    const payload = { [consumptionField]: 0, [mealField]: null, grupo_mercado: stillUsed ? 'cardapio' : 'bolsao' }
    await updateMarketProduct(productId, payload)
    Object.assign(product, payload)
    draft.refeicao = ''
    draft.consumo_diario = 0
    if (!stillUsed) {
      const list = _marketCurrent()
      const item = list?.items.find(row => row.produto_id === productId)
      if (item) {
        await deleteMarketItem(item.id)
        list.items = list.items.filter(row => row.id !== item.id)
      }
    } else if (_marketCurrent()?.items?.some(row => row.produto_id === productId)) {
      await recalculateMarketList()
    }
    renderMarketMenu()
    renderMarketProducts()
    _marketRender()
    _marketFeedback('Item removido do seu cardápio e salvo.')
  } catch (error) {
    console.error('Erro ao remover item do cardápio:', error)
    _marketFeedback('Não foi possível remover o item. Tente novamente.', true)
  }
}

function renderMarketPantry() {
  const container = document.getElementById('market-menu-pantry-items')
  if (!container) return
  const products = _marketProducts.filter(product => _marketProductGroup(product) === 'temperos')
  const stocked = products.filter(product => product.estoque_conferido && Number(product.estoque_atual) > 0).length
  const count = document.getElementById('market-menu-pantry-count')
  if (count) count.textContent = `${stocked} de ${products.length} disponíveis`
  container.innerHTML = products.length ? products.map(product => {
    const available = product.estoque_conferido && Number(product.estoque_atual) > 0
    return `<label class="market-pantry-item ${available ? 'is-available' : 'needs-buy'}"><input type="checkbox" data-market-pantry-id="${_marketEscape(product.id)}" ${available ? 'checked' : ''}><span class="market-pantry-check">${available ? '✓' : '+'}</span><span class="market-pantry-name"><strong>${_marketEscape(product.nome)}</strong><small>${available ? 'Tenho em casa' : 'Adicionar à próxima compra'}</small></span><span class="market-pantry-state">${available ? 'Tenho' : 'Comprar'}</span></label>`
  }).join('') : '<p class="market-menu-pantry-empty">Nenhum produto na categoria Temperos.</p>'
}

function _marketRecipeScale(product) {
  return product?.unidade === 'kg' || product?.unidade === 'L' ? 1000 : 1
}

function renderMarketPreparations() {
  const container = document.getElementById('market-recipes-list')
  if (!container) return
  container.innerHTML = _marketPreparations.length ? _marketPreparations.map(recipe => {
    const ingredientIds = new Set((recipe.ingredientes || []).map(item => item.produto_id))
    const available = _marketProducts.filter(product => !ingredientIds.has(product.id))
    return `<article class="market-recipe-card"><header><div><h4>${_marketEscape(recipe.nome)}</h4><small>${recipe.ingredientes.length} itens cadastrados</small></div><label>Preparo por semana<input type="number" min="0" step="0.5" value="${Number(recipe.vezes_semana) || 0}" data-market-recipe-times="${_marketEscape(recipe.id)}"></label><button type="button" class="market-recipe-delete" onclick="deleteMarketRecipeFromPage('${_marketEscape(recipe.id)}')" aria-label="Excluir preparo">×</button></header><div class="market-recipe-ingredients">${recipe.ingredientes.length ? recipe.ingredientes.map(ingredient => {
      const product = _marketProducts.find(row => row.id === ingredient.produto_id)
      if (!product) return ''
      const scale = _marketRecipeScale(product)
      const unit = _marketMenuDisplayUnit(product)
      return `<div class="market-recipe-ingredient"><strong>${_marketEscape(_marketMenuProductName(product))}</strong><label>Por semana<span class="market-menu-input-wrap"><input type="number" min="0.001" step="${scale === 1000 ? '1' : '0.1'}" value="${Number((Number(ingredient.quantidade) * scale).toFixed(3))}" data-market-recipe-quantity="${_marketEscape(ingredient.id)}" data-scale="${scale}"><em>${_marketEscape(unit)}</em></span></label><label>Peso<select data-market-recipe-type="${_marketEscape(ingredient.id)}"><option value="cru" ${ingredient.tipo_peso === 'cru' ? 'selected' : ''}>Cru</option><option value="cozido" ${ingredient.tipo_peso === 'cozido' ? 'selected' : ''}>Cozido</option></select></label><button type="button" aria-label="Remover ingrediente" onclick="removeMarketRecipeIngredient('${_marketEscape(ingredient.id)}')">×</button></div>`
    }).join('') : '<p class="market-recipe-empty">Adicione aqui itens usados nos preparos da semana.</p>'}</div><form class="market-recipe-add-ingredient" onsubmit="addMarketRecipeIngredient(event,'${_marketEscape(recipe.id)}')"><select data-market-recipe-add-product="${_marketEscape(recipe.id)}" aria-label="Escolher ingrediente"><option value="">Adicionar ingrediente...</option>${available.map(product => `<option value="${_marketEscape(product.id)}">${_marketEscape(_marketMenuProductName(product))} · ${_marketEscape(_marketMenuDisplayUnit(product))}</option>`).join('')}</select><input type="number" min="0.001" step="0.001" value="100" data-market-recipe-add-quantity="${_marketEscape(recipe.id)}" aria-label="Quantidade por semana"><select data-market-recipe-add-type="${_marketEscape(recipe.id)}" aria-label="Peso cru ou cozido"><option value="cru">Cru</option><option value="cozido">Cozido</option></select><button type="submit">Incluir</button></form></article>`
  }).join('') : '<div class="market-menu-empty"><h3>Nenhum preparo definido</h3><p>Cadastre uma receita e informe os ingredientes por panela ou por preparo. Ela só entra na lista quando indicar quantas vezes fará por semana.</p></div>'
}

async function createMarketRecipeFromPage(event) {
  event.preventDefault()
  const nameInput = document.getElementById('market-recipe-name')
  const timesInput = document.getElementById('market-recipe-times')
  try {
    const recipe = await createMarketPreparation({ nome: nameInput.value.trim(), vezes_semana: Math.max(0, Number(timesInput.value) || 0) })
    _marketPreparations.push(recipe)
    event.target.reset()
    timesInput.value = '0'
    renderMarketPreparations()
    _marketFeedback('Preparo criado. Adicione os ingredientes e os pesos por panela.')
  } catch (error) {
    console.error('Erro ao criar preparo:', error)
    _marketFeedback('Não foi possível criar o preparo. Confira a migração do banco.', true)
  }
}

async function addMarketRecipeIngredient(event, preparationId) {
  event.preventDefault()
  const recipe = _marketPreparations.find(row => row.id === preparationId)
  const productId = event.target.querySelector(`[data-market-recipe-add-product="${preparationId}"]`)?.value
  const product = _marketProducts.find(row => row.id === productId)
  if (!recipe || !product) return
  const scale = _marketRecipeScale(product)
  const quantity = Number(event.target.querySelector(`[data-market-recipe-add-quantity="${preparationId}"]`)?.value) || 0
  const tipo_peso = event.target.querySelector(`[data-market-recipe-add-type="${preparationId}"]`)?.value || 'cru'
  try {
    const ingredient = await createMarketRecipeIngredient({ preparo_id: recipe.id, produto_id: product.id, quantidade: quantity / scale, tipo_peso, ordem: recipe.ingredientes.length })
    recipe.ingredientes.push(ingredient)
    renderMarketPreparations()
    renderMarketProducts()
    if (_marketCurrent()?.items?.length) await recalculateMarketList()
    _marketFeedback(`${_marketMenuProductName(product)} adicionado ao preparo.`)
  } catch (error) {
    console.error('Erro ao adicionar ingrediente do preparo:', error)
    _marketFeedback('Não foi possível adicionar esse ingrediente.', true)
  }
}

async function removeMarketRecipeIngredient(ingredientId) {
  try {
    await deleteMarketRecipeIngredient(ingredientId)
    _marketPreparations.forEach(recipe => { recipe.ingredientes = recipe.ingredientes.filter(item => item.id !== ingredientId) })
    renderMarketPreparations()
    renderMarketProducts()
    if (_marketCurrent()?.items?.length) await recalculateMarketList()
  } catch (error) {
    console.error('Erro ao remover ingrediente:', error)
    _marketFeedback('Não foi possível remover o ingrediente.', true)
  }
}

async function deleteMarketRecipeFromPage(recipeId) {
  try {
    await deleteMarketPreparation(recipeId)
    _marketPreparations = _marketPreparations.filter(recipe => recipe.id !== recipeId)
    renderMarketPreparations()
    renderMarketProducts()
    if (_marketCurrent()?.items?.length) await recalculateMarketList()
  } catch (error) {
    console.error('Erro ao remover preparo:', error)
    _marketFeedback('Não foi possível excluir o preparo.', true)
  }
}

function _marketRecipeNeed(product, days) {
  return _marketPreparations.reduce((total, recipe) => {
    if (!recipe.ativo || Number(recipe.vezes_semana) <= 0) return total
    const times = Number(recipe.vezes_semana) * days / 7
    return total + recipe.ingredientes.filter(item => item.produto_id === product.id).reduce((sum, ingredient) => {
      const quantity = Number(ingredient.quantidade) || 0
      const factor = ingredient.tipo_peso === 'cozido' ? Math.max(Number(product.fator_preparo) || 1, 0.001) : 1
      return sum + quantity * times / factor
    }, 0)
  }, 0)
}

function _marketHasScheduledRecipe(product) {
  return _marketRecipeNeed(product, 7) > 0
}

function _marketIsPlannedProduct(product) {
  return _marketProductGroup(product) !== 'bolsao' || _marketHasScheduledRecipe(product)
}

function openMarketMeal(id) {
  const section = document.getElementById(id)
  if (!section) return
  section.open = true
  section.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function _marketMenuDisplayUnit(product) {
  return product.unidade === 'kg' ? 'g' : product.unidade === 'L' ? 'ml' : product.unidade
}

function _marketMenuProductName(product) {
  const name = product.nome || ''
  if (/^Arroz cru \(/i.test(name)) return 'Arroz'
  if (/^Feijão seco \(/i.test(name)) return 'Feijão'
  if (/^Peito de frango \(/i.test(name)) return 'Peito de frango'
  if (/^Frango desfiado \(/i.test(name)) return 'Frango desfiado'
  if (name === 'Vegetais cozidos') return 'Vegetais'
  return name
}

function _marketPurchaseName(product) {
  const name = product.nome || ''
  if (/^Arroz cru \(/i.test(name)) return 'Arroz cru'
  if (/^Feijão seco \(/i.test(name)) return 'Feijão seco'
  if (/^Peito de frango \(/i.test(name)) return 'Peito de frango'
  if (/^Frango desfiado \(/i.test(name)) return 'Frango desfiado'
  if (name === 'Vegetais cozidos') return 'Vegetais (peso cru)'
  return name
}

function _marketMenuDisplayValue(product, value) {
  const scale = product.unidade === 'kg' || product.unidade === 'L' ? 1000 : 1
  const display = Number(value || 0) * scale
  return { value: Number(display.toFixed(3)), unit: _marketMenuDisplayUnit(product), step: scale === 1000 ? '1' : '0.1', scale }
}

function _marketMealIcon(meal) {
  return ({ 'Café da manhã': '☀', Almoço: '◉', 'Lanche da tarde': '◒', Jantar: '☾' })[meal] || '•'
}

function _marketProductIcon(product) {
  const name = product.nome.toLowerCase()
  if (/leite|iogurte|danone|queijo|requeij/.test(name)) return '◌'
  if (/frango|carne|lombo|ovo|whey/.test(name)) return '◆'
  if (/banana|abacaxi|melão|tomate|alface|vegetais|cenoura|repolho/.test(name)) return '✳'
  if (/arroz|feijão|aveia|granola|chia|tapioca|pão|milho/.test(name)) return '▦'
  return '•'
}

function addMarketMenuProduct() {
  const picker = document.getElementById('market-menu-add-product')
  const product = _marketProducts.find(row => row.id === picker?.value)
  if (!product) return
  _marketMenuDraft[product.id] ||= {}
  _marketMenuDraft[product.id][_marketMenuPerson] = {
    consumo_diario: Number(_marketMenuDraft[product.id][_marketMenuPerson]?.consumo_diario ?? (_marketMenuPerson === 'leticia' ? product.consumo_leticia : product.consumo_diario)) || 0,
    refeicao: document.getElementById('market-menu-add-meal')?.value || 'Café da manhã',
    base_peso: _marketMenuDraft[product.id][_marketMenuPerson]?.base_peso || (_marketMenuPerson === 'leticia' ? product.base_peso_leticia : product.base_peso) || 'cru',
  }
  renderMarketMenu()
}

async function confirmMarketMenu() {
  const button = document.getElementById('market-menu-confirm')
  button.disabled = true
  try {
    const changed = _marketProducts.filter(product => {
      const draft = _marketMenuDraft[product.id] || {}
      return ['eu', 'leticia'].some(person => {
        const values = draft[person] || { consumo_diario: 0, refeicao: '' }
        const consumptionField = person === 'eu' ? 'consumo_diario' : 'consumo_leticia'
        const mealField = person === 'eu' ? 'refeicao' : 'refeicao_leticia'
        const weightField = person === 'eu' ? 'base_peso' : 'base_peso_leticia'
      return Number(values.consumo_diario) !== (Number(product[consumptionField]) || 0) || (values.refeicao || '') !== (product[mealField] || '') || (values.base_peso || 'cru') !== (product[weightField] || 'cru')
      })
    })
    for (const product of changed) {
      const draft = _marketMenuDraft[product.id] || {}
      const eu = draft.eu || { consumo_diario: 0, refeicao: '' }
      const leticia = draft.leticia || { consumo_diario: 0, refeicao: '' }
      const hasMenuAssignment = !!(eu.refeicao || leticia.refeicao || Number(eu.consumo_diario) > 0 || Number(leticia.consumo_diario) > 0)
      const grupo_mercado = hasMenuAssignment ? 'cardapio' : product.grupo_mercado === 'cardapio' ? 'bolsao' : product.grupo_mercado || 'bolsao'
      const payload = { consumo_diario: Math.max(0, Number(eu.consumo_diario) || 0), refeicao: eu.refeicao || null, base_peso: eu.base_peso || 'cru', consumo_leticia: Math.max(0, Number(leticia.consumo_diario) || 0), refeicao_leticia: leticia.refeicao || null, base_peso_leticia: leticia.base_peso || 'cru', grupo_mercado }
      await updateMarketProduct(product.id, payload)
      Object.assign(product, payload)
    }
    _marketMenuDraft = Object.fromEntries(_marketProducts.map(product => [product.id, {
      eu: { consumo_diario: Number(product.consumo_diario) || 0, refeicao: product.refeicao || '', base_peso: product.base_peso || 'cru' },
      leticia: { consumo_diario: Number(product.consumo_leticia) || 0, refeicao: product.refeicao_leticia || '', base_peso: product.base_peso_leticia || 'cru' },
    }]))
    renderMarketProducts()
    renderMarketMenu()
    const list = _marketCurrent()
    if (list?.items?.some(item => item.produto_id)) await recalculateMarketList()
    _marketFeedback('Cardápio salvo; consumo e cálculo das compras atualizados.')
  } catch (error) {
    console.error('Erro ao confirmar cardápio:', error)
    renderMarketMenu()
    _marketFeedback('Não foi possível salvar o cardápio. Confira se a migração foi aplicada.', true)
  }
}

function _marketRenderTotals() {
  const list = _marketCurrent()
  const el = document.getElementById('market-totals')
  if (!list || !el) return
  const items = list.items || []
  const estimated = items.reduce((sum, item) => sum + (Number(item.quantidade) || 0) * (Number(item.preco_unitario) || 0), 0)
  const unpriced = items.filter(item => item.preco_unitario == null).length
  const bought = items.filter(item => item.comprado).length
  const budget = Number(list.orcamento) || 0
  const actual = list.gasto_final == null ? null : Number(list.gasto_final)
  const compareValue = actual == null ? estimated : actual
  const remaining = budget ? budget - compareValue : null
  el.innerHTML = `<div><span>Total estimado</span><strong>${_marketMoney(estimated)}</strong>${unpriced ? `<small>${unpriced} item(ns) sem preço</small>` : ''}</div><div><span>Itens marcados</span><strong>${bought} / ${items.length}</strong></div>${budget ? `<div class="${remaining < 0 ? 'is-over-budget' : ''}"><span>${actual == null ? 'Restante do orçamento' : 'Saldo do orçamento'}</span><strong>${_marketMoney(remaining)}</strong></div>` : ''}${actual != null ? `<div><span>Gasto final</span><strong>${_marketMoney(actual)}</strong></div>` : ''}`
}

function _marketBaseNeed(product, days) {
  const yieldFactor = Number(product.fator_preparo) || 1
  const ownerAmount = (Number(product.consumo_diario) || 0) / (product.base_peso === 'cozido' ? yieldFactor : 1)
  const leticiaAmount = (Number(product.consumo_leticia) || 0) / (product.base_peso_leticia === 'cozido' ? yieldFactor : 1)
  return (ownerAmount + leticiaAmount) * days
}

function _marketNeedsRestock(product, days = 7) {
  if (!product.estoque_conferido) return false
  const stock = Number(product.estoque_atual) || 0
  return _marketBaseNeed(product, days) + _marketRecipeNeed(product, days) > stock || (Number(product.estoque_minimo) > 0 && stock < Number(product.estoque_minimo))
}

function _marketProductGroup(product) {
  const saved = product.grupo_mercado
  if (saved && ['temperos', 'higiene', 'limpeza'].includes(saved)) return saved
  if (Number(product.consumo_diario) > 0 || Number(product.consumo_leticia) > 0 || product.refeicao || product.refeicao_leticia || _marketHasScheduledRecipe(product)) return 'cardapio'
  const category = (product.categoria || '').toLocaleLowerCase('pt-BR')
  if (category.includes('tempero')) return 'temperos'
  if (category.includes('higiene')) return 'higiene'
  if (category.includes('limpeza')) return 'limpeza'
  return saved || 'bolsao'
}

const _marketProductGroupLabels = { cardapio: 'Cardápio', temperos: 'Temperos', higiene: 'Higiene', limpeza: 'Limpeza', bolsao: 'Bolsão de produtos' }

function _marketGroupEditor(product) {
  const current = product.grupo_mercado || 'bolsao'
  return `<label>Grupo da casa<select data-market-product-field="grupo_mercado" data-market-product="${_marketEscape(product.id)}">${Object.entries(_marketProductGroupLabels).map(([value, label]) => `<option value="${value}" ${current === value ? 'selected' : ''}>${label}</option>`).join('')}</select></label>`
}

function renderMarketProducts() {
  const el = document.getElementById('market-products')
  const empty = document.getElementById('market-products-empty')
  const filter = document.getElementById('market-stock-filter')?.value || 'all'
  if (!el || !empty) return
  const days = Number(_marketCurrent()?.dias_planejados) || 7
  const low = product => _marketNeedsRestock(product, days)
  const householdProducts = _marketProducts.filter(product => !['cardapio', 'temperos'].includes(_marketProductGroup(product)))
  const products = householdProducts.filter(product => {
    if (filter === 'low') return low(product)
    if (filter === 'essential') return product.essencial
    if (filter === 'occasional') return !product.essencial
    return true
  })
  const lowCount = householdProducts.filter(low).length
  const uncheckedCount = householdProducts.filter(product => !product.estoque_conferido).length
  const essentials = householdProducts.filter(product => product.essencial).length
  document.getElementById('market-stock-summary').innerHTML = `<span>${householdProducts.length} produtos</span><span>${essentials} essenciais</span><span>${uncheckedCount} a conferir</span><span class="${lowCount ? 'has-low-stock' : ''}">${lowCount} para repor</span>`
  document.getElementById('market-stock-count').textContent = `${products.length} exibidos`
  empty.hidden = householdProducts.length > 0
  const groups = new Map()
  for (const product of products) {
    const group = _marketProductGroup(product)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(product)
  }
  const groupOrder = ['cardapio', 'temperos', 'higiene', 'limpeza', 'bolsao']
  el.innerHTML = products.length ? [...groups.entries()].sort(([a], [b]) => groupOrder.indexOf(a) - groupOrder.indexOf(b)).map(([group, rows]) => `<details class="market-category-group market-stock-category market-stock-house-group"><summary><span>${_marketProductGroupLabels[group]}</span><small>${group === 'bolsao' ? 'Não entra na lista sem escolher' : 'Entra no planejamento da compra'}</small><b>${rows.length}</b></summary><div class="market-stock-products">${rows.map(product => `<article class="market-stock-row ${low(product) ? 'is-low' : ''}"><div class="market-stock-product"><strong>${_marketEscape(_marketMenuProductName(product))}</strong><span>${product.essencial ? 'Essencial' : 'Ocasional'} &#183; categoria: ${_marketEscape(product.categoria || 'Sem categoria')} &#183; casa: ${(Number(product.consumo_diario) || 0) + (Number(product.consumo_leticia) || 0)} ${_marketEscape(product.unidade)}/dia &#183; compra: ${_marketEscape(product.unidade_compra || product.unidade)}${Number(product.quantidade_embalagem) > 1 ? ` (${Number(product.quantidade_embalagem)} ${_marketEscape(product.unidade)})` : ''} &#183; ${product.preco_medio == null ? 'pre&#231;o a informar' : `${_marketMoney(product.preco_medio)} / ${_marketEscape(product.unidade_compra || product.unidade)}`}</span></div><label>Meu uso/dia (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" value="${Number(product.consumo_diario) || 0}" data-market-product-field="consumo_diario" data-market-product="${_marketEscape(product.id)}"></label><label>Estoque (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" value="${product.estoque_conferido ? Number(product.estoque_atual) || 0 : ''}" placeholder="Conferir" data-market-product-field="estoque_atual" data-market-product="${_marketEscape(product.id)}"></label><span class="market-stock-status ${low(product) ? 'is-low' : ''}">${!product.estoque_conferido ? 'A conferir' : low(product) ? 'Repor' : 'Suficiente'}</span><div class="market-stock-actions"><button type="button" class="market-stock-add" onclick="addMarketProductToList('${_marketEscape(product.id)}')">Adicionar</button><button type="button" class="market-product-archive" onclick="archiveMarketProduct('${_marketEscape(product.id)}')">Arquivar</button></div><details class="market-product-config"><summary>Configurar compra e rendimento</summary>${_marketGroupEditor(product)}<label>Rendimento cozido/cru<input type="number" min="0.01" step="0.01" value="${Number(product.fator_preparo) || 1}" data-market-product-field="fator_preparo" data-market-product="${_marketEscape(product.id)}"></label><label>Unidade comprada<input value="${_marketEscape(product.unidade_compra || product.unidade)}" data-market-product-field="unidade_compra" data-market-product="${_marketEscape(product.id)}"></label><label>Conte&#250;do (unidade base)<input type="number" min="0.001" step="0.001" value="${Number(product.quantidade_embalagem) || 1}" data-market-product-field="quantidade_embalagem" data-market-product="${_marketEscape(product.id)}"></label><label>Pre&#231;o de refer&#234;ncia (R$)<input type="number" min="0" step="0.01" value="${product.preco_medio ?? ''}" placeholder="A informar" data-market-product-field="preco_medio" data-market-product="${_marketEscape(product.id)}"></label><label><input type="checkbox" ${product.compra_fracionada ? 'checked' : ''} data-market-product-field="compra_fracionada" data-market-product="${_marketEscape(product.id)}"> Compra fracionada</label><label>Estoque m&#237;nimo (${_marketEscape(product.unidade)})<input type="number" min="0" step="0.001" value="${Number(product.estoque_minimo) || 0}" data-market-product-field="estoque_minimo" data-market-product="${_marketEscape(product.id)}"></label></details></article>`).join('')}</div></details>`).join('') : '<p class="market-no-items">Nenhum produto nesta visualiza&#231;&#227;o.</p>' 
}

function switchMarketTab(tab) {
  _marketView = tab
  document.querySelectorAll('[data-market-tab]').forEach(button => {
    const active = button.dataset.marketTab === tab
    button.classList.toggle('active', active)
    button.setAttribute('aria-selected', String(active))
  })
  document.querySelectorAll('.market-panel').forEach(panel => panel.classList.toggle('active', panel.id === `market-panel-${tab}`))
}

function toggleMarketLooseItem() {
  const select = document.getElementById('market-add-product')
  const wrapper = document.getElementById('market-loose-name-wrap')
  const unitWrapper = document.getElementById('market-loose-unit-wrap')
  const input = document.getElementById('market-item-name')
  const priceLabel = document.getElementById('market-price-label')
  if (!select || !wrapper || !unitWrapper || !input) return
  const loose = select.value === '__loose'
  wrapper.hidden = !loose
  unitWrapper.hidden = !loose
  input.required = loose
  const product = _marketProducts.find(row => row.id === select.value)
  const unit = product?.unidade_compra || document.getElementById('market-item-unit')?.value || 'un'
  const priceInput = document.getElementById('market-item-price')
  if (priceInput) priceInput.value = product?.preco_medio ?? ''
  if (priceLabel) priceLabel.textContent = `Preço por ${unit}`
}

async function _marketHandleChange(event) {
  const target = event.target
  try {
    if (target.matches('[data-market-pantry-id]')) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketPantryId)
      if (!product) return
      const available = target.checked
      const stock = available ? Math.max(Number(product.estoque_minimo) || 1, 1) : 0
      await updateMarketProduct(product.id, { estoque_atual: stock, estoque_conferido: true })
      product.estoque_atual = stock
      product.estoque_conferido = true
      renderMarketPantry()
      renderMarketProducts()
      if (_marketCurrent()?.items?.length) await recalculateMarketList()
      _marketFeedback(available ? `${product.nome}: marcado como disponível.` : `${product.nome}: incluído como faltante para a próxima lista.`)
      return
    }
    if (target.matches('[data-market-recipe-add-product]')) {
      const product = _marketProducts.find(row => row.id === target.value)
      const input = target.closest('form')?.querySelector(`[data-market-recipe-add-quantity="${target.dataset.marketRecipeAddProduct}"]`)
      if (input && product) input.value = _marketRecipeScale(product) === 1000 ? '100' : '1'
      return
    }
    if (target.matches('[data-market-recipe-times]')) {
      const recipe = _marketPreparations.find(row => row.id === target.dataset.marketRecipeTimes)
      if (!recipe) return
      recipe.vezes_semana = Math.max(0, Number(target.value) || 0)
      await updateMarketPreparation(recipe.id, { vezes_semana: recipe.vezes_semana })
      renderMarketPreparations()
      renderMarketProducts()
      if (_marketCurrent()?.items?.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-recipe-quantity]')) {
      const ingredient = _marketPreparations.flatMap(recipe => recipe.ingredientes).find(row => row.id === target.dataset.marketRecipeQuantity)
      if (!ingredient) return
      ingredient.quantidade = Math.max(0.001, Number(target.value) || 0.001) / (Number(target.dataset.scale) || 1)
      await updateMarketRecipeIngredient(ingredient.id, { quantidade: ingredient.quantidade })
      if (_marketCurrent()?.items?.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-recipe-type]')) {
      const ingredient = _marketPreparations.flatMap(recipe => recipe.ingredientes).find(row => row.id === target.dataset.marketRecipeType)
      if (!ingredient) return
      ingredient.tipo_peso = target.value
      await updateMarketRecipeIngredient(ingredient.id, { tipo_peso: ingredient.tipo_peso })
      if (_marketCurrent()?.items?.length) await recalculateMarketList()
      return
    }
    if (target.matches('[data-market-menu-consumo]')) {
      const draft = _marketMenuDraft[target.dataset.marketMenuConsumo]?.[_marketMenuPerson]
      if (!draft) return
      const product = _marketProducts.find(row => row.id === target.dataset.marketMenuConsumo)
      const scale = product?.unidade === 'kg' || product?.unidade === 'L' ? 1000 : 1
      draft.consumo_diario = Math.max(0, Number(target.value) || 0) / scale
      renderMarketMenu()
      return
    }
    if (target.matches('[data-market-menu-base]')) {
      const draft = _marketMenuDraft[target.dataset.marketMenuBase]?.[_marketMenuPerson]
      if (!draft) return
      draft.base_peso = target.value
      renderMarketMenu()
      return
    }
    if (target.matches('[data-market-menu-meal]')) {
      const draft = _marketMenuDraft[target.dataset.marketMenuMeal]?.[_marketMenuPerson]
      if (!draft) return
      draft.refeicao = target.value
      if (!target.value) draft.consumo_diario = 0
      renderMarketMenu()
      return
    }
    if (target.matches('#market-list-select')) {
      _marketActiveId = target.value || null
      _marketRender()
      return
    }
    if (target.matches('[data-market-list-field]')) {
      const list = _marketCurrent()
      if (!list) return
      const field = target.dataset.marketListField
      const numericFields = ['orcamento', 'gasto_final', 'dias_planejados']
      const value = target.value === '' && ['orcamento', 'gasto_final'].includes(field) ? null : field === 'dias_planejados' ? Math.max(1, Math.min(52, Number(target.value) || 1)) * 7 : numericFields.includes(field) ? Math.max(0, Number(target.value) || 0) : target.value
      list[field] = value
      if (field === 'nome') {
        const option = document.querySelector('#market-list-select option:checked')
        if (option) option.textContent = list.nome || 'Lista sem nome'
      }
      _marketRenderTotals()
      await updateMarketList(list.id, { [field]: value })
      if (field === 'dias_planejados') renderMarketProducts()
      return
    }
    if (target.matches('[data-market-product-field]')) {
      const product = _marketProducts.find(row => row.id === target.dataset.marketProduct)
      if (!product) return
      const field = target.dataset.marketProductField
      const numeric = ['consumo_diario', 'estoque_atual', 'estoque_minimo', 'fator_preparo', 'quantidade_embalagem', 'preco_medio']
      const value = target.type === 'checkbox' ? target.checked : numeric.includes(field) ? (target.value === '' && field === 'preco_medio' ? null : Number(target.value) || 0) : target.value.trim()
      product[field] = value
      const payload = { [field]: value }
      if (field === 'estoque_atual') {
        product.estoque_conferido = true
        payload.estoque_conferido = true
      }
      await updateMarketProduct(product.id, payload)
      if (field === 'grupo_mercado') {
        renderMarketMenu()
        renderMarketPantry()
      }
      renderMarketProducts()
      return
    }
    if (target.matches('[data-market-item-field]')) {
      const list = _marketCurrent()
      const item = list?.items.find(row => row.id === target.dataset.marketItem)
      if (!item) return
      const field = target.dataset.marketItemField
      const value = target.value === '' && field === 'preco_unitario' ? null : field === 'quantidade' ? Math.max(0.01, Number(target.value) || 1) : Number(target.value) || 0
      item[field] = value
      _marketRender()
      await updateMarketItem(item.id, { [field]: value })
      return
    }
    if (target.matches('[data-market-bought]')) {
      const item = _marketCurrent()?.items.find(row => row.id === target.dataset.marketBought)
      if (!item) return
      item.comprado = target.checked
      await updateMarketItem(item.id, { comprado: item.comprado })
      _marketRender()
    }
  } catch (error) {
    console.error('Erro ao salvar dado de mercado:', error)
    _marketFeedback('Não foi possível salvar. Tente novamente.', true)
  }
}

async function createMarketListFromPage() {
  try {
    const list = await createMarketList({ nome: `Mercado ${new Date().toLocaleDateString('pt-BR')}`, data_compra: _marketDateToday() })
    _marketLists.unshift(list)
    _marketActiveId = list.id
    _marketFeedback()
    _marketRender()
    document.querySelector('[data-market-list-field="nome"]')?.focus()
  } catch (error) {
    console.error('Erro ao criar lista de mercado:', error)
    _marketFeedback('Não foi possível criar a lista. Confira a migração do banco.', true)
  }
}

async function createMarketProductFromPage(event) {
  event.preventDefault()
  try {
    const stockInput = document.getElementById('market-product-stock').value
    const product = await createMarketProduct({
      nome: document.getElementById('market-product-name').value.trim(),
      categoria: document.getElementById('market-product-category').value.trim() || null,
      unidade: document.getElementById('market-product-unit').value,
      unidade_compra: document.getElementById('market-product-purchase-unit').value,
      quantidade_embalagem: Number(document.getElementById('market-product-pack-size').value) || 1,
      fator_preparo: Number(document.getElementById('market-product-yield').value) || 1,
      preco_medio: document.getElementById('market-product-average-price').value === '' ? null : Number(document.getElementById('market-product-average-price').value),
      compra_fracionada: document.getElementById('market-product-fractional').checked,
      essencial: document.getElementById('market-product-essential').value === 'true',
      grupo_mercado: document.getElementById('market-product-group').value,
      consumo_diario: Number(document.getElementById('market-product-daily').value) || 0,
      estoque_atual: Number(stockInput) || 0,
      estoque_conferido: stockInput !== '',
      estoque_minimo: Number(document.getElementById('market-product-min').value) || 0,
    })
    _marketProducts.push(product)
    event.target.reset()
    document.getElementById('market-product-stock').value = ''
    document.getElementById('market-product-min').value = '1'
    _marketRender()
    document.getElementById('market-product-name').focus()
  } catch (error) {
    console.error('Erro ao cadastrar produto:', error)
    _marketFeedback('Não foi possível cadastrar o produto.', true)
  }
}

async function archiveMarketProduct(id) {
  const product = _marketProducts.find(row => row.id === id)
  if (!product || !window.confirm(`Arquivar ${product.nome}? Ele continuará nas listas antigas.`)) return
  try {
    await updateMarketProduct(id, { ativo: false })
    _marketProducts = _marketProducts.filter(row => row.id !== id)
    _marketRender()
  } catch (error) {
    console.error('Erro ao arquivar produto:', error)
    _marketFeedback('Não foi possível arquivar o produto.', true)
  }
}

async function _marketEnsureList() {
  let list = _marketCurrent()
  if (list) return list
  list = await createMarketList({ nome: `Mercado ${new Date().toLocaleDateString('pt-BR')}`, data_compra: _marketDateToday() })
  _marketLists.unshift(list)
  _marketActiveId = list.id
  return list
}

async function addMarketProductToList(productId) {
  const product = _marketProducts.find(row => row.id === productId)
  if (!product) return
  try {
    const list = await _marketEnsureList()
    if (list.items.some(item => item.produto_id === product.id)) {
      _marketFeedback(`${product.nome} já está nesta lista.`)
      switchMarketTab('list')
      _marketRender()
      return
    }
    const amount = Math.max(1, _marketSuggestedQuantity(product, list))
    const item = await createMarketItem({ lista_id: list.id, produto_id: product.id, nome: _marketPurchaseName(product), unidade: product.unidade_compra || product.unidade, quantidade: amount, preco_unitario: product.preco_medio ?? null, ordem: list.items.length })
    list.items.push(item)
    switchMarketTab('list')
    _marketFeedback()
    _marketRender()
  } catch (error) {
    console.error('Erro ao adicionar produto na lista:', error)
    _marketFeedback('Não foi possível adicionar o produto à lista.', true)
  }
}

function startMarketStockReview() {
  const modal = document.getElementById('market-stock-review')
  const container = document.getElementById('market-review-items')
  if (!modal || !container) return
  const groups = new Map()
  const includedProducts = _marketProducts.filter(_marketIsPlannedProduct)
  for (const product of includedProducts) {
    const category = product.categoria || 'Sem categoria'
    if (!groups.has(category)) groups.set(category, [])
    groups.get(category).push(product)
  }
  container.innerHTML = [...groups.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([category, products], index) => `<details class="market-review-category" ${index === 0 ? 'open' : ''}><summary>${_marketEscape(category)}<span>${products.length} itens</span></summary><div>${products.map(product => {
    if (_marketProductGroup(product) === 'temperos') {
      const stockState = !product.estoque_conferido ? '' : Number(product.estoque_atual) > 0 ? 'have' : 'buy'
      return `<article class="market-review-pantry-row"><strong>${_marketEscape(product.nome)}</strong><span>Estoque fixo</span><select aria-label="Estoque de ${_marketEscape(product.nome)}" data-market-review-pantry="${_marketEscape(product.id)}" onchange="updateMarketReviewProgress()"><option value="">Selecione...</option><option value="have" ${stockState === 'have' ? 'selected' : ''}>Tenho</option><option value="buy" ${stockState === 'buy' ? 'selected' : ''}>Comprar</option></select></article>`
    }
    return `<label class="market-review-row"><input type="checkbox" data-market-review-confirm="${_marketEscape(product.id)}" onchange="updateMarketReviewProgress()"><strong>${_marketEscape(_marketPurchaseName(product))}</strong><span>${product.unidade}</span><input type="number" min="0" step="0.001" value="${product.estoque_conferido ? Number(product.estoque_atual) || 0 : ''}" placeholder="Quantidade" data-market-review-stock="${_marketEscape(product.id)}" oninput="updateMarketReviewProgress()"><small>Confirmar estoque</small></label>`
  }).join('')}</div></details>`).join('')
  modal.hidden = false
  document.body.classList.add('market-review-open')
  updateMarketReviewProgress()
  modal.querySelector('.market-review-close')?.focus()
}

function closeMarketStockReview() {
  const modal = document.getElementById('market-stock-review')
  if (modal) modal.hidden = true
  document.body.classList.remove('market-review-open')
}

function updateMarketReviewProgress() {
  const rows = [...document.querySelectorAll('[data-market-review-confirm]')]
  const pantryRows = [...document.querySelectorAll('[data-market-review-pantry]')]
  const complete = rows.filter(check => check.checked && document.querySelector(`[data-market-review-stock="${check.dataset.marketReviewConfirm}"]`)?.value !== '').length + pantryRows.filter(select => select.value !== '').length
  const button = document.getElementById('market-review-submit')
  const progress = document.getElementById('market-review-progress')
  const total = rows.length + pantryRows.length
  if (progress) progress.textContent = `${complete} de ${total} itens confirmados`
  if (button) button.disabled = complete !== total
}

async function saveMarketStockReview() {
  const checks = [...document.querySelectorAll('[data-market-review-confirm]')]
  const pantryRows = [...document.querySelectorAll('[data-market-review-pantry]')]
  if (checks.some(check => !check.checked || document.querySelector(`[data-market-review-stock="${check.dataset.marketReviewConfirm}"]`)?.value === '') || pantryRows.some(select => !select.value)) return
  const button = document.getElementById('market-review-submit')
  if (button) { button.disabled = true; button.textContent = 'Salvando estoque...' }
  try {
    for (const check of checks) {
      const product = _marketProducts.find(row => row.id === check.dataset.marketReviewConfirm)
      const input = document.querySelector(`[data-market-review-stock="${product.id}"]`)
      const estoque = Math.max(0, Number(input.value) || 0)
      await updateMarketProduct(product.id, { estoque_atual: estoque, estoque_conferido: true })
      product.estoque_atual = estoque
      product.estoque_conferido = true
    }
    for (const select of pantryRows) {
      const product = _marketProducts.find(row => row.id === select.dataset.marketReviewPantry)
      if (!product) continue
      const estoque = select.value === 'have' ? Math.max(Number(product.estoque_minimo) || 1, 1) : 0
      await updateMarketProduct(product.id, { estoque_atual: estoque, estoque_conferido: true })
      product.estoque_atual = estoque
      product.estoque_conferido = true
    }
    closeMarketStockReview()
    await generateMarketListFromStock()
  } catch (error) {
    console.error('Erro ao confirmar estoque da casa:', error)
    _marketFeedback('Não foi possível salvar todos os estoques. Confira a lista e tente novamente.', true)
  } finally {
    if (button) { button.textContent = 'Salvar estoque e gerar lista'; updateMarketReviewProgress() }
  }
}

async function generateMarketListFromStock() {
  try {
    const list = await _marketEnsureList()
    const neededProducts = _marketProducts.filter(product => {
      const hasPlannedUse = (Number(product.consumo_diario) || 0) + (Number(product.consumo_leticia) || 0) > 0
      const confirmedLow = product.estoque_conferido && Number(product.estoque_minimo) > 0 && Number(product.estoque_atual) < Number(product.estoque_minimo)
      return _marketIsPlannedProduct(product) && (hasPlannedUse || _marketHasScheduledRecipe(product) || confirmedLow)
    })
    let added = 0
    for (const product of neededProducts) {
      const amount = _marketSuggestedQuantity(product, list)
      const existing = list.items.find(item => item.produto_id === product.id)
      if (amount <= 0) {
        if (existing) {
          await deleteMarketItem(existing.id)
          list.items = list.items.filter(item => item.id !== existing.id)
        }
        continue
      }
      const purchaseName = _marketPurchaseName(product)
      if (existing) {
        existing.nome = purchaseName
        existing.quantidade = amount
        existing.unidade = product.unidade_compra || product.unidade
        existing.preco_unitario = product.preco_medio ?? null
        await updateMarketItem(existing.id, { nome: purchaseName, quantidade: amount, unidade: existing.unidade, preco_unitario: existing.preco_unitario })
      } else {
        const item = await createMarketItem({ lista_id: list.id, produto_id: product.id, nome: purchaseName, unidade: product.unidade_compra || product.unidade, quantidade: amount, preco_unitario: product.preco_medio ?? null, ordem: list.items.length })
        list.items.push(item)
        added++
      }
    }
    switchMarketTab('list')
    _marketRender()
    _marketFeedback(added ? `Lista calculada: ${added} ${added === 1 ? 'item novo' : 'itens novos'}; quantidades existentes foram atualizadas.` : 'Lista recalculada com o per\u00edodo e o estoque atual.')
  } catch (error) {
    console.error('Erro ao gerar lista de mercado:', error)
    _marketFeedback('Não foi possível gerar a lista.', true)
  }
}

async function updateMarketStockFromList(productId) {
  const product = _marketProducts.find(row => row.id === productId)
  const input = document.querySelector(`[data-market-stock-input="${productId}"]`)
  if (!product || !input || input.value === '') return
  const stock = Math.max(0, Number(input.value) || 0)
  try {
    await updateMarketProduct(product.id, { estoque_atual: stock, estoque_conferido: true })
    product.estoque_atual = stock
    product.estoque_conferido = true
    _marketRender()
    _marketFeedback(`Estoque de ${product.nome} atualizado.`)
  } catch (error) {
    console.error('Erro ao atualizar estoque pela lista:', error)
    _marketFeedback('Não foi possível salvar o estoque.', true)
  }
}

async function recalculateMarketList() {
  const list = _marketCurrent()
  if (!list) return
  try {
    const planned = _marketProducts.filter(product => _marketIsPlannedProduct(product) && ((Number(product.consumo_diario) || 0) + (Number(product.consumo_leticia) || 0) > 0 || _marketHasScheduledRecipe(product) || (product.estoque_conferido && Number(product.estoque_minimo) > 0 && Number(product.estoque_atual) < Number(product.estoque_minimo))))
    for (const product of planned) {
      const quantidade = _marketSuggestedQuantity(product, list)
      const item = list.items.find(row => row.produto_id === product.id)
      if (quantidade <= 0) {
        if (item) {
          await deleteMarketItem(item.id)
          list.items = list.items.filter(row => row.id !== item.id)
        }
        continue
      }
      const unidade = product.unidade_compra || product.unidade
      const preco_unitario = product.preco_medio ?? null
      const nome = _marketPurchaseName(product)
      if (item) {
        item.nome = nome
        item.quantidade = quantidade
        item.unidade = unidade
        item.preco_unitario = preco_unitario
        await updateMarketItem(item.id, { nome, quantidade, unidade, preco_unitario })
      } else {
        const added = await createMarketItem({ lista_id: list.id, produto_id: product.id, nome, unidade, quantidade, preco_unitario, ordem: list.items.length })
        list.items.push(added)
      }
    }
    _marketRender()
    _marketFeedback('Quantidades e estimativas recalculadas para os dias planejados.')
  } catch (error) {
    console.error('Erro ao recalcular itens de mercado:', error)
    _marketFeedback('Não foi possível recalcular a lista.', true)
  }
}

function _marketSuggestedQuantity(product, list) {
  const current = Number(product.estoque_atual) || 0
  const days = Number(list.dias_planejados) || 7
  const baseNeed = _marketBaseNeed(product, days) + _marketRecipeNeed(product, days)
  const requiredBase = product.estoque_conferido ? Math.max(0, baseNeed - current) : baseNeed
  const byMinimum = Math.max(0, (Number(product.estoque_minimo) || 0) - current)
  const needed = Math.max(requiredBase, byMinimum)
  const packSize = Math.max(Number(product.quantidade_embalagem) || 1, 0.001)
  const purchaseQty = needed / packSize
  return product.compra_fracionada ? Math.ceil(purchaseQty * 1000) / 1000 : Math.ceil(purchaseQty)
}

async function addMarketItemFromPage(event) {
  event.preventDefault()
  const list = _marketCurrent()
  const nameInput = document.getElementById('market-item-name')
  if (!list) return
  const selection = document.getElementById('market-add-product').value
  const product = _marketProducts.find(row => row.id === selection)
  const isLoose = selection === '__loose'
  if ((!product && !isLoose) || (isLoose && !nameInput.value.trim())) return
  const priceInput = document.getElementById('market-item-price').value
  try {
    const item = await createMarketItem({
      lista_id: list.id,
      produto_id: product?.id || null,
      nome: product ? _marketPurchaseName(product) : nameInput.value.trim(),
      unidade: product ? (product.unidade_compra || product.unidade) : document.getElementById('market-item-unit').value || 'un',
      quantidade: Number(document.getElementById('market-item-quantity').value) || 1,
      preco_unitario: priceInput === '' ? (product?.preco_medio ?? null) : Number(priceInput),
      ordem: list.items.length,
    })
    list.items.push(item)
    event.target.reset()
    document.getElementById('market-item-quantity').value = '1'
    document.getElementById('market-add-product').value = ''
    toggleMarketLooseItem()
    _marketRender()
    nameInput.focus()
  } catch (error) {
    console.error('Erro ao criar item de mercado:', error)
    _marketFeedback('Não foi possível adicionar o item.', true)
  }
}

async function removeMarketItemFromPage(id) {
  try {
    await deleteMarketItem(id)
    const list = _marketCurrent()
    if (list) list.items = list.items.filter(item => item.id !== id)
    _marketRender()
  } catch (error) {
    console.error('Erro ao remover item de mercado:', error)
    _marketFeedback('Não foi possível remover o item.', true)
  }
}

async function deleteMarketListFromPage() {
  const list = _marketCurrent()
  if (!list || !window.confirm('Excluir esta lista e todos os itens?')) return
  try {
    await deleteMarketList(list.id)
    _marketLists = _marketLists.filter(row => row.id !== list.id)
    _marketActiveId = _marketLists[0]?.id || null
    _marketRender()
  } catch (error) {
    console.error('Erro ao excluir lista de mercado:', error)
    _marketFeedback('Não foi possível excluir a lista.', true)
  }
}
