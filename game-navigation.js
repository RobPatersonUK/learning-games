// Read the flag before any inline game code chooses a storage key.
(() => {
  const params = new URLSearchParams(location.search);
  window.learningTestMode = params.has('test') || params.get('mode') === 'test';
  if (!window.learningTestMode) return;

  function markTestPage() {
    for (const link of document.querySelectorAll('a[data-game-navigation]')) {
      const target = new URL(link.href);
      target.searchParams.delete('mode');
      target.searchParams.delete('test');
      target.search += (target.search ? '&' : '?') + 'test';
      link.href = target.href;
    }
    if (!document.getElementById('test-mode')) {
      const badge = document.createElement('mark');
      badge.id = 'test-mode';
      badge.textContent = 'Test mode';
      (document.querySelector('header') || document.body).prepend(badge);
      document.title = 'Test mode · ' + document.title;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markTestPage);
  else markTestPage();
})();
