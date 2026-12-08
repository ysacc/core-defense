if (location.origin === 'https://nexodistrito.lat' && location.pathname === '/') {
  fetch('/api/activity/district-view', {
    method: 'POST', credentials: 'omit', keepalive: true, referrerPolicy: 'no-referrer',
  }).catch(() => {});
}
