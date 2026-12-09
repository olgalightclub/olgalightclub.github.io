(function () {
  'use strict';

  var measurementId = 'G-J9XCBEVC17';
  var storageKey = 'olga-light-analytics-consent';
  var choice;
  try { choice = localStorage.getItem(storageKey); } catch (_) {}

  function enableAnalytics() {
    if (window.__olgaAnalyticsLoaded) return;
    window.__olgaAnalyticsLoaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', measurementId);
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(script);
  }

  if (choice === 'accepted') enableAnalytics();

  function saveChoice(value) {
    try { localStorage.setItem(storageKey, value); } catch (_) {}
    if (value === 'accepted') enableAnalytics();
    var banner = document.getElementById('analytics-consent-banner');
    if (banner) banner.remove();
  }

  function showBanner() {
    if (choice === 'accepted' || choice === 'rejected') return;
    var banner = document.createElement('aside');
    banner.id = 'analytics-consent-banner';
    banner.setAttribute('aria-label', 'Настройки аналитики');
    banner.style.cssText = 'position:fixed;bottom:16px;left:16px;right:16px;max-width:600px;margin:auto;z-index:99999;background:#fff;color:#172337;padding:18px 20px;border-radius:12px;box-shadow:0 5px 30px #0005;font:15px/1.5 Arial,sans-serif';
    banner.innerHTML = '<p style="margin:0 0 12px">Мы используем Google Analytics, чтобы понимать посещаемость сайта и улучшать его. Аналитика включится только с вашего согласия. <a href="/privacy/">Подробнее о данных</a>.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-consent="accepted" style="background:#187a78;color:white;border:0;border-radius:6px;padding:10px 16px;cursor:pointer">Разрешить аналитику</button><button type="button" data-consent="rejected" style="background:#e8ecf0;color:#172337;border:0;border-radius:6px;padding:10px 16px;cursor:pointer">Отказаться</button></div>';
    banner.addEventListener('click', function (event) {
      var button = event.target.closest('[data-consent]');
      if (button) saveChoice(button.getAttribute('data-consent'));
    });
    document.body.appendChild(banner);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showBanner);
  else showBanner();
})();
