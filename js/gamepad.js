/* =========================================================================
   BLUETOOTH / GAMESIR GAMEPAD CONTROLLER (HTML5 GAMEPAD API)
   ========================================================================= */
const GamepadController = {
  activeIndex: null,
  connectedName: '',
  layoutMode: 'auto', // 'auto' | 'standard' | 'hid'
  prevPressed: {},
  inputMode: 'keyboard',
  moveX: 0,
  moveY: 0,
  aimX: 0,
  aimY: 0,
  navCooldown: 0,

  getActiveGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = Array.from(navigator.getGamepads()).filter(
      gp => gp && gp.connected && gp.buttons && gp.buttons.length >= 8
    );
    if (!pads.length) return null;

    for (const gp of pads) {
      const hasBtn = gp.buttons.some(b => b && (b.pressed || b.value > 0.35));
      const hasAxis = gp.axes && gp.axes.some((a, i) => i < 4 && Math.abs(a) > 0.25);
      if (hasBtn || hasAxis) {
        this.activeIndex = gp.index;
        return gp;
      }
    }

    if (this.activeIndex !== null) {
      const existing = pads.find(gp => gp.index === this.activeIndex);
      if (existing) return existing;
    }

    const preferred = pads.find(
      gp => gp.mapping === 'standard' || /gamesir|xbox|wireless|controller|gamepad/i.test(gp.id || '')
    ) || pads[0];
    this.activeIndex = preferred.index;
    return preferred;
  },

  resolveLayout(gp) {
    if (this.layoutMode === 'standard' || this.layoutMode === 'hid') {
      return this.layoutMode;
    }
    if (gp && gp.mapping === 'standard') return 'standard';
    if (gp && /gamesir/i.test(gp.id || '') && gp.buttons.length >= 12) return 'hid';
    return 'standard';
  },

  btn(gp, idx) {
    const b = gp && gp.buttons && gp.buttons[idx];
    return Boolean(b && (b.pressed || b.value > 0.35));
  },

  readStick(rawX, rawY, deadzone) {
    const x = Number.isFinite(rawX) ? rawX : 0;
    const y = Number.isFinite(rawY) ? rawY : 0;
    const mag = Math.hypot(x, y);
    if (mag <= deadzone) return { x: 0, y: 0 };
    const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
    return { x: (x / mag) * scaled, y: (y / mag) * scaled };
  },

  readDpad(gp) {
    let dx = 0;
    let dy = 0;
    if (this.btn(gp, 12)) dy -= 1;
    if (this.btn(gp, 13)) dy += 1;
    if (this.btn(gp, 14)) dx -= 1;
    if (this.btn(gp, 15)) dx += 1;

    if (gp.mapping !== 'standard' && gp.axes) {
      if (gp.axes.length >= 8) {
        const hx = gp.axes[6];
        const hy = gp.axes[7];
        if (Math.abs(hx) <= 1.05 && Math.abs(hx) > 0.5) dx += Math.sign(hx);
        if (Math.abs(hy) <= 1.05 && Math.abs(hy) > 0.5) dy += Math.sign(hy);
      }
      if (gp.axes.length >= 10) {
        const pov = gp.axes[9];
        if (pov >= -1.05 && pov <= 1.05) {
          const dirs = [
            { v: -1.0, x: 0, y: -1 },
            { v: -0.714, x: 1, y: -1 },
            { v: -0.429, x: 1, y: 0 },
            { v: -0.143, x: 1, y: 1 },
            { v: 0.143, x: 0, y: 1 },
            { v: 0.429, x: -1, y: 1 },
            { v: 0.714, x: -1, y: 0 },
            { v: 1.0, x: -1, y: -1 }
          ];
          let best = null;
          let bestDiff = 0.14;
          for (const d of dirs) {
            const diff = Math.abs(pov - d.v);
            if (diff < bestDiff) {
              bestDiff = diff;
              best = d;
            }
          }
          if (best) {
            dx += best.x;
            dy += best.y;
          }
        }
      }
    }

    dx = Math.max(-1, Math.min(1, dx));
    dy = Math.max(-1, Math.min(1, dy));
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
    return { x: dx, y: dy };
  },

  readActions(gp, layout) {
    if (layout === 'hid') {
      return {
        jump: this.btn(gp, 0),
        dash: this.btn(gp, 1) || this.btn(gp, 8),
        swipe: this.btn(gp, 3) || this.btn(gp, 7),
        slam: this.btn(gp, 4) || this.btn(gp, 9),
        potion: this.btn(gp, 6),
        eventModel: this.btn(gp, 10),
        start: this.btn(gp, 11),
        back: this.btn(gp, 1)
      };
    }
    return {
      jump: this.btn(gp, 0),
      dash: this.btn(gp, 1) || this.btn(gp, 6),
      swipe: this.btn(gp, 2) || this.btn(gp, 5),
      slam: this.btn(gp, 3) || this.btn(gp, 7),
      potion: this.btn(gp, 4),
      eventModel: this.btn(gp, 8),
      start: this.btn(gp, 9),
      back: this.btn(gp, 1)
    };
  },

  setInputMode(mode) {
    if (this.inputMode === mode) return;
    this.inputMode = mode;
    const map = mode === 'gamepad'
      ? { 'key-claw': 'X', 'key-nova': 'Y', 'key-jump': 'A', 'key-dash': 'B', 'key-potion': 'LB' }
      : { 'key-claw': 'J', 'key-nova': 'K', 'key-jump': '⎵', 'key-dash': '⇧', 'key-potion': 'Q' };
    Object.entries(map).forEach(([id, label]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = label;
    });
  },

  updateUI(gp) {
    const btnEl = document.getElementById('gamepad-btn');
    if (!btnEl) return;
    if (gp) {
      const layout = this.resolveLayout(gp);
      btnEl.classList.add('gamepad-on');
      btnEl.innerHTML = layout === 'hid'
        ? '🎮 <span class="btn-label">GameSir HID</span>'
        : '🎮 <span class="btn-label">Pad Ready</span>';
      btnEl.title = `${gp.id} (${layout.toUpperCase()}) — Click to toggle Standard / GameSir HID mapping`;
    } else {
      btnEl.classList.remove('gamepad-on');
      btnEl.innerHTML = '🎮 <span class="btn-label">Pad</span>';
      btnEl.title = 'Bluetooth / GameSir Controller status (click to toggle Standard / GameSir HID mapping)';
    }
  },

  rumble(durationMs = 80, weak = 0.3, strong = 0.2) {
    const gp = this.getActiveGamepad();
    const act = gp && gp.vibrationActuator;
    if (!act || typeof act.playEffect !== 'function') return;
    try {
      act.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        weakMagnitude: weak,
        strongMagnitude: strong
      }).catch(() => {});
    } catch (_) {}
  },

  toggleLayout() {
    const gp = this.getActiveGamepad();
    if (!gp) {
      showToast('🎮 Press any button on your Bluetooth GameSir controller to connect!', 'rarity-common');
      return;
    }
    const current = this.resolveLayout(gp);
    this.layoutMode = current === 'standard' ? 'hid' : 'standard';
    this.updateUI(gp);
    const label = this.layoutMode === 'hid'
      ? '🎮 Layout: GameSir HID (A=Jump, X=Swipe, Y=Slam, B=Dash)'
      : '🎮 Layout: Standard XInput (A=Jump, X=Swipe, Y=Slam, B=Dash)';
    showToast(label, 'rarity-magic');
  },

  poll(dt = 0.016) {
    if (this.navCooldown > 0) this.navCooldown = Math.max(0, this.navCooldown - dt);

    const gp = this.getActiveGamepad();
    if (!gp) {
      if (this.connectedName) {
        this.connectedName = '';
        this.activeIndex = null;
        this.prevPressed = {};
        this.moveX = 0;
        this.moveY = 0;
        this.aimX = 0;
        this.aimY = 0;
        this.updateUI(null);
        this.setInputMode('keyboard');
        showToast('🎮 Controller disconnected', 'rarity-common');
      }
      return;
    }

    if (this.connectedName !== gp.id) {
      this.connectedName = gp.id;
      this.updateUI(gp);
      showToast(`🎮 Controller Connected: ${gp.id.split('(')[0].trim()}`, 'rarity-magic');
    }

    const layout = this.resolveLayout(gp);
    const stick = this.readStick(gp.axes[0], gp.axes[1], 0.18);
    const dpad = this.readDpad(gp);
    let mx = stick.x + dpad.x;
    let my = stick.y + dpad.y;
    const mMag = Math.hypot(mx, my);
    if (mMag > 1) {
      mx /= mMag;
      my /= mMag;
    }
    this.moveX = mx;
    this.moveY = my;

    const aim = this.readStick(gp.axes[2], gp.axes[3], 0.35);
    this.aimX = aim.x;
    this.aimY = aim.y;

    const actions = this.readActions(gp, layout);
    const justPressed = {};
    let anyButton = false;
    Object.keys(actions).forEach(k => {
      const cur = actions[k];
      if (cur) anyButton = true;
      justPressed[k] = cur && !this.prevPressed[k];
      this.prevPressed[k] = cur;
    });

    if (anyButton || Math.hypot(mx, my) > 0.15 || Math.hypot(aim.x, aim.y) > 0.35) {
      this.setInputMode('gamepad');
      sfx.ensure();
    }

    // 1. Level-Up Perk Draft Modal navigation
    const perkModal = document.getElementById('perk-modal');
    if (perkModal && !perkModal.classList.contains('hidden')) {
      if (this.navCooldown <= 0 && Math.abs(mx) > 0.45) {
        this.navCooldown = 0.22;
        if (typeof movePerkSelection === 'function') movePerkSelection(mx > 0 ? 1 : -1);
      }
      if (justPressed.jump) {
        if (typeof confirmPerkSelection === 'function') confirmPerkSelection();
      }
      return;
    }

    // 2. Jon's Kitchen Upgrade Shop Modal navigation
    const shopModal = document.getElementById('shop-modal');
    if (shopModal && !shopModal.classList.contains('hidden')) {
      if (this.navCooldown <= 0 && (Math.abs(mx) > 0.45 || Math.abs(my) > 0.45)) {
        this.navCooldown = 0.18;
        if (typeof moveShopSelection === 'function') {
          moveShopSelection(Math.abs(mx) >= Math.abs(my) ? (mx > 0 ? 1 : -1) : (my > 0 ? 2 : -2));
        }
      }
      if (justPressed.jump) {
        if (typeof activateShopSelection === 'function') activateShopSelection();
        return;
      }
      if (justPressed.start || justPressed.back) {
        if (typeof closeShopAndStart === 'function') closeShopAndStart();
        return;
      }
      return;
    }

    // 3. Event Model Inspector Modal
    const emModal = document.getElementById('em-modal');
    const emOpen = emModal && !emModal.classList.contains('hidden');
    if (emOpen || ReadModels.SessionView.paused) {
      if (justPressed.eventModel || justPressed.start || justPressed.back) {
        toggleEventModelModal();
      }
      return;
    }

    // 4. Title / Game Over / Victory Overlays
    if (ReadModels.SessionView.status !== 'PLAYING') {
      if (ReadModels.SessionView.status === 'GAMEOVER' || ReadModels.SessionView.status === 'VICTORY') {
        if (justPressed.jump) {
          openShopModal();
          return;
        }
        if (justPressed.start) {
          startGame();
          return;
        }
      } else {
        if (justPressed.jump || justPressed.start) {
          startGame();
          return;
        }
        if (justPressed.slam) {
          openShopModal();
          return;
        }
      }
      if (justPressed.eventModel) {
        toggleEventModelModal();
        return;
      }
      return;
    }

    // 5. Active Dungeon Gameplay
    if (justPressed.eventModel || justPressed.start) {
      toggleEventModelModal();
      return;
    }
    if (justPressed.jump) doJump();
    if (justPressed.swipe || (actions.swipe && player.clawCd <= 0 && player.slamTimer <= 0)) {
      doClawSwipe();
    }
    if (justPressed.slam) doLasagnaNova();
    if (justPressed.dash) doCoffeeDash();
    if (justPressed.potion) doDrinkPotion();
  }
};
