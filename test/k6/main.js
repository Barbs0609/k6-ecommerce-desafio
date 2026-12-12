import http from 'k6/http';
import { check, sleep } from 'k6';
import { SharedArray } from 'k6/data';
import { runClosedScenario } from './scenarios/closedModel.js';
import { runOpenScenario } from './scenarios/openModel.js';
import { appErrorRate, endpointDuration } from './helpers/metrics.js';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const DEFAULT_EMAIL = __ENV.AUTH_EMAIL || 'admin@ecommerce.local';
const DEFAULT_PASSWORD = __ENV.AUTH_PASSWORD || '123456';
const THINK_TIME = Number(__ENV.THINK_TIME || 1);

const usersMass = new SharedArray('users_mass', function () {
  const raw = JSON.parse(open('./data/users.json'));
  return raw.users;
});

export const options = {
  scenarios: {
    closed_model_users: {
      executor: 'ramping-vus',
      exec: 'closedExec',
      startVUs: 0,
      stages: [
        { duration: '15s', target: 8 },
        { duration: '30s', target: 8 },
        { duration: '15s', target: 0 },
      ],
      gracefulRampDown: '10s',
    },
    open_model_throughput: {
      executor: 'ramping-arrival-rate',
      exec: 'openExec',
      startRate: 1,
      timeUnit: '1s',
      preAllocatedVUs: 5,
      maxVUs: 30,
      stages: [
        { duration: '15s', target: 4 },
        { duration: '30s', target: 4 },
        { duration: '15s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_duration: ['avg<400', 'p(95)<800'],
    http_req_failed: ['rate<0.01'],
    custom_app_error_rate: ['rate<0.01'],
  },
};

export function setup() {
  const email = usersMass[0]?.email || DEFAULT_EMAIL;
  const password = usersMass[0]?.password || DEFAULT_PASSWORD;

  const loginRes = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: { 'Content-Type': 'application/json' },
      tags: { endpoint: 'POST /auth/login' },
    }
  );

  endpointDuration.add(loginRes.timings.duration, { endpoint: 'POST /auth/login' });

  const loginOk = check(loginRes, {
    'setup login status 200': (r) => r.status === 200,
    'setup token retornado': (r) => Boolean(r.json('token')),
  });

  appErrorRate.add(!loginOk || loginRes.status >= 500, { endpoint: 'POST /auth/login' });

  return {
    baseUrl: BASE_URL,
    token: loginOk ? loginRes.json('token') : '',
  };
}

export function closedExec(data) {
  const datasetItem = usersMass[(__VU + __ITER) % usersMass.length];
  runClosedScenario({ ...data, datasetItem });
  sleep(THINK_TIME);
}

export function openExec(data) {
  runOpenScenario(data);
  sleep(THINK_TIME * 0.5);
}