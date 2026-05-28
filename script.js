(function () {
  'use strict';

  // grabbing elements
  const displayCurrent = document.getElementById('display-current');
  const displayExpression = document.getElementById('display-expression');
  const displayBox = document.getElementById('display');
  const buttonsContainer = document.getElementById('buttons');

  // state stuff
  let currentInput = '0';
  let previousInput = '';
  let operator = null;

  let shouldReset = false;
  let lastExpression = '';

  const MAX_DIGITS = 15; // probably enough for UI

  // ---- display update ----
  function updateDisplay() {
    displayCurrent.textContent = formatNumber(currentInput);
    displayExpression.textContent = lastExpression;

    // shrink text if too long
    if (currentInput.length > 10) {
      displayCurrent.classList.add('shrink');
    } else {
      displayCurrent.classList.remove('shrink');
    }
  }

  function formatNumber(value) {
    if (value === 'Error') return 'Error';

    // if weird input (not pure number), just show it
    if (/[^0-9.\-]/.test(value)) return value;

    const parts = value.split('.');
    const integer = parts[0];
    const decimal = parts[1];

    const formattedInt = integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

    return decimal ? formattedInt + '.' + decimal : formattedInt;
  }

  // ---- input ----
  function inputNumber(num) {
    clearError();

    if (shouldReset) {
      currentInput = num;
      shouldReset = false;
    } else if (currentInput === '0') {
      if (num === '0') return;
      currentInput = num;
    } else {
      const digitsCount = currentInput.replace(/[^0-9]/g, '').length;

      if (digitsCount >= MAX_DIGITS) return;

      currentInput += num;
    }

    updateDisplay();
  }

  function inputDecimal() {
    clearError();

    if (shouldReset) {
      currentInput = '0.';
      shouldReset = false;
    } else if (!currentInput.includes('.')) {
      currentInput += '.';
    }

    updateDisplay();
  }

  // ---- operations ----
  function chooseOperator(op) {
    clearError();

    // if already selected operator → calculate first
    if (operator && !shouldReset) {
      calculate();
    }

    previousInput = currentInput;
    operator = op;
    shouldReset = true;

    lastExpression = formatNumber(previousInput) + ' ' + op;

    highlightActiveOperator(op);
    updateDisplay();
  }

  function calculate() {
    if (!operator || previousInput === '') return;

    const a = parseFloat(previousInput);
    const b = parseFloat(currentInput);

    let result;

    switch (operator) {
      case '+':
        result = a + b;
        break;
      case '-':
        result = a - b;
        break;
      case '×':
        result = a * b;
        break;
      case '÷':
        if (b === 0) {
          showError("Can't divide by zero");
          return;
        }
        result = a / b;
        break;
      default:
        return;
    }

    // control precision a bit
    result = parseFloat(result.toPrecision(12));

    if (!isFinite(result)) {
      showError('Error');
      return;
    }

    lastExpression =
      formatNumber(previousInput) +
      ' ' +
      operator +
      ' ' +
      formatNumber(currentInput) +
      ' =';

    currentInput = String(result);

    previousInput = '';
    operator = null;
    shouldReset = true;

    clearActiveOperator();
    updateDisplay();
  }

  function applyPercent() {
    clearError();

    const value = parseFloat(currentInput);
    if (isNaN(value)) return;

    const result = value / 100;

    currentInput = String(parseFloat(result.toPrecision(12)));

    shouldReset = true;
    updateDisplay();
  }

  // ---- misc helpers ----
  function backspace() {
    clearError();

    if (shouldReset) return;

    if (
      currentInput.length <= 1 ||
      (currentInput.length === 2 && currentInput.startsWith('-'))
    ) {
      currentInput = '0';
    } else {
      currentInput = currentInput.slice(0, -1);
    }

    updateDisplay();
  }

  function clearAll() {
    currentInput = '0';
    previousInput = '';
    operator = null;
    shouldReset = false;
    lastExpression = '';

    clearActiveOperator();
    clearError();
    updateDisplay();
  }

  // ---- error ----
  function showError(message) {
    currentInput = message || 'Error';

    previousInput = '';
    operator = null;
    shouldReset = true;

    displayBox.classList.add('error');

    clearActiveOperator();
    updateDisplay();
  }

  function clearError() {
    displayBox.classList.remove('error');
  }

  // ---- UI helpers ----
  function highlightActiveOperator(op) {
    clearActiveOperator();

    const map = {
      '+': 'btn-add',
      '-': 'btn-subtract',
      '×': 'btn-multiply',
      '÷': 'btn-divide'
    };

    const btn = document.getElementById(map[op]);
    if (btn) btn.classList.add('active');
  }

  function clearActiveOperator() {
    document.querySelectorAll('.btn--operator').forEach(btn => {
      btn.classList.remove('active');
    });
  }

  function flashButton(id) {
    const btn = document.getElementById(id);
    if (!btn) return;

    btn.classList.add('ripple');
    btn.style.background = 'var(--bg-glass-active)';

    setTimeout(() => {
      btn.classList.remove('ripple');
      btn.style.background = '';
    }, 200);
  }

  // ---- events ----
  buttonsContainer.addEventListener('click', (event) => {
    const btn = event.target.closest('.btn');
    if (!btn) return;

    const action = btn.dataset.action;
    const value = btn.dataset.value;

    switch (action) {
      case 'number': inputNumber(value); break;
      case 'decimal': inputDecimal(); break;
      case 'operator': chooseOperator(value); break;
      case 'equals': calculate(); break;
      case 'clear': clearAll(); break;
      case 'backspace': backspace(); break;
      case 'percent': applyPercent(); break;
    }
  });

  // keyboard support (important UX)
  document.addEventListener('keydown', (event) => {
    const key = event.key;

    if (/^[0-9.+\-*\/=%]$|Enter|Backspace|Escape|Delete/.test(key)) {
      event.preventDefault();
    }

    if (key >= '0' && key <= '9') {
      inputNumber(key);
      flashButton('btn-' + key);
      return;
    }

    if (key === '.') {
      inputDecimal();
      flashButton('btn-decimal');
      return;
    }

    if (key === '+') {
      chooseOperator('+');
      flashButton('btn-add');
      return;
    }

    if (key === '-') {
      chooseOperator('-');
      flashButton('btn-subtract');
      return;
    }

    if (key === '*') {
      chooseOperator('×');
      flashButton('btn-multiply');
      return;
    }

    if (key === '/') {
      chooseOperator('÷');
      flashButton('btn-divide');
      return;
    }

    if (key === '=' || key === 'Enter') {
      calculate();
      flashButton('btn-equals');
      return;
    }

    if (key === '%') {
      applyPercent();
      flashButton('btn-percent');
      return;
    }

    if (key === 'Backspace') {
      backspace();
      flashButton('btn-backspace');
      return;
    }

    if (key === 'Escape' || key === 'Delete') {
      clearAll();
      flashButton('btn-clear');
    }
  });

  // initial render
  updateDisplay();
})();