const express = require('express');
const axios = require('axios');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const AUTH_URL = process.env.AUTH_URL || 'http://localhost:5001';
const METRICS_URL = process.env.METRICS_URL || 'http://localhost:5002';

const requestLog = [];

app.use((req, res, next) => {
  const log = {
    method: req.method,
    path: req.path,
    timestamp: new Date().toISOString(),
    ip: req.ip
  };
  requestLog.unshift(log);
  if (requestLog.length > 100) requestLog.pop();
  next();
});

app.get('/health', (req, res) => {
  res.json({ service: 'gateway-service', status: 'healthy', uptime: process.uptime() });
});

app.get('/status', async (req, res) => {
  const services = ['auth-service', 'gateway-service', 'metrics-service'];
  const urls = [AUTH_URL, `http://localhost:${process.env.PORT || 5000}`, METRICS_URL];

  const statuses = await Promise.all(
    [AUTH_URL, METRICS_URL].map(async (url) => {
      try {
        const r = await axios.get(`${url}/health`, { timeout: 2000 });
        return { ...r.data, status: 'healthy' };
      } catch {
        return { status: 'unreachable' };
      }
    })
  );

  res.json({
    gateway: { service: 'gateway-service', status: 'healthy', uptime: process.uptime() },
    auth: statuses[0],
    metrics: statuses[1],
    totalRequests: requestLog.length
  });
});

app.get('/logs', (req, res) => {
  res.json({ logs: requestLog.slice(0, 20) });
});

// Proxy auth routes
app.post('/auth/register', async (req, res) => {
  try {
    const r = await axios.post(`${AUTH_URL}/register`, req.body);
    res.json(r.data);
  } catch (e) {
    res.status(e.response?.status || 500).json(e.response?.data || { message: 'Auth service error' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const r = await axios.post(`${AUTH_URL}/login`, req.body);
    res.json(r.data);
  } catch (e) {
    res.status(e.response?.status || 500).json(e.response?.data || { message: 'Auth service error' });
  }
});

// Proxy metrics routes
app.get('/metrics', async (req, res) => {
  try {
    const r = await axios.get(`${METRICS_URL}/metrics`);
    res.json(r.data);
  } catch (e) {
    res.status(500).json({ message: 'Metrics service error' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Gateway service running on port ${PORT}`));
