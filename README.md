# API de Email Marketing

API REST para envio de emails de marketing com suporte a templates HTML, envio individual e campanhas em massa.

## Funcionalidades

- Envio de email individual
- Envio em massa (campanha) com personalização por destinatário
- Templates HTML prontos (boas-vindas, promoção, newsletter)
- Autenticação via API Key
- Rate limiting para proteção contra abuso
- Variáveis dinâmicas nos templates (`{{name}}`, `{{email}}`, etc.)
- Modo de teste automático via [Ethereal Email](https://ethereal.email) (sem configuração SMTP)

## Estrutura do projeto

```
api-sent-email/
├── src/
│   ├── app.js                         # Servidor Express principal
│   ├── config/
│   │   └── env.js                     # Leitura de variáveis de ambiente
│   ├── controllers/
│   │   └── emailController.js         # Lógica dos endpoints
│   ├── services/
│   │   └── emailService.js            # Integração com Nodemailer
│   ├── middleware/
│   │   ├── auth.js                    # Autenticação via X-Api-Key
│   │   └── validate.js                # Validação de inputs
│   ├── routes/
│   │   └── emailRoutes.js             # Definição das rotas
│   └── templates/
│       ├── welcome.html               # Template de boas-vindas
│       ├── promotion.html             # Template de promoção com desconto
│       └── newsletter.html            # Template de newsletter
├── test.js                            # Script de testes automáticos
├── .env.example                       # Modelo de configuração
└── package.json
```

## Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- Uma conta de email com SMTP habilitado (Gmail, Outlook, SendGrid, etc.) — opcional para testes

## Como rodar

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

Copie o arquivo de exemplo:

```bash
cp .env.example .env
```

Edite o `.env` com seus valores:

```env
PORT=3000
NODE_ENV=development
API_KEY=troque-por-uma-chave-secreta-forte

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=seu_email@gmail.com
SMTP_PASS=sua_senha_de_app

EMAIL_FROM_NAME=Marketing
EMAIL_FROM_ADDRESS=seu_email@gmail.com
```

> **Modo teste (sem SMTP):** Se `SMTP_USER` e `SMTP_PASS` estiverem vazios, a API usa o Ethereal Email automaticamente. Os emails não são entregues de verdade, mas você recebe um link para visualizá-los no navegador.

> **Gmail:** Para usar o Gmail em produção, ative a verificação em duas etapas e gere uma **Senha de App** em: Conta Google > Segurança > Senhas de app. Use essa senha no campo `SMTP_PASS`.

### 3. Iniciar o servidor

```bash
# Desenvolvimento (com hot reload)
npm run dev

# Produção
npm start
```

O servidor estará disponível em `http://localhost:3000`.

### 4. Rodar os testes automáticos

Com o servidor rodando, em outro terminal:

```bash
node test.js
```

O script dispara todos os endpoints e exibe links de visualização dos emails (via Ethereal no modo teste).

---

## Endpoints

Todos os endpoints de email exigem o header `X-Api-Key` com a chave definida no `.env`.

### Health check

```
GET /health
```

Resposta:
```json
{ "status": "ok", "timestamp": "2026-04-12T12:00:00.000Z" }
```

---

### Listar templates disponíveis

```
GET /api/emails/templates
Headers: X-Api-Key: <sua-chave>
```

Resposta:
```json
{ "templates": ["welcome", "promotion", "newsletter"] }
```

---

### Enviar email individual

```
POST /api/emails/send
Headers: X-Api-Key: <sua-chave>
         Content-Type: application/json
```

**Corpo com template:**
```json
{
  "to": "cliente@email.com",
  "subject": "Bem-vindo!",
  "template": "welcome",
  "templateData": {
    "name": "João Silva",
    "cta_url": "https://seusite.com/entrar",
    "unsubscribe_url": "https://seusite.com/descadastrar"
  }
}
```

**Corpo com HTML customizado:**
```json
{
  "to": "cliente@email.com",
  "subject": "Olá!",
  "html": "<h1>Olá mundo!</h1><p>Este é um email personalizado.</p>"
}
```

---

### Enviar campanha em massa

```
POST /api/emails/bulk
Headers: X-Api-Key: <sua-chave>
         Content-Type: application/json
```

```json
{
  "recipients": [
    { "email": "ana@email.com", "name": "Ana" },
    { "email": "bruno@email.com", "name": "Bruno" }
  ],
  "subject": "Oferta exclusiva para {{name}}!",
  "template": "promotion",
  "templateData": {
    "discount": "30",
    "product_name": "Curso Premium",
    "product_description": "Acesso completo a todos os módulos.",
    "original_price": "299,00",
    "discounted_price": "209,00",
    "expires_at": "30/04/2026",
    "cta_url": "https://seusite.com/oferta",
    "unsubscribe_url": "https://seusite.com/descadastrar"
  }
}
```

Resposta:
```json
{
  "success": true,
  "campaignId": "uuid-gerado",
  "summary": { "total": 2, "sent": 2, "failed": 0 },
  "results": {
    "sent": [
      { "email": "ana@email.com", "messageId": "..." },
      { "email": "bruno@email.com", "messageId": "..." }
    ],
    "failed": []
  }
}
```

---

## Templates disponíveis

| Template | Variáveis obrigatórias | Descrição |
|----------|------------------------|-----------|
| `welcome` | `name`, `cta_url`, `unsubscribe_url` | Email de boas-vindas |
| `promotion` | `name`, `discount`, `product_name`, `product_description`, `original_price`, `discounted_price`, `expires_at`, `cta_url`, `unsubscribe_url` | Oferta com desconto |
| `newsletter` | `name`, `edition`, `date`, `headline_title`, `headline_excerpt`, `headline_url`, `content`, `cta_text`, `cta_url`, `unsubscribe_url` | Newsletter periódica |

Para criar novos templates, adicione arquivos `.html` na pasta `src/templates/`. As variáveis são definidas com a sintaxe `{{nome_da_variavel}}`.

---

## Segurança

- Todas as rotas de email exigem autenticação via header `X-Api-Key`
- Rate limiting padrão: 100 requisições a cada 15 minutos por IP
- Headers de segurança aplicados via [Helmet](https://helmetjs.github.io/)
- O arquivo `.env` está listado no `.gitignore` e nunca deve ser versionado
