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

  // Reliable smooth scroll to top (fixes sticky header #top issue)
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

  // Partnership form handling (Telegram only)
  const form = document.getElementById('partnerForm');
  const feedback = document.getElementById('formFeedback');

  if (form && feedback) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('partnerName').value.trim();
      const telegram = document.getElementById('partnerTelegram').value.trim();
      const format = document.getElementById('partnerFormat').value;

      if (!name || !telegram) {
        feedback.textContent = 'Пожалуйста, укажите имя и ваш Telegram.';
        feedback.classList.add('error');
        return;
      }

      feedback.classList.remove('error');
      feedback.textContent = `Заявка принята (${format}). Напишем вам в Telegram: ${telegram}`;
      form.reset();
    });
  }
});
