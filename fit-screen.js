(() => {
  const button = document.querySelector('#fit-screen');
  const root = document.documentElement;
  let enteredFullscreen = false;

  function setFit(enabled) {
    document.body.classList.toggle('fit-screen', enabled);
    button.setAttribute('aria-pressed', String(enabled));
    button.querySelector('span').textContent = enabled ? 'EXIT FIT' : 'FIT TO SCREEN';
  }

  button.addEventListener('click', async () => {
    const enabled = !document.body.classList.contains('fit-screen');
    setFit(enabled);
    if (enabled && root.requestFullscreen && !document.fullscreenElement) {
      try {
        await root.requestFullscreen();
        enteredFullscreen = !!document.fullscreenElement;
      } catch (_) {
        // The layout still fits the viewport when fullscreen is unavailable.
      }
    } else if (!enabled && enteredFullscreen && document.fullscreenElement) {
      try { await document.exitFullscreen(); } catch (_) {}
      enteredFullscreen = false;
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && enteredFullscreen) {
      enteredFullscreen = false;
      setFit(false);
    }
  });

  for (const [sourceId, targetId] of [['hull-value', 'fit-hull'], ['fuel-value', 'fit-fuel']]) {
    const source = document.getElementById(sourceId);
    const target = document.getElementById(targetId);
    const sync = () => { target.textContent = source.textContent; };
    new MutationObserver(sync).observe(source, {childList: true, characterData: true, subtree: true});
    sync();
  }
})();
