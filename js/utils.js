/**
 * Utils.js - Helper Functions
 * Marca: All
 * 
 * Funções utilitárias para formatação, máscaras e helpers gerais
 * Vanilla JS ES2025+ - Sem dependências
 */

/* ============================================
 * FORMATAÇÃO DE MOEDA (BRL)
 * ============================================ */

/**
 * Formata um número como moeda brasileira (R$)
 * @param {number|string} value - Valor a formatar
 * @returns {string} Valor formatado como R$
 */
export function formatCurrency(value) {
  if (!value && value !== 0) return '';
  
  const num = typeof value === 'string' ? parseFloat(value.replace(',', '.')) : value;
  
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(num);
}

/**
 * Parse de valor formatado como moeda para número
 * @param {string} value - Valor formatado (ex: "1.000,00")
 * @returns {number} Valor numérico
 */
export function parseCurrency(value) {
  if (!value) return 0;
  
  // Remove tudo que não é dígito, vírgula ou menos
  const cleaned = value.replace(/[^\d,-]/g, '');
  
  // Substitui vírgula por ponto e converte
  return parseFloat(cleaned.replace(',', '.')) || 0;
}

/* ============================================
 * MÁSCARAS DE INPUT
 * ============================================ */

/**
 * Cria uma máscara de moeda para input
 * @returns {Function} Handler para evento input
 */
export function createCurrencyMask() {
  return (e) => {
    const input = e.target;
    let value = input.value.replace(/\D/g, '');
    
    // Converte para centavos e depois para reais
    value = (Number(value) / 100).toFixed(2);
    
    // Formata com vírgula decimal
    input.value = value.replace('.', ',');
    
    // Dispara evento change para validação
    input.dispatchEvent(new Event('change', { bubbles: true }));
  };
}

/**
 * Cria uma máscara para ID de transação Stripe
 * @returns {Function} Handler para evento input
 */
export function createTransactionIdMask() {
  return (e) => {
    const input = e.target;
    let value = input.value.toLowerCase();
    
    // Força prefixo válido
    if (value && !value.startsWith('pi_') && !value.startsWith('ch_') && !value.startsWith('py_')) {
      if (value.startsWith('pi')) value = 'pi_' + value.slice(2);
      else if (value.startsWith('ch')) value = 'ch_' + value.slice(2);
      else if (value.startsWith('py')) value = 'py_' + value.slice(2);
      else if (value.length >= 2) value = 'pi_' + value;
    }
    
    // Remove caracteres inválidos (apenas lowercase, números e underscore)
    value = value.replace(/[^a-z0-9_]/g, '');
    
    // Limita tamanho máximo (Stripe IDs são ~27 chars)
    value = value.slice(0, 30);
    
    input.value = value;
  };
}

/**
 * Cria uma máscara de email básica
 * @returns {Function} Handler para evento input
 */
export function createEmailMask() {
  return (e) => {
    const input = e.target;
    // Remove espaços e caracteres inválidos para email
    input.value = input.value.replace(/\s+/g, '').toLowerCase();
  };
}

/**
 * Cria uma máscara de telefone brasileiro
 * @returns {Function} Handler para evento input
 */
export function createPhoneMask() {
  return (e) => {
    const input = e.target;
    let value = input.value.replace(/\D/g, '');
    
    // Limita a 11 dígitos
    value = value.slice(0, 11);
    
    // Aplica formatação (11) 99999-9999
    if (value.length > 10) {
      value = value.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
    } else if (value.length > 5) {
      value = value.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
    } else if (value.length > 2) {
      value = value.replace(/^(\d{2})(\d{0,5}).*/, '($1) $2');
    } else {
      value = value.replace(/^(\d*)/, '($1');
    }
    
    input.value = value;
  };
}

/**
 * Cria uma máscara de CPF/CNPJ
 * @returns {Function} Handler para evento input
 */
export function createDocumentMask() {
  return (e) => {
    const input = e.target;
    let value = input.value.replace(/\D/g, '');
    
    // Limita a 14 dígitos (CNPJ)
    value = value.slice(0, 14);
    
    // Aplica formatação baseada no tamanho
    if (value.length > 8) {
      // CNPJ: 00.000.000/0000-00
      value = value.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{0,2}).*/, '$1.$2.$3/$4-$5');
    } else if (value.length > 3) {
      // CPF: 000.000.000-00
      value = value.replace(/^(\d{3})(\d{3})(\d{3})(\d{0,2}).*/, '$1.$2.$3-$4');
    }
    
    input.value = value;
  };
}

/* ============================================
 * DEBOUNCE & THROTTLE
 * ============================================ */

/**
 * Debounce - Limita a taxa de execução de uma função
 * @param {Function} fn - Função para debouncar
 * @param {number} delay - Delay em ms
 * @returns {Function} Função debounced
 */
export function debounce(fn, delay = 300) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Throttle - Garante que uma função seja executada no máximo uma vez por período
 * @param {Function} fn - Função para throttlar
 * @param {number} limit - Limite em ms
 * @returns {Function} Função throttled
 */
export function throttle(fn, limit = 100) {
  let inThrottle;
  return (...args) => {
    if (!inThrottle) {
      fn(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/* ============================================
 * VALIDAÇÕES
 * ============================================ */

/**
 * Valida se uma string é um email válido
 * @param {string} email - Email para validar
 * @returns {boolean} True se válido
 */
export function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Valida se é um ID de transação Stripe válido
 * @param {string} id - ID para validar
 * @returns {boolean} True se válido
 */
export function isValidTransactionId(id) {
  const stripeIdRegex = /^(pi|ch|py|seti|sub|in)_[a-zA-Z0-9]{10,}$/;
  return stripeIdRegex.test(id);
}

/**
 * Valida se uma string está vazia ou é apenas whitespace
 * @param {string} str - String para validar
 * @returns {boolean} True se vazia
 */
export function isEmpty(str) {
  return !str || str.trim().length === 0;
}

/**
 * Valida se um valor é numérico
 * @param {string|number} value - Valor para validar
 * @returns {boolean} True se numérico
 */
export function isNumeric(value) {
  return !isNaN(parseFloat(value)) && isFinite(value);
}

/* ============================================
 * HELPERS DE DOM
 * ============================================ */

/**
 * Seleciona um elemento do DOM
 * @param {string} selector - Seletor CSS
 * @param {Element} context - Contexto de busca (opcional)
 * @returns {Element|null} Elemento encontrado
 */
export function $(selector, context = document) {
  return context.querySelector(selector);
}

/**
 * Seleciona múltiplos elementos do DOM
 * @param {string} selector - Seletor CSS
 * @param {Element} context - Contexto de busca (opcional)
 * @returns {NodeList} Elementos encontrados
 */
export function $$(selector, context = document) {
  return context.querySelectorAll(selector);
}

/**
 * Adiciona classe a um elemento
 * @param {Element} el - Elemento
 * @param {string} className - Classe a adicionar
 */
export function addClass(el, className) {
  if (el && !el.classList.contains(className)) {
    el.classList.add(className);
  }
}

/**
 * Remove classe de um elemento
 * @param {Element} el - Elemento
 * @param {string} className - Classe a remover
 */
export function removeClass(el, className) {
  if (el && el.classList.contains(className)) {
    el.classList.remove(className);
  }
}

/**
 * Toggle classe em um elemento
 * @param {Element} el - Elemento
 * @param {string} className - Classe para toggle
 * @param {boolean} force - Forçar adição/remoção (opcional)
 */
export function toggleClass(el, className, force) {
  if (el) {
    el.classList.toggle(className, force);
  }
}

/**
 * Verifica se elemento tem classe
 * @param {Element} el - Elemento
 * @param {string} className - Classe para verificar
 * @returns {boolean} True se tem a classe
 */
export function hasClass(el, className) {
  return el && el.classList.contains(className);
}

/* ============================================
 * HELPERS DE DATA
 * ============================================ */

/**
 * Formata uma data para o formato brasileiro
 * @param {Date|string|number} date - Data para formatar
 * @returns {string} Data formatada (DD/MM/YYYY HH:mm)
 */
export function formatDate(date) {
  const d = new Date(date);
  
  if (isNaN(d.getTime())) return 'Data inválida';
  
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(d);
}

/**
 * Formata data relativa (há X minutos/horas/dias)
 * @param {Date|string|number} date - Data para formatar
 * @returns {string} Data relativa
 */
export function formatRelativeDate(date) {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now - d;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);
  
  if (diffMins < 1) return 'Agora mesmo';
  if (diffMins < 60) return `Há ${diffMins} minuto${diffMins > 1 ? 's' : ''}`;
  if (diffHours < 24) return `Há ${diffHours} hora${diffHours > 1 ? 's' : ''}`;
  if (diffDays < 7) return `Há ${diffDays} dia${diffDays > 1 ? 's' : ''}`;
  
  return formatDate(date);
}

/**
 * Verifica se data é válida
 * @param {any} date - Valor para verificar
 * @returns {boolean} True se data válida
 */
export function isValidDate(date) {
  const d = new Date(date);
  return !isNaN(d.getTime());
}

/* ============================================
 * HELPERS DE STRING
 * ============================================ */

/**
 * Capitaliza primeira letra de cada palavra
 * @param {string} str - String para capitalizar
 * @returns {string} String capitalizada
 */
export function capitalize(str) {
  if (!str) return '';
  return str
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

/**
 * Trunca string com reticências
 * @param {string} str - String para truncar
 * @param {number} maxLength - Tamanho máximo
 * @returns {string} String truncada
 */
export function truncate(str, maxLength = 50) {
  if (!str || str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + '...';
}

/**
 * Gera um ID único aleatório
 * @returns {string} ID único
 */
export function generateId() {
  return Math.random().toString(36).substring(2, 11);
}

/**
 * Slugify - Converte string para slug URL-safe
 * @param {string} str - String para converter
 * @returns {string} Slug
 */
export function slugify(str) {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* ============================================
 * HELPERS DE ARRAY
 * ============================================ */

/**
 * Agrupa array por chave
 * @param {Array} array - Array para agrupar
 * @param {string|Function} key - Chave ou função de agrupamento
 * @returns {Object} Objeto agrupado
 */
export function groupBy(array, key) {
  return array.reduce((result, item) => {
    const groupKey = typeof key === 'function' ? key(item) : item[key];
    (result[groupKey] = result[groupKey] || []).push(item);
    return result;
  }, {});
}

/**
 * Remove duplicatas de array
 * @param {Array} array - Array para deduplicar
 * @returns {Array} Array sem duplicatas
 */
export function unique(array) {
  return [...new Set(array)];
}

/**
 * Embaralha array (Fisher-Yates shuffle)
 * @param {Array} array - Array para embaralhar
 * @returns {Array} Array embaralhado
 */
export function shuffle(array) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/* ============================================
 * HELPERS DE OBJETO
 * ============================================ */

/**
 * Remove chaves com valores undefined/null de objeto
 * @param {Object} obj - Objeto para limpar
 * @returns {Object} Objeto limpo
 */
export function cleanObject(obj) {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, value]) => value != null)
  );
}

/**
 * Deep clone de objeto
 * @param {Object} obj - Objeto para clonar
 * @returns {Object} Objeto clonado
 */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Merge de objetos (shallow)
 * @param {Object} target - Objeto alvo
 * @param {...Object} sources - Objetos para merge
 * @returns {Object} Objeto merged
 */
export function merge(target, ...sources) {
  return Object.assign({}, target, ...sources);
}

/* ============================================
 * STORAGE HELPERS
 * ============================================ */

/**
 * Salva dado no localStorage
 * @param {string} key - Chave
 * @param {any} value - Valor para salvar
 */
export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    console.warn('Erro ao salvar no localStorage:', e);
  }
}

/**
 * Lê dado do localStorage
 * @param {string} key - Chave
 * @param {any} defaultValue - Valor padrão se não existir
 * @returns {any} Valor armazenado
 */
export function loadFromStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (e) {
    console.warn('Erro ao ler do localStorage:', e);
    return defaultValue;
  }
}

/**
 * Remove dado do localStorage
 * @param {string} key - Chave
 */
export function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (e) {
    console.warn('Erro ao remover do localStorage:', e);
  }
}

/* ============================================
 * URL HELPERS
 * ============================================ */

/**
 * Obtém parâmetro da URL
 * @param {string} param - Nome do parâmetro
 * @param {string} url - URL para parsear (opcional, usa window.location)
 * @returns {string|null} Valor do parâmetro
 */
export function getUrlParam(param, url = window.location.href) {
  const urlObj = new URL(url);
  return urlObj.searchParams.get(param);
}

/**
 * Adiciona parâmetro à URL
 * @param {string} url - URL base
 * @param {string} param - Nome do parâmetro
 * @param {string} value - Valor do parâmetro
 * @returns {string} URL com parâmetro
 */
export function addUrlParam(url, param, value) {
  const urlObj = new URL(url);
  urlObj.searchParams.set(param, value);
  return urlObj.toString();
}

/**
 * Remove parâmetro da URL
 * @param {string} url - URL base
 * @param {string} param - Nome do parâmetro
 * @returns {string} URL sem parâmetro
 */
export function removeUrlParam(url, param) {
  const urlObj = new URL(url);
  urlObj.searchParams.delete(param);
  return urlObj.toString();
}
