let socket = null;

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('form');
  const input = document.getElementById('input');
  const messages = document.getElementById('messages');
  const chatPanel = document.getElementById('chat');
  const closeChat = document.getElementById('closeChat');
  const tabButtons = document.querySelectorAll('.tab-button');
  const pages = {
    home: document.getElementById('home-page'),
    shop: document.getElementById('shop-page'),
    account: document.getElementById('account-page'),
    referral: document.getElementById('referral-page'),
    checkout: document.getElementById('checkout-page'),
  };
  const cartItemsContainer = document.getElementById('cartItems');
  const cartTotalElement = document.getElementById('cartTotal');
  const checkoutButton = document.getElementById('checkoutButton');
  const accountStatus = document.getElementById('accountStatus');
  const loginForm = document.getElementById('loginForm');
  const loginEmail = document.getElementById('loginEmail');
  const loginPassword = document.getElementById('loginPassword');
  const loginMessage = document.getElementById('loginMessage');
  const toggleLoginPassword = document.getElementById('toggleLoginPassword');
  const registerForm = document.getElementById('registerForm');
  const registerEmail = document.getElementById('registerEmail');
  const registerPassword = document.getElementById('registerPassword');
  const registerConfirmPassword = document.getElementById('registerConfirmPassword');
  const toggleRegisterPassword = document.getElementById('toggleRegisterPassword');
  const registerWhatsapp = document.getElementById('registerWhatsapp');
  const registerReferral = document.getElementById('registerReferral');
  const registerMessage = document.getElementById('registerMessage');
  const logoutButton = document.getElementById('logoutButton');
  const referralButton = document.getElementById('generateReferral');
  const referralLinkOutput = document.getElementById('referralLinkOutput');
  const referralInfo = document.getElementById('referralInfo');
  const couponCodeInput = document.getElementById('couponCode');
  const applyCouponButton = document.getElementById('applyCouponButton');
  const couponMessage = document.getElementById('couponMessage');
  const finalizeOrderButton = document.getElementById('finalizeOrderButton');
  const checkoutDiscountElement = document.getElementById('checkoutDiscount');
  const checkoutPaymentMethodElement = document.getElementById('checkoutPaymentMethod');
  const checkoutDeliveryFeeElement = document.getElementById('checkoutDeliveryFee');
  const deliveryAddressInput = document.getElementById('deliveryAddress');
  const deliveryCityInput = document.getElementById('deliveryCity');
  const deliveryNeighborhoodInput = document.getElementById('deliveryNeighborhood');
  const deliveryComplementInput = document.getElementById('deliveryComplement');
  const deliveryMessage = document.getElementById('deliveryMessage');
  const paymentMethodInputs = document.querySelectorAll('input[name="paymentMethod"]');
  const changePanel = document.getElementById('changePanel');
  const changeAmountContainer = document.getElementById('changeAmountContainer');
  const changeAmountInput = document.getElementById('changeAmount');
  const changeNeededInputs = document.querySelectorAll('input[name="changeNeeded"]');
  const productCategoriesContainer = document.getElementById('productCategories');
  const adminProductsContainer = document.getElementById('adminProducts');
  const adminMessage = document.getElementById('adminMessage');

  let checkoutUnlocked = false;
  let localCart = [];
  let currentUser = null;
  let currentCoupon = null;
  let deliveryQuote = null;
  let deliveryQuoteTimer = null;
  let selectedPaymentMethod = 'pix';
  let socketConnected = false;
  const storedSession = localStorage.getItem('atelierSession');
  const referralCode = new URLSearchParams(window.location.search).get('ref') || '';
  let sessionToken = storedSession || null;
  const isRunningFromFile = window.location.protocol === 'file:';
  const serverBaseUrl = isRunningFromFile ? 'http://localhost:3000' : '';

  const localDeliveryData = {
    Cruzeiro: {
      fallbackRate: 12,
      zones: [
        { name: 'Região Central', rate: 6, neighborhoods: ['Centro', 'Vila Paulista', 'Vila Canevari', 'Vila Paulo Romeu', 'Vila Celestina'] },
        { name: 'Região Norte', rate: 10, neighborhoods: ['Jardim América', 'Jardim Europa', 'Vila Juvenal', 'Vila Washington Beleza', 'Portal da Mantiqueira', 'Retiro da Mantiqueira'] },
        { name: 'Região Sul', rate: 11, neighborhoods: ['Vila Romana', 'Parque Primavera', 'Jardim Paraíso', 'Residencial das Palmeiras', 'Loteamento Residencial Vista Verde', 'Vila Comerciários'] },
        { name: 'Região Leste', rate: 12, neighborhoods: ['Vila Brasil', 'Jardim São José', 'Jardim Imperial', 'CECAP', 'Parque Dona Arminda Cândida de Jesus', 'Santa Cecília', 'Entre Rios', 'Distrito Industrial II'] },
        { name: 'Região Oeste', rate: 10, neighborhoods: ['Vila Pontilhão', 'Jardim Residencial dos Metalúrgicos', 'Vila Expedicionários Cruzeirenses', 'Vila Crispim', 'Vila Suely', 'Lagoa Dourada I', 'Lagoa Dourada II', 'Vila Novaes', 'Vila Loyelo', 'Vila Ana Rosa Novaes', 'Vila Regina Célia'] },
        { name: 'Distritos e Áreas Rurais', rate: 12, neighborhoods: ['Itagaçaba', 'Bairro do Norte', 'Área Rural de Cruzeiro', 'Loteamento Bela Vista', 'Loteamento Colinas da Mantiqueira'] },
      ],
    },
    Lavrinhas: {
      fallbackRate: 12,
      zones: [
        { name: 'Taxa unica', rate: 12, neighborhoods: ['Centro', 'Jardim Mavisou', 'Pinheiros', 'Capela do Jacu', 'Village Campestre'] },
      ],
    },
  };

  function findLocalDeliveryCity(text) {
    const normalized = normalizeText(text);
    if (normalized.includes('lavrinhas')) return 'Lavrinhas';
    if (normalized.includes('cruzeiro')) return 'Cruzeiro';
    return null;
  }

  function findLocalZoneByNeighborhood(text) {
    const normalized = normalizeText(text);
    for (const cityName of Object.keys(localDeliveryData)) {
      const city = localDeliveryData[cityName];
      for (const zone of city.zones) {
        for (const neighborhood of zone.neighborhoods) {
          if (normalized.includes(normalizeText(neighborhood))) {
            return { city: cityName, zone, neighborhood };
          }
        }
      }
    }
    return null;
  }

  function formatLocalNeighborhoodRateList(cityName) {
    const city = localDeliveryData[cityName];
    if (!city) return 'Não há dados de entrega locais para essa cidade.';
    const lines = city.zones.map((zone) => `${zone.name}: ${formatMoney(zone.rate)} — ${zone.neighborhoods.join(', ')}`);
    return `Taxas de entrega por bairro em ${cityName} (${city.zones.length} zonas):\n${lines.join('\n')}\nSe o bairro não estiver listado, a taxa padrão é ${formatMoney(city.fallbackRate)}.`;
  }

  if (isRunningFromFile) {
    appendMessage('Você abriu o arquivo direto no navegador. Para usar o chat completo, execute o servidor Node e abra o projeto em http://localhost:3000.', 'system');
  }

  if (referralCode && registerReferral) {
    registerReferral.value = referralCode;
  }

  let productCatalog = {
    p1: { id: 'p1', category: 'Pavê', name: 'Pavê de Ouro Branco', price: 12.5, stock: 10, ingredients: 'Creme à base de leite condensado, creme de leite, amido de milho, essência de baunilha; camadas de bolacha de maisena; finalizado com bombom Ouro Branco salpicado por cima', expiry: '7 dias' },
    p2: { id: 'p2', category: 'Cones', name: 'Cone trufado de Kinder bueno', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio com creme à base de leite condensado, creme de leite e amido de milho; pedaços de biscoito Kinder Bueno; camada de creme de avelã', expiry: '7 dias' },
    p3: { id: 'p3', category: 'Cones', name: 'Cone trufado de Oreo', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio com creme à base de leite condensado, creme de leite e recheio da bolacha Oreo; camadas de creme de avelã', expiry: '7 dias' },
    p4: { id: 'p4', category: 'Cones', name: 'Cone trufado de Prestigio', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio tipo prestígio composto por leite condensado, creme de leite, amido de milho e coco ralado', expiry: '7 dias' },
    p5: { id: 'p5', category: 'Cookies', name: 'Cookie recheado com creme de avelã', price: 9.5, stock: 10, ingredients: 'Cookie de massa amanteigada com gotas de chocolate, recheado com creme de avelã', expiry: '7 dias' },
  };

  function setCatalog(products) {
    productCatalog = (Array.isArray(products) ? products : []).reduce((catalog, product) => {
      catalog[product.id] = {
        ...product,
        price: Number(product.price) || 0,
        stock: Math.max(0, parseInt(product.stock, 10) || 0),
      };
      return catalog;
    }, {});
    localCart = localCart
      .map((item) => {
        const product = productCatalog[item.id];
        if (!product || product.stock <= 0) return null;
        return { ...product, qty: Math.min(item.qty, product.stock) };
      })
      .filter(Boolean);
    renderProducts();
    renderAdminProducts();
    updateCartUI();
    updateCheckoutSummary();
  }

  function renderProducts() {
    if (!productCategoriesContainer) return;
    const groups = Object.values(productCatalog).reduce((result, product) => {
      const category = product.category || 'Outros';
      if (!result[category]) result[category] = [];
      result[category].push(product);
      return result;
    }, {});

    productCategoriesContainer.innerHTML = Object.entries(groups).map(([category, products]) => `
      <div class="product-category">
        <h3>${category}</h3>
        <div class="product-grid">
          ${products.map((product) => `
            <article class="product-card">
              <h3>${product.name}</h3>
              <span>${formatMoney(product.price)}</span>
              <button type="button" class="product-action" data-product-id="${product.id}" ${product.stock <= 0 ? 'disabled' : ''}>Adicionar</button>
            </article>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  function renderAdminProducts() {
    if (!adminProductsContainer) return;
    adminProductsContainer.innerHTML = Object.values(productCatalog).map((product) => `
      <form class="admin-product-form" data-product-id="${product.id}">
        <h3>${product.name}</h3>
        <label>Nome
          <input name="name" value="${product.name}" required />
        </label>
        <label>Categoria
          <input name="category" value="${product.category || ''}" required />
        </label>
        <label>Preço
          <input name="price" type="number" min="0" step="0.01" value="${product.price}" required />
        </label>
        <label>Quantidade
          <input name="stock" type="number" min="0" step="1" value="${product.stock}" required />
        </label>
        <label>Validade
          <input name="expiry" value="${product.expiry || ''}" />
        </label>
        <label>Ingredientes
          <textarea name="ingredients" rows="3">${product.ingredients || ''}</textarea>
        </label>
        <button type="submit" class="button outline">Salvar alterações</button>
      </form>
    `).join('');
  }

  async function loadProductsFromDatabase() {
    try {
      const response = await fetch('/api/products');
      if (!response.ok) throw new Error('Falha ao carregar produtos.');
      setCatalog(await response.json());
    } catch (error) {
      if (adminMessage) adminMessage.textContent = 'Não foi possível carregar o banco de produtos agora.';
    }
  }

  async function saveProductFromForm(form) {
    const id = form.dataset.productId;
    const formData = new FormData(form);
    const payload = {
      name: formData.get('name'),
      category: formData.get('category'),
      price: Number(formData.get('price')),
      stock: Number(formData.get('stock')),
      expiry: formData.get('expiry'),
      ingredients: formData.get('ingredients'),
    };

    const response = await fetch(`/api/products/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      throw new Error(data.error || 'Não foi possível salvar o produto.');
    }

    productCatalog[id] = await response.json();
    renderProducts();
    renderAdminProducts();
  }

  function isSocketAvailable() {
    return socket && socket.connected;
  }

  function showLocalMenu() {
    const menuLines = Object.values(productCatalog).map(item => `${item.name} - ${formatMoney(item.price)}`);
    appendMessage(`Cardápio:
${menuLines.join('\n')}

Para adicionar: use os botões "Adicionar" nos produtos ou a aba Loja.
Para ver o carrinho: acesse a aba de Checkout.
Para finalizar: use o botão de finalizar na aba Confirmar pedido.`, 'system');
  }

  function normalizeText(text) {
    return String(text || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
  }

  function isCatalogRequest(text) {
    const normalized = normalizeText(text);
    return /\b(cardapio|cardapios|menu|menus)\b/.test(normalized);
  }

  function isDeliveryQuestion(text) {
    const normalized = normalizeText(text);
    return /\b(entrega|frete|taxa|taxas|delivery|bairro|bairros|zona|zonas|endereco|rua|lavrinhas|cruzeiro)\b/.test(normalized);
  }

  function isKnownLocalDeliverySearch(text) {
    const normalized = normalizeText(text);
    return /\b(centro|vila paulista|vila canevari|vila paulo romeu|vila celestina|jardim america|jardim europa|vila juvenal|vila washington beleza|portal da mantiqueira|retiro da mantiqueira|vila romana|parque primavera|jardim paraiso|residencial das palmeiras|loteamento residencial vista verde|vila comerciarios|vila brasil|jardim sao jose|jardim imperial|cecap|parque dona arminda candida de jesus|santa cecilia|entre rios|distrito industrial ii|vila pontilhao|jardim residencial dos metalurgicos|vila expedicionarios cruzeirenses|vila crispim|vila suely|lagoa dourada i|lagoa dourada ii|vila novaes|vila loyelo|vila ana rosa novaes|vila regina celia|itagacaba|bairro do norte|area rural de cruzeiro|loteamento bela vista|loteamento colinas da mantiqueira|lavrinhas|pinheiros|capela do jacu|village campestre|jardim mavisou)\b/.test(normalized);
  }

  function isDeliveryRateListQuestion(text) {
    const normalized = normalizeText(text);
    if (/\btaxas?\s+(para|dos|de)\s+(os\s+)?bairros\b/.test(normalized)) {
      return true;
    }
    return /\b(todos|todas|lista|listar|bairros|zonas|tabela)\b/.test(normalized)
      && /\b(taxa|taxas|frete|entrega|delivery)\b/.test(normalized);
  }

  function isGenericDeliveryRateQuestion(text) {
    const normalized = normalizeText(text);
    if (isDeliveryRateListQuestion(text)) return false;
    const asksRate = /\b(taxa|taxas|frete|entrega|delivery)\b/.test(normalized);
    const hasSpecificPlace = /\b(para|bairro|rua|avenida|av\.|travessa|cruzeiro|lavrinhas|centro|jardim|vila|cecap|emba[uú]|lagoa|retiro)\b/.test(normalized);
    return asksRate && !hasSpecificPlace;
  }

  function formatNeighborhoodRateList(data) {
    const items = Array.isArray(data.neighborhoods) ? data.neighborhoods : [];
    if (!items.length) {
      return 'Não há bairros cadastrados para essa cidade.';
    }
    const lines = items.map((item) => `${item.name} - ${item.zone} - ${item.formattedRate || formatMoney(Number(item.rate) || 0)}`);
    return `Taxas de entrega por bairro em ${data.city} (${items.length} bairros):\n${lines.join('\n')}\nSe o bairro não estiver listado, a taxa padrão é ${data.formattedFallbackRate || formatMoney(Number(data.fallbackRate) || 0)}.`;
  }

  function formatDeliveryQuote(data) {
    const neighborhood = data.neighborhood ? `, ${data.neighborhood}` : '';
    const fallback = data.fallback ? ' Usei a taxa padrão dessa cidade/bairro.' : '';
    return `Entrega para ${data.city}${neighborhood} (${data.zone}). Taxa de entrega: ${formatMoney(Number(data.rate) || 0)}.${fallback}`;
  }

  function getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocalização não está disponível neste navegador.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      });
    });
  }

  async function getDeliveryAnswerByGeolocation() {
    if (!isSocketAvailable()) {
      return 'Não consigo calcular por geolocalização sem o servidor. Abra o projeto em http://localhost:3000 ou informe um bairro, por exemplo: "taxa para Centro".';
    }

    try {
      appendMessage('Vou usar sua localização para calcular a taxa. Autorize a permissão do navegador.', 'system');
      const position = await getCurrentPosition();
      const response = await fetch(`${serverBaseUrl}/api/delivery/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        return data.error || 'Não consegui calcular a taxa pela localização. Informe o bairro, por exemplo: "taxa para Centro".';
      }
      return formatDeliveryQuote(data);
    } catch (error) {
      return 'Não consegui acessar sua localização. Você pode informar o bairro, por exemplo: "taxa para Centro".';
    }
  }

  async function getLocalDeliveryAnswer(text) {
    const city = findLocalDeliveryCity(text) || 'Cruzeiro';
    if (isGenericDeliveryRateQuestion(text)) {
      return await getDeliveryAnswerByGeolocation();
    }

    if (isDeliveryRateListQuestion(text)) {
      if (!isSocketAvailable()) {
        return formatLocalNeighborhoodRateList(city);
      }
      try {
        const response = await fetch(`${serverBaseUrl}/api/delivery/neighborhood-rates?city=${encodeURIComponent(city)}`);
        const data = await response.json().catch(() => ({}));
        if (response.ok) {
          return formatNeighborhoodRateList(data);
        }
      } catch (error) {
        return formatLocalNeighborhoodRateList(city);
      }
    }

    if (!isSocketAvailable()) {
      const fallback = findLocalZoneByNeighborhood(text);
      if (fallback) {
        return `Entrega para ${fallback.city}, ${fallback.neighborhood} (${fallback.zone.name}). Taxa de entrega: ${formatMoney(fallback.zone.rate)}.`;
      }
      if (normalizeText(text).includes('cruzeiro')) {
        return formatLocalNeighborhoodRateList('Cruzeiro');
      }
      if (normalizeText(text).includes('lavrinhas')) {
        return formatLocalNeighborhoodRateList('Lavrinhas');
      }
      return 'Atendemos entregas em Cruzeiro e Lavrinhas. Abra o site em http://localhost:3000 para usar o servidor ou envie algo como "taxa para Centro, Cruzeiro".';
    }

    try {
      const response = await fetch(`${serverBaseUrl}/api/delivery/classify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: text, city: text, neighborhood: text }),
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        const neighborhood = data.neighborhood ? `, ${data.neighborhood}` : '';
        const fallback = data.fallback ? ' Usei a taxa padrão dessa cidade/bairro.' : '';
        return `Entrega para ${data.city}${neighborhood} (${data.zone}). Taxa de entrega: ${formatMoney(Number(data.rate) || 0)}.${fallback}`;
      }
    } catch (error) {
      // Mantém a consulta local funcionando quando o servidor não estiver disponível.
    }

    const localFallback = findLocalZoneByNeighborhood(text);
    if (localFallback) {
      return `Entrega para ${localFallback.city}, ${localFallback.neighborhood} (${localFallback.zone.name}). Taxa de entrega: ${formatMoney(localFallback.zone.rate)}.`;
    }
    if (normalizeText(text).includes('cruzeiro')) {
      return formatLocalNeighborhoodRateList('Cruzeiro');
    }
    if (normalizeText(text).includes('lavrinhas')) {
      return formatLocalNeighborhoodRateList('Lavrinhas');
    }
    return 'Atendemos entregas em Cruzeiro e Lavrinhas. Envie algo como "taxa para Centro, Cruzeiro" ou "entrega para Jardim América".';
  }

  function findProductByNameOrId(query) {
    const normalizedQuery = normalizeText(query);
    if (/^p\d+$/.test(normalizedQuery)) {
      return productCatalog[normalizedQuery];
    }

    const exactMatch = Object.values(productCatalog).find((product) => normalizeText(product.name) === normalizedQuery);
    if (exactMatch) return exactMatch;

    const partialMatch = Object.values(productCatalog).find((product) => normalizeText(product.name).includes(normalizedQuery));
    if (partialMatch) return partialMatch;

    return Object.values(productCatalog).find((product) => {
      const words = normalizeText(product.name).split(/\s+/);
      return words.every((word) => normalizedQuery.includes(word) || word.includes(normalizedQuery));
    });
  }

  function showLocalCart() {
    if (localCart.length === 0) {
      appendMessage('Seu carrinho está vazio. Use os botões na aba Loja para adicionar produtos.', 'system');
      return;
    }
    const lines = localCart.map(item => `${item.qty} x ${item.name} - ${formatMoney(item.price * item.qty)}`);
    const total = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    appendMessage('Itens no carrinho:\n' + lines.join('\n') + `\nTotal: ${formatMoney(total)}\nPara finalizar, digite **finalizar**.`, 'system');
  }

  async function finalizeLocalOrder() {
    if (localCart.length === 0) {
      appendMessage('Carrinho vazio.', 'system');
      return;
    }
    const deliveryPayload = getDeliveryPayload();
    const quote = deliveryQuote || await refreshDeliveryQuote(true);
    if (!hasDeliveryFields(deliveryPayload) || !quote) {
      appendMessage('Informe um endereço de entrega válido antes de finalizar.', 'system');
      return;
    }
    if (isSocketAvailable()) {
      // sincroniza e pede para o servidor finalizar (servidor enviará links via chat)
      socket.emit('client cart update', localCart);
      socket.emit('client finalize', { delivery: deliveryPayload, paymentMethod: getSelectedPaymentMethod() });
      appendMessage('Pedido enviado ao servidor. Abra a aba Loja/Chat para ver o link do WhatsApp.', 'system');
      return;
    }
    const orderNumber = Math.floor(100000 + Math.random() * 900000);
    const orderLines = localCart.map(it => `${it.qty} x ${it.name} - ${formatMoney(it.price * it.qty)}`);
    const total = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const orderText = `Pedido #${orderNumber}\n${orderLines.join('\n')}\nEndereço: ${deliveryPayload.address}\nCidade/Bairro: ${quote.city}${quote.neighborhood ? ` - ${quote.neighborhood}` : ''}\nTaxa de entrega: ${formatMoney(quote.rate)}\nTotal: ${formatMoney(total + quote.rate)}\nPor favor, confirme o pedido.`;
    const whatsappUrl = `https://wa.me/5512981920868?text=${encodeURIComponent(orderText)}`;
    appendMessage(`Pedido #${orderNumber} finalizado! Total ${formatMoney(total)}.`, 'system');
    appendMessage('Link para WhatsApp: ' + whatsappUrl, 'system');
    localCart = [];
    currentCoupon = null;
    if (couponCodeInput) couponCodeInput.value = '';
    if (couponMessage) couponMessage.textContent = '';
    updateCartUI();
    updateCheckoutSummary();
  }

  async function handleLocalChatMessage(text) {
    const lower = text.toLowerCase();
    if (isCatalogRequest(lower)) {
      showLocalMenu();
      return true;
    }
    if (isDeliveryQuestion(text) || isKnownLocalDeliverySearch(text)) {
      appendMessage(await getLocalDeliveryAnswer(text), 'bot');
      return true;
    }
    if (lower === 'pedido') {
      appendMessage('Use a aba Loja e os botões "Adicionar" para montar seu pedido.', 'system');
      return true;
    }
    if (lower.includes('ingrediente') || lower.includes('ingredientes') || lower.includes('validade') || lower.includes('vencimento') || lower.includes('estoque') || lower.includes('disponível') || lower.includes('disponivel') || lower.includes('quantidade')) {
      const productQuery = text.replace(/.*(?:ingredientes?|validade|vencimento|estoque|dispon[ií]vel|quantidade) (?:do|da|de)?\s*/i, '').trim();
      let prod = null;
      if (productQuery) prod = findProductByNameOrId(productQuery);
      if (!prod) prod = findProductByNameOrId(text);
      if (prod) {
        if (lower.includes('ingrediente')) {
          appendMessage(`Ingredientes de ${prod.name}: ${prod.ingredients || 'Não informado'}`, 'bot');
          return true;
        }
        if (lower.includes('validade') || lower.includes('vencimento')) {
          appendMessage(`Validade de ${prod.name}: ${prod.expiry || 'Não informado'}`, 'bot');
          return true;
        }
        if (lower.includes('estoque') || lower.includes('disponível') || lower.includes('disponivel') || lower.includes('quantidade')) {
          appendMessage(`Estoque de ${prod.name}: ${prod.stock} unidade(s) disponível(is).`, 'bot');
          return true;
        }
      }
      appendMessage('Não consegui identificar o produto localmente. Verifique o nome e tente novamente.', 'system');
      return true;
    }
    // Não aceitamos mais adicionar produtos via chat. Use os botões na interface.
    if (/adicionar\b|comprar\b|quero\b/.test(lower)) {
      appendMessage('Pedidos devem ser feitos pela interface (botões). Use a aba Loja.', 'system');
      return true;
    }
    if (lower.includes('carrinho')) {
      showLocalCart();
      return true;
    }
    if (lower.includes('finalizar') || lower.includes('checkout') || lower.includes('fechar')) {
      appendMessage('Use o botão de finalizar na aba Confirmar pedido para enviar seu pedido.', 'system');
      return true;
    }
    if (lower.includes('ajuda') || lower.includes('help')) {
      appendMessage('Você pode pedir: **cardápio**, **qual minha taxa?** para usar geolocalização, consultar **taxa para Centro**, pedir **taxas para os bairros**, perguntar ingredientes, validade ou estoque, e montar o pedido pela aba Produtos.', 'system');
      return true;
    }
    return false;
  }

  function formatMoney(value) {
    return `R$${value.toFixed(2).replace('.', ',')}`;
  }

  function getDeliveryPayload() {
    return {
      address: deliveryAddressInput ? deliveryAddressInput.value.trim() : '',
      city: deliveryCityInput ? deliveryCityInput.value.trim() : '',
      neighborhood: deliveryNeighborhoodInput ? deliveryNeighborhoodInput.value.trim() : '',
      complement: deliveryComplementInput ? deliveryComplementInput.value.trim() : '',
    };
  }

  function hasDeliveryFields(payload = getDeliveryPayload()) {
    return Boolean(payload.address && payload.city && payload.neighborhood);
  }

  function setDeliveryStatus(message, quote = null) {
    if (deliveryMessage) {
      deliveryMessage.textContent = message;
    }
    deliveryQuote = quote;
    updateCheckoutSummary();
  }

  async function refreshDeliveryQuote(force = false) {
    const payload = getDeliveryPayload();
    if (!hasDeliveryFields(payload)) {
      if (force) {
        setDeliveryStatus('Informe endereço, cidade e bairro para calcular a entrega.');
      } else {
        deliveryQuote = null;
        if (checkoutDeliveryFeeElement) checkoutDeliveryFeeElement.textContent = 'R$0,00';
        updateCheckoutSummary();
      }
      return null;
    }

    try {
      const response = await fetch('/api/delivery/classify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDeliveryStatus(data.error || 'Não foi possível calcular a taxa deste endereço.');
        return null;
      }

      const quote = {
        ...data,
        rate: Number(data.rate) || 0,
        address: payload.address,
        complement: payload.complement,
      };
      const fallbackText = quote.fallback ? ' Taxa padrão aplicada.' : '';
      setDeliveryStatus(`${quote.zone}: ${formatMoney(quote.rate)}.${fallbackText}`, quote);
      return quote;
    } catch (error) {
      setDeliveryStatus('Não foi possível consultar a entrega agora.');
      return null;
    }
  }

  function scheduleDeliveryQuote() {
    if (deliveryQuoteTimer) {
      clearTimeout(deliveryQuoteTimer);
    }
    deliveryQuoteTimer = setTimeout(() => {
      refreshDeliveryQuote(false);
    }, 500);
  }

  function updateCartUI() {
    if (!cartItemsContainer) return;
    if (localCart.length === 0) {
      cartItemsContainer.innerHTML = '<p>Seu carrinho é gerenciado pela interface. Use os botões para adicionar produtos.</p>';
      cartTotalElement.textContent = 'R$0,00';
      checkoutButton.disabled = true;
      updateCheckoutSummary();
      if (isSocketAvailable()) socket.emit('client cart update', localCart);
      return;
    }

    cartItemsContainer.innerHTML = localCart.map(item => {
      return `<div class="cart-item" data-product-id="${item.id}">
        <div class="cart-item-info">
          <strong>${item.name}</strong>
          <span>${formatMoney(item.price)} x ${item.qty} = ${formatMoney(item.price * item.qty)}</span>
        </div>
        <div class="cart-item-actions">
          <button type="button" class="cart-qty-button" data-action="decrease" data-product-id="${item.id}">−</button>
          <span class="cart-qty">${item.qty}</span>
          <button type="button" class="cart-qty-button" data-action="increase" data-product-id="${item.id}">+</button>
          <button type="button" class="cart-remove" data-action="remove" data-product-id="${item.id}">Remover</button>
        </div>
      </div>`;
    }).join('');

    const total = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    cartTotalElement.textContent = formatMoney(total);
    checkoutButton.disabled = false;
    updateCheckoutSummary();
    if (isSocketAvailable()) socket.emit('client cart update', localCart);
  }

  function addToCart(id, qty = 1) {
    const product = productCatalog[id];
    if (!product) return;
    if (product.stock <= 0) {
      appendMessage(`${product.name} está sem estoque no momento.`, 'system');
      return;
    }
    const existing = localCart.find(item => item.id === id);
    if (existing) {
      existing.qty = Math.min(product.stock, existing.qty + qty);
    } else {
      localCart.push({ ...product, qty: Math.min(product.stock, qty) });
    }
    updateCartUI();
  }

  function setCartQuantity(id, qty) {
    const item = localCart.find(item => item.id === id);
    if (!item) return;
    const product = productCatalog[id];
    const maxQty = product ? product.stock : qty;
    item.qty = Math.max(1, Math.min(maxQty, qty));
    updateCartUI();
  }

  function removeFromCart(id) {
    localCart = localCart.filter(item => item.id !== id);
    updateCartUI();
  }

  function updateCheckoutSummary() {
    const checkoutCartItems = document.getElementById('checkoutCartItems');
    const checkoutCartTotal = document.getElementById('checkoutCartTotal');
    const checkoutDiscount = document.getElementById('checkoutDiscount');
    if (!checkoutCartItems || !checkoutCartTotal || !checkoutDiscount) return;
    const deliveryFee = deliveryQuote ? Number(deliveryQuote.rate) || 0 : 0;
    if (localCart.length === 0) {
      checkoutCartItems.innerHTML = '<p>Nenhum item no carrinho ainda.</p>';
      checkoutCartTotal.textContent = 'R$0,00';
      checkoutDiscount.textContent = 'R$0,00';
      if (checkoutDeliveryFeeElement) checkoutDeliveryFeeElement.textContent = 'R$0,00';
      if (finalizeOrderButton) {
        finalizeOrderButton.disabled = true;
      }
      return;
    }

    checkoutCartItems.innerHTML = localCart.map(item => `
      <p>${item.qty} x ${item.name} — ${formatMoney(item.price * item.qty)}</p>
    `).join('');
    const changeNeeded = selectedPaymentMethod === 'dinheiro' && getSelectedChangeNeeded();
    const changeAmount = changeNeeded && changeAmountInput ? changeAmountInput.value.trim() : '';
    if (changeNeeded) {
      checkoutCartItems.innerHTML += `<p>Troco ${changeAmount ? `para: ${changeAmount}` : 'necessário'}</p>`;
    }
    const total = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const discount = selectedPaymentMethod === 'pix' && currentCoupon && currentCoupon.discountPercent ? total * currentCoupon.discountPercent : 0;
    if (checkoutPaymentMethodElement) {
      checkoutPaymentMethodElement.textContent = selectedPaymentMethod === 'pix' ? 'PIX' : selectedPaymentMethod === 'cartao' ? 'Cartão' : 'Dinheiro';
    }
    checkoutDiscount.textContent = formatMoney(discount);
    if (checkoutDeliveryFeeElement) {
      checkoutDeliveryFeeElement.textContent = deliveryQuote ? formatMoney(deliveryFee) : 'Informe o endereço';
    }
    checkoutCartTotal.textContent = formatMoney(total - discount + deliveryFee);
    if (finalizeOrderButton) {
      finalizeOrderButton.disabled = localCart.length === 0 || !deliveryQuote;
    }
  }

  function getSelectedPaymentMethod() {
    const selected = document.querySelector('input[name="paymentMethod"]:checked');
    return selected ? selected.value : 'pix';
  }

  function getSelectedChangeNeeded() {
    const selected = document.querySelector('input[name="changeNeeded"]:checked');
    return selected ? selected.value === 'yes' : false;
  }

  function updateChangeSectionVisibility() {
    if (selectedPaymentMethod === 'dinheiro') {
      if (changePanel) changePanel.classList.remove('hidden');
      if (!getSelectedChangeNeeded() && changeAmountContainer) changeAmountContainer.classList.add('hidden');
    } else {
      if (changePanel) changePanel.classList.add('hidden');
      if (changeAmountContainer) changeAmountContainer.classList.add('hidden');
      if (changeAmountInput) changeAmountInput.value = '';
      if (changeNeededInputs.length > 0) {
        changeNeededInputs.forEach((input) => {
          if (input.value === 'no') {
            input.checked = true;
          }
        });
      }
    }
  }

  function handlePaymentMethodChange() {
    selectedPaymentMethod = getSelectedPaymentMethod();
    if (currentCoupon && selectedPaymentMethod !== 'pix') {
      currentCoupon = null;
      couponMessage.textContent = 'Cupom só pode ser aplicado quando o pagamento for via PIX.';
    } else if (selectedPaymentMethod === 'pix' && couponMessage && couponMessage.textContent.includes('Cupom só pode ser aplicado')) {
      couponMessage.textContent = '';
    }
    updateChangeSectionVisibility();
    updateCheckoutSummary();
  }

  function handleChangeNeededChange() {
    const changeNeeded = getSelectedChangeNeeded();
    if (changeAmountContainer) {
      changeAmountContainer.classList.toggle('hidden', !changeNeeded);
    }
    if (!changeNeeded && changeAmountInput) {
      changeAmountInput.value = '';
    }
    updateCheckoutSummary();
  }

  function validateLocalCoupon(code, total, paymentMethod) {
    const normalized = String(code || '').trim().toUpperCase();
    if (!normalized) {
      return { valid: false, message: 'Digite um código de cupom.' };
    }

    if (paymentMethod !== 'pix') {
      return { valid: false, message: 'O cupom só pode ser aplicado para pagamento via PIX.' };
    }

    if (normalized === 'PRIMEIRO') {
      if (total < 25) {
        return { valid: false, message: 'O cupom PRIMEIRO exige pedido mínimo de R$25,00.' };
      }
      return { valid: true, discountPercent: 0.1, code: 'PRIMEIRO', message: '10% de desconto aplicado.' };
    }

    if (normalized === 'ATELIE5') {
      return { valid: true, discountPercent: 0.05, code: 'ATELIE5', message: '5% de desconto aplicado.' };
    }

    return { valid: false, message: 'Cupom inválido.' };
  }

  function applyLocalCoupon(code) {
    const total = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    if (total === 0) {
      couponMessage.textContent = 'Adicione itens ao carrinho antes de aplicar um cupom.';
      currentCoupon = null;
      updateCheckoutSummary();
      return;
    }

    const paymentMethod = getSelectedPaymentMethod();
    const result = validateLocalCoupon(code, total, paymentMethod);
    if (result.valid) {
      currentCoupon = { code: result.code, discountPercent: result.discountPercent };
      couponMessage.textContent = result.message;
    } else {
      currentCoupon = null;
      couponMessage.textContent = result.message;
    }
    updateCheckoutSummary();
  }

  async function finalizeOrder() {
    if (localCart.length === 0) {
      couponMessage.textContent = 'Seu carrinho está vazio. Adicione itens antes de finalizar.';
      return;
    }

    const deliveryPayload = getDeliveryPayload();
    const quote = deliveryQuote || await refreshDeliveryQuote(true);
    if (!hasDeliveryFields(deliveryPayload) || !quote) {
      couponMessage.textContent = 'Informe um endereço de entrega válido antes de finalizar.';
      return;
    }

    const orderNumber = Math.floor(100000 + Math.random() * 900000);
    const orderLines = localCart.map(item => `${item.qty} x ${item.name} - ${formatMoney(item.price * item.qty)}`);
    const subtotal = localCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const paymentMethod = getSelectedPaymentMethod();
    const changeNeeded = paymentMethod === 'dinheiro' && getSelectedChangeNeeded();
    const changeAmount = changeNeeded && changeAmountInput ? changeAmountInput.value.trim() : '';
    if (paymentMethod === 'dinheiro' && changeNeeded && !changeAmount) {
      couponMessage.textContent = 'Informe o valor do troco antes de finalizar.';
      return;
    }
    const discount = paymentMethod === 'pix' && currentCoupon && currentCoupon.discountPercent ? subtotal * currentCoupon.discountPercent : 0;
    const deliveryFee = Number(quote.rate) || 0;
    const total = subtotal - discount + deliveryFee;
    const orderText = [
      `Pedido #${orderNumber}`,
      ...orderLines,
      '',
      `Endereço: ${deliveryPayload.address}`,
      deliveryPayload.complement ? `Complemento: ${deliveryPayload.complement}` : null,
      `Cidade/Bairro: ${quote.city}${quote.neighborhood ? ` - ${quote.neighborhood}` : ''}`,
      `Zona de entrega: ${quote.zone}`,
      `Taxa de entrega: ${formatMoney(deliveryFee)}`,
      '',
      `Subtotal: ${formatMoney(subtotal)}`,
      `Pagamento: ${paymentMethod === 'pix' ? 'PIX' : paymentMethod === 'cartao' ? 'Cartão' : 'Dinheiro'}`,
      changeNeeded ? `Troco para: ${changeAmount}` : null,
      currentCoupon ? `Cupom: ${currentCoupon.code}` : null,
      discount > 0 ? `Desconto: ${formatMoney(discount)}` : null,
      `Total: ${formatMoney(total)}`,
      '',
      'Por favor, confirme o pedido.'
    ].filter(Boolean).join('\n');

    if (isSocketAvailable()) {
      socket.emit('client cart update', localCart);
      socket.emit('client finalize', {
        delivery: deliveryPayload,
        paymentMethod,
        changeAmount: changeNeeded ? changeAmount : '',
      });
      appendMessage(`Pedido #${orderNumber} enviado ao servidor. Aguarde o link no chat.`, 'system');
      // não limpar ainda; o servidor limpará após confirmar
      return;
    }

    const whatsappUrl = `https://wa.me/5512981920868?text=${encodeURIComponent(orderText)}`;
    window.open(whatsappUrl, '_blank');
    appendMessage(`Pedido #${orderNumber} pronto. Abra o WhatsApp para enviar ao número (12) 98192-0868.`, 'system');
    localCart = [];
    currentCoupon = null;
    deliveryQuote = null;
    if (couponCodeInput) couponCodeInput.value = '';
    if (couponMessage) couponMessage.textContent = '';
    updateCartUI();
    updateCheckoutSummary();
  }

  function tryParseAddCommand(text) {
    let normalized = normalizeText(text);
    let qty = 1;
    const qtyMatch = normalized.match(/(\d+)(?!.*\d)/);
    if (qtyMatch) {
      qty = parseInt(qtyMatch[1], 10);
      normalized = normalized.replace(qtyMatch[0], '').trim();
    }

    normalized = normalized.replace(/^(adicionar|add|comprar|quero comprar|quero|gostaria de|gostaria|vou querer|por favor|por gentileza)\s+/,'').trim();
    normalized = normalized.replace(/^um\s+|^uma\s+|^dois\s+|^duas\s+|^tr[eê]s\s+|^quatro\s+|^cinco\s+|^seis\s+|^sete\s+|^oito\s+|^nove\s+|^dez\s+/, '').trim();

    const product = findProductByNameOrId(normalized);
    if (!product) return false;

    addToCart(product.id, qty);
    return true;
  }

  function mdToHtml(text) {
    const escaped = text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    const bolded = escaped.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    return bolded.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  }

  function appendMessage(text, cls = 'bot') {
    const li = document.createElement('li');
    li.className = cls;
    li.innerHTML = mdToHtml(text);
    messages.appendChild(li);
    messages.scrollTop = messages.scrollHeight;
  }

  function getLocalAccounts() {
    try {
      return JSON.parse(localStorage.getItem('atelierLocalAccounts') || '[]');
    } catch {
      return [];
    }
  }

  function saveLocalAccounts(accounts) {
    localStorage.setItem('atelierLocalAccounts', JSON.stringify(accounts));
  }

  function findLocalUserByEmail(email) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    return getLocalAccounts().find((user) => String(user.email || '').trim().toLowerCase() === normalizedEmail);
  }

  function findLocalUserByToken(token) {
    if (!token) return null;
    return getLocalAccounts().find((user) => user.sessionToken === token);
  }

  function generateLocalReferralCode() {
    return `ATELIE${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  }

  function registerLocalAccount({ email, password, confirmPassword, whatsapp, referralCode }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const trimmedWhatsapp = String(whatsapp || '').replace(/\D/g, '');
    const trimmedReferral = String(referralCode || '').trim();

    if (!normalizedEmail || !password || !confirmPassword || !trimmedWhatsapp) {
      registerMessage.textContent = 'Preencha todos os campos obrigatórios.';
      return;
    }
    if (password !== confirmPassword) {
      registerMessage.textContent = 'As senhas devem coincidir.';
      return;
    }
    if (findLocalUserByEmail(normalizedEmail)) {
      registerMessage.textContent = 'Já existe uma conta com esse email.';
      return;
    }
    if (!/^\d{10,15}$/.test(trimmedWhatsapp)) {
      registerMessage.textContent = 'Informe um telefone WhatsApp válido apenas com números.';
      return;
    }

    const accounts = getLocalAccounts();
    const newUser = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      email: normalizedEmail,
      password,
      whatsapp: trimmedWhatsapp,
      referralCode: generateLocalReferralCode(),
      sessionToken: `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`,
      hasOrdered: false,
      usedCoupons: [],
      availableCoupons: [],
      createdAt: Date.now(),
    };

    if (trimmedReferral) {
      const referrer = accounts.find((user) => user.referralCode === trimmedReferral);
      if (referrer && referrer.id !== newUser.id && !referrer.availableCoupons.includes('ATELIE5')) {
        referrer.availableCoupons.push('ATELIE5');
      }
    }

    accounts.push(newUser);
    saveLocalAccounts(accounts);
    setUser(newUser);
    registerMessage.textContent = 'Cadastro realizado com sucesso.';
    appendMessage('Cadastro realizado. Você está logado.', 'system');
    setActiveTab('account');
  }

  function loginLocalAccount({ email, password }) {
    const user = findLocalUserByEmail(email);
    if (!user || user.password !== password) {
      loginMessage.textContent = 'Email ou senha incorretos.';
      return;
    }
    user.sessionToken = `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    const accounts = getLocalAccounts().map((acct) => (acct.email === user.email ? user : acct));
    saveLocalAccounts(accounts);
    setUser(user);
    loginMessage.textContent = 'Login realizado com sucesso.';
    appendMessage('Login realizado com sucesso.', 'system');
    setActiveTab('account');
  }

  function authenticateLocalSession(token) {
    const user = findLocalUserByToken(token);
    if (user) {
      setUser(user);
    }
  }

  function setUser(user) {
    currentUser = user;
    if (user) {
      sessionToken = user.sessionToken || null;
      if (sessionToken) {
        localStorage.setItem('atelierSession', sessionToken);
      }
    } else {
      sessionToken = null;
      currentCoupon = null;
      localStorage.removeItem('atelierSession');
      couponMessage.textContent = '';
      if (checkoutDiscountElement) checkoutDiscountElement.textContent = 'R$0,00';
    }
    updateAccountUI();
    updateReferralUI();
  }

  function updateAccountUI() {
    if (!accountStatus) return;
    if (currentUser) {
      accountStatus.innerHTML = `
        <p>Conectado como <strong>${currentUser.email}</strong>.</p>
        <p>WhatsApp: <strong>${currentUser.whatsapp}</strong>.</p>
        <p>Código de indicação: <strong>${currentUser.referralCode}</strong>.</p>
        <p>Use o campo de cupons no checkout e finalize pela aba Confirmar pedido.</p>
      `;
      logoutButton.classList.remove('hidden');
      referralButton.disabled = false;
      referralInfo.textContent = 'Clique no botão para gerar seu link de indicação.';
    } else {
      accountStatus.innerHTML = '<p>Faça login ou crie uma conta para usar cupons, gerar link de indicação e receber confirmação no WhatsApp.</p>';
      logoutButton.classList.add('hidden');
      referralButton.disabled = true;
      referralInfo.textContent = 'Faça login para gerar seu link.';
      referralLinkOutput.textContent = '';
    }
  }

  function updateReferralUI() {
    if (!referralInfo || !referralLinkOutput) return;
    if (!currentUser) {
      referralInfo.textContent = 'Faça login para gerar seu link.';
      referralLinkOutput.textContent = '';
      return;
    }
    if (referralLinkOutput.textContent) {
      referralInfo.textContent = 'Compartilhe seu link com amigos. Você ganha o cupom Atelie5 quando alguém se cadastrar pelo link.';
    } else {
      referralInfo.textContent = 'Clique em gerar link para criar sua indicação exclusiva.';
    }
  }

  function setActiveTab(tabId) {
    Object.values(pages).forEach(page => page.classList.add('hidden'));
    pages[tabId].classList.remove('hidden');
    tabButtons.forEach(button => {
      if (button.dataset.tab === tabId) {
        button.classList.add('active');
      } else {
        button.classList.remove('active');
      }
    });
  }

  function unlockCheckout() {
    if (checkoutUnlocked) return;
    checkoutUnlocked = true;
    if (checkoutButton) {
      checkoutButton.disabled = false;
      checkoutButton.classList.remove('disabled');
    }
  }

  function openChatPanel() {
    chatPanel.classList.remove('hidden');
    input.focus();
  }

  function closeChatPanel() {
    chatPanel.classList.add('hidden');
  }

  if (typeof io !== 'undefined') {
    socket = io(serverBaseUrl || undefined);
    socket.on('connect', () => {
      socketConnected = true;
      appendMessage('Chat conectado.', 'system');
      if (sessionToken) {
        authenticateLocalSession(sessionToken);
      }
      // sincroniza carrinho local com servidor ao conectar
      if (localCart && localCart.length > 0) {
        socket.emit('client cart update', localCart);
      }
    });
    socket.on('disconnect', () => {
      socketConnected = false;
      appendMessage('Recurso de servidor indisponível. O chat continua disponível apenas para dúvidas; pedidos devem ser feitos pela interface.', 'system');
      if (sessionToken) {
        authenticateLocalSession(sessionToken);
      }
    });
    socket.on('connect_error', () => {
      socketConnected = false;
      appendMessage('A conexão com o servidor falhou. O chat fica disponível apenas para dúvidas; pedidos pela interface.', 'system');
      if (sessionToken) {
        authenticateLocalSession(sessionToken);
      }
    });
    socket.on('bot message', (msg) => {
      appendMessage(msg, 'bot');
      if (msg.includes('Pedido pronto para WhatsApp') || msg.includes('Pedido confirmado!') || msg.includes('Pedido finalizado!')) {
        unlockCheckout();
        updateCheckoutSummary();
        setActiveTab('checkout');
      }
    });
    socket.on('cart update', (cart) => {
      localCart = Array.isArray(cart) ? cart : [];
      updateCartUI();
      updateCheckoutSummary();
    });

    socket.on('auth success', (data) => {
      setUser(data.user);
      if (data.message) {
        appendMessage(data.message, 'system');
      }
    });

    socket.on('auth failure', (message) => {
      appendMessage(message, 'system');
    });

    socket.on('register success', (user) => {
      setUser(user);
      if (registerMessage) registerMessage.textContent = 'Cadastro realizado com sucesso.';
      appendMessage('Cadastro realizado. Você está logado.', 'system');
      setActiveTab('account');
    });

    socket.on('register error', (message) => {
      if (registerMessage) registerMessage.textContent = message;
    });

    socket.on('login success', (user) => {
      setUser(user);
      if (loginMessage) loginMessage.textContent = 'Login realizado com sucesso.';
      appendMessage('Login realizado com sucesso.', 'system');
      setActiveTab('account');
    });

    socket.on('login error', (message) => {
      if (loginMessage) loginMessage.textContent = message;
    });

    socket.on('user data', (user) => {
      setUser(user);
    });

    socket.on('coupon status', (status) => {
      couponMessage.textContent = status.message || '';
      if (status.success && status.coupon) {
        currentCoupon = status.coupon;
      } else {
        currentCoupon = null;
      }
      updateCheckoutSummary();
    });

    socket.on('catalog update', (products) => {
      setCatalog(products);
    });

    socket.on('referral link', ({ link, error }) => {
      if (error) {
        referralInfo.textContent = error;
        referralLinkOutput.textContent = '';
      } else {
        referralLinkOutput.textContent = link;
        updateReferralUI();
      }
    });

    socket.emit('authenticate', { token: sessionToken, referralCode });
  } else {
    appendMessage('Chat pronto! Use "cardápio" para ver o menu ou pergunte sobre ingredientes, validade ou estoque. Use a aba Produtos para montar seu pedido.', 'system');
    if (sessionToken) {
      authenticateLocalSession(sessionToken);
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const value = input.value.trim();
    if (!value) return;
    appendMessage(value, 'user');

    if (isDeliveryQuestion(value) || isKnownLocalDeliverySearch(value)) {
      appendMessage(await getLocalDeliveryAnswer(value), 'bot');
    } else if (isSocketAvailable()) {
      socket.emit('user message', value);
    } else if (!await handleLocalChatMessage(value)) {
      appendMessage('Mensagem não reconhecida. Use "cardápio" ou pergunte sobre ingredientes, validade ou estoque. Para pedidos, utilize a aba Produtos.', 'system');
    }

    input.value = '';
    input.focus();
  });

  closeChat.addEventListener('click', closeChatPanel);

  tabButtons.forEach((button) => {
    const target = button.dataset.tab;
    if (!target || !pages[target]) return;
    if (target === 'shop') return; // Produtos só via "Abrir Produtos" na home
    
    button.addEventListener('click', (event) => {
      event.preventDefault();
      if (button.disabled) return;
      setActiveTab(target);
    });
  });

  document.querySelectorAll('button[data-tab-target]').forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();
      const target = button.dataset.tabTarget;
      if (!target || !pages[target]) return;
      setActiveTab(target);
      if (target === 'shop') {
        openChatPanel();
      }
    });
  });

  document.querySelectorAll('button[data-action="open-chat"]').forEach((button) => {
    button.addEventListener('click', () => {
      setActiveTab('shop');
      openChatPanel();
    });
  });

  if (productCategoriesContainer) {
    productCategoriesContainer.addEventListener('click', (event) => {
      const button = event.target.closest('.product-action');
      if (!button) return;
      const id = button.dataset.productId;
      const product = productCatalog[id];
      // Adiciona produto via UI e sincroniza com o servidor se conectado
      addToCart(id, 1);
      appendMessage(`Adicionado 1 x ${product ? product.name : id} ao carrinho.`, 'system');
      if (isSocketAvailable()) {
        socket.emit('client cart update', localCart);
      }
      // mostra aba loja para feedback
      setActiveTab('shop');
      openChatPanel();
    });
  }

  if (adminProductsContainer) {
    adminProductsContainer.addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.target.closest('.admin-product-form');
      if (!form) return;
      try {
        await saveProductFromForm(form);
        if (adminMessage) adminMessage.textContent = 'Produto salvo com sucesso.';
      } catch (error) {
        if (adminMessage) adminMessage.textContent = error.message || 'Erro ao salvar produto.';
      }
    });
  }

  if (registerForm) {
    registerForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = registerEmail.value.trim();
      const password = registerPassword.value.trim();
      const confirmPassword = registerConfirmPassword.value.trim();
      const whatsapp = registerWhatsapp.value.trim();
      const referral = registerReferral.value.trim();
      if (!email || !password || !confirmPassword || !whatsapp) {
        registerMessage.textContent = 'Preencha todos os campos obrigatórios.';
        return;
      }
      if (password !== confirmPassword) {
        registerMessage.textContent = 'As senhas devem coincidir.';
        return;
      }
      if (isSocketAvailable()) {
        socket.emit('register', { email, password, confirmPassword, whatsapp, referralCode: referral });
      } else {
        registerLocalAccount({ email, password, confirmPassword, whatsapp, referralCode: referral });
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = loginEmail.value.trim();
      const password = loginPassword.value.trim();
      if (!email || !password) {
        loginMessage.textContent = 'Informe e-mail e senha.';
        return;
      }
      if (isSocketAvailable()) {
        socket.emit('login', { email, password });
      } else {
        loginLocalAccount({ email, password });
      }
    });
  }

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      if (socket) {
        socket.emit('logout');
      }
      setUser(null);
    });
  }

  if (applyCouponButton) {
    applyCouponButton.addEventListener('click', () => {
      const code = couponCodeInput.value.trim();
      if (!code) {
        couponMessage.textContent = 'Digite um código de cupom.';
        return;
      }
      if (isSocketAvailable()) {
        socket.emit('apply coupon', code);
      } else {
        applyLocalCoupon(code);
      }
    });
  }

  if (paymentMethodInputs.length > 0) {
    paymentMethodInputs.forEach((input) => {
      input.addEventListener('change', handlePaymentMethodChange);
    });
  }

  [deliveryAddressInput, deliveryCityInput, deliveryNeighborhoodInput, deliveryComplementInput].forEach((input) => {
    if (!input) return;
    input.addEventListener('input', () => {
      if (input === deliveryAddressInput || input === deliveryCityInput || input === deliveryNeighborhoodInput) {
        deliveryQuote = null;
        scheduleDeliveryQuote();
      } else {
        updateCheckoutSummary();
      }
    });
    input.addEventListener('blur', () => {
      refreshDeliveryQuote(false);
    });
  });

  if (changeNeededInputs.length > 0) {
    changeNeededInputs.forEach((input) => {
      input.addEventListener('change', handleChangeNeededChange);
    });
  }

  if (changeAmountInput) {
    changeAmountInput.addEventListener('input', updateCheckoutSummary);
  }

  if (toggleLoginPassword) {
    toggleLoginPassword.addEventListener('change', () => {
      const loginPwd = document.getElementById('loginPassword');
      if (loginPwd) {
        loginPwd.type = toggleLoginPassword.checked ? 'text' : 'password';
      }
    });
  }

  if (toggleRegisterPassword) {
    toggleRegisterPassword.addEventListener('change', () => {
      const registerPwd = document.getElementById('registerPassword');
      const confirmPwd = document.getElementById('registerConfirmPassword');
      if (registerPwd) {
        registerPwd.type = toggleRegisterPassword.checked ? 'text' : 'password';
      }
      if (confirmPwd) {
        confirmPwd.type = toggleRegisterPassword.checked ? 'text' : 'password';
      }
    });
  }

  if (finalizeOrderButton) {
    finalizeOrderButton.addEventListener('click', () => {
      finalizeOrder();
    });
  }

  if (referralButton) {
    referralButton.addEventListener('click', () => {
      if (!currentUser) {
        referralInfo.textContent = 'Faça login antes de gerar seu link.';
        return;
      }
      if (socket) {
        socket.emit('request referral link');
      }
    });
  }

  if (checkoutButton) {
    checkoutButton.addEventListener('click', () => {
      if (localCart.length === 0) return;
      unlockCheckout();
      updateCheckoutSummary();
      setActiveTab('checkout');
    });
  }

  if (cartItemsContainer) {
    cartItemsContainer.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      const id = button.dataset.productId;
      if (!id) return;
      if (action === 'increase') {
        const item = localCart.find(item => item.id === id);
        if (item) setCartQuantity(id, item.qty + 1);
      }
      if (action === 'decrease') {
        const item = localCart.find(item => item.id === id);
        if (item) setCartQuantity(id, item.qty - 1);
      }
      if (action === 'remove') {
        removeFromCart(id);
      }
    });
  }


  updateCartUI();
  updateCheckoutSummary();
  renderProducts();
  renderAdminProducts();
  loadProductsFromDatabase();
  setActiveTab('shop');
  openChatPanel();
  appendMessage('Chat online. Use o chat para fazer seu pedido com rapidez.', 'system');
});
