/* ==========================================================================
   KARİYER 27 — Interactive UI Renderer, SVG Crests, Brackets & Modals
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

  /* -------------------- SVG CREST GENERATOR -------------------- */
  function renderCrestSVG(club, size = 32) {
    if (!club) return '';
    const id = `cp_${++CREST_SEQ}`;
    const c1 = club.c1 || '#10b981';
    const c2 = club.c2 || '#f8fafc';
    const style = club.style || 'shield';
    const label = (club.short || 'FC').slice(0, 3).toUpperCase();

    let pattern = '';
    if (style === 'stripes') {
      pattern = `
        <rect x="0" y="0" width="40" height="44" fill="${c1}"/>
        <rect x="7" y="0" width="6" height="44" fill="${c2}"/>
        <rect x="17" y="0" width="6" height="44" fill="${c2}"/>
        <rect x="27" y="0" width="6" height="44" fill="${c2}"/>`;
    } else if (style === 'halves') {
      pattern = `
        <rect x="0" y="0" width="20" height="44" fill="${c1}"/>
        <rect x="20" y="0" width="20" height="44" fill="${c2}"/>`;
    } else if (style === 'sash') {
      pattern = `
        <rect x="0" y="0" width="40" height="44" fill="${c1}"/>
        <polygon points="-4,34 34,-4 44,6 6,44" fill="${c2}"/>`;
    } else if (style === 'cross') {
      pattern = `
        <rect x="0" y="0" width="40" height="44" fill="${c1}"/>
        <rect x="16" y="0" width="8" height="44" fill="${c2}"/>
        <rect x="0" y="16" width="40" height="8" fill="${c2}"/>`;
    } else if (style === 'chevron') {
      pattern = `
        <rect x="0" y="0" width="40" height="44" fill="${c1}"/>
        <polygon points="0,12 20,25 40,12 40,21 20,34 0,21" fill="${c2}"/>`;
    } else {
      pattern = `
        <rect x="0" y="0" width="40" height="44" fill="${c1}"/>
        <rect x="0" y="0" width="40" height="12" fill="${c2}" opacity="0.9"/>`;
    }

    return `
      <svg viewBox="0 0 40 44" width="${size}" height="${size}" aria-hidden="true" style="flex-shrink:0;display:inline-block;">
        <defs>
          <clipPath id="${id}">
            <path d="M20 2 L37 8 V22 C37 32.5 29.8 39.2 20 42 C10.2 39.2 3 32.5 3 22 V8 Z"/>
          </clipPath>
        </defs>
        <g clip-path="url(#${id})">
          ${pattern}
          <rect x="0" y="15" width="40" height="14" fill="rgba(8,12,18,0.72)"/>
        </g>
        <path d="M20 2 L37 8 V22 C37 32.5 29.8 39.2 20 42 C10.2 39.2 3 32.5 3 22 V8 Z" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="1.6"/>
        <text x="20" y="25" text-anchor="middle" fill="#ffffff" font-size="9.5" font-weight="800" font-family="Inter,Arial,sans-serif" letter-spacing="0.4">${label}</text>
      </svg>`;
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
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

  function openModal(title, bodyHtml, footerHtml = '') {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-footer').innerHTML = footerHtml;
    document.getElementById('modal-backdrop').classList.remove('hidden');
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
  }

  /* -------------------- START SCREEN -------------------- */
  function initStartScreen() {
    const natSel = document.getElementById('input-nationality');
    const ctrySel = document.getElementById('input-country');
    const countriesHtml = Object.values(D.COUNTRIES)
      .map(c => `<option value="${c.code}">${c.name}</option>`).join('');
    natSel.innerHTML = countriesHtml;
    ctrySel.innerHTML = countriesHtml;

    const refreshClubSelect = () => {
      const cCode = ctrySel.value;
      const mgrBg = document.getElementById('input-manager-bg').value;
      const tier = (CREATE_MODE === 'manager' && mgrBg === 'pro_ex') ? 2 : 3;
      const tierObj = D.COUNTRIES[cCode].tiers.find(t => t.tier === tier);
      document.getElementById('input-club').innerHTML = tierObj.clubs
        .map(raw => `<option value="${raw[0]}">${raw[1]} (${tierObj.name})</option>`).join('');
    };

    ctrySel.addEventListener('change', refreshClubSelect);
    document.getElementById('input-manager-bg').addEventListener('change', refreshClubSelect);
    document.getElementById('input-start-mode').addEventListener('change', (e) => {
      document.getElementById('club-picker-row').classList.toggle('hidden', e.target.value !== 'choose');
      refreshClubSelect();
    });

    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        CREATE_MODE = btn.dataset.mode;
        document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('player-only-fields').classList.toggle('hidden', CREATE_MODE !== 'player');
        document.getElementById('manager-only-fields').classList.toggle('hidden', CREATE_MODE !== 'manager');
        refreshClubSelect();
      });
    });

    document.getElementById('btn-random-name').addEventListener('click', () => {
      document.getElementById('input-name').value = E.randomPersonName(natSel.value);
    });

    document.getElementById('input-name').value = E.randomPersonName('TR');
    refreshClubSelect();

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
        country: startMode === 'choose' ? ctrySel.value : null,
        clubId: startMode === 'choose' ? document.getElementById('input-club').value : null,
        slot: parseInt(document.getElementById('input-slot').value, 10)
      };
      startGame(E.createNewCareer(opts));
    });

    document.getElementById('btn-quick-random').addEventListener('click', () => {
      const nat = Object.keys(D.COUNTRIES)[Math.floor(Math.random() * 6)];
      const positions = Object.keys(D.POSITIONS);
      const opts = {
        mode: CREATE_MODE,
        name: E.randomPersonName(nat),
        nationality: nat,
        position: positions[Math.floor(Math.random() * positions.length)],
        age: [17, 18, 19][Math.floor(Math.random() * 3)],
        managerBg: ['academy', 'pro_ex', 'tactician'][Math.floor(Math.random() * 3)],
        managerAge: [32, 36, 42][Math.floor(Math.random() * 3)],
        slot: parseInt(document.getElementById('input-slot').value, 10)
      };
      startGame(E.createNewCareer(opts));
    });

    document.getElementById('import-json-start').addEventListener('change', handleJsonImport);
    renderStartSlots();
  }

  function renderStartSlots() {
    const container = document.getElementById('start-slots-list');
    const slots = E.listSlots();
    container.innerHTML = slots.map(sl => {
      if (sl.empty) {
        return `
          <div class="slot-card">
            <div class="slot-info">
              <div>
                <div class="slot-title" style="color:var(--text-muted)">Slot ${sl.slot + 1} — Boş</div>
                <div class="slot-meta">Yeni kariyer oluşturarak bu slota kaydedebilirsin.</div>
              </div>
            </div>
          </div>`;
      }
      return `
        <div class="slot-card">
          <div class="slot-info">
            ${renderCrestSVG(sl.club, 34)}
            <div style="min-width:0">
              <div class="slot-title">${escapeHtml(sl.name)} <span class="badge ${sl.mode === 'manager' ? 'badge-manager' : 'badge-role'}">${sl.mode === 'manager' ? 'TD' : 'OYN'}</span></div>
              <div class="slot-meta">${escapeHtml(sl.clubName)} · ${escapeHtml(sl.season)} · OVR ${sl.ovr} (${sl.age} yaş)</div>
            </div>
          </div>
          <div class="slot-actions">
            <button type="button" class="btn-primary btn-sm" data-load-slot="${sl.slot}">Devam Et</button>
            <button type="button" class="btn-danger btn-sm" data-del-slot="${sl.slot}" title="Sil">Sil</button>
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
    renderAll();
  }

  /* -------------------- MAIN RENDER ORCHESTRATION -------------------- */
  function renderAll() {
    if (!STATE) return;
    renderTopbar();
    renderNavBadges();
    switchTab(ACTIVE_TAB, false);
  }

  function calcTotalWealth(state) {
    let assets = 0;
    for (const item of D.INVESTMENTS) {
      assets += (state.finance.investments[item.id] || 0) * item.cost;
    }
    return state.finance.cash + assets;
  }

  function renderTopbar() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const isMgr = s.mode === 'manager';

    document.getElementById('topbar-crest').innerHTML = renderCrestSVG(club, 36);
    document.getElementById('tb-name').textContent = s.name;
    const roleBadge = document.getElementById('tb-role-badge');
    roleBadge.textContent = isMgr ? 'TEKNİK DİREKTÖR' : D.POSITIONS[s.player.pos].name;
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
    const storyBadge = document.getElementById('badge-story');
    storyBadge.classList.toggle('hidden', !STATE.activeEvent);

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
  }

  /* -------------------- TAB 1: STORY & DECISION FEED -------------------- */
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
            <span class="decision-tag ${tagClass}">⚡ ${escapeHtml(ev.category)} · KARAR ANIN</span>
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
                      <span class="choice-desc">${escapeHtml(ch.desc)}${locked ? ` (Yetersiz nakit: ${E.formatEuroFull(ch.minCash)} gerekli)` : ''}</span>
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
    } else {
      decBox.innerHTML = renderPhaseControlCard(s, club);
      bindPhaseControlEvents(decBox);
    }

    // Story Feed
    document.getElementById('feed-count').textContent = `${s.feed.length} kayıt`;
    document.getElementById('story-feed').innerHTML = s.feed.map(item => `
      <div class="feed-item ${item.tone || ''}">
        <div class="feed-head">
          <span class="feed-title">${escapeHtml(item.title)}</span>
          <span class="feed-date">${escapeHtml(item.date)}</span>
        </div>
        <div class="feed-body">${escapeHtml(item.body)}</div>
        ${item.deltas?.length ? `
          <div class="feed-deltas">
            ${item.deltas.map(d => `<span class="delta-chip ${d.type}">${escapeHtml(d.label)}</span>`).join('')}
          </div>` : ''}
      </div>`).join('');

    renderSidebarSnapshot();
  }

  function renderPhaseControlCard(s, club) {
    const isMgr = s.mode === 'manager';
    const rank = E.getUserLeagueRank(s);

    if (s.phase === 'pre_first_half') {
      if (!isMgr) {
        return `
          <article class="decision-card">
            <div class="decision-banner">
              <span class="decision-tag">SEZON BAŞI · İLK YARI HAZIRLIĞI</span>
              <span class="pill-subtle">${escapeHtml(E.getSeasonLabel(s))}</span>
            </div>
            <div class="decision-body">
              <h2>${escapeHtml(club.name)} ile Yeni Sezona Hazırsın</h2>
              <p class="decision-text">Teknik direktör <strong>${escapeHtml(club.manager.name)}</strong> (${escapeHtml(E.getTactic(club.manager.tacticId).name)}) yönetiminde ilk yarı (Temmuz – Aralık) başlıyor. Antrenman odağını seç ve sahaya çık!</p>
              <div class="tactic-grid" style="padding:0 0 16px;">
                ${D.TRAINING_FOCUSES.map(f => `
                  <button type="button" class="tactic-card ${s.player.trainingFocus === f.id ? 'active' : ''}" data-set-focus="${f.id}">
                    <strong>${escapeHtml(f.name)}</strong>
                    <small>${escapeHtml(f.desc)}</small>
                  </button>`).join('')}
              </div>
              <div class="form-actions">
                <button type="button" class="btn-primary btn-lg" id="btn-advance-phase">İlk Yarıyı Simüle Et (Temmuz – Aralık) →</button>
              </div>
            </div>
          </article>`;
      } else {
        const curTac = E.getTactic(s.manager.tacticId);
        return `
          <article class="decision-card">
            <div class="decision-banner">
              <span class="decision-tag">TEKNİK DİREKTÖR · SEZON BAŞI PLANLAMASI</span>
              <span class="pill-subtle">${escapeHtml(E.getSeasonLabel(s))}</span>
            </div>
            <div class="decision-body">
              <h2>${escapeHtml(club.name)} Sezon Başı Kampı</h2>
              <p class="decision-text">Aktif taktik felsefen: <strong>${escapeHtml(curTac.name)}</strong>. Kadro &amp; Transfer sekmesinden transfer yapabilir, fiyat yoklaması çekebilir veya taktiğini güncelleyebilirsin.</p>
              <div class="decision-context-grid">
                <div class="context-box"><span class="label">Kadro Gücü</span><span class="val">${club.strength} OVR</span></div>
                <div class="context-box"><span class="label">Transfer Bütçesi</span><span class="val">${E.formatEuro(club.budget)}</span></div>
                <div class="context-box"><span class="label">Yönetim Güveni</span><span class="val">%${s.manager.boardTrust}</span></div>
                <div class="context-box"><span class="label">Kadro Morali</span><span class="val">%${s.manager.squadMorale}</span></div>
              </div>
              <div class="form-actions">
                <button type="button" class="btn-primary btn-lg" id="btn-advance-phase">İlk Yarıyı Simüle Et (Temmuz – Aralık) →</button>
                <button type="button" class="btn-secondary" data-jump-tab="squad">Kadro &amp; Taktik Ayarla</button>
              </div>
            </div>
          </article>`;
      }
    }

    if (s.phase === 'winter') {
      const activeOffers = s.offers.filter(o => !o.walkedAway);
      return `
        <article class="decision-card">
          <div class="decision-banner">
            <span class="decision-tag transfer">OCAK · DEVRE ARASI TRANSFER &amp; KARAR MASASI</span>
            <span class="pill-subtle">${rank}. Sıra · ${club.table.pts} Puan</span>
          </div>
          <div class="decision-body">
            <h2>Devre Arası Değerlendirmesi</h2>
            <p class="decision-text">${escapeHtml(club.name)} ilk yarıyı <strong>${club.leagueName}</strong>'de <strong>${rank}. sırada</strong> (${club.table.pts} puan) tamamladı.${activeOffers.length ? ` Masada <strong>${activeOffers.length}</strong> aktif teklif bulunuyor.` : ' Şu an masada aktif transfer teklifi yok; ikinci yarıya odaklanabilirsin.'}</p>
            ${activeOffers.length ? `<div class="offers-grid">${activeOffers.map(o => renderOfferCard(o)).join('')}</div>` : ''}
            <div class="form-actions" style="margin-top:16px;">
              <button type="button" class="btn-primary btn-lg" id="btn-advance-phase">İkinci Yarıyı Simüle Et (Ocak – Mayıs) →</button>
              <button type="button" class="btn-secondary" data-jump-tab="life">Dil Kursu / Yatırım</button>
              ${isMgr ? `<button type="button" class="btn-secondary" data-jump-tab="squad">Scout &amp; Kadro</button>` : ''}
            </div>
          </div>
        </article>`;
    }

    // Summer Phase
    const activeOffers = s.offers.filter(o => !o.walkedAway);
    const intl = s.competitions.intl;
    const mustPickClub = isMgr && s.sacked;

    return `
      <article class="decision-card">
        <div class="decision-banner">
          <span class="decision-tag ${intl ? 'intl' : 'transfer'}">HAZİRAN · YAZ TRANSFER, TURNUVA &amp; HAYAT MASASI</span>
          <span class="pill-subtle">${escapeHtml(E.getSeasonLabel(s))} Tamamlandı</span>
        </div>
        <div class="decision-body">
          <h2>${mustPickClub ? 'Yeni Kulüp Seçmelisin!' : 'Yaz Dönemi: Geleceğine Yön Ver'}</h2>
          <p class="decision-text">${mustPickClub
            ? 'Mevcut kulübündeki görevin sona erdi. Aşağıdaki teknik direktörlük tekliflerinden birini değerlendir veya yeni sezona geç.'
            : `${escapeHtml(E.getSeasonLabel(s))} sezonu geride kaldı. Sözleşmeni yenileyebilir, yeni kulüplerle masaya oturup pazarlık yapabilir, dil öğrenebilir veya yatırım yapabilirsin.`}</p>
          ${intl ? `
            <div class="offer-note" style="background:var(--info-soft);color:#bae6fd;">
              <strong>🌍 ${escapeHtml(intl.name)}:</strong> Şampiyon <strong>${escapeHtml(intl.bracket.champion?.name || '—')}</strong> oldu. ${intl.calledUp ? 'Milli formayı giydin! Turnuva ağacını Lig & Kupalar sekmesinden inceleyebilirsin.' : 'Turnuva ağacını Lig & Kupalar → Milli Takım sekmesinden inceleyebilirsin.'}
            </div>` : ''}
          ${activeOffers.length ? `<div class="offers-grid">${activeOffers.map(o => renderOfferCard(o)).join('')}</div>` : '<p class="tb-muted" style="margin-bottom:14px;">Bu yaz için başka açık teklif kalmadı.</p>'}
          <div class="form-actions" style="margin-top:16px;">
            <button type="button" class="btn-primary btn-lg" id="btn-advance-phase">${s.season + 1}/${String(s.season + 2).slice(-2)} Sezonuna Başla →</button>
            <button type="button" class="btn-secondary" data-jump-tab="life">Finans, Dil &amp; Lisanslar</button>
          </div>
        </div>
      </article>`;
  }

  function renderOfferCard(o) {
    const clubObj = STATE.world.clubs[o.clubId];
    if (o.type === 'manager_job') {
      return `
        <div class="offer-card">
          <div class="offer-top">
            <div class="offer-club">
              ${renderCrestSVG(clubObj, 34)}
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

    const typeLabel = o.type === 'renewal' ? 'SÖZLEŞME UZATMA' : o.type === 'loan' ? 'KİRALIK TEKLİF' : 'TRANSFER TEKLİFİ';
    const badgeCls = o.type === 'renewal' ? 'badge-info' : o.type === 'loan' ? 'badge-neutral' : 'badge-role';
    const compStr = o.competitors.map(c => `${c.name} (${c.age}y, ${c.ovr})`).join(' · ');

    return `
      <div class="offer-card">
        <div class="offer-top">
          <div class="offer-club">
            ${renderCrestSVG(clubObj, 36)}
            <div>
              <div class="offer-club-name">${escapeHtml(o.clubName)}</div>
              <div class="offer-club-sub">${escapeHtml(o.leagueName)} · ${D.COUNTRIES[o.country].name} · Hoca: ${escapeHtml(o.managerName)}</div>
            </div>
          </div>
          <span class="badge ${badgeCls}">${typeLabel}</span>
        </div>

        <div class="offer-details-grid">
          <div class="offer-detail"><span class="k">Yeni Hocanın Bakışı</span><span class="v">${escapeHtml(o.managerOpinion)}</span></div>
          <div class="offer-detail"><span class="k">Sistem &amp; Rol</span><span class="v">${escapeHtml(o.roleText)}</span></div>
          <div class="offer-detail"><span class="k">İlk 11 Şansı</span><span class="v" style="color:${o.starterChance >= 65 ? 'var(--accent)' : o.starterChance >= 42 ? 'var(--amber)' : '#f87171'}">%${o.starterChance}</span></div>
          <div class="offer-detail"><span class="k">Yıllık Net Maaş</span><span class="v">${E.formatEuroFull(o.annualSalary)}</span></div>
          <div class="offer-detail"><span class="k">Bonservis / Opsiyon</span><span class="v">${o.type === 'loan' ? `Kiralık (Ops: ${E.formatEuro(o.buyOptionFee)})` : o.transferFee ? E.formatEuro(o.transferFee) : 'Bedelsiz / Serbest'}</span></div>
          <div class="offer-detail"><span class="k">İmza Parası &amp; Süre</span><span class="v">${E.formatEuro(o.signingBonus)} · ${o.contractYears} Yıl${o.sellOnPct ? ` · %${o.sellOnPct} pay` : ''}</span></div>
        </div>

        <div class="tb-muted" style="margin-bottom:10px;"><strong>Mevki Rakipleri:</strong> ${escapeHtml(compStr)}</div>

        ${o.upperLeagueShockWarning ? `<div class="offer-warning">⚠️ <strong>Üst Lig Şoku Riski:</strong> Mevcut seviyenden ciddi sıçrama yapıyorsun. İlk aylarda adaptasyon sorunu ve yedek kulübesinde kalma riski gerçek!</div>` : ''}
        ${o.languageWarning ? `<div class="offer-note">🌐 <strong>Dil Uyarısı:</strong> ${escapeHtml(o.targetLangName)} seviyen B1 altında. İlk dönemde adaptasyon ve basın cezası alabilirsin.</div>` : ''}

        <div class="offer-actions">
          <button type="button" class="btn-primary btn-sm" data-accept-offer="${o.id}">İmzayı At</button>
          <button type="button" class="btn-amber btn-sm" data-negotiate-offer="${o.id}">Pazarlık Masasına Otur</button>
        </div>
      </div>`;
  }

  function bindPhaseControlEvents(root) {
    root.querySelectorAll('[data-set-focus]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.player.trainingFocus = btn.dataset.setFocus;
        E.saveToSlot(STATE);
        renderStoryTab();
      });
    });

    const advBtn = root.querySelector('#btn-advance-phase');
    if (advBtn) {
      advBtn.addEventListener('click', () => {
        E.advancePhase(STATE);
        renderAll();
      });
    }

    root.querySelectorAll('[data-jump-tab]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.jumpTab));
    });

    bindOfferButtons(root);
  }

  function bindOfferButtons(root) {
    root.querySelectorAll('[data-accept-offer]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (E.acceptOffer(STATE, btn.dataset.acceptOffer)) {
          showToast('Sözleşme imzalandı! Yeni kulübünde başarılar.');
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
        ${renderCrestSVG(STATE.world.clubs[o.clubId], 36)}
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
        <select id="neg-years">
          ${[1, 2, 3, 4, 5].map(y => `<option value="${y}" ${y === o.contractYears ? 'selected' : ''}>${y} Yıl</option>`).join('')}
        </select>
      </div>
      <div id="neg-feedback" class="tb-muted"></div>`;

    const footer = `
      <button type="button" class="btn-secondary" id="btn-neg-cancel">Vazgeç</button>
      <button type="button" class="btn-primary" id="btn-neg-submit">Teklifi Masaya Sun</button>`;

    openModal('Sözleşme Pazarlığı', body, footer);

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
      if (res.status === 'walked') {
        showToast(res.msg, 'error');
        closeModal();
        renderAll();
      } else if (res.status === 'accepted') {
        showToast(res.msg);
        closeModal();
        renderAll();
      } else {
        showToast(res.msg, 'warn');
        closeModal();
        openNegotiationModal(offerId);
        renderAll();
      }
    });
  }

  function renderSidebarSnapshot() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const isMgr = s.mode === 'manager';

    document.getElementById('side-phase-tag').textContent = s.phase === 'pre_first_half' ? 'İlk Yarı' : s.phase === 'winter' ? 'Devre Arası' : 'Yaz';

    const makeBar = (label, val, inverse = false) => {
      const cls = inverse
        ? (val >= 70 ? 'bad' : val >= 50 ? 'warn' : '')
        : (val <= 40 ? 'bad' : val <= 60 ? 'warn' : '');
      return `
        <div class="bar-row">
          <div class="bar-head"><span>${label}</span><span>%${val}</span></div>
          <div class="progress-track"><div class="progress-fill ${cls}" style="width:${val}%"></div></div>
        </div>`;
    };

    if (!isMgr) {
      const p = s.player;
      const st = p.seasonStats;
      const avgR = st.ratingCount ? (st.ratingSum / st.ratingCount).toFixed(2) : '—';
      document.getElementById('side-status-body').innerHTML = `
        ${makeBar('Form', p.form)}
        ${makeBar('Hoca Güveni', p.trust)}
        ${makeBar('Moral', p.morale)}
        ${makeBar('Taraftar Sevgisi', p.fans)}
        ${makeBar('Yorgunluk (Sakatlık Riski)', p.fatigue, true)}
        <div class="side-kv-list">
          <div class="side-kv"><span>Bu Sezon</span><span>${st.apps}M · ${st.goals}G · ${st.assists}A (Ort ${avgR})</span></div>
          <div class="side-kv"><span>Piyasa Değeri</span><span>${E.formatEuro(p.value)}</span></div>
          <div class="side-kv"><span>Kalan Sözleşme</span><span>${p.contractYears} yıl</span></div>
          <div class="side-kv"><span>Teknik Direktör</span><span>${escapeHtml(club.manager.name)}</span></div>
          <div class="side-kv"><span>Sistem</span><span>${escapeHtml(E.getTactic(club.manager.tacticId).formation)}</span></div>
        </div>`;
    } else {
      const m = s.manager;
      document.getElementById('side-status-body').innerHTML = `
        ${makeBar('Yönetim Güveni', m.boardTrust)}
        ${makeBar('Kadro Morali', m.squadMorale)}
        ${makeBar('Taraftar Desteği', m.fans)}
        <div class="side-kv-list">
          <div class="side-kv"><span>Sezon Karnesi</span><span>${m.seasonRecord.w}G ${m.seasonRecord.d}B ${m.seasonRecord.l}M</span></div>
          <div class="side-kv"><span>Aktif Taktik</span><span>${escapeHtml(E.getTactic(m.tacticId).name)}</span></div>
          <div class="side-kv"><span>Transfer Bütçesi</span><span>${E.formatEuro(club.budget)}</span></div>
          <div class="side-kv"><span>Kalan Sözleşme</span><span>${m.contractYears} yıl</span></div>
          <div class="side-kv"><span>Kulüp Kuralı</span><span>${D.COUNTRIES[club.country].ownershipRule === '50+1' ? 'Almanya 50+1' : D.COUNTRIES[club.country].ownershipRule === 'dernek' ? 'Dernek Yapısı' : 'Özel Mülkiyet'}</span></div>
        </div>`;
    }

    // Mini Standings
    const rows = E.getSortedTable(s, club.country, club.tier);
    const myIdx = rows.findIndex(r => r.clubId === club.id);
    const start = Math.max(0, Math.min(rows.length - 6, myIdx - 2));
    const slice = rows.slice(start, start + 6);
    document.getElementById('mini-league-title').textContent = club.leagueName;
    document.getElementById('mini-standings').innerHTML = `
      <table class="mini-table">
        ${slice.map((r, i) => {
          const rank = start + i + 1;
          return `
            <tr class="${r.clubId === club.id ? 'user-row' : ''}">
              <td style="width:26px;color:var(--text-muted)">${rank}</td>
              <td>${escapeHtml(r.club.name)}</td>
              <td class="num-col">${r.p}O</td>
              <td class="num-col"><strong>${r.pts}</strong></td>
            </tr>`;
        }).join('')}
      </table>`;

    // Quick Offers
    const activeOffers = s.offers.filter(o => !o.walkedAway);
    document.getElementById('side-offers-count').textContent = activeOffers.length;
    document.getElementById('side-offers-body').innerHTML = activeOffers.length
      ? `<div class="card-list" style="padding:10px 14px;">
          ${activeOffers.slice(0, 3).map(o => `
            <div class="action-row" style="padding:8px 10px;">
              <div class="action-row-info">
                <strong>${escapeHtml(o.clubName)}</strong>
                <span>${E.formatEuro(o.annualSalary)}/yıl · ${escapeHtml(o.leagueName)}</span>
              </div>
              <button type="button" class="btn-ghost btn-sm" data-quick-neg="${o.id}">İncele</button>
            </div>`).join('')}
        </div>`
      : `<div class="empty-state" style="padding:16px;">Aktif transfer teklifi yok. Devre arası ve yaz dönemlerinde yeni teklifler gelir.</div>`;

    document.querySelectorAll('[data-quick-neg]').forEach(btn => {
      btn.addEventListener('click', () => openNegotiationModal(btn.dataset.quickNeg));
    });
  }

  /* -------------------- TAB 2: LEAGUES & CUPS -------------------- */
  function renderLeaguesTab() {
    const cSel = document.getElementById('sel-view-country');
    const tSel = document.getElementById('sel-view-tier');

    cSel.innerHTML = Object.values(D.COUNTRIES)
      .map(c => `<option value="${c.code}" ${c.code === VIEW_COUNTRY ? 'selected' : ''}>${c.name}</option>`).join('');

    const tiers = D.COUNTRIES[VIEW_COUNTRY].tiers;
    tSel.innerHTML = tiers
      .map(t => `<option value="${t.tier}" ${t.tier === VIEW_TIER ? 'selected' : ''}>${t.name}</option>`).join('');

    document.querySelectorAll('#league-subtabs .subtab').forEach(b => b.classList.toggle('active', b.dataset.sub === LEAGUE_SUBTAB));
    document.getElementById('league-selectors').classList.toggle('hidden', LEAGUE_SUBTAB === 'europe' || LEAGUE_SUBTAB === 'intl');
    tSel.classList.toggle('hidden', LEAGUE_SUBTAB === 'cup');

    const root = document.getElementById('leagues-content');
    if (LEAGUE_SUBTAB === 'standings') {
      root.innerHTML = renderStandingsView(VIEW_COUNTRY, VIEW_TIER);
    } else if (LEAGUE_SUBTAB === 'cup') {
      const bracket = STATE.competitions.cups[VIEW_COUNTRY];
      root.innerHTML = renderBracketPanel(bracket, `${D.COUNTRIES[VIEW_COUNTRY].name} · Ulusal Kupa`);
    } else if (LEAGUE_SUBTAB === 'europe') {
      const eu = STATE.competitions.europe;
      root.innerHTML = `
        <div class="section-stack">
          ${renderBracketPanel(eu.ucl, 'Avrupa Kupaları · 1. Kademe')}
          ${renderBracketPanel(eu.uel, 'Avrupa Kupaları · 2. Kademe')}
          ${renderBracketPanel(eu.uecl, 'Avrupa Kupaları · 3. Kademe')}
        </div>`;
    } else {
      const intl = STATE.competitions.intl;
      if (intl) {
        root.innerHTML = renderBracketPanel(intl.bracket, `Milli Takım Turnuvası · ${intl.year}`);
      } else {
        const nextEven = (STATE.season + 1) % 2 === 0 ? STATE.season + 1 : STATE.season + 2;
        const nextName = (nextEven - 2026) % 4 === 0 ? `FIFA Dünya Kupası ${nextEven}` : `UEFA EURO ${nextEven}`;
        root.innerHTML = `
          <div class="panel">
            <div class="empty-state">
              <strong style="display:block;color:var(--text-primary);margin-bottom:6px;">Sıradaki Büyük Turnuva: ${nextName}</strong>
              Milli takım turnuvaları 2 yılda bir yaz döneminde düzenlenir. OVR ve formun yüksekse milli kadroya davet edilirsin!
            </div>
          </div>`;
      }
    }
  }

  function renderStandingsView(countryCode, tier) {
    const league = STATE.world.leagues[countryCode][tier];
    const rows = E.getSortedTable(STATE, countryCode, tier);

    const getZone = (rank) => {
      if (rank === 1) return 'zone-champ';
      if (tier === 1) {
        if (rank <= league.ucl) return 'zone-ucl';
        if (rank <= league.ucl + league.uel) return 'zone-uel';
        if (rank <= league.ucl + league.uel + league.uecl) return 'zone-uecl';
      } else if (league.promote > 0 && rank <= league.promote) {
        return 'zone-ucl';
      }
      if (league.relegate > 0 && rank > rows.length - league.relegate) return 'zone-releg';
      if (league.playout > 0 && rank === rows.length - league.relegate) return 'zone-playout';
      return '';
    };

    const legendItems = [];
    legendItems.push(['var(--zone-champ)', 'Şampiyon']);
    if (tier === 1) {
      if (league.ucl) legendItems.push(['var(--zone-ucl)', 'Şampiyonlar Ligi']);
      if (league.uel) legendItems.push(['var(--zone-uel)', 'Avrupa Ligi']);
      if (league.uecl) legendItems.push(['var(--zone-uecl)', 'Konferans Ligi']);
    } else if (league.promote) {
      legendItems.push(['var(--zone-ucl)', 'Üst Lige Terfi']);
    }
    if (league.playout) legendItems.push(['var(--zone-playout)', 'Play-Out']);
    if (league.relegate) legendItems.push(['var(--zone-releg)', 'Küme Düşme']);

    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${escapeHtml(league.name)} — ${D.COUNTRIES[countryCode].name} (${E.getSeasonLabel(STATE)})</h2>
          <span class="panel-meta">12 Kulüp · Çift Devreli Lig</span>
        </div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Kulüp</th>
                <th class="num-col">O</th>
                <th class="num-col">G</th>
                <th class="num-col">B</th>
                <th class="num-col">M</th>
                <th class="num-col">AG:YG</th>
                <th class="num-col">Av</th>
                <th class="num-col">Puan</th>
              </tr>
            </thead>
            <tbody>
              ${rows.map((r, idx) => {
                const rank = idx + 1;
                const zone = getZone(rank);
                const isUser = r.clubId === STATE.clubId;
                return `
                  <tr class="${zone} ${isUser ? 'user-row' : ''}">
                    <td class="pos-cell">${rank}</td>
                    <td>
                      <div class="club-cell">
                        ${renderCrestSVG(r.club, 24)}
                        <span>${escapeHtml(r.club.name)}</span>
                        ${isUser ? '<span class="badge badge-role">SEN</span>' : ''}
                      </div>
                    </td>
                    <td class="num-col">${r.p}</td>
                    <td class="num-col">${r.w}</td>
                    <td class="num-col">${r.d}</td>
                    <td class="num-col">${r.l}</td>
                    <td class="num-col">${r.gf}:${r.ga}</td>
                    <td class="num-col">${r.gd > 0 ? '+' + r.gd : r.gd}</td>
                    <td class="num-col"><strong>${r.pts}</strong></td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="table-legend">
          ${legendItems.map(([col, lbl]) => `<span class="legend-item"><span class="legend-dot" style="background:${col}"></span>${lbl}</span>`).join('')}
        </div>
      </div>`;
  }

  function renderBracketPanel(bracket, subtitle) {
    if (!bracket) return '<div class="panel"><div class="empty-state">Turnuva verisi henüz oluşmadı.</div></div>';
    const isIntl = bracket.name.includes('EURO') || bracket.name.includes('Dünya');
    const userTeamId = isIntl ? STATE.nationality : STATE.clubId;

    return `
      <div class="panel">
        <div class="panel-header">
          <h2>${escapeHtml(bracket.name)}</h2>
          <span class="panel-meta">${bracket.champion ? `🏆 Şampiyon: ${escapeHtml(bracket.champion.name)}` : escapeHtml(subtitle)}</span>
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
                      <span style="display:flex;align-items:center;gap:6px;min-width:0;">${renderCrestSVG(m.a, 18)} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(m.a.name)}</span></span>
                      <span class="bracket-score">${m.sa !== null ? m.sa : '—'}</span>
                    </div>
                    <div class="bracket-team ${bWin ? 'winner' : aWin ? 'loser' : ''}">
                      <span style="display:flex;align-items:center;gap:6px;min-width:0;">${renderCrestSVG(m.b, 18)} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(m.b.name)}</span></span>
                      <span class="bracket-score">${m.sb !== null ? m.sb + (m.penNote || '') : '—'}</span>
                    </div>
                  </div>`;
              }).join('') : '<div class="empty-state" style="padding:14px;">Henüz oynanmadı</div>'}
            </div>`).join('')}
        </div>
      </div>`;
  }

  /* -------------------- TAB 3: PROFILE & STATS -------------------- */
  function renderProfileTab() {
    const s = STATE;
    const isMgr = s.mode === 'manager';
    const p = s.player;
    const m = s.manager;
    const root = document.getElementById('profile-content');

    const attrsHtml = isMgr
      ? Object.entries(D.MANAGER_ATTR_LABELS).map(([k, lbl]) => renderAttrCard(lbl, m.attrs[k])).join('')
      : Object.entries(D.ATTR_LABELS).map(([k, lbl]) => renderAttrCard(lbl, p.attrs[k])).join('');

    root.innerHTML = `
      <div class="section-stack">
        <div class="kpi-strip">
          <div class="kpi-box">
            <span class="k">${isMgr ? 'Teknik Direktör Puanı' : 'Genel Puan (OVR)'}</span>
            <span class="v" style="color:var(--accent)">${isMgr ? m.rating : p.ovr}</span>
            <span class="sub">${isMgr ? `${D.LICENSES[s.licenseLevel].name} Lisansı` : `${D.POSITIONS[p.pos].name} · ${p.age} yaş`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">${isMgr ? 'Kariyer Galibiyeti' : 'Kariyer İstatistik'}</span>
            <span class="v">${isMgr ? `${m.careerRecord.w} / ${m.careerRecord.p}` : `${p.careerTotals.apps} Maç`}</span>
            <span class="sub">${isMgr ? `${m.careerRecord.d}B · ${m.careerRecord.l}M` : `${p.careerTotals.goals} Gol · ${p.careerTotals.assists} Asist`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">${isMgr ? 'Kulüp Saygınlığı' : 'Milli Takım'}</span>
            <span class="v">${isMgr ? `${s.reputation} / 99` : `${p.careerTotals.intlCaps} Maç`}</span>
            <span class="sub">${isMgr ? 'Uluslararası Teknik İtibar' : `${p.careerTotals.intlGoals} Gol · ${D.COUNTRIES[s.nationality].name}`}</span>
          </div>
          <div class="kpi-box">
            <span class="k">Kupa Müzesi</span>
            <span class="v" style="color:var(--amber)">${s.trophies.length} Kupa</span>
            <span class="sub">${s.awards.length} bireysel ödül</span>
          </div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2>${isMgr ? 'Teknik Direktör Özellikleri' : 'Teknik & Mental Özellikler'}</h2>
            <span class="panel-meta">${isMgr ? `Aktif Sistem: ${E.getTactic(m.tacticId).name}` : `Piyasa Değeri: ${E.formatEuro(p.value)}`}</span>
          </div>
          <div class="attr-grid">${attrsHtml}</div>
        </div>

        <div class="panel">
          <div class="panel-header">
            <h2>Sezon Sezon Kariyer Kütüğü</h2>
            <span class="panel-meta">${s.careerLog.length} tamamlanan sezon</span>
          </div>
          ${s.careerLog.length ? `
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Sezon</th>
                    <th>Rol</th>
                    <th>Kulüp</th>
                    <th>Lig</th>
                    <th class="num-col">Puan/OVR</th>
                    <th class="num-col">Maç</th>
                    <th class="num-col">Gol / G-B-M</th>
                    <th class="num-col">Asist / Puan</th>
                    <th class="num-col">Ort / Sıra</th>
                    <th>Notlar</th>
                  </tr>
                </thead>
                <tbody>
                  ${s.careerLog.slice().reverse().map(row => `
                    <tr>
                      <td><strong>${escapeHtml(row.season)}</strong></td>
                      <td><span class="badge ${row.mode === 'manager' ? 'badge-manager' : 'badge-role'}">${row.mode === 'manager' ? 'TD' : 'OYN'}</span></td>
                      <td>${escapeHtml(row.club)}</td>
                      <td class="tb-muted">${escapeHtml(row.league)}</td>
                      <td class="num-col">${row.ovr}</td>
                      <td class="num-col">${row.apps}</td>
                      <td class="num-col">${row.goals}</td>
                      <td class="num-col">${row.assists}</td>
                      <td class="num-col">${row.avgRating}</td>
                      <td>${escapeHtml(row.notes)}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>` : '<div class="empty-state">İlk sezon tamamlandığında kariyer kütüğün burada oluşacak.</div>'}
        </div>

        <div class="grid-2">
          <div class="panel">
            <div class="panel-header">
              <h2>Kupa Müzesi &amp; Bireysel Ödüller</h2>
              <span class="panel-meta">${s.trophies.length + s.awards.length} başarı</span>
            </div>
            ${(s.trophies.length || s.awards.length) ? `
              <div class="trophy-grid">
                ${s.trophies.map(t => `
                  <div class="trophy-card">
                    <span class="trophy-icon">${t.type === 'euro' ? '🌟' : t.type === 'intl' ? '🌍' : '🏆'}</span>
                    <div>
                      <div class="trophy-name">${escapeHtml(t.name)}</div>
                      <div class="trophy-meta">${escapeHtml(t.club)} · ${escapeHtml(t.season)}</div>
                    </div>
                  </div>`).join('')}
                ${s.awards.map(a => `
                  <div class="trophy-card">
                    <span class="trophy-icon">🥇</span>
                    <div>
                      <div class="trophy-name">${escapeHtml(a.name)}</div>
                      <div class="trophy-meta">${escapeHtml(a.club)} · ${escapeHtml(a.season)}</div>
                    </div>
                  </div>`).join('')}
              </div>` : '<div class="empty-state">Müze henüz boş. İlk kupan seni bekliyor!</div>'}
          </div>

          <div class="panel">
            <div class="panel-header">
              <h2>Sakatlık Geçmişi</h2>
              <span class="panel-meta">${p.injuryHistory.length} kayıt</span>
            </div>
            ${p.injuryHistory.length ? `
              <div class="card-list">
                ${p.injuryHistory.map(inj => `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(inj.name)}</strong>
                      <span>${escapeHtml(inj.club)} · ${escapeHtml(inj.season)}</span>
                    </div>
                    <span class="badge badge-danger">${inj.weeks} Hafta</span>
                  </div>`).join('')}
              </div>` : '<div class="empty-state">Henüz ciddi bir sakatlık geçmişin yok. Vücuduna iyi bak!</div>'}
          </div>
        </div>
      </div>`;
  }

  function renderAttrCard(name, val) {
    const cls = val >= 78 ? 'high' : val >= 64 ? 'mid' : 'low';
    return `
      <div class="attr-card">
        <div class="attr-top">
          <span class="attr-name">${escapeHtml(name)}</span>
          <span class="attr-val ${cls}">${val}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill ${val < 60 ? 'bad' : val < 72 ? 'warn' : ''}" style="width:${val}%"></div>
        </div>
      </div>`;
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
          <div class="kpi-box">
            <span class="k">Banka Nakdi</span>
            <span class="v" style="color:var(--accent)">${E.formatEuroFull(s.finance.cash)}</span>
            <span class="sub">Hemen kullanılabilir bakiye</span>
          </div>
          <div class="kpi-box">
            <span class="k">Yıllık Net Maaş</span>
            <span class="v">${E.formatEuroFull(isMgr ? s.manager.salary : s.player.salary)}</span>
            <span class="sub">Her sezon sonu hesaplanır</span>
          </div>
          <div class="kpi-box">
            <span class="k">Pasif Kira Geliri</span>
            <span class="v" style="color:var(--info)">${E.formatEuroFull(s.finance.passiveIncome)}/yıl</span>
            <span class="sub">Gayrimenkul &amp; yatırımlardan</span>
          </div>
          <div class="kpi-box">
            <span class="k">Toplam Şahsi Servet</span>
            <span class="v" style="color:var(--amber)">${E.formatEuroFull(totalWealth)}</span>
            <span class="sub">Nakit + Gayrimenkuller</span>
          </div>
        </div>

        <div class="grid-2">
          <!-- Languages -->
          <div class="panel">
            <div class="panel-header">
              <h2>Dil Kursları (A1 → C1)</h2>
              <span class="panel-meta">${s.life.courseTakenThisPhase ? 'Bu dönem kurs alındı' : '1 kurs hakkı açık'}</span>
            </div>
            <div class="card-list">
              ${Object.values(D.LANGUAGES).map(l => {
                const lvl = s.languages[l.code] || 0;
                const cost = Math.round(l.costPerLevel * (1 + lvl * 0.25));
                const maxed = lvl >= 5;
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${l.name} <span class="badge ${lvl >= 4 ? 'badge-role' : 'badge-neutral'}">${D.LANG_LEVELS[lvl]}</span></strong>
                      <span>${maxed ? 'Akıcı / Ana dil seviyesi' : `Sonraki seviye: ${D.LANG_LEVELS[lvl + 1]} · ${E.formatEuroFull(cost)}`}</span>
                    </div>
                    <button type="button" class="btn-secondary btn-sm" data-lang-code="${l.code}" ${maxed || s.life.courseTakenThisPhase ? 'disabled' : ''}>
                      ${maxed ? 'Tamamlandı' : 'Ders Al'}
                    </button>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <!-- Investments -->
          <div class="panel">
            <div class="panel-header">
              <h2>Gayrimenkul &amp; Yatırımlar</h2>
              <span class="panel-meta">Uzun vadeli servet</span>
            </div>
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
                    <button type="button" class="btn-primary btn-sm" data-buy-inv="${inv.id}" ${maxed || s.finance.cash < inv.cost ? 'disabled' : ''}>
                      ${maxed ? 'Dolu' : E.formatEuro(inv.cost)}
                    </button>
                  </div>`;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="grid-2">
          <!-- Private Staff & Relationship -->
          <div class="panel">
            <div class="panel-header">
              <h2>Özel Performans Ekibi</h2>
              <span class="panel-meta">Yıllık abonelik</span>
            </div>
            <div class="card-list">
              ${D.PERSONAL_STAFF.map(st => {
                const active = !!s.life.staff[st.id];
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(st.name)} ${active ? '<span class="badge badge-role">AKTİF</span>' : ''}</strong>
                      <span>${escapeHtml(st.desc)} (${E.formatEuroFull(st.annualCost)}/yıl)</span>
                    </div>
                    <button type="button" class="${active ? 'btn-danger' : 'btn-secondary'} btn-sm" data-toggle-staff="${st.id}">
                      ${active ? 'İptal Et' : 'Tut'}
                    </button>
                  </div>`;
              }).join('')}
            </div>
          </div>

          <!-- Licenses & Transition to Manager -->
          <div class="panel">
            <div class="panel-header">
              <h2>UEFA Lisansları &amp; Kulübeye Geçiş</h2>
              <span class="panel-meta">Mevcut: ${D.LICENSES[s.licenseLevel].name}</span>
            </div>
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
                    <strong>👔 Futbolculuğu Bırak &amp; Teknik Direktör Ol</strong>
                    <span>26 yaşından itibaren kramponları asıp doğrudan Teknik Direktörlük Kariyerine geçiş yapabilirsin. Mevcut UEFA lisansın ve futbolculuk itibarın başlangıç puanına eklenir!</span>
                  </div>
                  <button type="button" class="btn-amber btn-sm" id="btn-to-manager" ${s.player.age < 26 ? 'disabled' : ''}>Geçiş Yap</button>
                </div>` : ''}

              <div class="action-row">
                <div class="action-row-info">
                  <strong>İlişki &amp; Aile Yaşamı</strong>
                  <span>${escapeHtml(D.RELATIONSHIP_STAGES[s.life.relationshipIdx].desc)} (Yıllık gider: ${E.formatEuroFull(D.RELATIONSHIP_STAGES[s.life.relationshipIdx].annualCost)})</span>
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
            <div class="panel-header">
              <h2>Menajerlik Sözleşmesi</h2>
              <span class="panel-meta">Pazarlık &amp; Transfer Ağı</span>
            </div>
            <div class="card-list">
              ${D.AGENTS.map(ag => {
                const isCur = s.life.agentId === ag.id;
                return `
                  <div class="action-row">
                    <div class="action-row-info">
                      <strong>${escapeHtml(ag.name)} ${isCur ? '<span class="badge badge-role">MEVCUT</span>' : ''}</strong>
                      <span>${escapeHtml(ag.desc)} · Komisyon: %${Math.round(ag.commission * 100)} · Fesih: ${E.formatEuro(ag.buyoutFee)} · Min OVR: ${ag.minOvr}</span>
                    </div>
                    <button type="button" class="btn-secondary btn-sm" data-set-agent="${ag.id}" ${isCur || s.player.ovr < ag.minOvr ? 'disabled' : ''}>
                      ${isCur ? 'Aktif' : 'Anlaş'}
                    </button>
                  </div>`;
              }).join('')}
            </div>
          </div>` : ''}
      </div>`;

    root.querySelectorAll('[data-lang-code]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.takeLanguageCourse(STATE, btn.dataset.langCode);
        if (res.error) showToast(res.error, 'error');
        else showToast('Dil eğitimi tamamlandı!');
        renderAll();
      });
    });
    root.querySelectorAll('[data-buy-inv]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.buyInvestment(STATE, btn.dataset.buyInv);
        if (res.error) showToast(res.error, 'error');
        else showToast('Yatırım portföyüne eklendi!');
        renderAll();
      });
    });
    root.querySelectorAll('[data-toggle-staff]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.togglePersonalStaff(STATE, btn.dataset.toggleStaff);
        if (res.error) showToast(res.error, 'error');
        else showToast(res.active ? 'Özel ekip üyesi işe alındı.' : 'Sözleşme sonlandırıldı.');
        renderAll();
      });
    });
    root.querySelectorAll('[data-set-agent]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.changeAgent(STATE, btn.dataset.setAgent);
        if (res.error) showToast(res.error, 'error');
        else showToast('Menajerlik anlaşması güncellendi.');
        renderAll();
      });
    });
    const relSel = document.getElementById('sel-relationship');
    if (relSel) {
      relSel.addEventListener('change', () => {
        E.setRelationshipStage(STATE, parseInt(relSel.value, 10));
        showToast('Özel hayat durumun güncellendi.');
        renderAll();
      });
    }
    const licBtn = document.getElementById('btn-buy-license');
    if (licBtn) {
      licBtn.addEventListener('click', () => {
        const res = E.pursueLicense(STATE);
        if (res.error) showToast(res.error, 'error');
        else showToast('Yeni UEFA antrenörlük lisansı alındı!');
        renderAll();
      });
    }
    const toMgrBtn = document.getElementById('btn-to-manager');
    if (toMgrBtn) {
      toMgrBtn.addEventListener('click', () => {
        openModal(
          'Teknik Direktörlüğe Geçiş Onayı',
          '<p>Futbolculuk kariyerini sonlandırıp hemen Teknik Direktörlük Kariyerine geçmek istiyor musun? Tüm servetin, dillerin, kupaların ve kariyer kütüğün korunacak!</p>',
          '<button type="button" class="btn-secondary" id="btn-cancel-mgr">İptal</button><button type="button" class="btn-amber" id="btn-confirm-mgr">Evet, Kulübeye Geç!</button>'
        );
        document.getElementById('btn-cancel-mgr').addEventListener('click', closeModal);
        document.getElementById('btn-confirm-mgr').addEventListener('click', () => {
          const res = E.transitionToManager(STATE);
          closeModal();
          if (res.error) showToast(res.error, 'error');
          else showToast('Teknik Direktörlük kariyerin başladı!');
          renderAll();
        });
      });
    }
  }

  /* -------------------- TAB 5: SQUAD & TRANSFER HUB -------------------- */
  function renderSquadTab() {
    const s = STATE;
    const club = E.getCurrentClub(s);
    const root = document.getElementById('squad-content');

    if (s.mode === 'player') {
      const samePos = s.squad.filter(pl => pl.pos === s.player.pos).sort((a, b) => b.ovr - a.ovr);
      const activeOffers = s.offers.filter(o => !o.walkedAway);
      const tactic = E.getTactic(club.manager.tacticId);

      root.innerHTML = `
        <div class="section-stack">
          <div class="panel">
            <div class="panel-header">
              <h2>${escapeHtml(club.name)} — Mevki Rekabeti (${D.POSITIONS[s.player.pos].name})</h2>
              <span class="panel-meta">Hoca: ${escapeHtml(club.manager.name)} · ${escapeHtml(tactic.name)}</span>
            </div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr><th>Oyuncu</th><th>Yaş</th><th class="num-col">OVR</th><th>Durum</th></tr>
                </thead>
                <tbody>
                  <tr class="user-row">
                    <td>${escapeHtml(s.name)} <span class="badge badge-role">SEN</span></td>
                    <td>${s.player.age}</td>
                    <td class="num-col"><strong>${s.player.ovr}</strong></td>
                    <td>Hoca Güveni %${s.player.trust} · Form %${s.player.form}</td>
                  </tr>
                  ${samePos.map(pl => `
                    <tr>
                      <td>${escapeHtml(pl.name)}${pl.isCaptain ? ' ©' : ''}</td>
                      <td>${pl.age}</td>
                      <td class="num-col"><strong>${pl.ovr}</strong></td>
                      <td class="tb-muted">${pl.ovr > s.player.ovr ? 'Önündeki 1. Tercih' : 'Forma Rakibin'}</td>
                    </tr>`).join('')}
                </tbody>
              </table>
            </div>
          </div>

          <div class="panel">
            <div class="panel-header">
              <h2>Gelen Transfer &amp; Sözleşme Teklifleri</h2>
              <span class="panel-meta">${activeOffers.length} açık teklif</span>
            </div>
            <div style="padding:14px 16px;">
              ${activeOffers.length
                ? `<div class="offers-grid">${activeOffers.map(o => renderOfferCard(o)).join('')}</div>`
                : '<div class="empty-state">Şu an masada açık teklif yok. Ocak (Devre Arası) ve Haziran (Yaz) dönemlerinde yeni teklifler gelir.</div>'}
            </div>
          </div>
        </div>`;

      bindOfferButtons(root);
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
        <!-- Management Controls Strip -->
        <div class="kpi-strip">
          <div class="kpi-box">
            <span class="k">Transfer Bütçesi</span>
            <span class="v" style="color:var(--accent)">${E.formatEuro(club.budget)}</span>
            <div style="margin-top:8px;"><button type="button" class="btn-secondary btn-sm" id="btn-budget-pressure">Yönetime Bütçe Baskısı</button></div>
          </div>
          <div class="kpi-box">
            <span class="k">Soyunma Odası Primi</span>
            <span class="v">${E.formatEuro(bonusCost)}</span>
            <div style="margin-top:8px;"><button type="button" class="btn-amber btn-sm" id="btn-personal-bonus" ${s.finance.cash < bonusCost ? 'disabled' : ''}>Şahsi Servetten Prim Dağıt</button></div>
          </div>
          <div class="kpi-box">
            <span class="k">Kulüp Ortaklığı (${rule === '50+1' ? '50+1 Kuralı' : rule === 'dernek' ? 'Dernek' : 'Stratejik Hisse'})</span>
            <span class="v">%${sharePct} Hisse</span>
            <div style="margin-top:8px;"><button type="button" class="btn-secondary btn-sm" id="btn-buy-share">Azınlık Hissesi Al (+%5)</button></div>
          </div>
        </div>

        <!-- Tactics -->
        <div class="panel">
          <div class="panel-header">
            <h2>Taktik Felsefesi</h2>
            <span class="panel-meta">Gol beklentisi, savunma güvenliği ve sakatlık/yorgunluk dengesi</span>
          </div>
          <div class="tactic-grid">
            ${D.TACTICS.map(t => `
              <button type="button" class="tactic-card ${m.tacticId === t.id ? 'active' : ''}" data-mgr-tactic="${t.id}">
                <strong>${escapeHtml(t.name)}</strong>
                <small>${escapeHtml(t.desc)}</small>
              </button>`).join('')}
          </div>
        </div>

        <!-- Incoming Buyer Bids from Fiyat Yoklaması -->
        ${m.pendingBids.length ? `
          <div class="panel">
            <div class="panel-header">
              <h2>Fiyat Yoklaması Sonuçları — Gelen Bonservis Teklifleri</h2>
              <span class="panel-meta">${m.pendingBids.length} teklif</span>
            </div>
            <div class="card-list">
              ${m.pendingBids.map(b => `
                <div class="action-row">
                  <div class="action-row-info">
                    <strong>${escapeHtml(b.playerName)} (${D.POSITIONS[b.playerPos].code} · OVR ${b.playerOvr})</strong>
                    <span>Alıcı: <strong>${escapeHtml(b.buyerName)}</strong> · Teklif: <strong>${E.formatEuroFull(b.amount)}</strong></span>
                  </div>
                  <button type="button" class="btn-primary btn-sm" data-sell-bid="${b.id}">Satışı Onayla</button>
                </div>`).join('')}
            </div>
          </div>` : ''}

        <!-- Full Squad Table -->
        <div class="panel">
          <div class="panel-header">
            <h2>Tam Kadro Listesi (${s.squad.length} Oyuncu)</h2>
            <span class="panel-meta">Kaptanı veya eski dostu satışa çıkarmak soyunma odasını karıştırır!</span>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Mevki</th>
                  <th>Oyuncu</th>
                  <th class="num-col">Yaş</th>
                  <th class="num-col">OVR</th>
                  <th class="num-col">Statlar</th>
                  <th>Moral / Durum</th>
                  <th class="num-col">Değer</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                ${sortedSquad.map(pl => `
                  <tr>
                    <td><span class="badge badge-neutral">${D.POSITIONS[pl.pos].code}</span></td>
                    <td>
                      <strong>${escapeHtml(pl.name)}</strong>
                      ${pl.isCaptain ? '<span class="badge badge-manager" title="Kaptan">KAPTAN</span>' : ''}
                      ${pl.isCloseAlly ? '<span class="badge badge-info" title="Soyunma odasında çok sevilen">DOST</span>' : ''}
                    </td>
                    <td class="num-col">${pl.age}</td>
                    <td class="num-col"><strong style="color:${pl.ovr >= club.strength + 2 ? 'var(--accent)' : 'inherit'}">${pl.ovr}</strong></td>
                    <td class="num-col tb-muted">${pl.key1}/${pl.key2}</td>
                    <td>
                      <span class="${pl.morale < 55 ? 'badge badge-danger' : 'tb-muted'}">%${pl.morale} · ${escapeHtml(pl.happiness)}</span>
                    </td>
                    <td class="num-col">${E.formatEuro(pl.value)}</td>
                    <td style="white-space:nowrap;">
                      <button type="button" class="btn-ghost btn-sm" data-inquire-pl="${pl.id}" ${pl.marketInquired ? 'disabled' : ''}>
                        ${pl.marketInquired ? 'Yoklandı' : 'Fiyat Yokla'}
                      </button>
                      ${pl.morale < 65 ? `<button type="button" class="btn-secondary btn-sm" data-talk-pl="${pl.id}">İkna Et</button>` : ''}
                    </td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>

        <!-- Scout List -->
        <div class="panel">
          <div class="panel-header">
            <h2>Scout Listesi &amp; Transfer Pazarı</h2>
            <span class="panel-meta">Kalan Bütçe: ${E.formatEuro(club.budget)}</span>
          </div>
          <div class="card-list">
            ${s.scoutList.length ? s.scoutList.map(sc => `
              <div class="action-row">
                <div class="action-row-info">
                  <strong><span class="badge badge-neutral">${D.POSITIONS[sc.pos].code}</span> ${escapeHtml(sc.name)} (${sc.age} yaş · OVR ${sc.ovr})</strong>
                  <span>${escapeHtml(sc.sourceClub)} · Potansiyel: <strong>${sc.potentialHint}</strong> · "${escapeHtml(sc.scoutNote)}"</span>
                </div>
                <div style="display:flex;gap:6px;flex-shrink:0;flex-wrap:wrap;">
                  <button type="button" class="btn-primary btn-sm" data-sign-buy="${sc.id}" ${club.budget < sc.fee ? 'disabled' : ''}>Satın Al (${E.formatEuro(sc.fee)})</button>
                  ${sc.isLoanAvail ? `<button type="button" class="btn-secondary btn-sm" data-sign-loan="${sc.id}" ${club.budget < sc.loanFee ? 'disabled' : ''}>Kirala (${E.formatEuro(sc.loanFee)})</button>` : ''}
                </div>
              </div>`).join('') : '<div class="empty-state">Bu dönem scout listesi tükendi. Yeni dönemde taze raporlar gelecek.</div>'}
          </div>
        </div>
      </div>`;

    root.querySelectorAll('[data-mgr-tactic]').forEach(btn => {
      btn.addEventListener('click', () => {
        E.setManagerTactic(STATE, btn.dataset.mgrTactic);
        showToast('Taktik felsefesi güncellendi.');
        renderAll();
      });
    });
    root.querySelectorAll('[data-inquire-pl]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.inquireMarketPrice(STATE, btn.dataset.inquirePl);
        if (res.error) showToast(res.error, 'error');
        else showToast(`Fiyat yoklaması: ${res.buyerName} ${E.formatEuro(res.bidAmount)} önerdi!${res.crisisNote ? ' (Soyunma odası tepkili!)' : ''}`, res.crisisNote ? 'warn' : 'ok');
        renderAll();
      });
    });
    root.querySelectorAll('[data-sell-bid]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.acceptSquadBid(STATE, btn.dataset.sellBid);
        if (res.error) showToast(res.error, 'error');
        else showToast('Satış tamamlandı, bütçen güncellendi!');
        renderAll();
      });
    });
    root.querySelectorAll('[data-talk-pl]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.talkToSquadPlayer(STATE, btn.dataset.talkPl);
        showToast(res.msg, res.success ? 'ok' : 'warn');
        renderAll();
      });
    });
    root.querySelectorAll('[data-sign-buy]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.signScoutPlayer(STATE, btn.dataset.signBuy, false);
        if (res.error) showToast(res.error, 'error');
        else showToast('Yeni oyuncu kadroya katıldı!');
        renderAll();
      });
    });
    root.querySelectorAll('[data-sign-loan]').forEach(btn => {
      btn.addEventListener('click', () => {
        const res = E.signScoutPlayer(STATE, btn.dataset.signLoan, true);
        if (res.error) showToast(res.error, 'error');
        else showToast('Kiralık transfer tamamlandı!');
        renderAll();
      });
    });
    document.getElementById('btn-budget-pressure')?.addEventListener('click', () => {
      const res = E.requestBudgetIncrease(STATE);
      showToast(res.msg, res.success ? 'ok' : 'error');
      renderAll();
    });
    document.getElementById('btn-personal-bonus')?.addEventListener('click', () => {
      const res = E.distributePersonalBonus(STATE);
      if (res.error) showToast(res.error, 'error');
      else showToast('Kendi servetinden prim dağıtıldı, takım morali tavan yaptı!');
      renderAll();
    });
    document.getElementById('btn-buy-share')?.addEventListener('click', () => {
      const res = E.investInClubOwnership(STATE);
      if (res.error) showToast(res.error, 'error');
      else showToast(`Tebrikler! Kulüpte %${res.newPct} stratejik ortaklığa ulaştın.`);
      renderAll();
    });
  }

  /* -------------------- SAVE / MENU MODAL -------------------- */
  function openMenuModal() {
    const slots = E.listSlots();
    const body = `
      <div class="tb-muted">Kariyerin her hamlede otomatik olarak <strong>Slot ${STATE.slot + 1}</strong>'e kaydedilir.</div>
      <div style="display:flex;flex-wrap:wrap;gap:8px;">
        <button type="button" class="btn-primary btn-sm" id="btn-export-json">JSON Olarak Dışa Aktar</button>
        <label class="btn-secondary btn-sm file-upload-btn" for="import-json-modal">
          JSON İçe Aktar
          <input type="file" id="import-json-modal" accept=".json,application/json" hidden />
        </label>
        <button type="button" class="btn-ghost btn-sm" id="btn-back-start">Ana Menüye Dön</button>
      </div>
      <div style="border-top:1px solid var(--border-subtle);padding-top:12px;display:flex;flex-direction:column;gap:8px;">
        <strong style="font-size:12px;color:var(--text-secondary);">KAYIT SLOTLARI</strong>
        ${slots.map(sl => `
          <div class="slot-card" style="padding:10px 12px;">
            <div class="slot-info">
              ${sl.empty ? '' : renderCrestSVG(sl.club, 26)}
              <div>
                <div class="slot-title">${sl.empty ? `Slot ${sl.slot + 1} (Boş)` : `${escapeHtml(sl.name)} — ${escapeHtml(sl.clubName)}`} ${sl.slot === STATE.slot ? '<span class="badge badge-role">AKTİF</span>' : ''}</div>
                ${sl.empty ? '' : `<div class="slot-meta">${escapeHtml(sl.season)} · OVR ${sl.ovr}</div>`}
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
    document.getElementById('btn-export-json').addEventListener('click', () => {
      E.exportStateJson(STATE);
      showToast('Kariyer JSON dosyası indirildi.');
    });
    document.getElementById('import-json-modal').addEventListener('change', handleJsonImport);
    document.getElementById('btn-back-start').addEventListener('click', () => {
      closeModal();
      document.getElementById('screen-game').classList.remove('active');
      document.getElementById('screen-start').classList.add('active');
      renderStartSlots();
    });
    document.querySelectorAll('[data-save-to]').forEach(btn => {
      btn.addEventListener('click', () => {
        STATE.slot = parseInt(btn.dataset.saveTo, 10);
        E.saveToSlot(STATE);
        showToast(`Slot ${STATE.slot + 1}'e kaydedildi!`);
        openMenuModal();
      });
    });
    document.querySelectorAll('[data-switch-slot]').forEach(btn => {
      btn.addEventListener('click', () => {
        const loaded = E.loadSlot(parseInt(btn.dataset.switchSlot, 10));
        if (loaded) {
          closeModal();
          startGame(loaded);
          showToast(`Slot ${loaded.slot + 1} yüklendi.`);
        }
      });
    });
  }

  /* -------------------- GLOBAL EVENT LISTENERS -------------------- */
  function initGlobalEvents() {
    document.querySelectorAll('.nav-tab').forEach(btn => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll('#league-subtabs .subtab').forEach(btn => {
      btn.addEventListener('click', () => {
        LEAGUE_SUBTAB = btn.dataset.sub;
        renderLeaguesTab();
      });
    });

    document.getElementById('sel-view-country').addEventListener('change', (e) => {
      VIEW_COUNTRY = e.target.value;
      renderLeaguesTab();
    });

    document.getElementById('sel-view-tier').addEventListener('change', (e) => {
      VIEW_TIER = parseInt(e.target.value, 10);
      renderLeaguesTab();
    });

    document.getElementById('btn-jump-league').addEventListener('click', () => {
      const club = E.getCurrentClub(STATE);
      VIEW_COUNTRY = club.country;
      VIEW_TIER = club.tier;
      LEAGUE_SUBTAB = 'standings';
      switchTab('leagues');
    });

    document.getElementById('btn-open-menu').addEventListener('click', openMenuModal);
    document.getElementById('btn-modal-close').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', (e) => {
      if (e.target.id === 'modal-backdrop') closeModal();
    });
  }

  /* -------------------- BOOTSTRAP -------------------- */
  document.addEventListener('DOMContentLoaded', () => {
    initStartScreen();
    initGlobalEvents();
  });
})(window);
