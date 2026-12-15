/* ==========================================================================
   KARİYER 27 — V2 Broadcast UI Renderer
   Real Club Logos (GitHub SVG/PNG + Transfermarkt Fallback + SVG Shield),
   Week-by-Week Matchday Hero, Live Scoreboard, 72 Birth Nations & 56 Leagues
   ========================================================================== */

(function (global) {
  'use strict';

  const D = global.KariyerData;
  const E = global.KariyerEngine;

  let STATE = null;
  let ACTIVE_TAB = 'story';
  let LEAGUE_SUBTAB = 'standings';
  let VIEW_COUNTRY = 'TR';
  let VIEW_TIER = 1;
  let CREATE_MODE = 'player';
  let CREST_SEQ = 0;

  /* -------------------- REAL CLUB LOGO + SVG FALLBACK -------------------- */
  function buildSvgFallback(club, size) {
    const id = `cp_${++CREST_SEQ}`;
    const c1 = club?.c1 || '#10b981';
    const c2 = club?.c2 || '#f8fafc';
    const style = club?.style || 'shield';
    const label = (club?.short || 'FC').slice(0, 3).toUpperCase();

    let pattern = '';
    if (style === 'stripes') {
      pattern = `<rect x="0" y="0" width="40" height="44" fill="${c1}"/><rect x="7" y="0" width="6" height="44" fill="${c2}"/><rect x="17" y="0" width="6" height="44" fill="${c2}"/><rect x="27" y="0" width="6" height="44" fill="${c2}"/>`;
    } else if (style === 'halves') {
      pattern = `<rect x="0" y="0" width="20" height="44" fill="${c1}"/><rect x="20" y="0" width="20" height="44" fill="${c2}"/>`;
    } else if (style === 'sash') {
      pattern = `<rect x="0" y="0" width="40" height="44" fill="${c1}"/><polygon points="-4,34 34,-4 44,6 6,44" fill="${c2}"/>`;
    } else if (style === 'cross') {
      pattern = `<rect x="0" y="0" width="40" height="44" fill="${c1}"/><rect x="16" y="0" width="8" height="44" fill="${c2}"/><rect x="0" y="16" width="40" height="8" fill="${c2}"/>`;
    } else if (style === 'chevron') {
      pattern = `<rect x="0" y="0" width="40" height="44" fill="${c1}"/><polygon points="0,12 20,25 40,12 40,21 20,34 0,21" fill="${c2}"/>`;
    } else {
      pattern = `<rect x="0" y="0" width="40" height="44" fill="${c1}"/><rect x="0" y="0" width="40" height="12" fill="${c2}" opacity="0.9"/>`;
    }

    return `<svg viewBox="0 0 40 44" width="${size}" height="${size}" aria-hidden="true" style="flex-shrink:0;display:inline-block;"><defs><clipPath id="${id}"><path d="M20 2 L37 8 V22 C37 32.5 29.8 39.2 20 42 C10.2 39.2 3 32.5 3 22 V8 Z"/></clipPath></defs><g clip-path="url(#${id})">${pattern}<rect x="0" y="15" width="40" height="14" fill="rgba(8,12,18,0.72)"/></g><path d="M20 2 L37 8 V22 C37 32.5 29.8 39.2 20 42 C10.2 39.2 3 32.5 3 22 V8 Z" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.6"/><text x="20" y="25" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="800" font-family="Inter,Arial,sans-serif" letter-spacing="0.4">${label}</text></svg>`;
  }

  // Global image fallback handler: jsDelivr CDN -> GitHub Raw -> Transfermarkt PNG -> instant SVG crest!
  global.__kLogoErr = function (img) {
    const list = (img.dataset.fb || '').split('|').filter(Boolean);
    if (list.length > 0) {
      const next = list.shift();
      img.dataset.fb = list.join('|');
      img.src = next;
      return;
    }
    const wrap = img.parentElement;
    if (!wrap) return;
    const cid = img.dataset.cid;
    const sz = parseInt(img.dataset.sz, 10) || 32;
    const meta = cid ? E.getClubMeta(cid) : { short: img.dataset.sh || 'FC', c1: img.dataset.c1 || '#10b981', c2: img.dataset.c2 || '#f8fafc', style: 'shield' };
    wrap.innerHTML = buildSvgFallback(meta, sz);
  };

  function renderCrestSVG(club, size = 32) {
    if (!club) return '';
    const urls = D.resolveClubLogoUrls(club.logoCode, club.tmId);
    if (!urls.length) return buildSvgFallback(club, size);
    const primary = urls[0];
    const fallbacks = urls.slice(1).join('|');
    return `<span class="club-logo-wrap" style="width:${size}px;height:${size}px;">
      <img class="club-logo-img" src="${escapeHtml(primary)}" data-fb="${escapeHtml(fallbacks)}" data-cid="${escapeHtml(club.id || '')}" data-sz="${size}" data-sh="${escapeHtml(club.short || 'FC')}" data-c1="${escapeHtml(club.c1 || '#10b981')}" data-c2="${escapeHtml(club.c2 || '#f8fafc')}" width="${size}" height="${size}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="window.__kLogoErr(this)" />
    </span>`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Small football glyphs drawn in CSS (cards, ball, subs) instead of emoji
  const IC = {
    goal: '<i class="ic ic-ball" title="Gol"></i>',
    assist: '<i class="ic ic-ast" title="Asist">A</i>',
    yellow: '<i class="ic ic-card y" title="Sarı kart"></i>',
    red: '<i class="ic ic-card r" title="Kırmızı kart"></i>',
    sub: '<i class="ic ic-sub" title="Değişiklik"></i>',
    inj: '<i class="ic ic-inj" title="Sakatlık"></i>',
    up: '<i class="ic ic-up"></i>',
    down: '<i class="ic ic-down"></i>',
    whistle: '<i class="ic ic-dot"></i>',
    chance: '<i class="ic ic-chance"></i>'
  };
  function eventIcon(e) {
    switch (e.type) {
      case 'goal': return IC.goal;
      case 'yellow': return IC.yellow;
      case 'red': return IC.red;
      case 'sub': return IC.sub;
      case 'injury': return IC.inj;
      default: return IC.chance;
    }
  }

  function renderFormDots(form5) {
    if (!form5 || !form5.length) return '<span class="tb-muted" style="font-size:11px;">Henüz maç yok</span>';
    return `<span class="form-dots">${form5.map(r => `<span class="f-dot ${r}">${r}</span>`).join('')}</span>`;
  }

  function ratingClass(r) {
    if (r >= 7.8) return 'rating-elite';
    if (r >= 7.0) return 'rating-good';
    if (r >= 6.2) return 'rating-mid';
    return 'rating-low';
  }

  /* -------------------- TOAST & MODAL -------------------- */
  function showToast(msg, type = 'ok') {
    const c = document.getElementById('toast-container');
    const el = document.createElement('div');
    el.className = `toast ${type === 'error' ? 'error' : type === 'warn' ? 'warn' : ''}`;
    el.textContent = msg;
    c.appendChild(el);
    setTimeout(() => { el.remove(); }, 3800);
  }

  function openModal(title, bodyHtml, footerHtml = '', wide = false) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-box').classList.toggle('modal-wide', !!wide);
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    stopLive();
    flushPendingRefresh();
    document.getElementById('modal-box').classList.remove('modal-wide', 'modal-live');
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  /* -------------------- START SCREEN -------------------- */
  function buildContinentOptgroups(items, getLabel, selectedVal) {
    const order = ['Avrupa', 'Güney Amerika', 'Kuzey Amerika', 'Afrika', 'Asya', 'Okyanusya'];
    const grouped = {};
    items.forEach(item => {
      const k = item.continent || 'Diğer';
      if (!grouped[k]) grouped[k] = [];
      grouped[k].push(item);
    });
    return order.filter(c => grouped[c]?.length).map(cont => `
      <optgroup label="${cont}">
        ${grouped[cont].map(it => `<option value="${it.code}" ${it.code === selectedVal ? 'selected' : ''}>${getLabel(it)}</option>`).join('')}
      </optgroup>`).join('');
  }

  function initStartScreen() {
    const natSel = document.getElementById('input-nationality');
    const ctrySel = document.getElementById('input-country');
    const tierSel = document.getElementById('input-tier');
    const clubSel = document.getElementById('input-club');

    // 72 Birth Nations grouped by Continent!
    natSel.innerHTML = buildContinentOptgroups(
      Object.values(D.BIRTH_NATIONS),
      n => `${n.flag} ${n.name}`,
      'TR'
    );

    // 23 Playable League Countries grouped by Continent!
    ctrySel.innerHTML = buildContinentOptgroups(
      Object.values(D.COUNTRIES),
      c => `${D.BIRTH_NATIONS[c.code]?.flag || ''} ${c.name} (${c.tiers.length} Lig)`,
      'TR'
    );

    const refreshPreview = () => {
      const cid = clubSel.value;
      const meta = E.getClubMeta(cid);
      const stars = (meta.realPlayers || []).slice(0, 3).map(p => `${p[0]} (${p[3]})`).join(', ');
      document.getElementById('club-preview-strip').innerHTML = `
        ${renderCrestSVG(meta, 40)}
        <div style="min-width:0;">
          <div style="font-weight:800;font-size:14px;">${escapeHtml(meta.name)} <span class="badge badge-neutral">Güç ${meta.baseStrength}</span></div>
          <div class="tb-muted">${escapeHtml(meta.baseLeagueName)} ${meta.realManager ? `· Hoca: ${escapeHtml(meta.realManager)}` : ''} ${stars ? `· Yıldızlar: ${escapeHtml(stars)}` : ''}</div>
        </div>`;
    };

    const refreshClubs = () => {
      const c = D.COUNTRIES[ctrySel.value];
      const t = c.tiers.find(x => x.tier === parseInt(tierSel.value, 10)) || c.tiers[c.tiers.length - 1];
      clubSel.innerHTML = t.clubs.map(raw => `<option value="${raw[0]}">${escapeHtml(raw[1])} (OVR ${raw[6]})</option>`).join('');
      refreshPreview();
    };

    const refreshTiers = () => {
      const c = D.COUNTRIES[ctrySel.value];
      tierSel.innerHTML = c.tiers.map(t => `<option value="${t.tier}">T${t.tier} · ${escapeHtml(t.name)} (${t.clubs.length} kulüp)</option>`).join('');
      // Default to lowest tier for authentic climb
      tierSel.value = String(c.tiers[c.tiers.length - 1].tier);
      refreshClubs();
    };

    ctrySel.addEventListener('change', refreshTiers);
    tierSel.addEventListener('change', refreshClubs);
    clubSel.addEventListener('change', refreshPreview);

    document.getElementById('input-start-mode').addEventListener('change', (e) => {
      document.getElementById('club-picker-block').classList.toggle('hidden', e.target.value !== 'choose');
      if (e.target.value === 'choose') refreshTiers();
    });

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        CREATE_MODE = btn.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('player-only-fields').classList.toggle('hidden', CREATE_MODE !== 'player');
        document.getElementById('manager-only-fields').classList.toggle('hidden', CREATE_MODE !== 'manager');
      });
    });

    document.getElementById('btn-random-name').addEventListener('click', () => {
      document.getElementById('input-name').value = E.randomPersonName(natSel.value);
    });
    natSel.addEventListener('change', () => {
      document.getElementById('input-name').value = E.randomPersonName(natSel.value);
    });

    document.getElementById('input-name').value = E.randomPersonName('TR');
    refreshTiers();

    document.getElementById('career-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const startMode = document.getElementById('input-start-mode').value;
      const opts = {
        mode: CREATE_MODE,
        name: document.getElementById('input-name').value.trim(),
        nationality: natSel.value,
        position: document.getElementById('input-position').value,
        age: parseInt(document.getElementById('input-age').value, 10),
        managerBg: document.getElementById('input-manager-bg').value,
        managerAge: parseInt(document.getElementById('input-manager-age').value, 10),
        startMode,
        country: startMode === 'choose' ? ctrySel.value : null,
        clubId: startMode === 'choose' ? clubSel.value : null,
        slot: parseInt(document.getElementById('input-slot').value, 10)
      };
      startGame(E.createNewCareer(opts));
    });

    document.getElementById('btn-quick-random').addEventListener('click', () => {
      const natCodes = Object.keys(D.BIRTH_NATIONS);
      const nat = natCodes[Math.floor(Math.random() * natCodes.length)];
      const positions = Object.keys(D.POSITIONS);
      startGame(E.createNewCareer({
        mode: CREATE_MODE,
        name: E.randomPersonName(nat),
        nationality: nat,
        position: positions[Math.floor(Math.random() * positions.length)],
        age: [16, 17, 18, 19][Math.floor(Math.random() * 4)],
        managerBg: ['academy', 'pro_ex', 'tactician'][Math.floor(Math.random() * 3)],
        managerAge: [32, 36, 42][Math.floor(Math.random() * 3)],
        startMode: 'random',
        slot: parseInt(document.getElementById('input-slot').value, 10)
      }));
    });

    document.getElementById('import-json-start').addEventListener('change', handleJsonImport);
    renderStartSlots();
  }

  function renderStartSlots() {
    const container = document.getElementById('start-slots-list');
    const slots = E.listSlots();
    container.innerHTML = slots.map(sl => {
      if (sl.empty) {
        return `<div class="slot-card"><div class="slot-info"><div><div class="slot-title" style="color:var(--text-muted)">Slot ${sl.slot + 1} — Boş</div><div class="slot-meta">Yeni kariyer oluşturarak bu slota kaydedebilirsin.</div></div></div></div>`;
      }
      return `
        <div class="slot-card">
          <div class="slot-info">
            ${renderCrestSVG(sl.club, 36)}
            <div style="min-width:0">
              <div class="slot-title">${escapeHtml(sl.name)} <span class="badge ${sl.mode === 'manager' ? 'badge-manager' : sl.retired ? 'badge-neutral' : 'badge-role'}">${sl.mode === 'manager' ? 'TD' : sl.retired ? 'EMEKLİ' : 'OYN'}</span></div>
              <div class="slot-meta">${escapeHtml(sl.clubName)} · ${escapeHtml(sl.date)} · OVR ${sl.ovr}</div>
            </div>
          </div>
          <div class="slot-actions">
            <button type="button" class="btn-primary btn-sm" data-load-slot="${sl.slot}">Devam Et</button>
            <button type="button" class="btn-danger btn-sm" data-del-slot="${sl.slot}">Sil</button>
          </div>
        </div>`;
    }).join('');

    container.querySelectorAll('[data-load-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const loaded = E.loadSlot(parseInt(btn.dataset.loadSlot, 10));
        if (loaded) startGame(loaded);
      });
    });
    container.querySelectorAll('[data-del-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.delSlot, 10);
        E.deleteSlot(idx);
        renderStartSlots();
        showToast(`Slot ${idx + 1} temizlendi.`);
      });
    });
  }

  function handleJsonImport(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const slot = STATE ? STATE.slot : parseInt(document.getElementById('input-slot')?.value || '0', 10);
        const imported = E.importStateJson(reader.result, slot);
        showToast('Kariyer JSON dosyasından başarıyla yüklendi!');
        closeModal();
        startGame(imported);
      } catch (err) {
        showToast(err.message || 'Dosya okunamadı.', 'error');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function startGame(state) {
    STATE = state;
    const club = E.getCurrentClub(STATE);
    VIEW_COUNTRY = club.country;
    VIEW_TIER = club.tier;
    ACTIVE_TAB = 'story';
    document.getElementById('screen-start').classList.remove('active');
    document.getElementById('screen-game').classList.add('active');
    window.scrollTo(0, 0);
    renderAll();
  }

  /* -------------------- MAIN RENDER -------------------- */
  function renderAll() {
    if (!STATE) return;
    renderTopbar();
    renderNavBadges();
    switchTab(ACTIVE_TAB, false);
    renderOfferDock();
  }

  /* -------------------- OFFER DOCK: small boxes on the side, details on click -------------------- */
  let DOCK_OPEN = true;
  function offerShortType(o) {
    if (o.type === 'manager_job') return 'TD';
    if (o.type === 'renewal') return 'Uzatma';
    if (o.type === 'loan') return 'Kiralık';
    if (o.preContract) return 'Bosman';
    if (o.tag === 'clause') return 'Bedel';
    return 'Transfer';
  }
  function renderOfferDock() {
    const dock = document.getElementById('offer-dock');
    if (!dock || !STATE) return;
    const list = (STATE.offers || []).filter(o => !o.walkedAway);
    if (!list.length) { dock.classList.add('hidden'); dock.innerHTML = ''; return; }
    dock.classList.remove('hidden');
    const fresh = list.filter(o => !o.seen).length;
    dock.innerHTML = `
      <button type="button" class="od-head" id="od-toggle" aria-expanded="${DOCK_OPEN}">
        <span>Teklifler</span><span class="od-count">${list.length}</span>${fresh ? `<span class="od-new">${fresh} yeni</span>` : ''}<span class="od-caret">${DOCK_OPEN ? '▾' : '▸'}</span>
      </button>
      ${DOCK_OPEN ? `<div class="od-list">${list.map(o => {
        const meta = E.getClubMeta(o.clubId);
        const money = o.type === 'manager_job' ? E.formatEuro(o.annualSalary) : `${E.formatEuro(o.annualSalary)}/yıl`;
        return `<button type="button" class="od-item ${o.seen ? '' : 'is-new'} od-${o.type}" data-dock-offer="${o.id}" title="Detayları gör">
          ${renderCrestSVG(meta, 26)}
          <span class="od-txt"><strong>${escapeHtml(o.clubName)}</strong><span>${escapeHtml(offerShortType(o))} · ${money}</span></span>
        </button>`;
      }).join('')}</div>` : ''}`;
    dock.querySelector('#od-toggle').addEventListener('click', () => { DOCK_OPEN = !DOCK_OPEN; renderOfferDock(); });
    dock.querySelectorAll('[data-dock-offer]').forEach(b => b.addEventListener('click', () => openOfferDetail(b.dataset.dockOffer)));
  }
  function openOfferDetail(offerId) {
    const o = (STATE.offers || []).find(x => x.id === offerId);
    if (!o) return;
    if (!o.seen) { o.seen = true; E.saveToSlot(STATE); }
    openModal(`${o.clubName} — Teklif Detayı`, renderOfferCard(o), '<button type="button" class="btn-secondary" id="btn-offer-close">Kapat</button>', true);
    document.getElementById('btn-offer-close').addEventListener('click', () => { closeModal(); renderOfferDock(); });
    const body = document.getElementById('modal-body');
    body.querySelectorAll('[data-accept-offer]').forEach(btn => btn.addEventListener('click', () => {
      if (E.acceptOffer(STATE, btn.dataset.acceptOffer)) {
        closeModal();
        showToast(STATE.player?.preContract ? 'Ön sözleşme imzalandı! Sezon sonunda bedelsiz gideceksin.' : 'Sözleşme imzalandı!');
        renderAll();
      }
    }));
    body.querySelectorAll('[data-negotiate-offer]').forEach(btn => btn.addEventListener('click', () => { closeModal(); openNegotiationModal(btn.dataset.negotiateOffer); }));
    renderOfferDock();
  }

  function calcTotalWealth(state) {
    let assets = 0;
    for (const item of D.INVESTMENTS) assets += (state.finance.investments[item.id] || 0) * item.cost;
    return state.finance.cash + assets;
  }

  function renderTopbar() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const isMgr = s.mode === 'manager';
    const nat = D.BIRTH_NATIONS[s.nationality] || D.BIRTH_NATIONS.TR;

    document.getElementById('topbar-crest').innerHTML = renderCrestSVG(club, 38);
    document.getElementById('tb-flag').textContent = nat.flag;
    document.getElementById('tb-name').textContent = s.name;
    const roleBadge = document.getElementById('tb-role-badge');
    roleBadge.textContent = isMgr ? 'TEKNİK DİREKTÖR' : s.retired ? 'EMEKLİ' : s.player.retirementPlanned ? `${D.POSITIONS[s.player.pos].name} · VEDA SEZONU` : D.POSITIONS[s.player.pos].name;
    roleBadge.className = `badge ${isMgr ? 'badge-manager' : 'badge-role'}`;
    document.getElementById('tb-age').textContent = `${isMgr ? s.manager.age : s.player.age} yaş`;
    document.getElementById('tb-club').textContent = club.name;
    document.getElementById('tb-league').textContent = `${club.leagueName} · ${D.COUNTRIES[club.country].name}`;

    document.getElementById('tb-ovr-label').textContent = isMgr ? 'HOCA' : 'OVR';
    document.getElementById('tb-ovr').textContent = isMgr ? s.manager.rating : s.player.ovr;
    document.getElementById('tb-salary').textContent = E.formatEuro(isMgr ? s.manager.salary : s.player.salary);
    document.getElementById('tb-wealth').textContent = E.formatEuro(calcTotalWealth(s));

    const langSummary = Object.entries(s.languages)
      .filter(([, lvl]) => lvl > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([code, lvl]) => `${code} ${D.LANG_LEVELS[lvl]}`)
      .join(' · ');
    document.getElementById('tb-langs').textContent = langSummary || 'Yok';
    document.getElementById('tb-license').textContent = D.LICENSES[s.licenseLevel]?.name || 'Yok';
    document.getElementById('tb-season').textContent = E.getSeasonLabel(s);
    document.getElementById('tb-date').textContent = E.getDateLabel(s);
    document.getElementById('tab-squad-label').textContent = isMgr ? 'Kadro & Transfer' : 'Kulüp & Teklifler';
  }

  function renderNavBadges() {
    document.getElementById('badge-story').classList.toggle('hidden', !STATE.activeEvent);
    const tb = document.getElementById('badge-talks');
    if (tb && window.KariyerTalks) {
      const n = window.KariyerTalks.pendingCount(STATE);
      tb.textContent = n;
      tb.classList.toggle('hidden', n === 0);
    }
    const squadBadge = document.getElementById('badge-squad');
    const offerCount = STATE.offers.filter(o => !o.walkedAway).length + (STATE.mode === 'manager' ? STATE.manager.pendingBids.length : 0);
    squadBadge.textContent = offerCount;
    squadBadge.classList.toggle('hidden', offerCount === 0);
  }

  function switchTab(tab, updateState = true) {
    if (updateState) ACTIVE_TAB = tab;
    document.querySelectorAll('.nav-tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('active', p.id === `panel-${tab}`));
    if (tab === 'story') renderStoryTab();
    else if (tab === 'leagues') renderLeaguesTab();
    else if (tab === 'profile') renderProfileTab();
    else if (tab === 'life') renderLifeTab();
    else if (tab === 'squad') renderSquadTab();
    else if (tab === 'talks') renderTalksTab();
  }

  /* -------------------- TAB: KULÜP İÇİ (coach, board, captain, agent) -------------------- */
  let TALK_CONTACT = null;
  const TALK_WHO = { coach: 'Hoca', board: 'Yönetim', captain: 'Kaptan', agent: 'Menajer', assistant: 'Yardımcı' };
  function initialsOf(name) {
    return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toLocaleUpperCase('tr-TR');
  }
  function deltaChips(list) {
    return list && list.length ? `<div class="feed-deltas">${list.map(d => `<span class="delta-chip ${d.type}">${escapeHtml(d.label)}</span>`).join('')}</div>` : '';
  }
  function renderTargetsBlock(tg) {
    const rows = [];
    if (tg.personal) {
      const t = tg.personal;
      const val = t.type === 'avg' ? t.cur.toFixed(2) : `${t.cur}/${t.goal}`;
      rows.push(`<div class="target-row ${t.done ? 'done' : ''}"><div class="target-top"><span>Kişisel hedef</span><strong>${val}</strong></div><div class="target-label">${escapeHtml(t.label)}</div><div class="target-bar"><span style="width:${Math.round(t.pct * 100)}%"></span></div></div>`);
    }
    if (tg.club) {
      rows.push(`<div class="target-row ${tg.club.onTrack ? 'done' : 'behind'}"><div class="target-top"><span>Kulüp hedefi</span><strong>${tg.club.rank}. sıra</strong></div><div class="target-label">${escapeHtml(tg.club.label)} · ${tg.club.onTrack ? 'hedefte' : 'gerisinde'}</div></div>`);
    }
    if (tg.promise) rows.push(`<div class="target-row"><div class="target-top"><span>Prim sözü</span></div><div class="target-label">${escapeHtml(tg.promise.label)}</div></div>`);
    if (!rows.length) rows.push('<div class="target-empty">Sezon hedefleri sezon başında hoca ve yönetimle konuşulunca burada görünür.</div>');
    return `<div class="panel targets-card"><div class="panel-header"><h3>Sezon hedefleri</h3></div><div class="targets-body">${rows.join('')}</div></div>`;
  }
  function renderTalkMessage(m, contact) {
    const who = escapeHtml(contact ? contact.name : TALK_WHO[m.from] || '');
    if (m.mine) {
      return `<article class="msg mine">
        <div class="msg-meta">${escapeHtml(m.date || '')}</div>
        <div class="msg-q"><span class="msg-who">Sen</span>${escapeHtml(m.text)}</div>
        <div class="msg-reply"><span class="msg-who">${who}</span>${escapeHtml(m.reply || '')}</div>
        ${deltaChips(m.deltas)}
      </article>`;
    }
    const pending = !m.resolved && m.choices && m.choices.length;
    const chosen = m.answerIdx !== undefined && m.answerIdx !== null && m.choices ? m.choices[m.answerIdx] : null;
    return `<article class="msg ${pending ? 'pending' : ''}" data-msg="${m.id}">
      <div class="msg-meta">${escapeHtml(m.date || '')}${pending ? ' · <span class="msg-flag">Cevap bekliyor</span>' : ''}</div>
      <h4 class="msg-title">${escapeHtml(m.title)}</h4>
      <p class="msg-text"><span class="msg-who">${who}</span>${escapeHtml(m.text)}</p>
      ${deltaChips(m.preDeltas)}
      ${pending ? `<div class="msg-choices">${m.choices.map((c, i) => `<button type="button" class="choice-line" data-answer="${m.id}" data-idx="${i}"><span class="choice-l">${escapeHtml(c.label)}</span>${c.hint ? `<span class="choice-h">${escapeHtml(c.hint)}</span>` : ''}</button>`).join('')}</div><div class="msg-expire">Cevap vermezsen birkaç hafta içinde konu kapanır.</div>`
        : `${chosen ? `<div class="msg-q"><span class="msg-who">Sen</span>${escapeHtml(chosen.label)}${m.expired ? ' <em>(cevapsız kaldı)</em>' : m.auto ? ' <em>(otomatik)</em>' : ''}</div>` : ''}
           ${m.reply ? `<div class="msg-reply"><span class="msg-who">${who}</span>${escapeHtml(m.reply)}</div>` : ''}
           ${deltaChips(m.deltas)}`}
    </article>`;
  }
  function renderTalksTab() {
    const root = document.getElementById('talks-content');
    const K = window.KariyerTalks;
    if (!root) return;
    if (!K) { root.innerHTML = '<div class="panel"><div class="empty-state">Kulüp içi modülü yüklenemedi.</div></div>'; return; }
    K.ensure(STATE);
    const contacts = K.getContacts(STATE);
    if (!TALK_CONTACT || !contacts.some(c => c.id === TALK_CONTACT)) TALK_CONTACT = (contacts.find(c => c.pending) || contacts[0]).id;
    const cur = contacts.find(c => c.id === TALK_CONTACT);
    K.markRead(STATE, TALK_CONTACT);
    const msgs = STATE.inbox.filter(m => m.from === TALK_CONTACT);
    msgs.sort((a, b) => ((!b.resolved && b.choices) ? 1 : 0) - ((!a.resolved && a.choices) ? 1 : 0));
    const topics = K.topicsFor(STATE, TALK_CONTACT);
    root.innerHTML = `
      <div class="talks-layout">
        <aside class="talks-side">
          <div class="panel contacts-card">
            <div class="panel-header"><h3>Kulüp içi</h3><span class="panel-meta">${escapeHtml(E.getDateLabel(STATE))}</span></div>
            <div class="contact-list">
              ${contacts.map(c => `
                <button type="button" class="contact ${c.id === TALK_CONTACT ? 'active' : ''}" data-contact="${c.id}">
                  <span class="contact-av av-${c.id}">${escapeHtml(initialsOf(c.name))}</span>
                  <span class="contact-main">
                    <span class="contact-name">${escapeHtml(c.name)}</span>
                    <span class="contact-role">${escapeHtml(c.role)}</span>
                    ${c.rel !== null && c.rel !== undefined ? `<span class="rel-line"><span class="rel-bar"><span style="width:${Math.round(c.rel)}%"></span></span><span class="rel-text">${escapeHtml(c.relText)}</span></span>` : ''}
                  </span>
                  ${c.pending ? `<span class="contact-badge">${c.pending}</span>` : ''}
                </button>`).join('')}
            </div>
          </div>
          ${renderTargetsBlock(K.getTargets(STATE))}
        </aside>
        <section class="panel talks-thread">
          <div class="thread-head">
            <span class="contact-av lg av-${cur.id}">${escapeHtml(initialsOf(cur.name))}</span>
            <div class="thread-id">
              <div class="thread-name">${escapeHtml(cur.name)}</div>
              <div class="thread-role">${escapeHtml(cur.role)}${cur.rel !== null && cur.rel !== undefined ? ` · ${escapeHtml(cur.relName)}: <strong>${Math.round(cur.rel)}</strong> (${escapeHtml(cur.relText)})` : ''}</div>
            </div>
          </div>
          <div class="topic-row">
            <span class="topic-label">Konu aç</span>
            ${topics.map(t => `<button type="button" class="topic-btn" data-topic="${t.id}" ${t.available ? '' : 'disabled'} title="${t.available ? '' : `${t.cooldownLeft} hafta sonra tekrar konuşabilirsin`}">${escapeHtml(t.label)}${t.available ? '' : ` <small>${t.cooldownLeft} hf</small>`}</button>`).join('')}
          </div>
          <div class="thread-list">
            ${msgs.length ? msgs.map(m => renderTalkMessage(m, cur)).join('') : `<div class="empty-state">${escapeHtml(cur.name)} ile henüz bir konuşman yok. Durumuna göre o sana ulaşacak ya da sen yukarıdan bir konu açabilirsin.</div>`}
          </div>
        </section>
      </div>`;
    root.querySelectorAll('[data-contact]').forEach(b => b.addEventListener('click', () => { TALK_CONTACT = b.dataset.contact; renderTalksTab(); renderNavBadges(); }));
    root.querySelectorAll('[data-topic]').forEach(b => b.addEventListener('click', () => {
      const r = K.askTopic(STATE, TALK_CONTACT, b.dataset.topic);
      if (r.error) showToast(r.error, 'warn');
      renderTopbar(); renderTalksTab(); renderNavBadges();
    }));
    bindTalkAnswers(root, () => { renderTopbar(); renderTalksTab(); renderNavBadges(); });
  }
  function bindTalkAnswers(root, after) {
    root.querySelectorAll('[data-answer]').forEach(b => b.addEventListener('click', () => {
      const r = window.KariyerTalks.answer(STATE, b.dataset.answer, Number(b.dataset.idx));
      if (r.error) showToast(r.error, 'error');
      after();
    }));
  }
  // Center-column card on the matchday screen for the most urgent unanswered conversation
  function renderTalkPrompt() {
    const K = window.KariyerTalks;
    if (!K || !STATE.inbox) return '';
    const pend = STATE.inbox.filter(m => !m.resolved && m.choices && m.choices.length).sort((a, b) => (b.prio || 0) - (a.prio || 0));
    if (!pend.length) return '';
    const m = pend[0];
    const contact = K.getContacts(STATE).find(c => c.id === m.from);
    return `<article class="talk-prompt">
      <div class="talk-prompt-head">
        <span class="contact-av av-${m.from}">${escapeHtml(initialsOf(contact?.name))}</span>
        <div><div class="tp-who">${escapeHtml(contact?.name || '')} <span>${escapeHtml(contact?.role || '')}</span></div><div class="tp-title">${escapeHtml(m.title)}</div></div>
        ${pend.length > 1 ? `<button type="button" class="btn-link" data-jump-tab="talks">+${pend.length - 1} konuşma</button>` : `<button type="button" class="btn-link" data-jump-tab="talks">Kulüp içi</button>`}
      </div>
      <p class="msg-text">${escapeHtml(m.text)}</p>
      ${deltaChips(m.preDeltas)}
      <div class="msg-choices">${m.choices.map((c, i) => `<button type="button" class="choice-line" data-answer="${m.id}" data-idx="${i}"><span class="choice-l">${escapeHtml(c.label)}</span>${c.hint ? `<span class="choice-h">${escapeHtml(c.hint)}</span>` : ''}</button>`).join('')}</div>
    </article>`;
  }
  function announceNewTalks(beforeIds) {
    if (!STATE.inbox) return;
    if (window.KariyerTalks?.quiet && window.KariyerTalks.quiet(STATE)) return; // questions off: no interruptions
    const fresh = STATE.inbox.filter(m => !beforeIds.has(m.id) && !m.mine);
    if (!fresh.length) return;
    const K = window.KariyerTalks;
    const contacts = K ? K.getContacts(STATE) : [];
    const first = fresh[0];
    const c = contacts.find(x => x.id === first.from);
    showToast(`${c ? c.name : TALK_WHO[first.from]}: ${first.title}${fresh.length > 1 ? ` (+${fresh.length - 1})` : ''}`, first.prio >= 3 ? 'warn' : 'ok');
  }
  const inboxIds = () => new Set((STATE.inbox || []).map(m => m.id));

  /* -------------------- TAB 1: WEEK-BY-WEEK MATCHDAY & STORY -------------------- */
  function renderStoryTab() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const decBox = document.getElementById('active-decision-container');

    if (s.activeEvent) {
      const ev = s.activeEvent;
      const tagClass = /Kriz|Disiplin|Sağlık|Deprem/i.test(ev.category) ? 'crisis' : /Transfer|Vitrin/i.test(ev.category) ? 'transfer' : '';
      decBox.innerHTML = `
        <article class="decision-card">
          <div class="decision-banner">
            <span class="decision-tag ${tagClass}">${escapeHtml(ev.category)} · KARAR ANIN</span>
            <span class="pill-subtle">${escapeHtml(E.getDateLabel(s))}</span>
          </div>
          <div class="decision-body">
            <h2>${escapeHtml(ev.title)}</h2>
            <p class="decision-text">${escapeHtml(ev.text)}</p>
            <div class="choices-list">
              ${ev.choices.map(ch => {
                const locked = ch.minCash && s.finance.cash < ch.minCash;
                const riskCls = ch.risk === 'high' ? 'risk-high' : ch.risk === 'med' ? 'risk-med' : 'risk-safe';
                return `
                  <button type="button" class="choice-btn" data-choice-idx="${ch.idx}" ${locked ? 'disabled' : ''}>
                    <div class="choice-main">
                      <span class="choice-title">${escapeHtml(ch.label)}</span>
                      <span class="choice-desc">${escapeHtml(ch.desc)}${locked ? ` (Yetersiz nakit: ${E.formatEuroFull(ch.minCash)})` : ''}</span>
                    </div>
                    ${ch.hint ? `<span class="choice-hint ${riskCls}">${escapeHtml(ch.hint)}</span>` : ''}
                  </button>`;
              }).join('')}
            </div>
          </div>
        </article>`;

      decBox.querySelectorAll('[data-choice-idx]').forEach(btn => {
        btn.addEventListener('click', () => {
          const res = E.resolveEventChoice(STATE, parseInt(btn.dataset.choiceIdx, 10));
          if (res?.error) showToast(res.error, 'error');
          renderAll();
        });
      });
    } else if (s.retired && s.mode === 'player') {
      decBox.innerHTML = renderRetirementScreen(s);
      bindRetirementScreen(decBox);
    } else {
      decBox.innerHTML = renderTalkPrompt() + renderMatchdayHero(s, club);
      bindMatchdayActions(decBox);
      bindTalkAnswers(decBox, () => renderAll());
    }

    renderLastMatchCard();
    renderUpcomingFixturesStrip();

    document.getElementById('feed-count').textContent = `${s.feed.length} kayıt`;
    document.getElementById('story-feed').innerHTML = s.feed.map(item => `
      <div class="feed-item ${item.tone || ''}">
        <div class="feed-head">
          <span class="feed-title">${escapeHtml(item.title)}</span>
          <span class="feed-date">${escapeHtml(item.date)}</span>
        </div>
        <div class="feed-body">${escapeHtml(item.body)}</div>
        ${item.deltas?.length ? `<div class="feed-deltas">${item.deltas.map(d => `<span class="delta-chip ${d.type}">${escapeHtml(d.label)}</span>`).join('')}</div>` : ''}
      </div>`).join('');

    renderSidebarSnapshot();
  }

  function renderRetirementScreen(s) {
    const rt = s.retirement || {};
    const sm = rt.summary || E.getCareerSummary(s);
    const tile = (k, v, sub = '') => `<div class="perf-tile"><span class="pt-v">${v}</span><span class="pt-k">${k}</span>${sub ? `<span class="pt-s">${sub}</span>` : ''}</div>`;
    const tr = sm.trophies;
    const clubs = sm.clubs.map(c => `
      <div class="ret-club">
        ${renderCrestSVG(E.getClubMeta(c.clubId), 26)}
        <div><strong>${escapeHtml(c.name)}</strong><span>${c.from}–${c.to}${c.how === 'loan' ? ' · kiralık' : ''}</span></div>
        <span class="ret-club-st">${c.apps} maç · ${c.goals} G · ${c.assists} A</span>
      </div>`).join('');
    const trophyList = tr.list.length ? tr.list.map(t => `<span class="ret-trophy">${escapeHtml(t.name)} <small>${escapeHtml(t.season)}</small></span>`).join('') : '<span class="tb-muted">Kupa kazanamadın — ama her maç bir hatıra.</span>';
    const awardList = sm.awards.length ? sm.awards.map(a => `<span class="ret-award">${escapeHtml(a.name)} <small>${escapeHtml(a.season)}</small></span>`).join('') : '';
    return `
      <article class="decision-card retirement-card">
        <div class="decision-banner">
          <span class="decision-tag">EMEKLİLİK · KARİYER ÖZETİ</span>
          <span class="pill-subtle">${escapeHtml(rt.season || E.getSeasonLabel(s))} · ${sm.age} yaş</span>
        </div>
        <div class="decision-body">
          <div class="ret-head">
            <div>
              <h2>${escapeHtml(s.name)}</h2>
              <p class="decision-text">${escapeHtml(rt.reasonText || '')} Son kulübün: <strong>${escapeHtml(rt.clubName || '')}</strong>.</p>
            </div>
            <div class="ret-legacy"><span>Kariyer Unvanı</span><strong>${escapeHtml(sm.legacy.title)}</strong><small>${escapeHtml(sm.legacy.desc)}</small></div>
          </div>
          ${sm.legendClub ? `<div class="offer-note">${escapeHtml(sm.legendClub)} seni kulüp efsaneleri arasına yazdı; veda maçında tribünler senin adını haykırdı.</div>` : ''}
          <div class="perf-grid season">
            ${tile('Sezon', sm.seasons)}
            ${tile('Maç', sm.apps, `${Math.round(sm.minutes).toLocaleString('tr-TR')} dk`)}
            ${tile('Gol', sm.goals)}
            ${tile('Asist', sm.assists)}
            ${tile('Ort. Puan', sm.avgRating !== null ? sm.avgRating.toFixed(2) : '—')}
            ${tile('Zirve OVR', sm.peakOvr, `${sm.peakAge} yaşında`)}
            ${tile('Milli Maç', sm.intlCaps, `${sm.intlGoals} gol${sm.u21Caps ? ` · U21: ${sm.u21Caps}` : ''}`)}
            ${tile('Kupa', tr.list.length, `${tr.league} lig · ${tr.cup} kupa · ${tr.euro} Avrupa · ${tr.intl} milli`)}
          </div>
          ${sm.bestSeason ? `<p class="tb-muted ret-best">En iyi sezonun: <strong>${escapeHtml(sm.bestSeason.season)}</strong> · ${escapeHtml(sm.bestSeason.club)} · ${sm.bestSeason.goals} gol, ${sm.bestSeason.assists} asist${typeof sm.bestSeason.avgRating === 'number' ? `, ort. ${sm.bestSeason.avgRating}` : ''}</p>` : ''}
          ${(sm.records || []).length || sm.ballonBest || sm.intlCaptain ? `<div class="ret-trophies">${(sm.records || []).map(r => `<span class="ret-award">${escapeHtml(r.club)} tarihi: ${r.goalsRank ? `golde ${r.goalsRank}.` : ''}${r.goalsRank && r.appsRank ? ' · ' : ''}${r.appsRank ? `maçta ${r.appsRank}.` : ''}</span>`).join('')}${sm.ballonBest ? `<span class="ret-award">Altın Top en iyi: ${sm.ballonBest.rank}. <small>${escapeHtml(sm.ballonBest.season)}</small></span>` : ''}${sm.intlCaptain ? '<span class="ret-award">Milli takım kaptanı</span>' : ''}</div>` : ''}
          ${(sm.milestones || []).length ? `<h3 class="ret-sub">Kilometre Taşları</h3><div class="ret-trophies">${sm.milestones.map(m => `<span class="ret-trophy">${escapeHtml(m.label)} <small>${escapeHtml(m.club)} · ${escapeHtml(m.season)}</small></span>`).join('')}</div>` : ''}
          <h3 class="ret-sub">Kulüpler</h3>
          <div class="ret-clubs">${clubs || '<span class="tb-muted">—</span>'}</div>
          <h3 class="ret-sub">Kupalar &amp; Ödüller</h3>
          <div class="ret-trophies">${trophyList}${awardList}</div>
          <div class="sim-action-bar" style="margin-top:18px;">
            ${sm.age >= 26 ? '<button type="button" class="btn-amber" id="btn-ret-to-manager">Teknik Direktörlüğe Başla</button>' : ''}
            <button type="button" class="btn-secondary" id="btn-ret-menu">Ana Menü · Yeni Kariyer</button>
          </div>
        </div>
      </article>`;
  }

  function bindRetirementScreen(root) {
    root.querySelector('#btn-ret-to-manager')?.addEventListener('click', () => {
      const r = E.transitionToManager(STATE);
      if (r.error) showToast(r.error, 'error'); else showToast('Teknik Direktörlük kariyerin başladı!');
      renderAll();
    });
    root.querySelector('#btn-ret-menu')?.addEventListener('click', () => {
      E.saveToSlot(STATE);
      document.getElementById('screen-game').classList.remove('active');
      document.getElementById('screen-start').classList.add('active');
      renderStartSlots();
    });
  }

  function renderMatchdayHero(s, club) {
    const next = E.getNextMatchInfo(s, 0);
    const cal = E.getWeekCalendar(s.season, s.week);
    const myRank = E.getUserLeagueRank(s);
    const activeOffers = s.offers.filter(o => !o.walkedAway);
    const isSummerEnd = s.week >= E.MAX_WEEK;
    const isInjured = s.mode === 'player' && s.player.injuryWeeksLeft > 0;

    // Summer / End of Season screen
    if (isSummerEnd) {
      const intl = s.competitions.intl;
      return `
        <article class="decision-card">
          <div class="decision-banner">
            <span class="decision-tag ${intl ? 'intl' : 'transfer'}">HAZİRAN · YAZ TRANSFER, TURNUVA &amp; HAYAT MASASI</span>
            <span class="pill-subtle">${escapeHtml(E.getSeasonLabel(s))} Bitti</span>
          </div>
          <div class="decision-body">
            <h2>${s.mode === 'manager' && s.sacked ? 'Yeni Kulüp Seçmelisin!' : 'Yaz Transfer & Yeni Sezon Hazırlığı'}</h2>
            <p class="decision-text">${escapeHtml(E.getSeasonLabel(s))} sezonunu <strong>${club.leagueName}</strong>'de <strong>${myRank}. sırada</strong> tamamladın. Gelen teklifleri değerlendir, pazarlık yap veya yeni sezona geç.</p>
            ${intl ? `<div class="offer-note" style="background:var(--info-soft);color:var(--info);"><strong>${escapeHtml(intl.name)}:</strong> Şampiyon <strong>${escapeHtml(intl.bracket.champion?.name || '—')}</strong> oldu. ${intl.calledUp ? 'Milli formayı giydin!' : 'Turnuva ağacını Dünya Ligleri → Milli Takım sekmesinden incele.'}</div>` : ''}
            ${activeOffers.length ? `<div class="offer-dock-hint">${activeOffers.length} teklif masanda — sağ kenardaki kutucuklara tıklayıp detaylarını inceleyebilirsin.</div>` : ''}
            <div class="sim-action-bar" style="margin-top:16px;">
              <button type="button" class="btn-primary btn-lg" id="btn-play-week">${s.season + 1}/${String(s.season + 2).slice(-2)} Sezonuna Başla →</button>
              <button type="button" class="btn-secondary" data-jump-tab="life">Dil Kursu / Yatırım / Lisans</button>
            </div>
          </div>
        </article>`;
    }

    // Regular Match Week OR Transfer Window Week
    let stageHtml = '';
    if (next && next.opp) {
      const home = E.getClub(s, next.homeId) || E.getClubMeta(next.homeId);
      const away = E.getClub(s, next.awayId) || E.getClubMeta(next.awayId);
      const hRank = E.getClubLeagueRank(s, next.homeId);
      const aRank = E.getClubLeagueRank(s, next.awayId);

      stageHtml = `
        <div class="matchday-stage">
          <div class="matchday-team">
            ${renderCrestSVG(home, 50)}
            <div class="matchday-team-name">${escapeHtml(home.name)}</div>
            <div class="matchday-team-meta">Ev · #${hRank} · Güç ${home.strength || home.baseStrength}</div>
            ${renderFormDots(home.form5)}
          </div>
          <div class="matchday-vs">
            <span class="vs-pill">VS</span>
            ${next.isDerby ? '<span class="badge badge-manager">KRİTİK</span>' : `<span class="md-venue-tag">${next.isHome ? 'İç Saha' : 'Deplasman'}</span>`}
          </div>
          <div class="matchday-team">
            ${renderCrestSVG(away, 50)}
            <div class="matchday-team-name">${escapeHtml(away.name)}</div>
            <div class="matchday-team-meta">Dep · #${aRank} · Güç ${away.strength || away.baseStrength}</div>
            ${renderFormDots(away.form5)}
          </div>
        </div>`;
    } else {
      stageHtml = `
        <div class="matchday-window-box">
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:8px;">
            ${renderCrestSVG(club, 44)}
            <div>
              <h2 style="font-size:16px;">${escapeHtml(next?.compName || cal.label)}</h2>
              <p class="tb-muted">${cal.isTransferWindow ? 'Transfer penceresi açık! Teklifleri değerlendir veya antrenman odağını seçip haftayı ilerlet.' : 'Bu hafta lig maçı yok — takım yenileniyor ve idman yapıyor.'}</p>
            </div>
          </div>
          ${s.mode === 'player' && s.week <= 2 ? `
            <div class="tactic-grid" style="padding:6px 0 0;">
              ${D.TRAINING_FOCUSES.map(f => `
                <button type="button" class="tactic-card ${s.player.trainingFocus === f.id ? 'active' : ''}" data-set-focus="${f.id}">
                  <strong>${escapeHtml(f.name)}</strong>
                  <small>${escapeHtml(f.desc)}</small>
                </button>`).join('')}
            </div>` : ''}
          ${activeOffers.length ? `<div class="offer-dock-hint">${activeOffers.length} teklif masanda — sağ kenardaki kutucuklara tıklayıp detaylarını inceleyebilirsin.</div>` : ''}
        </div>`;
    }

    const playBtnLabel = next && next.opp ? 'Maça çık' : 'Haftayı oyna';

    return `
      <article class="matchday-hero">
        <div class="matchday-top">
          <span class="matchday-comp">${escapeHtml(next?.compName || cal.label)}</span>
          <span class="pill-subtle pill-on-dark">Hafta ${s.week} / ${E.MAX_WEEK} · ${escapeHtml(cal.month)}</span>
        </div>
        ${stageHtml}
        <div class="matchday-controls">
          ${isInjured ? injuryRehabHtml(s) : ''}
          ${s.mode === 'player' && !isInjured && (s.player.suspension || 0) > 0 ? `<div class="injury-banner susp-banner"><strong>Cezalısın:</strong> ${s.player.suspension} maç daha forma giyemeyeceksin.</div>` : ''}
          ${s.mode === 'player' && s.congested ? `<div class="hero-note">Yoğun fikstür haftası: Avrupa maçıyla birlikte iki maç. Hoca rotasyon yapabilir; yorgunluk ve sakatlık riski artar.</div>` : ''}
          ${s.mode === 'player' && s.player.adapt ? `<div class="hero-note">${escapeHtml(D.COUNTRIES[s.player.adapt.country]?.name || '')} uyumu: %${Math.round(s.player.adapt.level)}${s.player.homesick ? ' · sıla hasreti çekiyorsun' : ''}</div>` : ''}
          <div class="controls-inline-wrap">
            ${next && next.opp ? `
              <div class="approach-row">
                <span class="ctrl-lbl">Yaklaşım</span>
                <div class="approach-pills">
                  <button type="button" class="approach-btn ${s.matchApproach === 'attack' ? 'active' : ''}" data-approach="attack">Hücum</button>
                  <button type="button" class="approach-btn ${s.matchApproach === 'balanced' ? 'active' : ''}" data-approach="balanced">Dengeli</button>
                  <button type="button" class="approach-btn ${s.matchApproach === 'control' ? 'active' : ''}" data-approach="control">Kontrollü</button>
                </div>
              </div>` : ''}
            ${s.mode === 'player' && next && next.opp && !isInjured ? (() => {
              const outlook = E.getSelectionOutlook(s);
              const pr = outlook.probs;
              const sc = Math.round(pr.start * 100);
              const outP = Math.round(pr.out * 100);
              const benchP = Math.round((pr.sub + pr.bench) * 100);
              const lbl = outlook.frozen ? 'Planlarda yoksun' : sc >= 75 ? 'İlk 11 kesin gibi' : sc >= 50 ? 'İlk 11 adayı' : sc >= 25 ? 'Rotasyon oyuncusu' : outP >= 50 ? 'Kadro dışı kalabilirsin' : 'Yedek kulübesi';
              const cls = outlook.frozen ? 'badge-danger' : sc >= 75 ? 'badge-role' : sc >= 50 ? 'badge-info' : sc >= 25 ? 'badge-neutral' : 'badge-danger';
              const plan = outlook.plan;
              return `
              <div class="approach-row">
                <span class="ctrl-lbl">Beklenen Rol</span>
                <span class="badge ${cls}" title="Form, hoca güveni, mevkideki sıralaman, yorgunluk ve taktik uyumuna göre">${lbl}</span>
                <span class="sel-probs" title="Bu maç için tahmini ihtimaller"><span class="sp-start">İlk 11 %${sc}</span><span class="sp-bench">Kulübe %${benchP}</span><span class="sp-out">Kadro dışı %${outP}</span></span>
                ${outlook.rival ? `<span class="tb-muted sel-rival" title="İlk 11'de yerini almak/korumak için geçmen gereken takım arkadaşın">Rakip: ${escapeHtml(outlook.rival.name)} (${outlook.rival.ovr}) · Mevkide ${outlook.depth}. tercih</span>` : ''}
              </div>
              ${plan ? `<div class="approach-row">
                <span class="ctrl-lbl">Hocanın Planı</span>
                <span class="badge ${plan.natural ? 'badge-neutral' : 'badge-manager'}">${escapeHtml(D.POSITIONS[plan.pos].name)}${plan.natural ? '' : ` · ${escapeHtml(E.famLevel(plan.fam))}`}</span>
                ${plan.role ? `<span class="tb-muted">Rol: ${escapeHtml(plan.role.name)}</span>` : ''}
              </div>` : ''}
              ${outlook.reasons.length ? `<div class="sel-reasons">${outlook.reasons.map(r => `<span class="sel-chip ${r.val > 0 ? 'pos' : 'neg'}">${r.val > 0 ? '▲' : '▼'} ${escapeHtml(r.label)}</span>`).join('')}</div>` : ''}`;
            })() : ''}
            ${s.mode === 'player' ? `
              <div class="approach-row">
                <span class="ctrl-lbl">İdman</span>
                <div class="approach-pills">
                  ${D.TRAINING_INTENSITIES.map(ti => `<button type="button" class="approach-btn ${(s.player.trainingIntensity || 'normal') === ti.id ? 'active' : ''}" data-intensity="${ti.id}" title="${escapeHtml(ti.desc)}">${escapeHtml(ti.name.replace(' İdman', '').replace(' Tempo', ''))}</button>`).join('')}
                </div>
              </div>` : ''}
          </div>
          <div class="sim-action-bar">
            <button type="button" class="btn-primary" id="btn-play-week">${playBtnLabel}</button>
            <button type="button" class="btn-secondary btn-sm" id="btn-sim-4w">4 Hafta Geç</button>
            <button type="button" class="btn-ghost btn-sm" id="btn-sim-window">Döneme Atla</button>
            ${next && next.opp ? `<button type="button" class="btn-ghost btn-sm ${s.liveMatch === false ? '' : 'is-on'}" id="btn-toggle-live" title="Maça Çık dediğinde maçı dakika dakika canlı izle">Canlı: ${s.liveMatch === false ? 'Kapalı' : 'Açık'}</button>` : ''}
            ${s.mode === 'player' ? `<button type="button" class="btn-ghost btn-sm" data-jump-tab="profile">Antrenman · FM Kartım</button>` : ''}
          </div>
        </div>
      </article>`;
  }

  function bindMatchdayActions(root) {
    root.querySelectorAll('[data-set-focus]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.player.trainingFocus = btn.dataset.setFocus;
        E.saveToSlot(STATE);
        renderStoryTab();
      });
    });
    root.querySelectorAll('[data-intensity]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.player.trainingIntensity = btn.dataset.intensity;
        E.saveToSlot(STATE);
        renderStoryTab();
      });
    });
    root.querySelectorAll('[data-approach]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.matchApproach = btn.dataset.approach;
        E.saveToSlot(STATE);
        renderStoryTab();
      });
    });
    root.querySelector('#btn-play-week')?.addEventListener('click', () => {
      const before = inboxIds();
      const res = E.advanceWeek(STATE);
      const refresh = () => { renderAll(); announceNewTalks(before); };
      if (res?.match && STATE.lastMatch?.detail && STATE.liveMatch !== false) {
        // Arka plan (puan tablosu, haberler, üst bant) maç bitene kadar eski haliyle kalır: spoiler yok.
        PENDING_REFRESH = refresh;
        openLiveMatch(STATE.lastMatch);
      } else refresh();
    });
    root.querySelector('#btn-toggle-live')?.addEventListener('click', () => {
      STATE.liveMatch = STATE.liveMatch === false;
      E.saveToSlot(STATE);
      renderStoryTab();
    });
    root.querySelector('#btn-sim-4w')?.addEventListener('click', () => {
      const before = inboxIds();
      const res = E.quickSimWeeks(STATE, 4, false);
      if (res.reason === 'talk') showToast(`${res.simulated} hafta geçildi — kulüpten biri seninle konuşmak istiyor.`, 'warn');
      else if (res.reason === 'event') showToast(`${res.simulated} hafta geçildi — Yeni bir karar anı seni bekliyor!`, 'warn');
      else if (res.reason === 'winter_window') showToast('Ocak Devre Arası Transfer Penceresi açıldı!');
      else if (res.reason === 'summer_window') showToast('Sezon tamamlandı! Yaz Transfer & Turnuva dönemi.');
      else if (res.reason === 'injury') showToast('Sakatlık yaşandığı için hızlı ilerleme durduruldu!', 'error');
      else announceNewTalks(before);
      renderAll();
    });
    root.querySelector('#btn-sim-window')?.addEventListener('click', () => {
      const weeksLeft = STATE.week < 23 ? (23 - STATE.week) : (E.MAX_WEEK - STATE.week);
      const before = inboxIds();
      const res = E.quickSimWeeks(STATE, Math.max(1, weeksLeft), true);
      if (res.reason === 'talk') showToast(`${res.simulated} hafta geçildi — kulüpten biri seninle konuşmak istiyor.`, 'warn');
      else if (res.reason === 'event') showToast(`${res.simulated} hafta geçildi — Kritik bir olay çıktığı için durdu.`, 'warn');
      else if (res.reason === 'winter_window') showToast('Ocak Devre Arasına ulaşıldı!');
      else if (res.reason === 'summer_window') showToast('Sezon Sonuna ulaşıldı!');
      else announceNewTalks(before);
      renderAll();
    });
    root.querySelectorAll('[data-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });
    bindOfferButtons(root);
  }

  function renderLastMatchCard() {
    const box = document.getElementById('last-match-container');
    const lm = STATE.lastMatch;
    if (!lm) { box.innerHTML = ''; return; }

    const home = E.getClubMeta(lm.homeId);
    const away = E.getClubMeta(lm.awayId);
    const homeEvents = (lm.events || []).filter(e => e.side === 'home');
    const awayEvents = (lm.events || []).filter(e => e.side === 'away');
    const hasGoals = homeEvents.length > 0 || awayEvents.length > 0;
    const d = lm.detail;

    const renderGoalList = (list, side) => {
      if (!list.length) return '<div class="sb-goal-empty">—</div>';
      return list.map(e => {
        const isMe = e.user === 'goal' || e.user === 'assist' || String(e.text || '').includes('★');
        if (side === 'away') {
          return `<div class="sb-goal-row away ${isMe ? 'is-user' : ''}"><span class="sb-goal-name">${escapeHtml(e.text)}</span><span class="sb-goal-ball">${IC.goal}</span><span class="sb-goal-min">${e.min}'</span></div>`;
        }
        return `<div class="sb-goal-row home ${isMe ? 'is-user' : ''}"><span class="sb-goal-min">${e.min}'</span><span class="sb-goal-ball">${IC.goal}</span><span class="sb-goal-name">${escapeHtml(e.text)}</span></div>`;
      }).join('');
    };

    const roleChip = !lm.isManager && lm.played && lm.roleText
      ? `<span class="badge ${lm.role === 'sub' ? 'badge-info' : 'badge-neutral'}">${lm.role === 'sub' ? '' : ''} ${escapeHtml(lm.roleText)}</span>` : '';

    box.innerHTML = `
      <div class="scoreboard-card">
        <div class="panel-header sb-card-head">
          <h3>Son Maç · ${escapeHtml(lm.compName)}</h3>
          <span class="panel-meta">${d ? `İY ${d.ht[0]}-${d.ht[1]} · ` : ''}Hafta ${lm.week}</span>
        </div>
        <div class="scoreboard-main">
          <div class="sb-team">${renderCrestSVG(home, 28)}<span>${escapeHtml(home.name)}</span></div>
          <div class="sb-score">${lm.hg} – ${lm.ag}</div>
          <div class="sb-team away"><span>${escapeHtml(away.name)}</span>${renderCrestSVG(away, 28)}</div>
        </div>
        ${hasGoals ? `
          <div class="sb-goals-split">
            <div class="sb-goals-col home">${renderGoalList(homeEvents, 'home')}</div>
            <div class="sb-goals-divider" aria-hidden="true"></div>
            <div class="sb-goals-col away">${renderGoalList(awayEvents, 'away')}</div>
          </div>` : '<div class="sb-timeline-empty">Golsüz ve taktiksel bir 90 dakika.</div>'}
        <div class="sb-player-bar sb-player-bar-flex">
          <div class="sb-pb-main">
          ${lm.isManager
            ? `<span><strong>TD Sonucu:</strong> <span class="badge ${lm.resultText === 'GALİBİYET' ? 'badge-role' : lm.resultText === 'MAĞLUBİYET' ? 'badge-danger' : 'badge-neutral'}">${lm.resultText}</span></span><span class="tb-muted">Yönetim Güveni: %${STATE.manager.boardTrust}</span>`
            : lm.played
              ? `<span style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong>Performansın:</strong>
                  <span class="rating-pill ${ratingClass(lm.rating)}">${lm.rating}</span>
                  ${roleChip}
                  <span>${IC.goal} ${lm.pGoals} · ${IC.assist} ${lm.pAssists}</span>
                  ${lm.motm ? '<span class="badge badge-manager">MAÇIN ADAMI</span>' : ''}
                  ${lm.red ? `<span class="badge badge-danger">${IC.red} Kırmızı</span>` : lm.yellow ? `<span class="badge badge-neutral">${IC.yellow}</span>` : ''}
                  ${lm.injury ? `<span class="badge badge-danger">${escapeHtml(lm.injury)}</span>` : ''}
                </span>`
              : `<span class="tb-muted"><strong>${escapeHtml(lm.reason)}:</strong> ${escapeHtml(lm.note || '')}</span>`}
          </div>
          ${d ? `
            <div class="sb-pb-actions">
              <button type="button" class="btn-ghost btn-sm" id="btn-lm-replay" title="Maçı canlı tekrar izle">İzle</button>
              <button type="button" class="btn-secondary btn-sm" id="btn-lm-report">Maç Raporu</button>
            </div>` : ''}
        </div>
      </div>`;

    box.querySelector('#btn-lm-report')?.addEventListener('click', () => openMatchReport(STATE.lastMatch, 'ozet'));
    box.querySelector('#btn-lm-replay')?.addEventListener('click', () => openLiveMatch(STATE.lastMatch));
  }

  /* ==========================================================================
     V5 LIVE MATCH SCREEN (minute-by-minute) & DETAILED MATCH REPORT
     ========================================================================== */
  let LIVE = null;
  const LIVE_SPEEDS = { 1: 420, 2: 190, 4: 70 };

  function stopLive() {
    if (LIVE?.timer) clearInterval(LIVE.timer);
    LIVE = null;
  }

  // Canlı maç sürerken ertelenen arka plan güncellemesi (maç sonu düdüğünde ya da pencere kapanınca çalışır)
  let PENDING_REFRESH = null;
  function flushPendingRefresh() {
    const f = PENDING_REFRESH;
    PENDING_REFRESH = null;
    if (f) f();
  }

  function evPlayerHtml(name, isUser) {
    return isUser ? `<strong class="ev-me">${escapeHtml(name)}</strong>` : `<strong>${escapeHtml(name)}</strong>`;
  }

  function describeMatchEvent(e) {
    const me = e.user === 'self';
    switch (e.type) {
      case 'goal': {
        const scorer = evPlayerHtml(e.player, e.user === 'goal');
        const ast = e.assist ? ` <span class="ev-sub">Asist: ${e.user === 'assist' ? `<strong class="ev-me">${escapeHtml(e.assist)}</strong>` : escapeHtml(e.assist)}</span>` : '';
        const lead = e.user === 'goal' ? 'GOOOL! Ağları sen sarstın!' : e.user === 'assist' ? 'GOL! Senin asistinle!' : 'GOL!';
        return `<span class="ev-goal-tag">${lead}</span> ${scorer}${e.pen ? ' (Penaltı)' : ''}${ast} <span class="ev-score">${e.score}</span>`;
      }
      case 'yellow': return me ? `<strong class="ev-me">Sarı kart gördün.</strong>` : `Sarı kart: ${evPlayerHtml(e.player)}`;
      case 'red': return me ? `<strong class="ev-me">Kırmızı kart! Oyundan atıldın.</strong>` : `Kırmızı kart! ${evPlayerHtml(e.player)} oyundan atıldı.`;
      case 'sub':
        if (e.user === 'on') return `<strong class="ev-me">OYUNA GİRDİN!</strong> <span class="ev-sub">${IC.up} Sen · ${IC.down} ${escapeHtml(e.off)}</span>`;
        if (e.user === 'off') return `<strong class="ev-me">Oyundan çıktın${e.reason === 'injury' ? ' (sakatlık)' : ''}.</strong> <span class="ev-sub">${IC.up} ${escapeHtml(e.on)} · ${IC.down} Sen</span>`;
        return `Oyuncu değişikliği <span class="ev-sub"><span class="ev-in">${IC.up} ${escapeHtml(e.on)}</span> · <span class="ev-out">${IC.down} ${escapeHtml(e.off)}</span>${e.reason === 'injury' ? ' (sakatlık)' : ''}</span>`;
      case 'injury': return me ? `<strong class="ev-me">Sakatlandın!</strong> <span class="ev-sub">${escapeHtml(e.note || '')}</span>` : `${evPlayerHtml(e.player)} sakatlandı, devam edemiyor.`;
      case 'save': return me ? `<strong class="ev-me">Senin şutun</strong> — kaleci ${escapeHtml(e.keeper || '')} son anda kurtardı!` : `${evPlayerHtml(e.player)} vurdu, kaleci ${escapeHtml(e.keeper || '')} kurtarıyor!`;
      case 'post': return me ? `<strong class="ev-me">DİREK!</strong> Senin vuruşun direkten döndü!` : `DİREK! ${evPlayerHtml(e.player)} vurdu, top direkten döndü.`;
      case 'miss': return me ? `<strong class="ev-me">Net fırsat kaçtı!</strong> Vuruşun auta gitti.` : `${evPlayerHtml(e.player)} net pozisyonda topu dışarı gönderdi.`;
      case 'block': return me ? `<strong class="ev-me">Şutun</strong> savunmadan döndü.` : `${evPlayerHtml(e.player)} şut çekti, savunma blok yaptı.`;
      default: return escapeHtml(e.text || '');
    }
  }

  const KEY_EVENT_TYPES = ['goal', 'yellow', 'red', 'sub', 'injury'];

  function userPlayerOf(lm) {
    const d = lm.detail;
    if (!d || !d.userSide) return null;
    return d.teams[d.userSide].find(x => x.isUser) || null;
  }

  /* Live match rating: starts at 6.0 when you step on the pitch, moves with your own actions and the
     score while you are on, and lands exactly on the final match rating at full time. */
  function renderLanguageCourseCard(s) {
    const c = s.life && s.life.course;
    if (!c) return '';
    const l = D.LANGUAGES[c.lang] || { name: c.lang };
    const pct = Math.round((c.done / c.weeks) * 100);
    const left = c.weeks - c.done;
    const segs = Array.from({ length: c.weeks }, (_, i) => `<span class="lc-seg ${i < c.done ? 'done' : i === c.done ? 'now' : ''}"><em>${i + 1}</em></span>`).join('');
    return `
      <div class="lang-course">
        <div class="lc-head">
          <div><span class="lc-k">Devam eden kurs</span><strong class="lc-title">${escapeHtml(l.name)} · ${D.LANG_LEVELS[c.from]} → ${D.LANG_LEVELS[c.to]}</strong></div>
          <div class="lc-pct">%${pct}</div>
        </div>
        <div class="lc-bar"><div class="lc-fill" style="width:${pct}%"></div></div>
        <div class="lc-segs">${segs}</div>
        <div class="lc-foot">${c.done}/${c.weeks} hafta tamamlandı · ${left === 1 ? 'Son hafta!' : `${left} hafta kaldı`} · Her oynanan hafta kurs ilerler</div>
      </div>`;
  }

  function liveRatingAt(lm, t, finished) {
    if (lm.isManager || STATE.mode === 'manager' || typeof lm.rating !== 'number') return null;
    const d = lm.detail;
    const u = userPlayerOf(lm);
    if (!d || !u || u.on === null || t < u.on || (t === 0 && !finished && LIVE && LIVE.phase === 'pre')) return null;
    if (finished) return lm.rating;
    const end = u.off ?? 90;
    const side = d.userSide;
    const rawUntil = (lim) => {
      let r = 6.0;
      for (const e of d.events) {
        if (e.min < u.on || e.min > lim) continue;
        if (e.type === 'goal') {
          if (e.user === 'goal') r += 1.0;
          else if (e.user === 'assist') r += 0.7;
          else r += e.side === side ? 0.1 : -0.18;
        } else if (e.user === 'self') {
          if (e.type === 'yellow') r -= 0.3;
          else if (e.type === 'red') r -= 1.2;
          else if (e.type === 'save' || e.type === 'post') r += 0.12;
          else if (e.type === 'block') r += 0.05;
          else if (e.type === 'miss') r -= 0.15;
        } else if (e.type === 'save' && u.name && e.keeper === u.name) r += 0.25;
      }
      return r;
    };
    const total = Math.max(1, end - u.on);
    const prog = Math.min(1, Math.max(0, (Math.min(t, end) - u.on) / total));
    const v = rawUntil(Math.min(t, end)) + (lm.rating - rawUntil(end)) * prog;
    return Math.round(Math.min(10, Math.max(3, v)) * 10) / 10;
  }

  function renderLiveRating(lm, t, finished) {
    const box = document.getElementById('lv-rate');
    if (!box) return;
    const r = liveRatingAt(lm, t, finished);
    if (r === null) { box.innerHTML = ''; box.classList.add('is-empty'); if (LIVE) LIVE.lastRate = null; return; }
    box.classList.remove('is-empty');
    const prev = LIVE ? LIVE.lastRate : null;
    const trend = prev === null || prev === undefined ? '' : r > prev ? 'up' : r < prev ? 'down' : '';
    const arrow = trend === 'up' ? '▲' : trend === 'down' ? '▼' : '';
    box.innerHTML = `<span class="lv-rate-k">${finished ? 'Maç Puanın' : 'Anlık Puan'}</span><span class="rating-pill lv-rate-v ${ratingClass(r)}">${r.toFixed(1)}</span><span class="lv-rate-tr ${trend}">${arrow}</span>`;
    if (trend) { box.classList.remove('flash-up', 'flash-down'); void box.offsetWidth; box.classList.add(trend === 'up' ? 'flash-up' : 'flash-down'); }
    if (LIVE) LIVE.lastRate = r;
  }

  function liveUserStatus(lm, t, finished) {
    if (lm.isManager || STATE.mode === 'manager') {
      return `<strong>Teknik alandasın</strong> · Taktik: ${escapeHtml(E.getTactic(STATE.manager.tacticId).name)}`;
    }
    const d = lm.detail;
    if (d.userRole === 'injured') return `<strong>Sakatsın</strong> — maçı tribünden izliyorsun.`;
    if (d.userRole === 'squad_out') return `<strong>Maç kadrosunda yoksun</strong> — maçı tribünden izliyorsun.`;
    if (d.userRole === 'suspended') return `<strong>Cezalısın</strong> — maçı tribünden izliyorsun.`;
    const u = userPlayerOf(lm);
    if (!u || u.on === null) {
      return finished
        ? `<strong>Oyuna giremedin.</strong> 90 dakikayı kulübede geçirdin.`
        : t >= 60 ? `<strong>Kulübedesin</strong> — ısınıyorsun, hocanın işaretini bekliyorsun...` : `<strong>Yedek kulübesindesin.</strong>`;
    }
    if (t < u.on || (t === 0 && u.on === 0 && !finished)) {
      if (u.on === 0) return `<strong>İlk 11'desin!</strong> Başlama vuruşu bekleniyor.`;
      const left = u.on - t;
      return left <= 10
        ? `<strong>Isınma vakti!</strong> Hoca seni çağırdı, kenarda formanı giyiyorsun...`
        : `<strong>Yedek kulübesindesin</strong> — ${t >= 46 ? 'ikinci yarıda şans bekliyorsun.' : 'ilk yarıyı kenardan izliyorsun.'}`;
    }
    const end = u.off ?? 90;
    const curMin = Math.min(t, end) - u.on;
    const gSoFar = d.events.filter(e => e.type === 'goal' && e.min <= t && e.user === 'goal').length;
    const aSoFar = d.events.filter(e => e.type === 'goal' && e.min <= t && e.user === 'assist').length;
    const contrib = `${gSoFar ? ` · ${IC.goal} ${gSoFar}` : ''}${aSoFar ? ` · ${IC.assist} ${aSoFar}` : ''}`;
    if (u.off !== null && t >= u.off) {
      const why = u.offReason === 'red' ? 'kırmızı kartla oyundan atıldın' : u.offReason === 'injury' ? 'sakatlanıp oyundan çıktın' : 'oyundan alındın';
      return `<strong>${u.off}' ${why}.</strong> ${end - u.on} dakika oynadın${contrib}`;
    }
    if (finished) return `<strong>Maçı tamamladın</strong> · ${u.starter ? 'İlk 11 · 90 dk' : `${u.on}' oyuna girdin · ${90 - u.on} dk`}${contrib}`;
    return `<strong>Sahadasın</strong> · ${u.starter ? 'İlk 11' : `${u.on}' oyuna girdin`} · ${curMin} dk${contrib}`;
  }

  function renderStatCompareRows(d, frac = 1, isLive = false) {
    const h = d.stats.home, a = d.stats.away;
    const at = (v) => Math.round(v * frac);
    const evCount = (type, side) => d.events.filter(e => e.type === type && e.side === side && (!isLive || e.min <= LIVE.t)).length;
    const goalsH = isLive ? d.events.filter(e => e.type === 'goal' && e.side === 'home' && e.min <= LIVE.t).length : null;
    const goalsA = isLive ? d.events.filter(e => e.type === 'goal' && e.side === 'away' && e.min <= LIVE.t).length : null;
    const shotsH = isLive ? Math.max(goalsH, at(h.shots)) : h.shots;
    const shotsA = isLive ? Math.max(goalsA, at(a.shots)) : a.shots;
    const rows = [
      ['Topla Oynama', h.poss, a.poss, '%'],
      ['Gol Beklentisi (xG)', isLive ? Number((h.xg * frac).toFixed(2)) : h.xg, isLive ? Number((a.xg * frac).toFixed(2)) : a.xg, ''],
      ['Toplam Şut', shotsH, shotsA, ''],
      ['İsabetli Şut', isLive ? Math.max(goalsH, at(h.onTarget)) : h.onTarget, isLive ? Math.max(goalsA, at(a.onTarget)) : a.onTarget, ''],
      ['Net Gol Fırsatı', isLive ? Math.max(goalsH, at(h.bigChances)) : h.bigChances, isLive ? Math.max(goalsA, at(a.bigChances)) : a.bigChances, ''],
      ['Pas', at(h.passes), at(a.passes), ''],
      ['Pas İsabeti', h.passAcc, a.passAcc, '%'],
      ['Korner', at(h.corners), at(a.corners), ''],
      ['Kaleci Kurtarışı', at(h.saves), at(a.saves), ''],
      ['Top Kapma', at(h.tackles), at(a.tackles), ''],
      ['Faul', at(h.fouls), at(a.fouls), ''],
      ['Ofsayt', at(h.offsides), at(a.offsides), ''],
      ['Sarı Kart', evCount('yellow', 'home'), evCount('yellow', 'away'), ''],
      ['Kırmızı Kart', evCount('red', 'home'), evCount('red', 'away'), '']
    ];
    const userSide = d.userSide || (STATE.clubId === STATE.lastMatch?.homeId ? 'home' : 'away');
    return rows.map(([label, hv, av, unit]) => {
      const tot = (Number(hv) || 0) + (Number(av) || 0);
      const hp = tot ? (hv / tot) * 100 : 50;
      return `
        <div class="ms-row">
          <div class="ms-vals"><span class="${hv > av ? 'lead' : ''}">${hv}${unit}</span><span class="ms-label">${label}</span><span class="${av > hv ? 'lead' : ''}">${av}${unit}</span></div>
          <div class="ms-bar"><div class="ms-h ${userSide === 'home' ? 'me' : ''}" style="width:${hp}%"></div><div class="ms-a ${userSide === 'away' ? 'me' : ''}" style="width:${100 - hp}%"></div></div>
        </div>`;
    }).join('');
  }

  function openLiveMatch(lm) {
    if (!lm?.detail) return;
    stopLive();
    const d = lm.detail;
    const home = E.getClubMeta(lm.homeId);
    const away = E.getClubMeta(lm.awayId);
    LIVE = { lm, t: 0, timer: null, phase: 'pre', speed: STATE.liveSpeed || 2, shown: 0 };

    const body = `
      <div class="lv">
        <div class="lv-board">
          <div class="lv-team">${renderCrestSVG(home, 40)}<span>${escapeHtml(home.name)}</span></div>
          <div class="lv-center">
            <div class="lv-score" id="lv-score">0 – 0</div>
            <div class="lv-clock"><span class="lv-dot"></span><span id="lv-clock">0'</span> <span id="lv-phase" class="lv-phase">Başlama Vuruşu</span></div>
          </div>
          <div class="lv-team away"><span>${escapeHtml(away.name)}</span>${renderCrestSVG(away, 40)}</div>
        </div>
        <div class="lv-progress"><div class="lv-progress-fill" id="lv-bar"></div><span class="lv-ht-mark" title="Devre Arası"></span>${(() => {
          const u = userPlayerOf(lm);
          if (!u || u.on === null) return '';
          const end = u.off ?? 90;
          return `<span class="lv-user-span" style="left:${(u.on / 90) * 100}%;width:${((end - u.on) / 90) * 100}%" title="Sahada olduğun dakikalar"></span>`;
        })()}</div>
        <div class="lv-user-row"><div class="lv-user" id="lv-user"></div><div class="lv-rate is-empty" id="lv-rate"></div></div>
        <div class="lv-grid">
          <div class="lv-feed" id="lv-feed">
            <div class="lv-ev lv-ev-info"><span class="lv-ev-min">0'</span><span class="lv-ev-ic"></span><span class="lv-ev-tx">${escapeHtml(lm.compName)} — Hakem düdüğü çaldı, maç başlıyor!</span></div>
          </div>
          <div class="lv-stats">
            <div class="lv-stats-head">Canlı İstatistik</div>
            <div id="lv-stats"></div>
          </div>
        </div>
      </div>`;
    const footer = `
      <div class="lv-footer">
        <div class="lv-speed">
          ${[1, 2, 4].map(sp => `<button type="button" class="approach-btn ${LIVE.speed === sp ? 'active' : ''}" data-lv-speed="${sp}">×${sp}</button>`).join('')}
        </div>
        <div class="lv-footer-actions">
          <button type="button" class="btn-ghost btn-sm" id="lv-skip">Sonuca Atla</button>
          <button type="button" class="btn-primary btn-sm" id="lv-main">Başlat</button>
        </div>
      </div>`;
    openModal(`Canlı Maç · ${lm.compName}`, body, footer, true);
    document.getElementById('modal-box').classList.add('modal-live');

    const updateFooter = () => {
      const btn = document.getElementById('lv-main');
      if (!btn) return;
      if (LIVE.phase === 'pre') btn.textContent = 'Başlat';
      else if (LIVE.phase === 'HT') btn.textContent = 'İkinci Yarıyı Başlat';
      else if (LIVE.phase === 'FT') btn.textContent = 'Maç Raporu';
      else btn.textContent = 'Duraklat';
      const skip = document.getElementById('lv-skip');
      if (skip) skip.style.display = LIVE.phase === 'FT' ? 'none' : '';
    };

    const pushFeed = (html, cls = '') => {
      const feed = document.getElementById('lv-feed');
      if (!feed) return;
      feed.insertAdjacentHTML('afterbegin', html.replace('class="lv-ev', `class="lv-ev ${cls}`));
    };

    const renderFrame = () => {
      if (!LIVE) return;
      const t = LIVE.t;
      const fin = LIVE.phase === 'FT';
      const gh = d.events.filter(e => e.type === 'goal' && e.side === 'home' && e.min <= t).length;
      const ga = d.events.filter(e => e.type === 'goal' && e.side === 'away' && e.min <= t).length;
      const sc = document.getElementById('lv-score');
      if (!sc) { stopLive(); return; }
      sc.textContent = `${gh} – ${ga}`;
      document.getElementById('lv-clock').textContent = `${t}'`;
      document.getElementById('lv-phase').textContent = LIVE.phase === 'pre' ? 'Başlama Vuruşu' : LIVE.phase === '1H' ? '1. Yarı' : LIVE.phase === 'HT' ? 'Devre Arası' : LIVE.phase === '2H' ? '2. Yarı' : 'Maç Sonu';
      document.getElementById('lv-bar').style.width = `${(t / 90) * 100}%`;
      document.getElementById('lv-user').innerHTML = liveUserStatus(lm, t, fin);
      renderLiveRating(lm, t, fin);
      document.getElementById('lv-stats').innerHTML = renderStatCompareRows(d, Math.max(0.02, t / 90), true);

      // Stream new events
      const due = d.events.filter(e => e.min <= t);
      while (LIVE.shown < due.length) {
        const e = due[LIVE.shown++];
        const isKey = KEY_EVENT_TYPES.includes(e.type);
        const isMe = !!e.user;
        pushFeed(`<div class="lv-ev side-${e.side} ${e.type === 'goal' ? 'is-goal' : ''} ${isMe ? 'is-me' : ''} ${isKey ? '' : 'is-minor'}"><span class="lv-ev-min">${e.min}'</span><span class="lv-ev-ic">${eventIcon(e)}</span><span class="lv-ev-tx"><span class="lv-ev-team">${escapeHtml(e.side === 'home' ? home.short || home.name : away.short || away.name)}</span> ${describeMatchEvent(e)}</span></div>`, 'lv-new');
        if (e.type === 'goal') {
          sc.classList.remove('flash'); void sc.offsetWidth; sc.classList.add('flash');
        }
      }
    };

    const tick = () => {
      if (!LIVE) return;
      LIVE.t++;
      if (LIVE.t >= 45 && LIVE.phase === '1H') {
        LIVE.t = 45;
        LIVE.phase = 'HT';
        clearInterval(LIVE.timer); LIVE.timer = null;
        renderFrame();
        const u = userPlayerOf(lm);
        let note = '';
        if (STATE.mode === 'player' && d.userRole !== 'injured' && d.userRole !== 'squad_out' && d.userRole !== 'suspended') {
          if (u && u.on !== null && u.on >= 46 && u.on <= 60) note = ' Hoca soyunma odasında sana döndü: “İkinci yarıya hazır ol!”';
          else if (u && u.on === 0 && (u.off === null || u.off > 45)) note = ' Soyunma odasında taktik konuşması yapılıyor.';
        }
        pushFeed(`<div class="lv-ev lv-ev-ht"><span class="lv-ev-min">İY</span><span class="lv-ev-ic"></span><span class="lv-ev-tx"><strong>DEVRE ARASI: ${d.ht[0]} – ${d.ht[1]}</strong>${note}</span></div>`);
        updateFooter();
        return;
      }
      if (LIVE.t >= 90) {
        LIVE.t = 90;
        LIVE.phase = 'FT';
        clearInterval(LIVE.timer); LIVE.timer = null;
        renderFrame();
        const motm = d.motm ? ` · Maçın Adamı: ${d.motm.isUser ? `<strong class="ev-me">${escapeHtml(d.motm.name)}</strong>` : escapeHtml(d.motm.name)} (${d.motm.rating})` : '';
        pushFeed(`<div class="lv-ev lv-ev-ht"><span class="lv-ev-min">MS</span><span class="lv-ev-ic"></span><span class="lv-ev-tx"><strong>MAÇ SONU: ${lm.hg} – ${lm.ag}</strong>${motm}</span></div>`);
        updateFooter();
        flushPendingRefresh();
        return;
      }
      renderFrame();
    };

    const run = () => {
      if (!LIVE) return;
      if (LIVE.timer) clearInterval(LIVE.timer);
      if (LIVE.phase === 'pre') LIVE.phase = '1H';
      else if (LIVE.phase === 'HT') {
        LIVE.phase = '2H';
        pushFeed(`<div class="lv-ev lv-ev-info"><span class="lv-ev-min">46'</span><span class="lv-ev-ic"></span><span class="lv-ev-tx">İkinci yarı başladı!</span></div>`);
      }
      LIVE.timer = setInterval(tick, LIVE_SPEEDS[LIVE.speed] || 190);
      updateFooter();
    };
    const pause = () => {
      if (LIVE?.timer) { clearInterval(LIVE.timer); LIVE.timer = null; }
      const btn = document.getElementById('lv-main');
      if (btn) btn.textContent = 'Devam';
    };

    document.getElementById('lv-main').addEventListener('click', () => {
      if (!LIVE) return;
      if (LIVE.phase === 'FT') { const keep = LIVE.lm; stopLive(); openMatchReport(keep, STATE.mode === 'player' ? 'performans' : 'ozet'); return; }
      if (LIVE.phase === '1H' || LIVE.phase === '2H') {
        if (LIVE.timer) pause(); else run();
        return;
      }
      run();
    });
    document.getElementById('lv-skip').addEventListener('click', () => {
      if (!LIVE) return;
      if (LIVE.timer) clearInterval(LIVE.timer);
      LIVE.timer = null;
      if (LIVE.phase === 'pre' || LIVE.phase === '1H') { LIVE.phase = '1H'; LIVE.t = 44; tick(); }
      LIVE.phase = '2H'; LIVE.t = 89; tick();
    });
    document.querySelectorAll('[data-lv-speed]').forEach(b => b.addEventListener('click', () => {
      if (!LIVE) return;
      LIVE.speed = parseInt(b.dataset.lvSpeed, 10);
      STATE.liveSpeed = LIVE.speed;
      document.querySelectorAll('[data-lv-speed]').forEach(x => x.classList.toggle('active', x === b));
      if (LIVE.timer) { clearInterval(LIVE.timer); LIVE.timer = setInterval(tick, LIVE_SPEEDS[LIVE.speed]); }
    }));

    renderFrame();
    run(); // kick-off immediately
  }

  function renderTimelineReport(lm) {
    const d = lm.detail;
    const evs = d.events.filter(e => KEY_EVENT_TYPES.includes(e.type) || e.user);
    const rows = [];
    let htDone = false;
    for (const e of evs) {
      if (!htDone && e.min > 45) {
        rows.push(`<div class="tl-divider"><span>DEVRE ARASI · ${d.ht[0]} – ${d.ht[1]}</span></div>`);
        htDone = true;
      }
      const content = `<span class="tl-ic">${eventIcon(e)}</span><span class="tl-tx">${describeMatchEvent(e)}</span>`;
      rows.push(`
        <div class="tl-row ${e.type === 'goal' ? 'is-goal' : ''} ${e.user ? 'is-me' : ''}">
          <div class="tl-side home">${e.side === 'home' ? content : ''}</div>
          <div class="tl-min">${e.min}'</div>
          <div class="tl-side away">${e.side === 'away' ? content : ''}</div>
        </div>`);
    }
    if (!htDone) rows.push(`<div class="tl-divider"><span>DEVRE ARASI · ${d.ht[0]} – ${d.ht[1]}</span></div>`);
    rows.push(`<div class="tl-divider end"><span>MAÇ SONU · ${lm.hg} – ${lm.ag}</span></div>`);
    return `<div class="tl-wrap">${rows.join('')}</div>`;
  }

  function minuteStripHtml(on, off) {
    const end = off ?? 90;
    return `
      <div class="min-strip">
        <div class="min-strip-track">
          <span class="min-strip-ht"></span>
          <span class="min-strip-fill" style="left:${(on / 90) * 100}%;width:${((end - on) / 90) * 100}%"></span>
        </div>
        <div class="min-strip-labels"><span>0'</span><span>45'</span><span>90'</span></div>
      </div>`;
  }

  function renderPerformanceReport(lm) {
    const d = lm.detail;
    if (lm.isManager || STATE.mode === 'manager') {
      return `<div class="empty-state">Teknik direktör modunda bireysel performans yerine Kadrolar ve İstatistikler sekmelerini incele.</div>`;
    }
    if (!lm.played || !d.user) {
      return `
        <div class="perf-hero not-played">
          <div class="perf-hero-ic">${d.userRole === 'injured' ? '' : ''}</div>
          <div><strong>${escapeHtml(lm.reason || 'Oynamadın')}</strong><p class="tb-muted">${escapeHtml(lm.note || '')}</p></div>
        </div>
        ${renderSeasonAfterMatch()}`;
    }
    const u = d.user;
    const isGK = STATE.player.pos === 'GK';
    const tile = (label, val, sub = '') => `<div class="perf-tile"><span class="pt-v">${val}</span><span class="pt-k">${label}</span>${sub ? `<span class="pt-s">${sub}</span>` : ''}</div>`;
    const offTxt = u.offMin !== null && u.offMin !== undefined
      ? (u.offReason === 'red' ? `${u.offMin}' kırmızı kart` : u.offReason === 'injury' ? `${u.offMin}' sakatlık` : `${u.offMin}' oyundan alındı`)
      : 'maçı sonuna kadar oynadın';
    const tiles = [
      tile('Dakika', `${u.minutes}'`, u.role === 'start' ? 'İlk 11' : `${u.onMin}' girdi`),
      tile('Gol', u.goals, `xG ${u.xg}`),
      tile('Asist', u.assists, `${u.keyPasses} kilit pas`),
      ...(isGK
        ? [tile('Kurtarış', u.saves), tile('Yenilen Gol', u.conceded), tile('Uzaklaştırma', u.clearances)]
        : [tile('Şut', `${u.shots}`, `${u.onTarget} isabetli`), tile('Çalım', u.dribbles), tile('Top Kapma', u.tackles)]),
      tile('Pas', `${u.passesCompleted}/${u.passes}`, `%${u.passAcc} isabet`),
      tile('Topla Buluşma', u.touches),
      tile('Araya Girme', u.interceptions),
      tile('Hava Topu', u.aerials),
      tile('Faul', u.fouls),
      tile('Koşu Mesafesi', `${u.distance} km`)
    ];
    return `
      <div class="perf-hero">
        <div class="perf-rating ${ratingClass(u.rating)}">${u.rating}</div>
        <div class="perf-hero-info">
          <div class="perf-hero-title">${escapeHtml(STATE.name)} <span class="badge badge-role">${escapeHtml(STATE.player.pos)}</span>
            ${lm.motm ? '<span class="badge badge-manager">MAÇIN ADAMI</span>' : ''}
            ${u.yellow ? `<span class="badge badge-neutral">${IC.yellow} Sarı</span>` : ''}${u.red ? `<span class="badge badge-danger">${IC.red} Kırmızı</span>` : ''}
            ${lm.injury ? `<span class="badge badge-danger">${escapeHtml(lm.injury)}</span>` : ''}
          </div>
          <div class="tb-muted">${u.role === 'start' ? 'İlk 11 başladın' : `Yedek kulübesinden ${u.onMin}. dakikada ${u.onMin >= 46 ? 'ikinci yarıda ' : ''}oyuna girdin`} · ${offTxt}</div>
          ${minuteStripHtml(u.onMin, u.offMin)}
        </div>
      </div>
      <div class="perf-grid">${tiles.join('')}</div>
      ${renderSeasonAfterMatch()}`;
  }

  function renderSeasonAfterMatch() {
    if (STATE.mode !== 'player') return '';
    const sm = E.getSeasonSummary(STATE);
    return `
      <div class="perf-season">
        <div class="perf-season-head">Bu Maçtan Sonra Sezon Toplamın · ${escapeHtml(E.getSeasonLabel(STATE))}</div>
        <div class="perf-season-row">
          <span><strong>${sm.apps}</strong> maç <em>(${sm.starts} ilk 11 · ${sm.subApps} yedek)</em></span>
          <span><strong>${sm.minutes.toLocaleString('tr-TR')}</strong> dk</span>
          <span><strong>${sm.goals}</strong> gol</span>
          <span><strong>${sm.assists}</strong> asist</span>
          <span>Ort. <strong>${sm.avgRating ?? '—'}</strong></span>
        </div>
      </div>`;
  }

  function renderLineupsReport(lm) {
    const d = lm.detail;
    const home = E.getClubMeta(lm.homeId);
    const away = E.getClubMeta(lm.awayId);
    const plRow = (pl) => {
      const icons = [
        pl.g ? `<span title="Gol">${IC.goal.repeat(Math.min(pl.g, 4))}</span>` : '',
        pl.a ? `<span title="Asist">${IC.assist.repeat(Math.min(pl.a, 3))}</span>` : '',
        pl.y ? IC.yellow : '',
        pl.r ? IC.red : '',
        !pl.starter && pl.on !== null ? `<span class="lu-in">${IC.up}${pl.on}'</span>` : '',
        pl.off !== null && pl.offReason !== 'red' ? `<span class="lu-out">${IC.down}${pl.off}'</span>` : ''
      ].join('');
      const isMotm = d.motm && d.motm.name === pl.name && pl.rating === d.motm.rating;
      return `
        <div class="lu-row ${pl.isUser ? 'is-me' : ''} ${pl.on === null ? 'unused' : ''}">
          <span class="lu-pos">${escapeHtml(pl.pos)}</span>
          <span class="lu-name">${escapeHtml(pl.name)}${isMotm ? ' <span class="badge badge-manager">MA</span>' : ''}</span>
          <span class="lu-icons">${icons}</span>
          ${pl.rating !== null ? `<span class="rating-pill ${ratingClass(pl.rating)}">${pl.rating}</span>` : '<span class="lu-na">—</span>'}
        </div>`;
    };
    const col = (side, club) => {
      const T = d.teams[side];
      const xi = T.filter(x => x.starter);
      const used = T.filter(x => !x.starter && x.on !== null);
      const unused = T.filter(x => !x.starter && x.on === null);
      const avg = (() => { const r = T.filter(x => x.rating !== null); return r.length ? (r.reduce((s, x) => s + x.rating, 0) / r.length).toFixed(2) : '—'; })();
      return `
        <div class="lu-col">
          <div class="lu-head">${renderCrestSVG(club, 22)}<strong>${escapeHtml(club.name)}</strong><span class="tb-muted">Ort. ${avg}</span></div>
          <div class="lu-sec">İlk 11</div>
          ${xi.map(plRow).join('')}
          <div class="lu-sec">Oyuna Girenler</div>
          ${used.length ? used.map(plRow).join('') : '<div class="lu-empty">Değişiklik yok</div>'}
          <div class="lu-sec">Kullanılmayan Yedekler</div>
          ${unused.length ? unused.map(plRow).join('') : '<div class="lu-empty">—</div>'}
        </div>`;
    };
    return `<div class="lu-grid">${col('home', home)}${col('away', away)}</div>`;
  }

  function openMatchReport(lm, tab = 'ozet') {
    if (!lm?.detail) return;
    stopLive();
    const d = lm.detail;
    const home = E.getClubMeta(lm.homeId);
    const away = E.getClubMeta(lm.awayId);
    const tabs = [
      ['ozet', 'Maç Akışı'],
      ['istatistik', 'İstatistikler'],
      ...(STATE.mode === 'player' && !lm.isManager ? [['performans', 'Performansım']] : []),
      ['kadro', 'Kadrolar & Puanlar']
    ];
    const content = tab === 'istatistik' ? `<div class="ms-wrap">${renderStatCompareRows(d)}</div>`
      : tab === 'performans' ? renderPerformanceReport(lm)
      : tab === 'kadro' ? renderLineupsReport(lm)
      : renderTimelineReport(lm);
    const body = `
      <div class="mr">
        <div class="mr-board">
          <div class="lv-team">${renderCrestSVG(home, 36)}<span>${escapeHtml(home.name)}</span></div>
          <div class="lv-center">
            <div class="lv-score">${lm.hg} – ${lm.ag}</div>
            <div class="mr-sub">İlk Yarı ${d.ht[0]} – ${d.ht[1]}</div>
          </div>
          <div class="lv-team away"><span>${escapeHtml(away.name)}</span>${renderCrestSVG(away, 36)}</div>
        </div>
        ${d.motm ? `<div class="mr-motm">Maçın Adamı: <strong class="${d.motm.isUser ? 'ev-me' : ''}">${escapeHtml(d.motm.name)}</strong> <span class="rating-pill ${ratingClass(d.motm.rating)}">${d.motm.rating}</span></div>` : ''}
        <div class="mr-tabs">${tabs.map(([id, lbl]) => `<button type="button" class="mr-tab ${tab === id ? 'active' : ''}" data-mr-tab="${id}">${lbl}</button>`).join('')}</div>
        <div class="mr-content">${content}</div>
      </div>`;
    openModal(`Maç Raporu · ${lm.compName}`, body, `<button type="button" class="btn-ghost btn-sm" id="mr-replay">Canlı Tekrar İzle</button><button type="button" class="btn-primary btn-sm" id="mr-close">Kapat</button>`, true);
    document.getElementById('modal-box').classList.remove('modal-live');
    document.querySelectorAll('[data-mr-tab]').forEach(b => b.addEventListener('click', () => openMatchReport(lm, b.dataset.mrTab)));
    document.getElementById('mr-close')?.addEventListener('click', closeModal);
    document.getElementById('mr-replay')?.addEventListener('click', () => openLiveMatch(lm));
  }

  function renderUpcomingFixturesStrip() {
    const box = document.getElementById('upcoming-fixtures-container');
    const list = E.getUpcomingFixtures(STATE, 5);
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = `
      <div class="panel">
        <div class="panel-header" style="padding:10px 16px;">
          <h3>Önümüzdeki 5 Hafta Fikstürü</h3>
          <span class="panel-meta">Hafta ${STATE.week} → ${Math.min(E.MAX_WEEK, STATE.week + 4)}</span>
        </div>
        <div class="fixture-strip">
          ${list.map((f, idx) => `
            <div class="fixture-tile ${idx === 0 ? 'current' : ''}">
              <span class="tb-muted" style="font-size:10.5px;">Hafta ${f.week}</span>
              ${f.opp ? renderCrestSVG(f.opp, 26) : '<span style="font-size:20px;"></span>'}
              <span class="fixture-opp">${escapeHtml(f.opp ? f.opp.name : f.compName)}</span>
              <span class="badge ${f.opp ? (f.isHome ? 'badge-role' : 'badge-neutral') : 'badge-info'}">${f.opp ? (f.isHome ? 'EV' : 'DEP') : 'DÖNEM'}</span>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function renderOfferCard(o) {
    const clubObj = E.getClubMeta(o.clubId);
    if (o.type === 'manager_job') {
      return `
        <div class="offer-card">
          <div class="offer-top">
            <div class="offer-club">
              ${renderCrestSVG(clubObj, 36)}
              <div>
                <div class="offer-club-name">${escapeHtml(o.clubName)}</div>
                <div class="offer-club-sub">${escapeHtml(o.leagueName)} · ${D.COUNTRIES[o.country].name}</div>
              </div>
            </div>
            <span class="badge badge-manager">TD TEKLİFİ</span>
          </div>
          <div class="offer-details-grid">
            <div class="offer-detail"><span class="k">Yıllık Net Maaş</span><span class="v">${E.formatEuroFull(o.annualSalary)}</span></div>
            <div class="offer-detail"><span class="k">Transfer Bütçesi</span><span class="v">${E.formatEuro(o.budget)}</span></div>
            <div class="offer-detail"><span class="k">Yönetim Hedefi</span><span class="v">${escapeHtml(o.expectation)}</span></div>
            <div class="offer-detail"><span class="k">Sözleşme</span><span class="v">${o.contractYears} Yıl</span></div>
          </div>
          <div class="offer-actions">
            <button type="button" class="btn-primary btn-sm" data-accept-offer="${o.id}">Görevi Kabul Et</button>
            <button type="button" class="btn-secondary btn-sm" data-negotiate-offer="${o.id}">Pazarlık Yap</button>
          </div>
        </div>`;
    }

    const typeLabel = o.type === 'renewal' ? 'SÖZLEŞME UZATMA' : o.type === 'loan' ? 'KİRALIK TEKLİF' : o.preContract ? 'ÖN SÖZLEŞME (BOSMAN)' : 'TRANSFER TEKLİFİ';
    const badgeCls = o.type === 'renewal' ? 'badge-info' : o.type === 'loan' ? 'badge-neutral' : 'badge-role';
    const TAGS = { clause: ['SERBEST KALMA BEDELİ', 'tag-rival'], former: ['EVE DÖNÜŞ', 'tag-former'], petro: ['PETRODOLAR', 'tag-petro'], mls: ['MLS · DP', 'tag-petro'], radar: ['SCOUT RADARI', 'tag-radar'], prospect: ['GENÇ YETENEK', 'tag-prospect'] };
    const tagHtml = [o.tag && TAGS[o.tag] ? `<span class="offer-tag ${TAGS[o.tag][1]}">${TAGS[o.tag][0]}</span>` : '', o.rivalMove ? '<span class="offer-tag tag-rival">EZELİ RAKİP</span>' : ''].join('');
    const compStr = o.competitors.map(c => `${c.name} (${c.age}y, ${c.ovr})`).join(' · ');

    return `
      <div class="offer-card">
        <div class="offer-top">
          <div class="offer-club">
            ${renderCrestSVG(clubObj, 38)}
            <div>
              <div class="offer-club-name">${escapeHtml(o.clubName)}</div>
              <div class="offer-club-sub">${escapeHtml(o.leagueName)} · ${D.COUNTRIES[o.country].name} · Hoca: ${escapeHtml(o.managerName)}</div>
            </div>
          </div>
          <span class="offer-badges">${tagHtml}<span class="badge ${badgeCls}">${typeLabel}</span></span>
        </div>
        <div class="offer-details-grid">
          <div class="offer-detail"><span class="k">Yeni Hocanın Bakışı</span><span class="v">${escapeHtml(o.managerOpinion)}</span></div>
          <div class="offer-detail"><span class="k">Sistem &amp; Rol</span><span class="v">${escapeHtml(o.roleText)}</span></div>
          <div class="offer-detail"><span class="k">İlk 11 Şansı</span><span class="v" style="color:${o.starterChance >= 65 ? 'var(--accent)' : o.starterChance >= 42 ? 'var(--amber)' : '#f87171'}">%${o.starterChance}</span></div>
          <div class="offer-detail"><span class="k">Yıllık Net Maaş</span><span class="v">${E.formatEuroFull(o.annualSalary)}</span></div>
          <div class="offer-detail"><span class="k">Bonservis / Opsiyon</span><span class="v">${o.type === 'loan' ? `Kiralık (Ops: ${E.formatEuro(o.buyOptionFee)})` : o.transferFee ? E.formatEuro(o.transferFee) : 'Bedelsiz / Serbest'}</span></div>
          <div class="offer-detail"><span class="k">İmza Parası &amp; Süre</span><span class="v">${E.formatEuro(o.signingBonus)} · ${o.contractYears} Yıl${o.sellOnPct ? ` · %${o.sellOnPct} pay` : ''}</span></div>
        </div>
        ${renderClauseChips(o.clauses)}
        ${o.interestNote ? `<div class="offer-note" style="background:var(--info-soft);color:var(--info);"><strong>Neden sen?</strong> ${escapeHtml(o.interestNote)}</div>` : ''}
        <div class="tb-muted" style="margin-bottom:10px;"><strong>Gerçek Mevki Rakipleri:</strong> ${escapeHtml(compStr)}</div>
        ${o.upperLeagueShockWarning ? `<div class="offer-warning"><strong>Üst Lig Şoku Riski:</strong> Büyük seviye atlıyorsun; adaptasyon ve kulübe riski gerçek!</div>` : ''}
        ${o.languageWarning ? `<div class="offer-note"><strong>Dil Uyarısı:</strong> ${escapeHtml(o.targetLangName)} seviyen B1 altında; ilk aylarda adaptasyon cezası uygulanır.</div>` : ''}
        <div class="offer-actions">
          <button type="button" class="btn-primary btn-sm" data-accept-offer="${o.id}">${o.preContract ? 'Ön Sözleşme İmzala' : 'İmzayı At'}</button>
          <button type="button" class="btn-amber btn-sm" data-negotiate-offer="${o.id}">Pazarlık Masasına Otur</button>
        </div>
      </div>`;
  }

  function bindOfferButtons(root) {
    root.querySelectorAll('[data-accept-offer]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (E.acceptOffer(STATE, btn.dataset.acceptOffer)) {
          showToast(STATE.player?.preContract ? 'Ön sözleşme imzalandı! Sezon sonunda bedelsiz gideceksin.' : 'Sözleşme imzalandı! Yeni kulübünde başarılar.');
          renderAll();
        }
      });
    });
    root.querySelectorAll('[data-negotiate-offer]').forEach(btn => {
      btn.addEventListener('click', () => openNegotiationModal(btn.dataset.negotiateOffer));
    });
  }

  function openNegotiationModal(offerId) {
    const o = STATE.offers.find(x => x.id === offerId);
    if (!o || o.walkedAway) return;
    const maxSal = Math.round(o.annualSalary * 1.9 / 500) * 500;
    const maxBonus = Math.max(25000, Math.round((o.signingBonus || o.annualSalary * 0.25) * 2.4 / 500) * 500);
    const showFee = o.transferFee > 0;

    const body = `
      <div class="offer-club" style="margin-bottom:4px;">
        ${renderCrestSVG(E.getClubMeta(o.clubId), 38)}
        <div>
          <div class="offer-club-name">${escapeHtml(o.clubName)} — Pazarlık Masası</div>
          <div class="offer-club-sub">Kulüp Sabrı: <strong>%${Math.max(5, o.patience)}</strong> · Çok uçuk istersen masadan kalkarlar!</div>
        </div>
      </div>
      <div class="field">
        <label>Talep Edilen Yıllık Net Maaş: <strong id="neg-sal-val">${E.formatEuroFull(o.annualSalary)}</strong></label>
        <input type="range" id="neg-sal" min="${o.annualSalary}" max="${maxSal}" step="500" value="${Math.round(o.annualSalary * 1.15 / 500) * 500}" />
      </div>
      ${o.type !== 'manager_job' ? `
        <div class="field">
          <label>Talep Edilen İmza Parası: <strong id="neg-bon-val">${E.formatEuroFull(o.signingBonus)}</strong></label>
          <input type="range" id="neg-bon" min="${o.signingBonus}" max="${maxBonus}" step="500" value="${o.signingBonus}" />
        </div>` : ''}
      ${showFee ? `
        <div class="field">
          <label>Eski Kulübüne Bonservis Talebi: <strong id="neg-fee-val">${E.formatEuroFull(o.transferFee)}</strong></label>
          <input type="range" id="neg-fee" min="${o.transferFee}" max="${Math.round(o.transferFee * 1.5 / 5000) * 5000}" step="5000" value="${o.transferFee}" />
        </div>` : ''}
      <div class="field">
        <label>Sözleşme Süresi</label>
        <select id="neg-years">${[1, 2, 3, 4, 5].map(y => `<option value="${y}" ${y === o.contractYears ? 'selected' : ''}>${y} Yıl</option>`).join('')}</select>
      </div>`;

    openModal('Sözleşme Pazarlığı', body, '<button type="button" class="btn-secondary" id="btn-neg-cancel">Vazgeç</button><button type="button" class="btn-primary" id="btn-neg-submit">Teklifi Masaya Sun</button>');

    const salInput = document.getElementById('neg-sal');
    const bonInput = document.getElementById('neg-bon');
    const feeInput = document.getElementById('neg-fee');
    const syncLabels = () => {
      document.getElementById('neg-sal-val').textContent = E.formatEuroFull(parseInt(salInput.value, 10));
      if (bonInput) document.getElementById('neg-bon-val').textContent = E.formatEuroFull(parseInt(bonInput.value, 10));
      if (feeInput) document.getElementById('neg-fee-val').textContent = E.formatEuroFull(parseInt(feeInput.value, 10));
    };
    salInput.addEventListener('input', syncLabels);
    if (bonInput) bonInput.addEventListener('input', syncLabels);
    if (feeInput) feeInput.addEventListener('input', syncLabels);
    syncLabels();

    document.getElementById('btn-neg-cancel').addEventListener('click', closeModal);
    document.getElementById('btn-neg-submit').addEventListener('click', () => {
      const res = E.negotiateOffer(STATE, offerId, {
        salary: parseInt(salInput.value, 10),
        signingBonus: bonInput ? parseInt(bonInput.value, 10) : 0,
        transferFee: feeInput ? parseInt(feeInput.value, 10) : o.transferFee,
        contractYears: parseInt(document.getElementById('neg-years').value, 10)
      });
      if (res.status === 'walked') { showToast(res.msg, 'error'); closeModal(); renderAll(); }
      else if (res.status === 'accepted') { showToast(res.msg); closeModal(); renderAll(); }
      else { showToast(res.msg, 'warn'); closeModal(); openNegotiationModal(offerId); renderAll(); }
    });
  }

  function renderSeasonMiniGrid(s) {
    const sm = E.getSeasonSummary(s);
    const avg = sm.avgRating !== null ? sm.avgRating.toFixed(2) : '—';
    const last = sm.lastRatings.map(r => `<span class="sm-dot ${ratingClass(r)}" title="${r}">${r.toFixed(1)}</span>`).join('');
    return `
      <div class="season-mini" title="${sm.legacyEstimate ? 'Eski kayıttan aktarıldı: bu sezonun önceki dakikaları tahmini' : 'Bu sezonki lig istatistiklerin'}">
        <div class="sm-head"><span>Bu Sezon · ${escapeHtml(E.getSeasonLabel(s))}</span><button type="button" class="btn-link" data-jump-tab="profile">Detay</button></div>
        <div class="sm-grid">
          <div class="sm-tile"><span class="sm-v">${sm.apps}</span><span class="sm-k">Maç</span><span class="sm-s">${sm.starts} İ11 · ${sm.subApps} Yd</span></div>
          <div class="sm-tile"><span class="sm-v">${sm.minutes.toLocaleString('tr-TR')}</span><span class="sm-k">Dakika</span><span class="sm-s">Ø ${sm.minsPerGame} dk/maç</span></div>
          <div class="sm-tile"><span class="sm-v ${sm.avgRating !== null ? ratingClass(sm.avgRating) + '-txt' : ''}">${avg}</span><span class="sm-k">Ort. Puan</span><span class="sm-s">${sm.motm} MOTM</span></div>
          <div class="sm-tile"><span class="sm-v">${sm.goals}</span><span class="sm-k">Gol</span><span class="sm-s">${sm.minsPerGoal ? `${sm.minsPerGoal} dk/gol` : '—'}</span></div>
          <div class="sm-tile"><span class="sm-v">${sm.assists}</span><span class="sm-k">Asist</span><span class="sm-s">${sm.gaPer90} G+A/90</span></div>
          <div class="sm-tile"><span class="sm-v">${sm.yellow}${IC.yellow} ${sm.red}${IC.red}</span><span class="sm-k">Kart</span><span class="sm-s">${sm.benchApps} kez kulübe${sm.squadOut ? ` · ${sm.squadOut} kadro dışı` : ''}</span></div>
        </div>
        ${last ? `<div class="sm-last"><span>Son ${sm.lastRatings.length} maç:</span>${last}</div>` : ''}
      </div>`;
  }

  function renderSidebarSnapshot() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const isMgr = s.mode === 'manager';

    document.getElementById('side-phase-tag').textContent = `Hafta ${s.week}/${E.MAX_WEEK}`;
    const makeBar = (label, val, inverse = false) => {
      const cls = inverse ? (val >= 70 ? 'bad' : val >= 50 ? 'warn' : '') : (val <= 40 ? 'bad' : val <= 60 ? 'warn' : '');
      return `<div class="bar-row"><div class="bar-head"><span>${label}</span><span>%${val}</span></div><div class="progress-track"><div class="progress-fill ${cls}" style="width:${val}%"></div></div></div>`;
    };

    if (!isMgr) {
      E.ensurePlayerFM(s);
      const p = s.player;
      const st = p.seasonStats;
      const avgR = st.ratingCount ? (st.ratingSum / st.ratingCount).toFixed(2) : '—';
      document.getElementById('side-status-body').innerHTML = `
        ${renderSeasonMiniGrid(s)}
        <div class="bar-grid-2">
          ${makeBar('Form', p.form)}
          ${makeBar('Maç Ritmi', p.sharpness ?? 70)}
          ${makeBar('Taktik Uyumu', p.tacticalFit ?? 68)}
          ${makeBar('Hoca Güveni', p.trust)}
          ${makeBar('Moral', p.morale)}
          ${makeBar('Yorgunluk', p.fatigue, true)}
        </div>
        <div class="side-kv-list">
          <div class="side-kv"><span>Disiplin / Medya</span><span>%${p.discipline ?? 74} · %${p.mediaRep ?? 52}</span></div>
          <div class="side-kv"><span>Değer / Sözleşme</span><span>${E.formatEuro(p.value)} · ${p.loan ? 'Kiralık' : `${p.contractYears} yıl`}</span></div>
          ${p.loan ? `<div class="side-kv"><span>Kiralık</span><span>${escapeHtml(p.loan.parentName)} → sezon sonu dönüş</span></div>` : ''}
          <div class="side-kv"><span>TD / Son 5</span><span style="display:inline-flex;align-items:center;gap:6px;">${escapeHtml(club.manager.name.split(' ').slice(-1)[0])} ${renderFormDots(club.form5)}</span></div>
        </div>`;
    } else {
      const m = s.manager;
      document.getElementById('side-status-body').innerHTML = `
        <div class="bar-grid-2">
          ${makeBar('Yönetim', m.boardTrust)}
          ${makeBar('Kadro Morali', m.squadMorale)}
          ${makeBar('Taraftar', m.fans)}
        </div>
        <div class="side-kv-list">
          <div class="side-kv"><span>Sezon Karnesi</span><span>${m.seasonRecord.w}G ${m.seasonRecord.d}B ${m.seasonRecord.l}M</span></div>
          <div class="side-kv"><span>Taktik</span><span>${escapeHtml(E.getTactic(m.tacticId).name)}</span></div>
          <div class="side-kv"><span>Bütçe</span><span>${E.formatEuro(club.budget)}</span></div>
          <div class="side-kv"><span>Form (Son 5)</span><span>${renderFormDots(club.form5)}</span></div>
        </div>`;
    }

    // Mini Standings with Real Logos
    const rows = E.getSortedTable(s, club.country, club.tier, club.group);
    const myIdx = rows.findIndex(r => r.clubId === club.id);
    const start = Math.max(0, Math.min(rows.length - 7, myIdx - 3));
    const slice = rows.slice(start, start + 7);
    document.getElementById('mini-league-title').textContent = club.leagueName;
    document.getElementById('mini-standings').innerHTML = `
      <table class="mini-table">
        ${slice.map((r, i) => `
          <tr class="${r.clubId === club.id ? 'user-row' : ''}">
            <td style="width:22px;color:var(--text-muted)">${start + i + 1}</td>
            <td><span style="display:inline-flex;align-items:center;gap:6px;">${renderCrestSVG(r.club, 18)}<span>${escapeHtml(r.club.name)}</span></span></td>
            <td class="num-col">${r.p}O</td>
            <td class="num-col"><strong>${r.pts}</strong></td>
          </tr>`).join('')}
      </table>`;

    const activeOffers = s.offers.filter(o => !o.walkedAway);
    document.getElementById('side-offers-count').textContent = activeOffers.length;
    document.getElementById('side-offers-body').innerHTML = activeOffers.length
      ? `<div class="card-list" style="padding:10px 14px;">
          ${activeOffers.slice(0, 3).map(o => `
            <div class="action-row" style="padding:8px 10px;">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                ${renderCrestSVG(E.getClubMeta(o.clubId), 24)}
                <div class="action-row-info" style="min-width:0;">
                  <strong>${escapeHtml(o.clubName)}</strong>
                  <span>${E.formatEuro(o.annualSalary)}/yıl</span>
                </div>
              </div>
              <button type="button" class="btn-ghost btn-sm" data-quick-neg="${o.id}">İncele</button>
            </div>`).join('')}
        </div>`
      : `<div class="empty-state" style="padding:14px;">Aktif teklif yok. Ocak (Hafta 23) ve Haziran (Hafta 44) transfer dönemlerinde yeni teklifler gelir.</div>`;

    document.querySelectorAll('[data-quick-neg]').forEach(btn => {
      btn.addEventListener('click', () => openNegotiationModal(btn.dataset.quickNeg));
    });
    document.querySelectorAll('#side-status-body [data-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });
  }

  /* -------------------- TAB 2: WORLD LEAGUES & CUPS -------------------- */
  function renderLeaguesTab() {
    const cSel = document.getElementById('sel-view-country');
    const tSel = document.getElementById('sel-view-tier');

    cSel.innerHTML = buildContinentOptgroups(
      Object.values(D.COUNTRIES),
      c => `${D.BIRTH_NATIONS[c.code]?.flag || ''} ${c.name}`,
      VIEW_COUNTRY
    );

    const tiers = D.COUNTRIES[VIEW_COUNTRY].tiers;
    if (!tiers.some(t => t.tier === VIEW_TIER)) VIEW_TIER = tiers[0].tier;
    tSel.innerHTML = tiers.map(t => `<option value="${t.tier}" ${t.tier === VIEW_TIER ? 'selected' : ''}>T${t.tier} · ${escapeHtml(t.name)}</option>`).join('');

    document.querySelectorAll('#league-subtabs .subtab').forEach(b => b.classList.toggle('active', b.dataset.sub === LEAGUE_SUBTAB));
    document.getElementById('league-selectors').classList.toggle('hidden', LEAGUE_SUBTAB === 'europe' || LEAGUE_SUBTAB === 'intl' || LEAGUE_SUBTAB === 'awards');
    tSel.classList.toggle('hidden', LEAGUE_SUBTAB === 'cup');

    const root = document.getElementById('leagues-content');
    if (LEAGUE_SUBTAB === 'standings') {
      root.innerHTML = renderStandingsView(VIEW_COUNTRY, VIEW_TIER);
    } else if (LEAGUE_SUBTAB === 'awards') {
      root.innerHTML = renderAwardsView();
    } else if (LEAGUE_SUBTAB === 'cup') {
      const bracket = STATE.competitions.cups[VIEW_COUNTRY];
      root.innerHTML = bracket
        ? renderBracketPanel(bracket, `${D.COUNTRIES[VIEW_COUNTRY].name} · Ulusal Kupa`)
        : `<div class="panel"><div class="empty-state">${D.COUNTRIES[VIEW_COUNTRY].name} ulusal kupası bu sezon aktif takipte değil (kendi ülken ve 6 büyük Avrupa kupası canlı takip edilir).</div></div>`;
    } else if (LEAGUE_SUBTAB === 'europe') {
      const eu = STATE.competitions.europe;
      root.innerHTML = `<div class="section-stack">${renderBracketPanel(eu.ucl, 'Avrupa Kupaları · 1. Kademe')}${renderBracketPanel(eu.uel, 'Avrupa Kupaları · 2. Kademe')}${renderBracketPanel(eu.uecl, 'Avrupa Kupaları · 3. Kademe')}</div>`;
    } else {
      const intl = STATE.competitions.intl;
      if (intl) {
        root.innerHTML = `<div class="section-stack">${renderIntlSummary(intl)}${renderBracketPanel(intl.bracket, `Milli Takım Turnuvası · ${intl.year}`)}${renderIntlGroups(intl)}</div>`;
      } else {
        const nextEven = (STATE.season + 1) % 2 === 0 ? STATE.season + 1 : STATE.season + 2;
        const userNat = D.BIRTH_NATIONS[STATE.nationality] || D.BIRTH_NATIONS.TR;
        root.innerHTML = `<div class="panel"><div class="empty-state"><strong style="display:block;color:var(--text-primary);margin-bottom:6px;">Sıradaki Büyük Turnuva: ${nextEven} Yazı (${userNat.flag} ${userNat.name})</strong>Milli takım turnuvaları (Dünya Kupası, EURO, Copa América, AFCON, Asya Kupası) 2 yılda bir Haziran ayında oynanır.</div></div>`;
      }
    }
  }


  /* -------------------- KRALLIKLAR & SEZON ÖDÜLLERİ -------------------- */
  const TOTS_POS_LABEL = { GK: 'KL', FB: 'BEK', CB: 'STP', MID: 'OS', W: 'KNT', ST: 'SF' };
  function totsPitch(xi, showStat = 'avg') {
    if (!xi || !xi.length) return '<div class="empty-state">Henüz yeterli maç oynanmadı.</div>';
    const by = pos => xi.filter(x => x.slot === pos);
    const fb = by('FB'), cb = by('CB'), w = by('W');
    const rows = [
      [w[0], ...by('ST'), w[1]],
      by('MID'),
      [fb[0], ...cb, fb[1]],
      by('GK')
    ];
    const card = x => x ? `
      <div class="tots-pl ${x.isUser ? 'is-me' : ''}">
        <span class="tots-pos">${TOTS_POS_LABEL[x.slot] || x.slot}</span>
        <span class="tots-name">${escapeHtml(x.name)}</span>
        <span class="tots-club">${escapeHtml(x.club)}</span>
        <span class="tots-stat">${x.avg != null ? Number(x.avg).toFixed(2) : '—'}${x.goals ? ` · ${x.goals}G` : ''}${x.assists ? ` · ${x.assists}A` : ''}</span>
      </div>` : '';
    return `<div class="tots-pitch">${rows.map(r => `<div class="tots-row">${r.filter(Boolean).map(card).join('')}</div>`).join('')}</div>`;
  }
  function leaderTable(title, list, valFn, valHead, emptyText) {
    return `
      <div class="leader-block">
        <div class="leader-head"><span>${title}</span><span>${valHead}</span></div>
        ${list.length ? `<ol class="leader-list">${list.map((x, i) => `
          <li class="${x.isUser ? 'is-me' : ''} ${i === 0 ? 'is-lead' : ''}">
            <span class="ll-rank">${i + 1}</span>
            <span class="ll-name">${escapeHtml(x.name)}${x.isUser ? ' <span class="badge badge-role">SEN</span>' : ''}<small>${escapeHtml(x.club)} · ${x.apps} maç</small></span>
            <span class="ll-val">${valFn(x)}</span>
          </li>`).join('')}</ol>` : `<div class="empty-state">${emptyText}</div>`}
      </div>`;
  }
  function awardLine(label, x, val) {
    return `<div class="award-line ${x?.isUser ? 'is-me' : ''}"><span class="aw-k">${label}</span><span class="aw-v">${x ? `<strong>${escapeHtml(x.name)}</strong> <small>${escapeHtml(x.club)}</small>` : '—'}</span><span class="aw-n">${x ? val(x) : ''}</span></div>`;
  }
  function renderAwardsView() {
    const L = E.getLeagueLeaders ? E.getLeagueLeaders(STATE, 10) : null;
    const hist = STATE.seasonAwardsHistory || [];
    const live = L ? `
      <div class="panel">
        <div class="panel-header">
          <h2>Krallık Yarışı · ${escapeHtml(L.league)}</h2>
          <span class="panel-meta">${E.getSeasonLabel(STATE)} · ${L.played}. maç haftası</span>
        </div>
        <div class="leader-grid">
          ${leaderTable('Gol Krallığı', L.byGoals, x => x.goals, 'Gol', 'Henüz gol atılmadı.')}
          ${leaderTable('Asist Krallığı', L.byAssists, x => x.assists, 'Asist', 'Henüz asist yapılmadı.')}
          ${leaderTable('Ortalama Puan', L.byRating, x => x.avg.toFixed(2), 'Ort.', 'Sıralamaya girmek için en az birkaç maç gerekiyor.')}
          ${leaderTable('Gol Yemeden (Kaleci)', L.byClean, x => x.cleanSheets, 'Maç', 'Henüz veri yok.')}
        </div>
        <p class="rules-line">Ortalama puan ve Sezonun 11'i için en az ${L.minApps} maça çıkmış olmak gerekir. Ödüller sezon sonunda (Haziran) verilir.</p>
      </div>
      <div class="panel">
        <div class="panel-header"><h2>Sezonun 11'i · Şu Anki Durum</h2><span class="panel-meta">4-3-3 · ortalama puana göre</span></div>
        ${totsPitch(L.xi)}
      </div>` : `
      <div class="panel"><div class="empty-state">Bu sezon ligde henüz maç oynanmadı. Krallık yarışı ilk lig maçıyla başlar.</div></div>`;
    const past = hist.length ? hist.map((a, i) => `
      <div class="panel award-season">
        <div class="panel-header"><h2>${escapeHtml(a.season)} Sezon Ödülleri</h2><span class="panel-meta">${escapeHtml(a.league)}</span></div>
        <div class="award-season-body">
          <div class="award-lines">
            ${awardLine('Gol Kralı', a.topScorer, x => `${x.goals} gol`)}
            ${awardLine('Asist Kralı', a.topAssist, x => `${x.assists} asist`)}
            ${awardLine('Sezonun Oyuncusu', a.playerOfSeason, x => `ort. ${Number(x.avg).toFixed(2)}`)}
            ${awardLine('Altın Eldiven', a.goldenGlove, x => `${x.cs} maç`)}
          </div>
          ${i === 0 ? totsPitch(a.xi) : `<details class="tots-more"><summary>Sezonun 11'ini göster</summary>${totsPitch(a.xi)}</details>`}
        </div>
      </div>`).join('') : '';
    return `<div class="section-stack">${live}${renderWorldAwardsPanel()}${past}</div>`;
  }

  function renderStandingsView(countryCode, tier) {
    const league = STATE.world.leagues[countryCode][tier];
    const groups = E.leagueGroups(league);
    const swaps = E.getSwapCounts(STATE, countryCode, tier);
    const flag = D.BIRTH_NATIONS[countryCode]?.flag || '';
    const multi = groups.length > 1;
    const totalClubs = groups.reduce((n, g) => n + g.clubIds.length, 0);
    const legendItems = [['var(--zone-champ)', 'Şampiyon']];
    if (tier === 1) {
      if (league.ucl) legendItems.push(['var(--zone-ucl)', 'Şampiyonlar Ligi']);
      if (league.uel) legendItems.push(['var(--zone-uel)', 'Avrupa Ligi']);
      if (league.uecl) legendItems.push(['var(--zone-uecl)', 'Konferans Ligi']);
    } else if (swaps.up) legendItems.push(['var(--zone-ucl)', 'Doğrudan terfi']);
    if (swaps.playoff) legendItems.push(['var(--zone-uel)', 'Terfi play-off']);
    if (league.playout) legendItems.push(['var(--zone-playout)', 'Play-Out']);
    if (swaps.down) legendItems.push(['var(--zone-releg)', 'Küme düşme']);

    const table = (gi) => {
      const rows = E.getSortedTable(STATE, countryCode, tier, gi);
      const getZone = (rank) => {
        if (rank === 1) return 'zone-champ';
        if (tier === 1) {
          if (rank <= league.ucl) return 'zone-ucl';
          if (rank <= league.ucl + league.uel) return 'zone-uel';
          if (rank <= league.ucl + league.uel + league.uecl) return 'zone-uecl';
        } else if (swaps.up > 0 && rank <= swaps.up) return 'zone-ucl';
        if (swaps.playoff && rank >= swaps.playoff.from && rank <= swaps.playoff.to) return 'zone-uel';
        if (swaps.down > 0 && rank > rows.length - swaps.down) return 'zone-releg';
        if (league.playout > 0 && rank === rows.length - league.relegate) return 'zone-playout';
        return '';
      };
      return `
        <div class="panel standings-panel">
          <div class="panel-header">
            <h2>${multi ? escapeHtml(groups[gi].name) : `${flag} ${escapeHtml(league.name)}`}</h2>
            <span class="panel-meta">${rows.length} kulüp · ${2 * (rows.length - 1)} maç</span>
          </div>
          <div class="table-wrap">
            <table class="data-table standings">
              <thead>
                <tr>
                  <th>#</th><th>Kulüp</th><th class="num-col">O</th><th class="num-col">G</th><th class="num-col">B</th><th class="num-col">M</th><th class="num-col">AG:YG</th><th class="num-col">Av</th><th>Son 5</th><th class="num-col">P</th>
                </tr>
              </thead>
              <tbody>
                ${rows.map((r, idx) => {
                  const rank = idx + 1;
                  const isUser = r.clubId === STATE.clubId;
                  return `
                    <tr class="${getZone(rank)} ${isUser ? 'user-row' : ''}">
                      <td class="pos-cell">${rank}</td>
                      <td><div class="club-cell">${renderCrestSVG(r.club, 22)}<span>${escapeHtml(r.club.name)}</span>${isUser ? '<span class="badge badge-role">SEN</span>' : ''}</div></td>
                      <td class="num-col">${r.p}</td>
                      <td class="num-col">${r.w}</td>
                      <td class="num-col">${r.d}</td>
                      <td class="num-col">${r.l}</td>
                      <td class="num-col">${r.gf}:${r.ga}</td>
                      <td class="num-col">${r.gd > 0 ? '+' + r.gd : r.gd}</td>
                      <td>${renderFormDots(r.club.form5)}</td>
                      <td class="num-col"><strong>${r.pts}</strong></td>
                    </tr>`;
                }).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
    };

    const rules = [];
    if (multi) rules.push(`${groups.length} grup`);
    if (swaps.up) rules.push(`${multi ? 'her grubun ' : ''}ilk ${swaps.up} takımı doğrudan çıkar`);
    if (swaps.playoff) rules.push(`${swaps.playoff.from}.–${swaps.playoff.to}. sıralar play-off oynar (${swaps.playoff.spots} bilet)`);
    if (swaps.down) rules.push(`${multi ? 'her gruptan ' : ''}son ${swaps.down} takım düşer`);
    // Put the user's group first
    const order = groups.map((g, i) => i);
    const mine = groups.findIndex(g => g.clubIds.includes(STATE.clubId));
    if (mine > 0) { order.splice(mine, 1); order.unshift(mine); }

    return `
      <div class="standings-head">
        <div>
          <div class="eyebrow-label">${escapeHtml(D.COUNTRIES[countryCode].name)} · ${E.getSeasonLabel(STATE)}</div>
          <h2 class="standings-title">${flag} ${escapeHtml(league.name)}</h2>
        </div>
        <div class="standings-rules">${totalClubs} kulüp${rules.length ? ' · ' + rules.join(' · ') : ''}</div>
      </div>
      <div class="${multi ? 'group-grid' : ''}">${order.map(table).join('')}</div>
      <div class="table-legend">
        ${legendItems.map(([col, lbl]) => `<span class="legend-item"><span class="legend-dot" style="background:${col}"></span>${lbl}</span>`).join('')}
      </div>`;
  }


  function renderIntlSummary(intl) {
    const nat = D.BIRTH_NATIONS[intl.natCode] || D.BIRTH_NATIONS.TR;
    const br = intl.bracket;
    const inField = br.rounds[0].matches.some(m => m.a.id === nat.code || m.b.id === nat.code)
      || (br.groups || []).some(g => g.rows.some(r => r.t.id === nat.code));
    let stage = 'Elemelerde kaldı, turnuvaya katılamadı';
    if (inField) {
      let rounds = 0;
      for (const rd of br.rounds) if (rd.matches.some(m => m.a.id === nat.code || m.b.id === nat.code)) rounds++;
      stage = br.champion?.id === nat.code ? 'Şampiyon'
        : rounds === 0 ? 'Grup aşamasında elendi'
        : ['Son 16\'da elendi', 'Çeyrek finalde elendi', 'Yarı finalde elendi', 'Finalde kaybetti'][rounds - 1];
    }
    const fin = br.rounds[3]?.matches?.[0];
    const runner = fin ? [fin.a, fin.b].find(t => t.id !== br.champion?.id) : null;
    return `
      <div class="panel">
        <div class="panel-header"><h2>${escapeHtml(intl.name)}</h2><span class="panel-meta">${br.groups ? `${br.groups.length * 4} takım · ${br.groups.length} grup + Son 16` : '16 takım · eleme usulü'}</span></div>
        <div class="award-lines intl-sum">
          <div class="award-line"><span class="aw-k">Şampiyon</span><span class="aw-v"><strong>${escapeHtml(br.champion?.name || '—')}</strong></span><span class="aw-n">${fin ? (fin.winner?.id === fin.b.id ? `${fin.sb}–${fin.sa}` : `${fin.sa}–${fin.sb}`) + (fin.penNote ? ' (pen.)' : '') : ''}</span></div>
          <div class="award-line"><span class="aw-k">Finalist</span><span class="aw-v">${escapeHtml(runner?.name || '—')}</span><span class="aw-n"></span></div>
          <div class="award-line ${inField ? 'is-me' : ''}"><span class="aw-k">${nat.flag} ${escapeHtml(nat.name)}</span><span class="aw-v">${stage}${intl.calledUp ? ' · <strong>sen kadrodaydın</strong>' : ''}</span><span class="aw-n"></span></div>
        </div>
      </div>`;
  }
  function renderIntlGroups(intl) {
    const groups = intl.bracket.groups;
    if (!groups || !groups.length) return '';
    const natCode = intl.natCode;
    const nQ = groups.length === 6 ? 'İlk 2 + en iyi 4 üçüncü' : 'İlk 2 takım';
    return `
      <div class="panel">
        <div class="panel-header"><h2>Grup Aşaması</h2><span class="panel-meta">${nQ} Son 16'ya kalır</span></div>
        <div class="intl-groups">
          ${groups.map(g => `
            <div class="intl-group">
              <div class="leader-head"><span>${escapeHtml(g.name)}</span><span>P</span></div>
              <table class="data-table intl-gt">
                <tbody>
                  ${g.rows.map((r, i) => {
                    const through = intl.bracket.rounds[0].matches.some(m => m.a.id === r.t.id || m.b.id === r.t.id);
                    return `<tr class="${r.t.id === natCode ? 'user-row' : ''} ${through ? 'gt-through' : 'gt-out'}">
                      <td class="pos-cell">${i + 1}</td>
                      <td><div class="club-cell">${renderCrestSVG(r.t, 18)}<span>${escapeHtml(r.t.name)}</span></div></td>
                      <td class="num-col">${r.w}-${r.d}-${r.l}</td>
                      <td class="num-col">${r.gf}:${r.ga}</td>
                      <td class="num-col"><strong>${r.pts}</strong></td>
                    </tr>`;
                  }).join('')}
                </tbody>
              </table>
            </div>`).join('')}
        </div>
      </div>`;
  }

  function renderBracketPanel(bracket, subtitle) {
    if (!bracket) return '<div class="panel"><div class="empty-state">Turnuva verisi henüz oluşmadı.</div></div>';
    const isIntl = !!bracket.intl || /EURO|Dünya|Copa|Afrika|Asya|Gold|Okyanusya/.test(bracket.name);
    const userTeamId = isIntl ? STATE.nationality : STATE.clubId;

    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${escapeHtml(bracket.name)}</h2>
          <span class="panel-meta">${bracket.champion ? `Şampiyon: ${escapeHtml(bracket.champion.name)}` : escapeHtml(subtitle)}</span>
        </div>
        <div class="bracket-grid">
          ${bracket.rounds.map(rd => `
            <div class="bracket-round">
              <div class="bracket-round-title">${escapeHtml(rd.title)}</div>
              ${rd.matches.length ? rd.matches.map(m => {
                const isUserM = m.a.id === userTeamId || m.b.id === userTeamId;
                const aWin = m.winner && m.winner.id === m.a.id;
                const bWin = m.winner && m.winner.id === m.b.id;
                return `
                  <div class="bracket-match ${isUserM ? 'user-match' : ''}">
                    <div class="bracket-team ${aWin ? 'winner' : bWin ? 'loser' : ''}">
                      <span style="display:flex;align-items:center;gap:6px;min-width:0;">${renderCrestSVG(m.a, 20)} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(m.a.name)}</span></span>
                      <span class="bracket-score">${m.sa !== null ? m.sa : '—'}</span>
                    </div>
                    <div class="bracket-team ${bWin ? 'winner' : aWin ? 'loser' : ''}">
                      <span style="display:flex;align-items:center;gap:6px;min-width:0;">${renderCrestSVG(m.b, 20)} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(m.b.name)}</span></span>
                      <span class="bracket-score">${m.sb !== null ? m.sb + (m.penNote || '') : '—'}</span>
                    </div>
                  </div>`;
              }).join('') : '<div class="empty-state" style="padding:14px;">Henüz oynanmadı</div>'}
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* -------------------- FOOTBALL MANAGER 1-20 PLAYER CARD -------------------- */
  function renderStarsText(stars) {
    const full = Math.floor(stars);
    const half = stars - full >= 0.5 ? 1 : 0;
    const empty = Math.max(0, 5 - full - half);
    return '★'.repeat(full) + (half ? '⯪' : '') + '☆'.repeat(empty);
  }

  function fmValClass(v) {
    if (v >= 16) return 'fm-v-elite';
    if (v >= 12) return 'fm-v-good';
    if (v >= 8) return 'fm-v-avg';
    return 'fm-v-low';
  }

  function renderFMPitchSVG(pos, secondaryPos, fam) {
    const dots = Object.entries(D.PITCH_POS_COORDS).map(([code, pt]) => {
      const isMain = code === pos;
      const f = fam ? (fam[code] || 0) : null;
      const isSec = fam ? (!isMain && f >= 10) : code === secondaryPos;
      const fill = isMain ? '#22c55e' : fam
        ? (f >= 18 ? '#4ade80' : f >= 14 ? '#a3e635' : f >= 10 ? '#d9f99d' : f >= 6 ? 'rgba(253,224,71,0.75)' : 'rgba(255,255,255,0.22)')
        : isSec ? '#bef264' : 'rgba(255,255,255,0.22)';
      const stroke = isMain ? '#ffffff' : isSec ? '#ecfccb' : 'none';
      const r = isMain ? 9 : isSec ? (f !== null && f >= 14 ? 7.5 : 6.5) : (f !== null && f >= 6 ? 5 : 4);
      const ys = pt.mirrorY ? [pt.y, pt.mirrorY] : [pt.y];
      return ys.map(y => `
        ${isMain ? `<circle cx="${pt.x}" cy="${y}" r="13.5" fill="rgba(255,255,255,0.28)"/>` : ''}
        <circle cx="${pt.x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${isMain ? 2.2 : 1.2}"/>
      `).join('');
    }).join('');

    return `
      <svg viewBox="0 0 220 130" width="100%" style="max-width:210px;display:block;margin:0 auto;border-radius:6px;overflow:hidden;" aria-hidden="true">
        <rect x="0" y="0" width="220" height="130" rx="6" fill="#157a42"/>
        <rect x="22" y="0" width="22" height="130" fill="#1a8a4c"/>
        <rect x="66" y="0" width="22" height="130" fill="#1a8a4c"/>
        <rect x="110" y="0" width="22" height="130" fill="#1a8a4c"/>
        <rect x="154" y="0" width="22" height="130" fill="#1a8a4c"/>
        <rect x="198" y="0" width="22" height="130" fill="#1a8a4c"/>
        <rect x="5" y="5" width="210" height="120" rx="3" fill="none" stroke="rgba(255,255,255,0.65)" stroke-width="1.4"/>
        <line x1="110" y1="5" x2="110" y2="125" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
        <circle cx="110" cy="65" r="18" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
        <circle cx="110" cy="65" r="2" fill="rgba(255,255,255,0.75)"/>
        <rect x="5" y="32" width="28" height="66" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
        <rect x="5" y="48" width="10" height="34" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1"/>
        <rect x="187" y="32" width="28" height="66" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="1.2"/>
        <rect x="205" y="48" width="10" height="34" fill="none" stroke="rgba(255,255,255,0.5)" stroke-width="1"/>
        ${dots}
      </svg>`;
  }

  function renderPlayerAvatarSVG(clubColor = '#059669') {
    return `
      <svg viewBox="0 0 64 64" width="54" height="54" aria-hidden="true">
        <rect width="64" height="64" fill="#e6eef8"/>
        <circle cx="32" cy="23" r="11" fill="#64748b"/>
        <path d="M12 62 C12 45 20 38 32 38 C44 38 52 45 52 62 Z" fill="${clubColor}" opacity="0.95"/>
        <path d="M25 38 L32 45 L39 38" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.9"/>
      </svg>`;
  }

  function renderFMPlayerCard(profile, selectedRoleId) {
    const nat = D.BIRTH_NATIONS[profile.nat] || D.BIRTH_NATIONS.TR;
    const roles = profile.roleRatings || (D.FM_ROLES[profile.pos] || D.FM_ROLES.CM).map(r => ({
      ...r, stars: E.calcRoleStars(profile.pos, profile.fmAttrs, r)
    }));
    const activeRole = roles.find(r => r.id === selectedRoleId) || roles[0];
    const keySet = new Set(activeRole?.key || []);
    const prefSet = new Set(activeRole?.pref || []);
    const isGK = profile.pos === 'GK';

    const tr = profile.train || null;   // only on your own card: pick weekly training attributes
    const renderAttrCol = (list, isTech = false) => list.map(([k, defaultLbl]) => {
      const lbl = (isGK && isTech && D.FM_GK_TECH_LABELS[k]) ? D.FM_GK_TECH_LABELS[k] : defaultLbl;
      const val = profile.fmAttrs?.[k] ?? 10;
      const hl = keySet.has(k) ? 'hl-key' : prefSet.has(k) ? 'hl-pref' : '';
      if (!tr) return `
        <div class="fm-attr-row ${hl}">
          <span class="fm-attr-lbl">${escapeHtml(lbl)}</span>
          <span class="fm-attr-num ${fmValClass(val)}">${val}</span>
        </div>`;
      const on = tr.targets.includes(k);
      const diff = val - (tr.base?.[k] ?? val);
      const prog = Math.max(0, Math.min(1, tr.prog?.[k] || 0));
      return `
        <div class="fm-attr-row trainable ${hl} ${on ? 'is-train' : ''}" data-train-attr="${k}" role="button" tabindex="0" title="${on ? 'Antrenman odağından çıkar' : 'Bu hafta bu özelliği çalış'}">
          <span class="fm-attr-lbl"><span class="fm-train-ic">${on ? '●' : '○'}</span>${escapeHtml(lbl)}</span>
          ${diff ? `<span class="fm-attr-diff ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '+' : ''}${diff}</span>` : ''}
          <span class="fm-attr-num ${fmValClass(val)}">${val}</span>
          ${on ? `<span class="fm-train-prog"><i style="width:${Math.round(prog * 100)}%"></i></span>` : ''}
        </div>`;
    }).join('');
    const trainBar = !tr ? '' : `
      <div class="fm-train-bar">
        <div class="ftb-main">
          <span class="ftb-k">Haftalık Antrenman</span>
          <span class="ftb-v">${tr.targets.length ? tr.targets.map(k => `<span class="ftb-chip">${escapeHtml(tr.labels[k] || k)}</span>`).join('') : '<span class="tb-muted">Odak yok · mevkine göre dengeli gelişim</span>'}</span>
          <span class="ftb-count">${tr.targets.length}/${tr.max}</span>
        </div>
        <div class="ftb-side">
          <div class="approach-pills">${D.TRAINING_INTENSITIES.map(ti => `<button type="button" class="approach-btn ${tr.intensity === ti.id ? 'active' : ''}" data-card-intensity="${ti.id}" title="${escapeHtml(ti.desc)}">${escapeHtml(ti.name.replace(' İdman', '').replace(' Tempo', ''))}</button>`).join('')}</div>
          <span class="ftb-season">Bu sezon OVR <strong>${tr.seasonFrom}</strong> → <strong>${profile.ovr}</strong>${profile.ovr - tr.seasonFrom ? ` <em class="${profile.ovr > tr.seasonFrom ? 'up' : 'down'}">(${profile.ovr > tr.seasonFrom ? '+' : ''}${profile.ovr - tr.seasonFrom})</em>` : ''}</span>
        </div>
        <div class="ftb-hint">Kartta bir özelliğe tıkla: en fazla ${tr.max} özellik seç, her hafta gelişimin büyük kısmı onlara gider. Yanındaki çubuk bir sonraki +1'e ne kadar kaldığını, yeşil sayı bu sezonki değişimi gösterir. Gelişim yaşına, potansiyeline, oynadığın dakikalara ve maç puanlarına bağlıdır; 30 yaşından sonra seçtiğin fiziksel özellikler daha yavaş düşer.</div>
      </div>`;

    const bestStars = Math.max(...roles.map(r => r.stars));
    const statusTag = profile.isCaptain ? 'Takım Kaptanı' : profile.ovr >= 78 ? 'Yıldız Oyuncu' : profile.age <= 18 ? 'Altyapı / Genç Yetenek' : 'As Kadro';

    return `
      <div class="fm-card">
        <div class="fm-header">
          <div class="fm-bio">
            <div class="fm-avatar">${renderPlayerAvatarSVG(profile.clubMeta?.c1 || '#10b981')}</div>
            <div>
              <div class="fm-name">
                <span>${nat.flag}</span>
                <span>${escapeHtml(profile.name)}</span>
                <span class="badge badge-role">${D.POSITIONS[profile.pos].code}</span>
                ${profile.isReal ? '<span class="badge badge-info">GERÇEK</span>' : ''}
              </div>
              <div class="fm-subline"><strong>${profile.age} yaş</strong> (${escapeHtml(profile.birthDate || '—')}) · ${escapeHtml(nat.name)}</div>
              <div class="fm-subline">${profile.intlCaps || 0} A Milli / ${profile.intlGoals || 0} gol · ${profile.u21Caps || 0} U21 / ${profile.u21Goals || 0} gol</div>
            </div>
          </div>

          <div class="fm-contract">
            ${profile.clubMeta ? renderCrestSVG(profile.clubMeta, 42) : ''}
            <div class="fm-contract-info">
              <div><strong>${escapeHtml(profile.clubName)}</strong></div>
              <div><span class="pill-subtle" style="padding:1px 7px;">${statusTag}</span> · ${profile.contractYears} yıl sözleşme</div>
              <div>Maaş: <strong>${E.formatEuro(profile.salary)}/yıl</strong> · Değer: <strong>${E.formatEuro(profile.value)}</strong></div>
            </div>
          </div>

          <div class="fm-ability-box">
            <span class="fm-ovr-chip">OVR ${profile.ovr}</span>
            <span class="fm-stars" title="Rol Uygunluğu">${renderStarsText(bestStars)}</span>
            <span class="tb-muted">${escapeHtml(profile.foot || 'Sağ Ayak')} · ${escapeHtml(profile.personality || 'Dengeli')}</span>
          </div>
        </div>

        ${trainBar}
        <div class="fm-body ${tr ? 'is-trainable' : ''}">
          <!-- Column 1: Pitch + Roles -->
          <div>
            <div class="fm-col-title">MEVKİLER</div>
            <div class="fm-pitch-box">
              ${renderFMPitchSVG(profile.pos, profile.secondaryPos, profile.posFam)}
              <div class="fm-pitch-label">${D.POSITIONS[profile.pos].name}${profile.secondaryPos ? ` · İkincil: ${D.POSITIONS[profile.secondaryPos].name}` : ''}</div>
            </div>

            <div class="fm-col-title">ROL VE GÖREV</div>
            <div class="fm-role-list">
              ${roles.map(r => `
                <button type="button" class="fm-role-btn ${r.id === activeRole.id ? 'active' : ''}" data-fm-role="${r.id}">
                  <span class="fm-role-name">${escapeHtml(r.name)}</span>
                  <span class="fm-role-stars">${renderStarsText(r.stars)} <small style="color:var(--text-muted)">(${r.stars.toFixed(1)})</small></span>
                </button>`).join('')}
            </div>

            <div class="fm-legend">
              <span><span class="legend-dot" style="background:#10b981"></span>Kritik</span>
              <span><span class="legend-dot" style="background:#38bdf8"></span>Tercih Edilen</span>
            </div>
          </div>

          <!-- Column 2: Technical (14) -->
          <div>
            <div class="fm-col-title">${isGK ? 'KALECİLİK' : 'TEKNİK'}</div>
            <div class="fm-attr-table">${renderAttrCol(D.FM_ATTRS.technical, true)}</div>
          </div>

          <!-- Column 3: Mental (14) -->
          <div>
            <div class="fm-col-title">ZİHİNSEL (MENTAL)</div>
            <div class="fm-attr-table">${renderAttrCol(D.FM_ATTRS.mental, false)}</div>
          </div>

          <!-- Column 4: Physical (8) + Bio -->
          <div>
            <div class="fm-col-title">FİZİKSEL</div>
            <div class="fm-attr-table">${renderAttrCol(D.FM_ATTRS.physical, false)}</div>
            <div class="fm-phys-meta">
              <div class="fm-phys-row"><span>Boy</span><span>${profile.heightCm || 180} cm</span></div>
              <div class="fm-phys-row"><span>Kilo</span><span>${profile.weightKg || 74} kg</span></div>
              <div class="fm-phys-row"><span>Güçlü Ayak</span><span>${escapeHtml(profile.foot || 'Sağ Ayak')}</span></div>
              <div class="fm-phys-row"><span>Kişilik</span><span>${escapeHtml(profile.personality || 'Dengeli')}</span></div>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderPositionPanel(s) {
    const prof = E.getPositionProfile(s);
    const plan = E.getPositionPlan(s);
    if (!prof || !plan) return '';
    const p = s.player;
    const lvlCls = f => f >= 18 ? 'lv-nat' : f >= 14 ? 'lv-acc' : f >= 10 ? 'lv-comp' : f >= 6 ? 'lv-awk' : 'lv-no';
    const rows = prof.filter(x => (p.pos === 'GK') === (x.pos === 'GK')).map(x => `
      <div class="pos-row ${x.natural ? 'is-nat' : ''} ${x.pos === plan.pos ? 'is-plan' : ''}">
        <span class="pos-code">${escapeHtml(D.POSITIONS[x.pos].code)}</span>
        <span class="pos-name">${escapeHtml(x.name)}${x.apps ? ` <small class="pos-apps" title="Bu sezon bu mevkide oynadığın maç">${x.apps} maç</small>` : ''}${x.pos === plan.pos ? ' <span class="badge badge-info">Hocanın planı</span>' : ''}</span>
        <span class="pos-bar"><span class="${lvlCls(x.fam)}" style="width:${Math.round(Math.min(20, x.fam) * 5)}%"></span></span>
        <span class="pos-lvl ${lvlCls(x.fam)}">${escapeHtml(x.level)}</span>
        <span class="pos-ovr" title="Bu mevkide efektif reytingin">${x.ovr}</span>
      </div>`).join('');
    const stars = plan.role ? renderStarsText(plan.role.stars) : '';
    const myRole = (D.FM_ROLES[p.pos] || []).find(r => r.id === p.preferredRoleId);
    const sameRole = plan.role && plan.pos === p.pos && myRole && myRole.id === plan.role.id;
    return `
      <div class="panel pos-panel">
        <div class="panel-header"><h2>Mevkiler &amp; Hocanın Rolü</h2><span class="panel-meta">Oynadıkça yeni mevkiler açılır</span></div>
        <div class="coach-plan">
          <div><span class="tb-muted">Hoca seni şurada düşünüyor</span><strong>${escapeHtml(D.POSITIONS[plan.pos].name)}${plan.natural ? '' : ` <span class="badge badge-neutral">${escapeHtml(E.famLevel(plan.fam))}</span>`}</strong></div>
          <div><span class="tb-muted">Senden istediği rol</span><strong>${escapeHtml(plan.role ? plan.role.name : '—')} <span class="stars-inline">${stars}</span></strong></div>
          ${plan.reason ? `<p class="tb-muted coach-plan-note">${escapeHtml(plan.reason)}.</p>` : ''}
          ${!sameRole && plan.role ? `<p class="tb-muted coach-plan-note">Senin tercihin ${escapeHtml(myRole ? myRole.name : '—')}; hoca farklı bir rol istiyor. Haftalık gelişimin, hocanın rolündeki kilit özelliklere de kayar.</p>` : ''}
        </div>
        <div class="pos-list">${rows}</div>
        <p class="tb-muted pos-help">Seviyeler: Yabancı → Zorlanır → Tecrübesiz → <strong>Yeterli</strong> (mevki açılır) → Usta → Doğal. Bir sezonun büyük kısmını başka bir mevkide oynarsan ana mevkin değişebilir.</p>
      </div>`;
  }

  function renderDevHistory(p) {
    const hist = (p.ovrHistory || []).slice(-8);
    const cur = { season: 'Bu sezon', age: p.age, from: p.devSeason?.ovr ?? p.ovr, to: p.ovr, club: '' , live: true };
    const rows = [...hist, cur];
    const top = Math.max(p.hiddenPotential ? 0 : 0, ...rows.map(r => r.to), 60);
    return `
      <div class="panel dev-panel">
        <div class="panel-header"><h2>Gelişim Geçmişi</h2><span class="panel-meta">Sezon başı → sezon sonu OVR</span></div>
        <div class="dev-rows">
          ${rows.map(r => {
            const d = r.to - r.from;
            return `<div class="dev-row ${r.live ? 'is-live' : ''}">
              <span class="dev-s">${escapeHtml(r.season)}</span><span class="dev-a">${r.age} yaş</span>
              <span class="dev-bar"><i style="width:${Math.round((r.to / top) * 100)}%"></i></span>
              <span class="dev-o">${r.from} → <strong>${r.to}</strong></span>
              <span class="dev-d ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '+' : ''}${d || '±0'}</span>
            </div>`;
          }).join('')}
        </div>
      </div>`;
  }

  // ═══════════════════════ V6.8 PROFILE PANELS ═══════════════════════
  const shortSeason = lbl => String(lbl).replace(/^20(\d\d)\/(\d\d)$/, '$1/$2');
  function niceTicks(min, max, n = 4) {
    if (max <= min) max = min + 1;
    const raw = (max - min) / n;
    const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * mag).find(st => st >= raw) || raw;
    const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
    const out = [];
    for (let v = lo; v <= hi + step * 0.001; v += step) out.push(Number(v.toFixed(6)));
    return out;
  }
  // Single-series line chart (2px line, 10% wash, end dot with ring, crosshair + tooltip on hover)
  function vzLine(points, { fmt = v => v, zero = false, title = '' } = {}) {
    if (points.length < 2) return '<div class="empty-state vz-empty">Grafik için en az iki sezonluk veri gerekiyor.</div>';
    const W = 520, H = 176, L = 46, R = 50, T = 14, B = 26;
    const vals = points.map(p => p.v);
    const ticks = niceTicks(zero ? 0 : Math.min(...vals), Math.max(...vals));
    const y0 = ticks[0], y1 = ticks[ticks.length - 1];
    const X = i => L + (points.length === 1 ? 0 : i * (W - L - R) / (points.length - 1));
    const Y = v => T + (H - T - B) * (1 - (v - y0) / ((y1 - y0) || 1));
    const path = points.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p.v).toFixed(1)}`).join('');
    const area = `${path}L${X(points.length - 1).toFixed(1)},${Y(y0).toFixed(1)}L${X(0).toFixed(1)},${Y(y0).toFixed(1)}Z`;
    const every = Math.ceil(points.length / 9);
    const bw = (W - L - R) / Math.max(1, points.length - 1);
    const last = points[points.length - 1];
    return `<svg class="vz" viewBox="0 0 ${W} ${H}" role="img" aria-label="${escapeHtml(title)}">
      ${ticks.map(t => `<line class="vz-grid" x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text class="vz-tick" x="${L - 6}" y="${(Y(t) + 3.5).toFixed(1)}" text-anchor="end">${escapeHtml(String(fmt(t)))}</text>`).join('')}
      ${points.map((p, i) => i % every === 0 || i === points.length - 1 ? `<text class="vz-tick" x="${X(i).toFixed(1)}" y="${H - 8}" text-anchor="middle">${escapeHtml(p.label)}</text>` : '').join('')}
      <path class="vz-area" d="${area}"/>
      <path class="vz-line" d="${path}"/>
      <circle class="vz-dot" cx="${X(points.length - 1).toFixed(1)}" cy="${Y(last.v).toFixed(1)}" r="4"/>
      <text class="vz-end" x="${(X(points.length - 1) + 8).toFixed(1)}" y="${(Y(last.v) + 4).toFixed(1)}">${escapeHtml(String(fmt(last.v)))}</text>
      ${points.map((p, i) => `<g class="vz-hit" data-tip="${escapeHtml(p.tip || `${p.label}: ${fmt(p.v)}`)}">
        <rect x="${(X(i) - bw / 2).toFixed(1)}" y="${T}" width="${bw.toFixed(1)}" height="${H - T - B}" fill="transparent"/>
        <line class="vz-x" x1="${X(i).toFixed(1)}" x2="${X(i).toFixed(1)}" y1="${T}" y2="${H - B}"/>
        <circle class="vz-hdot" cx="${X(i).toFixed(1)}" cy="${Y(p.v).toFixed(1)}" r="4"/>
      </g>`).join('')}
    </svg>`;
  }
  // Stacked columns: goals (series 1) + assists (series 2), 2px surface gap, rounded top
  function vzStack(rows, W = 520, H = 176) {
    if (!rows.length) return '<div class="empty-state vz-empty">İlk sezonun bitince burada sezon sezon gol ve asistlerin görünecek.</div>';
    const L = 34, R = 10, T = 18, B = 26;
    const max = Math.max(4, ...rows.map(r => r.g + r.a));
    const ticks = niceTicks(0, max);
    const top = ticks[ticks.length - 1];
    const Y = v => T + (H - T - B) * (1 - v / top);
    const band = (W - L - R) / rows.length;
    const bw = Math.min(24, band * 0.62);
    const every = Math.ceil(rows.length / 9);
    const rr = (x, y, w, h, r) => h <= 0 ? '' : h < r ? `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>` : `<path d="M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z"/>`;
    return `<svg class="vz" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sezon sezon gol ve asist">
      ${ticks.map(t => `<line class="vz-grid" x1="${L}" x2="${W - R}" y1="${Y(t).toFixed(1)}" y2="${Y(t).toFixed(1)}"/><text class="vz-tick" x="${L - 6}" y="${(Y(t) + 3.5).toFixed(1)}" text-anchor="end">${t}</text>`).join('')}
      ${rows.map((r, i) => {
        const cx = L + band * i + band / 2, x = +(cx - bw / 2).toFixed(1);
        const yG = Y(r.g), yA = Y(r.g + r.a);
        const gTop = r.a > 0;
        const gH = Math.max(0, Y(0) - yG), aH = Math.max(0, yG - yA - (r.g > 0 ? 2 : 0));
        return `<g class="vz-hit" data-tip="${escapeHtml(`${r.label} · ${r.club}: ${r.g} gol, ${r.a} asist · ${r.apps} maç${r.avg ? ' · ort ' + r.avg : ''}`)}">
          <rect x="${(cx - band / 2).toFixed(1)}" y="${T}" width="${band.toFixed(1)}" height="${H - T - B}" fill="transparent"/>
          <g class="vz-s1">${gTop ? `<rect x="${x}" y="${yG.toFixed(1)}" width="${bw.toFixed(1)}" height="${gH.toFixed(1)}"/>` : rr(x, +yG.toFixed(1), +bw.toFixed(1), +gH.toFixed(1), 4)}</g>
          <g class="vz-s2">${rr(x, +yA.toFixed(1), +bw.toFixed(1), +aH.toFixed(1), 4)}</g>
          ${r.g + r.a > 0 ? `<text class="vz-cap" x="${cx.toFixed(1)}" y="${(yA - 5).toFixed(1)}" text-anchor="middle">${r.g + r.a}</text>` : ''}
          ${i % every === 0 || i === rows.length - 1 ? `<text class="vz-tick" x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${escapeHtml(r.label)}</text>` : ''}
        </g>`;
      }).join('')}
    </svg>`;
  }
  function bindVizTips(root) {
    let tip = document.getElementById('vz-tip');
    if (!tip) { tip = document.createElement('div'); tip.id = 'vz-tip'; tip.className = 'vz-tip hidden'; document.body.appendChild(tip); }
    root.querySelectorAll('.vz-hit').forEach(g => {
      g.addEventListener('mouseenter', () => { tip.textContent = g.dataset.tip; tip.classList.remove('hidden'); });
      g.addEventListener('mousemove', e => { tip.style.left = Math.min(window.innerWidth - tip.offsetWidth - 8, e.clientX + 14) + 'px'; tip.style.top = (e.clientY - 34) + 'px'; });
      g.addEventListener('mouseleave', () => tip.classList.add('hidden'));
    });
  }
  function renderCareerCharts(s) {
    const p = s.player;
    const ovrPts = (p.ovrHistory || []).map(h => ({ label: shortSeason(h.season), v: h.to, tip: `${h.season} (${h.age} yaş${h.club ? ', ' + h.club : ''}): OVR ${h.from} → ${h.to}` }));
    ovrPts.push({ label: 'Şimdi', v: p.ovr, tip: `Şu an: OVR ${p.ovr}` });
    if (ovrPts.length === 1 && p.devSeason) ovrPts.unshift({ label: 'Başlangıç', v: p.devSeason.ovr, tip: `Sezon başı: ${p.devSeason.ovr}` });
    const valPts = (p.valueHistory || []).map(h => ({ label: shortSeason(h.season), v: Math.round(h.value), tip: `${h.season} (${h.club}): ${E.formatEuro(h.value)}` }));
    valPts.push({ label: 'Şimdi', v: Math.round(p.value || 0), tip: `Şu an: ${E.formatEuro(p.value || 0)}` });
    const plog = (s.careerLog || []).filter(x => x.mode === 'player');
    const st = p.seasonStats || {};
    const bars = plog.slice(-14).map(x => ({ label: shortSeason(x.season), club: x.club, g: x.goals || 0, a: x.assists || 0, apps: x.apps || 0, avg: x.avgRating }));
    if ((st.apps || 0) > 0) bars.push({ label: 'Bu sz.', club: E.getCurrentClub(s).short || E.getCurrentClub(s).name, g: st.goals || 0, a: st.assists || 0, apps: st.apps, avg: st.ratingCount ? (st.ratingSum / st.ratingCount).toFixed(2) : null });
    const fmtVal = v => v >= 1e6 ? `€${(v / 1e6).toFixed(v >= 1e7 ? 0 : 1)}M` : v >= 1e3 ? `€${Math.round(v / 1e3)}K` : `€${v}`;
    return `
      <div class="panel viz-panel">
        <div class="panel-header"><h2>Kariyer Grafikleri</h2><span class="panel-meta">Üzerine gel: sezon detayı</span></div>
        <div class="viz-grid">
          <figure class="viz-fig"><figcaption>Genel Reyting (OVR)</figcaption>${vzLine(ovrPts, { title: 'Sezon sonu OVR' })}</figure>
          <figure class="viz-fig"><figcaption>Piyasa Değeri</figcaption>${vzLine(valPts, { fmt: fmtVal, zero: true, title: 'Piyasa değeri' })}</figure>
          <figure class="viz-fig viz-wide"><figcaption>Sezon Sezon Gol + Asist
            <span class="vz-legend"><i class="sw s1"></i>Gol <i class="sw s2"></i>Asist</span></figcaption>${vzStack(bars, 1060, 190)}</figure>
        </div>
        <p class="rules-line">Değerlerin tablo hâli: aşağıdaki "Sezon Sezon Kariyer Kütüğü" ve "Transfer Geçmişi".</p>
      </div>`;
  }
  const JOIN_LBL = { transfer: 'Transfer', loan: 'Kiralık', renewal: 'Uzatma', free: 'Serbest', youth: 'Altyapı' };
  function renderTransferHistory(s) {
    const p = s.player;
    const rows = (p.clubHistory || []).map(h => ({ ...h }));
    if (p.spell) {
      const ct = p.careerTotals;
      rows.push({ clubId: p.spell.clubId, name: E.getClubMeta(p.spell.clubId).name, from: p.spell.from, to: null, apps: ct.apps - p.spell.apps0, goals: ct.goals - p.spell.goals0, assists: ct.assists - p.spell.assists0, fee: p.spell.fee || 0, joinHow: p.spell.how || (p.spell.loan ? 'loan' : null), fromClub: p.spell.fromClub || null, current: true });
    }
    if (!rows.length) return '';
    const totalFee = rows.reduce((a, r) => a + (r.fee || 0), 0);
    return `
      <div class="panel">
        <div class="panel-header"><h2>Transfer Geçmişi</h2><span class="panel-meta">Toplam bonservis: ${E.formatEuro(totalFee)}</span></div>
        <div class="table-wrap"><table class="data-table">
          <thead><tr><th>Dönem</th><th>Kulüp</th><th>Nereden</th><th>Tür</th><th class="num-col">Bonservis</th><th class="num-col">Maç</th><th class="num-col">Gol</th><th class="num-col">Asist</th></tr></thead>
          <tbody>${rows.slice().reverse().map(r => `<tr class="${r.current ? 'row-current' : ''}">
            <td>${r.from}${r.to ? '–' + r.to : ' → '}${r.current ? ' <span class="badge badge-role">ŞU AN</span>' : ''}</td>
            <td><strong>${escapeHtml(r.name)}</strong></td>
            <td class="tb-muted">${escapeHtml(r.fromClub || (r.from === rows[0].from && !r.joinHow ? 'Kariyer başlangıcı' : '—'))}</td>
            <td>${escapeHtml(JOIN_LBL[r.joinHow] || (r.how === 'loan' ? 'Kiralık' : r.joinHow ? r.joinHow : '—'))}</td>
            <td class="num-col">${r.fee ? E.formatEuro(r.fee) : (r.joinHow === 'loan' ? '—' : r.joinHow ? 'Bedelsiz' : '—')}</td>
            <td class="num-col">${r.apps || 0}</td><td class="num-col">${r.goals || 0}</td><td class="num-col">${r.assists || 0}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>`;
  }
  function renderTraitsPanel(s) {
    const p = s.player;
    const traits = E.getTraitProfile(s);
    const a = p.adapt;
    const cName = a ? (D.COUNTRIES[a.country]?.name || a.country) : '';
    return `
      <div class="panel traits-panel">
        <div class="panel-header"><h2>Kişilik &amp; Gizli Özellikler</h2><span class="panel-meta">${traits.filter(t => t.known).length}/${traits.length} keşfedildi</span></div>
        <div class="trait-list">
          ${traits.map(t => `<div class="trait-row ${t.known ? (t.good ? 'is-good' : 'is-plain') : 'is-hidden'}">
            <span class="trait-name">${escapeHtml(t.name)}</span>
            <span class="trait-val">${t.known ? escapeHtml(t.level) : '? Henüz bilinmiyor'}</span>
          </div>`).join('')}
        </div>
        <p class="rules-line">Gizli özellikler zamanla ortaya çıkar: büyük maçlar, istikrarlı sezonlar, sakatlık geçmişi, yurt dışı deneyimi. Kişisel fizyoterapist sakatlık yatkınlığını hemen ölçer.</p>
        ${a ? `<div class="adapt-box ${p.homesick ? 'is-warn' : ''}">
          <div class="adapt-head"><strong>${escapeHtml(cName)} Uyumu</strong><span>%${Math.round(a.level)}${p.homesick ? ' · Sıla hasreti' : ''}</span></div>
          <div class="prog-track"><i style="width:${Math.round(a.level)}%"></i></div>
          <span class="adapt-sub">${a.weeks}. hafta · %80'de uyum tamamlanır. Dil kursu ve aile desteği süreci hızlandırır; uyum düşükken maç performansın ve hocanın gözündeki yerin etkilenir.</span>
        </div>` : ''}
      </div>`;
  }
  function renderNationalPanel(s) {
    const p = s.player, ct = p.careerTotals;
    const nat = D.BIRTH_NATIONS[s.nationality] || D.BIRTH_NATIONS.TR;
    const thr = E.natThreshold(nat);
    const log = (p.intl?.log || []).slice(0, 8);
    const status = p.intlRetired ? 'Milli takımı bıraktın' : p.natCaptain ? 'Kaptan' : p.isNationalRegular ? 'Kadronun değişmezi' : (p.intl?.streak || 0) > 0 ? 'Kadroda' : ct.intlCaps > 0 ? 'Kadro dışı' : 'Henüz çağrılmadın';
    return `
      <div class="panel nat-panel">
        <div class="panel-header"><h2>${nat.flag} ${escapeHtml(nat.name)} Milli Takımı</h2><span class="panel-meta">${escapeHtml(status)}</span></div>
        <div class="nat-kpis">
          <div><span class="v">${ct.intlCaps || 0}</span><span class="k">A Maç</span></div>
          <div><span class="v">${ct.intlGoals || 0}</span><span class="k">A Gol</span></div>
          <div><span class="v">${ct.u21Caps || 0}</span><span class="k">U21 Maç</span></div>
          <div><span class="v">${p.natCaptain ? 'Evet' : '—'}</span><span class="k">Kaptanlık</span></div>
        </div>
        <p class="rules-line">Milli aralar: Eylül, Ekim, Kasım ve Mart. Hoca kulübünde düzenli oynayan, formda ve yaklaşık ${thr}+ OVR oyuncuları çağırır; kulübünde süre alamazsan kadro dışı kalırsın.</p>
        ${log.length ? `<div class="table-wrap"><table class="data-table nat-log">
          <thead><tr><th>Dönem</th><th>Organizasyon</th><th>Rakip</th><th class="num-col">Skor</th><th>Rol</th><th class="num-col">Dk</th><th class="num-col">G</th></tr></thead>
          <tbody>${log.map(x => `<tr class="${x.role === 'bench' ? 'row-dim' : ''}"><td>${escapeHtml(x.month)} ${escapeHtml(shortSeason(x.season))}</td><td class="tb-muted">${escapeHtml(x.comp)}</td><td>${x.flag || ''} ${escapeHtml(x.opp)}</td><td class="num-col"><span class="res-chip res-${x.res}">${x.res}</span> ${x.sc}</td><td>${x.role === 'start' ? 'İlk 11' : x.role === 'sub' ? 'Yedekten' : 'Kulübe'}</td><td class="num-col">${x.mins || '—'}</td><td class="num-col">${x.g || ''}</td></tr>`).join('')}</tbody>
        </table></div>` : '<div class="empty-state">Milli ara maç kaydın yok.</div>'}
      </div>`;
  }
  function renderRecordsPanel(s) {
    const p = s.player;
    const r = E.getClubRecords(s, s.clubId);
    const ms = (p.milestones || []).slice(-10).reverse();
    const list = (title, x, unit) => `<div class="rec-list">
      <h3>${title}</h3>
      <ol>${x.top.map((e, i) => `<li class="${e.isUser ? 'is-user' : ''}"><span class="rk">${i + 1}</span><span class="nm">${escapeHtml(e.name)}${e.era ? ` <small>${e.era}'ler</small>` : ''}</span><span class="vl">${e.v}</span></li>`).join('')}</ol>
      <span class="rec-me">${x.rank && x.rank <= 10 ? `Sen ${x.rank}. sıradasın (${x.mine} ${unit}).` : `Sen: ${x.mine} ${unit}${x.rank ? ` · ${x.rank}. sıra` : ''} · ilk 10 için ${x.toTen} ${unit} daha.`}</span>
    </div>`;
    return `
      <div class="panel rec-panel">
        <div class="panel-header"><h2>Rekorlar &amp; Kilometre Taşları</h2><span class="panel-meta">${escapeHtml(r ? r.club : '')} tüm zamanlar</span></div>
        ${r ? `<div class="rec-grid">${list('En Çok Gol', r.goals, 'gol')}${list('En Çok Maç', r.apps, 'maç')}</div>` : ''}
        <h3 class="ms-h">Kilometre Taşları</h3>
        ${ms.length ? `<div class="ms-list">${ms.map(m => `<div class="ms-item"><strong>${escapeHtml(m.label)}</strong><span>${escapeHtml(m.club)} · ${escapeHtml(m.season)} · ${m.age} yaş</span></div>`).join('')}</div>` : '<div class="empty-state">İlk maçın, ilk golün… hepsi burada birikecek.</div>'}
      </div>`;
  }
  function renderWorldAwardsPanel() {
    const W = STATE.worldAwards || [];
    if (!W.length) return `<div class="panel"><div class="panel-header"><h2>Dünya Futbolu · Altın Top &amp; Altın Ayakkabı</h2></div><div class="empty-state">İlk sezon sonunda (Haziran) Altın Top ve Altın Ayakkabı sahiplerini bulur. Avrupa'nın üst liglerinde gol, puan ve kupalarla adını listeye yazdır.</div></div>`;
    const w = W[0];
    const block = (title, list, val, head) => `<div class="leader-block"><div class="leader-head"><span>${title}</span><span>${head}</span></div><ol class="leader-list">${list.map((x, i) => `
          <li class="${x.isUser ? 'is-me' : ''} ${i === 0 ? 'is-lead' : ''}"><span class="ll-rank">${i + 1}</span><span class="ll-name">${(D.BIRTH_NATIONS[x.nat] || {}).flag || ''} ${escapeHtml(x.name)}${x.isUser ? ' <span class="badge badge-role">SEN</span>' : ''}<small>${escapeHtml(x.club)} · ${x.goals} gol · ${x.assists} asist · ort ${Number(x.avg).toFixed(2)}</small></span><span class="ll-val">${val(x)}</span></li>`).join('')}</ol></div>`;
    return `
      <div class="panel world-panel">
        <div class="panel-header"><h2>Dünya Futbolu · ${escapeHtml(w.season)}</h2><span class="panel-meta">${w.userBallon ? `Altın Top'ta ${w.userBallon}. oldun` : 'Altın Top aday listesinde yoksun'}${w.userShoe ? ` · Altın Ayakkabı ${w.userShoe}.` : ''}</span></div>
        <div class="leader-grid">
          ${block('Altın Top · İlk 10', w.ballon, y => Math.round(y.score), 'Puan')}
          ${block('Altın Ayakkabı · İlk 10', w.shoe, y => `${y.leagueGoals} <small>(${y.pts}p)</small>`, 'Lig golü')}
        </div>
        <p class="rules-line">Altın Top: puan ortalaması, gol/asist (lig gücüyle ağırlıklı), lig ve Şampiyonlar Ligi şampiyonlukları, milli turnuva. Altın Ayakkabı: Avrupa üst liglerinde lig golü × lig katsayısı (2 / 1.5 / 1).</p>
        ${W.length > 1 ? `<details class="tots-more"><summary>Geçmiş kazananlar</summary><div class="table-wrap"><table class="data-table"><thead><tr><th>Sezon</th><th>Altın Top</th><th>Altın Ayakkabı</th><th class="num-col">Senin sıran</th></tr></thead><tbody>${W.map(x => `<tr><td>${escapeHtml(x.season)}</td><td>${escapeHtml(x.ballon[0].name)} <small class="tb-muted">${escapeHtml(x.ballon[0].club)}</small></td><td>${x.shoe[0] ? `${escapeHtml(x.shoe[0].name)} (${x.shoe[0].leagueGoals})` : '—'}</td><td class="num-col">${x.userBallon || '—'}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
      </div>`;
  }
  function leagueRankLine(s) {
    const r = E.getLeagueRanks ? E.getLeagueRanks(s) : null;
    if (!r) return '';
    const it = (lbl, v, of) => `<span class="lr-item"><b>${v ? v + '.' : '—'}</b> ${lbl}${of ? `<small>/${of}</small>` : ''}</span>`;
    return `<div class="league-rank-line"><span class="lr-h">${escapeHtml(r.league)} oyuncuları arasında:</span>${it('Gol', r.goals, r.of)}${it('Asist', r.assists, r.of)}${it('Skor katkısı', r.ga, r.of)}${it('Ort. puan', r.rating, r.ratedOf)}</div>`;
  }
  function injuryRehabHtml(s) {
    const p = s.player;
    const total = Math.max(p.injuryTotal || p.injuryWeeksLeft, p.injuryWeeksLeft);
    const done = total - p.injuryWeeksLeft;
    const pct = Math.round(done * 100 / Math.max(1, total));
    const phase = pct < 30 ? 'Tedavi & dinlenme' : pct < 65 ? 'Rehabilitasyon' : pct < 90 ? 'Bireysel antrenman' : 'Takımla çalışmaya dönüş';
    return `<div class="injury-banner rehab">
      <div class="rehab-top"><strong>Sakatlık:</strong> ${escapeHtml(p.injuryName)}${p.injuryPart ? ` <span class="badge badge-danger">${escapeHtml(p.injuryPart)}</span>` : ''} — dönüşe <strong>${p.injuryWeeksLeft} hafta</strong>. Bu hafta tribündesin.</div>
      <div class="prog-track rehab-track" aria-label="Rehabilitasyon ilerlemesi"><i style="width:${pct}%"></i></div>
      <div class="rehab-sub"><span>${phase}</span><span>%${pct} · ${done}/${total} hafta</span></div>
    </div>`;
  }

  function openPlayerCardModal(pl, club) {
    const profile = E.buildInspectablePlayer(pl, club);
    let selRole = profile.roleRatings[0]?.id;

    const renderInModal = () => {
      openModal(`${profile.name} — Oyuncu Profili (1–20)`, renderFMPlayerCard(profile, selRole), '<button type="button" class="btn-secondary" id="btn-close-pcard">Kapat</button>', true);
      document.getElementById('btn-close-pcard').addEventListener('click', closeModal);
      document.querySelectorAll('#modal-body [data-fm-role]').forEach(btn => {
        btn.addEventListener('click', () => {
          selRole = btn.dataset.fmRole;
          renderInModal();
        });
      });
    };
    renderInModal();
  }

  /* -------------------- TAB 3: PROFILE & STATS -------------------- */
  function renderProfileTab() {
    const s = STATE;
    const isMgr = s.mode === 'manager';
    E.ensurePlayerFM(s);
    const p = s.player;
    const m = s.manager;
    const club = E.getCurrentClub(s);
    const nat = D.BIRTH_NATIONS[s.nationality] || D.BIRTH_NATIONS.TR;
    const root = document.getElementById('profile-content');

    let topSectionHtml = '';
    if (!isMgr) {
      const userProfile = {
        name: s.name,
        nat: s.nationality,
        pos: p.pos,
        secondaryPos: p.secondaryPos,
        posFam: p.posFam,
        age: p.age,
        ovr: p.ovr,
        birthDate: p.birthDate,
        heightCm: p.heightCm,
        weightKg: p.weightKg,
        foot: p.foot,
        personality: p.personality,
        salary: p.salary,
        value: p.value,
        contractYears: p.contractYears,
        clubName: club.name,
        clubMeta: club,
        isCaptain: p.isCaptain,
        isReal: false,
        fmAttrs: p.fmAttrs,
        intlCaps: p.careerTotals.intlCaps,
        intlGoals: p.careerTotals.intlGoals,
        u21Caps: p.careerTotals.u21Caps || 0,
        u21Goals: p.careerTotals.u21Goals || 0,
        train: {
          targets: p.trainTargets || [], prog: p.fmProg || {}, base: p.fmSeasonBase || {}, max: E.MAX_TRAIN_TARGETS,
          intensity: p.trainingIntensity || 'normal', seasonFrom: p.devSeason?.ovr ?? p.ovr,
          labels: Object.fromEntries([...D.FM_ATTRS.technical, ...D.FM_ATTRS.mental, ...D.FM_ATTRS.physical])
        }
      };
      topSectionHtml = renderFMPlayerCard(userProfile, p.preferredRoleId) + renderPositionPanel(s) + renderDevHistory(p) + renderCareerCharts(s)
        + `<div class="grid-2">${renderTraitsPanel(s)}${renderNationalPanel(s)}</div>` + renderRecordsPanel(s);
    } else {
      const mgrAttrsHtml = Object.entries(D.MANAGER_ATTR_LABELS).map(([k, lbl]) => renderAttrCard(lbl, m.attrs[k])).join('');
      topSectionHtml = `
        <div class="panel">
          <div class="panel-header">
            <h2>Teknik Direktör Özellikleri</h2>
            <span class="panel-meta">Aktif Sistem: ${E.getTactic(m.tacticId).name}</span>
          </div>
          <div class="attr-grid">${mgrAttrsHtml}</div>
        </div>`;
    }

    root.innerHTML = `
      <div class="section-stack">
        ${topSectionHtml}

        <div class="kpi-strip">
          <div class="kpi-box">
            <span class="k">${isMgr ? 'Teknik Direktör Puanı' : 'Sezon Performansı'}</span>
            <span class="v" style="color:var(--accent)">${isMgr ? m.rating : `${p.seasonStats.apps} Maç`}</span>
            <span class="sub">${isMgr ? `${D.LICENSES[s.licenseLevel].name} Lisansı` : `${(p.seasonStats.minutes || 0).toLocaleString('tr-TR')} dk · ${p.seasonStats.goals} Gol · ${p.seasonStats.assists} Asist · Ort ${p.seasonStats.ratingCount ? (p.seasonStats.ratingSum / p.seasonStats.ratingCount).toFixed(2) : '—'}`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">${isMgr ? 'Kariyer Galibiyeti' : 'Kariyer Toplamı'}</span>
            <span class="v">${isMgr ? `${m.careerRecord.w} / ${m.careerRecord.p}` : `${p.careerTotals.apps} Maç`}</span>
            <span class="sub">${isMgr ? `${m.careerRecord.d}B · ${m.careerRecord.l}M` : `${(p.careerTotals.minutes || 0).toLocaleString('tr-TR')} dk · ${p.careerTotals.goals} Gol · ${p.careerTotals.assists} Asist`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">Milli Takım (${nat.flag} ${nat.name})</span>
            <span class="v">${isMgr ? `Ün ${s.reputation}/99` : `${p.careerTotals.intlCaps} A · ${p.careerTotals.u21Caps || 0} U21`}</span>
            <span class="sub">${isMgr ? 'Uluslararası Teknik İtibar' : `${p.careerTotals.intlGoals} A Gol · ${p.careerTotals.u21Goals || 0} U21 Gol`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">Kupa Müzesi</span>
            <span class="v" style="color:var(--amber)">${s.trophies.length} Kupa</span>
            <span class="sub">${s.awards.length} bireysel ödül</span>
          </div>
        </div>

        ${!isMgr ? renderSeasonDetailPanel(s) : ''}

        <div class="panel">
          <div class="panel-header">
            <h2>Sezon Sezon Kariyer Kütüğü</h2>
            <span class="panel-meta">${s.careerLog.length} tamamlanan sezon</span>
          </div>
          ${s.careerLog.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Sezon</th><th>Rol</th><th>Kulüp</th><th>Lig</th><th class="num-col">OVR</th><th class="num-col">Maç</th><th class="num-col">Dk</th><th class="num-col">Gol / G-B-M</th><th class="num-col">Asist / P</th><th class="num-col">Ort / Sıra</th><th>Notlar</th></tr>
                </thead>
                <tbody>
                  ${s.careerLog.slice().reverse().map(row => `
                    <tr>
                      <td><strong>${escapeHtml(row.season)}</strong></td>
                      <td><span class="badge ${row.mode === 'manager' ? 'badge-manager' : 'badge-role'}">${row.mode === 'manager' ? 'TD' : 'OYN'}</span></td>
                      <td>${escapeHtml(row.club)}</td>
                      <td class="tb-muted">${escapeHtml(row.league)}</td>
                      <td class="num-col">${row.ovr}</td>
                      <td class="num-col">${row.apps}${row.starts !== undefined && row.mode !== 'manager' ? `<small class="tb-muted"> (${row.starts})</small>` : ''}</td>
                      <td class="num-col">${row.minutes !== undefined && row.mode !== 'manager' ? row.minutes.toLocaleString('tr-TR') : '—'}</td>
                      <td class="num-col">${row.goals}</td>
                      <td class="num-col">${row.assists}</td>
                      <td class="num-col">${row.avgRating}</td>
                      <td>${escapeHtml(row.notes)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>` : '<div class="empty-state">İlk sezon tamamlandığında kariyer kütüğün burada oluşacak.</div>'}
        </div>

        ${!isMgr ? renderTransferHistory(s) : ''}

        <div class="grid-2">
          <div class="panel">
            <div class="panel-header"><h2>Kupa Müzesi &amp; Ödüller</h2><span class="panel-meta">${s.trophies.length + s.awards.length} başarı</span></div>
            ${(s.trophies.length || s.awards.length) ? `
              <div class="trophy-grid">
                ${s.trophies.map(t => `<div class="trophy-card"><span class="trophy-icon">${t.type === 'euro' ? '' : t.type === 'intl' ? '' : ''}</span><div><div class="trophy-name">${escapeHtml(t.name)}</div><div class="trophy-meta">${escapeHtml(t.club)} · ${escapeHtml(t.season)}</div></div></div>`).join('')}
                ${s.awards.map(a => `<div class="trophy-card"><span class="trophy-icon"></span><div><div class="trophy-name">${escapeHtml(a.name)}</div><div class="trophy-meta">${escapeHtml(a.club)} · ${escapeHtml(a.season)}</div></div></div>`).join('')}
              </div>` : '<div class="empty-state">Müze henüz boş. İlk kupan seni bekliyor!</div>'}
          </div>
          <div class="panel">
            <div class="panel-header"><h2>Sakatlık Geçmişi</h2><span class="panel-meta">${p.injuryHistory.length} kayıt</span></div>
            ${p.injuryHistory.length ? `
              <div class="card-list">
                ${p.injuryHistory.map(inj => `<div class="action-row"><div class="action-row-info"><strong>${escapeHtml(inj.name)}${inj.recur ? ' <span class="badge badge-warn">TEKRAR</span>' : ''}</strong><span>${inj.part ? escapeHtml(inj.part) + ' · ' : ''}${escapeHtml(inj.club)} · ${escapeHtml(inj.season)}</span></div><span class="badge badge-danger">${inj.weeks} Hafta</span></div>`).join('')}
              </div>` : '<div class="empty-state">Henüz sakatlık geçmişin yok. Vücuduna iyi bak!</div>'}
          </div>
        </div>
      </div>`;

    // Interactive FM Role selector inside Profile tab
    root.querySelectorAll('[data-fm-role]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.player.preferredRoleId = btn.dataset.fmRole;
        E.saveToSlot(STATE);
        renderProfileTab();
      });
    });
    // Weekly training: click attributes on your own card
    root.querySelectorAll('[data-train-attr]').forEach(row => {
      const act = () => {
        const r = E.toggleTrainingTarget(STATE, row.dataset.trainAttr);
        if (r.error) { showToast(r.error, 'warn'); return; }
        renderProfileTab();
      };
      row.addEventListener('click', act);
      row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
    bindVizTips(root);
    root.querySelectorAll('[data-card-intensity]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.player.trainingIntensity = btn.dataset.cardIntensity;
        E.saveToSlot(STATE);
        renderProfileTab();
      });
    });
  }

  function renderSeasonDetailPanel(s) {
    const sm = E.getSeasonSummary(s);
    const p = s.player;
    const isGK = p.pos === 'GK';
    const tile = (k, v, sub = '') => `<div class="perf-tile"><span class="pt-v">${v}</span><span class="pt-k">${k}</span>${sub ? `<span class="pt-s">${sub}</span>` : ''}</div>`;
    const avail = sm.availableMinutes;
    const minShare = avail ? Math.round(sm.minutes * 100 / avail) : 0;
    const tiles = [
      tile('Maç', sm.apps, `${sm.starts} ilk 11 · ${sm.subApps} yedekten`),
      tile('Dakika', sm.minutes.toLocaleString('tr-TR'), `Ø ${sm.minsPerGame} dk · %${minShare} süre`),
      tile('Gol', sm.goals, sm.minsPerGoal ? `${sm.minsPerGoal} dk'da bir` : '—'),
      tile('Asist', sm.assists, `${sm.keyPasses} kilit pas`),
      tile('Ort. Puan', sm.avgRating !== null ? sm.avgRating.toFixed(2) : '—', `${sm.motm} kez maçın adamı`),
      tile('G+A / 90', sm.gaPer90, sm.minsPerGA ? `${sm.minsPerGA} dk'da bir skor katkısı` : '—'),
      ...(isGK
        ? [tile('Kurtarış', sm.saves), tile('Gol Yemeden', sm.cleanSheets, 'maç')]
        : [tile('Şut', sm.shots, `${sm.shotsOnTarget} isabetli${sm.shotAcc !== null ? ` · %${sm.shotAcc}` : ''}`), tile('xG', sm.xg.toFixed(2), `${(sm.goals - sm.xg) >= 0 ? '+' : ''}${(sm.goals - sm.xg).toFixed(2)} fark`)]),
      tile('Pas İsabeti', sm.passAcc !== null ? `%${sm.passAcc}` : '—', `${sm.passesCompleted}/${sm.passes}`),
      tile('Çalım', sm.dribbles),
      tile('Top Kapma', sm.tackles, `${sm.interceptions} araya girme`),
      tile('Koşu', `${sm.distance.toFixed(0)} km`),
      tile('Kart', `${sm.yellow}${IC.yellow} ${sm.red}${IC.red}`),
      tile('Kulübede Kaldı', sm.benchApps, 'maç'),
      tile('Kadro Dışı', sm.squadOut || 0, 'maç'),
      tile('Sakatlık', sm.injuryWeeks, 'hafta')
    ];
    const log = sm.log.slice().reverse();
    const roleLbl = (x) => x.role === 'start' ? (x.off !== null && x.off !== undefined ? `İlk 11 → ${x.off}'` : 'İlk 11')
      : x.role === 'sub' ? `${IC.up} ${x.on}'` : x.role === 'bench' ? 'Kulübe' : x.role === 'squad_out' ? 'Kadro dışı' : x.role === 'injured' ? 'Sakat' : x.role === 'suspended' ? 'Cezalı' : '—';
    const posTag = (x) => x.pos && x.pos !== p.pos ? ` <span class="badge badge-neutral" title="Ana mevkin dışında oynadın">${escapeHtml(D.POSITIONS[x.pos]?.code || x.pos)}</span>` : '';
    return `
      <div class="panel">
        <div class="panel-header">
          <h2>Bu Sezon — Detaylı İstatistikler</h2>
          <span class="panel-meta">${escapeHtml(E.getSeasonLabel(s))}${sm.legacyEstimate ? ' · eski kayıt: önceki dakikalar tahmini' : ''}</span>
        </div>
        <div class="perf-grid season">${tiles.join('')}</div>
        ${leagueRankLine(s)}
        ${log.length ? `
          <div class="table-wrap match-log-wrap">
            <table class="data-table match-log">
              <thead><tr><th>Hf</th><th>Rakip</th><th class="num-col">Skor</th><th>Rol</th><th class="num-col">Dk</th><th class="num-col">G</th><th class="num-col">A</th><th class="num-col">Puan</th></tr></thead>
              <tbody>
                ${log.map(x => `
                  <tr class="${x.role === 'bench' || x.role === 'injured' || x.role === 'squad_out' || x.role === 'suspended' ? 'row-dim' : ''}">
                    <td>${x.w}</td>
                    <td>${x.home ? '' : '@ '}${escapeHtml(x.opp)}</td>
                    <td class="num-col"><span class="res-chip res-${x.res}">${x.res}</span> ${x.sc}</td>
                    <td>${roleLbl(x)}${posTag(x)}${x.motm ? ' <span class="badge badge-manager">MA</span>' : ''}${x.rc ? ' ' + IC.red : x.y ? ' ' + IC.yellow : ''}</td>
                    <td class="num-col">${x.min || '—'}</td>
                    <td class="num-col">${x.g || ''}</td>
                    <td class="num-col">${x.a || ''}</td>
                    <td class="num-col">${x.r ? `<span class="rating-pill ${ratingClass(x.r)}">${x.r}</span>` : '—'}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>` : '<div class="empty-state">Bu sezon henüz lig maçı oynanmadı.</div>'}
      </div>`;
  }

  function renderAttrCard(name, val) {
    const cls = val >= 78 ? 'high' : val >= 64 ? 'mid' : 'low';
    return `<div class="attr-card"><div class="attr-top"><span class="attr-name">${escapeHtml(name)}</span><span class="attr-val ${cls}">${val}</span></div><div class="progress-track"><div class="progress-fill ${val < 60 ? 'bad' : val < 72 ? 'warn' : ''}" style="width:${val}%"></div></div></div>`;
  }

  /* -------------------- TAB 4: FINANCE, INVESTMENTS & LIFE -------------------- */
  function renderLifeTab() {
    const s = STATE;
    const isMgr = s.mode === 'manager';
    const age = isMgr ? s.manager.age : s.player.age;
    const totalWealth = calcTotalWealth(s);
    const nextLic = D.LICENSES[s.licenseLevel + 1];
    const root = document.getElementById('life-content');

    root.innerHTML = `
      <div class="section-stack">
        <div class="kpi-strip">
          <div class="kpi-box"><span class="k">Banka Nakdi</span><span class="v" style="color:var(--accent)">${E.formatEuroFull(s.finance.cash)}</span><span class="sub">Kullanılabilir bakiye</span></div>
          <div class="kpi-box"><span class="k">Yıllık Net Maaş</span><span class="v">${E.formatEuroFull(isMgr ? s.manager.salary : s.player.salary)}</span><span class="sub">Sezon sonu hesaplanır</span></div>
          <div class="kpi-box"><span class="k">Pasif Kira Geliri</span><span class="v" style="color:var(--info)">${E.formatEuroFull(s.finance.passiveIncome)}/yıl</span><span class="sub">Yatırımlardan</span></div>
          <div class="kpi-box"><span class="k">Toplam Şahsi Servet</span><span class="v" style="color:var(--amber)">${E.formatEuroFull(totalWealth)}</span><span class="sub">Nakit + Gayrimenkul</span></div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-header">
              <h2>Dil Kursları (10 Dil · A1 → C1)</h2>
              <span class="panel-meta">${s.life.course ? `Kurs sürüyor · ${s.life.course.weeks - s.life.course.done} hafta kaldı` : s.life.courseCooldown > 0 ? `${s.life.courseCooldown} hafta sonra yeni ders` : 'Kursa başlamaya hazır · 8 hafta'}</span>
            </div>
            ${renderLanguageCourseCard(s)}
            <div class="card-list">
              ${Object.values(D.LANGUAGES).map(l => {
                const lvl = s.languages[l.code] || 0;
                const cost = Math.round(l.costPerLevel * (1 + lvl * 0.25));
                const maxed = lvl >= 5;
                const inCourse = s.life.course && s.life.course.lang === l.code;
                const busy = !!s.life.course || s.life.courseCooldown > 0;
                return `
                  <div class="action-row ${inCourse ? 'is-course' : ''}">
                    <div class="action-row-info">
                      <strong>${l.name} <span class="badge ${lvl >= 4 ? 'badge-role' : 'badge-neutral'}">${D.LANG_LEVELS[lvl]}</span></strong>
                      <span>${maxed ? 'Akıcı / Ana dil seviyesi' : inCourse ? `Kursta → ${D.LANG_LEVELS[s.life.course.to]} · ${s.life.course.done}/${s.life.course.weeks} hafta` : `Sonraki: ${D.LANG_LEVELS[lvl + 1]} · ${E.formatEuroFull(cost)} · 8 hafta`}</span>
                    </div>
                    <button type="button" class="btn-secondary btn-sm" data-lang-code="${l.code}" ${maxed || busy ? 'disabled' : ''}>${maxed ? 'Tamam' : inCourse ? 'Kursta' : 'Kursa Başla'}</button>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>Gayrimenkul &amp; Yatırımlar</h2><span class="panel-meta">Pasif gelir portföyü</span></div>
            <div class="card-list">
              ${D.INVESTMENTS.map(inv => {
                const owned = s.finance.investments[inv.id] || 0;
                const maxed = owned >= inv.maxOwn;
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(inv.name)} <span class="pill-subtle">${owned}/${inv.maxOwn}</span></strong>
                      <span>${escapeHtml(inv.desc)}</span>
                    </div>
                    <button type="button" class="btn-primary btn-sm" data-buy-inv="${inv.id}" ${maxed || s.finance.cash < inv.cost ? 'disabled' : ''}>${maxed ? 'Dolu' : E.formatEuro(inv.cost)}</button>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-header"><h2>Özel Performans Ekibi</h2><span class="panel-meta">Yıllık abonelik</span></div>
            <div class="card-list">
              ${D.PERSONAL_STAFF.map(st => {
                const active = !!s.life.staff[st.id];
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(st.name)} ${active ? '<span class="badge badge-role">AKTİF</span>' : ''}</strong>
                      <span>${escapeHtml(st.desc)} (${E.formatEuroFull(st.annualCost)}/yıl)</span>
                    </div>
                    <button type="button" class="${active ? 'btn-danger' : 'btn-secondary'} btn-sm" data-toggle-staff="${st.id}">${active ? 'İptal Et' : 'Tut'}</button>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <div class="panel">
            <div class="panel-header"><h2>UEFA Lisansları &amp; Kulübeye Geçiş</h2><span class="panel-meta">Mevcut: ${D.LICENSES[s.licenseLevel].name}</span></div>
            <div class="card-list">
              <div class="action-row">
                <div class="action-row-info">
                  <strong>${nextLic ? `Sıradaki Belge: ${nextLic.name}` : 'UEFA Pro-Lisans Tamamlandı'}</strong>
                  <span>${nextLic ? `${nextLic.desc} (Min. ${nextLic.minAge} yaş · ${E.formatEuroFull(nextLic.cost)})` : 'Avrupa\'nın en büyük kulüplerini yönetmeye tam yetkilisin.'}</span>
                </div>
                ${nextLic ? `<button type="button" class="btn-amber btn-sm" id="btn-buy-license" ${age < nextLic.minAge || s.finance.cash < nextLic.cost ? 'disabled' : ''}>Kursa Katıl</button>` : ''}
              </div>
              ${!isMgr ? `
                <div class="action-row" style="border-color:rgba(245,158,11,0.35);">
                  <div class="action-row-info">
                    <strong>Futbolculuğu Bırak &amp; Teknik Direktör Ol</strong>
                    <span>26 yaşından itibaren doğrudan Teknik Direktörlüğe geçiş yapabilirsin!</span>
                  </div>
                  <button type="button" class="btn-amber btn-sm" id="btn-to-manager" ${s.player.age < 26 ? 'disabled' : ''}>Geçiş Yap</button>
                </div>
                ${s.retired ? '' : `<div class="action-row retire-row ${s.player.retirementPlanned ? 'is-planned' : ''}">
                  <div class="action-row-info">
                    <strong>Emeklilik ${s.player.retirementPlanned ? '<span class="badge badge-manager">VEDA SEZONU</span>' : ''}</strong>
                    <span>${s.player.retirementPlanned
                      ? 'Bu sezonun sonunda kramponlarını asacaksın. Transfer teklifleri gelmiyor; son maçlarının tadını çıkar.'
                      : s.player.age >= 30
                        ? 'Sezon sonunda veda edebilir ya da hemen bırakabilirsin. Kariyer özetin ve mirasın çıkarılır.'
                        : 'Henüz çok gençsin. İstersen kariyerini hemen sonlandırabilirsin (sezon sonu veda 30 yaşından itibaren).'}</span>
                  </div>
                  <div class="retire-btns">
                    ${s.player.retirementPlanned
                      ? '<button type="button" class="btn-secondary btn-sm" id="btn-retire-cancel">Kararından Dön</button>'
                      : s.player.age >= 30 ? '<button type="button" class="btn-secondary btn-sm" id="btn-retire-announce">Sezon Sonu Veda</button>' : ''}
                    <button type="button" class="btn-danger btn-sm" id="btn-retire-now">Hemen Bırak</button>
                  </div>
                </div>`}
                ${!s.retired && (s.player.careerTotals.intlCaps > 0 || s.player.intlRetired) ? `<div class="action-row">
                  <div class="action-row-info">
                    <strong>Milli Takım Kariyeri ${s.player.intlRetired ? '<span class="badge badge-neutral">BIRAKTIN</span>' : ''}</strong>
                    <span>${s.player.intlRetired ? 'Milli aralarda kulübünde dinleniyorsun. Kararından dönersen hoca seni yeniden değerlendirir.' : `${s.player.careerTotals.intlCaps} maç, ${s.player.careerTotals.intlGoals || 0} gol. Milli takımı bırakırsan milli aralarda dinlenir, kulübüne odaklanırsın (28+ yaş).`}</span>
                  </div>
                  <button type="button" class="btn-secondary btn-sm" id="btn-intl-retire" ${!s.player.intlRetired && s.player.age < 28 ? 'disabled' : ''}>${s.player.intlRetired ? 'Geri Dön' : 'Milli Takımı Bırak'}</button>
                </div>` : ''}` : ''}
              <div class="action-row">
                <div class="action-row-info">
                  <strong>İlişki &amp; Aile Yaşamı</strong>
                  <span>${escapeHtml(D.RELATIONSHIP_STAGES[s.life.relationshipIdx].desc)}</span>
                </div>
                <select id="sel-relationship" style="width:auto;min-width:155px;">
                  ${D.RELATIONSHIP_STAGES.map((r, i) => `<option value="${i}" ${i === s.life.relationshipIdx ? 'selected' : ''}>${r.name}</option>`).join('')}
                </select>
              </div>
            </div>
          </div>
        </div>

        ${!isMgr ? `
          <div class="panel">
            <div class="panel-header"><h2>Menajerlik Sözleşmesi</h2><span class="panel-meta">Pazarlık &amp; Transfer Ağı</span></div>
            <div class="card-list">
              ${D.AGENTS.map(ag => {
                const isCur = s.life.agentId === ag.id;
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(ag.name)} ${isCur ? '<span class="badge badge-role">MEVCUT</span>' : ''}</strong>
                      <span>${escapeHtml(ag.desc)} · Komisyon %${Math.round(ag.commission * 100)} · Fesih ${E.formatEuro(ag.buyoutFee)} · Min OVR ${ag.minOvr}</span>
                    </div>
                    <button type="button" class="btn-secondary btn-sm" data-set-agent="${ag.id}" ${isCur || s.player.ovr < ag.minOvr ? 'disabled' : ''}>${isCur ? 'Aktif' : 'Anlaş'}</button>
                  </div>`;
              }).join('')}
            </div>
          </div>` : ''}
      </div>`;

    root.querySelectorAll('[data-lang-code]').forEach(b => b.addEventListener('click', () => {
      const r = E.takeLanguageCourse(STATE, b.dataset.langCode);
      if (r.error) showToast(r.error, 'error'); else showToast('Dil kursu başladı! 8 hafta sonra yeni seviyen gelecek.');
      renderAll();
    }));
    root.querySelectorAll('[data-buy-inv]').forEach(b => b.addEventListener('click', () => {
      const r = E.buyInvestment(STATE, b.dataset.buyInv);
      if (r.error) showToast(r.error, 'error'); else showToast('Yatırım portföyüne eklendi!');
      renderAll();
    }));
    root.querySelectorAll('[data-toggle-staff]').forEach(b => b.addEventListener('click', () => {
      const r = E.togglePersonalStaff(STATE, b.dataset.toggleStaff);
      if (r.error) showToast(r.error, 'error'); else showToast(r.active ? 'İşe alındı.' : 'İptal edildi.');
      renderAll();
    }));
    root.querySelectorAll('[data-set-agent]').forEach(b => b.addEventListener('click', () => {
      const r = E.changeAgent(STATE, b.dataset.setAgent);
      if (r.error) showToast(r.error, 'error'); else showToast('Menajer güncellendi.');
      renderAll();
    }));
    document.getElementById('sel-relationship')?.addEventListener('change', (e) => {
      E.setRelationshipStage(STATE, parseInt(e.target.value, 10));
      showToast('Özel hayat durumun güncellendi.');
      renderAll();
    });
    document.getElementById('btn-buy-license')?.addEventListener('click', () => {
      const r = E.pursueLicense(STATE);
      if (r.error) showToast(r.error, 'error'); else showToast('Yeni UEFA lisansı alındı!');
      renderAll();
    });
    document.getElementById('btn-retire-announce')?.addEventListener('click', () => {
      openModal('Sezon Sonu Veda', '<p>Bu sezonun sonunda futbolu bırakacağını açıklamak istiyor musun? Transfer teklifleri kesilir; sezon bittiğinde kariyer özetin çıkar. Sezon bitmeden kararından dönebilirsin.</p>', '<button type="button" class="btn-secondary" id="btn-ra-cancel">Vazgeç</button><button type="button" class="btn-amber" id="btn-ra-ok">Açıkla</button>');
      document.getElementById('btn-ra-cancel').addEventListener('click', closeModal);
      document.getElementById('btn-ra-ok').addEventListener('click', () => {
        const r = E.announceRetirement(STATE);
        closeModal();
        if (r.error) showToast(r.error, 'error'); else showToast('Veda kararın açıklandı. Son sezonun başlıyor!');
        renderAll();
      });
    });
    document.getElementById('btn-retire-cancel')?.addEventListener('click', () => {
      const r = E.cancelRetirement(STATE);
      if (r.error) showToast(r.error, 'error'); else showToast('Emeklilik kararını geri aldın.');
      renderAll();
    });
    document.getElementById('btn-intl-retire')?.addEventListener('click', () => {
      const on = !STATE.player.intlRetired;
      if (on && !confirm('Milli takım kariyerini noktalamak istediğine emin misin?')) return;
      const r = E.setInternationalRetirement(STATE, on);
      if (r.error) { showToast(r.error, 'warn'); return; }
      showToast(on ? 'Milli takıma veda ettin.' : 'Milli takım kapısını yeniden açtın.', 'ok');
      renderAll();
    });
    document.getElementById('btn-retire-now')?.addEventListener('click', () => {
      const young = STATE.player.age < 30;
      openModal('Futbolu Bırak', `<p>${young ? `<strong>${STATE.player.age} yaşındasın.</strong> ` : ''}Futbolculuk kariyerini <strong>şimdi</strong> sonlandırmak istediğine emin misin? Sözleşmen feshedilir ve bu kayıtta artık maç oynayamazsın. Ardından istersen teknik direktörlüğe geçebilirsin.</p>`, '<button type="button" class="btn-secondary" id="btn-rn-cancel">Vazgeç</button><button type="button" class="btn-danger" id="btn-rn-ok">Evet, Bırakıyorum</button>');
      document.getElementById('btn-rn-cancel').addEventListener('click', closeModal);
      document.getElementById('btn-rn-ok').addEventListener('click', () => {
        const r = E.retireNow(STATE);
        closeModal();
        if (r.error) { showToast(r.error, 'error'); return; }
        showToast('Kramponlarını astın.');
        switchTab('story');
        renderAll();
      });
    });
    document.getElementById('btn-to-manager')?.addEventListener('click', () => {
      openModal('Teknik Direktörlüğe Geçiş', '<p>Futbolculuk kariyerini sonlandırıp hemen Teknik Direktörlük Kariyerine geçmek istiyor musun? Tüm servetin, dillerin ve kupaların korunur.</p>', '<button type="button" class="btn-secondary" id="btn-cancel-mgr">İptal</button><button type="button" class="btn-amber" id="btn-confirm-mgr">Evet, Kulübeye Geç!</button>');
      document.getElementById('btn-cancel-mgr').addEventListener('click', closeModal);
      document.getElementById('btn-confirm-mgr').addEventListener('click', () => {
        const r = E.transitionToManager(STATE);
        closeModal();
        if (r.error) showToast(r.error, 'error'); else showToast('Teknik Direktörlük kariyerin başladı!');
        renderAll();
      });
    });
  }

  /* -------------------- TAB 5: SQUAD & TRANSFER -------------------- */
  function renderClauseChips(c) {
    const list = E.clauseList(c);
    if (!list.length) return '';
    return `<div class="clause-chips" title="Sözleşme maddeleri">${list.map(x => `<span class="clause-chip cl-${x.k}">${escapeHtml(x.t)}</span>`).join('')}</div>`;
  }

  function renderContractPanel(s) {
    const p = s.player;
    const sm = p.seasonStats || {};
    const ftl = p.freeToLeave && p.freeToLeave.season >= s.season - 1 ? p.freeToLeave : null;
    return `
      <div class="panel contract-panel">
        <div class="panel-header"><h2>Sözleşmem</h2><span class="panel-meta">${escapeHtml(E.getCurrentClub(s).name)}${p.loan ? ' · kiralık' : ''}</span></div>
        <div class="contract-body">
          <div class="contract-main">
            <div><span class="tb-muted">Yıllık net maaş</span><strong>${E.formatEuroFull(p.salary)}</strong></div>
            <div><span class="tb-muted">Kalan süre</span><strong>${p.contractYears} yıl</strong></div>
            <div><span class="tb-muted">Bu sezon prim</span><strong>${E.formatEuro(sm.bonusEarned || 0)}</strong></div>
          </div>
          ${renderClauseChips(p.contract) || '<p class="tb-muted" style="margin:0;font-size:12px;">Sözleşmende özel madde yok. Yeni imzalarda serbest kalma bedeli, süre garantisi, primler ve küme düşme maddeleri görüşülür.</p>'}
          ${ftl ? `<div class="offer-note"><strong>Ayrılık hakkın var:</strong> ${ftl.why === 'promise' ? 'Süre garantisi çiğnendiği için kulübün transferine engel olamaz, bonservis düşük tutulur.' : 'Küme düşme maddesi sayesinde bu yaz bonservissiz ayrılabilirsin.'}</div>` : ''}
        </div>
      </div>`;
  }

  function mateStatus(s, pl) {
    const bits = [];
    if (pl.inj > 0) bits.push(`<span class="badge badge-danger">Sakat · ${pl.inj} hf</span>`);
    if (pl.joinedSeason === s.season) bits.push(`<span class="badge badge-info">${pl.joined === 'youth' ? 'Altyapıdan' : 'Yeni transfer'}</span>`);
    if (pl.fav > 0) bits.push('<span class="badge badge-manager" title="Yeni hocanın gözdesi">Hocanın gözdesi</span>');
    bits.push(pl.ovr > s.player.ovr ? 'Senden önde' : pl.ovr === s.player.ovr ? 'Başa baş' : 'Arkanda');
    return bits.join(' ');
  }

  function renderTransferMarketPanels(s) {
    const p = s.player;
    const radar = Object.entries(p.radar || {}).sort((a, b) => b[1].i - a[1].i);
    const est = E.scoutedPotential(s);
    const hist = (p.clubHistory || []).slice().reverse();
    const pc = p.preContract;
    return `
      ${renderContractPanel(s)}
      ${pc ? `<div class="panel precontract-banner"><strong>Ön sözleşme imzalı:</strong> Sezon sonunda ${escapeHtml(pc.clubName)} (${escapeHtml(pc.leagueName)}) takımına bedelsiz geçiyorsun · ${E.formatEuroFull(pc.annualSalary)}/yıl · ${pc.contractYears} yıl. Bu sezon başka teklif gelmez.</div>` : ''}
      <div class="grid-2">
        <div class="panel">
          <div class="panel-header"><h2>Scout Radarı</h2><span class="panel-meta">${radar.length ? `${radar.length} kulüp izliyor` : 'Şu an seni izleyen kulüp yok'}</span></div>
          <div class="radar-list">
            ${radar.length ? radar.map(([id, r]) => {
              const m = E.getClubMeta(id);
              const c = D.COUNTRIES[m.country];
              return `<div class="radar-row">
                ${renderCrestSVG(m, 26)}
                <div class="radar-info"><strong>${escapeHtml(m.name)}</strong><span>${escapeHtml(E.getClub(s, id)?.leagueName || '')} · ${escapeHtml(c?.name || '')}</span></div>
                <div class="radar-meter"><span class="radar-bar"><i style="width:${Math.round(r.i)}%"></i></span><span class="radar-stage">${E.radarStage(r.i)} · ${r.seen} maç izlendi</span></div>
              </div>`;
            }).join('') : `<div class="empty-state">İyi maçlar çıkardıkça (özellikle golle, yüksek puanla, Avrupa'da) üst seviye kulüplerin scout'ları seni izlemeye başlar. İzleyen kulüpler transfer döneminde çok daha olası teklif yapar.</div>`}
          </div>
          <div class="radar-foot">Scout raporlarındaki tahmini potansiyelin: <strong>${Math.max(p.ovr, est - 2)}–${est + 2}</strong>${p.age <= 21 ? ' · Gençsin: kulüpler bugünkü seviyenden çok gelecekte olacağın oyuncuya bakıyor.' : ''}</div>
        </div>
        <div class="panel">
          <div class="panel-header"><h2>Kulüp Geçmişi</h2><span class="panel-meta">İyi ayrıldığın kulüpler seni geri isteyebilir</span></div>
          <div class="hist-list">
            ${hist.length ? hist.map(h => `<div class="hist-row">
                ${renderCrestSVG(E.getClubMeta(h.clubId), 24)}
                <div class="hist-info"><strong>${escapeHtml(h.name)}</strong><span>${h.from}/${String(h.from + 1).slice(-2)} – ${h.to}/${String(h.to + 1).slice(-2)}${h.how === 'loan' ? ' · kiralık' : ''} · ${h.apps} maç · ${h.goals} gol · ${h.assists} asist</span></div>
                <span class="hist-terms ${h.good ? 'good' : 'bad'}">${h.rival ? 'Ezeli rakibe gittin' : h.good ? 'Kapı açık' : 'Küs ayrıldın'}</span>
              </div>`).join('') : '<div class="empty-state">Henüz kulüp değiştirmedin. Ayrıldığın kulüplerde maç sayın, golün ve ayrılış şeklin (hoca, taraftar ve yönetimle ilişkin) burada tutulur.</div>'}
          </div>
        </div>
      </div>`;
  }

  function renderSquadTab() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const root = document.getElementById('squad-content');

    if (s.mode === 'player') {
      const samePos = s.squad.filter(pl => pl.pos === s.player.pos).sort((a, b) => b.ovr - a.ovr);
      const stars = s.squad.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 8);
      const activeOffers = s.offers.filter(o => !o.walkedAway);

      root.innerHTML = `
        <div class="section-stack">
          <div class="grid-2">
            <div class="panel">
              <div class="panel-header">
                <h2>Mevki Rekabeti (${D.POSITIONS[s.player.pos].name})</h2>
                <span class="panel-meta">${escapeHtml(club.name)}</span>
              </div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Oyuncu</th><th>Yaş</th><th class="num-col">OVR</th><th>Durum</th></tr></thead>
                  <tbody>
                    <tr class="user-row">
                      <td><button type="button" class="player-click-link" id="btn-squad-self">${escapeHtml(s.name)}</button> <span class="badge badge-role">SEN</span></td>
                      <td>${s.player.age}</td>
                      <td class="num-col"><strong>${s.player.ovr}</strong></td>
                      <td>Güven %${s.player.trust}</td>
                    </tr>
                    ${samePos.map(pl => `
                      <tr>
                        <td><button type="button" class="player-click-link" data-inspect-sq="${pl.id}">${escapeHtml(pl.name)}${pl.isCaptain ? ' ©' : ''}</button></td>
                        <td>${pl.age}</td>
                        <td class="num-col"><strong>${pl.ovr}</strong></td>
                        <td class="tb-muted">${mateStatus(s, pl)}</td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>

            <div class="panel">
              <div class="panel-header">
                <h2>Kulübün Yıldız Takım Arkadaşları</h2>
                <span class="panel-meta">FM Kartı için isme tıkla</span>
              </div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead><tr><th>Mevki</th><th>Oyuncu</th><th class="num-col">Yaş</th><th class="num-col">OVR</th></tr></thead>
                  <tbody>
                    ${stars.map(pl => `
                      <tr>
                        <td><span class="badge badge-neutral">${D.POSITIONS[pl.pos].code}</span></td>
                        <td><button type="button" class="player-click-link" data-inspect-sq="${pl.id}">${escapeHtml(pl.name)}</button>${pl.isReal ? ' <span class="tb-muted" title="Gerçek Transfermarkt Oyuncusu">✓</span>' : ''}${pl.inj > 0 ? ` <span class="badge badge-danger" title="Sakat">${pl.inj} hf</span>` : ''}${pl.joinedSeason === s.season ? ' <span class="badge badge-info">YENİ</span>' : ''}</td>
                        <td class="num-col">${pl.age}</td>
                        <td class="num-col"><strong>${pl.ovr}</strong></td>
                      </tr>`).join('')}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          ${renderTransferMarketPanels(s)}

          <div class="panel">
            <div class="panel-header"><h2>Gelen Transfer &amp; Sözleşme Teklifleri</h2><span class="panel-meta">${activeOffers.length} açık teklif</span></div>
            <div style="padding:14px 16px;">
              ${activeOffers.length ? `<div class="offer-rows">${activeOffers.map(o => {
                const meta = E.getClubMeta(o.clubId);
                return `<button type="button" class="offer-row" data-dock-offer="${o.id}">
                  ${renderCrestSVG(meta, 30)}
                  <span class="or-main"><strong>${escapeHtml(o.clubName)}</strong><span>${escapeHtml(o.leagueName || '')}</span></span>
                  <span class="or-type">${escapeHtml(offerShortType(o))}</span>
                  <span class="or-money">${E.formatEuro(o.annualSalary)}/yıl${o.transferFee ? ` · ${E.formatEuro(o.transferFee)}` : ''}</span>
                  <span class="or-go">Detay →</span>
                </button>`;
              }).join('')}</div>` : '<div class="empty-state">Şu an masada açık teklif yok. Ocak (Hafta 23) ve Haziran (Hafta 44) transfer pencerelerinde yeni teklifler gelir.</div>'}
            </div>
          </div>
        </div>`;

      bindOfferButtons(root);
      root.querySelectorAll('[data-dock-offer]').forEach(b => b.addEventListener('click', () => openOfferDetail(b.dataset.dockOffer)));
      document.getElementById('btn-squad-self')?.addEventListener('click', () => switchTab('profile'));
      root.querySelectorAll('[data-inspect-sq]').forEach(btn => {
        btn.addEventListener('click', () => {
          const pl = s.squad.find(x => x.id === btn.dataset.inspectSq);
          if (pl) openPlayerCardModal(pl, club);
        });
      });
      return;
    }

    // MANAGER MODE FULL HUB
    const m = s.manager;
    const rule = D.COUNTRIES[club.country].ownershipRule;
    const sharePct = m.clubShares[club.id] || 0;
    const bonusCost = club.tier === 1 ? 80000 : club.tier === 2 ? 25000 : 10000;
    const posOrder = ['GK', 'CB', 'FB', 'CDM', 'CM', 'CAM', 'W', 'ST'];
    const sortedSquad = s.squad.slice().sort((a, b) => posOrder.indexOf(a.pos) - posOrder.indexOf(b.pos) || b.ovr - a.ovr);

    root.innerHTML = `
      <div class="section-stack">
        <div class="kpi-strip">
          <div class="kpi-box"><span class="k">Transfer Bütçesi</span><span class="v" style="color:var(--accent)">${E.formatEuro(club.budget)}</span><div style="margin-top:8px;"><button type="button" class="btn-secondary btn-sm" id="btn-budget-pressure">Yönetime Bütçe Baskısı</button></div></div>
          <div class="kpi-box"><span class="k">Soyunma Odası Primi</span><span class="v">${E.formatEuro(bonusCost)}</span><div style="margin-top:8px;"><button type="button" class="btn-amber btn-sm" id="btn-personal-bonus" ${s.finance.cash < bonusCost ? 'disabled' : ''}>Şahsi Servetten Prim Dağıt</button></div></div>
          <div class="kpi-box"><span class="k">Kulüp Ortaklığı (${rule === '50+1' ? '50+1 Kuralı' : rule === 'dernek' ? 'Dernek' : 'Stratejik Hisse'})</span><span class="v">%${sharePct} Hisse</span><div style="margin-top:8px;"><button type="button" class="btn-secondary btn-sm" id="btn-buy-share">Azınlık Hissesi Al (+%5)</button></div></div>
        </div>

        <div class="panel">
          <div class="panel-header"><h2>Taktik Felsefesi</h2><span class="panel-meta">Hücum, savunma ve yorgunluk dengesi</span></div>
          <div class="tactic-grid">
            ${D.TACTICS.map(t => `<button type="button" class="tactic-card ${m.tacticId === t.id ? 'active' : ''}" data-mgr-tactic="${t.id}"><strong>${escapeHtml(t.name)}</strong><small>${escapeHtml(t.desc)}</small></button>`).join('')}
          </div>
        </div>

        ${m.pendingBids.length ? `
          <div class="panel">
            <div class="panel-header"><h2>Fiyat Yoklaması — Gelen Teklifler</h2><span class="panel-meta">${m.pendingBids.length} teklif</span></div>
            <div class="card-list">
              ${m.pendingBids.map(b => `<div class="action-row"><div class="action-row-info"><strong>${escapeHtml(b.playerName)} (${D.POSITIONS[b.playerPos].code} · OVR ${b.playerOvr})</strong><span>Alıcı: ${escapeHtml(b.buyerName)} · Teklif: ${E.formatEuroFull(b.amount)}</span></div><button type="button" class="btn-primary btn-sm" data-sell-bid="${b.id}">Satışı Onayla</button></div>`).join('')}
            </div>
          </div>` : ''}

        <div class="panel">
          <div class="panel-header"><h2>Tam Kadro Listesi (${s.squad.length} Oyuncu)</h2><span class="panel-meta">Oyuncu FM kartını açmak için ismine tıkla · Kaptanı satmak kriz çıkarır</span></div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Mevki</th><th>Oyuncu</th><th class="num-col">Yaş</th><th class="num-col">OVR</th><th>Moral / Durum</th><th class="num-col">Değer</th><th>İşlem</th></tr></thead>
              <tbody>
                ${sortedSquad.map(pl => `
                  <tr>
                    <td><span class="badge badge-neutral">${D.POSITIONS[pl.pos].code}</span></td>
                    <td><button type="button" class="player-click-link" data-inspect-sq="${pl.id}">${escapeHtml(pl.name)}</button> ${pl.isCaptain ? '<span class="badge badge-manager">KAPTAN</span>' : ''} ${pl.isCloseAlly ? '<span class="badge badge-info">DOST</span>' : ''}</td>
                    <td class="num-col">${pl.age}</td>
                    <td class="num-col"><strong style="color:${pl.ovr >= club.strength + 2 ? 'var(--accent)' : 'inherit'}">${pl.ovr}</strong></td>
                    <td><span class="${pl.morale < 55 ? 'badge badge-danger' : 'tb-muted'}">%${pl.morale} · ${escapeHtml(pl.happiness)}</span></td>
                    <td class="num-col">${E.formatEuro(pl.value)}</td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn-ghost btn-sm" data-inquire-pl="${pl.id}" ${pl.marketInquired ? 'disabled' : ''}>${pl.marketInquired ? 'Yoklandı' : 'Fiyat Yokla'}</button>
                      ${pl.morale < 65 ? `<button type="button" class="btn-secondary btn-sm" data-talk-pl="${pl.id}">İkna Et</button>` : ''}
                    </td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header"><h2>Scout Listesi &amp; Gerçek Oyuncu Pazarı</h2><span class="panel-meta">Kalan Bütçe: ${E.formatEuro(club.budget)}</span></div>
          <div class="card-list">
            ${s.scoutList.length ? s.scoutList.map(sc => `
              <div class="action-row">
                <div class="action-row-info">
                  <strong><span class="badge badge-neutral">${D.POSITIONS[sc.pos].code}</span> <button type="button" class="player-click-link" data-inspect-sc="${sc.id}">${escapeHtml(sc.name)}</button> (${sc.age} yaş · OVR ${sc.ovr})</strong>
                  <span>${escapeHtml(sc.sourceClub)} · Potansiyel: ${sc.potentialHint} · "${escapeHtml(sc.scoutNote)}"</span>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">
                  <button type="button" class="btn-primary btn-sm" data-sign-buy="${sc.id}" ${club.budget < sc.fee ? 'disabled' : ''}>Satın Al (${E.formatEuro(sc.fee)})</button>
                  ${sc.isLoanAvail ? `<button type="button" class="btn-secondary btn-sm" data-sign-loan="${sc.id}" ${club.budget < sc.loanFee ? 'disabled' : ''}>Kirala (${E.formatEuro(sc.loanFee)})</button>` : ''}
                </div>
              </div>`).join('') : '<div class="empty-state">Scout listesi yeni transfer döneminde yenilenir.</div>'}
          </div>
        </div>
      </div>`;

    root.querySelectorAll('[data-inspect-sq]').forEach(btn => btn.addEventListener('click', () => {
      const pl = s.squad.find(x => x.id === btn.dataset.inspectSq);
      if (pl) openPlayerCardModal(pl, club);
    }));
    root.querySelectorAll('[data-inspect-sc]').forEach(btn => btn.addEventListener('click', () => {
      const sc = s.scoutList.find(x => x.id === btn.dataset.inspectSc);
      if (sc) openPlayerCardModal(sc, { name: sc.sourceClub, country: sc.nat || club.country, tier: club.tier, c1: '#38bdf8', c2: '#0f172a', short: 'SCT' });
    }));
    root.querySelectorAll('[data-mgr-tactic]').forEach(b => b.addEventListener('click', () => { E.setManagerTactic(STATE, b.dataset.mgrTactic); showToast('Taktik güncellendi.'); renderAll(); }));
    root.querySelectorAll('[data-inquire-pl]').forEach(b => b.addEventListener('click', () => { const r = E.inquireMarketPrice(STATE, b.dataset.inquirePl); if (r.error) showToast(r.error, 'error'); else showToast(`${r.buyerName}: ${E.formatEuro(r.bidAmount)} teklif!${r.crisisNote ? ' (Kadro tepkili!)' : ''}`, r.crisisNote ? 'warn' : 'ok'); renderAll(); }));
    root.querySelectorAll('[data-sell-bid]').forEach(b => b.addEventListener('click', () => { const r = E.acceptSquadBid(STATE, b.dataset.sellBid); if (r.error) showToast(r.error, 'error'); else showToast('Satış onaylandı!'); renderAll(); }));
    root.querySelectorAll('[data-talk-pl]').forEach(b => b.addEventListener('click', () => { const r = E.talkToSquadPlayer(STATE, b.dataset.talkPl); showToast(r.msg, r.success ? 'ok' : 'warn'); renderAll(); }));
    root.querySelectorAll('[data-sign-buy]').forEach(b => b.addEventListener('click', () => { const r = E.signScoutPlayer(STATE, b.dataset.signBuy, false); if (r.error) showToast(r.error, 'error'); else showToast('Transfer tamamlandı!'); renderAll(); }));
    root.querySelectorAll('[data-sign-loan]').forEach(b => b.addEventListener('click', () => { const r = E.signScoutPlayer(STATE, b.dataset.signLoan, true); if (r.error) showToast(r.error, 'error'); else showToast('Kiralık transfer tamamlandı!'); renderAll(); }));
    document.getElementById('btn-budget-pressure')?.addEventListener('click', () => { const r = E.requestBudgetIncrease(STATE); showToast(r.msg, r.success ? 'ok' : 'error'); renderAll(); });
    document.getElementById('btn-personal-bonus')?.addEventListener('click', () => { const r = E.distributePersonalBonus(STATE); if (r.error) showToast(r.error, 'error'); else showToast('Şahsi servetinden prim dağıtıldı!'); renderAll(); });
    document.getElementById('btn-buy-share')?.addEventListener('click', () => { const r = E.investInClubOwnership(STATE); if (r.error) showToast(r.error, 'error'); else showToast(`Kulüpte %${r.newPct} stratejik ortaklığa ulaştın!`); renderAll(); });
  }

  /* -------------------- SAVE / MENU MODAL -------------------- */
  function openMenuModal() {
    const slots = E.listSlots();
    const body = `
      <div class="tb-muted">Kariyerin her hafta otomatik olarak <strong>Slot ${STATE.slot + 1}</strong>'e kaydedilir.</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn-primary btn-sm" id="btn-export-json">JSON Olarak Dışa Aktar</button>
        <label class="btn-secondary btn-sm file-upload-btn" for="import-json-modal">JSON İçe Aktar<input type="file" id="import-json-modal" accept=".json,application/json" hidden /></label>
        <button type="button" class="btn-ghost btn-sm" id="btn-back-start">Ana Menüye Dön</button>
      </div>
      <div class="setting-row">
        <div>
          <strong>Kulüp içi sorular</strong>
          <span>Kapalıyken hoca, başkan ve diğerleri sana soru sormaz: konuşmalar Kulüp İçi sekmesine bilgi olarak düşer, en makul cevap otomatik verilir, hiçbir şey oyunu durdurmaz.</span>
        </div>
        <button type="button" class="btn-ghost btn-sm ${STATE.settings?.talkQuestions ? 'is-on' : ''}" id="btn-toggle-questions">${STATE.settings?.talkQuestions ? 'Açık' : 'Kapalı'}</button>
      </div>
      <div style="border-top:1px solid var(--border-subtle);padding-top:12px;display:flex;flex-direction:column;gap:8px;">
        <strong style="font-size:12px;color:var(--text-secondary);">KAYIT SLOTLARI</strong>
        ${slots.map(sl => `
          <div class="slot-card" style="padding:10px 12px;">
            <div class="slot-info">
              ${sl.empty ? '' : renderCrestSVG(sl.club, 26)}
              <div>
                <div class="slot-title">${sl.empty ? `Slot ${sl.slot + 1} (Boş)` : `${escapeHtml(sl.name)} — ${escapeHtml(sl.clubName)}`} ${sl.slot === STATE.slot ? '<span class="badge badge-role">AKTİF</span>' : ''}</div>
                ${sl.empty ? '' : `<div class="slot-meta">${escapeHtml(sl.date)} · OVR ${sl.ovr}</div>`}
              </div>
            </div>
            <div class="slot-actions">
              <button type="button" class="btn-ghost btn-sm" data-save-to="${sl.slot}">Buraya Kaydet</button>
              ${sl.empty ? '' : `<button type="button" class="btn-secondary btn-sm" data-switch-slot="${sl.slot}">Yükle</button>`}
            </div>
          </div>`).join('')}
      </div>`;

    openModal('Kariyer Kayıt & Ayarlar', body, '<button type="button" class="btn-secondary" id="btn-close-menu">Kapat</button>');
    document.getElementById('btn-close-menu').addEventListener('click', closeModal);
    document.getElementById('btn-toggle-questions').addEventListener('click', () => {
      STATE.settings = { ...(STATE.settings || {}), talkQuestions: !STATE.settings?.talkQuestions };
      E.saveToSlot(STATE);
      showToast(STATE.settings.talkQuestions ? 'Kulüp içi sorular açıldı.' : 'Kulüp içi sorular kapatıldı. Artık oyun akışın bölünmeyecek.');
      openMenuModal();
      renderAll();
    });
    document.getElementById('btn-export-json').addEventListener('click', () => { E.exportStateJson(STATE); showToast('Kariyer JSON dosyası indirildi.'); });
    document.getElementById('import-json-modal').addEventListener('change', handleJsonImport);
    document.getElementById('btn-back-start').addEventListener('click', () => {
      closeModal();
      document.getElementById('screen-game').classList.remove('active');
      document.getElementById('screen-start').classList.add('active');
      renderStartSlots();
    });
    document.querySelectorAll('[data-save-to]').forEach(b => b.addEventListener('click', () => { STATE.slot = parseInt(b.dataset.saveTo, 10); E.saveToSlot(STATE); showToast(`Slot ${STATE.slot + 1}'e kaydedildi!`); openMenuModal(); }));
    document.querySelectorAll('[data-switch-slot]').forEach(b => b.addEventListener('click', () => { const l = E.loadSlot(parseInt(b.dataset.switchSlot, 10)); if (l) { closeModal(); startGame(l); showToast(`Slot ${l.slot + 1} yüklendi.`); } }));
  }

  /* -------------------- THEME SWITCHER (STUDIO LIGHT / EVENING SLATE) -------------------- */
  function applyTheme(theme) {
    const t = theme === 'slate' ? 'slate' : 'studio';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem('kariyer27_theme', t); } catch {}
    const topBtn = document.getElementById('btn-toggle-theme');
    const startBtn = document.getElementById('btn-toggle-theme-start');
    if (topBtn) {
      topBtn.textContent = t === 'studio' ? 'Gece' : 'Gündüz';
      topBtn.title = t === 'studio' ? 'Akşam Slate Temasına Geç' : 'Açık Stüdyo Temasına Geç';
    }
    if (startBtn) {
      startBtn.textContent = t === 'studio' ? 'Gece modu' : 'Gündüz modu';
    }
  }

  function toggleTheme() {
    const cur = document.documentElement.getAttribute('data-theme') || 'studio';
    applyTheme(cur === 'studio' ? 'slate' : 'studio');
  }

  /* -------------------- GLOBAL LISTENERS & BOOTSTRAP -------------------- */
  function initGlobalEvents() {
    let savedTheme = 'studio';
    try { savedTheme = localStorage.getItem('kariyer27_theme') || 'studio'; } catch {}
    applyTheme(savedTheme);

    document.getElementById('btn-toggle-theme')?.addEventListener('click', toggleTheme);
    document.getElementById('btn-toggle-theme-start')?.addEventListener('click', toggleTheme);
    document.querySelectorAll('.nav-tab').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    document.querySelectorAll('#league-subtabs .subtab').forEach(b => b.addEventListener('click', () => { LEAGUE_SUBTAB = b.dataset.sub; renderLeaguesTab(); }));
    document.getElementById('sel-view-country').addEventListener('change', (e) => { VIEW_COUNTRY = e.target.value; VIEW_TIER = D.COUNTRIES[VIEW_COUNTRY].tiers[0].tier; renderLeaguesTab(); });
    document.getElementById('sel-view-tier').addEventListener('change', (e) => { VIEW_TIER = parseInt(e.target.value, 10); renderLeaguesTab(); });
    document.getElementById('btn-jump-league').addEventListener('click', () => { const c = E.getCurrentClub(STATE); VIEW_COUNTRY = c.country; VIEW_TIER = c.tier; LEAGUE_SUBTAB = 'standings'; switchTab('leagues'); });
    document.getElementById('btn-open-menu').addEventListener('click', openMenuModal);
    document.getElementById('btn-modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => { if (e.target.id === 'modal-backdrop') closeModal(); });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initStartScreen();
    initGlobalEvents();
  });
})(window);
