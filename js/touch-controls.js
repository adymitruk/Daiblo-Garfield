/* =========================================================================
   MOBILE BROWSER DETECTION & MULTI-TOUCH VIRTUAL CONTROLS
   ========================================================================= */
const TouchControls = {
  isMobile: false,
  enabled: false,
  userForced: null, // null | true | false
  joyTouchId: null,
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
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0)) {
      return true;
    }
    return false;
  },

  setEnabled(flag, fromUser = false) {
    if (fromUser) this.userForced = Boolean(flag);
    this.enabled = Boolean(flag);
    document.body.classList.toggle('mobile-mode', this.enabled);

    const btn = document.getElementById('touch-toggle-btn');
    if (btn) {
      btn.classList.toggle('touch-on', this.enabled);
      btn.textContent = this.enabled ? '📱 Touch On' : '📱 Touch';
    }

    if (!this.enabled) {
      this.resetInput();
    }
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

  resetInput() {
    this.joyTouchId = null;
    this.moveX = 0;
    this.moveY = 0;
    this.swipeHeld = false;
    const knob = document.getElementById('touch-joy-knob');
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

    // Auto-enable on hybrid touch devices unless user explicitly turned touch off
    window.addEventListener('touchstart', () => {
      this.lastTouchTime = performance.now();
      if (!this.enabled && this.userForced !== false) {
        this.isMobile = true;
        this.setEnabled(true, false);
      }
    }, { passive: true });

    // Multi-touch analog left-thumb joystick
    const joyZone = document.getElementById('touch-joy-zone');
    const joyBase = document.getElementById('touch-joy-base');
    if (joyZone && joyBase) {
      joyZone.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        this.lastTouchTime = performance.now();
        if (typeof sfx !== 'undefined') sfx.ensure();
        if (this.joyTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          const rect = joyBase.getBoundingClientRect();
          this.joyTouchId = t.identifier;
          this.joyOriginX = rect.left + rect.width / 2;
          this.joyOriginY = rect.top + rect.height / 2;
          this._updateJoystickFromPoint(t.clientX, t.clientY);
        }
      }, { passive: false });

      joyZone.addEventListener('touchmove', (e) => {
        if (!this.enabled || this.joyTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          const t = e.changedTouches[i];
          if (t.identifier === this.joyTouchId) {
            e.preventDefault();
            e.stopPropagation();
            this.lastTouchTime = performance.now();
            this._updateJoystickFromPoint(t.clientX, t.clientY);
            break;
          }
        }
      }, { passive: false });

      const endJoy = (e) => {
        if (this.joyTouchId === null) return;
        for (let i = 0; i < e.changedTouches.length; i++) {
          if (e.changedTouches[i].identifier === this.joyTouchId) {
            e.preventDefault();
            e.stopPropagation();
            this.joyTouchId = null;
            this.moveX = 0;
            this.moveY = 0;
            const knob = document.getElementById('touch-joy-knob');
            if (knob) knob.style.transform = 'translate(0px, 0px)';
            break;
          }
        }
      };
      joyZone.addEventListener('touchend', endJoy, { passive: false });
      joyZone.addEventListener('touchcancel', endJoy, { passive: false });
    }

    // Right-thumb action cluster
    const bindAction = (id, onDown, onUp = null) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        if (!this.enabled) return;
        e.preventDefault();
        e.stopPropagation();
        this.lastTouchTime = performance.now();
        if (typeof sfx !== 'undefined') sfx.ensure();
        this._vibrate(14);
        el.classList.add('pressed');
        onDown();
      }, { passive: false });

      const release = (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove('pressed');
        if (onUp) onUp();
      };
      el.addEventListener('touchend', release, { passive: false });
      el.addEventListener('touchcancel', release, { passive: false });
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
