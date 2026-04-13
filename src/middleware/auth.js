const config = require('../config/env');

function apiKeyAuth(req, res, next) {
  const apiKey = req.headers['x-api-key'];

  if (!apiKey) {
    return res.status(401).json({ error: 'API key ausente. Informe o header X-Api-Key.' });
  }

  if (apiKey !== config.apiKey) {
    return res.status(403).json({ error: 'API key inválida.' });
  }

  next();
}

module.exports = { apiKeyAuth };
