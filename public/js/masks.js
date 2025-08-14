(function () {
  // aplica máscaras em inputs ao digitar e também formata valores renderizados
  document.addEventListener('DOMContentLoaded', () => {
    // Inputs
    document.querySelectorAll('.js-cpf').forEach(el => {
      IMask(el, { mask: '000.000.000-00' });
    });
    document.querySelectorAll('.js-phone').forEach(el => {
      IMask(el, { mask: '(00) 00000-0000' });
    });

    // Campos apenas exibidos (na tabela)
    document.querySelectorAll('.js-mask-cpf').forEach(span => {
      span.textContent = maskCPF(span.textContent);
    });
    document.querySelectorAll('.js-mask-phone').forEach(span => {
      span.textContent = maskPhone(span.textContent);
    });
  });

  function maskCPF(v = '') {
    return (v || '')
      .replace(/\D/g, '')
      .slice(0, 11)
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }

  function maskPhone(v = '') {
    return (v || '')
      .replace(/\D/g, '')
      .slice(0, 11)
      .replace(/^(\d{2})(\d)/g, '($1) $2')
      .replace(/(\d{5})(\d{1,4})$/, '$1-$2');
  }
})();
