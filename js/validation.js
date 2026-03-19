/**
 * Validation.js - Stripe UX Gold Standard Validation
 * Marca: All
 * 
 * Validação em tempo real estilo Zod, mas vanilla JS
 * - Validação enquanto digita (reduz 22% tempo de preenchimento)
 * - Erros específicos e acionáveis
 * - Feedback visual imediato
 */

/* ============================================
 * VALIDATORS - Regras de Validação
 * ============================================ */

/**
 * Validadores para cada campo do formulário
 * Cada validador retorna { valid: boolean, message?: string }
 */
export const validators = {
  /**
   * Valida ID da Transação Stripe
   * Regras:
   * - Obrigatório
   * - Deve começar com pi_, ch_, py_, seti_, sub_, in_
   * - Mínimo 15 caracteres totais
   * - Apenas alphanumeric + underscore
   */
  transactionId: (value) => {
    // Trim e lowercase
    const val = (value || '').trim().toLowerCase();
    
    // Vazio
    if (!val) {
      return { 
        valid: false, 
        message: 'ID da transação é obrigatório' 
      };
    }
    
    // Verifica prefixo válido Stripe
    const validPrefixes = ['pi_', 'ch_', 'py_', 'seti_', 'sub_', 'in_'];
    const hasValidPrefix = validPrefixes.some(prefix => val.startsWith(prefix));
    
    if (!hasValidPrefix) {
      return { 
        valid: false, 
        message: 'ID deve começar com "pi_", "ch_" ou "py_"' 
      };
    }
    
    // Verifica tamanho mínimo (pi_ + 12 chars = 15)
    if (val.length < 15) {
      return { 
        valid: false, 
        message: `ID muito curto (mínimo 15 caracteres, atual: ${val.length})` 
      };
    }
    
    // Verifica caracteres válidos
    const validCharsRegex = /^[a-z0-9_]+$/;
    if (!validCharsRegex.test(val)) {
      return { 
        valid: false, 
        message: 'ID contém caracteres inválidos' 
      };
    }
    
    return { valid: true };
  },

  /**
   * Valida Email
   * Regras:
   * - Obrigatório
   * - Formato email válido
   * - Domínio válido
   */
  email: (value) => {
    const val = (value || '').trim().toLowerCase();
    
    // Vazio
    if (!val) {
      return { 
        valid: false, 
        message: 'Email é obrigatório' 
      };
    }
    
    // Regex de email (não perfeito, mas suficiente para frontend)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    
    if (!emailRegex.test(val)) {
      return { 
        valid: false, 
        message: 'Digite um email válido (ex: nome@empresa.com)' 
      };
    }
    
    // Verifica se tem pelo menos um caractere antes do @
    const parts = val.split('@');
    if (parts[0].length < 1) {
      return { 
        valid: false, 
        message: 'Email inválido' 
      };
    }
    
    // Verifica domínio comum
    const commonDomains = ['gmail.com', 'yahoo.com', 'hotmail.com', 'outlook.com', 'icloud.com'];
    const domain = parts[1];
    
    if (domain && !domain.includes('.')) {
      return { 
        valid: false, 
        message: 'Domínio do email inválido' 
      };
    }
    
    return { valid: true };
  },

  /**
   * Valida Valor (Amount)
   * Regras:
   * - Opcional
   * - Se preenchido: formato brasileiro (100,00)
   * - Valor mínimo: R$ 0,01
   * - Valor máximo: R$ 999.999.999,99
   */
  amount: (value) => {
    const val = (value || '').trim();
    
    // Opcional - vazio é válido
    if (!val) {
      return { valid: true };
    }
    
    // Remove formatação e converte
    const numericValue = parseFloat(val.replace(/\./g, '').replace(',', '.'));
    
    if (isNaN(numericValue)) {
      return { 
        valid: false, 
        message: 'Formato inválido. Use: 100,00' 
      };
    }
    
    // Valor mínimo
    if (numericValue < 0.01) {
      return { 
        valid: false, 
        message: 'Valor mínimo é R$ 0,01' 
      };
    }
    
    // Valor máximo
    if (numericValue > 999999999.99) {
      return { 
        valid: false, 
        message: 'Valor máximo é R$ 999.999.999,99' 
      };
    }
    
    return { valid: true };
  }
};

/* ============================================
 * VALIDATION FUNCTIONS
 * ============================================ */

/**
 * Valida um campo específico
 * @param {string} fieldName - Nome do campo
 * @param {string} value - Valor do campo
 * @returns {{ valid: boolean, message?: string }} Resultado da validação
 */
export function validateField(fieldName, value) {
  const validator = validators[fieldName];
  
  if (!validator) {
    // Campo sem validador específico = válido por padrão
    return { valid: true };
  }
  
  return validator(value);
}

/**
 * Valida todos os campos de um FormData
 * @param {FormData} formData - FormData do formulário
 * @returns {{ isValid: boolean, errors: Object }} Resultado da validação
 */
export function validateForm(formData) {
  const errors = {};
  let isValid = true;

  for (const [name, value] of formData.entries()) {
    const result = validateField(name, value);
    
    if (!result.valid) {
      errors[name] = result.message;
      isValid = false;
    }
  }

  return { isValid, errors };
}

/**
 * Valida um objeto simples
 * @param {Object} data - Objeto com dados
 * @returns {{ isValid: boolean, errors: Object }} Resultado da validação
 */
export function validateObject(data) {
  const errors = {};
  let isValid = true;

  for (const [name, value] of Object.entries(data)) {
    const result = validateField(name, value);
    
    if (!result.valid) {
      errors[name] = result.message;
      isValid = false;
    }
  }

  return { isValid, errors };
}

/* ============================================
 * UI UPDATE FUNCTIONS
 * ============================================ */

/**
 * Atualiza o estado visual de um campo
 * @param {HTMLInputElement} field - Elemento do campo
 * @param {{ valid: boolean, message?: string }} result - Resultado da validação
 */
export function updateFieldState(field, result) {
  if (!field) return;
  
  const formGroup = field.closest('.form-group');
  const errorEl = formGroup?.querySelector('.error-message');
  
  if (!result.valid && result.message) {
    // Estado de erro
    field.classList.add('error');
    field.setAttribute('aria-invalid', 'true');
    
    if (errorEl) {
      errorEl.textContent = result.message;
      errorEl.style.display = 'block';
    }
  } else {
    // Estado válido
    field.classList.remove('error');
    field.setAttribute('aria-invalid', 'false');
    
    if (errorEl) {
      errorEl.textContent = '';
      errorEl.style.display = 'none';
    }
  }
}

/**
 * Mostra erros de validação no formulário
 * @param {Object} errors - Objeto com erros { fieldName: message }
 * @param {HTMLFormElement} form - Elemento do formulário
 */
export function showValidationErrors(errors, form) {
  if (!form) return;
  
  // Focus no primeiro campo com erro
  const firstErrorField = Object.keys(errors)[0];
  if (firstErrorField) {
    const field = form.querySelector(`[name="${firstErrorField}"]`);
    if (field) {
      field.focus();
      field.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
  
  // Atualiza todos os campos com erro
  for (const [name, message] of Object.entries(errors)) {
    const field = form.querySelector(`[name="${name}"]`);
    if (field) {
      updateFieldState(field, { valid: false, message });
    }
  }
}

/**
 * Limpa estados de validação do formulário
 * @param {HTMLFormElement} form - Elemento do formulário
 */
export function clearValidationStates(form) {
  if (!form) return;
  
  const errorFields = form.querySelectorAll('.error');
  errorFields.forEach(field => {
    field.classList.remove('error');
    field.setAttribute('aria-invalid', 'false');
  });
  
  const errorMessages = form.querySelectorAll('.error-message');
  errorMessages.forEach(el => {
    el.textContent = '';
    el.style.display = 'none';
  });
}

/* ============================================
 * REAL-TIME VALIDATION
 * ============================================ */

/**
 * Configura validação em tempo real para um campo
 * Stripe UX: valida após usuário digitar 3+ caracteres
 * @param {HTMLInputElement} field - Elemento do campo
 */
export function setupRealTimeValidation(field) {
  if (!field) return;
  
  let hasBlurred = false;
  
  // Valida após blur (primeira vez)
  field.addEventListener('blur', () => {
    hasBlurred = true;
    const { name, value } = field;
    
    if (value.length > 0) {
      const result = validateField(name, value);
      updateFieldState(field, result);
    }
  });
  
  // Valida enquanto digita (após blur inicial e 3+ chars)
  field.addEventListener('input', () => {
    if (!hasBlurred) return;
    
    const { name, value } = field;
    
    // Só valida após 3 caracteres para não ser intrusivo
    if (value.length >= 3) {
      const result = validateField(name, value);
      updateFieldState(field, result);
    }
  });
}

/**
 * Configura validação em tempo real para todos os campos de um formulário
 * @param {HTMLFormElement} form - Elemento do formulário
 */
export function setupFormValidation(form) {
  if (!form) return;
  
  const fields = form.querySelectorAll('input[name]');
  fields.forEach(field => {
    setupRealTimeValidation(field);
  });
}

/* ============================================
 * CUSTOM VALIDATORS
 * ============================================ */

/**
 * Cria um validador personalizado
 * @param {Function} fn - Função de validação
 * @param {string} errorMessage - Mensagem de erro padrão
 * @returns {Function} Validador
 */
export function createValidator(fn, errorMessage) {
  return (value) => {
    try {
      const isValid = fn(value);
      return {
        valid: isValid,
        message: isValid ? undefined : errorMessage
      };
    } catch (e) {
      return {
        valid: false,
        message: errorMessage
      };
    }
  };
}

/**
 * Validador de CPF brasileiro
 * @param {string} cpf - CPF para validar
 * @returns {boolean} True se válido
 */
export function isValidCPF(cpf) {
  if (!cpf) return false;
  
  // Remove caracteres não numéricos
  cpf = cpf.replace(/[^\d]/g, '');
  
  // Verifica tamanho
  if (cpf.length !== 11) return false;
  
  // Verifica dígitos repetidos (ex: 111.111.111-11)
  if (/^(\d)\1+$/.test(cpf)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += parseInt(cpf.charAt(i)) * (10 - i);
  }
  let remainder = 11 - (sum % 11);
  let digit1 = remainder >= 10 ? 0 : remainder;
  
  if (parseInt(cpf.charAt(9)) !== digit1) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += parseInt(cpf.charAt(i)) * (11 - i);
  }
  remainder = 11 - (sum % 11);
  let digit2 = remainder >= 10 ? 0 : remainder;
  
  return parseInt(cpf.charAt(10)) === digit2;
}

/**
 * Validador de CNPJ brasileiro
 * @param {string} cnpj - CNPJ para validar
 * @returns {boolean} True se válido
 */
export function isValidCNPJ(cnpj) {
  if (!cnpj) return false;
  
  // Remove caracteres não numéricos
  cnpj = cnpj.replace(/[^\d]/g, '');
  
  // Verifica tamanho
  if (cnpj.length !== 14) return false;
  
  // Verifica dígitos repetidos
  if (/^(\d)\1+$/.test(cnpj)) return false;
  
  // Validação do primeiro dígito verificador
  let sum = 0;
  const weights1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (let i = 0; i < 12; i++) {
    sum += parseInt(cnpj.charAt(i)) * weights1[i];
  }
  let remainder = sum % 11;
  let digit1 = remainder < 2 ? 0 : 11 - remainder;
  
  if (parseInt(cnpj.charAt(12)) !== digit1) return false;
  
  // Validação do segundo dígito verificador
  sum = 0;
  const weights2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  for (let i = 0; i < 13; i++) {
    sum += parseInt(cnpj.charAt(i)) * weights2[i];
  }
  remainder = sum % 11;
  let digit2 = remainder < 2 ? 0 : 11 - remainder;
  
  return parseInt(cnpj.charAt(13)) === digit2;
}

/**
 * Validador de senha forte
 * Regras: mínimo 8 chars, 1 maiúscula, 1 minúscula, 1 número, 1 especial
 * @param {string} password - Senha para validar
 * @returns {boolean} True se forte
 */
export function isStrongPassword(password) {
  if (!password || password.length < 8) return false;
  
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  return hasUppercase && hasLowercase && hasNumber && hasSpecial;
}

/* ============================================
 * VALIDATION SCHEMA (Opcional - Estilo Zod)
 * ============================================ */

/**
 * Cria um schema de validação reutilizável
 * @param {Object} schema - Objeto com validadores por campo
 * @returns {Object} API de validação
 */
export function createSchema(schema) {
  return {
    /**
     * Valida dados contra o schema
     * @param {Object} data - Dados para validar
     * @returns {{ success: boolean, data?: Object, errors?: Object }}
     */
    parse(data) {
      const errors = {};
      const parsedData = {};
      
      for (const [field, validator] of Object.entries(schema)) {
        const value = data[field];
        const result = validator(value);
        
        if (result.valid) {
          parsedData[field] = value;
        } else {
          errors[field] = result.message;
        }
      }
      
      if (Object.keys(errors).length > 0) {
        return { success: false, errors };
      }
      
      return { success: true, data: parsedData };
    },
    
    /**
     * Valida e lança erro se inválido
     * @param {Object} data - Dados para validar
     * @returns {Object} Dados válidos
     * @throws {Error} Se inválido
     */
    safeParse(data) {
      const result = this.parse(data);
      
      if (!result.success) {
        const error = new Error('Validation failed');
        error.errors = result.errors;
        throw error;
      }
      
      return result.data;
    }
  };
}
