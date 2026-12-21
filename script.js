document.addEventListener('DOMContentLoaded', () => {
  // Skeleton screen smooth dismiss
  const skeleton = document.getElementById('skeletonScreen');
  const hideSkeleton = () => {
    if (!skeleton) return;
    skeleton.classList.add('is-hidden');
    document.body.classList.remove('is-loading');
  };

  if (document.readyState === 'complete') {
    setTimeout(hideSkeleton, 420);
  } else {
    window.addEventListener('load', () => setTimeout(hideSkeleton, 420));
    setTimeout(hideSkeleton, 1600);
  }

  // Set current year in footer
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }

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

  // Partnership form handling
  const form = document.getElementById('partnerForm');
  const feedback = document.getElementById('formFeedback');

  if (form && feedback) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const name = document.getElementById('partnerName').value.trim();
      const contact = document.getElementById('partnerContact').value.trim();
      const format = document.getElementById('partnerFormat').value;

      if (!name || !contact) {
        feedback.textContent = 'Пожалуйста, укажите имя и контакт для связи.';
        feedback.classList.add('error');
        return;
      }

      feedback.classList.remove('error');
      feedback.textContent = `Заявка принята (${format}). Мы свяжемся с вами по контакту: ${contact}`;
      form.reset();
    });
  }
});
