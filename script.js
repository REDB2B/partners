// URL развёрнутого веб-приложения Google Apps Script
const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzGIHGINkpUGS-SqbKYqv8bX_JeK_69muZPuclewsrOxw36gIMawXIMTxVnrq44DxM/exec';
const FB_PIXEL_ID = window.__FB_PIXEL_ID || '1455708923071950';

function getCookie(name) {
  const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  return match ? decodeURIComponent(match[2]) : '';
}

function getTrafficParams() {
  const params = new URLSearchParams(window.location.search);

  const fbclid = params.get('fbclid') || '';
  let fbc = getCookie('_fbc');
  if (!fbc && fbclid) {
    fbc = `fb.1.${Date.now()}.${fbclid}`;
  }

  return {
    pixel: params.get('pixel') || FB_PIXEL_ID,
    campaign_id: params.get('campaign_id') || params.get('utm_campaign') || '',
    adset_id: params.get('adset_id') || params.get('utm_content') || '',
    ad_id: params.get('ad_id') || params.get('utm_term') || '',
    fbp: getCookie('_fbp') || '',
    fbc,
    page_url: window.location.href,
    user_agent: navigator.userAgent
  };
}

document.addEventListener('DOMContentLoaded', () => {
  // Skeleton screen smooth dismiss
  const skeleton = document.getElementById('skeletonScreen');
  const hideSkeleton = () => {
    if (!skeleton) return;
    skeleton.classList.add('is-hidden');
    document.body.classList.remove('is-loading');
  };

  if (document.readyState === 'complete') {
    setTimeout(hideSkeleton, 380);
  } else {
    window.addEventListener('load', () => setTimeout(hideSkeleton, 380));
    setTimeout(hideSkeleton, 1500);
  }

  // Set current year in footer
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

  // Reliable smooth scroll to top
  const backToTop = document.getElementById('backToTop');
  const brandLink = document.querySelector('.brand');
  [backToTop, brandLink].forEach((el) => {
    if (!el) return;
    el.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // Mobile drawer toggle
  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('mobileDrawer');

  if (menuBtn && drawer) {
    menuBtn.addEventListener('click', () => {
      const isOpen = drawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(isOpen));
    });

    drawer.querySelectorAll('.mobile-link').forEach((link) => {
      link.addEventListener('click', () => {
        drawer.classList.remove('open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Partnership form handling -> FB Pixel Lead + Google Apps Script (CAPI + Telegram)
  const form = document.getElementById('partnerForm');
  const feedback = document.getElementById('formFeedback');

  if (form && feedback) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      const tgInput = document.getElementById('partnerTelegram');
      const formatSelect = document.getElementById('partnerFormat');
      const submitBtn = form.querySelector('button[type="submit"]');
      const submitSpan = submitBtn ? submitBtn.querySelector('span') : null;

      let telegram = tgInput.value.trim();
      const format = formatSelect.value;

      if (!telegram) {
        feedback.textContent = 'Пожалуйста, укажите ваш Telegram.';
        feedback.classList.add('error');
        return;
      }

      if (!telegram.startsWith('@') && !telegram.startsWith('http')) {
        telegram = '@' + telegram;
      }

      const eventId = `lead_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const traffic = getTrafficParams();

      // 1. Отправка конверсии Lead в Meta Pixel (с eventID для дедупликации с CAPI)
      if (typeof window.fbq === 'function') {
        window.fbq('track', 'Lead', { content_name: format }, { eventID: eventId });
      }

      // Блокируем кнопку на время отправки
      if (submitBtn) submitBtn.disabled = true;
      if (submitSpan) submitSpan.textContent = 'Отправка...';
      feedback.classList.remove('error');
      feedback.textContent = '';

      const payload = {
        telegram,
        format,
        event_id: eventId,
        ...traffic
      };

      try {
        if (!APPS_SCRIPT_URL || APPS_SCRIPT_URL.includes('PASTE_YOUR_')) {
          throw new Error('APPS_SCRIPT_URL_NOT_SET');
        }

        // text/plain + no-cors позволяет отправить POST в Google Apps Script без CORS preflight
        await fetch(APPS_SCRIPT_URL, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify(payload)
        });

        feedback.textContent = `Заявка принята (${format}). Напишем вам в Telegram: ${telegram}`;
        form.reset();
      } catch (err) {
        if (err.message === 'APPS_SCRIPT_URL_NOT_SET') {
          feedback.textContent = `Заявка принята (${format}). Укажите URL Google Apps Script в script.js для отбива в Telegram.`;
          form.reset();
        } else {
          feedback.textContent = 'Ошибка при отправке. Попробуйте ещё раз или напишите напрямую в Telegram.';
          feedback.classList.add('error');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpan) submitSpan.textContent = 'Отправить заявку в Telegram';
      }
    });
  }
});
