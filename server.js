const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const USER_DATA_FILE = path.join(__dirname, 'users.json');
const PRODUCT_DATA_FILE = path.join(__dirname, 'products.json');
const DELIVERY_DATA_FILE = path.join(__dirname, 'delivery-zones.json');

function loadUsers() {
  try {
    return JSON.parse(fs.readFileSync(USER_DATA_FILE, 'utf8')) || [];
  } catch (error) {
    return [];
  }
}

function saveUsers() {
  fs.writeFileSync(USER_DATA_FILE, JSON.stringify(users, null, 2));
}

const defaultCatalog = [
  { id: 'p1', category: 'Pavê', name: 'Pavê de Ouro Branco', price: 12.5, stock: 10, ingredients: 'Creme à base de leite condensado, creme de leite, amido de milho, essência de baunilha; camadas de bolacha de maisena; finalizado com bombom Ouro Branco salpicado por cima', expiry: '7 dias' },
  { id: 'p2', category: 'Cones', name: 'Cone trufado de Kinder bueno', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio com creme à base de leite condensado, creme de leite e amido de milho; pedaços de biscoito Kinder Bueno; camada de creme de avelã', expiry: '7 dias' },
  { id: 'p3', category: 'Cones', name: 'Cone trufado de Oreo', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio com creme à base de leite condensado, creme de leite e recheio da bolacha Oreo; camadas de creme de avelã', expiry: '7 dias' },
  { id: 'p4', category: 'Cones', name: 'Cone trufado de Prestigio', price: 9.5, stock: 10, ingredients: 'Casquinha com calda de chocolate meio amargo; recheio tipo prestígio composto por leite condensado, creme de leite, amido de milho e coco ralado', expiry: '7 dias' },
  { id: 'p5', category: 'Cookies', name: 'Cookie recheado com creme de avelã', price: 9.5, stock: 10, ingredients: 'Cookie de massa amanteigada com gotas de chocolate, recheado com creme de avelã', expiry: '7 dias' }
];

function normalizeProduct(product) {
  return {
    id: String(product.id || '').trim().toLowerCase(),
    category: String(product.category || 'Outros').trim(),
    name: String(product.name || '').trim(),
    price: Number(product.price) || 0,
    stock: Math.max(0, parseInt(product.stock, 10) || 0),
    ingredients: String(product.ingredients || '').trim(),
    expiry: String(product.expiry || '').trim(),
  };
}

function loadProducts() {
  try {
    const products = JSON.parse(fs.readFileSync(PRODUCT_DATA_FILE, 'utf8'));
    if (Array.isArray(products) && products.length > 0) {
      return products.map(normalizeProduct).filter((product) => product.id && product.name);
    }
  } catch (error) {
    fs.writeFileSync(PRODUCT_DATA_FILE, JSON.stringify(defaultCatalog, null, 2));
  }
  return defaultCatalog.map(normalizeProduct);
}

function saveProducts() {
  fs.writeFileSync(PRODUCT_DATA_FILE, JSON.stringify(catalog, null, 2));
}

const defaultDeliveryZones = {
  cities: [
    {
      name: 'Cruzeiro',
      state: 'SP',
      zones: [
        { name: 'Região Central', rate: 6, neighborhoods: ['Centro', 'Vila Paulista', 'Vila Canevari', 'Vila Paulo Romeu', 'Vila Celestina'] },
        { name: 'Região Norte', rate: 10, neighborhoods: ['Jardim América', 'Jardim Europa', 'Vila Juvenal', 'Vila Washington Beleza', 'Portal da Mantiqueira', 'Retiro da Mantiqueira'] },
        { name: 'Região Sul', rate: 11, neighborhoods: ['Vila Romana', 'Parque Primavera', 'Jardim Paraíso', 'Residencial das Palmeiras', 'Loteamento Residencial Vista Verde', 'Vila Comerciários'] },
        { name: 'Região Leste', rate: 12, neighborhoods: ['Vila Brasil', 'Jardim São José', 'Jardim Imperial', 'CECAP', 'Parque Dona Arminda Cândida de Jesus', 'Santa Cecília', 'Entre Rios', 'Distrito Industrial II'] },
        { name: 'Região Oeste', rate: 10, neighborhoods: ['Vila Pontilhão', 'Jardim Residencial dos Metalúrgicos', 'Vila Expedicionários Cruzeirenses', 'Vila Crispim', 'Vila Suely', 'Lagoa Dourada I', 'Lagoa Dourada II', 'Vila Novaes', 'Vila Loyelo', 'Vila Ana Rosa Novaes', 'Vila Regina Célia'] },
        { name: 'Distritos e Áreas Rurais', rate: 12, neighborhoods: ['Itagaçaba', 'Bairro do Norte', 'Área Rural de Cruzeiro', 'Loteamento Bela Vista', 'Loteamento Colinas da Mantiqueira'] },
      ],
      fallbackRate: 12,
    },
    {
      name: 'Lavrinhas',
      state: 'SP',
      zones: [{ name: 'Taxa unica', rate: 12, neighborhoods: [] }],
      fallbackRate: 12,
    },
  ],
};

function normalizeDeliveryConfig(config) {
  return {
    cities: (config.cities || []).map((city) => ({
      name: String(city.name || '').trim(),
      state: String(city.state || 'SP').trim(),
      fallbackRate: Number(city.fallbackRate) || 0,
      zones: (city.zones || []).map((zone) => ({
        name: String(zone.name || '').trim(),
        rate: Number(zone.rate) || 0,
        neighborhoods: (zone.neighborhoods || []).map((neighborhood) => String(neighborhood || '').trim()).filter(Boolean),
      })).filter((zone) => zone.name),
    })).filter((city) => city.name),
  };
}

function loadDeliveryZones() {
  try {
    const data = JSON.parse(fs.readFileSync(DELIVERY_DATA_FILE, 'utf8'));
    return normalizeDeliveryConfig(data);
  } catch (error) {
    fs.writeFileSync(DELIVERY_DATA_FILE, JSON.stringify(defaultDeliveryZones, null, 2));
    return normalizeDeliveryConfig(defaultDeliveryZones);
  }
}

function formatCurrency(value) {
  return `R$${Number(value || 0).toFixed(2).replace('.', ',')}`;
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function generateToken() {
  return `${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
}

function generateReferralCode() {
  return `ATELIE${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

function getUserByEmail(email) {
  return users.find((user) => normalizeEmail(user.email) === normalizeEmail(email));
}

function getUserByToken(token) {
  return users.find((user) => user.sessionToken === token);
}

function getUserByReferralCode(code) {
  return users.find((user) => user.referralCode === String(code).trim());
}

function getSafeUser(user) {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
}

function calculateCartTotal(cart) {
  return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
}

function normalizeCartWithCatalog(cart) {
  if (!Array.isArray(cart)) return [];
  return cart
    .map((item) => {
      const product = catalog.find((productItem) => productItem.id === item.id);
      const qty = Math.max(1, parseInt(item.qty, 10) || 1);
      return product ? { ...product, qty } : null;
    })
    .filter(Boolean);
}

function getStockProblem(cart) {
  return cart.find((item) => {
    const product = catalog.find((productItem) => productItem.id === item.id);
    return !product || item.qty > product.stock;
  });
}

function decreaseStock(cart) {
  cart.forEach((item) => {
    const product = catalog.find((productItem) => productItem.id === item.id);
    if (product) {
      product.stock = Math.max(0, product.stock - item.qty);
    }
  });
  saveProducts();
  io.emit('catalog update', catalog);
}

function mergeCartItem(cart, product, qty) {
  if (!product || qty <= 0) return;
  const existing = cart.find((item) => item.id === product.id);
  if (existing) {
    existing.qty += qty;
  } else {
    cart.push({ ...product, qty });
  }
}

const coupons = {
  PRIMEIRO: { discount: 0.1, minTotal: 25 },
  ATELIE5: { discount: 0.05 },
};

function validateCoupon(user, code, total) {
  const normalized = String(code || '').trim().toUpperCase();
  if (!normalized) {
    return { valid: false, reason: 'Informe um cupom válido.' };
  }

  if (!user) {
    return { valid: false, reason: 'Faça login para usar cupons.' };
  }

  if (normalized === 'PRIMEIRO') {
    if (user.usedCoupons.includes('PRIMEIRO')) {
      return { valid: false, reason: 'O cupom PRIMEIRO já foi utilizado.' };
    }
    if (user.hasOrdered) {
      return { valid: false, reason: 'O cupom PRIMEIRO só vale no primeiro pedido.' };
    }
    if (total < coupons.PRIMEIRO.minTotal) {
      return { valid: false, reason: 'O cupom PRIMEIRO exige pedido mínimo de R$25,00 em produtos.' };
    }
    return { valid: true, discountPercent: coupons.PRIMEIRO.discount, code: 'PRIMEIRO', message: '10% de desconto aplicado no primeiro pedido.' };
  }

  if (normalized === 'ATELIE5') {
    if (user.usedCoupons.includes('ATELIE5')) {
      return { valid: false, reason: 'O cupom Atelie5 já foi utilizado.' };
    }
    return { valid: true, discountPercent: coupons.ATELIE5.discount, code: 'ATELIE5', message: '5% de desconto aplicado.' };
  }

  return { valid: false, reason: 'Cupom inválido.' };
}

const users = loadUsers();
let catalog = loadProducts();
let deliveryZones = loadDeliveryZones();
const port = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${port}`;

app.use('/assets', express.static(__dirname));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/products', (req, res) => {
  res.json(catalog);
});

app.put('/api/products/:id', (req, res) => {
  const id = String(req.params.id || '').trim().toLowerCase();
  const index = catalog.findIndex((product) => product.id === id);
  if (index === -1) {
    res.status(404).json({ error: 'Produto não encontrado.' });
    return;
  }

  const nextProduct = normalizeProduct({ ...catalog[index], ...req.body, id });
  if (!nextProduct.name) {
    res.status(400).json({ error: 'O nome do produto é obrigatório.' });
    return;
  }

  catalog[index] = nextProduct;
  saveProducts();
  io.emit('catalog update', catalog);
  res.json(nextProduct);
});

app.get('/api/delivery-zones', (req, res) => {
  res.json(deliveryZones);
});

function getNeighborhoodRates(city) {
  return city.zones.flatMap((zone) => zone.neighborhoods.map((neighborhood) => ({
    name: neighborhood,
    city: city.name,
    state: city.state,
    zone: zone.name,
    rate: zone.rate,
    formattedRate: formatCurrency(zone.rate),
  }))).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

app.get('/api/delivery/neighborhood-rates', (req, res) => {
  const city = findDeliveryCity(String(req.query.city || 'Cruzeiro')) || deliveryZones.cities[0];
  if (!city) {
    res.status(404).json({ error: 'Nenhuma cidade de entrega cadastrada.' });
    return;
  }

  res.json({
    city: city.name,
    state: city.state,
    fallbackRate: city.fallbackRate,
    formattedFallbackRate: formatCurrency(city.fallbackRate),
    neighborhoods: getNeighborhoodRates(city),
  });
});

app.get('/api/delivery/quote', (req, res) => {
  const city = findDeliveryCity(String(req.query.city || ''));
  if (!city) {
    res.status(404).json({ error: 'Cidade não atendida.' });
    return;
  }

  const neighborhood = String(req.query.neighborhood || '');
  const zone = neighborhood ? findDeliveryZone(city, neighborhood) : null;
  res.json({
    city: city.name,
    zone: zone ? zone.name : null,
    rate: zone ? zone.rate : city.fallbackRate,
    formattedRate: formatCurrency(zone ? zone.rate : city.fallbackRate),
  });
});

function getOpenStreetMapHeaders() {
  return {
    'User-Agent': 'AtelieDoSaborDelivery/1.0',
    'Accept-Language': 'pt-BR,pt;q=0.9',
  };
}

function normalizeOpenStreetMapResult(data) {
  const address = data?.address || {};
  return {
    formattedAddress: data?.display_name || '',
    city: address.city || address.town || address.municipality || address.county || '',
    neighborhood: address.neighbourhood
      || address.suburb
      || address.city_district
      || address.quarter
      || address.village
      || '',
  };
}

async function fetchOpenStreetMap(url) {
  if (process.env.NOMINATIM_EMAIL) {
    url.searchParams.set('email', process.env.NOMINATIM_EMAIL);
  }

  const response = await fetch(url, {
    headers: getOpenStreetMapHeaders(),
  });

  if (!response.ok) {
    throw new Error(`OpenStreetMap Nominatim error ${response.status}`);
  }

  return response.json();
}

async function geocodeWithOpenStreetMap(query) {
  const url = new URL('https://nominatim.openstreetmap.org/search');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('q', query);
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('limit', '1');
  url.searchParams.set('countrycodes', 'br');

  const results = await fetchOpenStreetMap(url);
  return Array.isArray(results) && results[0] ? normalizeOpenStreetMapResult(results[0]) : null;
}

async function reverseGeocodeWithOpenStreetMap(latitude, longitude) {
  const url = new URL('https://nominatim.openstreetmap.org/reverse');
  url.searchParams.set('format', 'jsonv2');
  url.searchParams.set('lat', String(latitude));
  url.searchParams.set('lon', String(longitude));
  url.searchParams.set('addressdetails', '1');
  url.searchParams.set('zoom', '18');

  const result = await fetchOpenStreetMap(url);
  return result ? normalizeOpenStreetMapResult(result) : null;
}

async function classifyDeliveryAddress({ address = '', city = '', neighborhood = '', latitude = null, longitude = null } = {}) {
  let detectedCity = String(city || '').trim();
  let detectedNeighborhood = String(neighborhood || '').trim();
  let formattedAddress = String(address || '').trim();
  let source = 'delivery-zones.json';
  const lat = Number(latitude);
  const lng = Number(longitude);
  const hasCoordinates = Number.isFinite(lat) && Number.isFinite(lng);

  if (address || hasCoordinates) {
    try {
      const result = hasCoordinates
        ? await reverseGeocodeWithOpenStreetMap(lat, lng)
        : await geocodeWithOpenStreetMap(`${address}, ${detectedNeighborhood}, ${detectedCity}, SP, Brasil`);

      if (result) {
        formattedAddress = result.formattedAddress || formattedAddress;
        detectedCity = result.city || detectedCity;
        detectedNeighborhood = result.neighborhood || detectedNeighborhood;
        source = 'OpenStreetMap Nominatim';
      }
    } catch (error) {
      if (hasCoordinates) {
        throw error;
      }
      console.warn('OpenStreetMap indisponível; usando dados locais do endereço:', error.message || error);
    }
  }

  const cityMatchText = [detectedCity, formattedAddress, address].filter(Boolean).join(' ');
  const deliveryCity = findDeliveryCity(cityMatchText);
  if (!deliveryCity) {
    const neighborhoodMatch = findDeliveryByNeighborhood([detectedNeighborhood, formattedAddress, address].filter(Boolean).join(' '));
    if (neighborhoodMatch) {
      return {
        city: neighborhoodMatch.city.name,
        state: neighborhoodMatch.city.state,
        neighborhood: neighborhoodMatch.neighborhood,
        zone: neighborhoodMatch.zone.name,
        rate: neighborhoodMatch.zone.rate,
        formattedRate: formatCurrency(neighborhoodMatch.zone.rate),
        formattedAddress,
        source,
        fallback: false,
      };
    }
    return null;
  }

  const zoneMatchText = [detectedNeighborhood, formattedAddress, address].filter(Boolean).join(' ');
  const zone = findDeliveryZone(deliveryCity, zoneMatchText);
  const matchedNeighborhood = zone
    ? zone.neighborhoods.find((item) => normalizeText(zoneMatchText).includes(normalizeText(item)))
    : '';
  const rate = zone ? zone.rate : deliveryCity.fallbackRate;

  return {
    city: deliveryCity.name,
    state: deliveryCity.state,
    neighborhood: matchedNeighborhood || detectedNeighborhood || neighborhood || '',
    zone: zone ? zone.name : 'Taxa padrão',
    rate,
    formattedRate: formatCurrency(rate),
    formattedAddress,
    source,
    fallback: !zone,
  };
}

app.post('/api/delivery/classify', async (req, res) => {
  try {
    const result = await classifyDeliveryAddress(req.body || {});
    if (!result) {
      res.status(404).json({ error: 'Endereço fora das cidades atendidas.' });
      return;
    }
    res.json(result);
  } catch (error) {
    console.error('Erro ao classificar entrega:', error.message || error);
    res.status(500).json({ error: 'Não foi possível classificar o endereço de entrega agora.' });
  }
});

app.get('/api/osm/cruzeiro/neighborhoods', (req, res) => {
  const city = findDeliveryCity('Cruzeiro') || deliveryZones.cities[0];
  if (!city) {
    res.status(404).json({ error: 'Nenhuma cidade de entrega cadastrada.' });
    return;
  }

  res.json({
    city: city.name,
    state: city.state,
    source: 'OpenStreetMap Nominatim para geocodificação; delivery-zones.json para zonas e taxas',
    results: getNeighborhoodRates(city),
    note: 'As taxas são definidas pelas zonas cadastradas localmente. O OpenStreetMap é usado para converter endereço ou geolocalização em cidade/bairro.',
  });
});

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
  console.warn('ATENÇÃO: a variável de ambiente API_KEY não está definida. O modo de linguagem natural ficará desativado.');
}

const USE_OPENAI = Boolean(API_KEY);

// Ajuste para o número de WhatsApp do Ateliê do Sabor no formato internacional (55 + DDD + número)
const WHATSAPP_NUMBER = '5512981920868';

async function callOpenAI(messages) {
  if (!globalThis.fetch) {
    throw new Error('fetch não está disponível no Node. Atualize para Node 18+ ou instale um polyfill.');
  }

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages,
      temperature: 0,
      max_tokens: 400,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${errorText}`);
  }

  return response.json();
}

function parseQuantity(text) {
  const numbers = {
    um: 1,
    uma: 1,
    dois: 2,
    duas: 2,
    três: 3,
    quatro: 4,
    cinco: 5,
    seis: 6,
    sete: 7,
    oito: 8,
    nove: 9,
    dez: 10,
  };

  const digitMatch = text.match(/(\d+)/);
  if (digitMatch) {
    return parseInt(digitMatch[1], 10);
  }

  const wordMatch = text.match(/\b(um(a)?|dois|duas|tr[eê]s|quatro|cinco|seis|sete|oito|nove|dez)\b/gi);
  if (wordMatch) {
    const word = wordMatch[wordMatch.length - 1].toLowerCase();
    return numbers[word] || 1;
  }

  return 1;
}

function normalizeText(text) {
  return String(text || '').toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '').trim();
}

function findDeliveryCity(text) {
  const normalized = normalizeText(text);
  return deliveryZones.cities.find((city) => normalized.includes(normalizeText(city.name)));
}

function findDeliveryZone(city, text) {
  const normalized = normalizeText(text);
  return city.zones.find((zone) => {
    return zone.neighborhoods.some((neighborhood) => normalized.includes(normalizeText(neighborhood)));
  });
}

function findDeliveryByNeighborhood(text) {
  const normalized = normalizeText(text);
  for (const city of deliveryZones.cities) {
    for (const zone of city.zones) {
      const neighborhood = zone.neighborhoods.find((item) => normalized.includes(normalizeText(item)));
      if (neighborhood) {
        return { city, zone, neighborhood };
      }
    }
  }
  return null;
}

function isDeliveryQuestion(text) {
  const normalized = normalizeText(text);
  return /\b(entrega|frete|taxa|taxas|delivery|bairro|bairros|zona|zonas|endereco|rua|lavrinhas|cruzeiro)\b/.test(normalized);
}

function isDeliverySearch(text) {
  return isDeliveryQuestion(text) || Boolean(findDeliveryByNeighborhood(text));
}

function isDeliveryRateListQuestion(text) {
  const normalized = normalizeText(text);
  if (/\btaxas?\s+(para|dos|de)\s+(os\s+)?bairros\b/.test(normalized)) {
    return true;
  }
  return /\b(todos|todas|lista|listar|bairros|zonas|tabela)\b/.test(normalized)
    && /\b(taxa|taxas|frete|entrega|delivery)\b/.test(normalized);
}

function formatDeliveryTable(city) {
  const rates = getNeighborhoodRates(city);
  const lines = rates.map((item) => {
    return `${item.name} - ${item.zone} - ${item.formattedRate}`;
  });
  return `Taxas de entrega por bairro em ${city.name} (${rates.length} bairros):\n${lines.join('\n')}\nSe o bairro não estiver listado, a taxa padrão é ${formatCurrency(city.fallbackRate)}.`;
}

function formatDeliveryQuote(quote) {
  const neighborhood = quote.neighborhood ? `, ${quote.neighborhood}` : '';
  const fallback = quote.fallback ? ' Usei a taxa padrão dessa cidade/bairro.' : '';
  return `Entrega para ${quote.city}${neighborhood} (${quote.zone}). Taxa de entrega: ${quote.formattedRate}.${fallback}`;
}

async function getDeliveryAnswer(text) {
  const requestedCity = findDeliveryCity(text);
  if (isDeliveryRateListQuestion(text)) {
    return formatDeliveryTable(requestedCity || deliveryZones.cities[0]);
  }

  const neighborhoodMatch = findDeliveryByNeighborhood(text);
  if (neighborhoodMatch) {
    return `Entrega para ${neighborhoodMatch.city.name}, ${neighborhoodMatch.neighborhood} (${neighborhoodMatch.zone.name}). Taxa de entrega: ${formatCurrency(neighborhoodMatch.zone.rate)}.`;
  }

  const city = requestedCity;
  if (!city) {
    const quote = await classifyDeliveryAddress({ address: text, city: text, neighborhood: text });
    if (quote) {
      return formatDeliveryQuote(quote);
    }
    const cities = deliveryZones.cities.map((item) => item.name).join(' e ');
    return `Atendemos entregas em ${cities}. Para consultar a taxa pelo chat, envie algo como "taxa para Centro, Cruzeiro" ou "entrega para Jardim América".`;
  }

  const zone = findDeliveryZone(city, text);
  if (zone) {
    return `Entrega para ${city.name}, ${zone.name}. Taxa de entrega: ${formatCurrency(zone.rate)}.`;
  }

  if (city.zones.length === 1 && city.zones[0].neighborhoods.length === 0) {
    return `Entrega para ${city.name}. Taxa de entrega: ${formatCurrency(city.fallbackRate)}.`;
  }

  return formatDeliveryTable(city);
}

function findCatalogProduct(query) {
  const normalizedQuery = normalizeText(query);
  if (/^p\d+$/.test(normalizedQuery)) {
    return catalog.find((product) => product.id === normalizedQuery);
  }

  const exactMatch = catalog.find((product) => normalizeText(product.name) === normalizedQuery);
  if (exactMatch) return exactMatch;

  const partialMatch = catalog.find((product) => normalizeText(product.name).includes(normalizedQuery));
  if (partialMatch) return partialMatch;

  return catalog.find((product) => {
    const productWords = normalizeText(product.name).split(/\s+/);
    return productWords.every((word) => normalizedQuery.includes(word) || word.includes(normalizedQuery));
  });
}

function parseAddCommand(text) {
  let normalized = normalizeText(text);
  let qty = 1;
  const qtyMatch = normalized.match(/(\d+)(?!.*\d)/);
  if (qtyMatch) {
    qty = parseInt(qtyMatch[1], 10);
    normalized = normalized.replace(qtyMatch[0], '').trim();
  }

  normalized = normalized.replace(/^(adicionar|add|comprar|quero comprar|quero|gostaria de|gostaria|vou querer|por favor|por gentileza)\s+/,'').trim();
  normalized = normalized.replace(/^um\s+|^uma\s+|^dois\s+|^duas\s+|^tr[eê]s\s+|^quatro\s+|^cinco\s+|^seis\s+|^sete\s+|^oito\s+|^nove\s+|^dez\s+/, '').trim();

  if (!normalized) return null;
  const product = findCatalogProduct(normalized);
  if (!product) return null;

  return { id: product.id, qty };
}

function localParseOrder(text) {
  const normalized = text.toLowerCase();
  const products = [
    { id: 'p1', patterns: ['pavê de ouro branco', 'pave de ouro branco', 'pavê', 'pave'] },
    { id: 'p2', patterns: ['cone trufado de kinder bueno', 'kinder bueno', 'cone de kinder bueno'] },
    { id: 'p3', patterns: ['cone trufado de oreo', 'cone de oreo', 'oreo'] },
    { id: 'p4', patterns: ['cone trufado de ouro branco', 'cone de ouro branco'] },
    { id: 'p5', patterns: ['cookie recheado com creme de avelã', 'cookie de avelã', 'cookie'] },
  ];

  const results = [];
  const chunks = normalized.split(/\s+e\s+|,|;|\s+mais\s+/);

  chunks.forEach((chunk) => {
    const qty = parseQuantity(chunk);
    const matched = products.find((product) => product.patterns.some((pattern) => chunk.includes(pattern)));
    if (matched) {
      results.push({ id: matched.id, qty });
    }
  });

  return results;
}

async function parseOrderText(text) {
  if (!USE_OPENAI) {
    return localParseOrder(text);
  }

  const menuLines = catalog.map((product) => `${product.id}: ${product.name}`).join('\n');
  const systemMessage = `Você é um assistente que extrai pedidos de doces a partir de texto livre. O retorno deve ser apenas JSON.`;
  const userMessage = `Menu:\n${menuLines}\n\nExtraia os itens e quantidades do texto abaixo. Retorne apenas um array JSON de objetos com as chaves id e qty. Se não houver pedido válido, retorne []. Não inclua explicações adicionais.\n\nTexto do cliente: "${text}"`;

  try {
    const completion = await callOpenAI([
      { role: 'system', content: systemMessage },
      { role: 'user', content: userMessage },
    ]);
    const content = completion.choices?.[0]?.message?.content || '';
    const jsonMatch = content.match(/\[.*\]/s);
    if (!jsonMatch) {
      return localParseOrder(text);
    }

    const parsed = JSON.parse(jsonMatch[0]);
    if (!Array.isArray(parsed)) {
      return localParseOrder(text);
    }

    return parsed
      .filter((item) => item && item.id && Number.isInteger(item.qty) && item.qty > 0)
      .map((item) => ({ id: item.id.toLowerCase(), qty: item.qty }))
      .filter((item) => catalog.some((product) => product.id === item.id));
  } catch (error) {
    console.error('Falha ao processar pedido via OpenAI:', error.message || error);
    return localParseOrder(text);
  }
}

io.on('connection', (socket) => {
  socket.cart = [];
  socket.userId = null;
  socket.coupon = null;

  const welcome = USE_OPENAI
    ? 'Olá! Bem-vindo ao Ateliê do Sabor 🍰. A API está ativa. Use a interface para montar pedidos; pelo chat você pode consultar cardápio, ingredientes, validade, estoque e taxa de entrega por bairro.'
    : 'Olá! Bem-vindo ao Ateliê do Sabor 🍰. Use a interface para montar pedidos; pelo chat você pode consultar cardápio, ingredientes, validade, estoque e taxa de entrega por bairro.';
  socket.emit('bot message', welcome);
  socket.emit('cart update', socket.cart);
  socket.emit('catalog update', catalog);

  socket.on('authenticate', ({ token, referralCode } = {}) => {
    if (referralCode) {
      socket.referralCode = String(referralCode).trim();
    }
    if (!token) {
      socket.emit('auth success', { user: null });
      return;
    }
    const user = getUserByToken(token);
    if (!user) {
      socket.emit('auth failure', 'Sessão inválida. Faça login novamente.');
      return;
    }
    socket.userId = user.id;
    socket.emit('auth success', { user: getSafeUser(user) });
  });

  socket.on('register', (data) => {
    const email = normalizeEmail(data.email);
    const password = String(data.password || '').trim();
    const confirmPassword = String(data.confirmPassword || '').trim();
    const whatsapp = String(data.whatsapp || '').replace(/\D/g, '');
    const referrerCode = String(data.referrerCode || data.referralCode || '').trim();

    if (!email || !password || !confirmPassword || !whatsapp) {
      socket.emit('register error', 'Preencha todos os campos do cadastro.');
      return;
    }
    if (password !== confirmPassword) {
      socket.emit('register error', 'As senhas não coincidem.');
      return;
    }
    if (getUserByEmail(email)) {
      socket.emit('register error', 'Já existe uma conta com esse email.');
      return;
    }
    if (!/^\d{10,15}$/.test(whatsapp)) {
      socket.emit('register error', 'Informe um telefone WhatsApp válido apenas com números.');
      return;
    }

    const newUser = {
      id: generateToken(),
      email,
      password,
      whatsapp,
      referralCode: generateReferralCode(),
      sessionToken: generateToken(),
      hasOrdered: false,
      usedCoupons: [],
      availableCoupons: [],
      createdAt: Date.now(),
    };

    users.push(newUser);

    if (referrerCode) {
      const referrer = getUserByReferralCode(referrerCode);
      if (referrer && referrer.id !== newUser.id) {
        if (!referrer.availableCoupons.includes('ATELIE5')) {
          referrer.availableCoupons.push('ATELIE5');
        }
      }
    }

    saveUsers();
    socket.userId = newUser.id;
    socket.emit('register success', getSafeUser(newUser));
  });

  socket.on('login', (data) => {
    const email = normalizeEmail(data.email);
    const password = String(data.password || '').trim();
    const user = getUserByEmail(email);
    if (!user || user.password !== password) {
      socket.emit('login error', 'Email ou senha incorretos.');
      return;
    }
    user.sessionToken = generateToken();
    saveUsers();
    socket.userId = user.id;
    socket.emit('login success', getSafeUser(user));
  });

  socket.on('logout', () => {
    socket.userId = null;
    socket.coupon = null;
    socket.emit('logout success');
  });

  function handleCouponApplication(code) {
    const user = socket.userId ? users.find((u) => u.id === socket.userId) : null;
    const total = calculateCartTotal(socket.cart);
    const result = validateCoupon(user, code, total);
    const status = {
      success: result.valid,
      coupon: result.valid ? { code: result.code, discountPercent: result.discountPercent } : null,
      message: result.message || result.reason || '',
    };
    if (result.valid) {
      socket.coupon = result.code;
    }
    socket.emit('coupon status', status);
  }

  socket.on('apply coupon', handleCouponApplication);
  socket.on('set coupon', handleCouponApplication);

  // Recebe atualizações de carrinho vindas do cliente (UI)
  socket.on('client cart update', (cart) => {
    try {
      socket.cart = normalizeCartWithCatalog(cart);
      socket.emit('cart update', socket.cart);
    } catch (err) {
      console.error('Erro ao atualizar carrinho pelo cliente:', err);
    }
  });

  // Cliente solicita finalizar pedido via UI
  socket.on('client finalize', async (data = {}) => {
    if (socket.cart.length === 0) {
      socket.emit('bot message', 'Carrinho vazio. Adicione itens antes de finalizar.');
      return;
    }

    socket.cart = normalizeCartWithCatalog(socket.cart);
    const stockProblem = getStockProblem(socket.cart);
    if (stockProblem) {
      const available = catalog.find((product) => product.id === stockProblem.id)?.stock || 0;
      socket.emit('bot message', `Estoque insuficiente para ${stockProblem.name}. Disponível: ${available}.`);
      return;
    }

    const deliveryInput = data.delivery || {};
    const deliveryAddress = String(deliveryInput.address || '').trim();
    if (!deliveryAddress) {
      socket.emit('bot message', 'Informe o endereço de entrega antes de finalizar.');
      return;
    }

    let deliveryQuote;
    try {
      deliveryQuote = await classifyDeliveryAddress(deliveryInput);
    } catch (error) {
      socket.emit('bot message', 'Não foi possível consultar a taxa de entrega agora. Tente novamente.');
      return;
    }

    if (!deliveryQuote) {
      socket.emit('bot message', 'Endereço fora das cidades atendidas.');
      return;
    }

    const orderNumber = Math.floor(100000 + Math.random() * 900000);
    const orderLines = socket.cart.map((it) => `${it.qty} x ${it.name} - R$${(it.price * it.qty).toFixed(2)}`);
    const subtotal = calculateCartTotal(socket.cart);
    let total = subtotal + deliveryQuote.rate;
    const user = socket.userId ? users.find((u) => u.id === socket.userId) : null;
    let discount = 0;
    if (socket.coupon) {
      const couponResult = validateCoupon(user, socket.coupon, subtotal);
      if (couponResult.valid) {
        discount = subtotal * couponResult.discountPercent;
        total -= discount;
        if (user) {
          user.usedCoupons.push(couponResult.code);
          if (couponResult.code === 'PRIMEIRO') {
            user.hasOrdered = true;
          }
          saveUsers();
        }
      } else {
        socket.emit('bot message', `Cupom ${socket.coupon} não foi aplicado: ${couponResult.reason}`);
      }
    }

    decreaseStock(socket.cart);
    const paymentMethod = data.paymentMethod === 'cartao' ? 'Cartão' : data.paymentMethod === 'dinheiro' ? 'Dinheiro' : 'PIX';
    const changeAmount = String(data.changeAmount || '').trim();
    const orderText = [
      `Pedido #${orderNumber}`,
      ...orderLines,
      '',
      `Endereço: ${deliveryAddress}`,
      deliveryInput.complement ? `Complemento: ${deliveryInput.complement}` : null,
      `Cidade/Bairro: ${deliveryQuote.city}${deliveryQuote.neighborhood ? ` - ${deliveryQuote.neighborhood}` : ''}`,
      `Zona de entrega: ${deliveryQuote.zone}`,
      `Taxa de entrega: R$${deliveryQuote.rate.toFixed(2)}`,
      '',
      `Subtotal: R$${subtotal.toFixed(2)}`,
      discount > 0 ? `Desconto: R$${discount.toFixed(2)}` : null,
      `Pagamento: ${paymentMethod}`,
      paymentMethod === 'Dinheiro' && changeAmount ? `Troco para: ${changeAmount}` : null,
      `Total: R$${total.toFixed(2)}`,
    ].filter(Boolean).join('\n');
    const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(orderText)}`;
    socket.emit('bot message', `Pedido #${orderNumber} finalizado! Total R$${total.toFixed(2)}.`);
    socket.emit('bot message', 'Segue o link para abrir o pedido no WhatsApp:');
    socket.emit('bot message', whatsappUrl);

    if (user && user.whatsapp) {
      const confirmText = encodeURIComponent(`Pedido #${orderNumber} confirmado no Ateliê do Sabor: ${orderLines.join(', ')}. Total: R$${total.toFixed(2)}.`);
      const confirmUrl = `https://wa.me/${user.whatsapp}?text=${confirmText}`;
      socket.emit('bot message', 'Para confirmação no seu WhatsApp, abra este link:');
      socket.emit('bot message', confirmUrl);
    }

    socket.cart = [];
    socket.coupon = null;
    socket.emit('cart update', socket.cart);
  });

  socket.on('request referral link', () => {
    const user = socket.userId ? users.find((u) => u.id === socket.userId) : null;
    if (!user) {
      socket.emit('referral link', { link: null, error: 'Faça login para gerar seu link de indicação.' });
      return;
    }
    const link = `${BASE_URL}/?ref=${user.referralCode}`;
    socket.emit('referral link', { link });
  });

  socket.on('user message', async (msg) => {
    if (!msg) return;
    const text = msg.trim();
    const lower = text.toLowerCase();

    if (isCatalogRequest(lower)) {
      socket.emit('bot message', formatCatalog());
      return;
    }

    if (isDeliverySearch(text)) {
      socket.emit('bot message', await getDeliveryAnswer(text));
      return;
    }

    // Perguntas sobre ingredientes, validade e estoque
    if (lower.includes('ingrediente') || lower.includes('ingredientes') || lower.includes('validade') || lower.includes('vencimento') || lower.includes('estoque') || lower.includes('disponível') || lower.includes('disponivel') || lower.includes('quantidade')) {
      const productQuery = text.replace(/.*(?:ingredientes?|validade|vencimento|estoque|dispon[ií]vel|quantidade) (?:do|da|de)?\s*/i, '').trim();
      let prod = null;
      if (productQuery) prod = findCatalogProduct(productQuery);
      if (!prod) prod = findCatalogProduct(text);

      if (prod) {
        if (lower.includes('ingrediente')) {
          const ing = prod.ingredients || 'Ingredientes não informados.';
          socket.emit('bot message', `Ingredientes de ${prod.name}: ${ing}`);
          return;
        }
        if (lower.includes('validade') || lower.includes('vencimento')) {
          const exp = prod.expiry || 'Validade não informada.';
          socket.emit('bot message', `Validade de ${prod.name}: ${exp}`);
          return;
        }
        if (lower.includes('estoque') || lower.includes('disponível') || lower.includes('disponivel') || lower.includes('quantidade')) {
          socket.emit('bot message', `Estoque de ${prod.name}: ${prod.stock} unidade(s) disponível(is).`);
          return;
        }
      }

      if (USE_OPENAI) {
        const systemMessage = 'Você é um assistente que responde perguntas sobre ingredientes, validade e estoque dos produtos com base no catálogo fornecido. Responda em português de forma curta e direta.';
        const catalogLines = catalog.map(p => `${p.id}: ${p.name} - Ingredientes: ${p.ingredients || 'não informado'} - Validade: ${p.expiry || 'não informado'} - Estoque: ${p.stock}`).join('\n');
        const userMessage = `Catálogo:\n${catalogLines}\n\nPergunta: "${text}"\n\nResponda com base no catálogo.`;
        try {
          const completion = await callOpenAI([
            { role: 'system', content: systemMessage },
            { role: 'user', content: userMessage },
          ]);
          const answer = completion.choices?.[0]?.message?.content || 'Desculpe, não consegui obter uma resposta agora.';
          socket.emit('bot message', answer);
          return;
        } catch (err) {
          console.error('Erro ao consultar IA para pergunta de produto:', err.message || err);
          socket.emit('bot message', 'Desculpe, não consegui consultar a IA agora. Tente novamente mais tarde.');
          return;
        }
      }

      socket.emit('bot message', 'Não consegui identificar o produto. Verifique o nome e tente novamente.');
      return;
    }

    if (lower === 'pedido') {
      socket.emit('bot message', 'Vamos montar seu pedido! Digite **adicionar <nome do produto> <qtd>** ou **quero 2 Cone trufado de Oreo**, por exemplo.');
      return;
    }

    // Não processamos comandos de pedido via chat. O chat agora é apenas para dúvidas sobre produtos.

    if (text.includes('carrinho')) {
      if (socket.cart.length === 0) {
        socket.emit('bot message', 'Seu carrinho está vazio. Use os botões da aba Produtos para adicionar itens.');
      } else {
        const lines = socket.cart.map((it) => `${it.qty} x ${it.name} - R$${(it.price * it.qty).toFixed(2)}`);
        const total = socket.cart.reduce((s, i) => s + i.price * i.qty, 0);
        socket.emit('bot message', 'Itens no carrinho:\n' + lines.join('\n') + `\nTotal: R$${total.toFixed(2)}\nPara finalizar, digite **"finalizar"**.`);
      }
      return;
    }

    // Mensagens de chat que não forem perguntas sobre produtos recebem erro padrão

    if (lower.includes('ajuda') || lower.includes('help')) {
      socket.emit('bot message', 'Você pode pedir: **"cardápio"**, **"qual minha taxa?"** para usar geolocalização, **"taxa para Centro"**, **"taxas para os bairros"**, consultar ingredientes, validade ou estoque, e montar o pedido pela aba Produtos.');
      return;
    }

    socket.emit('bot message', 'Desculpe, não entendi. Escreva **"ajuda"** para ver comandos.');
  });
});

function isCatalogRequest(text) {
  const normalized = text.normalize('NFD').replace(/\p{Diacritic}/gu, '');
  return /\b(cardapio|cardapios|menu|menus)\b/.test(normalized);
}

function formatCatalog() {
  const grouped = catalog.reduce((groups, product) => {
    if (!groups[product.category]) groups[product.category] = [];
    groups[product.category].push(product);
    return groups;
  }, {});

  let text = 'Cardápio por categoria:';
  Object.entries(grouped).forEach(([category, items]) => {
    text += `\n\n*${category}*`;
    items.forEach(item => {
      text += `\n${item.name} - R$${item.price.toFixed(2)}`;
    });
  });
  text += '\n\nPara adicionar produtos, use os botões da aba Produtos.';
  text += '\nPara ver o carrinho: **"carrinho"**';
  text += '\nPara finalizar: **"finalizar"**';
  return text;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Servidor rodando em http://localhost:${PORT}`));
