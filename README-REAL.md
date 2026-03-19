# All | Verificação de Pagamentos Stripe

Site de verificação **REAL** de pagamentos Stripe - integração direta com a API da Stripe.

## 🎯 Visão Geral

Aplicação web que verifica pagamentos **VERDADEIROS** na Stripe API:

- **Backend Real**: Serverless Function na Vercel
- **API Stripe**: Integração oficial com SDK Stripe
- **Dados Verdadeiros**: Retorna informações reais do pagamento
- **Seguro**: Secret Key apenas no backend
- **Frontend Premium**: Design Stripe-compliant

## 📁 Estrutura

```
stripe-verification/
├── index.html              # Página principal
├── api/
│   └── verify.js           # Backend real (Stripe API)
├── js/
│   ├── main.js             # Lógica principal
│   ├── stripe-api.js       # Cliente API Stripe
│   ├── validation.js       # Validação
│   └── utils.js            # Helpers
├── css/                    # Estilos
├── assets/                 # SVG, ícones
├── .env.example            # Template env vars
├── package.json            # Dependências
└── vercel.json             # Config Vercel
```

## 🚀 Deploy na Vercel

### Passo 1: Obter Stripe Secret Key

1. Acesse https://dashboard.stripe.com/apikeys
2. Copie a **Test Secret Key** (começa com `sk_test_...`)
3. Para produção, use a **Live Secret Key** (`sk_live_...`)

### Passo 2: Deploy

#### Opção A: GitHub + Vercel (Recomendado)

```bash
# 1. Inicialize git
cd stripe-verification
git init
git add .
git commit -m "Initial commit"

# 2. Crie repositório no GitHub
# github.com/new

# 3. Push
git remote add origin https://github.com/SEU_USUARIO/all-stripe-verification.git
git branch -M main
git push -u origin main
```

Agora na Vercel:
1. Acesse vercel.com/new
2. Importe o repositório do GitHub
3. **IMPORTANTE**: Adicione a variável de ambiente
4. Deploy!

#### Opção B: Vercel CLI

```bash
npm i -g vercel
vercel login
vercel
```

### Passo 3: Configurar Variável de Ambiente

Na Vercel Dashboard:

1. Vá em **Settings** → **Environment Variables**
2. Adicione:
   - **Name:** `STRIPE_SECRET_KEY`
   - **Value:** `sk_test_...` (sua chave da Stripe)
3. Clique em **Save**
4. **Redeploy** para aplicar

## 🔌 Como Funciona

### Fluxo de Verificação

```
1. Usuário preenche formulário
   └── ID da Transação (pi_xxx)
   └── Email do cliente
   └── Valor (opcional)

2. Frontend chama /api/verify
   └── POST /api/verify
   └── Body: { transaction_id, email, amount }

3. Backend chama Stripe API
   └── stripe.paymentIntents.retrieve(id)
   └── Verifica email
   └── Verifica valor (se fornecido)

4. Retorna dados reais
   └── Status: succeeded/pending/failed
   └── Valor: R$ 150,00
   └── Data: 20/03/2025 14:30
   └── Email: cliente@exemplo.com
   └── Cartão: visa •••• 4242
```

### API Endpoint

**POST /api/verify**

```json
// Request
{
  "transaction_id": "pi_3Qabcd1234567890",
  "email": "cliente@exemplo.com",
  "amount": "150,00"
}

// Response (Sucesso)
{
  "id": "pi_3Qabcd1234567890",
  "status": "succeeded",
  "amount": 15000,
  "currency": "brl",
  "created": 1710950400,
  "email": "cliente@exemplo.com",
  "last4": "4242",
  "brand": "visa",
  "receipt_url": "https://stripe.com/receipts/..."
}

// Response (Erro)
{
  "error": "Email não corresponde ao pagamento",
  "code": "EMAIL_MISMATCH"
}
```

## 🧪 Testes com Dados Reais

### IDs de Teste da Stripe

Use os PaymentIntents de teste da Stripe:

```
# Pagamento bem-sucedido
pi_3Qabcd1234567890  # Substitua por um ID real da sua conta

# Pagamento pendente
pi_pending123456     # Requer ação

# Pagamento falho
pi_requires_payment  # Falhou
```

### Como Obter IDs Reais para Teste

1. Acesse https://dashboard.stripe.com/test/payments
2. Clique em um pagamento
3. Copie o ID (começa com `pi_`)
4. Use o email associado ao pagamento

### Testando Localmente

```bash
# 1. Clone .env.example para .env
cp .env.example .env

# 2. Edite .env com sua chave
STRIPE_SECRET_KEY=sk_test_...

# 3. Instale dependências
npm install

# 4. Rode frontend
npm run dev

# 5. Em outro terminal, rode API (Vercel Dev)
npm run dev:api
```

## 🔒 Segurança

### Environment Variables

```bash
# .env (NUNCA COMMITAR!)
STRIPE_SECRET_KEY=sk_test_...
```

### Headers de Segurança

- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: DENY`
- `X-XSS-Protection: 1; mode=block`
- `Content-Security-Policy` configurado

### Boas Práticas

- ✅ Secret Key apenas no backend
- ✅ CORS configurado
- ✅ Validação de input no backend
- ✅ Logs sem dados sensíveis
- ✅ HTTPS forçado (Vercel)

## 📊 Status Codes da API

| Código | Significado |
|--------|-------------|
| 200 | Pagamento verificado com sucesso |
| 400 | ID inválido ou valor não corresponde |
| 401 | Erro de autenticação (chave inválida) |
| 404 | Pagamento não encontrado ou email não corresponde |
| 405 | Método não permitido (use POST) |
| 500 | Erro interno ou Stripe não configurada |

## 🛠️ Desenvolvimento

### Comandos

```bash
# Instalar dependências
npm install

# Rodar frontend (localhost:3000)
npm run dev

# Rodar API local (Vercel Dev)
npm run dev:api

# Build
npm run build
```

### Dependências

```json
{
  "stripe": "^17.4.0"
}
```

## ⚠️ Importante

### Test Mode vs Live Mode

**Test Mode (Desenvolvimento):**
- Use `sk_test_...`
- Dados de teste da Stripe
- Sem cobrança real

**Live Mode (Produção):**
- Use `sk_live_...`
- Dados reais de clientes
- Cobranças reais!

### Nunca Exponha

- ❌ NUNCA commitar `.env`
- ❌ NUNCA expor `STRIPE_SECRET_KEY` no frontend
- ❌ NUNCA usar Live Key em desenvolvimento

## 📝 Exemplo de Uso

### JavaScript (Frontend)

```javascript
const response = await fetch('/api/verify', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    transaction_id: 'pi_3Qabcd1234567890',
    email: 'cliente@exemplo.com',
    amount: '150,00'
  })
});

const data = await response.json();

if (response.ok) {
  console.log('Status:', data.status);
  console.log('Valor:', data.amount / 100);
} else {
  console.error('Erro:', data.error);
}
```

### Node.js (Backend)

```javascript
import Stripe from 'stripe';
const stripe = new Stripe('sk_test_...');

const payment = await stripe.paymentIntents.retrieve('pi_3Qabcd1234567890');
console.log(payment.status); // 'succeeded'
```

## 🔗 Links Úteis

- [Stripe Dashboard](https://dashboard.stripe.com/)
- [Stripe API Keys](https://dashboard.stripe.com/apikeys)
- [Stripe API Reference](https://stripe.com/docs/api)
- [Vercel Dashboard](https://vercel.com/dashboard)
- [Documentação Vercel Functions](https://vercel.com/docs/functions)

## 📄 Licença

MIT License

---

**Desenvolvido com ❤️ usando Stripe API real**

✅ Dados verdadeiros  
✅ Pagamentos reais  
✅ Integração oficial  
✅ Segurança máxima
