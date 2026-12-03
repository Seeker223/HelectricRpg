/* Shows each post's timestamp as a friendly relative time ("5m ago", "Yesterday"), refreshed every minute. */
(() => {
  'use strict';
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

  function label(date) {
    const diff = (date.getTime() - Date.now()) / 1000; // negative = past
    const abs = Math.abs(diff);
    if (abs < 45) return 'Just now';
    if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
    if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
    if (abs < 86400 * 7) return rtf.format(Math.round(diff / 86400), 'day');
    return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  }

  // compact label for the post header: now, 5m, 3h, 2d, Nov 12
  function short(date) {
    const s = Math.abs(Date.now() - date.getTime()) / 1000;
    if (s < 45) return 'now';
    if (s < 3600) return Math.round(s / 60) + 'm';
    if (s < 86400) return Math.round(s / 3600) + 'h';
    if (s < 86400 * 7) return Math.round(s / 86400) + 'd';
    const sameYear = date.getFullYear() === new Date().getFullYear();
    return date.toLocaleDateString(undefined, sameYear ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short', year: 'numeric' });
  }

  window.NeedTime = { label, short, refresh: () => update() };

  function update() {
    document.querySelectorAll('.post_time[datetime]').forEach((el) => {
      const date = new Date(el.getAttribute('datetime'));
      if (isNaN(date)) return;
      el.textContent = short(date);
      el.title = date.toLocaleString();
    });
  }
  update();
  setInterval(update, 60000);
})();
