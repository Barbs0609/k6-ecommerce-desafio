# Desafio de Performance com k6

Projeto com cenarios closed e open model, SharedArray, dados dinamicos, metricas customizadas, thresholds, checks, tags, setup(), variaveis de ambiente (__ENV), dashboard HTML e analise de SLO/bonus.

Execucao:
$env:K6_WEB_DASHBOARD='true'
$env:K6_WEB_DASHBOARD_EXPORT='evidencias/dashboard-report.html'
k6 run -e BASE_URL=http://localhost:3000 test/k6/main.js
