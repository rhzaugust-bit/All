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
 * @param {Object} params - Parâmetros de verificação
 * @param {string} params.transactionId - ID da transação Stripe (pi_xxx, ch_xxx)
 * @param {string} params.email - Email do cliente
 * @param {string} [params.amount] - Valor esperado (opcional)
 * @returns {Promise<PaymentStatus>} Status do pagamento
 * @throws {ApiError} Se falhar na verificação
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
 * Busca detalhes completos de um pagamento
 * @param {string} transactionId - ID da transação
 * @returns {Promise<Object>} Detalhes completos do pagamento
 */
export async function getPaymentDetails(transactionId) {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/payments/${encodeURIComponent(transactionId)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );

    if (!response.ok) {
      const errorData = await safeJsonParse(response);
      throw createApiError(
        errorData.message || 'Pagamento não encontrado',
        errorData.code || 'NOT_FOUND',
        response.status
      );
    }

    return await response.json();
    
  } catch (error) {
    if (error.name === 'AbortError') {
      throw createApiError('Tempo de resposta excedido', 'TIMEOUT', 408);
    }
    throw error;
  }
}

/**
 * Lista pagamentos de um email (últimos 30 dias)
 * @param {string} email - Email do cliente
 * @returns {Promise<Array<PaymentStatus>>} Lista de pagamentos
 */
export async function listPaymentsByEmail(email) {
  try {
    const response = await fetchWithTimeout(
      `${API_BASE_URL}/payments?email=${encodeURIComponent(email)}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      }
    );

    if (!response.ok) {
      const errorData = await safeJsonParse(response);
      throw createApiError(
        errorData.message || 'Erro ao buscar pagamentos',
        errorData.code || 'API_ERROR',
        response.status
      );
    }

    const data = await response.json();
    return (data.payments || []).map(normalizePaymentStatus);
    
  } catch (error) {
    if (error.name === 'AbortError') {
      throw createApiError('Tempo de resposta excedido', 'TIMEOUT', 408);
    }
    throw error;
  }
}

/* ============================================
 * HELPERS DE API
 * ============================================ */

/**
 * Fetch com timeout
 * @param {string} url - URL para requisitar
 * @param {RequestInit} options - Opções do fetch
 * @param {number} timeoutMs - Timeout em ms (padrão: API_TIMEOUT)
 * @returns {Promise<Response>} Resposta da requisição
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
 * Parse JSON seguro (não lança erro se falhar)
 * @param {Response} response - Response do fetch
 * @returns {Promise<Object>} Dados parseados ou objeto vazio
 */
async function safeJsonParse(response) {
  try {
    const text = await response.text();
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}

/**
 * Cria um erro de API padronizado
 * @param {string} message - Mensagem de erro
 * @param {string} [code] - Código do erro
 * @param {number} [status] - Status HTTP
 * @returns {ApiError} Erro padronizado
 */
export function createApiError(message, code, status) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  error.isApiError = true;
  return error;
}

/**
 * Normaliza resposta da API para formato consistente
 * @param {Object} data - Dados brutos da API
 * @returns {PaymentStatus} Status normalizado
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
    // Campos adicionais
    paymentMethod: data.payment_method_types?.[0],
    last4: data.last4,
    brand: data.brand,
    receiptUrl: data.receipt_url
  };
}

/**
 * Mapeia status da Stripe para status da aplicação
 * @param {string} stripeStatus - Status da Stripe
 * @returns {string} Status normalizado
 */
function mapStripeStatus(stripeStatus) {
  const statusMap = {
    // Stripe PaymentIntent statuses
    'requires_payment_method': 'failed',
    'requires_confirmation': 'pending',
    'requires_action': 'pending',
    'processing': 'pending',
    'succeeded': 'succeeded',
    'canceled': 'canceled',
    
    // Stripe Charge statuses
    'pending': 'pending',
    'failed': 'failed',
    'refunded': 'refunded',
    'partially_refunded': 'partially_refunded',
    
    // Fallback
    'unknown': 'unknown'
  };
  
  return statusMap[stripeStatus] || stripeStatus;
}

/**
 * Parse valor monetário para centavos (formato Stripe)
 * @param {string} amount - Valor formatado (ex: "100,00")
 * @returns {number} Valor em centavos
 */
function parseAmount(amount) {
  if (!amount) return 0;
  
  // Remove formatação brasileira e converte para centavos
  const value = parseFloat(amount.replace(/\./g, '').replace(',', '.'));
  return Math.round(value * 100);
}

/* ============================================
 * DETECÇÃO DE AMBIENTE
 * ============================================ */

/**
 * Verifica se está em ambiente de desenvolvimento local
 * @returns {boolean} True se development
 */
export function isDevelopment() {
  return (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.port !== ''
  );
}

/**
 * Verifica se a API Stripe está configurada
 * @returns {Promise<boolean>} True se configurada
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
