// Main JavaScript for EmoLearn

// Utility functions
function $(selector) {
  return document.querySelector(selector);
}

function $$(selector) {
  return document.querySelectorAll(selector);
}

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', function() {
  console.log('EmoLearn loaded');
});

// Toast notifications
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 16px 24px;
    background: ${type === 'success' ? 'var(--success)' : type === 'error' ? 'var(--danger)' : 'var(--surface)'};
    color: ${type === 'success' || type === 'error' ? '#fff' : 'var(--text-primary)'};
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-lg);
    z-index: 9999;
    animation: slideIn 0.3s ease;
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.style.animation = 'slideOut 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// Format date
function formatDate(dateString) {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Loading state
function showLoading(element) {
  if (element) {
    element.dataset.originalContent = element.innerHTML;
    element.innerHTML = '<span>Loading...</span>';
    element.disabled = true;
  }
}

function hideLoading(element) {
  if (element && element.dataset.originalContent) {
    element.innerHTML = element.dataset.originalContent;
    element.disabled = false;
  }
}

// Export for use in other scripts
window.EmoLearn = {
  $,
  $$,
  showToast,
  formatDate,
  showLoading,
  hideLoading
};
