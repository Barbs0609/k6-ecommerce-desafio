import { Counter, Rate, Trend } from 'k6/metrics';

export const endpointDuration = new Trend('custom_endpoint_duration_ms', true);
export const appErrorRate = new Rate('custom_app_error_rate');
export const ordersCreatedTotal = new Counter('custom_orders_created_total');
export const registrationsTotal = new Counter('custom_users_registered_total');