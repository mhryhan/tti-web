// Auto-dismiss flash messages
document.querySelectorAll('.flash').forEach(f => {
  setTimeout(() => { f.style.transition = 'opacity .4s'; f.style.opacity = '0'; }, 4000);
  setTimeout(() => f.remove(), 4500);
});

// Confirm deletes
document.querySelectorAll('form[data-confirm]').forEach(f => {
  f.addEventListener('submit', e => {
    if (!confirm(f.dataset.confirm || 'Are you sure? This cannot be undone.')) e.preventDefault();
  });
});

// Table search
document.querySelectorAll('.table-search input').forEach(input => {
  input.addEventListener('input', () => {
    const q = input.value.toLowerCase();
    const table = input.closest('.table-card')?.querySelector('tbody');
    if (!table) return;
    table.querySelectorAll('tr').forEach(row => {
      row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
    });
  });
});
