/**
 * Stripe Payment Verification API
 * All - Verificação Real de Pagamentos
 * 
 * Esta função serverless integra com a API real da Stripe
 * para verificar PaymentIntents verdadeiros.
 * 
 * Environment Variables necessárias:
 * - STRIPE_SECRET_KEY: sk_test_... ou sk_live_...
 */

import Stripe from 'stripe';

// Inicializa Stripe SDK
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: '2024-12-18.acacia',
  typescript: true,
});

// CORS Headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

/**
 * Handler principal da API
 */
export default async function handler(req, res) {
  // Pre-flight CORS
  if (req.method === 'OPTIONS') {
    return res.status(200).setHeader('Access-Control-Allow-Origin', '*').end();
  }

  // Apenas POST
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      error: 'Método não permitido. Use POST.',
      code: 'METHOD_NOT_ALLOWED'
    });
  }

  // Verifica se STRIPE_SECRET_KEY está configurada
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error('[Stripe API] STRIPE_SECRET_KEY não configurada');
    return res.status(500).json({
      error: 'Configuração do servidor incompleta. STRIPE_SECRET_KEY não definida.',
      code: 'MISSING_STRIPE_KEY',
      hint: 'Configure a variável de ambiente STRIPE_SECRET_KEY na Vercel'
    });
  }

  try {
    const { transaction_id, email, amount } = req.body;

    // Validação básica de input
    if (!transaction_id) {
      return res.status(400).json({
        error: 'ID da transação é obrigatório',
        code: 'MISSING_TRANSACTION_ID'
      });
    }

    if (!email) {
      return res.status(400).json({
        error: 'Email é obrigatório',
        code: 'MISSING_EMAIL'
      });
    }

    console.log('[Stripe API] Verificando pagamento:', {
      transaction_id,
      email,
      has_amount: !!amount
    });

    // Busca PaymentIntent na Stripe API real
    const paymentIntent = await stripe.paymentIntents.retrieve(transaction_id);

    console.log('[Stripe API] PaymentIntent encontrado:', {
      id: paymentIntent.id,
      status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      receipt_email: paymentIntent.receipt_email
    });

    // Verifica se o email corresponde
    if (paymentIntent.receipt_email && 
        paymentIntent.receipt_email.toLowerCase() !== email.toLowerCase()) {
      return res.status(404).json({
        error: 'Email não corresponde ao pagamento',
        code: 'EMAIL_MISMATCH',
        hint: 'O email fornecido não é o mesmo associado a este pagamento'
      });
    }

    // Verifica valor (se fornecido)
    if (amount) {
      const expectedAmountCents = Math.round(parseFloat(amount.replace(',', '.')) * 100);
      if (paymentIntent.amount !== expectedAmountCents) {
        return res.status(400).json({
          error: 'Valor não corresponde',
          code: 'AMOUNT_MISMATCH',
          expected: expectedAmountCents,
          actual: paymentIntent.amount,
          hint: 'O valor fornecido difere do valor do pagamento'
        });
      }
    }

    // Mapeia status da Stripe para status da aplicação
    const statusMap = {
      'requires_payment_method': 'failed',
      'requires_confirmation': 'pending',
      'requires_action': 'pending',
      'processing': 'pending',
      'succeeded': 'succeeded',
      'canceled': 'canceled'
    };

    const appStatus = statusMap[paymentIntent.status] || paymentIntent.status;

    // Retorna dados do pagamento (sem informações sensíveis)
    return res.status(200).json({
      id: paymentIntent.id,
      status: appStatus,
      stripe_status: paymentIntent.status,
      amount: paymentIntent.amount,
      currency: paymentIntent.currency,
      created: paymentIntent.created,
      email: paymentIntent.receipt_email || email,
      description: paymentIntent.description,
      metadata: paymentIntent.metadata || {},
      payment_method_types: paymentIntent.payment_method_types,
      receipt_url: paymentIntent.receipt_url,
      client_secret: null, // Nunca expor client_secret
      last4: paymentIntent.payment_method?.card?.last4 || null,
      brand: paymentIntent.payment_method?.card?.brand || null
    });

  } catch (error) {
    console.error('[Stripe API] Erro:', error);

    // Erro da Stripe - ID inválido
    if (error.type === 'StripeInvalidRequestError') {
      return res.status(400).json({
        error: 'ID da transação inválido',
        code: 'INVALID_TRANSACTION_ID',
        stripe_error: error.message,
        hint: 'Verifique se o ID começa com "pi_" e está correto'
      });
    }

    // Erro de autenticação (chave inválida)
    if (error.type === 'StripeAuthenticationError') {
      return res.status(401).json({
        error: 'Erro de autenticação com Stripe',
        code: 'STRIPE_AUTH_ERROR',
        hint: 'Verifique se STRIPE_SECRET_KEY está correta'
      });
    }

    // PaymentIntent não encontrado
    if (error.statusCode === 404) {
      return res.status(404).json({
        error: 'Pagamento não encontrado',
        code: 'PAYMENT_NOT_FOUND',
        hint: 'Verifique se o ID da transação está correto'
      });
    }

    // Erro genérico
    return res.status(500).json({
      error: 'Erro ao verificar pagamento',
      code: 'INTERNAL_ERROR',
      message: error.message,
      hint: 'Tente novamente em alguns instantes'
    });
  }
}

/**
 * Configurações da Vercel
 */
export const config = {
  api: {
    bodyParser: true,
    externalResolver: true,
  },
};
