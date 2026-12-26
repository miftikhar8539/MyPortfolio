// Runs before the first paint: the film plays only where movement is welcome.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && CSS.supports('height', '1svh')) {
  document.documentElement.classList.add('play');
}
