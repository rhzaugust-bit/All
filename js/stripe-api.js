/**
 * Stripe API Integration - REAL
 * Marca: All
 * 
 * Integração com API real da Stripe para verificação de pagamentos
 * 
 * ⚠️ IMPORTANTE: Esta função chama o backend /api/verify
 * que então chama a Stripe API com a Secret Key.
 * NUNCA exponha sua Stripe Secret Key no frontend!
 */

/* ============================================
 * CONFIGURAÇÃO
 * ============================================ */

// URL base da API (mesmo domínio em produção)
const API_BASE_URL = '/api';

// Timeout para requisições (ms)
const API_TIMEOUT = 30000;

/* ============================================
 * FUNÇÕES PRINCIPAIS
 * ============================================ */

/**
 * Verifica status de um pagamento Stripe
 */
export async function verifyPayment({ transactionId, email, amount }) {
  // Validação básica antes de chamar API
  if (!transactionId || !email) {
    throw createApiError('ID da transação e email são obrigatórios', 'MISSING_PARAMS', 400);
  }

  try {
    const response = await fetchWithTimeout(`${API_BASE_URL}/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        transaction_id: transactionId,
        email: email,
        amount: amount ? parseAmount(amount) : null
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw createApiError(
        data.error || 'Falha na verificação do pagamento',
        data.code || 'API_ERROR',
        response.status
      );
    }

    // Retorna dados normalizados
    return normalizePaymentStatus(data);
    
  } catch (error) {
    // Se for erro de rede/conexão
    if (error.name === 'TypeError' && error.message.includes('fetch')) {
      throw createApiError(
        'Não foi possível conectar ao servidor. Verifique sua conexão.',
        'NETWORK_ERROR',
        0
      );
    }
    
    // Se for timeout
    if (error.name === 'AbortError') {
      throw createApiError(
        'Tempo de resposta excedido. Tente novamente.',
        'TIMEOUT',
        408
      );
    }
    
    // Re-lança erros da API
    if (error.isApiError) {
      throw error;
    }
    
    // Erro genérico
    throw createApiError(
      'Erro ao verificar pagamento. Tente novamente.',
      'UNKNOWN_ERROR',
      500
    );
  }
}

/**
 * Verifica se Stripe está configurada
 */
export async function isStripeConfigured() {
  try {
    const response = await fetch('/api/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transaction_id: 'test', email: 'test@test.com' })
    });
    
    const data = await response.json();
    
    // Se retornar erro de MISSING_STRIPE_KEY, não está configurada
    return data.code !== 'MISSING_STRIPE_KEY';
  } catch {
    return false;
  }
}

/* ============================================
 * HELPERS DE API
 * ============================================ */

/**
 * Fetch com timeout
 */
export async function fetchWithTimeout(url, options = {}, timeoutMs = API_TIMEOUT) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    return response;
  } finally {
    clearTimeout(timeoutId);
  }
}

/**
 * Cria um erro de API padronizado
 */
export function createApiError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  error.isApiError = true;
  return error;
}

/**
 * Normaliza resposta da API
 */
function normalizePaymentStatus(data) {
  return {
    id: data.id || data.transaction_id,
    status: mapStripeStatus(data.status),
    amount: data.amount || 0,
    currency: data.currency || 'brl',
    email: data.email || data.receipt_email,
    created: data.created || Date.now(),
    description: data.description,
    metadata: data.metadata || {},
    paymentMethod: data.payment_method_types?.[0],
    last4: data.last4,
    brand: data.brand,
    receiptUrl: data.receipt_url
  };
}

/**
 * Mapeia status da Stripe
 */
function mapStripeStatus(stripeStatus) {
  const statusMap = {
    'requires_payment_method': 'failed',
    'requires_confirmation': 'pending',
    'requires_action': 'pending',
    'processing': 'pending',
    'succeeded': 'succeeded',
    'canceled': 'canceled'
  };
  
  return statusMap[stripeStatus] || stripeStatus;
}

/**
 * Parse valor monetário para centavos
 */
function parseAmount(amount) {
  if (!amount) return 0;
  const value = parseFloat(amount.replace(/\./g, '').replace(',', '.'));
  return Math.round(value * 100);
}
