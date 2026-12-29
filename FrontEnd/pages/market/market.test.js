const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const source = fs.readFileSync(path.join(__dirname, 'market.js'), 'utf8')
const markup = fs.readFileSync(path.join(__dirname, 'market.html'), 'utf8')

function createMarketContext({ list, products, prices = [] }) {
  const context = vm.createContext({ console })
  vm.runInContext(source, context)
  vm.runInContext(`
    _marketLists = ${JSON.stringify([list])}
    _marketActiveId = ${JSON.stringify(list.id)}
    _marketProducts = ${JSON.stringify(products)}
    _marketPriceHistory = ${JSON.stringify(prices)}
  `, context)
  return context
}

test('exposes Home, Menu and Catalog tabs with product details', () => {
  assert.match(markup, /data-market-tab="home"/)
  assert.match(markup, /data-market-tab="menu"/)
  assert.match(markup, /data-market-tab="catalog"/)
  assert.doesNotMatch(markup, /data-market-tab="(?:stock|purchases)"/)
  assert.match(markup, /id="market-catalog-table"/)
  assert.match(markup, /data-market-new-product/)
  assert.match(markup, /name="duration"/)
  assert.match(markup, /name="yield"/)
  assert.match(markup, /name="yield" type="number" min="0\.001" step="any"/)
  assert.match(markup, /name="stock"/)
  assert.match(markup, /data-market-product-advanced/)
  assert.match(markup, /market-catalog-add-dialog/)
  assert.match(markup, /data-market-close-catalog-add/)
  assert.match(markup, /name="purchaseChannel"/)
  assert.match(markup, /Loja de produtos naturais/)
  assert.match(markup, /Fator de cocção/)
  assert.match(markup, /data-market-delete-product/)
  assert.match(source, /Cadastrar \$\{itemName\} novo/)
  assert.match(source, /data-market-add-catalog-product/)
  assert.match(source, /Adicionar à lista/)
  assert.match(source, /<th scope="col">Local de compra/)
  assert.match(source, /<th scope="col">Categoria/)
  assert.match(source, /data-market-product-field="nome"/)
  assert.match(source, /data-market-product-field="estoque_atual"/)
  assert.match(source, /data-market-product-field="consumo_medio_dia"/)
  assert.match(source, /data-market-product-field="preco_medio"/)
  assert.match(source, /data-market-product-field="quantidade_embalagem"/)
})

test('renders catalog data, menu membership and average daily consumption', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      dias_planejados: 5,
      marmitas_eu: 10,
      marmitas_leticia: 0,
      cardapio: [{
        dia_semana: 0,
        tipo_refeicao: 'Almoço',
        pessoa: 'eu',
        produto_id: 'rice',
        quantidade: 0.15,
        tipo_peso: 'cozido',
      }],
    },
    products: [{
      id: 'rice',
      nome: 'Arroz',
      categoria: 'Grãos e cereais',
      canal_compra: 'Mercado',
      unidade: 'kg',
      unidade_compra: 'pacote',
      quantidade_embalagem: 1,
      preco_medio: 12,
      estoque_atual: 0.25,
      estoque_conferido: true,
      fator_preparo: 3,
      tipo_estoque: 'calculavel',
      ativo: true,
    }, {
      id: 'soap',
      nome: 'Sabonete',
      categoria: 'Higiene',
      unidade: 'un',
      ativo: false,
    }],
  })
  const elements = {
    'market-catalog-table': { innerHTML: '' },
    'market-catalog-search': { value: '' },
    'market-catalog-category': { value: 'all', innerHTML: '' },
    'market-catalog-status': { value: 'all' },
    'market-catalog-channel': { value: 'all', innerHTML: '' },
    'market-catalog-summary': { textContent: '' },
  }
  context.document = {
    getElementById(id) { return elements[id] || null },
  }

  context.renderMarketCatalog()

  assert.match(elements['market-catalog-table'].innerHTML, /Arroz/)
  assert.match(elements['market-catalog-table'].innerHTML, /Grãos e cereais/)
  assert.match(elements['market-catalog-table'].innerHTML, /Mercado/)
  assert.match(elements['market-catalog-table'].innerHTML, /value="12"/)
  assert.match(elements['market-catalog-table'].innerHTML, /pacote de 1 kg/)
  assert.match(elements['market-catalog-table'].innerHTML, /value="0\.25"/)
  assert.match(elements['market-catalog-table'].innerHTML, /Almoço/)
  assert.match(elements['market-catalog-table'].innerHTML, /value="100"/)
  assert.match(elements['market-catalog-table'].innerHTML, /Reativar/)
  assert.match(elements['market-catalog-table'].innerHTML, /Adicionar à lista/)
  assert.match(elements['market-catalog-table'].innerHTML, /market-catalog-icon-action/)
  assert.equal(elements['market-catalog-summary'].textContent, '2 de 2 produtos')
})

test('shows a per-person lunch reference when no lunchbox count is set', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      dias_planejados: 28,
      marmitas_eu: 0,
      marmitas_leticia: 0,
      cardapio: [
        { dia_semana: 0, tipo_refeicao: 'Almoço', pessoa: 'eu', produto_id: 'rice', quantidade: 0.15, tipo_peso: 'cozido' },
        { dia_semana: 0, tipo_refeicao: 'Almoço', pessoa: 'leticia', produto_id: 'rice', quantidade: 0.06, tipo_peso: 'cozido' },
      ],
    },
    products: [{ id: 'rice', unidade: 'kg', fator_preparo: 3, ativo: true }],
  })

  const result = vm.runInContext('_marketCatalogDailyConsumption(_marketProducts[0], _marketCurrent())', context)

  assert.ok(Math.abs(result.quantity - 0.07) < 1e-10)
  assert.equal(result.note, '1 almoço por pessoa ao dia; marmitas não definidas')
})

test('scales seasoning and preparation amounts by planned days without a cooking factor', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      dias_planejados: 14,
      marmitas_eu: 8,
      marmitas_leticia: 8,
      cardapio: [{
        dia_semana: 0,
        tipo_refeicao: 'Tempero / preparo',
        pessoa: 'eu',
        produto_id: 'spice',
        quantidade: 0.005,
        tipo_peso: 'cozido',
      }],
    },
    products: [{
      id: 'spice',
      unidade: 'kg',
      fator_preparo: 2,
      tipo_estoque: 'calculavel',
      ativo: true,
    }],
  })

  assert.equal(vm.runInContext('_marketMenuProductDemand(_marketProducts[0])', context), 0.07)
})

test('applies each product cooking factor to the lunch quantities', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 10,
      marmitas_leticia: 14,
      dias_planejados: 28,
      cardapio: [
        {
          dia_semana: 0,
          tipo_refeicao: 'Almoço',
          pessoa: 'eu',
          produto_id: 'rice',
          quantidade: 0.1,
          tipo_peso: 'cozido',
        },
        {
          dia_semana: 0,
          tipo_refeicao: 'Almoço',
          pessoa: 'leticia',
          produto_id: 'rice',
          quantidade: 0.1,
          tipo_peso: 'cozido',
        },
      ],
    },
    products: [{
      id: 'rice',
      tipo_estoque: 'calculavel',
      unidade: 'kg',
      fator_preparo: 3,
      quantidade_embalagem: 0.5,
      estoque_atual: 0.2,
      estoque_conferido: true,
      compra_fracionada: false,
      ativo: true,
    }],
  })

  const demand = vm.runInContext('_marketMenuProductDemand(_marketProducts[0], _marketCurrent())', context)
  const need = vm.runInContext('_marketPlanNeeds()[0]', context)
  assert.ok(Math.abs(demand - 0.8) < 1e-10)
  assert.equal(need.packages, 2)
  assert.ok(Math.abs(need.needBase - 0.8) < 1e-10)
  assert.equal(need.stockBase, 0.2)
})

test('repeats the daily template for the purchase period and scales lunch by lunchboxes', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 10,
      marmitas_leticia: 4,
      dias_planejados: 14,
      cardapio: [
        { dia_semana: 0, tipo_refeicao: 'Café da manhã', pessoa: 'eu', produto_id: 'egg', quantidade: 1 },
        { dia_semana: 0, tipo_refeicao: 'Café da manhã', pessoa: 'leticia', produto_id: 'egg', quantidade: 1 },
        { dia_semana: 0, tipo_refeicao: 'Almoço', pessoa: 'eu', produto_id: 'chicken', quantidade: 0.1 },
        { dia_semana: 0, tipo_refeicao: 'Almoço', pessoa: 'leticia', produto_id: 'chicken', quantidade: 0.1 },
        { dia_semana: 0, tipo_refeicao: 'Jantar', pessoa: 'eu', produto_id: 'chicken', quantidade: 0.1 },
      ],
    },
    products: [
      { id: 'egg', tipo_estoque: 'calculavel', unidade: 'un', quantidade_embalagem: 12, estoque_atual: 0, estoque_conferido: true, ativo: true },
      { id: 'chicken', tipo_estoque: 'calculavel', unidade: 'kg', quantidade_embalagem: 0.5, estoque_atual: 0, estoque_conferido: true, ativo: true },
    ],
  })

  const needs = vm.runInContext('_marketPlanNeeds()', context)
  assert.equal(needs.find(row => row.product.id === 'egg').needBase, 28)
  assert.ok(Math.abs(needs.find(row => row.product.id === 'chicken').needBase - 2.8) < 1e-10)
})

test('renders only the selected day with meal, seasoning and household groups', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 0,
      marmitas_leticia: 0,
      dias_planejados: 7,
      cardapio: [{
        id: 'item-1',
        dia_semana: 0,
        tipo_refeicao: 'Almoço',
        pessoa: 'eu',
        produto_id: 'rice',
        produto_nome: 'Arroz',
        quantidade: 0.15,
      }, {
        id: 'seasoning-item',
        dia_semana: 0,
        tipo_refeicao: 'Tempero / preparo',
        pessoa: 'eu',
        produto_id: 'spice',
        produto_nome: 'Páprica',
        quantidade: 0.005,
        tipo_peso: 'cozido',
      }, {
        id: 'legacy-item',
        dia_semana: 2,
        tipo_refeicao: 'Almoço',
        pessoa: 'eu',
        produto_id: 'rice',
        produto_nome: 'Arroz',
        quantidade: 0.25,
      }, {
        id: 'toothpaste-item',
        dia_semana: 0,
        tipo_refeicao: 'Higiene',
        pessoa: 'casa',
        produto_id: 'toothpaste',
        produto_nome: 'Pasta de dente',
        quantidade: 0,
      }],
    },
    products: [
      { id: 'rice', nome: 'Arroz', unidade: 'kg', tipo_estoque: 'calculavel', ativo: true },
      { id: 'spice', nome: 'Páprica', unidade: 'kg', fator_preparo: 3, tipo_estoque: 'calculavel', ativo: true },
      { id: 'toothpaste', nome: 'Pasta de dente', unidade: 'un', duracao_embalagem_dias: 30, tipo_estoque: 'duravel', ativo: true },
    ],
  })
  const container = { innerHTML: '' }
  const date = { textContent: '' }
  vm.runInContext("_marketMenuDate = '2026-12-28'", context)
  context.document = {
    getElementById(id) {
      return id === 'market-daily-menu' ? container : id === 'market-menu-date' ? date : null
    },
    querySelectorAll() { return [] },
  }

  context.renderMarketDailyMenu()

  assert.equal((container.innerHTML.match(/class="market-menu-meal"/g) || []).length, 8)
  assert.match(container.innerHTML, /Tempero \/ preparo/)
  assert.doesNotMatch(container.innerHTML, /Cru \(padrão\)|g cru/)
  assert.match(container.innerHTML, /Higiene/)
  assert.match(container.innerHTML, /Utensílios/)
  assert.match(container.innerHTML, /Arroz/)
  assert.match(container.innerHTML, /Páprica/)
  assert.match(container.innerHTML, /value="150"/)
  assert.match(container.innerHTML, /Uma embalagem dura cerca de 30 dias/)
  assert.doesNotMatch(container.innerHTML, /Segunda-feira|Terça-feira|Quarta-feira/)
  assert.match(date.textContent, /28/)
})

test('adds a food and quantity directly to a daily meal', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', marmitas_eu: 0, marmitas_leticia: 0, items: [], cardapio: [] },
    products: [{ id: 'rice', nome: 'Arroz', unidade: 'kg', tipo_estoque: 'calculavel', ativo: true }],
  })
  let savedItem
  context.createMarketMenuItem = async item => {
    savedItem = item
    return { ...item, id: 'menu-item-1' }
  }
  context._marketRender = () => {}
  context._marketFeedback = () => {}

  const form = {
    elements: {
      product: { value: 'Arroz' },
      quantity: { value: '150' },
    },
    reset() {},
  }
  await context.addMarketMenuItem({ preventDefault() {}, target: form }, 'Jantar', 'leticia')

  assert.deepEqual(JSON.parse(JSON.stringify(savedItem)), {
    lista_id: 'list-1',
    dia_semana: 0,
    tipo_refeicao: 'Jantar',
    pessoa: 'leticia',
    produto_id: 'rice',
    produto_nome: 'Arroz',
    unidade_base: 'kg',
    quantidade: 0.15,
    tipo_peso: 'cru',
  })
  assert.equal(vm.runInContext('_marketLists[0].cardapio[0].produto_id', context), 'rice')
})

test('opens the product editor when adding a food not yet in the catalog', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', items: [], cardapio: [] },
    products: [],
  })
  let editorRequest
  context._marketOpenProductEditor = (id, pending) => { editorRequest = { id, pending } }
  const form = {
    dataset: { marketQuantityUnit: 'g' },
    elements: {
      product: { value: 'Edamame' },
      quantity: { value: '120' },
    },
  }

  await context.addMarketMenuItem({ preventDefault() {}, target: form }, 'Jantar', 'eu')

  assert.deepEqual(JSON.parse(JSON.stringify(editorRequest)), {
    id: null,
    pending: { group: 'Jantar', person: 'eu', name: 'Edamame', quantity: '120', quantityUnit: 'g' },
  })
  assert.equal(vm.runInContext('_marketLists[0].cardapio.length', context), 0)
})

test('applies the product factor automatically without a cooking selector', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', dias_planejados: 1, items: [], cardapio: [] },
    products: [{
      id: 'cooked-rice',
      nome: 'Arroz cozido',
      unidade: 'kg',
      fator_preparo: 3,
      tipo_estoque: 'calculavel',
      ativo: true,
    }],
  })
  let savedItem
  context.createMarketMenuItem = async item => {
    savedItem = { ...item, id: 'menu-item-cooked' }
    return savedItem
  }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  const form = {
    elements: {
      product: { value: 'Arroz cozido' },
      quantity: { value: '300' },
    },
    reset() {},
  }

  await context.addMarketMenuItem({ preventDefault() {}, target: form }, 'Jantar', 'eu')

  assert.equal(savedItem.tipo_peso, 'cozido')
  assert.equal(savedItem.quantidade, 0.3)
  assert.ok(Math.abs(vm.runInContext('_marketMenuProductDemand(_marketProducts[0])', context) - 0.1) < 1e-10)
})

test('editing a food factor updates its menu entries for recalculation', async () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      items: [],
      cardapio: [{
        id: 'menu-item-1',
        produto_id: 'rice',
        tipo_refeicao: 'Jantar',
        pessoa: 'eu',
        tipo_peso: 'cru',
      }],
    },
    prices: [{ produto_id: 'rice', preco_unitario: 8, quantidade_embalagem: 1 }],
    products: [{
      id: 'rice',
      nome: 'Arroz cozido',
      unidade: 'kg',
      fator_preparo: 1,
      quantidade_embalagem: 1,
      preco_medio: 12,
      ativo: true,
    }],
  })
  const savedPayloads = []
  context.updateMarketProduct = async (id, payload) => savedPayloads.push(['product', id, payload])
  context.updateMarketMenuCookingModeForProduct = async (id, mode) => savedPayloads.push(['menu', id, mode])
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  context.document = {
    getElementById() { return { close() {} } },
  }
  const form = {
    elements: {
      productId: { value: 'rice' },
      name: { value: 'Arroz cozido' },
      category: { value: 'Alimentos' },
      purchaseChannel: { value: 'Mercado' },
      unit: { value: 'kg' },
      control: { value: 'calculavel' },
      purchaseUnit: { value: 'pacote' },
      packSize: { value: '5' },
      price: { value: '25' },
      stock: { value: '' },
      reservePackages: { value: '1' },
      restock: { checked: false },
      duration: { value: '30' },
      yield: { value: '3' },
      fractional: { checked: false },
      brand: { value: '' },
    },
  }

  await context.saveMarketMenuProduct({ preventDefault() {}, target: form })

  assert.equal(savedPayloads[0][2].fator_preparo, 3)
  assert.equal(savedPayloads[0][2].unidade, 'kg')
  assert.equal(savedPayloads[0][2].duracao_embalagem_dias, 30)
  assert.equal(savedPayloads[0][2].quantidade_embalagem, 5)
  assert.equal(savedPayloads[0][2].preco_medio, 25)
  assert.equal(savedPayloads[0][2].preco_ultima_compra, 40)
  assert.equal(savedPayloads[1][2], 'cozido')
  assert.equal(vm.runInContext('_marketLists[0].cardapio[0].tipo_peso', context), 'cozido')
})

test('creates a menu product with catalog details and default cooking factor', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', items: [], cardapio: [] },
    products: [],
  })
  let createdPayload
  context.createMarketProduct = async payload => {
    createdPayload = payload
    return { ...payload, id: 'new-food' }
  }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  context.document = {
    getElementById() { return { close() {} } },
  }
  const form = {
    elements: {
      productId: { value: '' },
      name: { value: 'Aveia' },
      category: { value: 'Grãos e cereais' },
      purchaseChannel: { value: 'Loja de produtos naturais' },
      unit: { value: 'g' },
      control: { value: 'calculavel' },
      purchaseUnit: { value: 'pacote' },
      packSize: { value: '500' },
      price: { value: '12.5' },
      stock: { value: '' },
      reservePackages: { value: '' },
      restock: { checked: false },
      duration: { value: '' },
      yield: { value: '1' },
      fractional: { checked: false },
      brand: { value: '' },
    },
  }

  await context.saveMarketMenuProduct({ preventDefault() {}, target: form })

  assert.equal(createdPayload.nome, 'Aveia')
  assert.equal(createdPayload.categoria, 'Grãos e cereais')
  assert.equal(createdPayload.canal_compra, 'Loja de produtos naturais')
  assert.equal(createdPayload.unidade, 'g')
  assert.equal(createdPayload.quantidade_embalagem, 500)
  assert.equal(createdPayload.preco_medio, 12.5)
  assert.equal(createdPayload.fator_preparo, 1)
  assert.equal(createdPayload.duracao_embalagem_dias, null)
  assert.equal(vm.runInContext('_marketProducts[0].id', context), 'new-food')
})

test('returns a newly created food to the meal form for the final add step', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', items: [], cardapio: [] },
    products: [],
  })
  context.createMarketProduct = async payload => ({ ...payload, id: 'new-food' })
  context._marketRender = () => {}
  let feedback = ''
  context._marketFeedback = message => { feedback = message }
  const productSearch = {
    value: '',
    closest() { return addForm },
  }
  const quantity = {
    value: '',
    placeholder: '',
    setAttribute() {},
    focus() {},
  }
  const submitButton = { textContent: '' }
  const details = { open: false }
  const addForm = {
    dataset: { marketMenuGroup: 'Jantar' },
    elements: { product: productSearch, quantity },
    querySelector(selector) {
      return selector === '[data-market-quantity-label]' ? null
        : selector === '[data-market-menu-submit]' ? submitButton
          : null
    },
    closest() { return details },
  }
  context.document = {
    getElementById() { return { close() {} } },
    querySelectorAll() { return [addForm] },
  }
  vm.runInContext(`_marketPendingMenuProduct = {
    group: 'Jantar', person: 'eu', name: 'Edamame', quantity: '120', quantityUnit: 'g'
  }`, context)
  const form = {
    elements: {
      productId: { value: '' },
      name: { value: 'Edamame' },
      category: { value: 'Alimentos' },
      purchaseChannel: { value: 'Mercado' },
      unit: { value: 'g' },
      control: { value: 'calculavel' },
      purchaseUnit: { value: 'pacote' },
      packSize: { value: '1' },
      price: { value: '' },
      stock: { value: '' },
      reservePackages: { value: '' },
      restock: { checked: false },
      duration: { value: '' },
      yield: { value: '1' },
      fractional: { checked: false },
      brand: { value: '' },
    },
  }

  await context.saveMarketMenuProduct({ preventDefault() {}, target: form })

  assert.equal(productSearch.value, 'Edamame')
  assert.equal(quantity.value, '120')
  assert.equal(details.open, true)
  assert.equal(submitButton.textContent, 'Adicionar alimento')
  assert.match(feedback, /toque em Adicionar para incluí-lo no cardápio/)
})

test('adds household products by name and estimates package demand from its duration', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', dias_planejados: 15, items: [], cardapio: [] },
    products: [
      { id: 'toothpaste', nome: 'Pasta de dente', unidade: 'un', tipo_estoque: 'duravel', quantidade_embalagem: 1, duracao_embalagem_dias: 30, ativo: true },
      { id: 'unused', nome: 'Produto fora do cardápio', unidade: 'un', tipo_estoque: 'duravel', ativo: true },
    ],
  })
  let savedItem
  context.createMarketMenuItem = async item => {
    savedItem = item
    return { ...item, id: 'menu-item-2' }
  }
  context._marketRender = () => {}
  context._marketFeedback = () => {}

  const form = {
    elements: {
      product: { value: 'Pasta de dente' },
    },
    reset() {},
  }
  await context.addMarketMenuItem({ preventDefault() {}, target: form }, 'Higiene', 'eu')

  assert.equal(savedItem.pessoa, 'casa')
  assert.equal(savedItem.quantidade, 0)
  assert.equal(savedItem.tipo_refeicao, 'Higiene')
  assert.equal(vm.runInContext('_marketMenuProductDemand(_marketProducts[0])', context), 0.5)
  assert.deepEqual(
    [...vm.runInContext('_marketPlanNeeds().map(row => row.product.id)', context)],
    ['toothpaste'],
  )
})

test('updates quantity units from the selected product', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', items: [], cardapio: [] },
    products: [{ id: 'rice', nome: 'Arroz', unidade: 'kg', ativo: true }],
  })
  const quantity = { setAttribute(name, value) { this[name] = value } }
  const label = { textContent: '' }
  const form = {
    dataset: { marketMenuGroup: 'Almoço' },
    elements: { quantity },
    querySelector(selector) {
      return selector === '[data-market-quantity-label]' ? label : null
    },
  }
  const search = {
    value: 'Arroz',
    closest() { return form },
    matches(selector) { return selector === '[data-market-product-search]' },
  }
  form.elements.product = search

  await context._marketHandleInput({ target: search })

  assert.equal(label.textContent, 'Quantidade (g)')
  assert.equal(quantity['aria-label'], 'Quantidade em g')
})

test('removing a menu entry leaves its catalog product active for later use', async () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      items: [],
      cardapio: [{
        id: 'menu-item-1',
        dia_semana: 0,
        tipo_refeicao: 'Higiene',
        pessoa: 'casa',
        produto_id: 'soap',
        quantidade: 0,
      }],
    },
    products: [{ id: 'soap', nome: 'Sabonete', ativo: true }],
  })
  let deletedId
  context.deleteMarketMenuItem = async id => { deletedId = id }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  const button = {
    dataset: { marketMenuItemRemove: 'menu-item-1' },
    closest() { return this },
  }

  await context._marketHandleClick({ target: button })

  assert.equal(deletedId, 'menu-item-1')
  assert.equal(vm.runInContext('_marketLists[0].cardapio.length', context), 0)
  assert.equal(vm.runInContext('_marketProducts[0].ativo', context), true)
})

test('adds a catalog product manually to the purchase list', async () => {
  const context = createMarketContext({
    list: { id: 'list-1', items: [], cardapio: [], status: 'planejada' },
    products: [{
      id: 'soap',
      nome: 'Sabonete',
      categoria: 'Higiene',
      unidade: 'un',
      unidade_compra: 'unidade',
      quantidade_embalagem: 1,
      preco_medio: 4.5,
      ativo: true,
    }],
  })
  context.createMarketItem = async payload => ({ id: 'manual-1', ...payload })
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  context.document = {
    getElementById(id) {
      return id === 'market-catalog-add-dialog' ? { close() {} } : null
    },
  }
  const form = {
    preventDefault() {},
    elements: {
      productId: { value: 'soap' },
      quantity: { value: '3' },
      price: { value: '4.5' },
    },
  }

  await context._marketAddCatalogProductToList({ preventDefault() {}, target: form })

  const item = vm.runInContext('_marketLists[0].items[0]', context)
  assert.equal(item.produto_id, 'soap')
  assert.equal(item.quantidade, 3)
  assert.equal(item.preco_unitario, 4.5)
  assert.equal(item.automatico, false)
})

test('deletes a product from the catalog through the editor action', async () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      status: 'planejada',
      items: [{ id: 'item-1', produto_id: 'soap', nome: 'Sabonete' }],
      cardapio: [{ id: 'menu-1', produto_id: 'soap' }],
    },
    products: [{ id: 'soap', nome: 'Sabonete', ativo: true }],
  })
  let deletedId
  context.deleteMarketProduct = async id => { deletedId = id }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  context.confirm = () => true
  context.document = {
    getElementById(id) {
      return id === 'market-product-editor' ? { close() {} } : null
    },
  }
  const button = {
    dataset: { marketDeleteProduct: 'soap' },
    closest() { return this },
  }

  await context._marketHandleClick({ target: button })

  assert.equal(deletedId, 'soap')
  assert.equal(vm.runInContext('_marketProducts.length', context), 0)
  assert.equal(vm.runInContext('_marketLists[0].cardapio.length', context), 0)
  assert.equal(vm.runInContext('_marketLists[0].items[0].produto_id', context), null)
})

test('removes a manual catalog item when the list marker is clicked', async () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      status: 'planejada',
      items: [{
        id: 'manual-1',
        produto_id: 'soap',
        nome: 'Sabonete',
        automatico: false,
      }],
      cardapio: [],
    },
    products: [{ id: 'soap', nome: 'Sabonete', ativo: true }],
  })
  let deletedId
  context.deleteMarketItem = async id => { deletedId = id }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  const button = {
    dataset: { marketRemoveCatalogProduct: 'manual-1' },
    closest() { return this },
  }

  await context._marketHandleClick({ target: button })

  assert.equal(deletedId, 'manual-1')
  assert.equal(vm.runInContext('_marketLists[0].items.length', context), 0)
})

test('keeps already purchased items when a menu recalculation no longer needs them', async () => {
  const purchasedItem = {
    id: 'item-1',
    produto_id: 'rice',
    automatico: true,
    comprado: true,
  }
  const context = createMarketContext({
    list: { id: 'list-1', marmitas_eu: 0, marmitas_leticia: 0, items: [purchasedItem], cardapio: [] },
    products: [{ id: 'rice', tipo_estoque: 'calculavel', ativo: true }],
  })
  const deletedItems = []
  context.deleteMarketItem = async id => { deletedItems.push(id) }
  context._marketRender = () => {}
  context._marketFeedback = () => {}
  context.switchMarketTab = () => {}

  await context.generateMarketListFromStock()

  assert.deepEqual(deletedItems, [])
  assert.equal(vm.runInContext('_marketLists[0].items[0].id', context), 'item-1')
})

test('applies reserve and durable rules independently from meal counts', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 0,
      marmitas_leticia: 0,
      dias_planejados: 28,
      cardapio: [
        { dia_semana: 0, tipo_refeicao: 'Higiene', pessoa: 'casa', produto_id: 'detergent', quantidade: 0 },
        { dia_semana: 0, tipo_refeicao: 'Limpeza', pessoa: 'casa', produto_id: 'paper', quantidade: 0 },
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'spoon', quantidade: 0 },
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'pan', quantidade: 0 },
      ],
    },
    products: [
      { id: 'detergent', tipo_estoque: 'reserva', quantidade_embalagem: 1, reserva_embalagens: 2, estoque_atual: 1, estoque_conferido: true, ativo: true },
      { id: 'paper', tipo_estoque: 'reserva', quantidade_embalagem: 1, reserva_embalagens: 1, estoque_atual: 2, estoque_conferido: true, ativo: true },
      { id: 'spoon', tipo_estoque: 'duravel', quantidade_embalagem: 1, repor_solicitado: true, estoque_atual: 0, estoque_conferido: true, ativo: true },
      { id: 'pan', tipo_estoque: 'duravel', quantidade_embalagem: 1, repor_solicitado: false, estoque_atual: 0, estoque_conferido: true, ativo: true },
    ],
  })
  const needs = vm.runInContext('_marketPlanNeeds()', context)
  const ids = [...needs].map(row => row.product.id)

  assert.deepEqual(ids, ['detergent', 'spoon'])
  assert.equal(needs[0].packages, 1)
  assert.equal(needs[1].packages, 1)
})

test('allows fractional purchase only when the catalog product permits it', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 0,
      marmitas_leticia: 0,
      dias_planejados: 1,
      cardapio: [{
        dia_semana: 0,
        tipo_refeicao: 'Jantar',
        pessoa: 'eu',
        produto_id: 'oil',
        quantidade: 0.126,
      }],
    },
    products: [{
      id: 'oil',
      tipo_estoque: 'reserva',
      quantidade_embalagem: 0.25,
      reserva_embalagens: 0.504,
      estoque_atual: 0,
      estoque_conferido: true,
      compra_fracionada: true,
      ativo: true,
    }],
  })

  assert.equal(vm.runInContext('_marketPlanNeeds()[0].packages', context), 0.504)
})

test('normalizes historical prices to the current package size', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 0,
      marmitas_leticia: 0,
      cardapio: [
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'archived', quantidade: 0 },
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'active', quantidade: 0 },
      ],
    },
    products: [{ id: 'rice' }],
    prices: [
      { produto_id: 'rice', preco_unitario: 5, quantidade_embalagem: 0.5 },
      { produto_id: 'rice', preco_unitario: 8, quantidade_embalagem: 1 },
    ],
  })
  const prices = vm.runInContext('_marketPriceForPackageSize(_marketProducts[0], 1)', context)

  assert.equal(prices.preco_medio, 9)
  assert.equal(prices.preco_ultima_compra, 8)
})

test('excludes archived products from stock review', () => {
  const context = createMarketContext({
    list: {
      id: 'list-1',
      marmitas_eu: 0,
      marmitas_leticia: 0,
      cardapio: [
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'archived', quantidade: 0 },
        { dia_semana: 0, tipo_refeicao: 'Utensílios', pessoa: 'casa', produto_id: 'active', quantidade: 0 },
      ],
    },
    products: [
      { id: 'archived', tipo_estoque: 'duravel', repor_solicitado: true, ativo: false },
      { id: 'active', tipo_estoque: 'duravel', repor_solicitado: true, ativo: true },
    ],
  })

  assert.deepEqual(
    [...vm.runInContext('_marketReviewProductRows().map(product => product.id)', context)],
    ['active'],
  )
})
