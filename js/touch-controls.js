/* =========================================================================
   MOBILE & FOLDABLE DETECTION + MULTI-TOUCH VIRTUAL CONTROLS (POINTER EVENTS)
   ========================================================================= */
const POSTURE_CLASSES = [
  'posture-portrait',
  'posture-landscape',
  'posture-cover',
  'posture-unfolded',
  'posture-dual-horizontal',
  'posture-flex'
];

const TouchControls = {
  isMobile: false,
  enabled: false,
  userForced: null, // null | true | false
  forceFlex: false,
  posture: 'posture-portrait',
  joyPointerId: null,
  joyOriginX: 0,
  joyOriginY: 0,
  maxRadius: 46,
  moveX: 0,
  moveY: 0,
  swipeHeld: false,
  lastTouchTime: 0,

  detectMobile() {
    if (navigator.userAgentData && navigator.userAgentData.mobile === true) return true;
    const ua = navigator.userAgent || '';
    if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) return true;
    if (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return true;
    if (window.matchMedia) {
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      const fine = window.matchMedia('(pointer: fine)').matches;
      if (coarse && !fine) return true;
    }
    return false;
  },

  detectPosture() {
    const w = window.innerWidth || 800;
    const h = window.innerHeight || 600;

    if (this.forceFlex) return 'posture-flex';

    // 1. W3C Viewport Segments / CSS Bridging for Foldables
    try {
      const segs = window.viewport && window.viewport.segments;
      if (segs && segs.length >= 2) {
        if (Math.abs(segs[0].top - segs[1].top) > 10) return 'posture-flex';
        if (Math.abs(segs[0].left - segs[1].left) > 10) return 'posture-dual-horizontal';
      }
    } catch (_) {}

    if (window.matchMedia) {
      try {
        if (window.matchMedia('(vertical-viewport-segments: 2)').matches) return 'posture-flex';
        if (window.matchMedia('(horizontal-viewport-segments: 2)').matches) return 'posture-dual-horizontal';
      } catch (_) {}
    }

    // 2. W3C Device Posture API
    try {
      if (navigator.devicePosture && navigator.devicePosture.type === 'folded' && h >= w * 0.72) {
        return 'posture-flex';
      }
    } catch (_) {}

    // 3. Responsive Foldable Heuristics (Cover Screen vs Unfolded Tablet)
    const minDim = Math.min(w, h);
    const ratio = w / Math.max(1, h);
    if (minDim >= 600 && ratio >= 0.72 && ratio <= 1.38) {
      return 'posture-unfolded';
    }
    if (w <= 380 && h > w) {
      return 'posture-cover';
    }
    if (w > h) {
      return 'posture-landscape';
    }
    return 'posture-portrait';
  },

  syncPosture() {
    const next = this.detectPosture();
    const changed = this.posture !== next;
    this.posture = next;

    POSTURE_CLASSES.forEach(cls => document.body.classList.remove(cls));
    if (this.enabled) {
      document.body.classList.add(next);
    }

    const flexBtn = document.getElementById('flex-toggle-btn');
    if (flexBtn) {
      flexBtn.classList.toggle('hidden', !this.enabled);
      flexBtn.classList.toggle('touch-on', next === 'posture-flex');
    }

    if (changed && typeof resizeCanvas === 'function') {
      resizeCanvas();
    }
  },

  setEnabled(flag, fromUser = false) {
    if (fromUser) this.userForced = Boolean(flag);
    this.enabled = Boolean(flag);
    document.body.classList.toggle('mobile-mode', this.enabled);

    const btn = document.getElementById('touch-toggle-btn');
    if (btn) {
      btn.classList.toggle('touch-on', this.enabled);
      const lbl = btn.querySelector('.btn-label');
      if (lbl) lbl.textContent = this.enabled ? 'Touch On' : 'Touch';
      else btn.textContent = this.enabled ? '📱 Touch On' : '📱 Touch';
    }

    if (!this.enabled) {
      this.forceFlex = false;
      this.resetInput();
    }
    this.syncPosture();
    if (typeof resizeCanvas === 'function') resizeCanvas();
    this.syncHUD();
  },

  toggle() {
    this.setEnabled(!this.enabled, true);
    if (typeof showToast === 'function') {
      showToast(
        this.enabled ? '📱 Mobile Touch Controls Enabled' : '📱 Touch Controls Hidden',
        'rarity-magic'
      );
    }
  },

  toggleFlex() {
    if (!this.enabled) this.setEnabled(true, true);
    this.forceFlex = !this.forceFlex;
    this.syncPosture();
    if (typeof resizeCanvas === 'function') resizeCanvas();
    if (typeof showToast === 'function') {
      showToast(
        this.forceFlex ? '📐 Foldable Flex Deck Enabled' : '📐 Standard Mobile Layout',
        'rarity-magic'
      );
    }
  },

  resetInput() {
    this.joyPointerId = null;
    this.moveX = 0;
    this.moveY = 0;
    this.swipeHeld = false;
    const base = document.getElementById('touch-joy-base');
    const knob = document.getElementById('touch-joy-knob');
    if (base) base.style.transform = 'translate(0px, 0px)';
    if (knob) knob.style.transform = 'translate(0px, 0px)';
    document.querySelectorAll('.touch-btn.pressed').forEach(el => el.classList.remove('pressed'));
  },

  _updateJoystickFromPoint(clientX, clientY) {
    const dx = clientX - this.joyOriginX;
    const dy = clientY - this.joyOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(this.maxRadius, dist);
    const angle = Math.atan2(dy, dx);
    const cx = Math.cos(angle) * clamped;
    const cy = Math.sin(angle) * clamped;

    const knob = document.getElementById('touch-joy-knob');
    if (knob) knob.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;

    const norm = clamped / this.maxRadius;
    const deadzone = 0.12;
    if (norm <= deadzone) {
      this.moveX = 0;
      this.moveY = 0;
      return;
    }
    const scaled = (norm - deadzone) / (1 - deadzone);
    this.moveX = Math.cos(angle) * scaled;
    this.moveY = Math.sin(angle) * scaled;
  },

  _vibrate(ms = 14) {
    if (navigator.vibrate) {
      try { navigator.vibrate(ms); } catch (_) {}
    }
  },

  init() {
    this.isMobile = this.detectMobile();
    this.setEnabled(this.isMobile, false);

    const toggleBtn = document.getElementById('touch-toggle-btn');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => this.toggle());
    }

    const flexBtn = document.getElementById('flex-toggle-btn');
    if (flexBtn) {
      flexBtn.addEventListener('click', () => this.toggleFlex());
    }

    window.addEventListener('resize', () => this.syncPosture());
    window.addEventListener('orientationchange', () => setTimeout(() => this.syncPosture(), 60));

    if (navigator.devicePosture && navigator.devicePosture.addEventListener) {
      try {
        navigator.devicePosture.addEventListener('change', () => this.syncPosture());
      } catch (_) {}
    }
    if (window.matchMedia) {
      ['(vertical-viewport-segments: 2)', '(horizontal-viewport-segments: 2)'].forEach(q => {
        try {
          window.matchMedia(q).addEventListener('change', () => this.syncPosture());
        } catch (_) {}
      });
    }

    // Auto-enable on hybrid touch devices when an actual touch pointer occurs
    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.lastTouchTime = performance.now();
      if (!this.enabled && this.userForced !== false) {
        this.isMobile = true;
        this.setEnabled(true, false);
      }
    }, { passive: true });

    // Floating-origin analog left-thumb joystick via Pointer Events
    const joyZone = document.getElementById('touch-joy-zone');
    const joyBase = document.getElementById('touch-joy-base');
    if (joyZone && joyBase) {
      joyZone.addEventListener('pointerdown', (e) => {
        if (!this.enabled || this.joyPointerId !== null) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        this.lastTouchTime = performance.now();
        if (typeof sfx !== 'undefined') sfx.ensure();
        this.joyPointerId = e.pointerId;
        try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}

        const zoneRect = joyZone.getBoundingClientRect();
        const centerX = zoneRect.left + zoneRect.width / 2;
        const centerY = zoneRect.top + zoneRect.height / 2;
        const offX = Math.max(-28, Math.min(28, e.clientX - centerX));
        const offY = Math.max(-28, Math.min(28, e.clientY - centerY));
        joyBase.style.transform = `translate(${offX.toFixed(1)}px, ${offY.toFixed(1)}px)`;

        this.joyOriginX = centerX + offX;
        this.joyOriginY = centerY + offY;
        this._updateJoystickFromPoint(e.clientX, e.clientY);
      });

      joyZone.addEventListener('pointermove', (e) => {
        if (!this.enabled || e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        e.stopPropagation();
        this.lastTouchTime = performance.now();
        this._updateJoystickFromPoint(e.clientX, e.clientY);
      });

      const endJoy = (e) => {
        if (e.pointerId !== this.joyPointerId) return;
        e.preventDefault();
        e.stopPropagation();
        this.joyPointerId = null;
        this.moveX = 0;
        this.moveY = 0;
        joyBase.style.transform = 'translate(0px, 0px)';
        const knob = document.getElementById('touch-joy-knob');
        if (knob) knob.style.transform = 'translate(0px, 0px)';
      };
      joyZone.addEventListener('pointerup', endJoy);
      joyZone.addEventListener('pointercancel', endJoy);
    }

    // Right-thumb action cluster via Pointer Events
    const activeActionPointers = new Map();
    const bindAction = (id, onDown, onUp = null) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('pointerdown', (e) => {
        if (!this.enabled) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        this.lastTouchTime = performance.now();
        if (typeof sfx !== 'undefined') sfx.ensure();
        activeActionPointers.set(el, e.pointerId);
        try { el.setPointerCapture(e.pointerId); } catch (_) {}
        this._vibrate(14);
        el.classList.add('pressed');
        onDown();
      });

      const release = (e) => {
        const trackedId = activeActionPointers.get(el);
        if (trackedId !== undefined && e.pointerId !== trackedId) return;
        e.preventDefault();
        e.stopPropagation();
        activeActionPointers.delete(el);
        el.classList.remove('pressed');
        if (onUp) onUp();
      };
      el.addEventListener('pointerup', release);
      el.addEventListener('pointercancel', release);
    };

    bindAction('touch-btn-claw', () => {
      this.swipeHeld = true;
      if (typeof doClawSwipe === 'function') doClawSwipe();
    }, () => {
      this.swipeHeld = false;
    });
    bindAction('touch-btn-jump', () => { if (typeof doJump === 'function') doJump(); });
    bindAction('touch-btn-nova', () => { if (typeof doLasagnaNova === 'function') doLasagnaNova(); });
    bindAction('touch-btn-dash', () => { if (typeof doCoffeeDash === 'function') doCoffeeDash(); });
    bindAction('touch-btn-potion', () => { if (typeof doDrinkPotion === 'function') doDrinkPotion(); });
  },

  poll() {
    if (!this.enabled || !this.swipeHeld) return;
    if (ReadModels.SessionView.status !== 'PLAYING' || ReadModels.SessionView.paused) return;
    if (typeof player !== 'undefined' && player.clawCd <= 0 && player.slamTimer <= 0) {
      doClawSwipe();
    }
  },

  syncHUD() {
    const container = document.getElementById('touch-controls');
    if (!container) return;

    const activePlay = this.enabled &&
      typeof ReadModels !== 'undefined' &&
      ReadModels.SessionView.status === 'PLAYING' &&
      !ReadModels.SessionView.paused;

    if (!activePlay) {
      if (!container.classList.contains('hidden')) {
        container.classList.add('hidden');
        this.resetInput();
      }
      return;
    }

    container.classList.remove('hidden');

    if (typeof player !== 'undefined') {
      const setCd = (id, val) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (val > 0.05) {
          el.style.display = 'flex';
          el.textContent = val.toFixed(1);
        } else {
          el.style.display = 'none';
        }
      };
      setCd('tcd-claw', player.clawCd);
      setCd('tcd-nova', player.novaCd);
      setCd('tcd-dash', player.dashCd);
    }

    const potionCount = document.getElementById('touch-potion-count');
    if (potionCount && typeof ReadModels !== 'undefined') {
      potionCount.textContent = String(ReadModels.InventoryView.potions);
    }
  },

  recentlyTouched() {
    return (performance.now() - this.lastTouchTime) < 450;
  }
};

/* =========================================================================
   ANDROID PWA SERVICE WORKER & INSTALL PROMPT CONTROLLER
   ========================================================================= */
const PWAInstaller = {
  deferredPrompt: null,
  installed: false,
  swRegistration: null,
  _initialized: false,

  isStandalone() {
    return (
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
      window.navigator.standalone === true ||
      document.referrer.startsWith('android-app://')
    );
  },

  isAndroid() {
    return /Android/i.test(navigator.userAgent || '');
  },

  syncUI() {
    const standalone = this.installed || this.isStandalone();
    const hasPrompt = Boolean(this.deferredPrompt) && !standalone;

    const hudBtn = document.getElementById('install-btn');
    const titleBtn = document.getElementById('install-title-btn');
    const hintEl = document.getElementById('android-install-hint');

    if (hudBtn) hudBtn.classList.toggle('hidden', !hasPrompt);
    if (titleBtn) titleBtn.classList.toggle('hidden', !hasPrompt);
    if (hintEl) hintEl.classList.toggle('hidden', !(this.isAndroid() && !standalone && !hasPrompt));
  },

  async promptInstall() {
    if (!this.deferredPrompt) {
      if (typeof showToast === 'function') {
        showToast('📲 Open browser menu (⋮) → Install app / Add to Home screen', 'rarity-magic');
      }
      return false;
    }
    const promptEvent = this.deferredPrompt;
    this.deferredPrompt = null;
    this.syncUI();
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === 'accepted') {
        this.installed = true;
        if (typeof showToast === 'function') {
          showToast('📲 Installing Garfield: Sanctuary of Lasagna...', 'rarity-legendary');
        }
      }
    } catch (_) {}
    this.syncUI();
    return true;
  },

  init() {
    if (this._initialized) return;
    this._initialized = true;

    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredPrompt = e;
      this.syncUI();
    });

    window.addEventListener('appinstalled', () => {
      this.deferredPrompt = null;
      this.installed = true;
      this.syncUI();
      if (typeof showToast === 'function') {
        showToast('✅ Garfield: Sanctuary of Lasagna installed!', 'rarity-legendary');
      }
    });

    if (window.matchMedia) {
      try {
        const mq = window.matchMedia('(display-mode: standalone)');
        mq.addEventListener('change', () => this.syncUI());
      } catch (_) {}
    }

    const bindBtn = (id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('click', () => this.promptInstall());
    };
    bindBtn('install-btn');
    bindBtn('install-title-btn');

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js', { scope: './' })
        .then((reg) => {
          this.swRegistration = reg;
        })
        .catch(() => {});
    }

    this.syncUI();
  }
};

PWAInstaller.init();
