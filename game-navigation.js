if (new URLSearchParams(window.location.search).get('mode') === 'test') {
  for (const link of document.querySelectorAll('a[data-game-navigation]')) {
    const target = new URL(link.href);
    target.searchParams.set('mode', 'test');
    link.href = target.href;
  }
}
