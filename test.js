/**
 * Script de teste automático da API de Email Marketing
 * Rode com: node test.js
 *
 * A API_KEY é lida do arquivo .env (variável API_KEY).
 * Certifique-se de que o servidor está rodando antes de executar.
 */

require('dotenv').config();

const API_KEY = process.env.API_KEY;
const BASE_URL = `http://localhost:${process.env.PORT || 3000}`;

if (!API_KEY) {
  console.error('Erro: variável API_KEY não encontrada no .env');
  process.exit(1);
}

async function request(method, path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': API_KEY,
    },
    ...(body && { body: JSON.stringify(body) }),
  });
  return { status: res.status, data: await res.json() };
}

function log(label, result) {
  const ok = result.status >= 200 && result.status < 300;
  console.log(`\n${ok ? '✓' : '✗'} ${label} [${result.status}]`);
  if (result.data?.previewUrl) {
    console.log(`  → Ver email: ${result.data.previewUrl}`);
  }
  if (result.data?.results?.sent) {
    result.data.results.sent.forEach(r => {
      if (r.previewUrl) console.log(`  → ${r.email}: ${r.previewUrl}`);
    });
  }
  if (!ok) {
    console.log('  Erro:', JSON.stringify(result.data, null, 2));
  }
}

async function run() {
  console.log('=== Testes da API de Email Marketing ===');
  console.log(`Base URL: ${BASE_URL}\n`);

  // 1. Health check
  const health = await request('GET', '/health');
  log('Health check', health);

  // 2. Listar templates
  const templates = await request('GET', '/api/emails/templates');
  log('Listar templates', templates);
  if (templates.data?.templates) {
    console.log('  Templates:', templates.data.templates.join(', '));
  }

  // 3. Email individual — template welcome
  const single = await request('POST', '/api/emails/send', {
    to: 'teste@exemplo.com',
    subject: 'Bem-vindo ao nosso serviço!',
    template: 'welcome',
    templateData: {
      name: 'João Silva',
      cta_url: 'https://seusite.com/entrar',
      unsubscribe_url: 'https://seusite.com/descadastrar',
    },
  });
  log('Envio individual (template welcome)', single);

  // 4. Email individual — template promotion
  const promo = await request('POST', '/api/emails/send', {
    to: 'cliente@exemplo.com',
    subject: 'Oferta especial para você!',
    template: 'promotion',
    templateData: {
      name: 'Maria',
      discount: '40',
      product_name: 'Curso Premium',
      product_description: 'Acesso completo a todos os módulos por 1 ano.',
      original_price: '499,00',
      discounted_price: '299,00',
      expires_at: '30/04/2026',
      cta_url: 'https://seusite.com/oferta',
      unsubscribe_url: 'https://seusite.com/descadastrar',
    },
  });
  log('Envio individual (template promotion)', promo);

  // 5. Campanha em massa
  const bulk = await request('POST', '/api/emails/bulk', {
    recipients: [
      { email: 'ana@exemplo.com', name: 'Ana' },
      { email: 'bruno@exemplo.com', name: 'Bruno' },
      { email: 'carla@exemplo.com', name: 'Carla' },
    ],
    subject: 'Newsletter — Abril 2026',
    template: 'newsletter',
    templateData: {
      edition: 'Edição #12',
      date: 'Abril 2026',
      headline_title: 'Novidades do produto',
      headline_excerpt: 'Lançamos novas funcionalidades que vão facilitar o seu dia a dia.',
      headline_url: 'https://seusite.com/novidades',
      content: '<p>Este mês foi repleto de novidades. Obrigado por fazer parte da nossa comunidade!</p>',
      cta_text: 'Ver todas as novidades',
      cta_url: 'https://seusite.com/novidades',
      unsubscribe_url: 'https://seusite.com/descadastrar',
    },
  });
  log('Envio em massa — 3 destinatários (template newsletter)', bulk);
  if (bulk.data?.summary) {
    const { total, sent, failed } = bulk.data.summary;
    console.log(`  Resumo: ${sent}/${total} enviados, ${failed} falhas`);
  }

  // 6. Teste de validação (deve retornar erro 400)
  const invalid = await request('POST', '/api/emails/send', {
    to: 'email-invalido',
    subject: '',
  });
  log('Validação — email e assunto inválidos (esperado 400)', invalid);

  // 7. Teste de autenticação (deve retornar erro 401)
  const res = await fetch(`${BASE_URL}/api/emails/templates`);
  const authFail = { status: res.status, data: await res.json() };
  log('Autenticação — sem API key (esperado 401)', authFail);

  console.log('\n=== Testes concluídos ===');
  console.log('Abra os links "Ver email" acima para visualizar os emails no Ethereal.');
}

run().catch(console.error);
