import http from 'k6/http';
import { check, sleep } from 'k6';
import { generateUniqueUser } from '../helpers/dataGenerator.js';
import {
  endpointDuration,
  appErrorRate,
  registrationsTotal,
} from '../helpers/metrics.js';

export function runClosedScenario({ baseUrl, token, datasetItem }) {
  const authHeaders = {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    tags: { scenario_type: 'closed_model' },
  };

  const productsRes = http.get(
    `${baseUrl}/products?category=${encodeURIComponent(datasetItem.category)}&page=1&limit=10`,
    { tags: { endpoint: 'GET /products', scenario_type: 'closed_model' } }
  );
  endpointDuration.add(productsRes.timings.duration, { endpoint: 'GET /products' });

  const productsOk = check(productsRes, {
    'GET /products status 200': (r) => r.status === 200,
  });
  appErrorRate.add(!productsOk || productsRes.status >= 500, { endpoint: 'GET /products' });

  let firstProductId = 1;
  try {
    const body = productsRes.json();
    if (body && Array.isArray(body.items) && body.items.length > 0) {
      firstProductId = body.items[0].id;
    }
  } catch (_) {}

  sleep(0.5);

  const searchRes = http.get(
    `${baseUrl}/search/products?q=${encodeURIComponent(datasetItem.searchTerm)}&page=1&limit=10`,
    { tags: { endpoint: 'GET /search/products', scenario_type: 'closed_model' } }
  );
  endpointDuration.add(searchRes.timings.duration, { endpoint: 'GET /search/products' });

  const stockRes = http.get(`${baseUrl}/products/${firstProductId}/stock`, {
    tags: { endpoint: 'GET /products/:id/stock', scenario_type: 'closed_model' },
  });
  endpointDuration.add(stockRes.timings.duration, { endpoint: 'GET /products/:id/stock' });

  const searchStockOk = check(null, {
    'GET /search/products status 200': () => searchRes.status === 200,
    'GET /products/:id/stock status 200': () => stockRes.status === 200,
  });
  appErrorRate.add(
    !searchStockOk || searchRes.status >= 500 || stockRes.status >= 500,
    { endpoint: 'search_and_stock' }
  );

  sleep(0.5);

  const newUser = generateUniqueUser(__VU, __ITER);
  const registerRes = http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify(newUser),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { endpoint: 'POST /auth/register', scenario_type: 'closed_model' },
    }
  );
  endpointDuration.add(registerRes.timings.duration, { endpoint: 'POST /auth/register' });

  const registerOk = check(registerRes, {
    'POST /auth/register status 200 ou 201': (r) => r.status === 200 || r.status === 201,
  });
  if (registerOk) {
    registrationsTotal.add(1);
  }
  appErrorRate.add(!registerOk || registerRes.status >= 500, { endpoint: 'POST /auth/register' });

  const addCartRes = http.post(
    `${baseUrl}/cart/items`,
    JSON.stringify({ productId: firstProductId, quantity: 1 }),
    {
      ...authHeaders,
      tags: { endpoint: 'POST /cart/items', scenario_type: 'closed_model' },
    }
  );
  endpointDuration.add(addCartRes.timings.duration, { endpoint: 'POST /cart/items' });

  const cartRes = http.get(`${baseUrl}/cart`, {
    ...authHeaders,
    tags: { endpoint: 'GET /cart', scenario_type: 'closed_model' },
  });
  endpointDuration.add(cartRes.timings.duration, { endpoint: 'GET /cart' });

  const cartOk = check(null, {
    'POST /cart/items status válido': () =>
      addCartRes.status === 200 || addCartRes.status === 201,
    'GET /cart status 200': () => cartRes.status === 200,
  });
  appErrorRate.add(
    !cartOk || addCartRes.status >= 500 || cartRes.status >= 500,
    { endpoint: 'cart_flow' }
  );
}