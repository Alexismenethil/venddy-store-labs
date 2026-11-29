import { check } from 'k6';
import exec from 'k6/execution';
import http from 'k6/http';

const API = __ENV.API_URL ?? 'http://localhost:4000';
const SUBDOMINIOS = ['dulce-portal', 'cafe-alameda'];

http.setResponseCallback(http.expectedStatuses(200));

export const options = {
  scenarios: {
    carta: {
      executor: 'constant-arrival-rate',
      rate: 32,
      timeUnit: '1s',
      duration: '2m',
      preAllocatedVUs: 50,
      maxVUs: 100,
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<=500'],
    http_req_failed: ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

export default function () {
  const subdominio = SUBDOMINIOS[exec.scenario.iterationInTest % SUBDOMINIOS.length];
  const respuesta = http.get(`${API}/api/v1/negocios/${subdominio}/carta`, {
    tags: { name: 'carta' },
  });
  check(respuesta, { 'carta 200': (r) => r.status === 200 });
}
