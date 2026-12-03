/* Pointer-aware depth interaction: restrained tilt, magnetic movement and light tracking. */
(() => {
  const query = [
    '.tile',
    '.world-clock',
    '.weather',
    '.weather-panel',
    '.action-btn',
    '.search-engine-btn',
    '.theme-preset',
    '.wallpaper-preset'
  ].join(',');

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!finePointer.matches || reducedMotion.matches) return;

  const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value));
  const reset = (element) => {
    element.classList.remove('motion-active');
    element.style.removeProperty('--motion-x');
    element.style.removeProperty('--motion-y');
    element.style.removeProperty('--motion-shadow');
    element.style.removeProperty('--motion-border');
    element.style.removeProperty('transform');
  };

  document.querySelectorAll(query).forEach((element) => {
    if (element.dataset.motionReady === 'true') return;
    element.dataset.motionReady = 'true';
    element.classList.add('motion-depth-target');

    element.addEventListener('pointerenter', () => {
      element.classList.add('motion-active');
    });

    element.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      const rect = element.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = (event.clientX - rect.left) / rect.width;
      const y = (event.clientY - rect.top) / rect.height;
      const tiltX = clamp((x - .5) * 8, 4);
      const tiltY = clamp((.5 - y) * 8, 4);
      const magneticX = clamp((x - .5) * 7, 3.5);
      const magneticY = clamp((y - .5) * 7, 3.5);

      element.style.setProperty('--motion-x', (x * 100) + '%');
      element.style.setProperty('--motion-y', (y * 100) + '%');
      element.style.setProperty('--motion-shadow', '0 22px 48px rgba(0,0,0,.24)');
      element.style.setProperty('--motion-border', 'rgba(255,255,255,.22)');
      // Shortcut tiles sit in tight grids: use a simple lift instead of
      // 3D tilt, magnetic translation and scaling that can intrude on siblings.
      if (element.matches('.tile')) {
        element.style.transform = 'translateY(-3px)';
        return;
      }

      element.style.transform =
        'perspective(900px) rotateX(' + tiltY.toFixed(2) + 'deg) ' +
        'rotateY(' + tiltX.toFixed(2) + 'deg) ' +
        'translate3d(' + magneticX.toFixed(2) + 'px,' + magneticY.toFixed(2) + 'px,0) ' +
        'translateY(-3px) scale(1.008)';
    });

    element.addEventListener('pointerleave', () => reset(element));
    element.addEventListener('blur', () => reset(element), true);
  });
})();
