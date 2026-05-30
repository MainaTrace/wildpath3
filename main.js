/* =====================================================
   WILDPATH ADVENTURES — Shared Components & Logic
   ===================================================== */

// ── Navbar scroll behaviour ──
(function () {
  const navbar = document.querySelector('.navbar');
  if (!navbar) return;
  const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
})();

// ── Hamburger / mobile nav ──
(function () {
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  const mobileClose = document.getElementById('mobileNavClose');
  if (!hamburger || !mobileNav) return;
  hamburger.addEventListener('click', () => mobileNav.classList.add('open'));
  mobileClose?.addEventListener('click', () => mobileNav.classList.remove('open'));
  mobileNav.addEventListener('click', e => { if (e.target === mobileNav) mobileNav.classList.remove('open'); });
  mobileNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => mobileNav.classList.remove('open')));
})();

// ── Scroll-to-top ──
(function () {
  const btn = document.getElementById('scrollTop');
  if (!btn) return;
  window.addEventListener('scroll', () => btn.classList.toggle('visible', window.scrollY > 400), { passive: true });
  btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
})();

// ── Toast helper ──
function showToast(msg, type = 'success') {
  let toast = document.getElementById('globalToast');
  if (!toast) { toast = document.createElement('div'); toast.id = 'globalToast'; toast.className = 'toast'; document.body.appendChild(toast); }
  toast.textContent = msg;
  toast.style.background = type === 'error' ? '#c0392b' : 'var(--forest)';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 4500);
}

// ── Modal helpers ──
function openModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.add('open'); document.body.style.overflow = 'hidden'; }
}
function closeModal(id) {
  const el = document.getElementById(id);
  if (el) { el.classList.remove('open'); document.body.style.overflow = ''; }
}

// Close modal on overlay click
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(overlay.id); });
  });

  // ESC key closes modals
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
    }
  });
});

// ── Active nav link ──
(function () {
  const page = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.navbar-links a, .mobile-nav a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (href === page || (page === '' && href === 'index.html')) a.classList.add('active');
  });
})();

// ── Counter animation ──
function animateCounters() {
  document.querySelectorAll('[data-counter]').forEach(el => {
    const target = +el.dataset.counter;
    const suffix = el.dataset.suffix || '';
    let current = 0;
    const increment = target / 80;
    const update = () => {
      current = Math.min(current + increment, target);
      el.textContent = Math.floor(current).toLocaleString() + suffix;
      if (current < target) requestAnimationFrame(update);
    };
    const obs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { update(); obs.disconnect(); }
    }, { threshold: 0.5 });
    obs.observe(el);
  });
}
document.addEventListener('DOMContentLoaded', animateCounters);

// ── Reveal on scroll ──
(function () {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;
  const obs = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.animationPlayState = 'running';
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });
  items.forEach(el => {
    el.style.animationPlayState = 'paused';
    el.classList.add('animate-fade-up');
    obs.observe(el);
  });
})();

/* =====================================================
   BOOKING FORM HANDLER
   Tries EmailJS first. If not configured, falls back
   to opening WhatsApp with the form data pre-filled.
   ===================================================== */

// ⚙️  Replace these with your real EmailJS credentials
const EMAILJS_SERVICE  = 'YOUR_EMAILJS_SERVICE_ID';
const EMAILJS_TEMPLATE = 'YOUR_EMAILJS_TEMPLATE_ID';
const EMAILJS_KEY      = 'YOUR_EMAILJS_PUBLIC_KEY';

function emailjsConfigured() {
  return EMAILJS_SERVICE !== 'YOUR_EMAILJS_SERVICE_ID';
}

/**
 * Build a WhatsApp message from form data and open it.
 */
function sendViaWhatsApp(params) {
  const lines = [];
  lines.push('Hi WildPath Adventures! 👋 I\'d like to book a tour.');
  lines.push('');
  if (params.name)    lines.push(`👤 Name: ${params.name}`);
  if (params.email)   lines.push(`✉️ Email: ${params.email}`);
  if (params.phone)   lines.push(`📞 Phone: ${params.phone}`);
  if (params.country) lines.push(`🌍 Country: ${params.country}`);
  if (params.tour)    lines.push(`🦁 Tour: ${params.tour}`);
  if (params.date)    lines.push(`📅 Travel date: ${params.date}`);
  if (params.guests)  lines.push(`👥 Guests: ${params.guests}`);
  if (params.budget)  lines.push(`💰 Budget: ${params.budget}`);
  if (params.message) lines.push(`📝 Message: ${params.message}`);
  const text = encodeURIComponent(lines.join('\n'));
  window.open(`https://wa.me/254707998759?text=${text}`, '_blank');
}

/**
 * Wire up any booking / enquiry form.
 * @param {string} formId  - the form element ID
 * @param {string} [modalId] - optional modal to close after success
 */
function initBookingForm(formId, modalId) {
  const form = document.getElementById(formId);
  if (!form) return;

  form.addEventListener('submit', async function (e) {
    e.preventDefault();

    // Collect data
    const params = {};
    new FormData(form).forEach((v, k) => { params[k] = v.toString().trim(); });

    // Button states
    const btn = form.querySelector('[type="submit"]');
    const origHTML = btn.innerHTML;
    btn.innerHTML = '<span style="opacity:.7">Sending…</span>';
    btn.disabled = true;

    if (emailjsConfigured()) {
      // ── EmailJS path ──
      try {
        await emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, params, EMAILJS_KEY);
        showToast('✅ Booking request sent! We\'ll reply within 24 hours.');
        form.reset();
        if (modalId) setTimeout(() => closeModal(modalId), 600);
      } catch (err) {
        console.error('EmailJS error:', err);
        // Fall back to WhatsApp
        showToast('📲 Opening WhatsApp to complete your booking…');
        setTimeout(() => sendViaWhatsApp(params), 800);
        form.reset();
        if (modalId) setTimeout(() => closeModal(modalId), 1200);
      }
    } else {
      // ── WhatsApp fallback (EmailJS not yet configured) ──
      showToast('📲 Opening WhatsApp with your booking details…');
      setTimeout(() => sendViaWhatsApp(params), 500);
      form.reset();
      if (modalId) setTimeout(() => closeModal(modalId), 1000);
    }

    btn.innerHTML = origHTML;
    btn.disabled = false;
  });
}

// Legacy alias used in some pages
function initEmailForm(formId) { initBookingForm(formId); }

/* =====================================================
   QUICK BOOK MODAL — triggered by navbar "Book Now"
   and hero CTA on any page that lacks its own modal
   ===================================================== */
document.addEventListener('DOMContentLoaded', () => {
  // Wire the navbar Book Now btn to open the modal (if it exists on the page)
  document.querySelectorAll('.nav-book-btn, .mobile-nav .btn-primary').forEach(btn => {
    // Only intercept if a booking modal is present on this page
    if (!document.getElementById('bookingModal') && !document.getElementById('tourBookModal')) return;
    btn.addEventListener('click', e => {
      const modal = document.getElementById('bookingModal') || document.getElementById('tourBookModal');
      if (modal) { e.preventDefault(); openModal(modal.id); }
    });
  });
});
