const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const emailService = require('../services/emailService');

const TEMPLATES_DIR = path.join(__dirname, '../templates');

function loadTemplate(templateName) {
  const filePath = path.join(TEMPLATES_DIR, `${templateName}.html`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Template "${templateName}" não encontrado.`);
  }
  return fs.readFileSync(filePath, 'utf-8');
}

async function sendSingle(req, res) {
  const { to, subject, html, text, template, templateData } = req.body;

  let emailHtml = html;

  if (template) {
    let rawTemplate = loadTemplate(template);
    if (templateData) {
      rawTemplate = rawTemplate.replace(/\{\{(\w+)\}\}/g, (match, key) =>
        templateData[key] !== undefined ? templateData[key] : match
      );
    }
    emailHtml = rawTemplate;
  }

  const result = await emailService.sendSingle({ to, subject, html: emailHtml, text });

  res.status(200).json({
    success: true,
    messageId: result.messageId,
    accepted: result.accepted,
  });
}

async function sendBulk(req, res) {
  const { recipients, subject, html, text, template, templateData } = req.body;
  const campaignId = uuidv4();

  let baseHtml = html;

  if (template) {
    let rawTemplate = loadTemplate(template);
    if (templateData) {
      rawTemplate = rawTemplate.replace(/\{\{(\w+)\}\}/g, (match, key) => {
        if (['name', 'email'].includes(key)) return match;
        return templateData[key] !== undefined ? templateData[key] : match;
      });
    }
    baseHtml = rawTemplate;
  }

  const results = await emailService.sendBulk({ recipients, subject, html: baseHtml, text });

  res.status(200).json({
    success: true,
    campaignId,
    summary: {
      total: recipients.length,
      sent: results.sent.length,
      failed: results.failed.length,
    },
    results,
  });
}

function listTemplates(req, res) {
  const templates = fs
    .readdirSync(TEMPLATES_DIR)
    .filter(f => f.endsWith('.html'))
    .map(f => f.replace('.html', ''));

  res.status(200).json({ templates });
}

module.exports = { sendSingle, sendBulk, listTemplates };
