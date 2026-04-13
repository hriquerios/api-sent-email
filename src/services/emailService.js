const nodemailer = require('nodemailer');
const config = require('../config/env');

const isTestMode = !config.smtp.user || !config.smtp.pass;

class EmailService {
  constructor() {
    this.transporter = null;
    this.testAccount = null;
  }

  async _getTransporter() {
    if (this.transporter) return this.transporter;

    if (isTestMode) {
      this.testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransport({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: this.testAccount.user,
          pass: this.testAccount.pass,
        },
      });
      console.log('\n[MODO TESTE] Usando Ethereal Email — nenhum email real será enviado.');
      console.log(`[MODO TESTE] Conta: ${this.testAccount.user}\n`);
    } else {
      this.transporter = nodemailer.createTransport({
        host: config.smtp.host,
        port: config.smtp.port,
        secure: config.smtp.secure,
        auth: {
          user: config.smtp.user,
          pass: config.smtp.pass,
        },
      });
    }

    return this.transporter;
  }

  async verifyConnection() {
    const transporter = await this._getTransporter();
    return transporter.verify();
  }

  async sendSingle({ to, subject, html, text }) {
    const transporter = await this._getTransporter();
    const from = isTestMode
      ? `"${config.email.fromName}" <${this.testAccount.user}>`
      : `"${config.email.fromName}" <${config.email.fromAddress}>`;

    const mailOptions = { from, to, subject, html, text: text || this._stripHtml(html) };

    const info = await transporter.sendMail(mailOptions);

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`[MODO TESTE] Visualizar email: ${previewUrl}`);
    }

    return {
      messageId: info.messageId,
      accepted: info.accepted,
      ...(previewUrl && { previewUrl }),
    };
  }

  async sendBulk({ recipients, subject, html, text }) {
    const transporter = await this._getTransporter();
    const results = { sent: [], failed: [] };

    for (const recipient of recipients) {
      try {
        const personalizedHtml = this._personalize(html, recipient);
        const personalizedText = text ? this._personalize(text, recipient) : this._stripHtml(personalizedHtml);
        const from = isTestMode
          ? `"${config.email.fromName}" <${this.testAccount.user}>`
          : `"${config.email.fromName}" <${config.email.fromAddress}>`;

        const info = await transporter.sendMail({
          from,
          to: recipient.email,
          subject: this._personalize(subject, recipient),
          html: personalizedHtml,
          text: personalizedText,
        });

        const previewUrl = nodemailer.getTestMessageUrl(info);
        if (previewUrl) {
          console.log(`[MODO TESTE] ${recipient.email} → ${previewUrl}`);
        }

        results.sent.push({
          email: recipient.email,
          messageId: info.messageId,
          ...(previewUrl && { previewUrl }),
        });
      } catch (error) {
        results.failed.push({ email: recipient.email, error: error.message });
      }
    }

    return results;
  }

  _personalize(template, recipient) {
    return template
      .replace(/\{\{name\}\}/g, recipient.name || '')
      .replace(/\{\{email\}\}/g, recipient.email || '')
      .replace(/\{\{([^}]+)\}\}/g, (match, key) => recipient[key.trim()] || match);
  }

  _stripHtml(html) {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }
}

module.exports = new EmailService();
