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
    window.gtag('config', measurementId, {cookie_expires: 63072000});
    var script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(measurementId);
    document.head.appendChild(script);
  }

  if (choice === 'accepted') enableAnalytics();

  function saveChoice(value) {
    var wasEnabled = window.__olgaAnalyticsLoaded;
    choice = value;
    try { localStorage.setItem(storageKey, value); } catch (_) {}
    if (value === 'accepted') enableAnalytics();
    var banner = document.getElementById('analytics-consent-banner');
    if (banner) banner.remove();
    if (value === 'rejected' && wasEnabled) {
      window['ga-disable-' + measurementId] = true;
      // Remove this site's GA cookies, then reload without loading the tag.
      document.cookie.split(';').forEach(function (item) {
        var name = item.split('=')[0].trim();
        if (!/^_ga($|_)/.test(name)) return;
        ['', location.hostname, '.' + location.hostname].forEach(function (domain) {
          document.cookie = name + '=; Max-Age=0; path=/' + (domain ? '; domain=' + domain : '');
        });
      });
      location.reload();
    }
  }

  function showBanner(force) {
    if (!force && (choice === 'accepted' || choice === 'rejected')) return;
    if (document.getElementById('analytics-consent-banner')) return;
    var english = document.documentElement && document.documentElement.lang === 'en';
    var banner = document.createElement('aside');
    banner.id = 'analytics-consent-banner';
    banner.setAttribute('aria-label', english ? 'Analytics settings' : 'Настройки аналитики');
    banner.style.cssText = 'position:fixed;bottom:16px;left:16px;right:16px;max-width:600px;margin:auto;z-index:99999;background:#fff;color:#172337;padding:18px 20px;border-radius:12px;box-shadow:0 5px 30px #0005;font:15px/1.5 Arial,sans-serif';
    banner.innerHTML = '<p style="margin:0 0 12px">Мы используем cookies только для аналитики сайта, с вашего согласия. <a href="/cookies/">Политика cookies</a> · <a href="/privacy/">Конфиденциальность</a>.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" data-consent="accepted" style="background:#187a78;color:white;border:0;border-radius:6px;padding:10px 16px;cursor:pointer">Разрешить аналитику</button><button type="button" data-consent="rejected" style="background:#e8ecf0;color:#172337;border:0;border-radius:6px;padding:10px 16px;cursor:pointer">Отказаться</button></div>';
    if (english) {
      banner.innerHTML = banner.innerHTML.replace('Мы используем cookies только для аналитики сайта, с вашего согласия.', 'We use Google Analytics cookies only with your consent.').replace('Политика cookies', 'Cookie Policy').replace('Конфиденциальность', 'Privacy Policy').replace('Разрешить аналитику', 'Allow analytics').replace('Отказаться', 'Reject analytics');
    }
    banner.addEventListener('click', function (event) {
      var button = event.target.closest('[data-consent]');
      if (button) saveChoice(button.getAttribute('data-consent'));
    });
    document.body.appendChild(banner);
  }

  document.addEventListener('click', function (event) {
    if (event.target.closest('[data-analytics-settings]')) showBanner(true);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { showBanner(); });
  else showBanner();
})();
