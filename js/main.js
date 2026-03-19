/**
 * Main.js - Aplicação Principal
 * Marca: All
 *
 * Lógica principal da aplicação de verificação Stripe
 * Vanilla JS ES2025+ - Sem dependências
 */

import {
  validateField,
  validateForm,
  updateFieldState,
  showValidationErrors,
  setupFormValidation
} from './validation.js';

import {
  formatCurrency,
  createCurrencyMask,
  createTransactionIdMask,
  createEmailMask,
  debounce,
  formatDate
} from './utils.js';

import {
  verifyPayment,
  isDevelopment,
  isStripeConfigured,
  createApiError
} from './stripe-api.js';

/* ============================================
 * DOM ELEMENTS
 * ============================================ */

const elements = {
  navbar: null,
  menuToggle: null,
  mobileMenu: null,
  form: null,
  transactionId: null,
  email: null,
  amount: null,
  submitBtn: null,
  verifySection: null,
  notificationContainer: null
};

/* ============================================
 * STATE
 * ============================================ */

const state = {
  isSubmitting: false,
  scrollPosition: 0
};

/* ============================================
 * INITIALIZATION
 * ============================================ */

/**
 * Inicializa a aplicação quando DOM estiver pronto
 */
document.addEventListener('DOMContentLoaded', () => {
  cacheElements();
  setupEventListeners();
  setupInputMasks();
  setupFormValidation(elements.form);
  setupScrollEffects();
  setupScrollReveal();

  console.log('[All] Aplicação inicializada com sucesso');
});

/**
 * Cache de elementos DOM para performance
 */
function cacheElements() {
  elements.navbar = document.querySelector('.navbar');
  elements.menuToggle = document.querySelector('.menu-toggle');
  elements.mobileMenu = document.getElementById('mobile-menu');
  elements.form = document.getElementById('verify-form');
  elements.transactionId = document.getElementById('transaction-id');
  elements.email = document.getElementById('email');
  elements.amount = document.getElementById('amount');
  elements.submitBtn = elements.form?.querySelector('button[type="submit"]');
  elements.verifySection = document.getElementById('verify');
  elements.notificationContainer = document.getElementById('notification-container');
}

/* ============================================
 * EVENT LISTENERS
 * ============================================ */

/**
 * Configura todos os event listeners
 */
function setupEventListeners() {
  // Form submit - PREVINIR COMPORTAMENTO PADRÃO
  if (elements.form) {
    elements.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      await handleFormSubmit(e);
      return false;
    });
  }

  // Prevenir submit por Enter em inputs
  document.querySelectorAll('input').forEach(input => {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        e.stopPropagation();
      }
    });
  });

  // Mobile menu toggle
  elements.menuToggle?.addEventListener('click', toggleMobileMenu);

  // Navbar scroll effect
  window.addEventListener('scroll', handleScroll, { passive: true });

  // Smooth scroll para links internos
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', handleSmoothScroll);
  });

  // Keyboard navigation
  document.addEventListener('keydown', handleKeyboard);
}

/* ============================================
 * INPUT MASKS
 * ============================================ */

/**
 * Configura máscaras nos inputs
 */
function setupInputMasks() {
  // Máscara de Transaction ID
  if (elements.transactionId) {
    elements.transactionId.addEventListener('input', createTransactionIdMask());
  }

  // Máscara de Email
  if (elements.email) {
    elements.email.addEventListener('input', createEmailMask());
  }

  // Máscara de Valor (R$)
  if (elements.amount) {
    elements.amount.addEventListener('input', createCurrencyMask());
  }
}

/* ============================================
 * FORM HANDLING
 * ============================================ */

/**
 * Handler principal de submit do formulário
 * @param {Event} e - Submit event
 */
async function handleFormSubmit(e) {
  // PREVENIR COMPORTAMENTO PADRÃO
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }

  // Previne múltiplos submits
  if (state.isSubmitting) return;

  console.log('[Form] Iniciando validação...');

  // Validação inicial
  const formData = new FormData(elements.form);
  const { isValid, errors } = validateForm(formData);

  if (!isValid) {
    console.error('[Form] Erros de validação:', errors);
    showValidationErrors(errors, elements.form);
    announceError('Por favor, corrija os erros no formulário');
    return false;
  }

  console.log('[Form] Validação OK, processando...');

  // Inicia processo de verificação
  await processVerification(Object.fromEntries(formData));
  return false;
}

/**
 * Processa verificação do pagamento
 * @param {Object} data - Dados do formulário
 */
async function processVerification(data) {
  setLoadingState(true);

  try {
    console.log('[API] Verificando pagamento:', data);

    // Verifica se Stripe está configurada
    const configured = await isStripeConfigured();
    
    if (!configured) {
      // Stripe não configurada - mostra erro útil
      throw createApiError(
        'Stripe não configurada. Configure STRIPE_SECRET_KEY na Vercel.',
        'MISSING_STRIPE_KEY',
        500
      );
    }

    // Chama API real
    const result = await verifyPayment(data);

    console.log('[API] Resultado:', result);

    // Sucesso - mostra resultado
    showSuccessResult(result);
    announceSuccess('Pagamento verificado com sucesso!');

  } catch (error) {
    console.error('[API] Erro:', error);
    // Erro - mostra mensagem apropriada
    handleVerificationError(error);
  } finally {
    setLoadingState(false);
  }
}

/**
 * Mostra resultado de sucesso
 * @param {Object} result - Dados do pagamento
 */
function showSuccessResult(result) {
  console.log('[UI] Mostrando resultado:', result);

  // Cria card de resultado
  const resultCard = createResultCard(result);

  // Esconde formulário
  const verifyCard = elements.verifySection?.querySelector('.verify-card');
  if (verifyCard) {
    verifyCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    verifyCard.style.opacity = '0';
    verifyCard.style.transform = 'scale(0.95)';

    setTimeout(() => {
      verifyCard.style.display = 'none';
      verifyCard.parentNode.appendChild(resultCard);

      // Anima entrada
      requestAnimationFrame(() => {
        resultCard.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        resultCard.style.opacity = '1';
        resultCard.style.transform = 'scale(1)';
      });
    }, 300);
  }

  // Scroll suave para o resultado
  setTimeout(() => {
    resultCard.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 500);

  return false;
}

/**
 * Cria HTML do card de resultado
 * @param {Object} result - Dados do pagamento
 * @returns {HTMLElement} Card de resultado
 */
function createResultCard(result) {
  const card = document.createElement('div');
  card.className = 'result-card';
  card.style.opacity = '0';
  card.style.transform = 'scale(0.95)';

  const isSuccess = result.status === 'succeeded';
  const statusIcon = isSuccess
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="width: 32px; height: 32px;">
         <path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/>
       </svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 32px; height: 32px;">
         <circle cx="12" cy="12" r="10"/>
         <line x1="12" y1="8" x2="12" y2="12"/>
         <line x1="12" y1="16" x2="12.01" y2="16"/>
       </svg>`;

  const statusClass = isSuccess ? 'success' : 'pending';
  const statusText = isSuccess ? 'Pagamento Confirmado' : 'Pagamento Pendente';
  const statusDesc = isSuccess
    ? 'O pagamento foi processado com sucesso.'
    : 'O pagamento ainda está sendo processado.';

  const formattedDate = formatDate(result.created);
  const formattedAmount = formatCurrency(result.amount / 100);

  card.innerHTML = `
    <div class="result-header">
      <div class="result-status ${statusClass}">
        ${statusIcon}
      </div>
      <h3>${statusText}</h3>
      <p>${statusDesc}</p>
    </div>

    <div class="result-body">
      <div class="result-details">
        <div class="result-row">
          <span class="result-label">ID da Transação</span>
          <span class="result-value" style="font-family: var(--font-mono); font-size: var(--text-xs); word-break: break-all;">
            ${result.id}
          </span>
        </div>
        <div class="result-row">
          <span class="result-label">Valor</span>
          <span class="result-value">${formattedAmount}</span>
        </div>
        <div class="result-row">
          <span class="result-label">Data</span>
          <span class="result-value">${formattedDate}</span>
        </div>
        ${result.email ? `
        <div class="result-row">
          <span class="result-label">Email</span>
          <span class="result-value">${result.email}</span>
        </div>
        ` : ''}
        ${result.last4 ? `
        <div class="result-row">
          <span class="result-label">Cartão</span>
          <span class="result-value">${result.brand || 'Cartão'} •••• ${result.last4}</span>
        </div>
        ` : ''}
      </div>

      <div class="result-actions">
        <button class="btn btn-primary" onclick="window.location.reload()" style="flex: 1;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" style="margin-right: 8px;">
            <path d="M23 4v6h-6"/>
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/>
            <path d="M21 3v5h-5"/>
            <path d="M1 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L15 16"/>
            <path d="M8 16H3v5"/>
          </svg>
          Nova Verificação
        </button>
        ${result.receiptUrl ? `
        <a href="${result.receiptUrl}" target="_blank" rel="noopener" class="btn btn-secondary" style="text-decoration: none;">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18" style="margin-right: 8px;">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
            <polyline points="15 3 21 3 21 9"/>
            <line x1="10" y1="14" x2="21" y2="3"/>
          </svg>
          Recibo
        </a>
        ` : ''}
      </div>
    </div>
  `;

  return card;
}

/**
 * Handler de erro na verificação
 * @param {Error} error - Erro ocorrido
 */
function handleVerificationError(error) {
  console.error('[Error]', error);

  let message = 'Ocorreu um erro ao verificar o pagamento. Tente novamente.';

  if (error.isApiError || error.code) {
    switch (error.code) {
      case 'NOT_FOUND':
      case 'INVALID_ID':
        message = error.message;
        break;
      case 'NETWORK_ERROR':
        message = 'Erro de conexão. Verifique sua internet e tente novamente.';
        break;
      default:
        message = error.message || message;
    }
  }

  showNotification(message, 'error');
  announceError(message);

  // Re-ativa o formulário
  const firstErrorField = elements.form?.querySelector('.error, [aria-invalid="true"]');
  if (firstErrorField) {
    firstErrorField.focus();
  }
}

/* ============================================
 * UI STATE
 * ============================================ */

/**
 * Atualiza estado de loading do formulário
 * @param {boolean} loading - Estado de loading
 */
function setLoadingState(loading) {
  state.isSubmitting = loading;

  if (elements.submitBtn) {
    elements.submitBtn.disabled = loading;
    elements.submitBtn.classList.toggle('btn-loading', loading);
    elements.submitBtn.setAttribute('aria-busy', loading);
  }

  // Atualiza texto do botão
  const btnText = elements.submitBtn?.querySelector('.btn-text');
  const btnLoading = elements.submitBtn?.querySelector('.btn-loading');

  if (btnText) btnText.hidden = loading;
  if (btnLoading) btnLoading.hidden = !loading;
}

/* ============================================
 * SCROLL EFFECTS
 * ============================================ */

/**
 * Handler de scroll para efeitos na navbar
 */
const handleScroll = debounce(() => {
  const scrollY = window.scrollY;

  // Navbar shadow
  if (elements.navbar) {
    elements.navbar.classList.toggle('scrolled', scrollY > 50);
  }

  // Hide/show navbar
  if (scrollY > state.scrollPosition && scrollY > 100) {
    // Scrolling down - hide navbar
    elements.navbar?.style.setProperty('transform', 'translateY(-100%)');
  } else {
    // Scrolling up - show navbar
    elements.navbar?.style.setProperty('transform', 'translateY(0)');
  }

  state.scrollPosition = scrollY;
}, 100);

/**
 * Configura efeitos de scroll reveal
 */
function setupScrollReveal() {
  const observerOptions = {
    root: null,
    rootMargin: '0px 0px -100px 0px',
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, observerOptions);

  // Observa elementos com scroll-reveal
  document.querySelectorAll('.scroll-reveal').forEach(el => {
    observer.observe(el);
  });
}

/**
 * Configura efeitos de scroll na navbar
 */
function setupScrollEffects() {
  // Adiciona classe scroll-reveal em seções
  document.querySelectorAll('.section, .verify-section').forEach(section => {
    section.classList.add('scroll-reveal');
  });
}

/* ============================================
 * MOBILE MENU
 * ============================================ */

/**
 * Toggle mobile menu
 */
function toggleMobileMenu() {
  const isHidden = elements.mobileMenu?.classList.contains('hidden');

  if (elements.mobileMenu) {
    elements.mobileMenu.classList.toggle('hidden', !isHidden);
  }

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute('aria-expanded', isHidden);
  }
}

/**
 * Fecha mobile menu ao clicar em link
 */
function closeMobileMenu() {
  if (elements.mobileMenu) {
    elements.mobileMenu.classList.add('hidden');
  }

  if (elements.menuToggle) {
    elements.menuToggle.setAttribute('aria-expanded', 'false');
  }
}

/* ============================================
 * SMOOTH SCROLL
 * ============================================ */

/**
 * Handler de smooth scroll para links internos
 * @param {MouseEvent} e - Click event
 */
function handleSmoothScroll(e) {
  const href = e.currentTarget.getAttribute('href');

  if (href.startsWith('#') && href !== '#') {
    e.preventDefault();
    e.stopPropagation();

    const target = document.querySelector(href);
    if (target) {
      const navbarHeight = elements.navbar?.offsetHeight || 0;
      const targetPosition = target.getBoundingClientRect().top + window.scrollY - navbarHeight;

      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });

      // Fecha mobile menu se estiver aberto
      closeMobileMenu();

      // Atualiza URL sem scroll
      history.pushState(null, '', href);
    }
  }
}

/* ============================================
 * KEYBOARD NAVIGATION
 * ============================================ */

/**
 * Handler de teclado para acessibilidade
 * @param {KeyboardEvent} e - Keyboard event
 */
function handleKeyboard(e) {
  // Fecha mobile menu com ESC
  if (e.key === 'Escape') {
    closeMobileMenu();
  }
}

/* ============================================
 * NOTIFICATIONS
 * ============================================ */

/**
 * Mostra notificação toast
 * @param {string} message - Mensagem da notificação
 * @param {'success' | 'error' | 'warning'} type - Tipo da notificação
 * @param {number} duration - Duração em ms
 */
function showNotification(message, type = 'success', duration = 5000) {
  if (!elements.notificationContainer) return;

  const notification = document.createElement('div');
  notification.className = `notification ${type}`;
  notification.setAttribute('role', 'alert');

  const icon = type === 'success'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" style="width: 20px; height: 20px;">
         <path d="M20 6L9 17l-5-5" stroke-linecap="round" stroke-linejoin="round"/>
       </svg>`
    : type === 'error'
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px;">
         <circle cx="12" cy="12" r="10"/>
         <line x1="12" y1="8" x2="12" y2="12"/>
         <line x1="12" y1="16" x2="12.01" y2="16"/>
       </svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 20px; height: 20px;">
         <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
         <line x1="12" y1="9" x2="12" y2="13"/>
         <line x1="12" y1="17" x2="12.01" y2="17"/>
       </svg>`;

  notification.innerHTML = `
    <div class="notification-icon">${icon}</div>
    <div class="notification-content">
      <p class="notification-message">${message}</p>
    </div>
    <button class="notification-close" aria-label="Fechar notificação">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width: 16px; height: 16px;">
        <line x1="18" y1="6" x2="6" y2="18"/>
        <line x1="6" y1="6" x2="18" y2="18"/>
      </svg>
    </button>
  `;

  // Close handler
  notification.querySelector('.notification-close')?.addEventListener('click', () => {
    closeNotification(notification);
  });

  elements.notificationContainer.appendChild(notification);

  // Auto-close
  if (duration > 0) {
    setTimeout(() => closeNotification(notification), duration);
  }
}

/**
 * Fecha notificação
 * @param {HTMLElement} notification - Elemento da notificação
 */
function closeNotification(notification) {
  notification.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
  notification.style.opacity = '0';
  notification.style.transform = 'translateX(100%)';

  setTimeout(() => {
    notification.remove();
  }, 300);
}

/* ============================================
 * ACCESSIBILITY ANNOUNCEMENTS
 * ============================================ */

/**
 * Anuncia erro para screen readers
 * @param {string} message - Mensagem a anunciar
 */
function announceError(message) {
  announce(message, 'assertive');
}

/**
 * Anuncia sucesso para screen readers
 * @param {string} message - Mensagem a anunciar
 */
function announceSuccess(message) {
  announce(message, 'polite');
}

/**
 * Anuncia mensagem para screen readers via aria-live
 * @param {string} message - Mensagem a anunciar
 * @param {'polite' | 'assertive'} priority - Prioridade
 */
function announce(message, priority = 'polite') {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.className = 'sr-only';
  announcement.textContent = message;

  document.body.appendChild(announcement);

  setTimeout(() => {
    announcement.remove();
  }, 1000);
}

/* ============================================
 * EXPORTS (para debugging/testes)
 * ============================================ */

export {
  elements,
  state,
  handleFormSubmit,
  showNotification,
  setLoadingState
};
