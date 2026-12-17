/**
 * Weapon Drops with Random Buffs & Debuffs + Armory Modal (WFL5)
 * Implements 10 Garfield-themed weapons with tradeoff modifiers so every find matters.
 */

(function (global) {
  const WEAPON_ARCHETYPES = [
    { key: 'newspaper', name: 'Rolled Sunday Newspaper', icon: '🗞️', baseDmgMult: 1.0, rangeBonus: 0, cdMult: 0.92, cleaveArc: 2.1, accent: '#fef3c7', desc: 'Crisp folded ink. Light and nimble.' },
    { key: 'lasagna_pan', name: 'Cast-Iron Lasagna Pan', icon: '🥘', baseDmgMult: 1.32, rangeBonus: 0.15, cdMult: 1.18, cleaveArc: 2.6, accent: '#f97316', desc: 'Heavy baked pan that rings on craniums.' },
    { key: 'pasta_fork', name: 'Fork of Endless Pasta', icon: '🍴', baseDmgMult: 1.16, rangeBonus: 0.45, cdMult: 0.98, cleaveArc: 1.7, accent: '#e2e8f0', desc: 'Extended tines skewer Chargers from afar.' },
    { key: 'spatula', name: 'Elastic Flip Spatula', icon: '🍳', baseDmgMult: 1.12, rangeBonus: 0.2, cdMult: 0.85, cleaveArc: 2.3, accent: '#fbbf24', desc: 'Snappy rapid-swipe kitchen tool.' },
    { key: 'pooky_hammer', name: 'Pooky Plush Mallet', icon: '🧸', baseDmgMult: 1.24, rangeBonus: 0.1, cdMult: 1.05, cleaveArc: 2.5, accent: '#c084fc', desc: 'Deceptively dense bear mallet with heavy knockback.' },
    { key: 'foil_ball', name: 'Sonic Foil-Ball Flail', icon: '🪩', baseDmgMult: 1.2, rangeBonus: 0.3, cdMult: 0.95, cleaveArc: 2.4, accent: '#38bdf8', desc: 'Crinkling foil bursts arc through groups.' },
    { key: 'stamp_crusher', name: 'Abu Dhabi Stamp Crusher', icon: '📮', baseDmgMult: 1.28, rangeBonus: 0.15, cdMult: 1.12, cleaveArc: 2.7, accent: '#ef4444', desc: 'Special-delivery postmark slams the floor.' },
    { key: 'depressor', name: 'Oversized Tongue Depressor', icon: '🪵', baseDmgMult: 1.18, rangeBonus: 0.35, cdMult: 0.9, cleaveArc: 2.2, accent: '#4ade80', desc: 'Clinically sterile cedarwood blade.' },
    { key: 'espresso_whisk', name: 'Espresso Whisk of Fury', icon: '🫧', baseDmgMult: 1.22, rangeBonus: 0.2, cdMult: 0.78, cleaveArc: 2.4, accent: '#a855f7', desc: 'Hyper-caffeinated steel loops strike fast.' },
    { key: 'monday_crowbar', name: 'Eternal Monday Crowbar', icon: '⚒️', baseDmgMult: 1.42, rangeBonus: 0.3, cdMult: 1.14, cleaveArc: 2.6, accent: '#f43f5e', desc: 'Built to pry open clockwork armor & seals.' }
  ];

  const BUFF_POOL = [
    { id: 'spice_spark', label: '+28% Claw & Slam Damage', apply: (m) => { m.dmgMult *= 1.28; } },
    { id: 'greased_paws', label: '+16% Walk Speed', apply: (m) => { m.speedMult *= 1.16; } },
    { id: 'long_reach', label: '+0.40 Attack Reach', apply: (m) => { m.rangeBonus += 0.4; } },
    { id: 'cheese_vamp', label: 'Heal +4 HP on Every Hit', apply: (m) => { m.hitHeal += 4; } },
    { id: 'elastic_whiskers', label: '-24% Dash Cooldown', apply: (m) => { m.dashCdMult *= 0.76; } },
    { id: 'garlic_chill', label: 'Garlic Aura Slows Enemies', apply: (m) => { m.slowOnHit = true; } },
    { id: 'oven_slam', label: '+1.35 Hairball Slam Radius', apply: (m) => { m.slamRadiusBonus += 1.35; } },
    { id: 'golden_fork', label: '+35% Lasagna Coin Drops', apply: (m) => { m.coinMult *= 1.35; } }
  ];

  const DEBUFF_POOL = [
    { id: 'food_coma', label: '-12% Walk Speed (Heavy Load)', apply: (m) => { m.speedMult *= 0.88; } },
    { id: 'glass_belly', label: '+20% Incoming Enemy Damage', apply: (m) => { m.dmgTakenMult *= 1.2; } },
    { id: 'heartburn', label: 'Slam Costs +4 HP Heartburn', apply: (m) => { m.slamHpCost += 4; } },
    { id: 'heavy_swing', label: '+18% Claw Cooldown', apply: (m) => { m.cdMult *= 1.18; } },
    { id: 'leaky_pockets', label: '-18% Max MP Capacity', apply: (m) => { m.mpMult *= 0.82; } },
    { id: 'nap_inertia', label: 'Wide Turn Inertia Drift', apply: (m) => { m.turnDriftBonus += 0.16; } },
    { id: 'static_fur', label: '+24% Dash Cooldown', apply: (m) => { m.dashCdMult *= 1.24; } },
    { id: 'no_mercy', label: '-14% Max HP Tolerance', apply: (m) => { m.hpMult *= 0.86; } }
  ];

  const RARITY_STYLES = {
    Common: { color: '#e2e8f0', border: '#94a3b8', bg: 'rgba(148,163,184,0.16)' },
    Rare: { color: '#38bdf8', border: '#0284c7', bg: 'rgba(56,189,248,0.18)' },
    Epic: { color: '#c084fc', border: '#9333ea', bg: 'rgba(192,132,252,0.2)' },
    Legendary: { color: '#fbbf24', border: '#d97706', bg: 'rgba(251,191,36,0.22)' }
  };

  let weaponSeq = 1;

  function pickDistinct(pool, count, avoidSet) {
    const copy = pool.filter((x) => !avoidSet || !avoidSet.has(x.id));
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy.slice(0, count);
  }

  function createStarterWeapon() {
    const arch = WEAPON_ARCHETYPES[0];
    return {
      id: 'WPN-STARTER',
      key: arch.key,
      name: arch.name,
      icon: arch.icon,
      rarity: 'Common',
      dmgMult: arch.baseDmgMult,
      rangeBonus: arch.rangeBonus,
      cdMult: arch.cdMult,
      cleaveArc: arch.cleaveArc,
      accent: arch.accent,
      desc: arch.desc,
      buffs: [BUFF_POOL[1]],
      debuffs: []
    };
  }

  function rollWeaponDrop(levelNum = 1, guaranteedTier = null) {
    const r = Math.random();
    let rarity = guaranteedTier;
    if (!rarity) {
      if (r > 0.90 || (levelNum >= 3 && r > 0.84)) rarity = 'Legendary';
      else if (r > 0.68) rarity = 'Epic';
      else if (r > 0.34) rarity = 'Rare';
      else rarity = 'Common';
    }

    const tierIdx = Math.min(WEAPON_ARCHETYPES.length - 1, Math.floor(Math.random() * (4 + levelNum * 2)));
    const arch = WEAPON_ARCHETYPES[Math.max(1, tierIdx)];

    const buffCount = rarity === 'Legendary' ? 3 : rarity === 'Epic' ? 2 : rarity === 'Rare' ? 2 : 1;
    const debuffCount = rarity === 'Legendary' ? 2 : rarity === 'Epic' ? 2 : 1;

    const buffs = pickDistinct(BUFF_POOL, buffCount);
    // Avoid paradoxical identical speed up + slow down when possible
    const avoidDebuffs = new Set();
    if (buffs.some((b) => b.id === 'greased_paws')) avoidDebuffs.add('food_coma');
    if (buffs.some((b) => b.id === 'elastic_whiskers')) avoidDebuffs.add('static_fur');
    const debuffs = pickDistinct(DEBUFF_POOL, debuffCount, avoidDebuffs);

    const rarityBonus = rarity === 'Legendary' ? 0.25 : rarity === 'Epic' ? 0.16 : rarity === 'Rare' ? 0.08 : 0;
    const prefix = rarity === 'Legendary' ? 'Grand ' : rarity === 'Epic' ? 'Spicy ' : rarity === 'Rare' ? 'Baked ' : '';

    weaponSeq += 1;
    return {
      id: `WPN-${weaponSeq}`,
      key: arch.key,
      name: `${prefix}${arch.name}`,
      icon: arch.icon,
      rarity,
      dmgMult: Math.round((arch.baseDmgMult + rarityBonus) * 100) / 100,
      rangeBonus: arch.rangeBonus,
      cdMult: arch.cdMult,
      cleaveArc: arch.cleaveArc,
      accent: arch.accent,
      desc: arch.desc,
      buffs,
      debuffs
    };
  }

  function computeWeaponModifiers(weapon) {
    const mods = {
      dmgMult: weapon ? (weapon.dmgMult || 1) : 1,
      speedMult: 1,
      rangeBonus: weapon ? (weapon.rangeBonus || 0) : 0,
      cdMult: weapon ? (weapon.cdMult || 1) : 1,
      cleaveArc: weapon ? (weapon.cleaveArc || 2.15) : 2.15,
      dashCdMult: 1,
      dmgTakenMult: 1,
      hitHeal: 0,
      slowOnHit: false,
      slamRadiusBonus: 0,
      slamHpCost: 0,
      coinMult: 1,
      mpMult: 1,
      hpMult: 1,
      turnDriftBonus: 0
    };
    if (!weapon) return mods;
    for (const b of (weapon.buffs || [])) b.apply(mods);
    for (const d of (weapon.debuffs || [])) d.apply(mods);
    return mods;
  }

  function renderModBadges(weapon) {
    const bHtml = (weapon.buffs || []).map((b) => `<div class="wpn-mod buff">▲ ${b.label}</div>`).join('');
    const dHtml = (weapon.debuffs || []).map((d) => `<div class="wpn-mod debuff">▼ ${d.label}</div>`).join('');
    return `${bHtml}${dHtml}`;
  }

  function updateArmoryHUD(onEquipCallback) {
    const arm = ReadModels.ArmoryView;
    const eq = arm.equippedWeapon;
    const badgeEl = document.getElementById('hud-weapon-slot');
    if (badgeEl && eq) {
      const style = RARITY_STYLES[eq.rarity] || RARITY_STYLES.Common;
      badgeEl.style.borderColor = style.border;
      badgeEl.innerHTML = `<span class="wpn-ico">${eq.icon}</span><span class="wpn-nm" style="color:${style.color}">${eq.name}</span><span class="wpn-x">${eq.dmgMult}x</span>`;
    }

    const bar = document.getElementById('weapon-pickup-bar');
    if (bar) {
      if (arm.pendingDrop) {
        const drop = arm.pendingDrop;
        const st = RARITY_STYLES[drop.rarity] || RARITY_STYLES.Common;
        bar.classList.remove('hidden');
        bar.style.borderColor = st.border;
        bar.innerHTML = `
          <div class="wpn-pick-head">
            <span class="wpn-pick-badge" style="color:${st.color};background:${st.bg}">${drop.rarity.toUpperCase()}</span>
            <strong>${drop.icon} ${drop.name}</strong>
            <span class="wpn-mult">${drop.dmgMult}x DMG</span>
          </div>
          <div class="wpn-pick-mods">${renderModBadges(drop)}</div>
          <div class="wpn-pick-actions">
            <button type="button" id="btn-equip-drop" class="shop-buy-btn">[E] Equip Now</button>
            <button type="button" id="btn-bag-drop" class="btn-small">[B] Store in Bag</button>
            <button type="button" id="btn-dismiss-drop" class="btn-small">Leave</button>
          </div>
        `;
        const btnEq = document.getElementById('btn-equip-drop');
        const btnBg = document.getElementById('btn-bag-drop');
        const btnDm = document.getElementById('btn-dismiss-drop');
        if (btnEq) btnEq.onclick = () => onEquipCallback && onEquipCallback(drop, true);
        if (btnBg) btnBg.onclick = () => onEquipCallback && onEquipCallback(drop, false);
        if (btnDm) btnDm.onclick = () => {
          arm.pendingDrop = null;
          updateArmoryHUD(onEquipCallback);
        };
      } else {
        bar.classList.add('hidden');
      }
    }
  }

  function renderArmoryModal(onSelectEquipped, onClose) {
    const modal = document.getElementById('armory-modal');
    const list = document.getElementById('armory-list');
    if (!modal || !list) return;

    const arm = ReadModels.ArmoryView;
    const eqId = arm.equippedWeapon ? arm.equippedWeapon.id : '';
    list.innerHTML = arm.bag.map((w) => {
      const st = RARITY_STYLES[w.rarity] || RARITY_STYLES.Common;
      const isEq = w.id === eqId;
      return `
        <div class="shop-card ${isEq ? 'equipped' : ''}" style="border-color:${isEq ? '#fbbf24' : st.border}">
          <div class="wpn-pick-head">
            <span class="wpn-pick-badge" style="color:${st.color};background:${st.bg}">${w.rarity}</span>
            <strong>${w.icon} ${w.name}</strong>
            <span class="wpn-mult">${w.dmgMult}x DMG</span>
          </div>
          <p class="shop-desc">${w.desc}</p>
          <div class="wpn-mods-list">${renderModBadges(w)}</div>
          <button type="button" class="${isEq ? 'btn-small' : 'shop-buy-btn'}" data-arm-id="${w.id}">
            ${isEq ? 'Equipped in Main Paw' : 'Equip Tradeoff'}
          </button>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-arm-id]').forEach((btn) => {
      btn.onclick = () => {
        const w = arm.bag.find((x) => x.id === btn.dataset.armId);
        if (w && onSelectEquipped) {
          onSelectEquipped(w);
          renderArmoryModal(onSelectEquipped, onClose);
        }
      };
    });

    const closeBtn = document.getElementById('btn-close-armory');
    if (closeBtn) closeBtn.onclick = () => {
      modal.classList.add('hidden');
      if (onClose) onClose();
    };
  }

  global.WeaponSystem = {
    WEAPON_ARCHETYPES,
    RARITY_STYLES,
    createStarterWeapon,
    rollWeaponDrop,
    computeWeaponModifiers,
    updateArmoryHUD,
    renderArmoryModal
  };
})(window);
