const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const startTime = Date.now();
const metrics = {
  requests: 0,
  errors: 0,
  deployments: [
    { id: 1, service: 'auth-service', version: 'v1.2.0', status: 'running', timestamp: new Date(Date.now() - 3600000).toISOString() },
    { id: 2, service: 'gateway-service', version: 'v1.1.0', status: 'running', timestamp: new Date(Date.now() - 7200000).toISOString() },
    { id: 3, service: 'metrics-service', version: 'v1.0.0', status: 'running', timestamp: new Date(Date.now() - 1800000).toISOString() },
  ]
};

app.use((req, res, next) => {
  metrics.requests++;
  next();
});

app.get('/health', (req, res) => {
  res.json({ service: 'metrics-service', status: 'healthy', uptime: process.uptime() });
});

app.get('/metrics', (req, res) => {
  const uptimeMs = Date.now() - startTime;
  res.json({
    uptime: Math.floor(uptimeMs / 1000),
    uptimeHuman: `${Math.floor(uptimeMs / 60000)}m ${Math.floor((uptimeMs % 60000) / 1000)}s`,
    totalRequests: metrics.requests,
    errors: metrics.errors,
    memoryUsage: process.memoryUsage(),
    deployments: metrics.deployments,
    cpuUsage: process.cpuUsage(),
    nodeVersion: process.version,
    platform: process.platform
  });
});

app.post('/deployments', (req, res) => {
  const { service, version } = req.body;
  const deployment = {
    id: metrics.deployments.length + 1,
    service,
    version,
    status: 'running',
    timestamp: new Date().toISOString()
  };
  metrics.deployments.unshift(deployment);
  res.status(201).json(deployment);
});

const PORT = process.env.PORT || 5002;
app.listen(PORT, () => console.log(`Metrics service running on port ${PORT}`));
