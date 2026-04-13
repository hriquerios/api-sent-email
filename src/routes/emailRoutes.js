const express = require('express');
const { body } = require('express-validator');
const router = express.Router();

const { apiKeyAuth } = require('../middleware/auth');
const { handleValidation } = require('../middleware/validate');
const { sendSingle, sendBulk, listTemplates } = require('../controllers/emailController');

// Validações compartilhadas
const subjectValidation = body('subject')
  .notEmpty().withMessage('O assunto é obrigatório.')
  .isLength({ max: 200 }).withMessage('O assunto deve ter no máximo 200 caracteres.');

const htmlOrTemplateValidation = body().custom((body) => {
  if (!body.html && !body.template) {
    throw new Error('Informe "html" ou "template".');
  }
  return true;
});

// POST /api/emails/send — envio individual
router.post(
  '/send',
  apiKeyAuth,
  [
    body('to').isEmail().withMessage('Email de destino inválido.'),
    subjectValidation,
    htmlOrTemplateValidation,
  ],
  handleValidation,
  sendSingle
);

// POST /api/emails/bulk — envio em massa
router.post(
  '/bulk',
  apiKeyAuth,
  [
    body('recipients')
      .isArray({ min: 1 }).withMessage('Informe ao menos um destinatário.')
      .custom(arr => arr.every(r => r.email && /\S+@\S+\.\S+/.test(r.email)))
      .withMessage('Todos os destinatários devem ter um campo "email" válido.'),
    subjectValidation,
    htmlOrTemplateValidation,
  ],
  handleValidation,
  sendBulk
);

// GET /api/emails/templates — lista templates disponíveis
router.get('/templates', apiKeyAuth, listTemplates);

module.exports = router;
