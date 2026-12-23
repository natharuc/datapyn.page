/*
 * Support page: puts the chosen amount in the PayPal link. The link in the
 * HTML already works on its own, with the default amount.
 */
(function () {
  'use strict';

  const MESSAGES = {
    pt: 'Digite um valor inteiro, a partir de 1 dólar.',
    en: 'Enter a whole amount, from 1 dollar.',
  };

  document.addEventListener('DOMContentLoaded', () => {
    const link = document.getElementById('paypal');
    const error = document.getElementById('amount-error');
    const field = document.getElementById('other-amount');
    const options = [...document.querySelectorAll('input[name="amount"]')];
    const other = options.find((option) => option.value === 'other');

    function amount() {
      const value = Number(other.checked ? field.value : options.find((option) => option.checked).value);
      return Number.isInteger(value) && value >= 1 ? value : null;
    }

    function showError(visible) {
      error.textContent = visible ? MESSAGES[window.DataPynLang.get()] : '';
      field.setAttribute('aria-invalid', String(visible));
    }

    function update() {
      const value = amount();
      if (value) link.href = link.href.replace(/([?&]amount=)\d+/, `$1${value}`);
      if (value || !other.checked) showError(false);
    }

    options.forEach((option) => option.addEventListener('change', () => {
      update();
      if (other.checked) field.focus();
    }));
    field.addEventListener('focus', () => { other.checked = true; update(); });
    field.addEventListener('input', update);
    link.addEventListener('click', (event) => {
      if (amount()) return;
      event.preventDefault();
      showError(true);
      field.focus();
    });
    document.addEventListener('datapyn:lang', () => { if (error.textContent) showError(true); });
    // Browsers can bring back the previous choice after a reload or "back".
    addEventListener('pageshow', update);
  });
})();
