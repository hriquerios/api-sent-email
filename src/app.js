require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const emailRoutes = require('./routes/emailRoutes');

const app = express();

// Segurança
app.use(helmet());

// Parse JSON
app.use(express.json({ limit: '2mb' }));

// Rate limiting global
app.use(rateLimit({
  windowMs: config.rateLimit.windowMs,
  max: config.rateLimit.max,
  message: { error: 'Muitas requisições. Tente novamente mais tarde.' },
}));

// Rotas
app.use('/api/emails', emailRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Rota não encontrada
app.use((req, res) => {
  res.status(404).json({ error: 'Rota não encontrada.' });
});

// Tratamento de erros global
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Erro interno do servidor.' });
});

app.listen(config.port, () => {
  console.log(`API de email marketing rodando na porta ${config.port}`);
  console.log(`Ambiente: ${config.nodeEnv}`);
});

module.exports = app;
