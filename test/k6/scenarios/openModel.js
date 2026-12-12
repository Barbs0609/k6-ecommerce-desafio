import http from 'k6/http';
import { check } from 'k6';
import {
  endpointDuration,
  appErrorRate,
  ordersCreatedTotal,
} from '../helpers/metrics.js';

export function runOpenScenario({ baseUrl, token }) {
  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  http.post(`${baseUrl}/cart/items`, JSON.stringify({ productId: 1, quantity: 1 }), {
    headers,
    tags: { endpoint: 'POST /cart/items', scenario_type: 'open_model' },
  });

  const orderRes = http.post(`${baseUrl}/orders`, null, {
    headers,
    tags: { endpoint: 'POST /orders', scenario_type: 'open_model' },
  });
  endpointDuration.add(orderRes.timings.duration, { endpoint: 'POST /orders' });

  const orderOk = check(orderRes, {
    'POST /orders status 200 ou 201': (r) => r.status === 200 || r.status === 201,
  });
  if (orderOk) {
    ordersCreatedTotal.add(1);
  }
  appErrorRate.add(!orderOk || orderRes.status >= 500, { endpoint: 'POST /orders' });

  const ordersListRes = http.get(`${baseUrl}/orders`, {
    headers,
    tags: { endpoint: 'GET /orders', scenario_type: 'open_model' },
  });
  endpointDuration.add(ordersListRes.timings.duration, { endpoint: 'GET /orders' });

  const listOk = check(ordersListRes, {
    'GET /orders status 200': (r) => r.status === 200,
  });
  appErrorRate.add(!listOk || ordersListRes.status >= 500, { endpoint: 'GET /orders' });
}