if ('serviceWorker' in navigator) {
  const register = () => navigator.serviceWorker.register('/sw.js').catch(() => {});
  const schedule = () => window.requestIdleCallback ? window.requestIdleCallback(register, { timeout: 1800 }) : setTimeout(register, 250);
  if (document.readyState === 'complete') schedule();
  else window.addEventListener('load', schedule, { once: true });
}
