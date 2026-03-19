# All | Verificação de Pagamentos Stripe

> Site de verificação **REAL** de pagamentos Stripe - integração direta com a API da Stripe.

## 🚀 Deploy Rápido

### 1. Obter Stripe Key
1. Acesse https://dashboard.stripe.com/apikeys
2. Copie **Test Secret Key** (`sk_test_...`)

### 2. Deploy na Vercel
```bash
# GitHub
git init && git add . && git commit -m "Initial commit"
# Push para GitHub, depois importe na Vercel
```

### 3. Configurar Vercel
1. **Settings** → **Environment Variables**
2. Adicione: `STRIPE_SECRET_KEY = sk_test_...`
3. **Redeploy**

### 4. Testar
- Acesse `/setup.html` para verificar configuração
- Acesse `/` para verificar pagamentos

---

## 📚 Documentação Completa

Veja [README-REAL.md](./README-REAL.md) para documentação completa.

## 📁 Estrutura

```
├── index.html              # Página principal
├── setup.html              # Verificação de configuração
├── testes.html             # Página de testes
├── api/verify.js           # Backend real (Stripe API)
├── js/                     # Frontend
├── css/                    # Estilos
├── .env.example            # Template env vars
├── package.json            # Dependências (stripe)
└── vercel.json             # Config Vercel
```

## 🔌 Como Funciona

```
Frontend → /api/verify → Stripe API → Dados Reais
```

## ✅ Checklist de Deploy

- [ ] Push para GitHub
- [ ] Deploy na Vercel
- [ ] `STRIPE_SECRET_KEY` configurada
- [ ] Redeploy realizado
- [ ] `/setup.html` mostra ✅
- [ ] Teste com ID real da Stripe

## 🔗 Links

- [Stripe Dashboard](https://dashboard.stripe.com/apikeys)
- [Vercel Dashboard](https://vercel.com/dashboard)
- [Documentação Completa](./README-REAL.md)

---

**Desenvolvido com ❤️ - Dados 100% Reais**
