/* ==========================================================================
   KARİYER 27 — Week-by-Week Global Football Career & Manager Engine
   23 Countries · 56 Leagues · 876 Real Clubs · 6,700+ Real Players
   100% Static Vanilla JS (ES6+), 3-Slot localStorage + JSON Export/Import
   ========================================================================== */

(function (global) {
  'use strict';

  const D = global.KariyerData;
  const SLOT_PREFIX = 'kariyer27_v2_slot_';

  /* -------------------- STATIC CLUB CATALOG (NOT STORED IN LOCALSTORAGE) -------------------- */
  const CLUB_CATALOG = {};
  (function initCatalog() {
    for (const cCode of Object.keys(D.COUNTRIES)) {
      const c = D.COUNTRIES[cCode];
      for (const tObj of c.tiers) {
        for (const raw of tObj.clubs) {
          // [id, name, short, c1, c2, style, str, fin, logoCode, tmId, mgrName, keyPlayers]
          const [id, name, short, c1, c2, style, baseStr, finance, logoCode, tmId, mgrName, keyPlayers] = raw;
          CLUB_CATALOG[id] = {
            id, name, short, c1, c2, style,
            country: cCode,
            baseTier: tObj.tier,
            baseLeagueName: tObj.name,
            baseStrength: baseStr,
            baseFinance: finance,
            logoCode: logoCode || '',
            tmId: tmId || '',
            realManager: mgrName || '',
            realPlayers: keyPlayers || []
          };
        }
      }
    }
    for (const cCode of Object.keys(D.COUNTRIES)) {
      for (const raw of D.COUNTRIES[cCode].retiredClubs || []) {
        const [id, name, short, c1, c2, style, baseStr, finance, logoCode, tmId, mgrName, keyPlayers] = raw;
        if (CLUB_CATALOG[id]) continue;
        CLUB_CATALOG[id] = { id, name, short, c1, c2, style, country: cCode, baseTier: 5, baseLeagueName: 'Amatör', baseStrength: baseStr, baseFinance: finance, logoCode: logoCode || '', tmId: tmId || '', realManager: mgrName || '', realPlayers: keyPlayers || [] };
      }
    }
    for (const ex of D.EXTRA_EURO_CLUBS) {
      CLUB_CATALOG[ex.id] = {
        id: ex.id, name: ex.name, short: ex.short, c1: ex.c1, c2: ex.c2, style: ex.style,
        country: 'EU', baseTier: 1, baseLeagueName: 'Avrupa', baseStrength: ex.ovr,
        baseFinance: 4, logoCode: ex.logoCode || '', tmId: '', realManager: '', realPlayers: []
      };
    }
  })();

  /* -------------------- UTILITY HELPERS -------------------- */
  function rand(min, max) { return Math.random() * (max - min) + min; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function uid(prefix = 'id') { return `${prefix}_${Math.random().toString(36).slice(2, 9)}`; }

  function formatEuro(amount) {
    const n = Math.round(amount || 0);
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1000000) return `${sign}€${(abs / 1000000).toFixed(2).replace('.', ',')}M`;
    return `${sign}€${abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }

  function formatEuroFull(amount) {
    const n = Math.round(amount || 0);
    const sign = n < 0 ? '-' : '';
    return `${sign}€${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }

  function randomPersonName(nationCode) {
    const nat = D.BIRTH_NATIONS[nationCode];
    const poolKey = nat?.namePool || (D.NAMES[nationCode] ? nationCode : 'EN');
    const pool = D.NAMES[poolKey] || D.NAMES.TR;
    return `${pick(pool.first)} ${pick(pool.last)}`;
  }

  function calcOvr(pos, attrs) {
    const w = D.POSITIONS[pos].weights;
    let total = 0;
    for (const k in w) total += (attrs[k] || 50) * w[k];
    return clamp(Math.round(total), 45, 96);
  }

  function calcManagerRating(mAttrs) {
    const vals = Object.values(mAttrs);
    return clamp(Math.round(vals.reduce((a, b) => a + b, 0) / vals.length), 45, 96);
  }

  function estimateAnnualSalary(ovr, tier, countryCode) {
    const coeff = (D.COUNTRIES[countryCode]?.uefaCoeff || 0.95);
    let base = 18000;
    if (tier >= 5) base = 6500 + Math.max(0, ovr - 50) * 1100;
    else if (tier === 4) base = 9000 + Math.max(0, ovr - 52) * 1800;
    else if (tier === 3) base = 14000 + Math.max(0, ovr - 55) * 2600;
    else if (tier === 2) base = 52000 + Math.max(0, ovr - 60) * 14500;
    else {
      if (ovr < 70) base = 210000 + Math.max(0, ovr - 62) * 34000;
      else if (ovr < 78) base = 540000 + (ovr - 70) * 185000;
      else if (ovr < 84) base = 2100000 + (ovr - 78) * 650000;
      else base = 6200000 + (ovr - 84) * 1250000;
    }
    return Math.max(6000, Math.round((base * coeff * rand(0.88, 1.14)) / 500) * 500);
  }

  function estimateMarketValue(ovr, age, tier, countryCode) {
    const coeff = (D.COUNTRIES[countryCode]?.uefaCoeff || 0.95);
    let base = 35000;
    if (ovr < 63) base = 32000 + Math.max(0, ovr - 51) * 18000;
    else if (ovr < 70) base = 220000 + (ovr - 63) * 145000;
    else if (ovr < 76) base = 1300000 + (ovr - 70) * 850000;
    else if (ovr < 82) base = 7000000 + (ovr - 76) * 3600000;
    else base = 30000000 + (ovr - 82) * 11500000;

    let ageMod = 1.0;
    if (age <= 21) ageMod = 1.32;
    else if (age <= 25) ageMod = 1.18;
    else if (age <= 28) ageMod = 1.0;
    else if (age <= 31) ageMod = 0.68;
    else if (age <= 34) ageMod = 0.35;
    else ageMod = 0.14;

    const tierMod = tier === 1 ? 1.12 : tier === 2 ? 0.85 : tier === 3 ? 0.62 : tier === 4 ? 0.45 : 0.32;
    return Math.max(10000, Math.round((base * ageMod * tierMod * coeff) / 5000) * 5000);
  }

  /* -------------------- FOOTBALL MANAGER 1-20 ATTRIBUTE ENGINE -------------------- */
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0);
  }

  function seededRng(seed) {
    let s = seed >>> 0;
    return function () {
      s = (Math.imul(1664525, s) + 1013904223) >>> 0;
      return s / 4294967296;
    };
  }

  function generateFMAttrs(pos, ovr, seedStr = null) {
    const rng = seedStr ? seededRng(hashSeed(seedStr)) : Math.random;
    const rInt = (a, b) => Math.floor(rng() * (b - a + 1)) + a;

    // Convert 50..94 OVR smoothly to FM 1..20 core scale (~9.5 at 55 OVR, ~13 at 72 OVR, ~17 at 88 OVR)
    const core = clamp((ovr - 24) / 3.85, 6.5, 18.8);
    const roles = D.FM_ROLES[pos] || D.FM_ROLES.CM;
    const primaryRole = roles[0];
    const keySet = new Set(primaryRole.key);
    const prefSet = new Set(primaryRole.pref);

    const out = {};
    const allLists = [...D.FM_ATTRS.technical, ...D.FM_ATTRS.mental, ...D.FM_ATTRS.physical];
    for (const [k] of allLists) {
      let val;
      if (keySet.has(k)) {
        val = Math.round(core + rInt(-1, 2));
      } else if (prefSet.has(k)) {
        val = Math.round(core - 1.2 + rInt(-2, 2));
      } else {
        // Non-position skills (e.g. Tackling/Marking for a Striker, Finishing for a CB)
        const isDefStat = k === 'marking' || k === 'tackling' || k === 'positioning';
        const isAttStat = k === 'finishing' || k === 'crossing' || k === 'flair' || k === 'offTheBall';
        const isPhys = D.FM_ATTRS.physical.some(x => x[0] === k);
        if (pos === 'ST' && isDefStat) val = rInt(3, 8);
        else if (pos === 'CB' && isAttStat) val = rInt(4, 9);
        else if (isPhys) val = Math.round(core - 1.5 + rInt(-2, 2));
        else val = Math.round(core - 3.2 + rInt(-3, 2));
      }
      out[k] = clamp(val, 2, 20);
    }
    return out;
  }

  function calcRoleStars(pos, fmAttrs, role) {
    if (!fmAttrs || !role) return 3.0;
    const kSum = role.key.reduce((s, k) => s + (fmAttrs[k] || 10), 0);
    const pSum = role.pref.reduce((s, k) => s + (fmAttrs[k] || 10), 0);
    const avg = (kSum * 1.4 + pSum * 0.9) / (role.key.length * 1.4 + role.pref.length * 0.9);
    // Map FM avg 6..18 to 1.0..5.0 stars in 0.5 increments
    const raw = clamp(1.0 + ((avg - 6.5) / 10.5) * 4.0, 1.0, 5.0);
    return Math.round(raw * 2) / 2;
  }

  function generateBioMeta(pos, age, seedStr = null) {
    const rng = seedStr ? seededRng(hashSeed(seedStr + '_bio')) : Math.random;
    const rInt = (a, b) => Math.floor(rng() * (b - a + 1)) + a;
    const hRange = pos === 'GK' ? [186, 198] : pos === 'CB' ? [183, 195] : pos === 'ST' ? [177, 194] : pos === 'W' || pos === 'CAM' ? [168, 183] : [174, 188];
    const heightCm = rInt(hRange[0], hRange[1]);
    const weightKg = Math.round(heightCm - 105 + rInt(-4, 6) - (age <= 17 ? 3 : 0));
    const footRoll = rng();
    const foot = footRoll < 0.68 ? 'Sağ Ayak' : footRoll < 0.91 ? 'Sol Ayak' : 'İki Ayak';
    const secMap = { GK: null, CB: 'CDM', FB: 'W', CDM: 'CM', CM: 'CAM', CAM: 'W', W: 'ST', ST: 'W' };
    const day = String(rInt(1, 28)).padStart(2, '0');
    const mon = String(rInt(1, 12)).padStart(2, '0');
    const birthYear = 2026 - age;
    const personality = D.PERSONALITIES[rInt(0, D.PERSONALITIES.length - 1)];
    return { heightCm, weightKg, foot, secondaryPos: secMap[pos], birthDate: `${day}/${mon}/${birthYear}`, personality };
  }

  function ensurePlayerFM(state) {
    const p = state.player;
    if (!p) return;
    if (!p.fmAttrs) p.fmAttrs = generateFMAttrs(p.pos, p.ovr);
    if (!p.heightCm) Object.assign(p, generateBioMeta(p.pos, p.age));
    if (!p.preferredRoleId) p.preferredRoleId = (D.FM_ROLES[p.pos]?.[0]?.id) || 'af';
    ensurePositions(p);
    ensureTraits(p);
    if (!p.contract) p.contract = { clubId: state.clubId, since: state.season, appBonus: Math.round((p.salary || 20000) * 0.005 / 100) * 100 };
    if (p.sharpness === undefined) p.sharpness = 72;
    if (p.tacticalFit === undefined) p.tacticalFit = 68;
    if (p.discipline === undefined) p.discipline = 74;
    if (p.mediaRep === undefined) p.mediaRep = 52;
    if (!p.trainingIntensity) p.trainingIntensity = 'normal';
    if (p.careerTotals.u21Caps === undefined) { p.careerTotals.u21Caps = 0; p.careerTotals.u21Goals = 0; }
    ensureSeasonStats(p);
  }

  /* Season stat sheet (V5: minutes, starts, sub appearances, detailed per-match numbers & match log) */
  function newSeasonStats() {
    return {
      apps: 0, starts: 0, subApps: 0, benchApps: 0, squadOut: 0, minutes: 0,
      goals: 0, assists: 0, ratingSum: 0, ratingCount: 0,
      yellow: 0, red: 0, injuryWeeks: 0, motm: 0,
      shots: 0, shotsOnTarget: 0, xg: 0, keyPasses: 0, passes: 0, passesCompleted: 0,
      dribbles: 0, tackles: 0, interceptions: 0, saves: 0, cleanSheets: 0, distance: 0,
      log: []
    };
  }

  function ensureSeasonStats(p) {
    if (!p) return;
    const st = p.seasonStats || {};
    if (st.minutes === undefined && (st.apps || 0) > 0) {
      // Legacy save (pre-V5): approximate minutes & starts once so the sheet doesn't read 0
      st.minutes = st.apps * 82;
      st.starts = st.apps;
      st.legacyEstimate = true;
    }
    p.seasonStats = Object.assign(newSeasonStats(), st);
    if (!Array.isArray(p.seasonStats.log)) p.seasonStats.log = [];
    if (p.careerTotals && p.careerTotals.minutes === undefined) {
      p.careerTotals.minutes = Math.round((p.careerTotals.apps || 0) * 82);
    }
  }

  function syncFMAttrsOnGrowth(p, summaryKey, delta) {
    if (!p.fmAttrs) return;
    const map = {
      pace: ['pace', 'acceleration', 'agility'],
      dribbling: ['dribbling', 'firstTouch', 'technique', 'flair'],
      passing: ['passing', 'vision', 'crossing', 'teamwork'],
      finishing: ['finishing', 'longShots', 'heading', 'offTheBall', 'composure'],
      physical: ['strength', 'stamina', 'jumping', 'balance', 'naturalFitness'],
      setPieces: ['freeKick', 'penalty', 'corners', 'longThrows'],
      mental: ['decisions', 'anticipation', 'concentration', 'determination', 'leadership', 'positioning', 'workRate']
    };
    const targets = map[summaryKey] || ['technique'];
    const k = pick(targets);
    p.fmAttrs[k] = clamp((p.fmAttrs[k] || 10) + (delta > 0 ? 1 : -1), 2, 20);
  }

  function buildInspectablePlayer(pl, club) {
    const seed = `${pl.name}_${pl.pos}_${pl.ovr}`;
    const fmAttrs = pl.fmAttrs || generateFMAttrs(pl.pos, pl.ovr, seed);
    const bio = generateBioMeta(pl.pos, pl.age, seed);
    const roles = D.FM_ROLES[pl.pos] || D.FM_ROLES.CM;
    const roleRatings = roles.map(r => ({ ...r, stars: calcRoleStars(pl.pos, fmAttrs, r) })).sort((a, b) => b.stars - a.stars);
    return {
      name: pl.name,
      nat: pl.nat || club?.country || 'TR',
      pos: pl.pos,
      secondaryPos: bio.secondaryPos,
      age: pl.age,
      ovr: pl.ovr,
      birthDate: bio.birthDate,
      heightCm: bio.heightCm,
      weightKg: bio.weightKg,
      foot: bio.foot,
      personality: bio.personality,
      salary: pl.salary || estimateAnnualSalary(pl.ovr, club?.tier || 2, club?.country || 'TR'),
      value: pl.value || pl.fee || estimateMarketValue(pl.ovr, pl.age, club?.tier || 2, club?.country || 'TR'),
      contractYears: pl.contractYears || 2,
      clubName: club?.name || pl.sourceClub || '—',
      clubMeta: club || null,
      isCaptain: !!pl.isCaptain,
      isReal: !!pl.isReal,
      fmAttrs,
      roleRatings,
      intlCaps: pl.ovr >= 78 ? Math.max(0, (pl.age - 19) * 4) : 0,
      intlGoals: pl.ovr >= 78 && (pl.pos === 'ST' || pl.pos === 'W') ? Math.max(0, (pl.age - 19) * 2) : 0,
      u21Caps: pl.age >= 18 ? (hashSeed(seed) % 9) : 0,
      u21Goals: pl.pos === 'ST' ? (hashSeed(seed) % 4) : 0
    };
  }

  function poissonSample(lambda) {
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do { k++; p *= Math.random(); } while (p > L && k < 8);
    return k - 1;
  }

  /* -------------------- CLUB HYDRATION (COMPACT SAVE + STATIC CATALOG) -------------------- */
  function getClubMeta(clubId) {
    return CLUB_CATALOG[clubId] || {
      id: clubId, name: clubId, short: 'FC', c1: '#10b981', c2: '#f8fafc', style: 'shield',
      country: 'TR', baseTier: 1, baseLeagueName: 'Lig', baseStrength: 65, baseFinance: 2,
      logoCode: '', tmId: '', realManager: '', realPlayers: []
    };
  }

  function getClub(state, clubId) {
    const dyn = state.world.clubs[clubId];
    const meta = getClubMeta(clubId);
    if (!dyn) return null;
    return {
      ...meta,
      tier: dyn.t,
      leagueName: dyn.ln,
      group: dyn.g || 0,
      strength: dyn.s,
      finance: dyn.f,
      budget: dyn.b,
      manager: dyn.m,
      managerChangedSeason: dyn.mc || 0,
      table: {
        clubId,
        p: dyn.tb[0], w: dyn.tb[1], d: dyn.tb[2], l: dyn.tb[3],
        gf: dyn.tb[4], ga: dyn.tb[5], pts: dyn.tb[6]
      },
      form5: dyn.f5 || []
    };
  }

  function getCurrentClub(state) {
    return getClub(state, state.clubId);
  }

  function getTactic(id) {
    return D.TACTICS.find(t => t.id === id) || D.TACTICS[1];
  }

  /* -------------------- CALENDAR (44 WEEKS PER SEASON: JULY -> JUNE) -------------------- */
  // Week 1-2: Temmuz (Sezon Başı & Yaz Transfer)
  // Week 3-22: Ağustos - Aralık (İlk Yarı Maçları, 20 hafta)
  // Week 23-24: Ocak (Devre Arası & Kış Transfer Penceresi)
  // Week 25-43: Şubat - Mayıs (İkinci Yarı Maçları & Finaller, 19 hafta)
  // Week 44: Haziran (Sezon Sonu, Kıta/Dünya Kupası & Yaz Transfer)
  const MAX_WEEK = 44;

  function getWeekCalendar(season, week) {
    const y1 = season;
    const y2 = season + 1;
    if (week <= 2) return { month: `Temmuz ${y1}`, label: `Hafta ${week} · Sezon Başı`, phase: 'summer_open', isTransferWindow: true, matchRound: null };
    if (week <= 6) return { month: `Ağustos ${y1}`, label: `Hafta ${week} · Ağustos ${y1}`, phase: 'first_half', isTransferWindow: week <= 4, matchRound: week - 3 };
    if (week <= 10) return { month: `Eylül ${y1}`, label: `Hafta ${week} · Eylül ${y1}`, phase: 'first_half', isTransferWindow: false, matchRound: week - 3 };
    if (week <= 14) return { month: `Ekim ${y1}`, label: `Hafta ${week} · Ekim ${y1}`, phase: 'first_half', isTransferWindow: false, matchRound: week - 3 };
    if (week <= 18) return { month: `Kasım ${y1}`, label: `Hafta ${week} · Kasım ${y1}`, phase: 'first_half', isTransferWindow: false, matchRound: week - 3 };
    if (week <= 22) return { month: `Aralık ${y1}`, label: `Hafta ${week} · Aralık ${y1}`, phase: 'first_half', isTransferWindow: false, matchRound: week - 3 };
    if (week <= 24) return { month: `Ocak ${y2}`, label: `Hafta ${week} · Devre Arası (Kış Transfer)`, phase: 'winter', isTransferWindow: true, matchRound: null };
    if (week <= 28) return { month: `Şubat ${y2}`, label: `Hafta ${week} · Şubat ${y2}`, phase: 'second_half', isTransferWindow: false, matchRound: week - 5 };
    if (week <= 33) return { month: `Mart ${y2}`, label: `Hafta ${week} · Mart ${y2}`, phase: 'second_half', isTransferWindow: false, matchRound: week - 5 };
    if (week <= 38) return { month: `Nisan ${y2}`, label: `Hafta ${week} · Nisan ${y2}`, phase: 'second_half', isTransferWindow: false, matchRound: week - 5 };
    if (week <= 43) return { month: `Mayıs ${y2}`, label: `Hafta ${week} · Mayıs ${y2}`, phase: 'second_half', isTransferWindow: false, matchRound: week - 5 };
    return { month: `Haziran ${y2}`, label: `Haziran ${y2} · Yaz Transfer & Turnuva`, phase: 'summer', isTransferWindow: true, matchRound: null };
  }

  function getDateLabel(state) {
    return getWeekCalendar(state.season, state.week).label;
  }

  function getSeasonLabel(state) {
    return `${state.season}/${String(state.season + 1).slice(-2)}`;
  }

  /* -------------------- WORLD INITIALIZATION -------------------- */
  function buildWorld() {
    const clubs = {};
    const leagues = {};

    for (const cCode of Object.keys(D.COUNTRIES)) {
      const c = D.COUNTRIES[cCode];
      leagues[cCode] = {};
      for (const tObj of c.tiers) {
        const clubIds = [];
        const groupOf = {};
        (tObj.groups || []).forEach((g, gi) => g.clubs.forEach(id => { groupOf[id] = gi; }));
        for (const raw of tObj.clubs) {
          const [id, , , , , , baseStr, finance, , , realMgr] = raw;
          const spread = tObj.tier >= 3 ? randInt(-3, 3) + Math.round(((finance || 2) - 2) * 0.8) : randInt(-1, 1);
          const strength = clamp(baseStr + spread, 48, 90);
          const tactic = pick(D.TACTICS);
          const gi = groupOf[id] || 0;
          clubs[id] = {
            t: tObj.tier,
            g: gi,
            ln: tObj.groups ? `${tObj.name} · ${tObj.groups[gi].name}` : tObj.name,
            s: strength,
            f: finance,
            b: Math.round((finance * (tObj.tier === 1 ? 3400000 : tObj.tier === 2 ? 520000 : tObj.tier === 3 ? 115000 : 45000)) * rand(0.85, 1.2)),
            m: {
              name: realMgr || randomPersonName(cCode),
              tacticId: tactic.id,
              personality: pick(['Disiplinli', 'Gençlere Güvenen', 'Sonuç Odaklı', 'Hücumcu', 'Savunma Ustası'])
            },
            mc: 0,
            tb: [0, 0, 0, 0, 0, 0, 0], // p, w, d, l, gf, ga, pts
            f5: []
          };
          clubIds.push(id);
        }
        leagues[cCode][tObj.tier] = {
          country: cCode,
          tier: tObj.tier,
          name: tObj.name,
          promote: tObj.promote,
          playout: tObj.playout,
          relegate: tObj.relegate,
          ucl: tObj.ucl,
          uel: tObj.uel,
          uecl: tObj.uecl,
          playoff: tObj.playoff || null,
          groups: tObj.groups ? tObj.groups.map(g => ({ name: g.name, clubIds: shuffle(g.clubs.filter(id => clubs[id])) })) : null,
          clubIds: shuffle(clubIds) // Shuffled each season so fixture calendar is fresh!
        };
      }
    }
    return { clubs, leagues };
  }

  function buildRealClubSquad(club) {
    const squad = [];
    const realList = club.realPlayers || [];
    let captainAssigned = false;

    // 1. Load REAL Transfermarkt players first!
    for (const rp of realList) {
      const [name, pos, age, ovr] = rp;
      const potential = clamp(ovr + (age <= 22 ? randInt(3, 9) : randInt(0, 2)), ovr, 94);
      const isCap = !captainAssigned && age >= 26;
      if (isCap) captainAssigned = true;
      squad.push({
        id: uid('pl'),
        name,
        nat: club.country,
        pos,
        age,
        ovr,
        potential,
        key1: clamp(ovr + randInt(-2, 5), 48, 95),
        key2: clamp(ovr + randInt(-3, 4), 48, 95),
        morale: randInt(64, 88),
        happiness: 'Mutlu',
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        value: estimateMarketValue(ovr, age, club.tier, club.country),
        contractYears: randInt(1, 4),
        isCaptain: isCap,
        isCloseAlly: !isCap && Math.random() < 0.14,
        isListed: false,
        marketInquired: false,
        isReal: true,
        goals: 0, assists: 0, apps: 0
      });
    }

    // 2. Fill remaining squad slots up to 22 players covering all positions
    const needed = ['GK', 'GK', 'CB', 'CB', 'CB', 'CB', 'FB', 'FB', 'FB', 'CDM', 'CDM', 'CM', 'CM', 'CM', 'CAM', 'CAM', 'W', 'W', 'W', 'ST', 'ST', 'ST'];
    const posCounts = {};
    squad.forEach(p => { posCounts[p.pos] = (posCounts[p.pos] || 0) + 1; });

    for (const pos of needed) {
      if (squad.length >= 22) break;
      const targetForPos = needed.filter(x => x === pos).length;
      if ((posCounts[pos] || 0) >= targetForPos) continue;
      posCounts[pos] = (posCounts[pos] || 0) + 1;

      const isBackup = posCounts[pos] >= 2;
      const age = isBackup ? randInt(18, 29) : randInt(21, 32);
      const ovr = clamp(club.strength + (isBackup ? randInt(-6, -1) : randInt(-2, 2)), 48, 89);
      const potential = clamp(ovr + (age <= 22 ? randInt(3, 10) : randInt(0, 2)), ovr, 92);
      const nat = Math.random() < 0.72 ? club.country : pick(Object.keys(D.BIRTH_NATIONS));
      const isCap = !captainAssigned && age >= 27;
      if (isCap) captainAssigned = true;

      squad.push({
        id: uid('pl'),
        name: randomPersonName(nat),
        nat, pos, age, ovr, potential,
        key1: clamp(ovr + randInt(-3, 4), 45, 93),
        key2: clamp(ovr + randInt(-3, 4), 45, 93),
        morale: randInt(58, 84),
        happiness: isBackup && Math.random() < 0.25 ? 'Süre İstiyor' : 'Dengeli',
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        value: estimateMarketValue(ovr, age, club.tier, club.country),
        contractYears: randInt(1, 4),
        isCaptain: isCap,
        isCloseAlly: !isCap && Math.random() < 0.12,
        isListed: false,
        marketInquired: false,
        isReal: false,
        goals: 0, assists: 0, apps: 0
      });
    }

    if (!captainAssigned && squad.length) squad[0].isCaptain = true;
    return squad;
  }

  function generateScoutList(state) {
    const club = getCurrentClub(state);
    const list = [];
    // Pull REAL players from other clubs in the world database within realistic reach!
    const allClubIds = shuffle(Object.keys(state.world.clubs).filter(id => id !== club.id));
    for (const cid of allClubIds) {
      if (list.length >= 6) break;
      const other = getClub(state, cid);
      if (!other || !other.realPlayers.length) continue;
      if (Math.abs(other.strength - club.strength) > 8) continue;
      const rp = pick(other.realPlayers);
      const [name, pos, age, ovr] = rp;
      if (ovr > club.strength + 6 || ovr < club.strength - 7) continue;
      const value = estimateMarketValue(ovr, age, other.tier, other.country);
      const isLoanAvail = age <= 24 && Math.random() < 0.45;
      list.push({
        id: uid('sc'),
        name, nat: other.country, pos, age, ovr,
        potential: clamp(ovr + (age <= 22 ? randInt(4, 11) : randInt(0, 3)), ovr, 94),
        potentialHint: age <= 21 ? 'Çok Yüksek' : age <= 24 ? 'Yüksek' : 'Olgun',
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        fee: Math.round(value * rand(0.88, 1.15) / 5000) * 5000,
        isLoanAvail,
        loanFee: Math.max(10000, Math.round(value * 0.12 / 1000) * 1000),
        buyOption: Math.round(value * 1.1 / 5000) * 5000,
        sourceClub: other.name,
        sourceClubId: other.id,
        isReal: true,
        scoutNote: pick([
          'Gerçek maç verileri çok güçlü, ilk 11\'e hemen uyum sağlar.',
          'Kulübünde rotasyonda kaldı; fırsat transferi olabilir.',
          'Fiziksel seviyesi ve maç istikrarı scout ekibini etkiledi.',
          'Genç yaşına rağmen soğukkanlı; geleceğe büyük yatırım.'
        ])
      });
    }
    // Pad up to 8 targets
    const positions = Object.keys(D.POSITIONS);
    while (list.length < 8) {
      const pos = positions[list.length % positions.length];
      const age = randInt(18, 29);
      const ovr = clamp(club.strength + randInt(-3, 3), 53, 86);
      const nat = Math.random() < 0.55 ? club.country : pick(Object.keys(D.BIRTH_NATIONS));
      const value = estimateMarketValue(ovr, age, club.tier, club.country);
      list.push({
        id: uid('sc'), name: randomPersonName(nat), nat, pos, age, ovr,
        potential: clamp(ovr + (age <= 22 ? randInt(4, 12) : randInt(0, 2)), ovr, 92),
        potentialHint: age <= 21 ? 'Çok Yüksek' : 'Dengeli',
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        fee: Math.round(value * rand(0.85, 1.15) / 5000) * 5000,
        isLoanAvail: age <= 24,
        loanFee: Math.max(10000, Math.round(value * 0.12 / 1000) * 1000),
        buyOption: Math.round(value * 1.1 / 5000) * 5000,
        sourceClub: getClubMeta(pick(allClubIds)).name,
        isReal: false,
        scoutNote: 'Alt lig / bölgesel scout ağı tarafından keşfedildi.'
      });
    }
    return list;
  }

  /* -------------------- CREATE NEW CAREER -------------------- */
  function createNewCareer(opts) {
    const world = buildWorld();
    const mode = opts.mode === 'manager' ? 'manager' : 'player';
    const nationality = D.BIRTH_NATIONS[opts.nationality] ? opts.nationality : 'TR';
    const birthNation = D.BIRTH_NATIONS[nationality];

    let clubId = opts.clubId;
    if (!clubId || !world.clubs[clubId]) {
      // If user chose "birth country" or random
      let cCode = opts.country && D.COUNTRIES[opts.country] ? opts.country : null;
      if (!cCode && opts.startMode === 'home' && D.COUNTRIES[nationality]) {
        cCode = nationality;
      }
      if (!cCode) cCode = pick(Object.keys(D.COUNTRIES));

      const tiersAvail = Object.keys(world.leagues[cCode]).map(Number).sort((a, b) => a - b);
      // Start in lowest available tier (Tier 3 or 4 for Player, lowest or Tier 2 for Manager)
      const lowestTier = tiersAvail[tiersAvail.length - 1];
      const startTier = (mode === 'manager' && opts.managerBg === 'pro_ex' && tiersAvail.includes(2)) ? 2 : lowestTier;
      clubId = pick(world.leagues[cCode][startTier].clubIds);
    }

    const startClubMeta = getClubMeta(clubId);
    const startClubDyn = world.clubs[clubId];
    const startCountry = D.COUNTRIES[startClubMeta.country];

    // Languages initialized from Birth Nation
    const languages = {};
    for (const lCode of Object.keys(D.LANGUAGES)) languages[lCode] = 0;
    if (languages[birthNation.lang] !== undefined) languages[birthNation.lang] = 6; // C2 Native
    else languages.EN = 4;
    if (birthNation.lang !== 'EN' && Math.random() < 0.45) languages.EN = 1;

    // Player attributes (realistic by age: 16y -> 52-57, 17y -> 54-60, 18-19y -> 56-62)
    const pos = opts.position || 'CAM';
    const age = mode === 'player' ? clamp(parseInt(opts.age, 10) || 17, 16, 19) : (parseInt(opts.managerAge, 10) || 36);
    const minStartOvr = age === 16 ? 52 : age === 17 ? 54 : 56;
    const maxStartOvr = age === 16 ? 57 : age === 17 ? 60 : 62;
    const baseAttrs = {};
    const weights = D.POSITIONS[pos].weights;
    for (const k of Object.keys(D.ATTR_LABELS)) {
      baseAttrs[k] = clamp(Math.round((minStartOvr - 3) + weights[k] * 30 + randInt(-5, 6)), 40, 70);
    }
    let startOvr = calcOvr(pos, baseAttrs);
    while (startOvr < minStartOvr) { baseAttrs.passing++; baseAttrs.physical++; baseAttrs.mental++; startOvr = calcOvr(pos, baseAttrs); }
    while (startOvr > maxStartOvr) { baseAttrs.pace--; baseAttrs.finishing--; baseAttrs.dribbling--; startOvr = calcOvr(pos, baseAttrs); }

    const fmAttrs = generateFMAttrs(pos, startOvr);
    const bioMeta = generateBioMeta(pos, age);
    const preferredRoleId = D.FM_ROLES[pos]?.[0]?.id || 'af';

    // Hidden Realistic Potential Ceiling
    const potRoll = Math.random();
    let potMin, potMax, archetype;
    if (potRoll < 0.22)      { potMin = 71; potMax = 78; archetype = 'Alt Lig & Orta Sıra Savaşçısı'; }
    else if (potRoll < 0.58) { potMin = 76; potMax = 83; archetype = 'Üst Lig Rotasyon Yıldızı'; }
    else if (potRoll < 0.86) { potMin = 81; potMax = 88; archetype = 'Avrupa Kupaları Lideri'; }
    else                     { potMin = 86; potMax = 93; archetype = 'Nadir Jenerasyon Yeteneği'; }
    const hiddenPotential = randInt(potMin, potMax);

    // Manager stats
    const mgrBg = opts.managerBg || 'academy';
    const mgrAttrs = {
      tactics: mgrBg === 'tactician' ? 66 : mgrBg === 'pro_ex' ? 60 : 58,
      manManagement: mgrBg === 'pro_ex' ? 65 : 57,
      youthDev: mgrBg === 'academy' ? 66 : 58,
      negotiation: 56 + randInt(0, 6),
      media: mgrBg === 'pro_ex' ? 64 : 56
    };
    const startLicense = mode === 'manager' ? (mgrBg === 'pro_ex' ? 2 : 1) : 0;

    const annualSalary = mode === 'player'
      ? estimateAnnualSalary(startOvr, startClubDyn.t, startClubMeta.country)
      : Math.round(estimateAnnualSalary(startClubDyn.s + 2, startClubDyn.t, startClubMeta.country) * 1.15 / 500) * 500;

    const state = {
      version: 2,
      slot: opts.slot ?? 0,
      mode,
      name: (opts.name || '').trim() || randomPersonName(nationality),
      nationality,
      season: 2026,
      week: 1, // 1..44
      phase: 'summer_open',
      clubId,
      languages,
      licenseLevel: startLicense,
      reputation: mode === 'manager' ? (mgrBg === 'pro_ex' ? 46 : 32) : 24,
      matchApproach: 'balanced', // 'attack' | 'balanced' | 'control'

      player: {
        pos, age, ovr: startOvr, attrs: baseAttrs, fmAttrs, preferredRoleId,
        ...bioMeta,
        hiddenPotential, potRangeLabel: `${potMin}–${potMax}`, archetype,
        traits: { injuryProneness: Number(rand(0.75, 1.35).toFixed(2)), bigMatch: randInt(45, 90), adaptability: randInt(45, 90) },
        form: randInt(58, 68), morale: randInt(68, 78), fatigue: randInt(10, 20),
        trust: randInt(54, 66), fans: randInt(52, 64),
        sharpness: randInt(62, 74), tacticalFit: randInt(58, 72),
        discipline: randInt(66, 84), mediaRep: randInt(42, 58),
        salary: annualSalary, contractYears: randInt(2, 3),
        value: estimateMarketValue(startOvr, age, startClubDyn.t, startClubMeta.country),
        isCaptain: false, benchPenalty: 0, justPromotedOrJumped: false,
        transferDemand: false, nationalPenalty: false, isNationalRegular: false,
        injuryWeeksLeft: 0, injuryName: '',
        trainingFocus: 'balanced',
        trainingIntensity: 'normal',
        seasonStats: newSeasonStats(),
        careerTotals: { apps: 0, minutes: 0, goals: 0, assists: 0, intlCaps: 0, intlGoals: 0, u21Caps: 0, u21Goals: 0 },
        injuryHistory: []
      },

      manager: {
        age: mode === 'manager' ? age : 36,
        attrs: mgrAttrs, rating: calcManagerRating(mgrAttrs),
        tacticId: startClubDyn.m.tacticId || 'balanced_4231',
        salary: annualSalary, contractYears: 2,
        boardTrust: 66, fans: 62, squadMorale: 72,
        teamFormBoost: 0, cupBoost: false,
        seasonRecord: { p: 0, w: 0, d: 0, l: 0 },
        careerRecord: { p: 0, w: 0, d: 0, l: 0 },
        clubShares: {}, pendingBids: []
      },

      finance: { cash: mode === 'manager' ? randInt(35000, 95000) : randInt(2500, 9500), passiveIncome: 0, investments: {}, sponsorBonusPending: 0 },
      life: { agentId: 'none', staff: { physio: false, nutrition: false, fitness: false, mentalCoach: false }, relationshipIdx: 0, courseCooldown: 0 },

      world,
      squad: [],
      scoutList: [],
      competitions: { cups: {}, europe: null, intl: null },
      lastMatch: null,
      offers: [],
      activeEvent: null,
      seenEvents: {},
      careerLog: [],
      trophies: [],
      awards: [],
      feed: [],
      retired: false,
      sacked: false
    };

    state.fixtureMode = 'spread';
    const startClub = getCurrentClub(state);
    state.squad = buildRealClubSquad(startClub);
    if (mode === 'manager') state.scoutList = generateScoutList(state);
    initSeasonCompetitions(state);

    addFeed(state, {
      title: mode === 'player' ? `${birthNation.flag} Profesyonel Kariyer Başladı!` : `${birthNation.flag} Teknik Direktörlük Görevi Başladı!`,
      body: mode === 'player'
        ? `${birthNation.name} doğumlu genç yetenek olarak ${startClub.name} (${startClub.leagueName} · ${startCountry.name}) ile yıllık ${formatEuroFull(annualSalary)} net maaşla imzaladın. Teknik direktör: ${startClub.manager.name}.`
        : `${startClub.name} (${startClub.leagueName} · ${startCountry.name}) kulübünde göreve başladın! Transfer bütçen ${formatEuro(startClub.budget)}, yıllık net maaşın ${formatEuroFull(annualSalary)}.`,
      tone: 'milestone'
    });

    saveToSlot(state);
    return state;
  }

  /* Signals: things that happened this week, consumed by the club-conversation system (talks.js) */
  function emitSignal(state, type, data = {}) {
    if (!state.talkSignals) state.talkSignals = [];
    state.talkSignals.push({ type, data, week: state.week, season: state.season });
    if (state.talkSignals.length > 30) state.talkSignals.shift();
  }
  function absWeek(state) { return state.season * 100 + state.week; }
  // Monotonic weekly tick used by the conversation system (boost/cooldown windows)
  function talkTick(state) { return state.talkMeta?.tick || 0; }
  function spiritBoost(state) { const t = state.teamSpirit; return t && t.until >= talkTick(state) ? t.val : 0; }

  function addFeed(state, { title, body, tone = 'neutral', deltas = [] }) {
    state.feed.unshift({
      id: uid('fd'),
      date: getDateLabel(state),
      season: getSeasonLabel(state),
      title, body, tone, deltas
    });
    if (state.feed.length > 90) state.feed.length = 90;
  }

  /* -------------------- LEAGUE GROUPS (e.g. TFF 2. Lig Beyaz/Kırmızı) -------------------- */
  // A league is either one table or several regional groups; every helper below treats both alike.
  function leagueGroups(league) {
    return league && league.groups && league.groups.length ? league.groups : [{ name: '', clubIds: league ? league.clubIds : [] }];
  }
  function groupLabel(league, gi) {
    const gs = leagueGroups(league);
    return gs.length > 1 && gs[gi]?.name ? `${league.name} · ${gs[gi].name}` : league.name;
  }
  function getClubGroupIds(state, clubId) {
    const dyn = state.world.clubs[clubId];
    if (!dyn) return [];
    const L = state.world.leagues[getClubMeta(clubId).country]?.[dyn.t];
    if (!L) return [];
    const gs = leagueGroups(L);
    return (gs[dyn.g || 0] || gs[0]).clubIds;
  }

  /* -------------------- FIXTURE PAIRING (BERGER CIRCLE ON-THE-FLY) -------------------- */
  function getLeagueRoundPairs(clubIdsIn, roundIndex) {
    // Odd-sized groups get a bye slot (null) so everyone still plays each opponent home & away
    const clubIds = clubIdsIn.length % 2 ? clubIdsIn.concat([null]) : clubIdsIn;
    const n = clubIds.length;
    if (n < 2) return [];
    const halfRounds = n - 1;
    const totalRounds = halfRounds * 2;
    if (roundIndex < 0 || roundIndex >= totalRounds) return [];

    const r = roundIndex % halfRounds;
    const invert = roundIndex >= halfRounds;
    const pairs = [];
    for (let i = 0; i < n / 2; i++) {
      const idxA = (r + i) % (n - 1);
      const idxB = i === 0 ? n - 1 : (r + n - 1 - i) % (n - 1);
      const flip = invert ? (r % 2 !== 0) : (r % 2 === 0);
      pairs.push([flip ? clubIds[idxA] : clubIds[idxB], flip ? clubIds[idxB] : clubIds[idxA]]);
    }
    return pairs.filter(p => p[0] && p[1]);
  }

  /**
   * Spread every league's fixtures over the whole season. Calendar slots: 20 in the first half
   * (Aug–Dec), 19 in the second half (Feb–May). A 12-club league (11 rounds per half) now plays
   * roughly every other week until May instead of finishing in February.
   */
  function spreadIndex(i, slots, rounds) {
    if (rounds <= 0) return null;
    const r = Math.floor(i * rounds / slots);
    const prev = i === 0 ? -1 : Math.floor((i - 1) * rounds / slots);
    return r > prev && r < rounds ? r : null;
  }

  function leagueRoundForSlot(state, nClubs, slot) {
    if (slot === null || slot === undefined) return null;
    const half = nClubs + (nClubs % 2) - 1;
    if (state.fixtureMode !== 'spread') return slot < half * 2 ? slot : null; // legacy saves until next season
    if (slot < 20) return spreadIndex(slot, 20, half);
    const r = spreadIndex(slot - 20, 19, half);
    return r === null ? null : half + r;
  }

  function getNextMatchInfo(state, weekOffset = 0) {
    const w = state.week + weekOffset;
    if (w > MAX_WEEK) return null;
    const cal = getWeekCalendar(state.season, w);
    const club = getCurrentClub(state);
    const league = state.world.leagues[club.country][club.tier];
    const groupIds = getClubGroupIds(state, club.id);
    const leagueRound = leagueRoundForSlot(state, groupIds.length, cal.matchRound);

    // Check League match on this week's round
    if (leagueRound !== null) {
      const pairs = getLeagueRoundPairs(groupIds, leagueRound);
      const pair = pairs.find(p => p[0] === club.id || p[1] === club.id);
      if (pair) {
        const isHome = pair[0] === club.id;
        const oppId = isHome ? pair[1] : pair[0];
        const opp = getClub(state, oppId);
        const oppRank = getClubLeagueRank(state, oppId);
        const isDerby = Math.abs(club.strength - opp.strength) <= 3 && club.tier <= 2;
        return {
          week: w,
          type: 'league',
          compName: `${groupLabel(league, club.group)} · ${leagueRound + 1}. Hafta`,
          isHome,
          homeId: pair[0],
          awayId: pair[1],
          oppId,
          opp,
          oppRank,
          isDerby
        };
      }
    }

    // Check Cup weeks (Weeks 12, 19, 31, 39)
    const cupWeekMap = { 12: 0, 19: 1, 31: 2, 39: 3 };
    if (cupWeekMap[w] !== undefined) {
      const br = state.competitions.cups[club.country];
      const rd = br?.rounds[cupWeekMap[w]];
      const m = rd?.matches?.find(x => x.a.id === club.id || x.b.id === club.id);
      if (m && !m.winner) {
        const isHome = m.a.id === club.id;
        const oppRef = isHome ? m.b : m.a;
        const opp = getClub(state, oppRef.id) || oppRef;
        return {
          week: w, type: 'cup',
          compName: `${br.name} · ${rd.title}`,
          isHome, homeId: m.a.id, awayId: m.b.id, oppId: oppRef.id, opp, oppRank: null, isDerby: true
        };
      }
    }

    return {
      week: w,
      type: cal.isTransferWindow ? 'window' : 'bye',
      compName: cal.isTransferWindow ? (w <= 4 ? 'Yaz Transfer & Kamp' : w <= 24 ? 'Ocak Devre Arası & Transfer' : 'Haziran Yaz Dönemi') : 'Milli Ara / İdman Haftası',
      isHome: true, opp: null
    };
  }

  function getUpcomingFixtures(state, count = 5) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const info = getNextMatchInfo(state, i);
      if (info) out.push(info);
    }
    return out;
  }

  /* -------------------- COMPETITIONS & BRACKETS -------------------- */
  function initSeasonCompetitions(state) {
    for (const cid of Object.keys(state.world.clubs)) {
      state.world.clubs[cid].tb = [0, 0, 0, 0, 0, 0, 0];
      state.world.clubs[cid].f5 = [];
    }

    // Build National Cup for user's country + top 6 countries (fast & lean in localStorage!)
    const cupCountries = new Set(['TR', 'EN', 'DE', 'ES', 'IT', 'FR', getClubMeta(state.clubId).country]);
    state.competitions.cups = {};
    for (const cCode of cupCountries) {
      if (!state.world.leagues[cCode]) continue;
      const tiers = Object.keys(state.world.leagues[cCode]).map(Number).sort((a, b) => a - b);
      let pool = [];
      for (const t of tiers) {
        const take = t === 1 ? 10 : t === 2 ? 4 : 2;
        pool.push(...state.world.leagues[cCode][t].clubIds.slice(0, take));
      }
      pool = Array.from(new Set(pool)).slice(0, 16);
      while (pool.length < 16) pool.push(state.world.leagues[cCode][1].clubIds[pool.length % state.world.leagues[cCode][1].clubIds.length]);
      if (getClubMeta(state.clubId).country === cCode && !pool.includes(state.clubId)) {
        pool[pool.length - 1] = state.clubId;
      }
      state.competitions.cups[cCode] = createKnockoutBracket(D.COUNTRIES[cCode].cupName, shuffle(pool).map(id => toTeamRef(state, id)));
    }

    // European Competitions (UCL, UEL, UECL)
    const ucl = [], uel = [], uecl = [];
    const euroCountries = Object.keys(D.COUNTRIES).filter(c => D.COUNTRIES[c].continent === 'Avrupa');
    for (const cCode of euroCountries) {
      const l1 = state.world.leagues[cCode]?.[1];
      if (!l1) continue;
      // Last season's final table decides the places (only clubs still in the top flight)
      const last = (state.world.lastStandings?.[cCode] || []).filter(id => l1.clubIds.includes(id));
      const byStrength = l1.clubIds.slice().sort((a, b) => state.world.clubs[b].s - state.world.clubs[a].s);
      const top = last.length >= 6 ? last : byStrength;
      const taken = new Set();
      const take = (arr, id) => { if (id && !taken.has(id)) { arr.push(toTeamRef(state, id)); taken.add(id); } };
      const uclN = Math.min(2, l1.ucl || 0);
      let idx = 0;
      for (; idx < uclN; idx++) take(ucl, top[idx]);
      const cupWinner = state.world.lastCupWinners?.[cCode];
      if (cupWinner && l1.clubIds.includes(cupWinner) && !taken.has(cupWinner)) take(uel, cupWinner);
      while (uel.length < 16 && top[idx] && uel.filter(t => getClubMeta(t.id).country === cCode).length < 2) take(uel, top[idx++]);
      while (top[idx] && uecl.filter(t => getClubMeta(t.id).country === cCode).length < 2) take(uecl, top[idx++]);
    }
    const extras = shuffle(D.EXTRA_EURO_CLUBS).map(e => ({ id: e.id, name: e.name, short: e.short, c1: e.c1, c2: e.c2, style: e.style, ovr: e.ovr, logoCode: e.logoCode }));
    while (ucl.length < 16) ucl.push(extras[ucl.length % extras.length]);
    while (uel.length < 16) uel.push(extras[uel.length % extras.length]);
    while (uecl.length < 16) uecl.push(extras[uecl.length % extras.length]);

    state.competitions.europe = {
      ucl: createKnockoutBracket('UEFA Şampiyonlar Ligi', shuffle(ucl.slice(0, 16))),
      uel: createKnockoutBracket('UEFA Avrupa Ligi', shuffle(uel.slice(0, 16))),
      uecl: createKnockoutBracket('UEFA Konferans Ligi', shuffle(uecl.slice(0, 16)))
    };
  }

  function toTeamRef(state, clubId) {
    const c = getClub(state, clubId);
    return { id: c.id, name: c.name, short: c.short, c1: c.c1, c2: c.c2, style: c.style, ovr: c.strength, logoCode: c.logoCode, tmId: c.tmId };
  }

  function createKnockoutBracket(name, teams16) {
    const r16 = [];
    for (let i = 0; i < 16; i += 2) {
      r16.push({ a: teams16[i], b: teams16[i + 1], sa: null, sb: null, winner: null });
    }
    return {
      name,
      rounds: [
        { title: 'Son 16', matches: r16 },
        { title: 'Çeyrek Final', matches: [] },
        { title: 'Yarı Final', matches: [] },
        { title: 'Final', matches: [] }
      ],
      champion: null
    };
  }

  function simKnockoutMatch(match, userClubId, userBonus = 0) {
    const aOvr = match.a.ovr + (match.a.id === userClubId ? userBonus : 0);
    const bOvr = match.b.ovr + (match.b.id === userClubId ? userBonus : 0);
    const xg = expectedGoals(aOvr, bOvr, false);
    const sa = poissonSample(xg.h);
    const sb = poissonSample(xg.a);
    let penNote = '';
    if (sa === sb) {
      const aWinProb = clamp(0.5 + (aOvr - bOvr) * 0.008, 0.35, 0.65);
      match.winner = Math.random() < aWinProb ? match.a : match.b;
      penNote = ' (Pen)';
    } else {
      match.winner = sa > sb ? match.a : match.b;
    }
    match.sa = sa; match.sb = sb; match.penNote = penNote;
    return match.winner;
  }

  // National teams at a tournament: neutral venue, each side's tournament form (f) is drawn once per tournament.
  // Tuned so the big nations win most tournaments but surprises (Greece 2004, Denmark 1992) still happen.
  function gaussRand() {
    let u = 0, v = 0;
    while (!u) u = Math.random();
    while (!v) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function simIntlMatch(match, userCode, userBonus = 0) {
    const fa = (match.a.f ?? match.a.ovr) + (match.a.id === userCode ? userBonus : 0);
    const fb = (match.b.f ?? match.b.ovr) + (match.b.id === userCode ? userBonus : 0);
    const d = fa - fb;
    const sa = poissonSample(clamp(1.25 * Math.exp(d * 0.055), 0.15, 4.5));
    const sb = poissonSample(clamp(1.25 * Math.exp(-d * 0.055), 0.15, 4.5));
    match.sa = sa; match.sb = sb; match.penNote = '';
    if (sa === sb) {
      match.winner = Math.random() < clamp(0.5 + d * 0.012, 0.3, 0.7) ? match.a : match.b;
      match.penNote = ' (Pen)';
    } else match.winner = sa > sb ? match.a : match.b;
    return match.winner;
  }

  function findUserCupTie(state, rIdx) {
    const club = getCurrentClub(state);
    const eu = state.competitions.europe;
    const brackets = [state.competitions.cups?.[club.country], eu?.ucl, eu?.uel, eu?.uecl];
    for (const br of brackets) {
      const rd = br?.rounds?.[rIdx];
      const m = rd?.matches?.find(x => (x.a.id === club.id || x.b.id === club.id) && !x.winner);
      if (!m) continue;
      const oppId = m.a.id === club.id ? m.b.id : m.a.id;
      if (!state.world.clubs[oppId]) continue; // non-league guest clubs keep the quick simulation
      return { br, rd, m };
    }
    return null;
  }

  function playUserCupTie(state, tie, userBoost, mods) {
    const { br, rd, m } = tie;
    const hd = state.world.clubs[m.a.id], ad = state.world.clubs[m.b.id];
    const userHome = m.a.id === state.clubId;
    const hStr = hd.s + formMomentum(hd) + (userHome ? userBoost : 0);
    const aStr = ad.s + formMomentum(ad) + (userHome ? 0 : userBoost);
    const xg = expectedGoals(hStr, aStr);
    const hAtt = userHome ? mods.attackMod : 1, hDef = userHome ? mods.defenseMod : 1;
    const aAtt = userHome ? 1 : mods.attackMod, aDef = userHome ? 1 : mods.defenseMod;
    const hg = poissonSample(clamp(xg.h * hAtt / aDef, 0.18, 4.4));
    const ag = poissonSample(clamp(xg.a * aAtt / hDef, 0.15, 4.2));
    m.sa = hg; m.sb = ag; m.penNote = '';
    if (hg === ag) {
      m.winner = Math.random() < clamp(0.5 + (hStr - aStr) * 0.008, 0.35, 0.65) ? m.a : m.b;
      m.penNote = ' (Pen)';
    } else m.winner = hg > ag ? m.a : m.b;
    const through = m.winner.id === state.clubId;
    return {
      homeId: m.a.id, awayId: m.b.id, hg, ag, type: 'cup',
      compName: `${br.name} · ${rd.title}${m.penNote ? ` · Penaltılarla ${through ? 'tur atladın' : 'elendin'}` : ''}`
    };
  }

  function advanceBracketRound(bracket, roundIdx, userClubId, userBonus = 0) {
    const round = bracket?.rounds?.[roundIdx];
    if (!round || !round.matches.length) return;
    const winners = [];
    for (const m of round.matches) {
      if (!m.winner) (bracket.intl ? simIntlMatch : simKnockoutMatch)(m, userClubId, userBonus);
      winners.push(m.winner);
    }
    if (roundIdx + 1 < bracket.rounds.length && bracket.rounds[roundIdx + 1].matches.length === 0) {
      const next = [];
      for (let i = 0; i < winners.length; i += 2) {
        if (winners[i] && winners[i + 1]) next.push({ a: winners[i], b: winners[i + 1], sa: null, sb: null, winner: null });
      }
      bracket.rounds[roundIdx + 1].matches = next;
    } else if (roundIdx === bracket.rounds.length - 1 && winners[0]) {
      bracket.champion = winners[0];
    }
  }

  /* -------------------- WEEK-BY-WEEK SIMULATION ENGINE -------------------- */
  function advanceWeek(state, silentQuick = false) {
    if (state.retired) return { stopped: true };
    settleActiveEventQuietly(state);
    if (state.activeEvent) return { stopped: true, reason: 'event' };

    // If at week 44 (Summer end), transition into next season!
    if (state.week >= MAX_WEEK) {
      startNextSeason(state);
      saveToSlot(state);
      return { stopped: true, reason: state.retired ? 'retired' : 'new_season' };
    }

    const cal = getWeekCalendar(state.season, state.week);
    const club = getCurrentClub(state);
    const tactic = state.mode === 'manager' ? getTactic(state.manager.tacticId) : getTactic(club.manager.tacticId);

    // Fixture congestion: clubs alive in Europe play midweek every other week (Sep–Mar)
    state.congested = state.mode === 'player' && cal.matchRound !== null && state.week >= 7 && state.week <= 33 && state.week % 2 === 0 && clubInEurope(state);

    // Tick language cooldown (old saves) and the running language course
    if (state.life.courseCooldown > 0) state.life.courseCooldown--;
    tickLanguageCourse(state);

    // 1. Simulate ALL 56 leagues for this week's round (fast: < 2ms)
    let userMatchResult = null;
    if (cal.matchRound !== null) {
      if (state.mode === 'player' && state.player.injuryWeeksLeft <= 0) decideWeekPosition(state, club, tactic);
      const preRole = state.mode === 'player' ? preselectPlayerRole(state, club, tactic) : null;
      const userBoost = calcUserWeeklyClubBoost(state, club, tactic, preRole);
      state._preRole = preRole;
      const approachMods = state.matchApproach === 'attack'
        ? { att: 1.12, def: 0.90 }
        : state.matchApproach === 'control'
        ? { att: 0.92, def: 1.12 }
        : { att: 1.0, def: 1.0 };

      for (const cCode of Object.keys(state.world.leagues)) {
        for (const tierStr of Object.keys(state.world.leagues[cCode])) {
          const league = state.world.leagues[cCode][tierStr];
          leagueGroups(league).forEach((grp, gi) => {
          const lRound = leagueRoundForSlot(state, grp.clubIds.length, cal.matchRound);
          if (lRound === null) return;
          const pairs = getLeagueRoundPairs(grp.clubIds, lRound);
          const inUserGroup = grp.clubIds.includes(state.clubId);
          for (const [hId, aId] of pairs) {
            const isUser = hId === state.clubId || aId === state.clubId;
            const res = playSingleLeagueMatch(
              state, hId, aId,
              isUser ? userBoost : 0,
              isUser ? { attackMod: tactic.attackMod * approachMods.att, defenseMod: tactic.defenseMod * approachMods.def } : { attackMod: 1, defenseMod: 1 }
            );
            if (isUser) {
              userMatchResult = { ...res, compName: `${groupLabel(league, gi)} · ${lRound + 1}. Hafta`, type: 'league' };
            } else if (inUserGroup) {
              recordLeagueMatchStats(state, res, buildMatchDetail(state, res, null));
            }
          }
          });
        }
      }
    }

    // 2. Cup & European knockout rounds on milestone weeks
    const cupRoundWeeks = { 12: 0, 19: 1, 31: 2, 39: 3 };
    if (cupRoundWeeks[state.week] !== undefined) {
      const rIdx = cupRoundWeeks[state.week];
      // The user's own cup / European tie is a real match (lineup, minutes, rating) when no league game is played this week
      if (!userMatchResult) {
        const tie = findUserCupTie(state, rIdx);
        if (tie) {
          if (state.mode === 'player' && state.player.injuryWeeksLeft <= 0) decideWeekPosition(state, club, tactic);
          const preRole = state.mode === 'player' ? preselectPlayerRole(state, club, tactic) : null;
          state._preRole = preRole;
          const boost = calcUserWeeklyClubBoost(state, club, tactic, preRole);
          const am = state.matchApproach === 'attack' ? { att: 1.12, def: 0.90 } : state.matchApproach === 'control' ? { att: 0.92, def: 1.12 } : { att: 1, def: 1 };
          userMatchResult = playUserCupTie(state, tie, boost, { attackMod: tactic.attackMod * am.att, defenseMod: tactic.defenseMod * am.def });
        }
      }
      const cupBonus = state.mode === 'manager' ? (state.manager.cupBoost ? 3.5 : 1.0) : ((state.player.form - 60) * 0.08);
      for (const cCode of Object.keys(state.competitions.cups)) {
        advanceBracketRound(state.competitions.cups[cCode], rIdx, state.clubId, cupBonus);
      }
      if (state.competitions.europe) {
        advanceBracketRound(state.competitions.europe.ucl, rIdx, state.clubId, cupBonus);
        advanceBracketRound(state.competitions.europe.uel, rIdx, state.clubId, cupBonus);
        advanceBracketRound(state.competitions.europe.uecl, rIdx, state.clubId, cupBonus);
      }
    }

    // 3. Process Player or Manager weekly performance & live matchday timeline!
    if (userMatchResult) {
      if (state.mode === 'player') processPlayerMatchWeek(state, userMatchResult, club, tactic, state._preRole);
      else processManagerMatchWeek(state, userMatchResult, club, tactic);
      if (userMatchResult.type === 'league' && state.lastMatch?.detail) recordLeagueMatchStats(state, state.lastMatch, state.lastMatch.detail);
    } else {
      // Non-match week (Pre-season / Winter break / Bye): recover stamina & injury
      if (state.mode === 'player') {
        state.player.fatigue = clamp(state.player.fatigue - 10, 5, 95);
        if (state.player.injuryWeeksLeft > 0) {
          state.player.injuryWeeksLeft--;
          if (state.player.injuryWeeksLeft === 0) { state.player.injuryName = ''; emitSignal(state, 'injuryReturn'); }
        }
      }
    }

    // Weekly training & ageing (player career)
    if (state.mode === 'player' && state.player && !state.retired) { weeklyDevelopment(state, userMatchResult); updateScoutRadar(state, userMatchResult); if (userMatchResult) checkOutOfPlans(state); tickSquadInjuries(state, !!userMatchResult); checkPromise(state); runIntlWindow(state); weeklyPlayerTicks(state, userMatchResult); }

    // 4. Advance week counter & handle window / end-of-season triggers
    state.week += 1;
    const nextCal = getWeekCalendar(state.season, state.week);
    state.phase = nextCal.phase;

    let stopReason = null;

    // Winter Transfer Window opens at Week 23!
    if (state.week === 23) {
      evolveSquadWinter(state);
      state.offers = generateTransferOffers(state, 'winter');
      if (state.offers.some(o => o.type !== 'renewal')) emitSignal(state, 'offers', { window: 'winter', count: state.offers.length });
      if (state.mode === 'manager') {
        state.scoutList = generateScoutList(state);
        state.manager.pendingBids = [];
      }
      const rank = getClubLeagueRank(state, state.clubId);
      addFeed(state, {
        title: `Devre Arası Başladı (Ocak ${state.season + 1})`,
        body: `${club.name} ilk yarıyı ${rank}. sırada (${getClub(state, state.clubId).table.pts} puan) tamamladı.${state.offers.length ? ` Masada ${state.offers.length} transfer teklifi var!` : ''}`,
        tone: 'milestone'
      });
      stopReason = 'winter_window';
    }

    // Close winter window after week 24, summer window after week 4
    if (state.week === 25 || state.week === 5) {
      state.offers = [];
    }

    // End of Season at Week 44 (June)!
    if (state.week === MAX_WEEK) {
      const finalLeague = state.world.leagues[club.country][club.tier];
      const finalInfo = { rank: getClubLeagueRank(state, state.clubId), n: getClubGroupIds(state, club.id).length, league: finalLeague.name, tier: club.tier, clubId: club.id, pts: getCurrentClub(state).table.pts, swap: getSwapCounts(state, club.country, club.tier) };
      finalizeSeason(state);
      if (state.mode === 'player') seasonEndRetirementCheck(state);
      const endYear = state.season + 1;
      if (endYear % 2 === 0) runInternationalTournament(state, endYear);
      else state.competitions.intl = null;

      if (state.mode === 'manager' && state.manager.boardTrust < 20) {
        state.sacked = true;
        addFeed(state, {
          title: 'GÖREVİNE SON VERİLDİ!',
          body: `${club.name} yönetimi sezon sonu sonrası seninle yollarını ayırdı. Gelen yeni teknik direktörlük tekliflerinden birini seçmelisin.`,
          tone: 'negative'
        });
      }
      state.offers = state.retired ? [] : generateTransferOffers(state, 'summer');
      if (state.offers.some(o => o.type !== 'renewal')) emitSignal(state, 'offers', { window: 'summer', count: state.offers.length });
      emitSignal(state, 'seasonEnd', finalInfo);
      if (state.mode === 'manager') state.scoutList = generateScoutList(state);
      stopReason = 'summer_window';
    }

    // Club conversations (coach, board, captain, agent) replace the old random pop-up events
    if (global.KariyerTalks) {
      const t = global.KariyerTalks.onWeek(state, { match: userMatchResult });
      if (!stopReason && t && t.urgent) stopReason = 'talk';
    }

    // Chance of club sacking player's manager mid-season if club is struggling
    if (state.mode === 'player' && state.week > 14 && state.week % 8 === 0) {
      const rank = getClubLeagueRank(state, state.clubId);
      const total = getClubGroupIds(state, club.id).length;
      if (rank >= total - 2 && Math.random() < 0.35 && club.managerChangedSeason !== state.season) {
        changeClubManager(state, state.clubId);
      }
    }

    if (!silentQuick) saveToSlot(state);
    return { stopped: !!stopReason, reason: stopReason, match: userMatchResult };
  }

  function quickSimWeeks(state, maxWeeks = 4, stopAtWindow = false) {
    let simulated = 0;
    let lastReason = null;
    for (let i = 0; i < maxWeeks; i++) {
      settleActiveEventQuietly(state);
      if (state.activeEvent || state.week >= MAX_WEEK) break;
      const res = advanceWeek(state, true);
      simulated++;
      if (res.stopped) {
        lastReason = res.reason;
        break;
      }
      if (state.mode === 'player' && state.player.injuryWeeksLeft > 0 && state.player.injuryWeeksLeft >= 4 && !stopAtWindow) {
        lastReason = 'injury';
        break;
      }
    }
    saveToSlot(state);
    return { simulated, reason: lastReason };
  }

  function calcUserWeeklyClubBoost(state, club, tactic, preRole = 'start') {
    const clubLang = D.COUNTRIES[club.country]?.lang || 'EN';
    const langLvl = state.languages[clubLang] || 0;
    const langPen = langLvl === 0 ? -1.8 : langLvl === 1 ? -0.9 : 0;

    if (state.mode === 'player') {
      const p = state.player;
      const share = preRole === 'sub' ? 0.35 : 1;
      const own = (p.injuryWeeksLeft > 0 || preRole === 'injured' || preRole === 'bench' || preRole === 'squad_out' || preRole === 'suspended') ? 0
        : clamp((p.ovr - club.strength) * 0.25 + (p.form - 62) * 0.06 + langPen * 0.4 + (p.isCaptain ? 0.3 : 0), -3, 4) * share;
      return own + spiritBoost(state);
    } else {
      const m = state.manager;
      const sorted = state.squad.slice().sort((a, b) => b.ovr - a.ovr);
      const top11 = sorted.slice(0, 11).reduce((s, x) => s + x.ovr, 0) / Math.max(1, Math.min(11, sorted.length));
      state.world.clubs[club.id].s = Math.round(top11);
      return clamp((m.rating - 60) * 0.14 + (m.squadMorale - 65) * 0.08 + m.teamFormBoost * 0.35 + langPen * 0.5 + spiritBoost(state), -5, 6.5);
    }
  }

  // Form momentum from the last 5 results (G +1, B 0, M -1) → up to ±1.5 strength points
  function formMomentum(dyn) {
    const f = dyn?.f5 || [];
    return f.reduce((s, r) => s + (r === 'G' ? 1 : r === 'M' ? -1 : 0), 0) * 0.3;
  }

  // Shared goal-expectation model for league & cup matches
  function expectedGoals(hStr, aStr, neutral = false) {
    const diff = hStr - aStr + (neutral ? 0 : 2.2);
    return {
      h: clamp(1.30 * Math.exp(diff * 0.046), 0.2, 4.2),
      a: clamp(1.08 * Math.exp(-diff * 0.046), 0.15, 4.0)
    };
  }

  function playSingleLeagueMatch(state, homeId, awayId, userBoost, tacticMods) {
    const hd = state.world.clubs[homeId];
    const ad = state.world.clubs[awayId];
    let hStr = hd.s + formMomentum(hd);
    let aStr = ad.s + formMomentum(ad);
    let hAtt = 1, hDef = 1, aAtt = 1, aDef = 1;

    if (homeId === state.clubId) { hStr += userBoost; hAtt = tacticMods.attackMod; hDef = tacticMods.defenseMod; }
    else if (awayId === state.clubId) { aStr += userBoost; aAtt = tacticMods.attackMod; aDef = tacticMods.defenseMod; }

    const xg = expectedGoals(hStr, aStr);
    const hg = poissonSample(clamp(xg.h * hAtt / aDef, 0.18, 4.4));
    const ag = poissonSample(clamp(xg.a * aAtt / hDef, 0.15, 4.2));

    hd.tb[0]++; ad.tb[0]++;
    hd.tb[4] += hg; hd.tb[5] += ag;
    ad.tb[4] += ag; ad.tb[5] += hg;

    if (hg > ag) {
      hd.tb[1]++; hd.tb[6] += 3; ad.tb[3]++;
      pushForm(hd, 'G'); pushForm(ad, 'M');
    } else if (ag > hg) {
      ad.tb[1]++; ad.tb[6] += 3; hd.tb[3]++;
      pushForm(ad, 'G'); pushForm(hd, 'M');
    } else {
      hd.tb[2]++; ad.tb[2]++; hd.tb[6] += 1; ad.tb[6] += 1;
      pushForm(hd, 'B'); pushForm(ad, 'B');
    }

    return { homeId, awayId, hg, ag };
  }

  function pushForm(clubDyn, res) {
    if (!clubDyn.f5) clubDyn.f5 = [];
    clubDyn.f5.push(res);
    if (clubDyn.f5.length > 5) clubDyn.f5.shift();
  }

  /* ==========================================================================
     V5 DETAILED MATCH ENGINE — lineups, substitutions (2nd-half entries!),
     cards, chances, team stats, per-player ratings & personal match sheet
     ========================================================================== */
  const LINEUP_SHAPE = ['GK', 'FB', 'CB', 'CB', 'FB', 'CDM', 'CM', 'CAM', 'W', 'W', 'ST'];
  const POS_NEIGHBORS = {
    GK: ['GK'], CB: ['CB', 'CDM', 'FB'], FB: ['FB', 'CB', 'W', 'CDM'], CDM: ['CDM', 'CM', 'CB'],
    CM: ['CM', 'CDM', 'CAM'], CAM: ['CAM', 'CM', 'W'], W: ['W', 'CAM', 'ST', 'FB'], ST: ['ST', 'W', 'CAM']
  };
  const GOAL_W = { ST: 5, W: 3.3, CAM: 2.8, CM: 1.3, CDM: 0.6, FB: 0.5, CB: 0.7, GK: 0 };
  const AST_W = { CAM: 4, W: 3.5, CM: 2.4, FB: 1.9, ST: 1.6, CDM: 1, CB: 0.4, GK: 0.05 };
  const CARD_W = { CB: 2.2, CDM: 2.4, FB: 1.8, CM: 1.5, W: 0.9, CAM: 0.9, ST: 1.0, GK: 0.25 };
  const ATTACKING_POS = ['ST', 'W', 'CAM'];

  // Per-90 baselines for the personal match sheet. Calibrated on big-five league averages (Opta/FBref style
  // per-90 numbers for regular starters) for a team with ~470 passes and 50% possession. The sheet then scales
  // passes/touches with the team's own passing volume and defensive actions with the opponent's possession.
  // drib = successful dribbles, aer = aerial duels won.
  const POS_PROFILE = {
    ST:  { touches: 34, passes: 18, acc: 71, keyP: 0.9, shots: 2.6, drib: 0.9, tack: 0.4, int: 0.2, clr: 0.4, aer: 2.3, km: 9.9 },
    W:   { touches: 48, passes: 28, acc: 78, keyP: 1.5, shots: 2.0, drib: 1.6, tack: 0.8, int: 0.4, clr: 0.3, aer: 0.4, km: 10.6 },
    CAM: { touches: 58, passes: 38, acc: 81, keyP: 2.0, shots: 1.8, drib: 1.3, tack: 0.9, int: 0.5, clr: 0.3, aer: 0.4, km: 10.9 },
    CM:  { touches: 68, passes: 52, acc: 86, keyP: 1.1, shots: 1.0, drib: 0.6, tack: 1.8, int: 0.9, clr: 0.6, aer: 0.8, km: 11.3 },
    CDM: { touches: 72, passes: 56, acc: 88, keyP: 0.6, shots: 0.7, drib: 0.4, tack: 2.4, int: 1.4, clr: 1.3, aer: 1.4, km: 11.0 },
    FB:  { touches: 65, passes: 45, acc: 81, keyP: 0.8, shots: 0.4, drib: 0.6, tack: 1.9, int: 1.0, clr: 1.6, aer: 0.9, km: 10.4 },
    CB:  { touches: 70, passes: 58, acc: 88, keyP: 0.2, shots: 0.5, drib: 0.2, tack: 1.5, int: 1.3, clr: 4.0, aer: 2.6, km: 9.6 },
    GK:  { touches: 38, passes: 30, acc: 75, keyP: 0, shots: 0, drib: 0, tack: 0, int: 0, clr: 0.9, aer: 0.5, km: 5.3 }
  };


  function weightedPick(list, wFn) {
    if (!list.length) return null;
    const tot = list.reduce((s, x) => s + Math.max(0, wFn(x)), 0);
    if (tot <= 0) return pick(list);
    let r = Math.random() * tot;
    for (const x of list) { r -= Math.max(0, wFn(x)); if (r <= 0) return x; }
    return list[list.length - 1];
  }
  function randBetween(a, b) { return randInt(Math.min(a, b), Math.max(a, b)); }

  function getMatchPool(state, clubId) {
    const club = getClub(state, clubId) || getClubMeta(clubId);
    const strength = club.strength || club.baseStrength || 65;
    let pool;
    if (clubId === state.clubId && state.squad && state.squad.length) {
      pool = state.squad.filter(pl => !(pl.inj > 0)).map(pl => ({ name: pl.name, pos: pl.pos, ovr: pl.ovr }));
    } else {
      pool = (club.realPlayers || []).map(rp => ({ name: rp[0], pos: rp[1], ovr: rp[3] || strength }));
    }
    const need = { GK: 2, CB: 3, FB: 2, CDM: 1, CM: 3, CAM: 1, W: 3, ST: 3 };
    const counts = {};
    pool.forEach(x => { counts[x.pos] = (counts[x.pos] || 0) + 1; });
    // Stable filler names per club so the same faces show up every week
    const rng = seededRng(hashSeed(`${clubId}_filler`));
    let fillIdx = 0;
    for (const pos of Object.keys(need)) {
      while ((counts[pos] || 0) < need[pos]) {
        const nameRng = seededRng(hashSeed(`${clubId}_${pos}_${fillIdx++}`));
        const nat = D.BIRTH_NATIONS[club.country];
        const poolKey = nat?.namePool || (D.NAMES[club.country] ? club.country : 'EN');
        const np = D.NAMES[poolKey] || D.NAMES.TR;
        const name = `${np.first[Math.floor(nameRng() * np.first.length)]} ${np.last[Math.floor(nameRng() * np.last.length)]}`;
        pool.push({ name, pos, ovr: clamp(Math.round(strength - 4 + rng() * 6), 40, 92) });
        counts[pos] = (counts[pos] || 0) + 1;
      }
    }
    return pool;
  }

  function buildLineup(pool, userEntry, userStarts) {
    const avail = pool.slice().sort((a, b) => b.ovr - a.ovr);
    const xi = [];
    let userPlaced = false;
    for (const slot of LINEUP_SHAPE) {
      if (userEntry && userStarts && !userPlaced && (userEntry.pos === slot)) {
        xi.push({ ...userEntry, slot });
        userPlaced = true;
        continue;
      }
      let idx = avail.findIndex(x => x.pos === slot);
      if (idx < 0) idx = avail.findIndex(x => (POS_NEIGHBORS[slot] || []).includes(x.pos));
      if (idx < 0) idx = avail.findIndex(x => slot === 'GK' || x.pos !== 'GK');
      if (idx < 0) idx = 0;
      const pl = avail.splice(idx, 1)[0];
      if (pl) xi.push({ ...pl, slot });
    }
    const bench = [];
    const gkIdx = avail.findIndex(x => x.pos === 'GK');
    if (gkIdx >= 0) bench.push(avail.splice(gkIdx, 1)[0]);
    const benchSize = userEntry && !userStarts ? 6 : 7;
    while (bench.length < benchSize && avail.length) bench.push(avail.shift());
    if (userEntry && !userStarts) bench.splice(1, 0, { ...userEntry });
    return { xi, bench };
  }

  function mkMatchPlayer(pl, starter) {
    return {
      name: pl.name, pos: pl.slot || pl.pos, ovr: pl.ovr, isUser: !!pl.isUser,
      starter, on: starter ? 0 : null, off: null, offReason: null,
      g: 0, a: 0, y: 0, r: 0, rating: null
    };
  }
  const onPitchAt = (pl, min) => pl.on !== null && pl.on < min && (pl.off === null || pl.off >= min);

  /**
   * uctx (player mode, user's club only):
   *  { role: 'start'|'sub'|'bench'|'injured', onMin, offMin, offReason, yellowMin, redMin,
   *    injuryMin, injuryName, goalShare, astShare, mult }
   */
  function buildMatchDetail(state, res, uctx) {
    const isHome = res.homeId === state.clubId;
    const userSide = isHome ? 'home' : 'away';
    const hClub = getClub(state, res.homeId) || getClubMeta(res.homeId);
    const aClub = getClub(state, res.awayId) || getClubMeta(res.awayId);
    const p = state.player;
    const role = uctx?.role || null;
    const userEntry = (state.mode === 'player' && uctx && role !== 'injured' && role !== 'squad_out' && role !== 'suspended')
      ? { name: state.name, pos: uctx.pos || p.pos, ovr: uctx.ovr || p.ovr, isUser: true } : null;

    const teams = {};
    for (const side of ['home', 'away']) {
      const lu = buildLineup(
        getMatchPool(state, side === 'home' ? res.homeId : res.awayId),
        side === userSide ? userEntry : null,
        side === userSide && role === 'start'
      );
      teams[side] = [
        ...lu.xi.map(pl => mkMatchPlayer(pl, true)),
        ...lu.bench.map(pl => mkMatchPlayer(pl, false))
      ];
    }
    const userPl = userEntry ? teams[userSide].find(x => x.isUser) : null;
    const events = [];

    /* ---- 1. Substitutions (incl. the user's own entry / exit) ---- */
    for (const side of ['home', 'away']) {
      const T = teams[side];
      const plans = [];
      if (userPl && side === userSide) {
        if (role === 'sub') plans.push({ min: uctx.onMin, kind: 'userOn' });
        if (uctx.offMin !== null && uctx.offMin !== undefined && uctx.offReason !== 'red') {
          plans.push({ min: uctx.offMin, kind: 'userOff', reason: uctx.offReason });
        }
      }
      const total = randInt(3, 5);
      while (plans.length < total) {
        const r = Math.random();
        const min = r < 0.07 ? randInt(22, 44) : r < 0.30 ? 46 : r < 0.80 ? randInt(56, 78) : randInt(79, 89);
        plans.push({ min, kind: 'generic', reason: min < 46 ? 'injury' : 'tactical' });
      }
      plans.sort((a, b) => a.min - b.min || (a.kind === 'userOn' ? -1 : 1));

      for (const plan of plans) {
        const min = plan.min;
        const onField = T.filter(x => onPitchAt(x, min) && !(x.off !== null && x.off <= min));
        const benchLeft = T.filter(x => x.on === null && !x.isUser);
        let offP = null, onP = null;
        if (plan.kind === 'userOn') {
          onP = userPl;
          const cands = onField.filter(x => !x.isUser && x.pos !== 'GK');
          offP = cands.find(x => x.pos === userPl.pos)
            || cands.find(x => (POS_NEIGHBORS[userPl.pos] || []).includes(x.pos))
            || pick(cands);
        } else if (plan.kind === 'userOff') {
          if (!onPitchAt(userPl, min)) continue;
          offP = userPl;
          onP = benchLeft.find(x => x.pos === userPl.pos)
            || benchLeft.find(x => (POS_NEIGHBORS[userPl.pos] || []).includes(x.pos) && x.pos !== 'GK')
            || benchLeft.find(x => x.pos !== 'GK');
        } else {
          const cands = onField.filter(x => !x.isUser && x.pos !== 'GK' && x.off === null && x.on === 0);
          offP = weightedPick(cands, x => (ATTACKING_POS.includes(x.pos) ? 1.6 : 1) * (x.y ? 1.5 : 1));
          if (offP) {
            onP = benchLeft.find(x => x.pos === offP.pos)
              || benchLeft.find(x => (POS_NEIGHBORS[offP.pos] || []).includes(x.pos) && x.pos !== 'GK')
              || benchLeft.find(x => x.pos !== 'GK');
          }
        }
        if (!offP || !onP) continue;
        offP.off = min; offP.offReason = plan.reason || 'tactical';
        onP.on = min;
        const userTag = onP.isUser ? 'on' : offP.isUser ? 'off' : null;
        events.push({
          min, side, type: 'sub', icon: '',
          on: onP.name, off: offP.name, user: userTag,
          reason: offP.offReason
        });
        if (plan.kind === 'userOff' && plan.reason === 'injury') {
          events.push({ min, side, type: 'injury', icon: '', player: userPl.name, user: 'self', note: uctx.injuryName || 'Sakatlık' });
        } else if (plan.kind === 'generic' && plan.reason === 'injury') {
          events.push({ min, side, type: 'injury', icon: '', player: offP.name, note: 'Sakatlık' });
        }
      }
    }

    /* ---- 2. Cards ---- */
    if (userPl && uctx.yellowMin) {
      userPl.y = 1;
      events.push({ min: uctx.yellowMin, side: userSide, type: 'yellow', icon: '', player: userPl.name, user: 'self' });
    }
    if (userPl && uctx.redMin) {
      userPl.r = 1;
      userPl.off = uctx.redMin; userPl.offReason = 'red';
      events.push({ min: uctx.redMin, side: userSide, type: 'red', icon: '', player: userPl.name, user: 'self' });
    }
    for (const side of ['home', 'away']) {
      const T = teams[side];
      const yc = Math.min(5, poissonSample(1.7));
      for (let i = 0; i < yc; i++) {
        const min = randInt(6, 90);
        const pl = weightedPick(T.filter(x => !x.isUser && onPitchAt(x, min) && !x.y && !x.r), x => CARD_W[x.pos] || 1);
        if (!pl) continue;
        pl.y = 1;
        events.push({ min, side, type: 'yellow', icon: '', player: pl.name });
      }
      if (Math.random() < 0.035) {
        const min = randInt(28, 88);
        const pl = weightedPick(T.filter(x => !x.isUser && onPitchAt(x, min) && x.off === null && x.pos !== 'GK'), x => CARD_W[x.pos] || 1);
        if (pl) {
          pl.r = 1; pl.off = min; pl.offReason = 'red';
          events.push({ min, side, type: 'red', icon: '', player: pl.name });
        }
      }
    }

    /* ---- 3. Goals (scorer must be on the pitch at that minute!) ---- */
    const goalMins = [];
    for (let i = 0; i < res.hg; i++) goalMins.push({ side: 'home', min: randInt(2, 90) });
    for (let i = 0; i < res.ag; i++) goalMins.push({ side: 'away', min: randInt(2, 90) });
    goalMins.sort((a, b) => a.min - b.min);
    let sh = 0, sa = 0;
    let userGoals = 0, userAssists = 0;
    for (const gm of goalMins) {
      const T = teams[gm.side];
      const live = T.filter(x => onPitchAt(x, gm.min));
      let scorer = null, assister = null;
      const isPen = Math.random() < 0.09;
      const userLive = userPl && gm.side === userSide && onPitchAt(userPl, gm.min);
      if (userLive && userPl.pos !== 'GK') {
        if (Math.random() < uctx.goalShare * uctx.mult) scorer = userPl;
        else if (Math.random() < uctx.astShare * uctx.mult) assister = userPl;
      }
      if (!scorer) {
        scorer = weightedPick(live.filter(x => !x.isUser && x !== assister && x.pos !== 'GK'), x => (GOAL_W[x.pos] || 0.5) * (0.6 + x.ovr / 100))
          || pick(live.filter(x => !x.isUser)) || live[0];
      }
      if (!assister && !isPen && Math.random() < 0.86) {
        assister = weightedPick(live.filter(x => !x.isUser && x !== scorer), x => AST_W[x.pos] || 0.5);
      }
      if (!scorer) continue;
      scorer.g++;
      if (assister) assister.a++;
      if (scorer.isUser) userGoals++;
      if (assister?.isUser) userAssists++;
      if (gm.side === 'home') sh++; else sa++;
      events.push({
        min: gm.min, side: gm.side, type: 'goal', icon: '',
        player: scorer.name, assist: assister ? assister.name : null, pen: isPen,
        user: scorer.isUser ? 'goal' : assister?.isUser ? 'assist' : null,
        score: `${sh}-${sa}`
      });
    }

    /* ---- 4. Big chances, woodwork & saves (flavour + user's shots) ---- */
    let userChances = 0;
    const chanceCount = { home: 0, away: 0 };
    for (const side of ['home', 'away']) {
      const oppSide = side === 'home' ? 'away' : 'home';
      const n = randInt(2, 4);
      for (let i = 0; i < n; i++) {
        const min = randInt(3, 90);
        const live = teams[side].filter(x => onPitchAt(x, min) && x.pos !== 'GK');
        const userLive = userPl && side === userSide && onPitchAt(userPl, min) && userPl.pos !== 'GK';
        let shooter = userLive && Math.random() < (ATTACKING_POS.includes(userPl.pos) ? 0.36 : ['CM', 'CDM'].includes(userPl.pos) ? 0.12 : 0.07) ? userPl : null;
        if (!shooter) shooter = weightedPick(live.filter(x => !x.isUser), x => GOAL_W[x.pos] || 0.5);
        if (!shooter) continue;
        const keeper = teams[oppSide].find(x => x.pos === 'GK' && onPitchAt(x, min));
        const kind = pick(['save', 'save', 'post', 'miss', 'block']);
        if (shooter.isUser) userChances++;
        chanceCount[side]++;
        events.push({ min, side, type: kind, icon: kind === 'save' ? '' : kind === 'post' ? '' : kind === 'block' ? '' : '', player: shooter.name, keeper: keeper?.name || null, user: shooter.isUser ? 'self' : null });
      }
    }

    events.sort((a, b) => a.min - b.min || (a.type === 'sub' ? 1 : -1));
    const ht = [
      events.filter(e => e.type === 'goal' && e.side === 'home' && e.min <= 45).length,
      events.filter(e => e.type === 'goal' && e.side === 'away' && e.min <= 45).length
    ];

    /* ---- 5. Team statistics ---- */
    const hS = hClub.strength || hClub.baseStrength || 65;
    const aS = aClub.strength || aClub.baseStrength || 65;
    let poss = 50 + (hS - aS) * 0.9 + 2 + rand(-5, 5);
    const appr = state.matchApproach === 'attack' ? 3 : state.matchApproach === 'control' ? 2 : 0;
    poss += isHome ? appr : -appr;
    poss = Math.round(clamp(poss, 28, 72));
    // Team numbers follow real league averages: ~12.5 shots, ~4.3 on target (≈34%), xG ≈ goals, ~5 corners.
    // Passing volume and accuracy rise with the level of the club (amateur ~360 passes / ~71%, elite 550+ / 85%+).
    const mkStats = (side, possPct, goals, strength, oppGoals, oppStrength) => {
      const T = teams[side];
      const ownChances = events.filter(e => e.side === side && ['save', 'post', 'miss', 'block'].includes(e.type));
      const savedChances = ownChances.filter(e => e.type === 'save').length;
      const shots = Math.max(goals + ownChances.length + 1,
        Math.round(4 + possPct * 0.13 + goals * 1.2 + (strength - oppStrength) * 0.08 + rand(-2, 3)));
      const others = shots - goals - ownChances.length;
      let extraOn = 0;
      for (let i = 0; i < others; i++) if (Math.random() < 0.24) extraOn++;
      const onT = clamp(goals + savedChances + extraOn, goals, shots);
      const k = clamp(6.8 + (strength - 50) * 0.085, 6.2, 10.4);
      const passes = Math.round(possPct * k * rand(0.92, 1.08));
      const passAcc = Math.round(clamp(72 + (strength - 55) * 0.38 + (possPct - 50) * 0.2 + rand(-2.5, 2.5), 62, 92));
      return {
        poss: possPct, shots, onTarget: onT,
        xg: Number(clamp(goals * 0.35 + (shots - goals) * 0.07 + rand(0, 0.3), 0.05, 5.5).toFixed(2)),
        bigChances: Math.min(shots, goals + randInt(0, 2)),
        passes, passAcc,
        corners: clamp(Math.round(shots * 0.3 + rand(-0.5, 2.5)), 0, 14),
        fouls: randInt(7, 16) + (strength < 60 ? randInt(0, 2) : 0),
        offsides: randInt(0, 4),
        tackles: randInt(11, 21),
        yellow: T.filter(x => x.y).length,
        red: T.filter(x => x.r).length,
        saves: 0
      };
    };
    const stats = {
      home: mkStats('home', poss, res.hg, hS, res.ag, aS),
      away: mkStats('away', 100 - poss, res.ag, aS, res.hg, hS)
    };
    stats.home.saves = Math.max(0, stats.away.onTarget - res.ag);
    stats.away.saves = Math.max(0, stats.home.onTarget - res.hg);

    /* ---- 6. Player ratings (everyone except the user, who is rated by the career engine) ---- */
    for (const side of ['home', 'away']) {
      const my = side === 'home' ? res.hg : res.ag;
      const opp = side === 'home' ? res.ag : res.hg;
      const resBonus = my > opp ? 0.4 : my === opp ? 0.05 : -0.35;
      const avgOvr = teams[side].reduce((s, x) => s + x.ovr, 0) / teams[side].length;
      for (const pl of teams[side]) {
        if (pl.on === null || pl.isUser) continue;
        const mins = (pl.off ?? 90) - pl.on;
        const defensive = ['GK', 'CB', 'FB'].includes(pl.pos);
        let raw = 6.45 + resBonus + pl.g * 0.8 + pl.a * 0.5 - pl.y * 0.1 - pl.r * 1.4
          + (defensive && opp === 0 && mins >= 60 ? 0.45 : 0)
          - (defensive ? opp * 0.12 : 0)
          + (pl.pos === 'GK' ? stats[side].saves * 0.12 : 0)
          + (pl.ovr - avgOvr) * 0.02 + rand(-0.55, 0.6);
        const f = clamp(mins / 90 + 0.2, 0.35, 1);
        pl.rating = Number(clamp(6.4 + (raw - 6.4) * f, 4.6, 9.7).toFixed(1));
      }
    }

    return {
      v: 5,
      userSide: userPl || role === 'injured' ? userSide : null,
      userRole: role,
      ht,
      events,
      stats,
      teams,
      userGoals, userAssists, userChances
    };
  }

  /* Attach the user's own rating, compute their personal match sheet & the man of the match */
  function attachUserPerformance(state, detail, rating) {
    const side = detail.userSide;
    const userPl = side ? detail.teams[side].find(x => x.isUser) : null;
    if (userPl && userPl.on !== null) userPl.rating = rating;

    // Man of the match = best rated player on the pitch
    let best = null;
    for (const s of ['home', 'away']) {
      for (const pl of detail.teams[s]) {
        if (pl.rating === null) continue;
        if (!best || pl.rating > best.pl.rating) best = { side: s, pl };
      }
    }
    detail.motm = best ? { side: best.side, name: best.pl.name, rating: best.pl.rating, isUser: best.pl.isUser } : null;

    if (!userPl || userPl.on === null) return null;
    const p = state.player;
    const minutes = Math.max(1, (userPl.off ?? 90) - userPl.on);
    const m = minutes / 90;
    const prof = POS_PROFILE[userPl.pos] || POS_PROFILE.CM;
    const oppSide = side === 'home' ? 'away' : 'home';
    const TS = detail.stats[side], OS = detail.stats[oppSide];
    // attacking output follows the performance; passing volume follows the team; defending follows the opponent's ball
    const q = clamp(1 + (rating - 6.6) * 0.15, 0.6, 1.5);
    const qp = clamp(1 + (rating - 6.6) * 0.05, 0.88, 1.12);
    const teamF = clamp((TS.passes || 470) / 470, 0.5, 1.6);
    const defF = Math.pow(clamp((OS.poss || 50) / 50, 0.6, 1.5), 0.8);
    const attF = Math.pow(clamp((TS.shots || 12.5) / 12.5, 0.5, 1.8), 0.5);
    // stochastic rounding keeps small per-90 averages (0.2 dribbles, 0.6 key passes...) right over a season
    const sround = x => Math.max(0, Math.floor(x + Math.random()));
    const vary = (base, mult = q) => sround(base * m * mult * rand(0.7, 1.3));
    const smooth = (base, mult) => sround(base * m * mult * rand(0.86, 1.14));
    const conceded = detail.events.filter(e => e.type === 'goal' && e.side === oppSide && onPitchAt(userPl, e.min)).length;
    const myChances = detail.events.filter(e => e.user === 'self' && ['save', 'post', 'miss', 'block'].includes(e.type));
    const mySaved = myChances.filter(e => e.type === 'save').length;

    const isGK = userPl.pos === 'GK';
    const shots = Math.max(userPl.g + myChances.length, vary(prof.shots, q * attF));
    let extraOn = 0;
    for (let i = 0; i < shots - userPl.g - myChances.length; i++) if (Math.random() < 0.25) extraOn++;
    const onTarget = clamp(userPl.g + mySaved + extraOn, userPl.g, shots);
    const passes = Math.max(isGK ? 6 : 3, smooth(prof.passes, qp * (isGK ? Math.sqrt(teamF) : teamF)));
    const accNoise = rand(-3, 3) / Math.sqrt(Math.max(0.25, m));
    const acc = clamp(Math.round(prof.acc + ((TS.passAcc || 82) - 82) * (isGK ? 0.9 : 0.85) + (p.ovr - 70) * 0.08 + (rating - 6.6) * 1.2 + accNoise), 40, 98);
    const sheet = {
      minutes, onMin: userPl.on, offMin: userPl.off, offReason: userPl.offReason,
      role: userPl.starter ? 'start' : 'sub',
      goals: userPl.g, assists: userPl.a, rating,
      shots, onTarget,
      xg: Number((userPl.g * 0.3 + Math.max(0, shots - userPl.g) * (ATTACKING_POS.includes(userPl.pos) ? 0.1 : 0.06) + rand(0, 0.08) * m).toFixed(2)),
      touches: Math.max(passes + 2, smooth(prof.touches, qp * (isGK ? Math.sqrt(teamF) : 0.3 + 0.7 * teamF))),
      passes, passesCompleted: Math.round(passes * acc / 100), passAcc: acc,
      keyPasses: Math.max(userPl.a, vary(prof.keyP, q * attF)),
      dribbles: vary(prof.drib),
      tackles: vary(prof.tack, defF),
      interceptions: vary(prof.int, defF),
      clearances: vary(prof.clr, defF),
      aerials: vary(prof.aer, 1),
      fouls: Math.round(rand(0, 2.2) * m),
      saves: isGK ? detail.stats[side].saves : 0,
      conceded,
      distance: Number((prof.km * m * rand(0.92, 1.08) * (0.94 + (p.fmAttrs?.stamina ?? 12) * 0.006)).toFixed(1)),
      yellow: userPl.y, red: userPl.r
    };
    detail.user = sheet;
    return sheet;
  }

  // Flattened goal list (old scoreboard format) built from the detailed timeline
  function goalEventsFromDetail(state, detail) {
    return detail.events.filter(e => e.type === 'goal').map(e => ({
      min: e.min, side: e.side, icon: '', user: e.user || null,
      text: `${e.player}${e.pen ? ' (P)' : ''}${e.assist ? ` (Asist: ${e.assist})` : ''}`
    }));
  }

  const SLOT_COUNT = { GK: 1, CB: 2, FB: 2, CDM: 1, CM: 1, CAM: 1, W: 2, ST: 1 };

  function recentPlayedRatings(p, n = 3) {
    const log = p.seasonStats?.log || [];
    return log.filter(x => typeof x.r === 'number').slice(-n).map(x => x.r);
  }

  /**
   * Who starts? Your level vs. the teammates at your position (depth chart), plus
   * form, recent match ratings, coach's trust, tactic fit, language, fatigue and discipline.
   * No artificial floor: a coach who rates you below the alternatives simply doesn't pick you —
   * not in the XI, not on the bench, sometimes not even in the matchday squad.
   */
  function outOfPlansActive(state) {
    const p = state.player;
    const o = p && p.outOfPlans;
    return !!(o && o.clubId === state.clubId && o.season === state.season);
  }

  function getSelectionOutlook(state, clubArg, tacticArg) {
    const p = state.player;
    if (!p || state.mode !== 'player') return null;
    const club = clubArg || getCurrentClub(state);
    const tactic = tacticArg || getTactic(club.manager.tacticId);
    const reasons = [];
    const add = (val, label) => { if (Math.abs(val) >= 2) reasons.push({ val: Math.round(val), label }); return val; };

    // Depth chart at the position the coach has in mind for you
    const plan = getPositionPlan(state, club, tactic);
    const pos = plan.pos, myOvr = plan.ovr;
    const slots = SLOT_COUNT[pos] || 1;
    const mates = availableMates(state, pos).sort((a, b) => mateRating(b) - mateRating(a));
    const rival = mates.length >= slots ? mates[slots - 1] : null;
    const rivalOvr = rival ? mateRating(rival) : club.strength - 8;
    const gap = myOvr - rivalOvr;

    const recent = recentPlayedRatings(p, 3);
    const recentAvg = recent.length >= 2 ? recent.reduce((s, x) => s + x, 0) / recent.length : null;
    // How the coach rates you this week (level + form + trust), used for the pecking order
    const coachView = myOvr + clamp((p.form - 60) * 0.1, -3, 3) + clamp((p.trust - 55) * 0.07, -3, 3)
      + (recentAvg !== null ? clamp((recentAvg - 6.8) * 2.5, -2.5, 2.5) : 0) - (p.benchPenalty || 0) * 2;
    const ahead = mates.filter(m => mateRating(m) > coachView + 1).length;
    const depth = ahead + 1; // 1 = first choice

    let score = 52;
    score += add(clamp(gap * 6, -60, 30), gap >= 0 ? `Mevki rakibinden iyisin (${myOvr} vs ${rivalOvr})` : `Mevki rakibin daha iyi (${rivalOvr} vs ${myOvr})`);
    if (!plan.natural) score += add(plan.fam < 10 ? -6 : plan.fam < 14 ? -3 : 0, `Alışık olmadığın mevki (${D.POSITIONS[pos].name})`);
    if (ahead > slots) score += add(-12 * (ahead - slots), `Mevkinde ${ahead} oyuncu senden önde`);
    score += add(clamp((p.form - 60) * 0.45, -14, 16), p.form >= 70 ? 'Formdasın' : p.form < 55 ? 'Formun düşük' : 'Form');
    if (recentAvg !== null) {
      score += add(clamp((recentAvg - 6.8) * 14, -16, 14), recentAvg >= 7.3 ? 'Son maçlarda parladın' : recentAvg < 6.4 ? 'Son maçlarda kötü oynadın' : 'Son maç puanların');
    }
    score += add(clamp((p.trust - 55) * 0.5, -20, 20), p.trust >= 55 ? 'Hoca sana güveniyor' : 'Hoca güveni düşük');
    score += add(tactic.favoredPos.includes(pos) ? 5 : -4, tactic.favoredPos.includes(pos) ? 'Taktiğe uyumlusun' : 'Taktik mevkini zorluyor');
    const clubLang = D.COUNTRIES[club.country]?.lang || 'EN';
    if ((state.languages[clubLang] || 0) <= 1) score += add(-4, 'Dil bariyeri');
    if (p.benchPenalty > 0) score += add(-p.benchPenalty * 18, 'Hoca seni kenara çekti');
    if (p.fatigue > 72) score += add(-(p.fatigue - 72) * 1.6, 'Yorgunsun (rotasyon)');
    if ((p.sharpness ?? 70) < 55) score += add(-6, 'Maç ritmin düşük');
    if (p.justPromotedOrJumped) score += add(-4, 'Yeni seviyeye alışma süreci');
    if (p.startBoost && p.startBoost.until >= talkTick(state)) score += add(p.startBoost.val, p.startBoost.label || 'Hoca söz verdi');
    if (p.squadRel !== undefined) score += add(clamp((p.squadRel - 55) * 0.12, -5, 4), p.squadRel >= 55 ? 'Soyunma odası arkanda' : 'Soyunma odasıyla aran bozuk');
    const frozen = outOfPlansActive(state);
    if (frozen) score += add(-35, 'Hocanın planlarında yoksun');
    if (p.adapt) score += add(-adaptPenalty(p) * 14, 'Yeni ülkeye uyum süreci');
    const pers = club.manager?.personality;
    if (pers === 'Gençlere Güvenen' && p.age <= 21) score += add(7, 'Hoca gençlere şans veriyor');
    if (pers === 'Disiplinli' && (p.discipline ?? 74) < 60) score += add(-6, 'Disiplinli hoca, disiplin sicilin zayıf');
    if (pers === 'Hücumcu') score += add(['ST', 'W', 'CAM'].includes(pos) ? 3 : ['CB', 'CDM'].includes(pos) ? -2 : 0, 'Hücumcu hoca');
    if (pers === 'Sonuç Odaklı' && recentAvg !== null) score += add(clamp((recentAvg - 6.8) * 6, -6, 6), 'Sonuç odaklı hoca son maçlara bakıyor');
    if (p.newCoach && p.newCoach.weeks > 0) reasons.push({ val: 0, label: 'Yeni hoca seni tanımaya çalışıyor' });
    if (p.contract && p.contract.promise && !p.contract.promiseBroken && p.contract.clubId === state.clubId) score += add(p.contract.promise === 'first' ? 6 : 3, 'Sözleşmedeki süre vaadi');
    if (p.restNext) score += add(-70, 'Hoca bu hafta seni dinlendirecek');

    const start = clamp(score / 100, 0, 0.97);

    // Not starting → is there even a place for you in the matchday squad (XI + 7–9 subs)?
    const backupRank = depth - slots; // 1 = first back-up at your position
    let inSquad;
    if (pos === 'GK') inSquad = backupRank <= 1 ? 0.98 : backupRank === 2 ? 0.08 : 0.02;
    else inSquad = backupRank <= 1 ? 0.93 : backupRank === 2 ? 0.62 : backupRank === 3 ? 0.3 : 0.12;
    inSquad += clamp((p.trust - 55) * 0.008, -0.25, 0.08) + clamp((p.form - 60) * 0.004, -0.08, 0.06)
      + (p.age <= 20 && backupRank > 1 ? 0.06 : 0) - (p.benchPenalty || 0) * 0.12 - (frozen ? 0.5 : 0);
    if (p.restNext) inSquad = Math.max(inSquad, 0.9);
    inSquad = clamp(inSquad, 0, 0.99);

    // On the bench → does the coach bring you on?
    let comeOn = 0.5 + (p.trust - 55) * 0.007 + (p.form - 60) * 0.005 + (p.age <= 20 ? 0.04 : 0)
      + (p.fatigue > 72 ? 0.25 : 0) - (p.benchPenalty || 0) * 0.2 - Math.max(0, backupRank - 1) * 0.16 - (frozen ? 0.3 : 0);
    if (pos === 'GK') comeOn *= 0.06; // goalkeepers rarely come off the bench
    comeOn = clamp(comeOn, 0, 0.88);

    const notStart = 1 - start;
    const probs = {
      start,
      sub: notStart * inSquad * comeOn,
      bench: notStart * inSquad * (1 - comeOn),
      out: notStart * (1 - inSquad)
    };

    reasons.sort((a, b) => Math.abs(b.val) - Math.abs(a.val));
    return {
      chance: start,
      probs,
      depth, slots, frozen, plan,
      rival: rival ? { name: rival.name, ovr: rival.ovr } : null,
      reasons: reasons.slice(0, 4)
    };
  }

  function calcStartChance(state, clubArg, tacticArg) {
    const o = getSelectionOutlook(state, clubArg, tacticArg);
    return o ? o.chance : 0;
  }

  // Decided before kick-off so the team strength reflects whether you actually play
  function preselectPlayerRole(state, club, tactic) {
    const p = state.player;
    if (p.injuryWeeksLeft > 0) return 'injured';
    if ((p.suspension || 0) > 0) return 'suspended';
    const o = getSelectionOutlook(state, club, tactic);
    if (p.restNext) { p.restNext = false; return Math.random() < 0.6 ? 'sub' : 'bench'; }
    const r = Math.random();
    const pr = o.probs;
    if (r < pr.start) return 'start';
    if (r < pr.start + pr.sub) return 'sub';
    if (r < pr.start + pr.sub + pr.bench) return 'bench';
    return 'squad_out';
  }

  // The coach tells you (through the press / assistant) that you are no longer in his plans
  function checkOutOfPlans(state) {
    const p = state.player;
    if (!p || state.mode !== 'player' || state.retired) return;
    const st = p.seasonStats;
    if (outOfPlansActive(state)) {
      // Way back in: big trust rebuild or the gap closed
      const o = getSelectionOutlook(state);
      if (p.trust >= 58 || (o && o.depth <= o.slots)) {
        p.outOfPlans = null;
        addFeed(state, { title: 'Yeniden Planlarda', body: `${getCurrentClub(state).manager.name} seni yeniden rotasyona kattı. İdmandaki çalışman karşılık buldu.`, tone: 'positive' });
      }
      return;
    }
    if (state.week < 6 || state.week > 40 || !st) return;
    const o = getSelectionOutlook(state);
    if (!o) return;
    const played = (st.apps || 0);
    const seen = played + (st.benchApps || 0) + (st.squadOut || 0);
    const gapBad = o.rival && (p.ovr - o.rival.ovr) <= -6;
    if (seen >= 5 && played <= Math.max(1, Math.round(seen * 0.15)) && o.depth >= o.slots + 2 && gapBad && p.trust < 48 && Math.random() < 0.35) {
      p.outOfPlans = { clubId: state.clubId, season: state.season };
      p.wantsLoan = true;
      addFeed(state, {
        title: 'Planlarda Yoksun',
        body: `${getCurrentClub(state).manager.name} basın toplantısında "${state.name} şu an planlarımda yok, kendine yeni bir kulüp bulması herkes için iyi olur" dedi. Kadroya girmen artık çok zor; menajerin kiralık/transfer seçeneklerini araştırıyor.`,
        tone: 'negative'
      });
    }
  }

  /* -------------------- INJURY REALISM, HIDDEN TRAITS, ADAPTATION, NEW COACH, CARDS, CONGESTION (V6.8) -------------------- */
  function injuryPart(name) {
    return /Diz|Menisküs|Yan Bağ|Çapraz/i.test(name) ? 'Diz' : /Hamstring|Arka Adale|Adale/i.test(name) ? 'Arka adale'
      : /Kasık/i.test(name) ? 'Kasık' : /Bilek/i.test(name) ? 'Ayak bileği' : /Aşil/i.test(name) ? 'Aşil' : 'Kas';
  }
  function recentInjuries(p, seasons, state) {
    const now = state.season;
    return (p.injuryHistory || []).filter(h => now - parseInt(String(h.season), 10) < seasons);
  }
  function injuryRiskFactor(state) {
    const p = state.player;
    const recent = recentInjuries(p, 2, state).length;
    return clamp(1 + recent * 0.12, 1, 1.6) * (state.congested ? 1.15 : 1);
  }
  // Re-injury: a weak spot tends to go again
  function rollInjury(state) {
    const p = state.player;
    const recent = recentInjuries(p, 2, state);
    if (recent.length && Math.random() < 0.38) {
      const part = injuryPart(pick(recent).name);
      const same = D.INJURIES.filter(i => injuryPart(i.name) === part);
      if (same.length) {
        const base = pick(same);
        return { ...base, weeks: base.weeks + randInt(1, 3), recur: true };
      }
    }
    const r = Math.random();
    const pool = r > 0.90 ? D.INJURIES.filter(i => i.severity === 'severe')
      : r > 0.72 ? D.INJURIES.filter(i => i.severity === 'serious')
      : r > 0.45 ? D.INJURIES.filter(i => i.severity === 'moderate')
      : D.INJURIES.filter(i => i.severity === 'minor');
    return pick(pool);
  }

  const TRAIT_INFO = {
    injuryProneness: { name: 'Sakatlığa Yatkınlık', lvl: v => v >= 1.18 ? 'Çok yatkın' : v >= 1.02 ? 'Yatkın' : v >= 0.88 ? 'Normal' : 'Sağlam yapılı', good: v => v < 0.95 },
    bigMatch: { name: 'Büyük Maç Oyuncusu', lvl: v => v >= 80 ? 'Büyük maçların adamı' : v >= 65 ? 'Baskıya dayanıklı' : v >= 52 ? 'Normal' : 'Baskıda kayboluyor', good: v => v >= 65 },
    consistency: { name: 'İstikrar', lvl: v => v >= 78 ? 'Çok istikrarlı' : v >= 62 ? 'İstikrarlı' : v >= 50 ? 'Dalgalı' : 'Çok dalgalı', good: v => v >= 62 },
    professionalism: { name: 'Profesyonellik', lvl: v => v >= 78 ? 'Model profesyonel' : v >= 62 ? 'Profesyonel' : v >= 50 ? 'Ortalama' : 'Disiplinsiz', good: v => v >= 62 },
    adaptability: { name: 'Uyum Yeteneği', lvl: v => v >= 78 ? 'Her yere uyar' : v >= 62 ? 'Kolay uyum sağlar' : v >= 50 ? 'Normal' : 'Zor uyum sağlar', good: v => v >= 62 }
  };
  function ensureTraits(p) {
    p.traits = p.traits || {};
    const t = p.traits;
    if (t.injuryProneness === undefined) t.injuryProneness = Number(rand(0.75, 1.35).toFixed(2));
    if (t.bigMatch === undefined) t.bigMatch = randInt(45, 90);
    if (t.adaptability === undefined) t.adaptability = randInt(45, 90);
    if (t.consistency === undefined) t.consistency = randInt(42, 90);
    if (t.professionalism === undefined) t.professionalism = randInt(42, 90);
    p.traitsKnown = p.traitsKnown || {};
    p.traitCounters = p.traitCounters || { big: 0 };
  }
  function revealTrait(state, key, how) {
    const p = state.player;
    ensureTraits(p);
    if (p.traitsKnown[key]) return;
    p.traitsKnown[key] = state.season;
    const info = TRAIT_INFO[key];
    const v = p.traits[key];
    addFeed(state, { title: `Gizli Özellik Ortaya Çıktı: ${info.name}`, body: `${how} Sonuç: "${info.lvl(v)}". (Profil → Kişilik & Gizli Özellikler)`, tone: info.good(v) ? 'positive' : 'neutral' });
  }
  function getTraitProfile(state) {
    const p = state.player;
    if (!p) return [];
    ensureTraits(p);
    return Object.keys(TRAIT_INFO).map(k => ({ key: k, name: TRAIT_INFO[k].name, known: !!p.traitsKnown[k], level: p.traitsKnown[k] ? TRAIT_INFO[k].lvl(p.traits[k]) : null, good: p.traitsKnown[k] ? TRAIT_INFO[k].good(p.traits[k]) : null }));
  }
  function checkTraitReveals(state) {
    const p = state.player;
    ensureTraits(p);
    const tc = p.traitCounters;
    if (!p.traitsKnown.bigMatch && tc.big >= 6) revealTrait(state, 'bigMatch', `Derbi, kupa ve büyük rakip maçlarında ${tc.big} kez sahaya çıktın; analiz ekibi baskı altındaki performansını raporladı.`);
    if (!p.traitsKnown.consistency && (p.careerTotals.apps || 0) >= 25) revealTrait(state, 'consistency', `${p.careerTotals.apps} resmi maçın ardından maç maç puan dağılımın netleşti.`);
    if (!p.traitsKnown.injuryProneness && (recentInjuries(p, 2, state).length >= 3 || state.life.staff.physio)) revealTrait(state, 'injuryProneness', state.life.staff.physio ? 'Kişisel fizyoterapistin detaylı kas ve eklem taraması yaptı.' : 'Son iki sezondaki sakatlık geçmişin sağlık ekibini harekete geçirdi.');
  }
  const isBigMatch = (state, res, club, opp) => res.type === 'cup' || isRivalMove(club.id, opp.id) || (opp.strength >= club.strength + 4);

  // Moving abroad: weeks of adaptation (language, character, family)
  function startAdaptation(state, oldClub, newClub) {
    const p = state.player;
    ensureTraits(p);
    if (newClub.country === oldClub.country) return;
    if (newClub.country === state.nationality) { p.adapt = null; return; }
    const lang = state.languages[D.COUNTRIES[newClub.country]?.lang || 'EN'] || 0;
    const family = state.life.relationshipIdx >= 3 ? 4 : 0;
    p.adapt = { country: newClub.country, level: clamp(Math.round(22 + lang * 9 + (p.traits.adaptability - 65) * 0.45 + family), 10, 75), weeks: 0 };
  }
  function tickAdaptation(state) {
    const p = state.player, a = p.adapt;
    if (!a) return;
    if (getCurrentClub(state).country !== a.country) { p.adapt = null; return; }
    const lang = state.languages[D.COUNTRIES[a.country]?.lang || 'EN'] || 0;
    a.weeks++;
    a.level = clamp(a.level + 1.1 + lang * 0.35 + (p.traits.adaptability - 65) * 0.025, 0, 100);
    if (a.weeks === 12) revealTrait(state, 'adaptability', `${D.COUNTRIES[a.country]?.name || 'Yeni ülke'}'deki ilk üç ayın uyum yeteneğini ortaya koydu.`);
    if (a.weeks === 18 && a.level < 48 && !p.homesick) {
      p.homesick = state.season;
      addFeed(state, { title: 'Sıla Hasreti', body: `${D.COUNTRIES[a.country]?.name || 'Yeni ülke'}'ye hâlâ alışamadın (uyum %${Math.round(a.level)}). Menajerin: "Ülkene dönmek istersen ilgilenen kulüpler var; ya da dil kursuna yüklenip direnelim."`, tone: 'warning' });
    }
    if (a.level >= 80) {
      p.adapt = null; p.homesick = null;
      addFeed(state, { title: 'Yeni Ülkene Alıştın', body: `${D.COUNTRIES[a.country]?.name || ''} artık evin gibi. Uyum süreci tamamlandı; performansın tam kapasite.`, tone: 'positive' });
    }
  }
  const adaptPenalty = p => p.adapt ? clamp((80 - p.adapt.level) / 80, 0, 1) : 0;

  // A homesick player gets a call from home
  function homeComingOffer(state, windowType) {
    const p = state.player;
    if (!p.homesick || state.season - p.homesick > 1 || p.loan) return null;
    const home = Object.keys(state.world.clubs).filter(id => getClubMeta(id).country === state.nationality && Math.abs(state.world.clubs[id].s - p.ovr) <= 6 && id !== state.clubId);
    if (!home.length || Math.random() > (windowType === 'summer' ? 0.75 : 0.45)) return null;
    const off = buildPlayerOffer(state, getClub(state, pick(home)), false, false);
    off.tag = 'former';
    off.interestNote = 'Sıla hasretini duyan kulüp seni ülkene geri getirmek istiyor.';
    return off;
  }

  // Suspensions: 5 yellows = 1 match, second yellow = 1, straight red = 2–3
  function applyCardSuspension(state, yellow, red, secondYellow) {
    const p = state.player;
    const st = p.seasonStats;
    let ban = 0, why = '';
    if (red) { ban = secondYellow ? 1 : (Math.random() < 0.25 ? 3 : 2); why = secondYellow ? 'ikinci sarıdan kırmızı kart' : 'direkt kırmızı kart'; }
    else if (yellow && st.yellow > 0 && st.yellow % 5 === 0) { ban = 1; why = `${st.yellow}. sarı kart (biriktirme)`; }
    if (!ban) return;
    p.suspension = (p.suspension || 0) + ban;
    addFeed(state, { title: `Ceza: ${ban} Maç`, body: `${why} nedeniyle ${ban} maç cezalısın. Bu sürede kadroda yer alamayacaksın.`, tone: 'negative' });
  }

  function weeklyPlayerTicks(state, matchRes) {
    const p = state.player;
    tickAdaptation(state);
    if (p.newCoach && p.newCoach.weeks > 0) {
      if (p.newCoach.trust0 === null) p.newCoach.trust0 = p.trust;
      p.newCoach.weeks--;
      if (p.newCoach.weeks === 0) {
        const d = p.trust - (p.newCoach.trust0 ?? p.trust);
        addFeed(state, { title: `Yeni Hocanın Gözünde: ${d >= 4 ? 'Olumlu' : d <= -4 ? 'Olumsuz' : 'Kararsız'}`, body: `${p.newCoach.name} ile ilk 6 hafta tamamlandı. Hoca güveni ${d >= 0 ? '+' : ''}${d} (${p.trust}). ${d >= 4 ? 'Yeni sistemde kendine yer açtın.' : d <= -4 ? 'Yeni hocanın planlarında geride kaldın; performansla yeniden ikna etmen gerek.' : 'Hoca henüz kararını vermedi.'}`, tone: d >= 4 ? 'positive' : d <= -4 ? 'negative' : 'neutral' });
      }
    }
    if (state.congested && matchRes && state.lastMatch?.played) p.fatigue = clamp(p.fatigue + 4, 5, 96);
    checkTraitReveals(state);
    checkMilestones(state);
    if (matchRes) checkClubRecords(state);
  }

  function clubInEurope(state) {
    const eu = state.competitions.europe;
    if (!eu) return false;
    for (const br of [eu.ucl, eu.uel, eu.uecl]) {
      if (!br?.rounds) continue;
      let seen = false, out = false;
      for (const rd of br.rounds) for (const m of rd.matches || []) {
        if (m.a?.id === state.clubId || m.b?.id === state.clubId) { seen = true; if (m.winner && m.winner.id !== state.clubId) out = true; }
      }
      if (seen && !out) return true;
    }
    return false;
  }

  /* -------------------- LIVING SQUAD (V6.8): teammates age, develop, get injured, leave and arrive -------------------- */
  const SQUAD_TARGET = { GK: 3, CB: 4, FB: 4, CDM: 2, CM: 3, CAM: 2, W: 4, ST: 3 };
  const mateRating = x => x.ovr + (x.fav || 0);
  const availableMates = (state, pos) => (state.squad || []).filter(x => x.pos === pos && !(x.inj > 0));

  function makeSquadPlayer(club, pos, ovr, age, joined, from) {
    const nat = Math.random() < 0.7 ? club.country : pick(Object.keys(D.BIRTH_NATIONS));
    return {
      id: uid('pl'), name: randomPersonName(nat), nat, pos, age, ovr,
      potential: clamp(ovr + (age <= 21 ? randInt(5, 13) : age <= 24 ? randInt(1, 6) : randInt(0, 2)), ovr, 93),
      key1: clamp(ovr + randInt(-3, 4), 45, 93), key2: clamp(ovr + randInt(-3, 4), 45, 93),
      morale: randInt(62, 84), happiness: joined === 'youth' ? 'Altyapı' : 'Yeni Transfer',
      salary: estimateAnnualSalary(ovr, club.tier, club.country), value: estimateMarketValue(ovr, age, club.tier, club.country),
      contractYears: randInt(2, 4), isCaptain: false, isCloseAlly: false, isListed: false, marketInquired: false,
      isReal: false, goals: 0, assists: 0, apps: 0, joined, from: from || null, joinedSeason: null
    };
  }

  function userDepthPos(state) {
    const p = state.player;
    return (p.weekPos && p.weekPos.season === state.season && p.weekPos.pos) || p.pos;
  }

  // A teammate signed for YOUR position is news: you will feel it in selection
  function announceArrival(state, pl, how) {
    const p = state.player;
    const myPos = userDepthPos(state);
    const threat = (pl.pos === p.pos || pl.pos === myPos) && pl.ovr >= p.ovr - 3;
    if (how === 'youth') {
      if (pl.pos === p.pos || pl.potential >= 80) addFeed(state, { title: `Altyapıdan Yükseldi: ${pl.name}`, body: `${pl.age} yaşındaki ${D.POSITIONS[pl.pos].name} ${pl.name} A takıma alındı (OVR ${pl.ovr}, scout notu: büyük potansiyel).${pl.pos === p.pos ? ' Mevkinde yeni bir genç var.' : ''}`, tone: 'neutral' });
      return;
    }
    if (threat) {
      addFeed(state, {
        title: `Mevkine Transfer: ${pl.name}`,
        body: `Kulüp ${D.POSITIONS[pl.pos].name} mevkine ${pl.from ? pl.from + "'dan " : ''}${pl.name}'i (${pl.age}, OVR ${pl.ovr}) transfer etti. ${pl.ovr > p.ovr ? 'Forma rekabeti kızıştı — yerini korumak zorlaşacak.' : 'Rekabet arttı, formunu korursan yine öndesin.'}`,
        tone: pl.ovr > p.ovr ? 'warning' : 'neutral'
      });
    }
  }

  function squadDepartures(state, club, winter) {
    const p = state.player;
    const out = [];
    for (const pl of state.squad.slice()) {
      let reason = null, dest = null;
      if (!winter && (pl.age >= 38 || (pl.age >= 35 && Math.random() < 0.45))) reason = 'retire';
      else if (pl.ovr >= club.strength + 4 && pl.age <= 29 && Math.random() < (winter ? 0.08 : 0.32)) {
        const buyers = Object.keys(state.world.clubs).filter(id => id !== club.id && state.world.clubs[id].s >= pl.ovr - 1 && state.world.clubs[id].s > club.strength + 2);
        if (buyers.length) { reason = 'sold'; dest = getClubMeta(pick(buyers)).name; }
      } else if (!winter && pl.contractYears <= 0) {
        if (pl.ovr < club.strength - 5 && Math.random() < 0.55) reason = 'released';
        else pl.contractYears = randInt(1, 3);
      }
      if (reason) {
        state.squad = state.squad.filter(x => x.id !== pl.id);
        out.push({ pl, reason, dest });
      }
    }
    // Over-stocked positions: the weakest is let go / loaned out
    for (const pos of Object.keys(SQUAD_TARGET)) {
      const list = state.squad.filter(x => x.pos === pos).sort((a, b) => a.ovr - b.ovr);
      if (list.length > SQUAD_TARGET[pos] + 1) {
        const pl = list[0];
        state.squad = state.squad.filter(x => x.id !== pl.id);
        out.push({ pl, reason: 'loaned' });
      }
    }
    for (const o of out) {
      const relevant = o.pl.pos === p.pos || o.pl.isCaptain || o.pl.ovr >= club.strength + 3 || o.pl.isCloseAlly;
      if (!relevant) continue;
      const txt = o.reason === 'retire' ? `${o.pl.name} (${o.pl.age}) futbolu bıraktı.`
        : o.reason === 'sold' ? `${o.pl.name} (OVR ${o.pl.ovr}) ${o.dest}'a satıldı.`
        : o.reason === 'released' ? `${o.pl.name}'in sözleşmesi yenilenmedi.`
        : `${o.pl.name} kiralık gönderildi.`;
      addFeed(state, { title: o.pl.pos === p.pos ? `Mevki Rakibin Ayrıldı: ${o.pl.name}` : `Kadrodan Ayrılık: ${o.pl.name}`, body: txt + (o.pl.pos === p.pos ? ' Mevkinde bir rakibin eksildi.' : ''), tone: o.pl.pos === p.pos ? 'positive' : 'neutral' });
    }
    if (state.squad.length && !state.squad.some(x => x.isCaptain)) {
      const cap = state.squad.slice().sort((a, b) => (b.age + b.ovr * 0.5) - (a.age + a.ovr * 0.5))[0];
      cap.isCaptain = true;
    }
    return out;
  }

  function squadArrivals(state, club, winter) {
    const p = state.player;
    const fin = state.world.clubs[club.id]?.f || 2;
    let budgetSlots = winter ? randInt(0, 2) : randInt(2, 5) + (fin >= 4 ? 1 : 0);
    const targets = Object.keys(SQUAD_TARGET).map(pos => ({ pos, gap: SQUAD_TARGET[pos] - state.squad.filter(x => x.pos === pos).length })).filter(x => x.gap > 0).sort((a, b) => b.gap - a.gap);
    for (const t of targets) {
      for (let i = 0; i < t.gap; i++) {
        const youth = !winter && Math.random() < 0.3;
        if (!youth && budgetSlots <= 0) continue;
        if (!youth) budgetSlots--;
        const pl = youth
          ? makeSquadPlayer(club, t.pos, clamp(club.strength - randInt(6, 11), 45, 84), randInt(17, 18), 'youth')
          : makeSquadPlayer(club, t.pos, clamp(club.strength + randInt(-4, 3), 46, 91), randInt(21, 30), 'transfer', getClubMeta(pick(Object.keys(state.world.clubs))).name);
        pl.joinedSeason = state.season;
        state.squad.push(pl);
        announceArrival(state, pl, youth ? 'youth' : 'transfer');
      }
    }
    // Ambitious clubs sign competition for your spot even when the position is covered
    const myPos = p.pos;
    const mates = availableMates(state, myPos).sort((a, b) => b.ovr - a.ovr);
    const iAmStarter = mates.filter(m => m.ovr > p.ovr).length < (SLOT_COUNT[myPos] || 1);
    const chance = (winter ? 0.08 : 0.26) * (fin >= 4 ? 1.4 : fin <= 2 ? 0.6 : 1) * (iAmStarter && p.ovr < club.strength + 3 ? 1.3 : 0.7);
    if (budgetSlots > 0 && Math.random() < chance) {
      const lvl = Math.max(p.ovr - 1, club.strength) + randInt(0, 3);
      const pl = makeSquadPlayer(club, myPos, clamp(lvl, 46, 92), randInt(22, 29), 'transfer', getClubMeta(pick(Object.keys(state.world.clubs))).name);
      pl.joinedSeason = state.season;
      state.squad.push(pl);
      announceArrival(state, pl, 'transfer');
    }
  }

  // Season change (player mode): ageing, development, contracts, departures, arrivals, squad level follows the club
  function evolveSquadSeason(state) {
    if (state.mode !== 'player' || !state.squad?.length) return;
    const club = getCurrentClub(state);
    for (const pl of state.squad) {
      pl.age += 1;
      pl.contractYears = (pl.contractYears || 1) - 1;
      pl.inj = 0; pl.fav = 0;
      const toPot = (pl.potential || pl.ovr) - pl.ovr;
      if (pl.age <= 23) pl.ovr += clamp(Math.round(toPot * rand(0.25, 0.5)), 0, 5);
      else if (pl.age <= 29) pl.ovr += toPot > 0 ? randInt(0, 1) : randInt(-1, 0);
      else if (pl.age <= 32) pl.ovr -= randInt(0, 2);
      else pl.ovr -= randInt(1, 3);
      pl.ovr = clamp(pl.ovr, 42, 94);
      pl.value = estimateMarketValue(pl.ovr, pl.age, club.tier, club.country);
      pl.apps = 0; pl.goals = 0; pl.assists = 0;
    }
    squadDepartures(state, club, false);
    squadArrivals(state, club, false);
    // The squad's level follows the club's strength (promotion, money, drift)
    const top = state.squad.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 14);
    const mean = top.reduce((s, x) => s + x.ovr, 0) / Math.max(1, top.length);
    const shift = Math.round((club.strength - mean) * 0.7);
    if (shift) state.squad.forEach(x => { x.ovr = clamp(x.ovr + shift, 42, 94); });
  }

  function evolveSquadWinter(state) {
    if (state.mode !== 'player' || !state.squad?.length) return;
    const club = getCurrentClub(state);
    squadDepartures(state, club, true);
    squadArrivals(state, club, true);
  }

  // Weekly: knocks and injuries in the squad. Your direct rival getting hurt is your chance.
  function tickSquadInjuries(state, matchWeek) {
    if (state.mode !== 'player' || !state.squad?.length) return;
    const p = state.player;
    const myPos = userDepthPos(state);
    const ahead = availableMates(state, myPos).filter(m => mateRating(m) > p.ovr);
    for (const pl of state.squad) {
      if (pl.inj > 0) {
        pl.inj--;
        if (pl.inj === 0 && pl.pos === myPos && pl.ovr > p.ovr && pl.injLong) addFeed(state, { title: `Rakibin Döndü: ${pl.name}`, body: `${pl.name} sakatlığını atlattı ve yeniden forma için hazır.`, tone: 'neutral' });
        if (pl.inj === 0) pl.injLong = false;
        continue;
      }
      if (!matchWeek) continue;
      const ch = 0.011 * (pl.age >= 31 ? 1.3 : 1);
      if (Math.random() < ch) {
        const r = Math.random();
        pl.inj = r < 0.55 ? randInt(1, 2) : r < 0.85 ? randInt(3, 6) : randInt(8, 20);
        pl.injLong = pl.inj >= 3;
        if (pl.inj >= 2 && ahead.some(a => a.id === pl.id)) {
          addFeed(state, { title: `Fırsat: ${pl.name} Sakatlandı`, body: `Mevkinde senden önde olan ${pl.name} ${pl.inj} hafta yok. Forma şansın arttı.`, tone: 'positive' });
        }
      }
    }
  }

  // A new coach has his own favourites
  function reshuffleCoachFavourites(state) {
    if (!state.squad?.length) return;
    state.squad.forEach(x => { x.fav = 0; });
    shuffle(state.squad.slice()).slice(0, 4).forEach(x => { x.fav = pick([2, 3, -2]); });
  }

  /* -------------------- POSITIONS & COACH ROLES (V6.7) --------------------
   * FM-style position familiarity 0..20 (20 = natural). The coach decides every matchday
   * where you play and in which role; playing somewhere new slowly makes it yours and,
   * if it sticks for a season, can even become your main position. */
  const POS_ADJ = {
    GK: {},
    CB: { CDM: 7, FB: 6, CM: 2 },
    FB: { CB: 6, W: 6, CDM: 3, CM: 2 },
    CDM: { CB: 6, CM: 8, FB: 3, CAM: 2 },
    CM: { CDM: 8, CAM: 8, W: 3, FB: 2 },
    CAM: { CM: 8, W: 7, ST: 6, CDM: 2 },
    W: { CAM: 6, ST: 6, FB: 4, CM: 2 },
    ST: { W: 6, CAM: 6, CM: 1 }
  };
  const FAM_STEPS = [
    { min: 18, name: 'Doğal' }, { min: 14, name: 'Usta' }, { min: 10, name: 'Yeterli' },
    { min: 6, name: 'Tecrübesiz' }, { min: 1, name: 'Zorlanır' }, { min: -1, name: 'Yabancı' }
  ];
  function famLevel(f) { return FAM_STEPS.find(x => f >= x.min).name; }

  function ensurePositions(p) {
    if (!p) return;
    if (!p.posFam) {
      p.posFam = {};
      for (const k of Object.keys(D.POSITIONS)) {
        p.posFam[k] = k === p.pos ? 20 : k === p.secondaryPos ? 13
          : (p.pos === 'GK' || k === 'GK') ? 0 : ((POS_ADJ[p.pos] || {})[k] || 1);
      }
    }
    p.posFam[p.pos] = 20;
  }

  function posOvr(p, pos) {
    ensurePositions(p);
    if (pos === p.pos) return p.ovr;
    const fam = p.posFam[pos] || 0;
    const gkPen = (pos === 'GK') !== (p.pos === 'GK') ? 25 : 0;
    return clamp(Math.round(calcOvr(pos, p.attrs) - (20 - fam) * 0.45 - gkPen), 30, 96);
  }

  // The coach's preferred role for a position: his taste + what you are good at
  function coachRoleFor(state, pos) {
    const p = state.player;
    const club = getCurrentClub(state);
    const mgr = club.manager?.name || 'hoca';
    const c = p.coachRole;
    if (c && c.clubId === state.clubId && c.pos === pos && c.mgr === mgr) return c;
    const roles = D.FM_ROLES[pos] || D.FM_ROLES.CM;
    let best = null;
    for (const r of roles) {
      const taste = (hashSeed(mgr + '|' + pos + '|' + r.id) % 100) / 100;
      const stars = calcRoleStars(pos, p.fmAttrs, r);
      const sc = stars * 1.2 + taste * 1.4;
      if (!best || sc > best.sc) best = { sc, r, stars };
    }
    p.coachRole = { clubId: state.clubId, pos, id: best.r.id, mgr, name: best.r.name, stars: best.stars };
    return p.coachRole;
  }

  function positionCandidates(state, club, tactic) {
    const p = state.player;
    ensurePositions(p);
    const out = [];
    for (const pos of Object.keys(D.POSITIONS)) {
      if ((pos === 'GK') !== (p.pos === 'GK')) continue;
      const fam = p.posFam[pos] || 0;
      if (pos !== p.pos && fam < 6) continue;
      const eff = posOvr(p, pos);
      const slots = SLOT_COUNT[pos] || 1;
      const mates = availableMates(state, pos).sort((a, b) => mateRating(b) - mateRating(a));
      const rivalOvr = mates.length >= slots ? mateRating(mates[slots - 1]) : club.strength - 8;
      let margin = eff - rivalOvr + (pos === p.pos ? 2.5 : 0) + (tactic.favoredPos.includes(pos) ? 1 : 0) - (fam < 10 ? 1.5 : 0);
      if (mates.length < slots) margin += 3; // the squad is short there
      if (pos !== p.pos) margin += clamp(((p.posTrial || {})[pos] || 0) * 0.8, -3, 3); // how you did when he tried you there
      out.push({ pos, fam, eff, margin });
    }
    return out;
  }

  // Deterministic part: where would the coach put you this week?
  function computePositionPlan(state, club, tactic) {
    const p = state.player;
    const cands = positionCandidates(state, club, tactic);
    const nat = cands.find(c => c.pos === p.pos);
    let best = nat;
    for (const c of cands) if (c.margin > best.margin) best = c;
    let reason = null;
    if (best.pos !== p.pos && !(best.margin > nat.margin + 1 && nat.margin < 2)) best = nat;
    if (best.pos !== p.pos) reason = `${D.POSITIONS[p.pos].name} mevkinde önünde isimler var; hoca seni ${D.POSITIONS[best.pos].name} olarak düşünüyor`;
    return { pos: best.pos, ovr: best.eff, fam: best.fam, natural: best.pos === p.pos, reason };
  }

  function getPositionPlan(state, clubArg, tacticArg) {
    const p = state.player;
    if (!p) return null;
    const club = clubArg || getCurrentClub(state);
    const tactic = tacticArg || getTactic(club.manager.tacticId);
    const w = p.weekPos;
    let plan;
    if (w && w.week === state.week && w.season === state.season && w.clubId === state.clubId) {
      plan = { pos: w.pos, ovr: posOvr(p, w.pos), fam: (p.posFam || {})[w.pos] ?? 20, natural: w.pos === p.pos, reason: w.reason, experiment: !!w.experiment };
    } else plan = computePositionPlan(state, club, tactic);
    const cr = coachRoleFor(state, plan.pos);
    plan.role = { id: cr.id, name: cr.name, stars: calcRoleStars(plan.pos, p.fmAttrs, (D.FM_ROLES[plan.pos] || []).find(r => r.id === cr.id)) };
    return plan;
  }

  // Matchday: the deterministic plan, plus the occasional experiment
  function decideWeekPosition(state, club, tactic) {
    const p = state.player;
    const plan = computePositionPlan(state, club, tactic);
    let pos = plan.pos, reason = plan.reason, experiment = false;
    if (plan.natural && p.pos !== 'GK') {
      const cands = positionCandidates(state, club, tactic);
      const nat = cands.find(c => c.pos === p.pos);
      const adj = Object.keys(POS_ADJ[p.pos] || {}).filter(k => (POS_ADJ[p.pos][k] >= 6 || (p.posFam[k] || 0) >= 6) && cands.some(c => c.pos === k));
      // Injuries, suspensions, rotation and tactical tweaks: versatile players get moved around
      const tryChance = nat.margin < 0 ? 0.14 : nat.margin < 3 ? 0.09 : 0.04;
      if (adj.length && Math.random() < tryChance) {
        const known = adj.filter(k => (p.posFam[k] || 0) >= 10);
        pos = known.length && Math.random() < 0.6 ? pick(known) : pick(adj);
        experiment = true;
        reason = Math.random() < 0.5
          ? `Takımda ${D.POSITIONS[pos].name} mevkinde eksik var; hoca seni orada görevlendirdi`
          : `Hoca bu maç seni ${D.POSITIONS[pos].name} mevkinde denemek istedi`;
      }
    }
    p.weekPos = { week: state.week, season: state.season, clubId: state.clubId, pos, reason, experiment };
    return p.weekPos;
  }

  // After a match played out of your natural position: you learn the position
  function growPositionFamiliarity(state, pos, minutes) {
    const p = state.player;
    ensurePositions(p);
    if (!pos || pos === p.pos || minutes <= 0) return;
    const fa = p.fmAttrs || {};
    const vers = clamp((((fa.decisions || 10) + (fa.anticipation || 10) + (fa.teamwork || 10)) / 3 - 10) * 0.03, -0.15, 0.25);
    const ageF = p.age <= 21 ? 1.35 : p.age <= 25 ? 1.1 : p.age <= 29 ? 0.9 : 0.7;
    const before = p.posFam[pos] || 0;
    const after = clamp(before + 0.45 * Math.min(1, minutes / 90) * (0.85 + vers) * ageF, 0, 19.5);
    p.posFam[pos] = after;
    for (const step of [10, 14, 18]) {
      if (before < step && after >= step) {
        const lvl = famLevel(after);
        addFeed(state, {
          title: step === 10 ? `Yeni Mevki Açıldı: ${D.POSITIONS[pos].name}` : `${D.POSITIONS[pos].name}: ${lvl} Seviye`,
          body: step === 10
            ? `${D.POSITIONS[pos].name} mevkinde aldığın süreler karşılık buldu. Profilinde artık bu mevki "${lvl}" olarak görünüyor; hocalar seni burada rahatça oynatabilir.`
            : `${D.POSITIONS[pos].name} mevkine iyice alıştın (${lvl}). ${step === 18 ? 'Artık burası da senin doğal mevkin sayılır.' : 'Bu mevkide performans kaybın çok azaldı.'}`,
          tone: 'milestone'
        });
      }
    }
  }

  // Season end: a full season somewhere else turns you into that player
  function checkPositionConversion(state) {
    const p = state.player;
    const st = p.seasonStats;
    if (!st || !st.posApps) return;
    ensurePositions(p);
    const apps = st.apps || 0;
    let bestPos = null, bestN = 0;
    for (const [pos, n] of Object.entries(st.posApps)) if (pos !== p.pos && n > bestN) { bestPos = pos; bestN = n; }
    if (!bestPos || bestN < Math.max(12, apps * 0.6) || (p.posFam[bestPos] || 0) < 15) return;
    const oldPos = p.pos;
    p.pos = bestPos;
    p.posFam[bestPos] = 20;
    p.posFam[oldPos] = Math.max(p.posFam[oldPos] || 0, 18);
    p.secondaryPos = oldPos;
    const cr = p.coachRole && p.coachRole.pos === bestPos ? p.coachRole.id : null;
    p.preferredRoleId = cr || (D.FM_ROLES[bestPos]?.[0]?.id) || p.preferredRoleId;
    p.ovr = calcOvr(p.pos, p.attrs);
    addFeed(state, {
      title: `Mevki Değişikliği: Artık ${D.POSITIONS[bestPos].name}sın`,
      body: `Bu sezon ${bestN} maçını ${D.POSITIONS[bestPos].name} olarak oynadın. Kulüp, menajerin ve scoutlar seni artık ${D.POSITIONS[bestPos].name} olarak görüyor; eski mevkin ${D.POSITIONS[oldPos].name} ikincil mevkin oldu.`,
      tone: 'milestone'
    });
  }

  function getPositionProfile(state) {
    const p = state.player;
    if (!p) return null;
    ensurePositions(p);
    const order = ['GK', 'CB', 'FB', 'CDM', 'CM', 'CAM', 'W', 'ST'];
    return order.map(pos => ({
      pos, name: D.POSITIONS[pos].name, fam: Math.round((p.posFam[pos] || 0) * 10) / 10,
      level: famLevel(p.posFam[pos] || 0), ovr: posOvr(p, pos), natural: pos === p.pos,
      apps: p.seasonStats?.posApps?.[pos] || 0
    }));
  }

  function getSeasonSummary(state) {
    const p = state.player;
    if (!p) return null;
    ensureSeasonStats(p);
    const st = p.seasonStats;
    const avg = st.ratingCount ? st.ratingSum / st.ratingCount : null;
    const ga = st.goals + st.assists;
    return {
      ...st,
      avgRating: avg !== null ? Number(avg.toFixed(2)) : null,
      minsPerGame: st.apps ? Math.round(st.minutes / st.apps) : 0,
      minsPerGoal: st.goals ? Math.round(st.minutes / st.goals) : null,
      minsPerGA: ga ? Math.round(st.minutes / ga) : null,
      gaPer90: st.minutes ? Number((ga * 90 / st.minutes).toFixed(2)) : 0,
      passAcc: st.passes ? Math.round(st.passesCompleted * 100 / st.passes) : null,
      shotAcc: st.shots ? Math.round(st.shotsOnTarget * 100 / st.shots) : null,
      lastRatings: st.log.filter(x => x.r).slice(-5).map(x => x.r),
      availableMinutes: (st.apps + st.benchApps + (st.squadOut || 0)) * 90
    };
  }

  function pushSeasonLog(state, res, entry) {
    const p = state.player;
    const isHome = res.homeId === state.clubId;
    const oppId = isHome ? res.awayId : res.homeId;
    const my = isHome ? res.hg : res.ag;
    const op = isHome ? res.ag : res.hg;
    p.seasonStats.log.push({
      w: state.week, comp: res.compName, opp: getClubMeta(oppId).name, oppId, home: isHome,
      sc: `${my}-${op}`, res: my > op ? 'G' : my === op ? 'B' : 'M',
      ...entry
    });
    if (p.seasonStats.log.length > 60) p.seasonStats.log.shift();
  }


  /* ==========================================================================
     LEAGUE PLAYER STATS & SEASON AWARDS — every player in the user's league
     (group) collects goals, assists, ratings & clean sheets from real match
     sheets; at season end: Top Scorer, Top Assists, Player of the Season,
     Golden Glove and the Team of the Season.
     ========================================================================== */
  function leagueStatsKeyFor(state, clubId) {
    const dyn = state.world.clubs[clubId];
    if (!dyn) return null;
    return `${getClubMeta(clubId).country}_${dyn.t}_${dyn.g || 0}_${state.season}`;
  }
  function ensureLeagueStats(state) {
    const key = leagueStatsKeyFor(state, state.clubId);
    if (!key) return null;
    if (!state.leagueStats || state.leagueStats.key !== key) {
      const club = getCurrentClub(state);
      const league = state.world.leagues[club.country]?.[club.tier];
      state.leagueStats = { key, season: state.season, league: league ? groupLabel(league, club.group) : club.leagueName, players: {} };
    }
    return state.leagueStats;
  }
  const AWARD_POS = { GK: 'GK', CB: 'CB', FB: 'FB', CDM: 'MID', CM: 'MID', CAM: 'MID', W: 'W', ST: 'ST' };
  function recordLeagueMatchStats(state, res, detail) {
    if (!detail?.teams) return;
    const LS = ensureLeagueStats(state);
    if (!LS) return;
    for (const side of ['home', 'away']) {
      const clubId = side === 'home' ? res.homeId : res.awayId;
      const conceded = side === 'home' ? res.ag : res.hg;
      for (const pl of detail.teams[side] || []) {
        if (pl.on === null || pl.on === undefined) continue;
        const id = pl.isUser ? '__me' : `${clubId}|${pl.name}`;
        const e = LS.players[id] || (LS.players[id] = { n: pl.name, c: clubId, p: pl.pos, u: pl.isUser ? 1 : 0, ap: 0, st: 0, mi: 0, g: 0, a: 0, rs: 0, rc: 0, cs: 0, pc: {} });
        e.c = clubId;
        e.ap++;
        if (pl.starter) e.st++;
        const mins = Math.max(0, (pl.off ?? 90) - pl.on);
        e.mi += mins;
        e.g += pl.g || 0;
        e.a += pl.a || 0;
        if (pl.rating !== null && pl.rating !== undefined) { e.rs += pl.rating; e.rc++; }
        if (conceded === 0 && pl.starter && mins >= 60 && ['GK', 'CB', 'FB'].includes(pl.pos)) e.cs++;
        const ap = AWARD_POS[pl.pos] || 'MID';
        e.pc[ap] = (e.pc[ap] || 0) + 1;
      }
    }
  }
  function lsMainPos(e) {
    let best = 'MID', n = -1;
    for (const [k, v] of Object.entries(e.pc || {})) if (v > n) { best = k; n = v; }
    return best;
  }
  function getLeagueLeaders(state, limit = 10) {
    const LS = state.leagueStats;
    if (!LS || LS.key !== leagueStatsKeyFor(state, state.clubId)) return null;
    const groupSize = getClubGroupIds(state, state.clubId).length || 18;
    const all = Object.values(LS.players).map(e => ({
      name: e.n, clubId: e.c, club: getClubMeta(e.c).name, pos: lsMainPos(e), isUser: !!e.u,
      apps: e.ap, starts: e.st, minutes: e.mi, goals: e.g, assists: e.a, cleanSheets: e.cs,
      avg: e.rc ? Number((e.rs / e.rc).toFixed(2)) : null
    }));
    const played = Math.max(1, state.world.clubs[state.clubId]?.tb?.[0] || 0);
    const minApps = Math.max(3, Math.round(played * 0.45));
    const byGoals = all.filter(x => x.goals > 0).sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.minutes - b.minutes).slice(0, limit);
    const byAssists = all.filter(x => x.assists > 0).sort((a, b) => b.assists - a.assists || b.goals - a.goals || a.minutes - b.minutes).slice(0, limit);
    const byRating = all.filter(x => x.avg !== null && x.apps >= minApps).sort((a, b) => b.avg - a.avg || b.apps - a.apps).slice(0, limit);
    const byClean = all.filter(x => x.pos === 'GK' && x.apps >= minApps).sort((a, b) => b.cleanSheets - a.cleanSheets || (b.avg || 0) - (a.avg || 0)).slice(0, 5);
    // Team of the Season — 4-3-3 from the best average ratings per position
    const need = { GK: 1, FB: 2, CB: 2, MID: 3, W: 2, ST: 1 };
    const xi = [];
    const pool = all.filter(x => x.avg !== null && x.apps >= minApps).sort((a, b) => (b.avg + (b.goals + b.assists) * 0.004) - (a.avg + (a.goals + a.assists) * 0.004));
    for (const [pos, n] of Object.entries(need)) {
      pool.filter(x => x.pos === pos).slice(0, n).forEach(x => xi.push({ ...x, slot: pos }));
    }
    // Player of the Season: rating first, but goals/assists count and keepers need a truly outstanding season
    const potsScore = x => x.avg + (x.goals + x.assists * 0.7) * 0.022 + Math.min(x.apps, played) * 0.004 - (x.pos === 'GK' ? 0.25 : 0);
    const pots = all.filter(x => x.avg !== null && x.apps >= minApps).sort((a, b) => potsScore(b) - potsScore(a))[0] || null;
    return { league: LS.league, season: LS.season, played, minApps, groupSize, byGoals, byAssists, byRating, byClean, xi, pots };
  }
  function seasonAwardsFromLeaders(L) {
    if (!L) return null;
    const one = x => x ? { name: x.name, club: x.club, clubId: x.clubId, isUser: x.isUser, goals: x.goals, assists: x.assists, avg: x.avg, cs: x.cleanSheets, apps: x.apps, pos: x.pos } : null;
    return {
      league: L.league,
      topScorer: one(L.byGoals[0]),
      topAssist: one(L.byAssists[0]),
      playerOfSeason: one(L.pots || L.byRating[0]),
      goldenGlove: one(L.byClean[0]),
      xi: L.xi.map(x => ({ ...one(x), slot: x.slot })),
      scorers: L.byGoals.slice(0, 5).map(one),
      assisters: L.byAssists.slice(0, 5).map(one)
    };
  }

  function processPlayerMatchWeek(state, res, club, tactic, preRole = null) {
    const p = state.player;
    ensureSeasonStats(p);
    const isHome = res.homeId === club.id;
    const myGoals = isHome ? res.hg : res.ag;
    const oppGoals = isHome ? res.ag : res.hg;
    const opp = getClub(state, isHome ? res.awayId : res.homeId);

    // If injured, watch from the stands!
    if (p.injuryWeeksLeft > 0) {
      p.injuryWeeksLeft--;
      p.fatigue = clamp(p.fatigue - 12, 5, 95);
      p.sharpness = clamp((p.sharpness ?? 70) - 6, 20, 100);
      const recNote = p.injuryWeeksLeft === 0 ? 'Sakatlığın tamamen iyileşti, haftaya sahadasın!' : `Kalan iyileşme süresi: ${p.injuryWeeksLeft} hafta.`;
      if (p.injuryWeeksLeft === 0) { p.injuryName = ''; emitSignal(state, 'injuryReturn'); }
      const detail = buildMatchDetail(state, res, { role: 'injured' });
      attachUserPerformance(state, detail, null);
      pushSeasonLog(state, res, { role: 'injured', min: 0, g: 0, a: 0, r: null });
      state.lastMatch = {
        week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
        hg: res.hg, ag: res.ag, played: false, role: 'injured', minutes: 0,
        reason: 'Sakatlık nedeniyle tribündeydin',
        note: recNote, events: goalEventsFromDetail(state, detail), detail
      };
      return;
    }

    // 1. Squad selection (decided before kick-off): Starting XI, bench (maybe 2nd-half sub) or unused
    let role = preRole && preRole !== 'injured' ? preRole : preselectPlayerRole(state, club, tactic);
    if (role === 'injured') role = 'bench';
    const plan = getPositionPlan(state, club, tactic);
    const mpos = plan.pos;
    const effOvr = plan.ovr;

    if (role === 'suspended') {
      p.suspension = Math.max(0, (p.suspension || 0) - 1);
      p.fatigue = clamp(p.fatigue - 9, 5, 95);
      p.sharpness = clamp((p.sharpness ?? 70) - 5, 20, 100);
      const detail = buildMatchDetail(state, res, { role: 'suspended' });
      attachUserPerformance(state, detail, null);
      pushSeasonLog(state, res, { role: 'suspended', min: 0, g: 0, a: 0, r: null });
      state.lastMatch = {
        week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
        hg: res.hg, ag: res.ag, played: false, role: 'suspended', minutes: 0,
        reason: 'Cezalıydın',
        note: p.suspension > 0 ? `Cezan sürüyor: ${p.suspension} maç daha yoksun.` : 'Cezan bitti, gelecek maçta seçilebilirsin.',
        events: goalEventsFromDetail(state, detail), detail
      };
      return;
    }

    if (role === 'squad_out') {
      p.fatigue = clamp(p.fatigue - 9, 5, 95);
      p.sharpness = clamp((p.sharpness ?? 70) - 7, 20, 100);
      p.morale = clamp(p.morale - (p.age <= 20 ? 2 : 4), 15, 99);
      if (p.benchPenalty > 0) p.benchPenalty = Math.max(0, p.benchPenalty - 0.5);
      p.seasonStats.squadOut = (p.seasonStats.squadOut || 0) + 1;
      p.squadOutStreak = (p.squadOutStreak || 0) + 1;
      const detail = buildMatchDetail(state, res, { role: 'squad_out' });
      attachUserPerformance(state, detail, null);
      pushSeasonLog(state, res, { role: 'squad_out', min: 0, g: 0, a: 0, r: null });
      const frozen = outOfPlansActive(state);
      state.lastMatch = {
        week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
        hg: res.hg, ag: res.ag, played: false, role: 'squad_out', minutes: 0,
        reason: 'Maç kadrosuna alınmadın',
        note: frozen
          ? `${club.manager.name}'in planlarında yoksun; maçı tribünden izledin.`
          : `${club.manager.name} mevkinde başka isimleri tercih etti, maç kadrosunda adın yoktu.`,
        events: goalEventsFromDetail(state, detail), detail
      };
      if (p.squadOutStreak === 4 && !frozen) {
        addFeed(state, {
          title: 'Kadroda Yer Bulamıyorsun',
          body: `Üst üste 4 maçtır maç kadrosunda değilsin. Menajerin: "Böyle devam ederse forma için kiralık ya da transfer düşünmemiz gerekecek."`,
          tone: 'warning'
        });
      }
      return;
    }

    if (role === 'bench') {
      p.squadOutStreak = 0;
      p.fatigue = clamp(p.fatigue - 7, 5, 95);
      p.sharpness = clamp((p.sharpness ?? 70) - 5, 20, 100);
      p.morale = clamp(p.morale - 2, 15, 99);
      if (p.benchPenalty > 0) p.benchPenalty = Math.max(0, p.benchPenalty - 0.5);
      p.seasonStats.benchApps++;
      const detail = buildMatchDetail(state, res, { role: 'bench', pos: mpos, ovr: effOvr });
      attachUserPerformance(state, detail, null);
      pushSeasonLog(state, res, { role: 'bench', min: 0, g: 0, a: 0, r: null });
      state.lastMatch = {
        week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
        hg: res.hg, ag: res.ag, played: false, role: 'bench', minutes: 0,
        reason: 'Yedek kulübesinde bekledin',
        note: `${club.manager.name} ısınmanı istedi ama oyuna almadı.`,
        events: goalEventsFromDetail(state, detail), detail
      };
      return;
    }

    // 2. Minutes window: when did you come on / go off?
    p.squadOutStreak = 0;
    let onMin = 0, offMin = null, offReason = null;
    if (role === 'sub') {
      const r = Math.random();
      onMin = r < 0.07 ? randInt(24, 44) : r < 0.30 ? 46 : r < 0.78 ? randInt(55, 75) : randInt(76, 86);
    } else {
      const offChance = clamp(0.16 + (p.fatigue - 50) * 0.006
        + ((mpos === 'ST' || mpos === 'W') ? 0.12 : mpos === 'CAM' ? 0.08 : mpos === 'GK' ? -0.4 : 0)
        + (p.age >= 32 ? 0.08 : 0) + ((p.sharpness ?? 70) < 55 ? 0.1 : 0), 0, 0.62);
      if (Math.random() < offChance) { offMin = randInt(58, 88); offReason = 'tactical'; }
    }
    const windowEnd = () => offMin ?? 90;

    // 3. Discipline (card minute must fall inside your minutes)
    const discMod = clamp(1.35 - (p.discipline ?? 74) * 0.006, 0.65, 1.35);
    const minF0 = (windowEnd() - onMin) / 90;
    let yellowMin = null, redMin = null;
    if (Math.random() < 0.13 * discMod * clamp(minF0 + 0.15, 0.3, 1)) yellowMin = randBetween(onMin + 2, windowEnd());
    if (Math.random() < 0.015 * discMod * clamp(minF0 + 0.15, 0.3, 1)) {
      redMin = randBetween(Math.max(onMin + 4, yellowMin ? yellowMin + 3 : 15), windowEnd());
      if (redMin > 90) redMin = null;
    }
    if (redMin !== null) {
      if (yellowMin && yellowMin > redMin) yellowMin = null;
      offMin = redMin; offReason = 'red';
    }

    // 4. In-match injury roll (based on post-match fatigue)
    const focus = D.TRAINING_FOCUSES.find(f => f.id === p.trainingFocus) || D.TRAINING_FOCUSES[0];
    const intensity = D.TRAINING_INTENSITIES.find(t => t.id === p.trainingIntensity) || D.TRAINING_INTENSITIES[1];
    const staffHelp = (state.life.staff.nutrition ? -2 : 0) + (state.life.staff.physio ? -2 : 0);
    const appFat = state.matchApproach === 'attack' ? 3 : state.matchApproach === 'control' ? -2 : 0;
    const projF = clamp((windowEnd() - onMin) / 90, 0.1, 1);
    const fatigueGain = Math.round((focus.fatigueDelta * 0.25 + 4 + appFat) * (0.35 + 0.65 * projF)) + intensity.fatigueMod + staffHelp;
    const projFatigue = clamp(p.fatigue + fatigueGain, 5, 96);
    let injChance = 0.014 * focus.injuryMod * intensity.injuryMod * p.traits.injuryProneness * (0.4 + 0.6 * projF);
    if (projFatigue > 68) injChance *= 2.0;
    if (projFatigue > 84) injChance *= 2.2;
    if (state.life.staff.physio) injChance *= 0.68;
    if (p.age >= 31) injChance *= 1.3;
    injChance *= injuryRiskFactor(state);
    let injOccurred = null, injuryMin = null;
    if (Math.random() < injChance) {
      injOccurred = rollInjury(state);
      injuryMin = randBetween(onMin + 3, Math.max(onMin + 3, windowEnd() - 1));
      if (injuryMin < windowEnd() && injuryMin <= 89) {
        offMin = injuryMin; offReason = 'injury';
        if (yellowMin && yellowMin > injuryMin) yellowMin = null;
        if (redMin && redMin > injuryMin) redMin = null;
      }
    }

    // 5. Build the full match: lineups, subs, cards, goals, chances, stats
    const mult = clamp(effOvr / Math.max(55, club.strength), 0.7, 1.35);
    const goalShare = mpos === 'ST' ? 0.44 : (mpos === 'W' || mpos === 'CAM') ? 0.28 : (mpos === 'CM' || mpos === 'CDM') ? 0.14 : mpos === 'GK' ? 0 : 0.07;
    const astShare = (mpos === 'CAM' || mpos === 'W') ? 0.36 : (mpos === 'CM' || mpos === 'FB') ? 0.22 : mpos === 'ST' ? 0.16 : 0.06;
    const detail = buildMatchDetail(state, res, {
      role, onMin, offMin, offReason, yellowMin, redMin, injuryMin, pos: mpos, ovr: effOvr,
      injuryName: injOccurred?.name, goalShare, astShare, mult
    });
    const userPl = detail.teams[detail.userSide].find(x => x.isUser);
    const pGoals = detail.userGoals;
    const pAssists = detail.userAssists;
    const minutes = Math.max(1, (userPl.off ?? 90) - userPl.on);
    const minF = minutes / 90;
    const yellow = userPl.y ? 1 : 0;
    const red = userPl.r ? 1 : 0;

    // 6. Match rating (short cameos stay close to 6.5)
    const winBonus = myGoals > oppGoals ? 0.45 : myGoals === oppGoals ? 0.1 : -0.35;
    const shockPen = p.justPromotedOrJumped ? -0.40 : 0;
    const sharpMod = ((p.sharpness ?? 70) - 75) * 0.006;
    const tacFitMod = ((p.tacticalFit ?? 68) - 75) * 0.004;
    const concededWhileOn = detail.events.filter(e => e.type === 'goal' && e.side !== detail.userSide && onPitchAt(userPl, e.min)).length;
    const cleanBonus = (mpos === 'GK' || mpos === 'CB' || mpos === 'FB') && concededWhileOn === 0 && minutes >= 60 ? (mpos === 'GK' ? 0.75 : 0.4) : 0;
    const contribBonus = pGoals * 0.75 + pAssists * 0.45 + cleanBonus;
    const levelMod = clamp((effOvr - opp.strength) * 0.025, -0.4, 0.3);
    // Out of position / the coach's role: unfamiliar spots and poor role fit cost a little
    const posMod = plan.natural ? 0 : -(20 - (plan.fam ?? 20)) * 0.02;
    const roleMod = plan.role ? clamp((plan.role.stars - 3) * 0.05, -0.1, 0.1) : 0;
    ensureTraits(p);
    const big = isBigMatch(state, res, club, opp);
    if (big) p.traitCounters.big++;
    const bigMod = big ? (p.traits.bigMatch - 65) * 0.012 : 0;
    const consF = clamp(1.25 - p.traits.consistency / 200, 0.78, 1.06);
    const adaptMod = -adaptPenalty(p) * 0.45;
    const raw = 6.35 + winBonus * (0.4 + 0.6 * minF) + contribBonus + sharpMod + tacFitMod + levelMod + posMod + roleMod + bigMod + adaptMod + shockPen - red * 1.3 + rand(-0.65, 0.65) * consF;
    const rating = clamp(Number((6.4 + (raw - 6.4) * clamp(minF + 0.25, 0.45, 1) + (pGoals + pAssists) * 0.25 * (1 - Math.min(1, minF))).toFixed(1)), 4.5, 9.8);

    const sheet = attachUserPerformance(state, detail, rating);
    const motm = !!detail.motm?.isUser && rating >= 7.5;

    // 7. Season & career sheets
    const st = p.seasonStats;
    st.apps++;
    if (role === 'start') st.starts++; else st.subApps++;
    st.minutes += minutes;
    applyMatchBonuses(state, true, pGoals, pAssists, concededWhileOn === 0 && minutes >= 60 && ['GK', 'CB', 'FB', 'CDM'].includes(mpos));
    st.posApps = st.posApps || {};
    st.posApps[mpos] = (st.posApps[mpos] || 0) + 1;
    if (!plan.natural) {
      p.posTrial = p.posTrial || {};
      p.posTrial[mpos] = (p.posTrial[mpos] || 0) * 0.85 + (rating - 6.8);
      if (st.posApps[mpos] === 1) {
        addFeed(state, {
          title: `Farklı Mevki: ${D.POSITIONS[mpos].name}`,
          body: `${plan.reason || `Hoca seni ${D.POSITIONS[mpos].name} mevkinde oynattı`}. Maç puanın ${rating}. ${rating >= 7 ? 'Bu performans hocanın aklında kalacak; burada yeniden şans bulabilirsin.' : 'Alışık olmadığın bir mevkide zorlandın.'}`,
          tone: rating >= 7 ? 'positive' : 'neutral'
        });
      }
    }
    growPositionFamiliarity(state, mpos, minutes);
    st.goals += pGoals;
    st.assists += pAssists;
    st.ratingSum += rating;
    st.ratingCount++;
    st.yellow += yellow;
    st.red += red;
    applyCardSuspension(state, yellow, red, !!(yellowMin !== null && redMin !== null && yellowMin < redMin));
    if (motm) st.motm++;
    st.shots += sheet.shots;
    st.shotsOnTarget += sheet.onTarget;
    st.xg = Number((st.xg + sheet.xg).toFixed(2));
    st.keyPasses += sheet.keyPasses;
    st.passes += sheet.passes;
    st.passesCompleted += sheet.passesCompleted;
    st.dribbles += sheet.dribbles;
    st.tackles += sheet.tackles;
    st.interceptions += sheet.interceptions;
    st.saves += sheet.saves;
    st.distance = Number((st.distance + sheet.distance).toFixed(1));
    if ((mpos === 'GK' || mpos === 'CB' || mpos === 'FB' || mpos === 'CDM') && concededWhileOn === 0 && minutes >= 60) st.cleanSheets++;
    pushSeasonLog(state, res, { role, pos: mpos, min: minutes, on: userPl.on, off: userPl.off, g: pGoals, a: pAssists, r: rating, y: yellow, rc: red, motm });

    p.careerTotals.apps++;
    p.careerTotals.minutes = (p.careerTotals.minutes || 0) + minutes;
    p.careerTotals.goals += pGoals;
    p.careerTotals.assists += pAssists;

    // U21 National Team call-ups for 16-21 age talents during international windows!
    if (p.age <= 21 && p.ovr >= 58 && state.week % 11 === 0 && Math.random() < 0.62) {
      p.careerTotals.u21Caps = (p.careerTotals.u21Caps || 0) + 1;
      const u21G = (mpos === 'ST' || mpos === 'W' || mpos === 'CAM') && Math.random() < 0.35 ? 1 : 0;
      p.careerTotals.u21Goals = (p.careerTotals.u21Goals || 0) + u21G;
      p.mediaRep = clamp((p.mediaRep || 50) + 2, 10, 99);
    }

    // 8. Weekly Fatigue, Form, Sharpness, Tactical Familiarity, Trust (scaled by minutes)
    const realGain = Math.round((focus.fatigueDelta * 0.25 + 4 + appFat) * (0.35 + 0.65 * minF)) + intensity.fatigueMod + staffHelp;
    p.fatigue = clamp(p.fatigue + realGain, 5, 96);
    p.sharpness = clamp((p.sharpness ?? 70) + Math.round(2 + 4 * minF), 20, 100);
    p.tacticalFit = clamp((p.tacticalFit ?? 68) + (role === 'start' ? 3 : 2), 25, 100);
    const impact = (0.5 + 0.5 * minF) * (p.newCoach && p.newCoach.weeks > 0 ? 1.7 : 1);
    p.form = clamp(Math.round(p.form + (rating - 6.6) * 4.2 * impact), 25, 98);
    p.trust = clamp(Math.round(p.trust + (rating - 6.55) * 3.0 * impact - red * 8 + (role === 'sub' && rating >= 7.3 ? 2 : 0)), 15, 99);
    p.fans = clamp(Math.round(p.fans + (rating - 6.6) * 2.4 * impact + pGoals * 1.6), 15, 99);
    p.mediaRep = clamp(Math.round((p.mediaRep ?? 52) + (motm ? 3 : rating >= 7.5 ? 1 : rating <= 5.7 ? -2 : 0)), 10, 99);
    if (role === 'sub') p.morale = clamp(p.morale - (minutes < 15 ? 1 : 0) + (pGoals ? 2 : 0), 15, 99);
    if (p.justPromotedOrJumped && st.apps >= 6) p.justPromotedOrJumped = false;

    if (injOccurred) applyInjury(state, injOccurred);

    // 9. Coach's reaction: poor run → dropped to the bench; hot streak → undisputed starter
    if (p.benchPenalty > 0) p.benchPenalty = Math.max(0, p.benchPenalty - (rating >= 7.0 ? 0.6 : 0.25));
    const last = recentPlayedRatings(p, 3);
    const poorRun = last.length >= 2 && last.slice(-2).every(r => r <= 6.2);
    const hotRun = last.length >= 3 && last.every(r => r >= 7.4);
    if (poorRun && role === 'start' && p.benchPenalty < 1) {
      p.benchPenalty = Math.max(p.benchPenalty, 1.2);
      p.trust = clamp(p.trust - 4, 15, 99);
      emitSignal(state, 'dropped', { ratings: last.slice(-2) });
    } else if (hotRun && !p.hotStreak) {
      p.hotStreak = true;
      p.trust = clamp(p.trust + 5, 15, 99);
      p.mediaRep = clamp((p.mediaRep ?? 52) + 2, 10, 99);
      emitSignal(state, 'hotStreak', { ratings: last.slice() });
    }
    if (red) emitSignal(state, 'redCard', { opp: opp.name });
    if (p.startBoost && p.startBoost.until < talkTick(state)) p.startBoost = null;
    if (p.hotStreak && last.length && last[last.length - 1] < 6.8) p.hotStreak = false;

    // Weekly attribute progression every 4 matches played
    if (st.apps % 4 === 0) evolvePlayerQuarterly(state);

    const roleText = role === 'start'
      ? (userPl.off !== null ? `İlk 11 · ${userPl.off}' ${offReason === 'red' ? 'kırmızı kart' : offReason === 'injury' ? 'sakatlanıp çıktı' : 'oyundan alındı'}` : 'İlk 11 · 90 dk')
      : `${userPl.on}' oyuna girdi${userPl.off !== null ? ` · ${userPl.off}' ${offReason === 'red' ? 'kırmızı kart' : 'çıktı'}` : ''}`;
    const posText = plan.natural ? '' : ` · ${D.POSITIONS[mpos].name} mevkinde`;

    state.lastMatch = {
      week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
      hg: res.hg, ag: res.ag, played: true, role, minutes, onMin: userPl.on, offMin: userPl.off, offReason,
      roleText: roleText + posText, playedPos: mpos, posReason: plan.natural ? null : plan.reason, rating, pGoals, pAssists, yellow, red, motm,
      injury: injOccurred ? `${injOccurred.name} (${injOccurred.weeks} hafta)` : null,
      events: goalEventsFromDetail(state, detail), detail
    };

    // Log notable matchdays (goals, MOTM, injury, red, subbed-in impact, or every 4th match) to feed
    if (pGoals >= 1 || motm || injOccurred || red || (role === 'sub' && pAssists) || st.apps % 4 === 1) {
      const hName = getClubMeta(res.homeId).name;
      const aName = getClubMeta(res.awayId).name;
      addFeed(state, {
        title: `${hName} ${res.hg}–${res.ag} ${aName} (${res.compName})`,
        body: `${roleText} · ${pGoals} gol · ${pAssists} asist · Maç Puanı: ${rating}${motm ? ' · MAÇIN ADAMI!' : ''}${injOccurred ? `\nSakatlandın: ${injOccurred.name} (${injOccurred.weeks} hafta yoksun).` : ''}`,
        tone: injOccurred || red ? 'negative' : motm || rating >= 7.6 ? 'positive' : 'neutral',
        deltas: [
          { label: `Puan ${rating}`, type: rating >= 7.2 ? 'pos' : rating <= 5.9 ? 'neg' : 'neu' },
          { label: `${minutes} dk`, type: 'neu' },
          ...(pGoals ? [{ label: `${pGoals} Gol`, type: 'pos' }] : []),
          ...(pAssists ? [{ label: `${pAssists} Asist`, type: 'pos' }] : [])
        ]
      });
    }
  }

  function processManagerMatchWeek(state, res, club, tactic) {
    const m = state.manager;
    const isHome = res.homeId === club.id;
    const myG = isHome ? res.hg : res.ag;
    const opG = isHome ? res.ag : res.hg;

    m.seasonRecord.p++; m.careerRecord.p++;
    if (myG > opG) { m.seasonRecord.w++; m.careerRecord.w++; }
    else if (myG === opG) { m.seasonRecord.d++; m.careerRecord.d++; }
    else { m.seasonRecord.l++; m.careerRecord.l++; }

    // Update squad weekly stats & morale
    const sorted = state.squad.slice().sort((a, b) => b.ovr - a.ovr);
    for (let i = 0; i < sorted.length; i++) {
      const pl = sorted[i];
      if (i < 13) {
        pl.apps++;
        pl.morale = clamp(pl.morale + (myG > opG ? 2 : myG < opG ? -2 : 0), 25, 98);
        pl.happiness = pl.morale >= 65 ? 'Mutlu' : 'Dengeli';
      } else if (Math.random() < 0.08) {
        pl.morale = clamp(pl.morale - 4, 20, 82);
        pl.happiness = 'Mutsuz (Yedek)';
      }
      if (pl.age <= 22 && pl.ovr < pl.potential && state.week % 10 === 0 && Math.random() < 0.35 + (m.attrs.youthDev - 55) * 0.01) {
        pl.ovr++;
      }
    }

    const trustDelta = myG > opG ? 2 : myG < opG ? -3 : 0;
    m.boardTrust = clamp(m.boardTrust + trustDelta, 5, 99);
    m.fans = clamp(m.fans + trustDelta, 5, 99);
    m.squadMorale = clamp(Math.round(state.squad.reduce((s, x) => s + x.morale, 0) / Math.max(1, state.squad.length)), 20, 98);
    if (m.teamFormBoost > 0) m.teamFormBoost = Math.max(0, m.teamFormBoost - 1);

    if (myG > opG && state.week % 6 === 0) {
      m.attrs.tactics = clamp(m.attrs.tactics + 1, 45, 96);
      m.rating = calcManagerRating(m.attrs);
    }

    const detail = buildMatchDetail(state, res, null);
    attachUserPerformance(state, detail, null);
    state.lastMatch = {
      week: state.week, compName: res.compName, homeId: res.homeId, awayId: res.awayId,
      hg: res.hg, ag: res.ag, played: true, isManager: true,
      resultText: myG > opG ? 'GALİBİYET' : myG === opG ? 'BERABERLİK' : 'MAĞLUBİYET',
      events: goalEventsFromDetail(state, detail), detail
    };

    if (myG >= 3 || opG >= 3 || state.week % 3 === 0) {
      addFeed(state, {
        title: `${getClubMeta(res.homeId).name} ${res.hg}–${res.ag} ${getClubMeta(res.awayId).name}`,
        body: `${res.compName} · Taktik: ${tactic.name} · Yönetim Güveni %${m.boardTrust}`,
        tone: myG > opG ? 'positive' : myG < opG ? 'negative' : 'neutral'
      });
    }
  }

  // Growth/decline now happens every week in weeklyDevelopment(); this only refreshes the market value.
  function evolvePlayerQuarterly(state) {
    const p = state.player;
    p.ovr = calcOvr(p.pos, p.attrs);
    const club = getCurrentClub(state);
    p.value = userMarketValue(state);
  }

  /* -------------------- PLAYER DEVELOPMENT (V6.5) --------------------
     Every one of the 36 FM attributes belongs to one of the 7 summary attributes that make up the OVR.
     Each week the player earns development points from an age curve (fast at 17–21, flat at 28–29,
     decline from 30 — pace/stamina first, experience keeps mental attributes rising until ~33),
     scaled by the gap to potential, minutes and match ratings, club training level, determination,
     training intensity and personal staff. Up to 3 attributes picked on the player card get a large share. */
  const FM_GROUP = {
    pace: 'pace', acceleration: 'pace', agility: 'pace',
    dribbling: 'dribbling', firstTouch: 'dribbling', technique: 'dribbling', flair: 'dribbling', balance: 'dribbling',
    passing: 'passing', vision: 'passing', crossing: 'passing', teamwork: 'passing',
    finishing: 'finishing', longShots: 'finishing', heading: 'finishing', offTheBall: 'finishing', composure: 'finishing',
    strength: 'physical', stamina: 'physical', jumping: 'physical', naturalFitness: 'physical',
    tackling: 'physical', marking: 'physical', aggression: 'physical', bravery: 'physical',
    freeKick: 'setPieces', penalty: 'setPieces', corners: 'setPieces', longThrows: 'setPieces',
    decisions: 'mental', anticipation: 'mental', concentration: 'mental', determination: 'mental',
    leadership: 'mental', positioning: 'mental', workRate: 'mental'
  };
  const GROUP_N = Object.values(FM_GROUP).reduce((o, g) => { o[g] = (o[g] || 0) + 1; return o; }, {});
  const FM_TO_SUM = 3.85;              // one FM point ≈ 3.85 summary points spread over its group
  const MAX_TRAIN_TARGETS = 3;
  const DECLINE_W = { pace: 1.6, acceleration: 1.6, agility: 1.3, stamina: 1.1, naturalFitness: 0.9, jumping: 1.0, balance: 0.8, strength: 0.45, dribbling: 0.4, flair: 0.3, technique: 0.12, firstTouch: 0.12, finishing: 0.2, workRate: 0.6, aggression: 0.3 };
  const EXPERIENCE_ATTRS = ['decisions', 'anticipation', 'positioning', 'composure', 'leadership', 'concentration', 'teamwork', 'vision'];

  // Expected OVR change over a full season for a regular starter (multiplier ≈ 1)
  function seasonalGrowthCurve(age) {
    if (age <= 17) return 6.0;
    return ({ 18: 5.5, 19: 5.0, 20: 4.5, 21: 4.0, 22: 3.2, 23: 2.5, 24: 1.8, 25: 1.3, 26: 0.9, 27: 0.6, 28: 0.3, 29: 0.1 })[age] ?? 0;
  }
  // FM points lost per season through ageing (spread mostly over pace & physical attributes)
  function seasonalDeclineFm(age) {
    if (age < 30) return 0;
    return ({ 30: 2.5, 31: 3.5, 32: 4.5, 33: 6, 34: 7.5, 35: 9 })[age] ?? 11;
  }
  // Attributes far above the player's overall level grow slower (a 13/20 player does not get 20 composure)
  function headroom(p, k, extra = 0) {
    const core = (p.ovr - 24) / 3.85;
    return clamp((core + 4.5 + extra - (p.fmAttrs[k] || 10)) / 4, 0.1, 1.2);
  }

  function ensureDev(p) {
    if (!p.fmAttrs) return;
    if (!Array.isArray(p.trainTargets)) p.trainTargets = [];
    if (!p.fmProg) p.fmProg = {};
    if (!p.sumProg) p.sumProg = {};
    if (!p.fmSeasonBase) p.fmSeasonBase = { ...p.fmAttrs };
    if (!p.devSeason) p.devSeason = { ovr: p.ovr, age: p.age };
    if (!Array.isArray(p.ovrHistory)) p.ovrHistory = [];
  }

  function toggleTrainingTarget(state, key) {
    const p = state.player;
    if (!p || !FM_GROUP[key]) return { error: 'Bu özellik çalışılamaz.' };
    ensurePlayerFM(state); ensureDev(p);
    const i = p.trainTargets.indexOf(key);
    if (i >= 0) p.trainTargets.splice(i, 1);
    else {
      if (p.trainTargets.length >= MAX_TRAIN_TARGETS) return { error: `En fazla ${MAX_TRAIN_TARGETS} özelliğe odaklanabilirsin. Önce birini çıkar.` };
      p.trainTargets.push(key);
    }
    saveToSlot(state);
    return { ok: true, targets: p.trainTargets.slice() };
  }

  function roleRelevance(p) {
    const w = D.POSITIONS[p.pos].weights;
    const role = (D.FM_ROLES[p.pos] || []).find(r => r.id === p.preferredRoleId) || (D.FM_ROLES[p.pos] || [])[0];
    const key = new Set(role ? role.key : []), pref = new Set(role ? role.pref : []);
    // The role the coach actually plays you in shapes you too (where you play every week)
    const cr = p.coachRole && (D.FM_ROLES[p.coachRole.pos] || []).find(r => r.id === p.coachRole.id);
    const cKey = new Set(cr && cr.id !== (role && role.id) ? cr.key : []);
    const rel = {};
    for (const k in FM_GROUP) rel[k] = (w[FM_GROUP[k]] || 0.05) * (key.has(k) ? 1.6 : pref.has(k) ? 1.25 : 0.7) * (cKey.has(k) ? 1.3 : 1);
    return rel;
  }
  const ovrYield = (p, k) => (D.POSITIONS[p.pos].weights[FM_GROUP[k]] || 0) * FM_TO_SUM / GROUP_N[FM_GROUP[k]];
  const normalize = o => { const t = Object.values(o).reduce((a, b) => a + b, 0) || 1; const r = {}; for (const k in o) r[k] = o[k] / t; return r; };

  // Apply fractional FM progress; returns list of attributes that moved this week
  function applyFmProgress(p, alloc, pts, capOvr) {
    const moved = [];
    for (const k in alloc) {
      if (!alloc[k]) continue;
      const cur = p.fmAttrs[k] || 10;
      let add = pts * alloc[k];
      if (add > 0 && cur >= 18) add *= 0.5;
      if (add > 0 && cur >= 20) add = 0;
      if (add < 0 && cur <= 4) add = 0;
      p.fmProg[k] = (p.fmProg[k] || 0) + add;
      const g = FM_GROUP[k];
      while (p.fmProg[k] >= 1 && p.fmAttrs[k] < 20) {
        // summary side first, so the potential ceiling can stop it
        const before = p.attrs[g];
        p.sumProg[g] = (p.sumProg[g] || 0) + FM_TO_SUM / GROUP_N[g];
        let blocked = false;
        while (p.sumProg[g] >= 1) {
          p.attrs[g] = Math.min(96, p.attrs[g] + 1); p.sumProg[g] -= 1;
          if (capOvr && calcOvr(p.pos, p.attrs) > capOvr) { p.attrs[g] -= 1; p.sumProg[g] = 0.99; blocked = true; break; }
        }
        if (blocked && p.attrs[g] === before) { p.fmProg[k] = 0.99; break; }
        p.fmAttrs[k] += 1; p.fmProg[k] -= 1; moved.push({ k, d: 1 });
      }
      while (p.fmProg[k] <= -1 && p.fmAttrs[k] > 1) {
        p.fmAttrs[k] -= 1; p.fmProg[k] += 1; moved.push({ k, d: -1 });
        p.sumProg[g] = (p.sumProg[g] || 0) - FM_TO_SUM / GROUP_N[g];
        while (p.sumProg[g] <= -1) { p.attrs[g] = Math.max(35, p.attrs[g] - 1); p.sumProg[g] += 1; }
      }
    }
    return moved;
  }

  function weeklyDevelopment(state, matchRes) {
    const p = state.player;
    if (!p) return;
    ensurePlayerFM(state); ensureDev(p);
    const lm = matchRes && state.lastMatch && state.lastMatch.week === state.week ? state.lastMatch : null;
    const injured = (lm && lm.role === 'injured') || (!lm && p.injuryWeeksLeft > 0);
    let weekF;
    if (injured) weekF = 0;
    else if (lm && lm.played && lm.minutes > 0) weekF = 0.75 + 0.35 * Math.min(1, lm.minutes / 90) + clamp(((lm.rating || 6.6) - 6.6) * 0.25, -0.3, 0.4);
    else if (lm && lm.role === 'squad_out') weekF = 0.55; // not even in the matchday squad
    else if (lm) weekF = 0.62;                       // in the squad but did not play
    else weekF = 0.85;                               // training week without a match
    const club = getCurrentClub(state);
    const clubF = 0.88 + clamp((club.strength - 55) * 0.008, 0, 0.27);
    const detF = (1 + ((p.fmAttrs.determination || 10) - 10) * 0.025) * (1 + ((p.traits?.professionalism ?? 65) - 65) * 0.004);
    const intensity = D.TRAINING_INTENSITIES.find(t => t.id === p.trainingIntensity) || D.TRAINING_INTENSITIES[1];
    const staffF = (state.life.staff.fitness ? 1.08 : 1) * (state.life.staff.nutrition ? 1.04 : 1);
    const rel = roleRelevance(p);
    const targets = (p.trainTargets || []).filter(k => FM_GROUP[k]);
    const focus = D.TRAINING_FOCUSES.find(f => f.id === p.trainingFocus);
    const ovr0 = calcOvr(p.pos, p.attrs);
    const cap = p.hiddenPotential || 99;

    // --- growth ---
    const gap = cap - ovr0;
    if (gap > 0 && weekF > 0) {
      const seasonal = Math.min(seasonalGrowthCurve(p.age), gap * 0.6 + 0.4);
      const dOvr = seasonal / 44 * weekF * clubF * detF * intensity.growthMod * staffF;
      const def = normalize(Object.fromEntries(Object.keys(rel).map(k => [k, rel[k] * headroom(p, k)])));
      const y0 = Object.keys(def).reduce((a, k) => a + def[k] * ovrYield(p, k), 0) || 0.05;
      const pts = dOvr / y0;
      let alloc = def;
      if (targets.length) {
        alloc = {}; for (const k in def) alloc[k] = def[k] * 0.55;
        targets.forEach(k => { alloc[k] = (alloc[k] || 0) + 0.45 / targets.length * Math.min(1, headroom(p, k, 3)); });
      } else if (focus && focus.id !== 'balanced' && focus.id !== 'recovery') {
        const fk = Object.keys(FM_GROUP).filter(k => focus.attrs.includes(FM_GROUP[k]));
        const sub = normalize(Object.fromEntries(fk.map(k => [k, rel[k]])));
        alloc = {}; for (const k in def) alloc[k] = def[k] * 0.7 + (sub[k] || 0) * 0.3;
      }
      applyFmProgress(p, alloc, pts, cap);
    }
    // --- experience: mental sharpening from playing at a higher level of understanding (23–33) ---
    if (p.age >= 23 && p.age <= 33 && weekF > 0 && calcOvr(p.pos, p.attrs) < cap + 1) {
      const exp = 1.3 / 44 * Math.min(1.2, weekF);
      const alloc = normalize(Object.fromEntries(EXPERIENCE_ATTRS.map(k => [k, (rel[k] + 0.02) * headroom(p, k)])));
      applyFmProgress(p, alloc, exp, cap + 1);
    }
    // --- ageing ---
    const decFm = seasonalDeclineFm(p.age);
    if (decFm > 0) {
      const nf = p.fmAttrs.naturalFitness || 10;
      const decF = (state.life.staff.physio ? 0.78 : 1) * (state.life.staff.fitness ? 0.88 : 1) * clamp(1 - (nf - 10) * 0.03, 0.75, 1.25)
        * (p.trainingFocus === 'recovery' ? 0.88 : 1);
      const raw = {};
      for (const k in FM_GROUP) {
        if (FM_GROUP[k] === 'mental') continue;
        const base = (DECLINE_W[k] || 0.12) * (targets.includes(k) ? 0.4 : 1);
        raw[k] = base * clamp(((p.fmAttrs[k] || 10) - 4) / 8, 0.05, 1.3);   // low attributes have little left to lose
      }
      applyFmProgress(p, normalize(raw), -decFm * decF / 44, null);
    }
    p.ovr = calcOvr(p.pos, p.attrs);
  }

  // Season snapshot used by the player card (+/- since season start) and the development history
  function closeDevSeason(state) {
    const p = state.player;
    if (!p || !p.fmAttrs) return;
    ensureDev(p);
    p.ovrHistory.push({ season: getSeasonLabel(state), age: p.age, from: p.devSeason.ovr, to: p.ovr, club: getCurrentClub(state).short || getCurrentClub(state).name });
    if (p.ovrHistory.length > 25) p.ovrHistory.shift();
    p.valueHistory = p.valueHistory || [];
    const ss = p.seasonStats || {};
    p.valueHistory.push({ season: getSeasonLabel(state), age: p.age, ovr: p.ovr, value: Math.round(p.value || 0), apps: ss.apps || 0, goals: ss.goals || 0, assists: ss.assists || 0, rating: ss.ratingCount ? Number((ss.ratingSum / ss.ratingCount).toFixed(2)) : 0, club: getCurrentClub(state).short || getCurrentClub(state).name });
    if (p.valueHistory.length > 30) p.valueHistory.shift();
    if (p.traits && !(p.traitsKnown || {}).professionalism) revealTrait(state, 'professionalism', 'İlk tam sezonunun ardından antrenman, beslenme ve dinlenme verilerin değerlendirildi.');
  }
  function openDevSeason(p) {
    if (!p || !p.fmAttrs) return;
    p.fmSeasonBase = { ...p.fmAttrs };
    p.devSeason = { ovr: p.ovr, age: p.age };
  }

  function applyInjury(state, injuryObj) {
    const p = state.player;
    if (injuryObj.weeks >= 3) emitSignal(state, 'injured', { name: injuryObj.name, weeks: injuryObj.weeks });
    p.injuryWeeksLeft = Math.max(p.injuryWeeksLeft, injuryObj.weeks);
    p.injuryName = injuryObj.name;
    p.seasonStats.injuryWeeks += injuryObj.weeks;
    const part = injuryPart(injuryObj.name);
    p.injuryTotal = Math.max(p.injuryWeeksLeft, injuryObj.weeks);
    p.injuryPart = part;
    p.injuryHistory.unshift({
      season: getSeasonLabel(state),
      name: injuryObj.name,
      weeks: injuryObj.weeks,
      part, recur: !!injuryObj.recur,
      club: getCurrentClub(state).name
    });
    if (p.injuryHistory.length > 30) p.injuryHistory.length = 30;
    if (injuryObj.recur) addFeed(state, { title: `Sakatlık Nüksetti: ${part}`, body: `${part} bölgendeki eski sakatlık tekrarladı (${injuryObj.name}, ${injuryObj.weeks} hafta). Sağlık ekibi bu bölgeye özel önleyici program hazırlıyor.`, tone: 'negative' });
    // Severe knee injuries leave a mark on explosiveness for good
    if (p.fmAttrs && (injuryObj.severity === 'severe' || (injuryObj.severity === 'serious' && Math.random() < 0.4))) {
      const hit = injuryObj.severity === 'severe' ? (p.age >= 28 ? 2 : 1) : 1;
      for (const k of injuryObj.severity === 'severe' ? ['pace', 'acceleration', 'agility'] : ['acceleration']) p.fmAttrs[k] = clamp((p.fmAttrs[k] || 10) - hit, 2, 20);
      addFeed(state, { title: 'Kalıcı İz', body: `${injuryObj.name} patlayıcılığında kalıcı iz bıraktı: ${injuryObj.severity === 'severe' ? 'Hız, Hızlanma ve Çeviklik' : 'Hızlanma'} ${hit} puan düştü.`, tone: 'negative' });
    }
    if (injuryObj.ovrHit > 0) {
      p.attrs.pace = clamp(p.attrs.pace - injuryObj.ovrHit, 38, 95);
      p.attrs.physical = clamp(p.attrs.physical - Math.ceil(injuryObj.ovrHit / 2), 38, 95);
      p.ovr = calcOvr(p.pos, p.attrs);
    }
  }

  function changeClubManager(state, clubId) {
    const dyn = state.world.clubs[clubId];
    const meta = getClubMeta(clubId);
    const oldName = dyn.m.name;
    const newTac = pick(D.TACTICS.filter(t => t.id !== dyn.m.tacticId));
    dyn.m = {
      name: randomPersonName(meta.country),
      tacticId: newTac.id,
      personality: pick(['Disiplinli', 'Gençlere Güvenen', 'Sonuç Odaklı', 'Hücumcu', 'Katı Taktisyen'])
    };
    dyn.mc = state.season;
    if (clubId === state.clubId) emitSignal(state, 'newCoach', { oldName, name: dyn.m.name, tactic: newTac.name });
    if (state.mode === 'player' && clubId === state.clubId) {
      reshuffleCoachFavourites(state);
      state.player.newCoach = { weeks: 6, name: dyn.m.name, trust0: null };
      const fits = newTac.favoredPos.includes(state.player.pos);
      state.player.trust = clamp(fits ? 58 : 42, 20, 85);
      state.player.tacticalFit = clamp((state.player.tacticalFit ?? 68) - 15, 25, 100);
      addFeed(state, {
        title: `Hoca Değişikliği: ${dyn.m.name} Görevde!`,
        body: `${meta.name}, ${oldName} ile yollarını ayırdı ve ${dyn.m.name} (${newTac.name}) ile anlaştı. ${fits ? 'Mevkin yeni sisteme uyumlu!' : 'Yeni diziliş senin asıl mevkini zorluyor.'}`,
        tone: fits ? 'warning' : 'negative'
      });
    }
  }

  /* -------------------- TABLES & STANDINGS -------------------- */
  function getSortedTable(state, countryCode, tier, groupIdx = 0) {
    const league = state.world.leagues[countryCode]?.[tier];
    if (!league) return [];
    const gs = leagueGroups(league);
    return (gs[groupIdx] || gs[0]).clubIds
      .map(id => {
        const c = getClub(state, id);
        return { ...c.table, club: c, gd: c.table.gf - c.table.ga };
      })
      .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.club.name.localeCompare(b.club.name, 'tr'));
  }

  function getClubLeagueRank(state, clubId) {
    const c = getClub(state, clubId);
    if (!c) return 1;
    const rows = getSortedTable(state, c.country, c.tier, c.group);
    return rows.findIndex(r => r.clubId === clubId) + 1;
  }

  function getUserLeagueRank(state) {
    return getClubLeagueRank(state, state.clubId);
  }

  /* -------------------- END OF SEASON, TOURNAMENTS & PROMOTION/RELEGATION -------------------- */
  function finalizeSeason(state) {
    const club = getCurrentClub(state);
    const rank = getUserLeagueRank(state);
    const league = state.world.leagues[club.country][club.tier];
    const sLabel = getSeasonLabel(state);

    // Decide every promotion / relegation (incl. play-offs) from the final tables right now
    state.world.pendingMoves = computeSeasonMoves(state);
    const myMoves = state.world.pendingMoves[club.country] || [];
    const wentUp = myMoves.some(mv => mv.up.includes(club.id));
    const wentDown = myMoves.some(mv => mv.down.includes(club.id));
    const viaPlayoff = myMoves.some(mv => (mv.playoffWinners || []).includes(club.id));
    for (const mv of myMoves) {
      if (!mv.playoffWinners || !mv.playoffWinners.length) continue;
      addFeed(state, {
        title: `${mv.lowerName} Play-Off Sonuçlandı`,
        body: `${mv.playoffWinners.map(id => getClubMeta(id).name).join(', ')} play-off'u kazanarak ${mv.upperName}'e yükseldi. Doğrudan çıkanlar: ${mv.up.filter(id => !mv.playoffWinners.includes(id)).map(id => getClubMeta(id).name).join(', ') || '—'}.`,
        tone: mv.playoffWinners.includes(club.id) ? 'milestone' : 'neutral'
      });
    }

    const notes = [];
    if (rank === 1) {
      notes.push('ŞAMPİYON');
      state.trophies.push({ name: `${groupLabel(league, club.group)} Şampiyonluğu`, season: sLabel, club: club.name, type: 'league' });
      state.reputation = clamp(state.reputation + (club.tier === 1 ? 12 : 7), 10, 99);
      if (state.mode === 'player') seasonEndContractBonuses(state, true);
    }
    if (wentUp) {
      notes.push(viaPlayoff ? 'Play-Off ile Terfi' : 'Üst Lige Terfi');
      state.reputation = clamp(state.reputation + 5, 10, 99);
    } else if (wentDown) {
      notes.push('Küme Düştü');
      state.reputation = clamp(state.reputation - 5, 10, 99);
    }

    // Remember final top-flight standings & cup winners for next season's European places
    state.world.lastStandings = {};
    for (const cCode of Object.keys(state.world.leagues)) {
      if (state.world.leagues[cCode][1]) state.world.lastStandings[cCode] = getSortedTable(state, cCode, 1, 0).map(r => r.clubId);
    }
    state.world.lastCupWinners = {};
    for (const [cCode, br] of Object.entries(state.competitions.cups || {})) {
      if (br?.champion?.id) state.world.lastCupWinners[cCode] = br.champion.id;
    }

    const natCup = state.competitions.cups[club.country];
    if (natCup?.champion?.id === club.id) {
      notes.push(`${natCup.name} Şampiyonu`);
      state.trophies.push({ name: natCup.name, season: sLabel, club: club.name, type: 'cup' });
      state.reputation = clamp(state.reputation + 8, 10, 99);
    }

    for (const key of ['ucl', 'uel', 'uecl']) {
      const comp = state.competitions.europe?.[key];
      if (comp?.champion?.id === club.id) {
        notes.push(`${comp.name} Şampiyonu`);
        state.trophies.push({ name: comp.name, season: sLabel, club: club.name, type: 'euro' });
        state.reputation = clamp(state.reputation + (key === 'ucl' ? 18 : 12), 10, 99);
      }
    }

    // Season awards of the user's league (real race between every player of the league / group)
    const seasonAwards = seasonAwardsFromLeaders(getLeagueLeaders(state, 10));
    if (seasonAwards && (seasonAwards.topScorer || seasonAwards.xi.length)) {
      seasonAwards.season = sLabel;
      if (!state.seasonAwardsHistory) state.seasonAwardsHistory = [];
      state.seasonAwardsHistory.unshift(seasonAwards);
      if (state.seasonAwardsHistory.length > 12) state.seasonAwardsHistory.length = 12;
      const fmt = (x, tail) => x ? `${x.name} (${x.club}${tail ? ', ' + tail(x) : ''})` : '—';
      const mine = seasonAwards.xi.filter(x => x.clubId === club.id).map(x => x.name);
      addFeed(state, {
        title: `${seasonAwards.league} Sezon Ödülleri`,
        body: `Gol Kralı: ${fmt(seasonAwards.topScorer, x => x.goals + ' gol')}. Asist Kralı: ${fmt(seasonAwards.topAssist, x => x.assists + ' asist')}. Sezonun Oyuncusu: ${fmt(seasonAwards.playerOfSeason, x => 'ort. ' + x.avg)}. Altın Eldiven: ${fmt(seasonAwards.goldenGlove, x => x.cs + ' maç gol yemeden')}.${mine.length ? ` Sezonun 11'inde ${club.name} kulübünden: ${mine.join(', ')}.` : ''}`,
        tone: 'milestone'
      });
    }

    if (state.mode === 'player') {
      const st = state.player.seasonStats;
      const avgR = st.ratingCount ? Number((st.ratingSum / st.ratingCount).toFixed(2)) : 6.5;
      const lgName = seasonAwards?.league || league.name;
      const give = (name, note, rep) => {
        state.awards.push({ name, season: sLabel, club: club.name });
        notes.push(note);
        state.reputation = clamp(state.reputation + rep, 10, 99);
      };
      if (seasonAwards) {
        if (seasonAwards.topScorer?.isUser) give(`${lgName} Gol Kralı (${seasonAwards.topScorer.goals} gol)`, 'Gol Kralı', 6);
        if (seasonAwards.topAssist?.isUser) give(`${lgName} Asist Kralı (${seasonAwards.topAssist.assists} asist)`, 'Asist Kralı', 4);
        if (seasonAwards.playerOfSeason?.isUser) give(`${lgName} Sezonun Oyuncusu`, 'Sezonun Oyuncusu', 7);
        if (seasonAwards.goldenGlove?.isUser) give(`${lgName} Altın Eldiven (${seasonAwards.goldenGlove.cs} maç gol yemeden)`, 'Altın Eldiven', 4);
        if (seasonAwards.xi.some(x => x.isUser)) give(`${lgName} Sezonun 11'i`, "Sezonun 11'i", 4);
      } else {
        if (st.goals >= 18) give(`${league.name} Gol Kralı (${st.goals} gol)`, 'Gol Kralı', 6);
        if (avgR >= 7.5 && st.apps >= 16) give(`${league.name} Yılın Oyuncusu`, 'Yılın Oyuncusu', 7);
      }
      state.careerLog.push({
        season: sLabel, mode: 'player', club: club.name, league: league.name,
        rank, ovr: state.player.ovr, apps: st.apps, starts: st.starts || 0, minutes: st.minutes || 0, goals: st.goals, assists: st.assists,
        avgRating: avgR, notes: notes.join(' · ') || `${rank}. sıra`
      });
    } else {
      const rec = state.manager.seasonRecord;
      if (rank === 1 || (club.finance <= 3 && rank <= 3)) {
        state.awards.push({ name: `${league.name} Yılın Hocası`, season: sLabel, club: club.name });
        notes.push('Yılın Hocası');
      }
      state.careerLog.push({
        season: sLabel, mode: 'manager', club: club.name, league: league.name,
        rank, ovr: state.manager.rating, apps: rec.p, goals: `${rec.w}G-${rec.d}B-${rec.l}M`,
        assists: club.table.pts, avgRating: `${rank}.`, notes: notes.join(' · ') || `${rank}. sıra`
      });
    }

    // The rest of the football world: Ballon d'Or / Golden Shoe races
    try { runWorldAwards(state); } catch (e) { console.warn('world awards', e); }

    // Annual Finance Settlement
    const grossSalary = state.mode === 'player' ? state.player.salary : state.manager.salary;
    const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const agentCut = state.mode === 'player' ? Math.round(grossSalary * agent.commission) : 0;
    let staffCost = 0;
    for (const st of D.PERSONAL_STAFF) if (state.life.staff[st.id]) staffCost += st.annualCost;
    const relCost = D.RELATIONSHIP_STAGES[state.life.relationshipIdx]?.annualCost || 0;
    const baseLiving = Math.round(Math.min(90000, Math.max(7500, grossSalary * 0.14)));

    let shareDividend = 0;
    for (const [cid, pct] of Object.entries(state.manager.clubShares || {})) {
      const sc = getClub(state, cid);
      if (sc) shareDividend += Math.round(pct * (sc.tier === 1 ? 26000 : sc.tier === 2 ? 9000 : 3000));
    }

    const totalIncome = grossSalary + state.finance.passiveIncome + shareDividend + (state.finance.sponsorBonusPending || 0);
    const totalExpense = agentCut + staffCost + relCost + baseLiving;
    const netDelta = totalIncome - totalExpense;
    state.finance.cash += netDelta;
    state.finance.sponsorBonusPending = 0;

    addFeed(state, {
      title: `Sezon Sonu Özeti (${sLabel}) & Yıllık Finans`,
      body: `${club.name} sezonu ${league.name}'de ${rank}. sırada bitirdi.${notes.length ? ' Öne çıkanlar: ' + notes.join(', ') + '.' : ''}\nYıllık Gelir: ${formatEuroFull(totalIncome)} · Giderler: ${formatEuroFull(totalExpense)} → Net: ${netDelta >= 0 ? '+' : ''}${formatEuroFull(netDelta)}.`,
      tone: rank <= 3 || notes.includes('ŞAMPİYON') ? 'milestone' : 'neutral',
      deltas: [{ label: `Net ${netDelta >= 0 ? '+' : ''}${formatEuro(netDelta)}`, type: netDelta >= 0 ? 'pos' : 'neg' }]
    });
  }

  /* -------------------- NATIONAL TEAM WINDOWS (V6.8): Sep / Oct / Nov / Mar -------------------- */
  const INTL_WINDOWS = { 9: 'Eylül', 13: 'Ekim', 17: 'Kasım', 31: 'Mart' };
  function natThreshold(nat) { return nat.ovr >= 84 ? 76 : nat.ovr >= 81 ? 73 : nat.ovr >= 78 ? 70 : nat.ovr >= 75 ? 67 : 64; }

  function intlCompetitionLabel(state, nat, idx) {
    const endYear = state.season + 1;
    const autumn = state.week < 23;
    const tY = endYear % 2 === 0 ? endYear : endYear + 1;
    const big = tY % 4 === 2 ? 'Dünya Kupası' : nat.conf === 'UEFA' ? 'Avrupa Şampiyonası' : nat.conf === 'CONMEBOL' ? 'Copa América' : nat.conf === 'AFC' ? 'Asya Kupası' : nat.conf === 'CAF' ? 'Afrika Uluslar Kupası' : 'Kıta Kupası';
    if (idx === 1 && Math.random() < 0.3) return 'Hazırlık Maçı';
    if (endYear % 2 === 1 && autumn) return nat.conf === 'UEFA' ? 'UEFA Uluslar Ligi' : 'Hazırlık Maçı';
    return `${big} ${tY} Elemeleri`;
  }

  function runIntlWindow(state) {
    const p = state.player;
    if (state.mode !== 'player' || !p || state.retired) return;
    const month = INTL_WINDOWS[state.week];
    if (!month) return;
    const nat = D.BIRTH_NATIONS[state.nationality] || D.BIRTH_NATIONS.TR;
    p.intl = p.intl || { streak: 0, missed: 0, log: [] };
    if (p.intlRetired) return;
    const thr = natThreshold(nat);
    const club = getCurrentClub(state);
    const share = getMinutesShare(state);
    const coeff = D.COUNTRIES[club.country]?.uefaCoeff || 0.95;
    const caps = p.careerTotals.intlCaps || 0;
    let prob = 0.45 + (p.ovr - thr) * 0.11 + (p.form - 60) * 0.008 + (share - 0.55) * 0.7
      + (club.tier === 1 ? (coeff - 1) * 0.25 : -0.12 * (club.tier - 1)) + (caps >= 10 ? 0.08 : 0) + (p.intl.streak >= 3 ? 0.08 : 0);
    if (share < 0.25 && (p.seasonStats.apps + p.seasonStats.benchApps + (p.seasonStats.squadOut || 0)) >= 4) prob *= 0.3;
    if (p.age <= 20) prob -= 0.08;
    prob = clamp(prob, 0, 0.97);
    const called = Math.random() < prob;
    if (p.injuryWeeksLeft > 0 || (p.suspension || 0) > 0) {
      if (called) addFeed(state, { title: `${nat.flag} Milli Takım: Sakatlık Engeli`, body: `${month} milli arasında kadroya alınacaktın ama sakatlığın nedeniyle davet edilmedin.`, tone: 'neutral' });
      p.intl.streak = 0;
      return;
    }
    if (!called) {
      p.intl.missed++;
      if (p.intl.streak >= 2) {
        const why = share < 0.35 ? 'kulübünde yeterli süre bulamaman' : p.form < 55 ? 'düşük formun' : 'mevkindeki rekabet';
        addFeed(state, { title: `${nat.flag} Milli Takım Kadrosuna Alınmadın`, body: `Milli takım teknik direktörü ${month} arası için açıkladığı kadroda sana yer vermedi. Gerekçe: ${why}.`, tone: 'negative' });
      }
      p.intl.streak = 0;
      if (p.natCaptain && p.intl.missed >= 3) { p.natCaptain = false; addFeed(state, { title: 'Milli Takım Kaptanlığı Devredildi', body: 'Uzun süredir kadroda olmadığın için milli takımın kaptanlık bandı başka bir isme verildi.', tone: 'neutral' }); }
      return;
    }
    p.intl.missed = 0;
    p.intl.streak++;
    const lines = [];
    let gTot = 0, played = 0;
    for (let i = 0; i < 2; i++) {
      const comp = intlCompetitionLabel(state, nat, i);
      const pool = D.NATIONAL_TEAMS.filter(t => t.code !== nat.code && (comp === 'Hazırlık Maçı' ? true : t.conf === nat.conf));
      const opp = pick(pool.length ? pool : D.NATIONAL_TEAMS.filter(t => t.code !== nat.code));
      const startP = clamp(0.3 + (p.ovr - thr) * 0.1 + (caps >= 15 ? 0.15 : 0) + (p.natCaptain ? 0.3 : 0), 0.05, 0.96);
      const role = Math.random() < startP ? 'start' : Math.random() < 0.55 ? 'sub' : 'bench';
      const diff = (nat.ovr - opp.ovr) + (role !== 'bench' ? clamp((p.ovr - nat.ovr) * 0.15, -1, 2) : 0);
      const gf = poissonSample(clamp(1.3 + diff * 0.09, 0.2, 3.5));
      const ga = poissonSample(clamp(1.1 - diff * 0.08, 0.15, 3.2));
      let g = 0, mins = 0;
      if (role !== 'bench') {
        mins = role === 'start' ? randInt(62, 90) : randInt(10, 30);
        const gShare = ({ ST: 0.4, W: 0.25, CAM: 0.25, CM: 0.12, CDM: 0.06 })[p.pos] || 0.04;
        for (let k = 0; k < gf; k++) if (Math.random() < gShare * (mins / 90)) g++;
        played++;
        gTot += g;
        p.careerTotals.intlCaps = (p.careerTotals.intlCaps || 0) + 1;
        p.careerTotals.intlGoals = (p.careerTotals.intlGoals || 0) + g;
        p.fatigue = clamp(p.fatigue + (role === 'start' ? 5 : 2), 5, 96);
        if ((p.careerTotals.intlCaps || 0) === 1) {
          addFeed(state, { title: `${nat.flag} A MİLLİ TAKIMDA İLK MAÇ!`, body: `${opp.flag} ${opp.name} karşısında (${comp}) A Milli Takım formasıyla ilk kez sahaya çıktın${g ? ` ve ${g} gol attın!` : '.'} Hayalin gerçek oldu.`, tone: 'milestone' });
          p.mediaRep = clamp((p.mediaRep || 50) + 4, 10, 99);
        }
        if (Math.random() < 0.012 * (mins / 90)) {
          const inj = pick(D.INJURIES.filter(x => x.severity !== 'severe'));
          applyInjury(state, inj);
          lines.push(`Milli maçta sakatlandın: ${inj.name}`);
        }
      }
      const res = gf > ga ? 'G' : gf === ga ? 'B' : 'M';
      p.intl.log.unshift({ season: getSeasonLabel(state), month, comp, opp: opp.name, flag: opp.flag, sc: `${gf}-${ga}`, res, role, g, mins });
      lines.push(`${comp}: ${nat.name} ${gf}-${ga} ${opp.flag} ${opp.name} — ${role === 'start' ? `ilk 11 (${mins} dk)` : role === 'sub' ? `oyuna girdin (${mins} dk)` : 'kulübede kaldın'}${g ? `, ${g} gol` : ''}`);
    }
    if (p.intl.log.length > 40) p.intl.log.length = 40;
    // Captain's armband for senior regulars
    const capsNow = p.careerTotals.intlCaps || 0;
    if (!p.natCaptain && capsNow >= 30 && p.age >= 26 && p.ovr >= thr + 5 && Math.random() < 0.18) {
      p.natCaptain = true;
      lines.push('Milli takım teknik direktörü sana kaptanlık bandını verdi!');
    }
    p.isNationalRegular = p.intl.streak >= 3;
    addFeed(state, {
      title: `${nat.flag} Milli Ara (${month}): ${played} maç${gTot ? `, ${gTot} gol` : ''}`,
      body: lines.join('\n') + `\nToplam: ${capsNow} milli maç, ${p.careerTotals.intlGoals || 0} gol${p.natCaptain ? ' · Kaptan' : ''}.`,
      tone: gTot ? 'positive' : 'neutral'
    });
  }

  function setInternationalRetirement(state, on) {
    const p = state.player;
    if (!p || state.mode !== 'player') return { error: 'Sadece oyuncu modunda.' };
    if (on) {
      if (p.age < 28) return { error: 'Milli takımı bırakmak için en az 28 yaşında olmalısın.' };
      if (!(p.careerTotals.intlCaps > 0)) return { error: 'Henüz milli formayı giymedin.' };
      p.intlRetired = true; p.natCaptain = false; p.isNationalRegular = false;
      addFeed(state, { title: 'Milli Takıma Veda', body: `${p.careerTotals.intlCaps} maç ve ${p.careerTotals.intlGoals || 0} golün ardından milli takım kariyerini noktaladın. Artık milli aralarda kulübünde dinleneceksin.`, tone: 'milestone' });
    } else {
      if (!p.intlRetired) return { error: 'Zaten milli takıma açıksın.' };
      p.intlRetired = false;
      addFeed(state, { title: 'Milli Takıma Dönüş Kapısı', body: 'Milli takım kararından döndün: teknik direktör seni yeniden değerlendirecek.', tone: 'neutral' });
    }
    saveToSlot(state);
    return { ok: true };
  }

  function runInternationalTournament(state, year) {
    const isWorldCup = (year - 2026) % 4 === 0;
    const userNat = D.BIRTH_NATIONS[state.nationality] || D.BIRTH_NATIONS.TR;
    const confNames = {
      UEFA: `UEFA EURO ${year}`,
      CONMEBOL: `Copa América ${year}`,
      CAF: `Afrika Uluslar Kupası ${year}`,
      AFC: `AFC Asya Kupası ${year}`,
      CONCACAF: `CONCACAF Gold Cup ${year}`,
      OFC: `Okyanusya Uluslar Kupası ${year}`
    };
    const tourneyName = isWorldCup ? `FIFA Dünya Kupası ${year}` : (confNames[userNat.conf] || `Kıta Kupası ${year}`);
    // Call-up first: a star player slightly helps their nation qualify
    let calledUp = false;
    let userBonus = 0;
    if (state.mode === 'player') {
      const threshold = natThreshold(userNat);
      const regularBonus = state.player.isNationalRegular ? 2 : 0;
      calledUp = !state.player.intlRetired && state.player.ovr + regularBonus >= threshold && !state.player.nationalPenalty && state.player.form >= 46;
      if (calledUp) {
        state.player.isNationalRegular = true;
        userBonus = clamp((state.player.ovr - 73) * 0.15, -1, 2.5);
      }
      state.player.nationalPenalty = false;
    }

    // Qualification = strength + a little luck (qualifiers), not a random draw
    const qScore = t => t.ovr + gaussRand() * 1.6 + (calledUp && t.code === userNat.code ? 1.2 : 0);
    const ranked = list => list.map(t => ({ t, q: qScore(t) })).sort((x, y) => y.q - x.q).map(x => x.t);
    const isEuro = !isWorldCup && userNat.conf === 'UEFA';
    let field;
    if (isWorldCup) {
      // 32 nations, 8 groups (UEFA 13 · CONMEBOL 6 · CAF 5 · AFC 5 · CONCACAF 3)
      const quota = { UEFA: 13, CONMEBOL: 6, CAF: 5, AFC: 5, CONCACAF: 3 };
      field = [];
      for (const [conf, n] of Object.entries(quota)) field.push(...ranked(D.NATIONAL_TEAMS.filter(t => t.conf === conf)).slice(0, n));
    } else if (isEuro) {
      field = ranked(D.NATIONAL_TEAMS.filter(t => t.conf === 'UEFA')).slice(0, 24); // 24 nations, 6 groups
    } else {
      const host = D.NATIONAL_TEAMS.filter(t => t.conf === userNat.conf);
      field = ranked(host).slice(0, 16);
      if (field.length < 16) {
        // Invited guests (as in Copa América / Gold Cup) come from nearby confederations and are mid-level sides,
        // never stronger than the hosts' median team
        const GUESTS = { CONMEBOL: ['CONCACAF', 'AFC'], CONCACAF: ['AFC', 'CAF'], CAF: ['AFC', 'UEFA'], AFC: ['OFC', 'CAF'], OFC: ['AFC', 'CAF'] };
        const hs = host.map(t => t.ovr).sort((x, y) => x - y);
        const cap = hs.length ? hs[Math.floor((hs.length - 1) / 2)] : 76;
        const cand = (GUESTS[userNat.conf] || ['UEFA']).flatMap(c => ranked(D.NATIONAL_TEAMS.filter(t => t.conf === c)));
        const fill = cand.filter(t => t.ovr <= cap).concat(cand.filter(t => t.ovr > cap).sort((x, y) => x.ovr - y.ovr));
        for (const g of fill) {
          if (field.length >= 16) break;
          if (!field.includes(g)) field.push(g);
        }
      }
    }
    const userQualified = field.some(t => t.code === userNat.code);
    if (!userQualified) calledUp = false;

    // Tournament form is drawn once per nation: the "golden generation" summer or the one that flops
    // (invited guests at a continental cup play far from home: small penalty)
    const isGuest = t => !isWorldCup && t.conf !== userNat.conf;
    const mkRef = t => ({ id: t.code, name: `${t.flag} ${t.name}`, short: t.code, c1: t.c1, c2: t.c2, style: 'shield', ovr: t.ovr, conf: t.conf, f: t.ovr + gaussRand() * 2.2 - (isGuest(t) ? 2 : 0) });
    const potsDraw = (list, nGroups) => {
      const byS = list.slice().sort((x, y) => y.ovr - x.ovr);
      const groups = Array.from({ length: nGroups }, () => []);
      for (let pot = 0; pot * nGroups < byS.length; pot++) {
        shuffle(byS.slice(pot * nGroups, pot * nGroups + nGroups)).forEach((t, i) => groups[i].push(t));
      }
      return groups;
    };
    const uCode = calledUp ? userNat.code : null;
    let refs, groupStage = null;
    if (field.length > 16) {
      const nG = field.length / 4;
      const letters = 'ABCDEFGH';
      const drawn = potsDraw(field.map(mkRef), nG);
      groupStage = drawn.map((teams, gi) => {
        const rows = teams.map(t => ({ t, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, tb: Math.random() }));
        const res = [];
        for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
          const m = { a: teams[i], b: teams[j] };
          simIntlMatch(m, uCode, userBonus);
          if (m.penNote) { m.penNote = ''; m.winner = null; } // group games can end level
          const A = rows[i], B = rows[j];
          A.p++; B.p++; A.gf += m.sa; A.ga += m.sb; B.gf += m.sb; B.ga += m.sa;
          if (m.sa > m.sb) { A.w++; B.l++; A.pts += 3; } else if (m.sb > m.sa) { B.w++; A.l++; B.pts += 3; } else { A.d++; B.d++; A.pts++; B.pts++; }
          res.push({ a: m.a.id, b: m.b.id, sa: m.sa, sb: m.sb });
        }
        rows.sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || y.tb - x.tb);
        return { name: `${letters[gi]} Grubu`, rows, res };
      });
      const W = groupStage.map(g => g.rows[0].t), R = groupStage.map(g => g.rows[1].t);
      const gOf = id => groupStage.findIndex(g => g.rows.some(r => r.t.id === id));
      let pairs;
      if (nG === 8) {
        // Classic World Cup crossover: A1–B2, C1–D2 … B1–A2, D1–C2 …
        pairs = [[0, 1], [2, 3], [4, 5], [6, 7], [1, 0], [3, 2], [5, 4], [7, 6]].map(([w, r]) => [W[w], R[r]]);
      } else {
        // EURO: 6 winners + 6 runners-up + 4 best third-placed teams
        const thirds = groupStage.map(g => g.rows[2]).sort((x, y) => y.pts - x.pts || (y.gf - y.ga) - (x.gf - x.ga) || y.gf - x.gf || y.tb - x.tb).slice(0, 4).map(r => r.t);
        const strong = W.slice(0, 6).concat(R.slice(0, 2)), weak = thirds.concat(R.slice(2, 6));
        for (let tries = 0; tries < 50; tries++) {
          const wk = shuffle(weak);
          if (strong.every((s0, i) => gOf(s0.id) !== gOf(wk[i].id))) { pairs = strong.map((s0, i) => [s0, wk[i]]); break; }
        }
        if (!pairs) pairs = strong.map((s0, i) => [s0, weak[i]]);
        // spread group winners over both halves of the bracket
        pairs = [0, 4, 1, 5, 2, 6, 3, 7].map(i => pairs[i]);
      }
      refs = pairs.flat();
      for (const g of groupStage) for (const r of g.rows) r.t = { id: r.t.id, name: r.t.name, short: r.t.short, c1: r.t.c1, c2: r.t.c2, style: 'shield', ovr: r.t.ovr };
      groupStage.forEach(g => g.rows.forEach(r => delete r.tb));
    } else {
      // 16-team cups: seeded straight knockout so the favourites can't all meet in the first round
      const SEED_ORDER = [1, 16, 8, 9, 5, 12, 4, 13, 6, 11, 3, 14, 7, 10, 2, 15];
      const byS = field.map(mkRef).sort((x, y) => y.ovr - x.ovr);
      const seededList = [];
      for (let pot = 0; pot < 4; pot++) seededList.push(...shuffle(byS.slice(pot * 4, pot * 4 + 4)));
      refs = SEED_ORDER.map(sd => seededList[sd - 1]).filter(Boolean);
    }
    const bracket = createKnockoutBracket(tourneyName, refs);
    bracket.intl = true;
    if (groupStage) bracket.groups = groupStage;

    for (let r = 0; r < 4; r++) advanceBracketRound(bracket, r, calledUp ? userNat.code : null, userBonus);

    if (calledUp) {
      let rounds = 0;
      for (const rd of bracket.rounds) if (rd.matches.some(m => m.a.id === userNat.code || m.b.id === userNat.code)) rounds++;
      const games = rounds + (bracket.groups ? 3 : 0);
      const caps = games + 2; // + 2 warm-up friendlies
      const goals = state.player.pos === 'ST' ? randInt(0, Math.max(1, Math.ceil(games * 0.6))) : (state.player.pos === 'W' || state.player.pos === 'CAM') ? randInt(0, Math.max(1, Math.ceil(games * 0.35))) : randInt(0, 1);
      const myStage = rounds === 0 ? 'grup aşamasında elendiniz'
        : bracket.champion?.id === userNat.code ? 'ŞAMPİYON oldunuz'
        : ['Son 16\'da elendiniz', 'çeyrek finalde elendiniz', 'yarı finalde elendiniz', 'finalde kaybettiniz'][rounds - 1];
      state.player.careerTotals.intlCaps += caps;
      state.player.careerTotals.intlGoals += goals;
      const won = bracket.champion?.id === userNat.code;
      if (won) {
        state.trophies.push({ name: tourneyName, season: `${year}`, club: userNat.name, type: 'intl' });
        state.reputation = clamp(state.reputation + 16, 10, 99);
      }
      addFeed(state, {
        title: `${tourneyName} — Milli Takım Raporu!`,
        body: `${userNat.flag} ${userNat.name} kadrosuna davet edildin ve ${myStage}. ${caps} maç (2 hazırlık dahil), ${goals} gol. Şampiyon: ${bracket.champion.name}.${won ? ' TARİHİ ZAFER!' : ''}`,
        tone: won ? 'milestone' : 'positive'
      });
    } else {
      addFeed(state, {
        title: `${tourneyName} Tamamlandı`,
        body: `Turnuvayı ${bracket.champion.name} kazandı (finalde ${bracket.rounds[3].matches[0] ? [bracket.rounds[3].matches[0].a, bracket.rounds[3].matches[0].b].find(t => t.id !== bracket.champion.id)?.name : '—'} yenildi).${!userQualified ? ` ${userNat.flag} ${userNat.name} elemelerde kalıp turnuvaya katılamadı.` : state.mode === 'player' ? ` (${userNat.name} kadrosuna girmek için daha yüksek OVR ve form gerekiyor.)` : ''}`,
        tone: 'neutral'
      });
    }
    state.competitions.intl = { name: tourneyName, year, calledUp, natCode: userNat.code, bracket };
  }

  function resolvePlayerContractAndLoan(state) {
    const p = state.player;
    const club = getCurrentClub(state);

    // 0. Bosman pre-contract signed in January → free move now
    if (p.preContract) {
      const pc = p.preContract;
      p.preContract = null;
      if (getClub(state, pc.clubId)) {
        pc.id = uid('off'); pc.walkedAway = false;
        state.offers = [pc];
        acceptOffer(state, pc.id, true);
        addFeed(state, { title: `Bedelsiz transfer: ${pc.clubName}`, body: `Ön sözleşmen yürürlüğe girdi: ${club.name}'dan ayrıldın ve ${pc.clubName} ile ${pc.contractYears} yıllık sözleşmen başladı.`, tone: 'milestone' });
        return;
      }
    }

    // 1. Loan spell ends → buy option or back to the parent club
    if (p.loan && p.loan.season <= state.season) {
      const loan = p.loan;
      const st = p.seasonStats;
      const avg = st.ratingCount ? st.ratingSum / st.ratingCount : 6.5;
      const parent = getClub(state, loan.parentClubId);
      const buy = loan.buyOptionFee > 0 && avg >= 7.2 && st.apps >= 12 && Math.random() < 0.65;
      p.loan = null;
      if (buy || !parent) {
        p.contractYears = 3;
        p.contractFresh = true;
        addFeed(state, {
          title: `Opsiyon Kullanıldı: ${club.name}`,
          body: `${club.name}, kiralık sezonundaki performansından (Ort. ${avg.toFixed(2)}) etkilendi ve ${formatEuroFull(loan.buyOptionFee)} bonservisle seni kalıcı olarak aldı. 3 yıllık sözleşme imzaladın.`,
          tone: 'milestone'
        });
      } else {
        state.clubId = parent.id;
        p.salary = loan.parentSalary;
        p.contractYears = loan.parentContractYears;
        p.trust = clamp(Math.round(52 + (avg - 6.8) * 18), 35, 80);
        state.squad = buildRealClubSquad(parent);
        addFeed(state, {
          title: `↩️ Kiralık Dönüşü: ${parent.name}`,
          body: `${club.name}'daki kiralık sezonun bitti (${st.apps} maç, ${st.goals} gol, Ort. ${avg.toFixed(2)}). ${parent.name}'a geri döndün; ${parent.manager.name} sana ${avg >= 7.1 ? 'şans vermeye hazır' : 'kendini yeniden kanıtlaman gerektiğini söyledi'}.`,
          tone: avg >= 7.1 ? 'positive' : 'neutral'
        });
      }
      return;
    }

    // 2. Contract running out and not renewed → free agent
    if (!p.contractFresh && p.contractYears <= 1) {
      const pending = (state.offers || []).filter(o => !o.walkedAway && o.type === 'transfer');
      if (pending.length) {
        const best = pending.slice().sort((a, b) => (getClub(state, b.clubId)?.strength || 0) - (getClub(state, a.clubId)?.strength || 0))[0];
        best.transferFee = 0;
        acceptOffer(state, best.id, true);
        addFeed(state, {
          title: `Serbest Transfer: ${best.clubName}`,
          body: `${club.name} ile sözleşmen bitti ve yenilemedin. Masadaki en iyi teklifi veren ${best.clubName} ile bonservissiz anlaştın.`,
          tone: 'milestone'
        });
        p.contractFresh = true;
      } else if (p.trust >= 38 && (p.age < 35 || (p.ovr >= club.strength - 4 && Math.random() < (p.age >= 38 ? 0.3 : p.age >= 36 ? 0.55 : 0.8)))) {
        p.contractYears = 2; // decremented to 1 below → one more season
        p.salary = Math.round(p.salary * 0.9 / 500) * 500;
        addFeed(state, {
          title: `Sözleşme Uzatıldı (Kısa Dönem): ${club.name}`,
          body: `Sözleşmen bitiyordu ve başka teklif yoktu. ${club.name} seni %10 düşük maaşla 1 yıllık yeni sözleşmeyle kadroda tuttu.`,
          tone: 'neutral'
        });
      } else if (p.age >= 35) {
        finalizeRetirement(state, 'no_club');
        return;
      } else {
        // Released: a lower domestic club picks you up
        const cands = Object.keys(state.world.clubs).filter(id => {
          const d = state.world.clubs[id];
          return id !== club.id && getClubMeta(id).country === club.country && d.t >= club.tier - 1;
        }).sort((x, y) => Math.abs(state.world.clubs[x].s - p.ovr) - Math.abs(state.world.clubs[y].s - p.ovr));
        const tgtId = cands.length ? pick(cands.slice(0, 4)) : null;
        if (tgtId) {
          const tgt = getClub(state, tgtId);
          state.clubId = tgtId;
          p.salary = estimateAnnualSalary(p.ovr, tgt.tier, tgt.country);
          p.contractYears = 2; p.contractFresh = true;
          p.trust = 58; p.isCaptain = false;
          state.squad = buildRealClubSquad(tgt);
          addFeed(state, {
            title: `Serbest Kaldın → ${tgt.name}`,
            body: `${club.name} hoca güveni düşük olduğu için sözleşmeni yenilemedi. Serbest oyuncu olarak ${tgt.name} (${tgt.leagueName}) ile 2 yıllık anlaştın.`,
            tone: 'negative'
          });
        }
      }
    }
  }

  function startNextSeason(state) {
    if (state.mode === 'manager' && state.sacked) {
      if (state.offers.length > 0) acceptOffer(state, state.offers[0].id, true);
      else {
        // Sacked with no offers: a lower-division club at home gives you a new start
        const cc = getCurrentClub(state).country;
        const home = Object.keys(state.world.clubs).filter(id => getClubMeta(id).country === cc && state.world.clubs[id].t >= 2 && id !== state.clubId);
        const rescue = pick(home.length ? home : Object.keys(state.world.clubs).filter(id => state.world.clubs[id].t >= 3));
        state.clubId = rescue;
        state.squad = buildRealClubSquad(getCurrentClub(state));
        state.sacked = false;
        state.manager.boardTrust = 60;
      }
    }

    if (state.mode === 'player') closeDevSeason(state);
    if (state.mode === 'player') resolvePlayerContractAndLoan(state);
    if (state.retired) return;

    applySeasonStrengthDrift(state);
    const tierBefore = getCurrentClub(state).tier;
    processPromotionsAndRelegations(state);
    if (state.mode === 'player') applyRelegationClause(state, tierBefore);

    state.season += 1;
    state.week = 1;
    state.phase = 'summer_open';
    state.fixtureMode = 'spread';
    state.lastMatch = null;
    state.activeEvent = null;
    // Summer window stays open until week 4: unanswered transfer offers stay on the table
    state.offers = state.mode === 'player'
      ? (state.offers || []).filter(o => !o.walkedAway && o.type !== 'renewal' && o.clubId !== state.clubId)
      : [];

    if (state.mode === 'player') {
      const p = state.player;
      p.age += 1;
      if (p.contractFresh) p.contractFresh = false;
      else p.contractYears = Math.max(0, p.contractYears - 1);
      if (p.contractYears === 0) p.contractYears = 1;
      p.fatigue = clamp(p.fatigue - 28, 8, 50);
      p.injuryWeeksLeft = 0;
      p.injuryName = '';
      checkPositionConversion(state);
      p.seasonStats = newSeasonStats();
      p.hotStreak = false;
      p.benchPenalty = 0;
      // Ageing is handled week by week in weeklyDevelopment(); a new season starts a new development sheet
      p.ovr = calcOvr(p.pos, p.attrs);
      openDevSeason(p);
      const cc = getCurrentClub(state);
      p.value = userMarketValue(state);
      evolveSquadSeason(state);
    } else {
      state.manager.age += 1;
      if (state.manager.contractFresh) state.manager.contractFresh = false;
      else state.manager.contractYears = Math.max(1, state.manager.contractYears - 1);
      state.manager.seasonRecord = { p: 0, w: 0, d: 0, l: 0 };
      state.manager.cupBoost = false;
      state.manager.pendingBids = [];
      state.squad.forEach(pl => {
        pl.age++; pl.apps = 0; pl.goals = 0; pl.assists = 0; pl.marketInquired = false;
        if (pl.age >= 32 && Math.random() < 0.5) pl.ovr = Math.max(50, pl.ovr - 1);
        pl.contractYears = Math.max(1, pl.contractYears - 1);
      });
      state.squad = state.squad.filter(pl => pl.age < 38);
      const club = getCurrentClub(state);
      while (state.squad.length < 20) {
        const pos = pick(Object.keys(D.POSITIONS));
        state.squad.push({
          id: uid('pl'), name: randomPersonName(club.country), nat: club.country, pos,
          age: randInt(17, 19), ovr: clamp(club.strength - randInt(5, 9), 50, 74),
          potential: clamp(club.strength + randInt(2, 10), 62, 91), key1: 58, key2: 58,
          morale: 78, happiness: 'Altyapı', salary: 18000, value: 90000, contractYears: 3,
          isCaptain: false, isCloseAlly: false, isListed: false, marketInquired: false, goals: 0, assists: 0, apps: 0
        });
      }
      state.world.clubs[club.id].b = Math.max(club.budget, Math.round(club.finance * (club.tier === 1 ? 2800000 : club.tier === 2 ? 480000 : 90000)));
      state.scoutList = generateScoutList(state);
    }

    initSeasonCompetitions(state);
  }

  // How many clubs go up / down from this league (per table/group) — matches computeSeasonMoves
  function upTotalOf(L) { return leagueGroups(L).length * (L.promote || 0) + (L.playoff?.spots || 0); }
  function downTotalOf(L) { return leagueGroups(L).length * (L.relegate || 0); }
  function getSwapCounts(state, cCode, tier) {
    const tiers = Object.keys(state.world.leagues[cCode]).map(Number).sort((a, b) => a - b);
    const i = tiers.indexOf(tier);
    const L = state.world.leagues[cCode][tier];
    const above = i > 0 ? state.world.leagues[cCode][tiers[i - 1]] : null;
    const below = i < tiers.length - 1 ? state.world.leagues[cCode][tiers[i + 1]] : null;
    const nG = leagueGroups(L).length;
    return {
      up: above ? Math.min(L.promote || 0, downTotalOf(above)) : 0,
      down: below ? Math.min(L.relegate || 0, Math.ceil(upTotalOf(below) / nG)) : 0,
      playoff: above && L.playoff && downTotalOf(above) > nG * (L.promote || 0) ? { ...L.playoff } : null
    };
  }

  // Knock-out play-off: seeds meet best-vs-worst, home advantage to the better seed
  function playoffTie(state, a, b) {
    const sa = state.world.clubs[a].s, sb = state.world.clubs[b].s;
    const pA = 1 / (1 + Math.exp(-((sa - sb) + 1.2) / 4));
    return Math.random() < pA ? a : b;
  }
  function knockDown(state, seeds, target) {
    let arr = seeds.slice();
    while (arr.length > target) {
      const next = [];
      const nGames = Math.min(Math.floor(arr.length / 2), arr.length - target);
      const byes = arr.length - nGames * 2;
      for (let k = 0; k < byes; k++) next.push(arr[k]);
      const rest = arr.slice(byes);
      for (let k = 0; k < nGames; k++) next.push(playoffTie(state, rest[k], rest[rest.length - 1 - k]));
      arr = next;
    }
    return arr;
  }

  // All promotions / relegations of every country for the season that just ended
  function computeSeasonMoves(state) {
    const out = {};
    const rankKey = (cCode, tier, gi) => getSortedTable(state, cCode, tier, gi).map((r, idx) => ({ id: r.clubId, rank: idx + 1, pts: r.pts, n: 0 }));
    for (const cCode of Object.keys(state.world.leagues)) {
      const tiers = Object.keys(state.world.leagues[cCode]).map(Number).sort((a, b) => a - b);
      out[cCode] = [];
      for (let i = 0; i < tiers.length - 1; i++) {
        const upper = state.world.leagues[cCode][tiers[i]];
        const lower = state.world.leagues[cCode][tiers[i + 1]];
        const n = Math.min(downTotalOf(upper), upTotalOf(lower));
        if (n <= 0) continue;
        // Relegation candidates: bottom of each upper table, worst first
        let down = [];
        leagueGroups(upper).forEach((g, gi) => {
          const rows = rankKey(cCode, upper.tier, gi);
          down.push(...rows.slice(Math.max(0, rows.length - (upper.relegate || 0))).map(r => ({ ...r, rel: r.rank - rows.length })));
        });
        down.sort((x, y) => y.rel - x.rel || x.pts - y.pts);
        down = down.slice(0, n);
        // Promotion: direct places of each lower table, then play-off winners
        const direct = [];
        const poSeeds = [];
        leagueGroups(lower).forEach((g, gi) => {
          const rows = rankKey(cCode, lower.tier, gi);
          direct.push(...rows.slice(0, lower.promote || 0));
          if (lower.playoff) poSeeds.push(rows.filter(r => r.rank >= lower.playoff.from && r.rank <= lower.playoff.to).map(r => r.id));
        });
        direct.sort((x, y) => x.rank - y.rank || y.pts - x.pts);
        let up = direct.slice(0, n).map(r => r.id);
        let playoffWinners = [];
        const need = n - up.length;
        if (need > 0 && poSeeds.length) {
          const groupWinners = poSeeds.map(seeds => knockDown(state, seeds, 1)[0]).filter(Boolean);
          playoffWinners = need >= groupWinners.length ? groupWinners : knockDown(state, groupWinners, need);
          up = up.concat(playoffWinners);
        }
        const m = Math.min(up.length, down.length);
        out[cCode].push({
          upperTier: upper.tier, lowerTier: lower.tier, upperName: upper.name, lowerName: lower.name,
          up: up.slice(0, m), down: down.slice(0, m).map(r => r.id), playoffWinners: playoffWinners.filter(id => up.slice(0, m).includes(id))
        });
      }
    }
    return out;
  }

  // Between seasons clubs develop: rich & successful clubs improve, others regress to their league's level
  // Between seasons: every club drifts around its OWN stature (b0, its historic level), not the league median,
  // so the giants stay giants (Bayern, PSG, Galatasaray…) while results, money and luck still move things a little.
  // The stature itself slowly follows sustained success or decline.
  function applySeasonStrengthDrift(state) {
    for (const cCode of Object.keys(state.world.leagues)) {
      for (const tier of Object.keys(state.world.leagues[cCode])) for (const [gi, grp] of leagueGroups(state.world.leagues[cCode][tier]).entries()) {
        const ids = grp.clubIds;
        const table = getSortedTable(state, cCode, Number(tier), gi).map(r => r.clubId);
        const third = ids.length / 3;
        // luck + results + money move the pecking order (zero-sum within the league, so no inflation)…
        const other = ids.map(id => {
          const dyn = state.world.clubs[id];
          const pos = table.indexOf(id);
          const result = pos < 0 ? 0 : pos < third ? 0.4 : pos >= ids.length - third ? -0.4 : 0;
          return rand(-1.4, 1.4) + result + ((dyn.f || 2) - 3) * 0.12;
        });
        const mean = other.reduce((a, x) => a + x, 0) / Math.max(1, other.length);
        ids.forEach((id, i) => {
          if (state.mode === 'manager' && id === state.clubId) return; // your squad decides your strength
          const dyn = state.world.clubs[id];
          if (dyn.b0 === undefined) dyn.b0 = getClubMeta(id).baseStrength ?? dyn.s;
          // …while every club is pulled back towards its own stature
          const drift = (dyn.b0 - dyn.s) * 0.35 + other[i] - mean;
          dyn.s = clamp(Math.round(dyn.s + drift), 48, 92);
          dyn.b0 = clamp(dyn.b0 + (dyn.s - dyn.b0) * 0.1, 45, 92);
        });
      }
    }
  }

  function processPromotionsAndRelegations(state) {
    const moves = state.world.pendingMoves || computeSeasonMoves(state);
    state.world.pendingMoves = null;
    for (const cCode of Object.keys(state.world.leagues)) {
      const leagues = state.world.leagues[cCode];
      const list = moves[cCode] || [];
      const movers = new Set(list.flatMap(mv => mv.up.concat(mv.down)));
      // Work on stable group arrays (single-table leagues get one temporary group)
      const gsMap = new Map();
      const groupsOf = L => {
        if (!gsMap.has(L)) gsMap.set(L, L.groups && L.groups.length ? L.groups : [{ name: '', clubIds: L.clubIds.slice() }]);
        return gsMap.get(L);
      };
      // 1) take every mover out of its current table / group
      for (const L of Object.values(leagues)) {
        for (const g of groupsOf(L)) g.clubIds = g.clubIds.filter(id => !movers.has(id));
      }
      // 2) drop them into their new league, filling the smallest group first
      const place = (L, id) => {
        const gs = groupsOf(L);
        let gi = 0;
        gs.forEach((g, k) => { if (g.clubIds.length < gs[gi].clubIds.length) gi = k; });
        gs[gi].clubIds.push(id);
      };
      for (const mv of list) {
        const upper = leagues[mv.upperTier], lower = leagues[mv.lowerTier];
        mv.up.forEach(id => { place(upper, id); updateClubTier(state, id, upper.tier, upper.name, true); });
        mv.down.forEach(id => { place(lower, id); updateClubTier(state, id, lower.tier, lower.name, false); });
      }
      // 3) reshuffle fixtures and sync group membership / league names
      for (const L of Object.values(leagues)) {
        const gs = groupsOf(L);
        gs.forEach((g, gi) => {
          g.clubIds = shuffle(g.clubIds);
          g.clubIds.forEach(id => { const d = state.world.clubs[id]; d.t = L.tier; d.g = gi; d.ln = groupLabel(L, gi); });
        });
        L.clubIds = gs.flatMap(g => g.clubIds);
      }
    }
  }

  function updateClubTier(state, clubId, newTier, newLeagueName, promoted) {
    const dyn = state.world.clubs[clubId];
    dyn.t = newTier;
    dyn.ln = newLeagueName;
    if (promoted) {
      dyn.s = clamp(dyn.s + 1, 54, 92);
      dyn.f = clamp(dyn.f + 1, 1, 5);
      if (clubId === state.clubId && state.mode === 'player') state.player.justPromotedOrJumped = true;
    } else {
      dyn.s = clamp(dyn.s - 1, 52, 92);
    }
  }

  /* -------------------- EVENTS -------------------- */
  function maybeTriggerEvent(state, probability = 0.75) {
    if (state.activeEvent || Math.random() > probability) return;
    const club = getCurrentClub(state);
    const contextState = { ...state, currentClub: club };
    const eligible = D.EVENTS.filter(ev => {
      if (ev.mode !== 'both' && ev.mode !== state.mode) return false;
      if (state.seenEvents[ev.id] && state.season - state.seenEvents[ev.id] < 2) return false;
      try { return ev.condition(contextState); } catch { return false; }
    });
    if (!eligible.length) return;
    const chosen = eligible.find(e => e.id === 'upper_league_shock') || pick(eligible);
    state.seenEvents[chosen.id] = state.season;
    state.activeEvent = {
      id: chosen.id, category: chosen.category, title: chosen.title,
      text: chosen.text(contextState),
      choices: chosen.choices.map((ch, idx) => ({
        idx, label: ch.label, desc: ch.desc, risk: ch.risk || 'safe', hint: ch.hint || '', minCash: ch.minCash || 0
      }))
    };
  }

  function resolveEventChoice(state, choiceIdx) {
    if (!state.activeEvent) return null;
    const evDef = D.EVENTS.find(e => e.id === state.activeEvent.id);
    if (!evDef) { state.activeEvent = null; return null; }
    const ch = evDef.choices[choiceIdx];
    if (!ch) return null;
    if (ch.minCash && state.finance.cash < ch.minCash) return { error: `En az ${formatEuroFull(ch.minCash)} nakit gerekli.` };

    let outcome = ch.effect;
    let isWin = true;
    if (ch.gamble) {
      let chance = ch.gamble.chance ?? 0.55;
      if (ch.gamble.useStat && state.mode === 'manager') {
        chance = clamp(0.32 + ((state.manager.attrs[ch.gamble.useStat] || 60) - 50) * 0.014, 0.25, 0.88);
      } else if (state.mode === 'player') {
        chance = clamp(chance + (state.player.attrs.mental - 62) * 0.004 + (state.life.staff.mentalCoach ? 0.06 : 0), 0.18, 0.90);
      }
      isWin = Math.random() < chance;
      outcome = isWin ? ch.gamble.win : ch.gamble.lose;
    }

    const deltas = applyOutcome(state, outcome || {});
    addFeed(state, {
      title: state.activeEvent.title,
      body: outcome?.log || 'Kararın sonuçları kulüp gündemine yansıdı.',
      tone: ch.gamble ? (isWin ? 'positive' : 'negative') : 'neutral',
      deltas
    });
    state.activeEvent = null;
    saveToSlot(state);
    return { ok: true, outcome, deltas };
  }

  // Questions off (default): an old "KARAR ANI" left in a save is settled with the safest option,
  // so nothing blocks the week button or shows up as a question.
  function settleActiveEventQuietly(state) {
    if (!state || !state.activeEvent || (state.settings && state.settings.talkQuestions)) return;
    try {
      const evDef = D.EVENTS.find(e => e.id === state.activeEvent.id);
      if (!evDef) { state.activeEvent = null; return; }
      const ok = ch => !ch.minCash || (state.finance && state.finance.cash >= ch.minCash);
      let idx = evDef.choices.findIndex(ch => ch.risk === 'safe' && !ch.gamble && ok(ch));
      if (idx < 0) idx = evDef.choices.findIndex(ch => !ch.gamble && ok(ch));
      if (idx < 0) idx = evDef.choices.findIndex(ok);
      const res = idx >= 0 ? resolveEventChoice(state, idx) : null;
      if (!res || res.error) state.activeEvent = null;
    } catch (e) { state.activeEvent = null; }
  }

  function applyOutcome(state, eff) {
    const deltas = [];
    const club = getCurrentClub(state);
    if (eff.cash) { state.finance.cash += eff.cash; deltas.push({ label: `${eff.cash >= 0 ? '+' : ''}${formatEuro(eff.cash)}`, type: eff.cash >= 0 ? 'pos' : 'neg' }); }
    if (eff.cashMult) { const a = Math.round((state.mode === 'player' ? state.player.salary : state.manager.salary) * eff.cashMult); state.finance.cash += a; deltas.push({ label: `+${formatEuro(a)}`, type: 'pos' }); }
    if (eff.cashPenalty) { const a = Math.round(state.player.salary * eff.cashPenalty); state.finance.cash -= a; deltas.push({ label: `-${formatEuro(a)}`, type: 'neg' }); }
    if (eff.cashPctPenalty) { const a = Math.round(state.finance.cash * eff.cashPctPenalty); state.finance.cash -= a; deltas.push({ label: `-${formatEuro(a)}`, type: 'neg' }); }
    if (eff.salaryCut) {
      if (state.mode === 'player') state.player.salary = Math.round(state.player.salary * (1 - eff.salaryCut));
      else state.manager.salary = Math.round(state.manager.salary * (1 - eff.salaryCut));
    }
    if (eff.sponsorBonus || eff.sponsorBonusDouble) {
      const amt = Math.round((state.player.ovr * 950 + state.reputation * 500) * (eff.sponsorBonusDouble ? 2 : 1));
      state.finance.cash += amt;
      deltas.push({ label: `Sponsor +${formatEuro(amt)}`, type: 'pos' });
    }
    if (eff.reputationBoost) { state.reputation = clamp(state.reputation + eff.reputationBoost, 10, 99); }

    if (state.mode === 'player') {
      const p = state.player;
      for (const k of Object.keys(D.ATTR_LABELS)) {
        if (eff[k]) {
          p.attrs[k] = clamp(p.attrs[k] + eff[k], 40, 96);
          deltas.push({ label: `${D.ATTR_LABELS[k]} ${eff[k] > 0 ? '+' : ''}${eff[k]}`, type: eff[k] > 0 ? 'pos' : 'neg' });
        }
      }
      p.ovr = calcOvr(p.pos, p.attrs);
      if (eff.trust) { p.trust = clamp(p.trust + eff.trust, 10, 99); deltas.push({ label: `Güven ${eff.trust > 0 ? '+' : ''}${eff.trust}`, type: eff.trust > 0 ? 'pos' : 'neg' }); }
      if (eff.fans) { p.fans = clamp(p.fans + eff.fans, 10, 99); }
      if (eff.morale) { p.morale = clamp(p.morale + eff.morale, 10, 99); }
      if (eff.form) { p.form = clamp(p.form + eff.form, 20, 99); }
      if (eff.fatigue) { p.fatigue = clamp(p.fatigue + eff.fatigue, 5, 96); }
      if (eff.benchPenalty) p.benchPenalty += eff.benchPenalty;
      if (eff.isCaptain) p.isCaptain = true;
      if (eff.clearJump) p.justPromotedOrJumped = false;
      if (eff.transferDemand) p.transferDemand = true;
      if (eff.nationalPenalty) p.nationalPenalty = true;
      if (eff.injury) {
        const pool = D.INJURIES.filter(i => i.severity === eff.injury);
        const inj = pick(pool.length ? pool : D.INJURIES.slice(0, 3));
        applyInjury(state, inj);
        deltas.push({ label: `Sakatlık: ${inj.name}`, type: 'neg' });
      }
      if (eff.triggerManagerChange) changeClubManager(state, club.id);
      if (eff.requestLoan) {
        const tiers = Object.keys(state.world.leagues[club.country]).map(Number).sort((a, b) => a - b);
        const targetTier = tiers[Math.min(tiers.length - 1, tiers.indexOf(club.tier) + 1)];
        const cands = state.world.leagues[club.country][targetTier].clubIds.filter(id => id !== club.id);
        const sorted = cands.slice().sort((x, y) => Math.abs(state.world.clubs[x].s - p.ovr) - Math.abs(state.world.clubs[y].s - p.ovr));
        if (sorted.length && !p.loan) {
          const target = getClub(state, pick(sorted.slice(0, 4)));
          p.loan = { parentClubId: club.id, parentName: club.name, parentSalary: p.salary, parentContractYears: p.contractYears, buyOptionFee: 0, season: state.season };
          state.clubId = target.id;
          p.contractYears = 1;
          p.trust = 72; p.benchPenalty = 0;
          state.squad = buildRealClubSquad(target);
          deltas.push({ label: `Kiralık: ${target.name}`, type: 'neu' });
        }
      }
    } else {
      const m = state.manager;
      if (eff.trust) m.boardTrust = clamp(m.boardTrust + eff.trust, 5, 99);
      if (eff.fans) m.fans = clamp(m.fans + eff.fans, 5, 99);
      if (eff.morale) m.squadMorale = clamp(m.squadMorale + eff.morale, 15, 99);
      if (eff.teamForm) m.teamFormBoost += eff.teamForm;
      if (eff.cupBoost) m.cupBoost = true;
      if (eff.mgrTactics) m.attrs.tactics = clamp(m.attrs.tactics + eff.mgrTactics, 45, 96);
      if (eff.mgrMan) m.attrs.manManagement = clamp(m.attrs.manManagement + eff.mgrMan, 45, 96);
      if (eff.mgrYouth) m.attrs.youthDev = clamp(m.attrs.youthDev + eff.mgrYouth, 45, 96);
      if (eff.mgrNeg) m.attrs.negotiation = clamp(m.attrs.negotiation + eff.mgrNeg, 45, 96);
      if (eff.mgrMedia) m.attrs.media = clamp(m.attrs.media + eff.mgrMedia, 45, 96);
      m.rating = calcManagerRating(m.attrs);
      if (eff.clubBudgetCut) state.world.clubs[club.id].b = Math.max(25000, Math.round(club.budget * (1 - eff.clubBudgetCut)));
      if (eff.clubBudgetAdd) state.world.clubs[club.id].b += eff.clubBudgetAdd;
      if (eff.addBargainStar || eff.addAcademyWonderkid) {
        const isYouth = !!eff.addAcademyWonderkid;
        const pos = pick(['ST', 'CAM', 'W', 'CM']);
        const ovr = clamp(club.strength + (isYouth ? -2 : 4), 58, 88);
        state.squad.push({
          id: uid('pl'), name: randomPersonName(club.country), nat: club.country, pos,
          age: isYouth ? 17 : 24, ovr, potential: clamp(ovr + (isYouth ? 14 : 4), 72, 94),
          key1: ovr + 3, key2: ovr + 1, morale: 88, happiness: isYouth ? 'Altyapı' : 'Yeni Yıldız',
          salary: isYouth ? 18000 : estimateAnnualSalary(ovr, club.tier, club.country),
          value: estimateMarketValue(ovr, isYouth ? 17 : 24, club.tier, club.country),
          contractYears: 4, isCaptain: false, isCloseAlly: false, isListed: false, marketInquired: false, goals: 0, assists: 0, apps: 0
        });
      }
    }
    return deltas;
  }

  /* -------------------- TRANSFERS & NEGOTIATION (V5.1: realistic, relevant suitors) -------------------- */
  // Big-money leagues that sometimes tempt established players from weaker/equal leagues
  const RICH_LEAGUES = { SA: 1, US: 1 };

  function getMinutesShare(state) {
    const st = state.player?.seasonStats;
    if (!st) return 0.7;
    const avail = ((st.apps || 0) + (st.benchApps || 0) + (st.squadOut || 0)) * 90;
    if (avail < 270) return 0.7; // too early to judge
    return clamp((st.minutes || 0) / avail, 0, 1);
  }

  function getPlayerSeasonAvg(state) {
    const st = state.player?.seasonStats;
    return st && st.ratingCount >= 3 ? st.ratingSum / st.ratingCount : 6.9;
  }

  // How visible is the player to scouts? 0 (unknown amateur) → ~2 (international star)
  function getPlayerVisibility(state) {
    const p = state.player;
    const club = getCurrentClub(state);
    const coeff = D.COUNTRIES[club.country]?.uefaCoeff || 0.95;
    const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const tierVis = { 1: 1.0, 2: 0.7, 3: 0.45, 4: 0.3, 5: 0.2 }[club.tier] ?? 0.2;
    const st = p.seasonStats || {};
    const perf = clamp((getPlayerSeasonAvg(state) - 6.9) * 0.35, -0.3, 0.45)
      + clamp(((st.goals || 0) + (st.assists || 0)) * 0.015, 0, 0.3);
    const caps = (p.careerTotals.intlCaps || 0) > 0 ? 0.35 : (p.careerTotals.u21Caps || 0) > 0 ? 0.15 : 0;
    return clamp(tierVis * coeff + perf + caps + ((p.mediaRep ?? 50) - 50) * 0.006 + (agent.reach - 1) * 0.6, 0, 2.2);
  }

  function weightedSample(items, n) {
    const pool = items.slice();
    const out = [];
    while (out.length < n && pool.length) {
      const tot = pool.reduce((s, x) => s + x.w, 0);
      let r = Math.random() * tot;
      let idx = 0;
      for (; idx < pool.length; idx++) { r -= pool[idx].w; if (r <= 0) break; }
      out.push(pool.splice(Math.min(idx, pool.length - 1), 1)[0]);
    }
    return out;
  }

  /* -------------------- SCOUTING, RADAR & CLUB HISTORY (V6.6) -------------------- */
  // What scouts believe your ceiling is: the more visible you are and the better you play, the more they see
  function scoutedPotential(state) {
    const p = state.player;
    const pot = Math.max(p.ovr, p.hiddenPotential || p.ovr);
    const seen = clamp(0.45 + getPlayerVisibility(state) * 0.3 + (getPlayerSeasonAvg(state) - 6.9) * 0.25, 0.35, 1);
    return Math.round(p.ovr + (pot - p.ovr) * seen);
  }
  // How clubs rate you: young players are bought for what they will become
  function clubEvalOvr(p, est) {
    if (p.age <= 20) return Math.round(p.ovr * 0.45 + est * 0.55);
    if (p.age <= 22) return Math.round(p.ovr * 0.65 + est * 0.35);
    if (p.age <= 24) return Math.round(p.ovr * 0.85 + est * 0.15);
    return p.ovr;
  }
  function userMarketValue(state) {
    const p = state.player, c = getCurrentClub(state);
    const est = scoutedPotential(state);
    const vOvr = p.age <= 21 ? p.ovr + (est - p.ovr) * 0.5 : p.age <= 23 ? p.ovr + (est - p.ovr) * 0.25 : p.ovr;
    return estimateMarketValue(Math.round(vOvr), p.age, c.tier, c.country);
  }

  // Clubs above you that would plausibly send a scout (cached for a few weeks)
  function radarCandidates(state) {
    const p = state.player, cur = getCurrentClub(state);
    const key = `${state.season}_${Math.floor(state.week / 6)}_${state.clubId}_${p.ovr}`;
    if (p._radarKey === key && Array.isArray(p._radarPool)) return p._radarPool;
    const est = scoutedPotential(state), ev = clubEvalOvr(p, est), vis = getPlayerVisibility(state);
    const curCoeff = D.COUNTRIES[cur.country]?.uefaCoeff || 0.95;
    const out = [];
    for (const id in state.world.clubs) {
      if (id === cur.id) continue;
      const d = state.world.clubs[id], meta = getClubMeta(id);
      if (RICH_LEAGUES[meta.country]) continue;                 // petro-dollar clubs come with money, not scouts
      const same = meta.country === cur.country;
      if (d.s < cur.strength + 1 && !(same && d.t < cur.tier)) continue;
      if (d.s > ev + 9) continue;
      if (same) { if (cur.tier - d.t > 2) continue; }
      else {
        const c = D.COUNTRIES[meta.country]?.uefaCoeff || 0.95;
        if (d.t > 2 || (d.t === 2 && c < 1.15)) continue;
        if (c < curCoeff - 0.1) continue;
        if (vis < 0.35 && cur.tier >= 3) continue;
      }
      const w = (same ? 3 : 1.1) * Math.exp(-Math.pow(d.s - (ev + 3), 2) / 40) * (0.7 + (d.f || 2) * 0.15);
      if (w > 0.02) out.push({ id, w });
    }
    out.sort((a, b) => b.w - a.w);
    p._radarPool = out.slice(0, 40);
    p._radarKey = key;
    return p._radarPool;
  }

  const radarStage = i => i >= 80 ? 'Teklif hazırlığında' : i >= 60 ? 'Yakından takipte' : i >= 35 ? 'İzliyor' : 'Scout gönderdi';

  // Weekly: good matches put you on scouts' lists; bad ones and time make them lose interest
  function updateScoutRadar(state, matchRes) {
    const p = state.player;
    if (!p) return;
    if (!p.radar || typeof p.radar !== 'object') p.radar = {};
    ensureSpell(state);
    const lm = matchRes && state.lastMatch && state.lastMatch.week === state.week ? state.lastMatch : null;
    for (const id in p.radar) {
      const r = p.radar[id];
      r.i -= 1.1;
      if (lm && lm.played && lm.rating < 6.2) r.i -= 3;
      if (r.i <= 0 || id === state.clubId) delete p.radar[id];
    }
    if (!lm || !lm.played || lm.minutes < 30) return;
    const vis = getPlayerVisibility(state);
    const est = scoutedPotential(state);
    const youth = p.age <= 21 ? clamp((est - p.ovr) / 10, 0, 1.2) : 0;
    const bigStage = /Şampiyonlar|Avrupa|Konferans|Champions|Europa|Conference/i.test(lm.compName || '') ? 0.4 : 0;
    const show = (lm.rating - 6.7) * 0.9 + (lm.pGoals || 0) * 0.25 + (lm.pAssists || 0) * 0.15 + youth * 0.4 + bigStage;
    if (show <= 0) return;
    if (Math.random() > clamp(0.12 + show * 0.25 + vis * 0.1, 0, 0.75)) return;
    const pool = radarCandidates(state);
    if (!pool.length) return;
    // clubs already watching tend to come back for another look
    const weighted = pool.map(c => ({ id: c.id, w: c.w * (p.radar[c.id] ? 2.2 : 1) }));
    const [c] = weightedSample(weighted, 1);
    const r = p.radar[c.id] || (p.radar[c.id] = { i: 0, since: absWeek(state), seen: 0 });
    r.i = clamp(r.i + 8 + show * 10 + youth * 6, 0, 100);
    r.seen++; r.last = absWeek(state);
    // keep the list realistic: a handful of clubs at most
    const ids = Object.keys(p.radar).sort((a, b) => p.radar[b].i - p.radar[a].i);
    ids.slice(8).forEach(id => delete p.radar[id]);
    // passive news only (never a question)
    const meta = getClubMeta(c.id);
    const quietNews = !p._radarNews || absWeek(state) - p._radarNews >= 3;
    if (r.i >= 70 && !r.n2) {
      r.n2 = r.n1 = true; p._radarNews = absWeek(state);
      addFeed(state, { title: `Radar: ${meta.name} seni yakından takip ediyor`, body: `${meta.name} (${D.COUNTRIES[meta.country]?.name || ''}) scout'ları son haftalarda ${r.seen} maçını izledi. Basına göre kulüp transfer döneminde nabız yoklayabilir.`, tone: 'positive' });
    } else if (r.i >= 35 && !r.n1 && quietNews) {
      r.n1 = true; p._radarNews = absWeek(state);
      addFeed(state, { title: `Tribünde scout: ${meta.name}`, body: `${meta.name} gözlemcisi maçını izledi${lm.rating >= 7.5 ? ` ve ${lm.rating} puanlık performansını not aldı` : ''}. Henüz resmi bir ilgi yok.`, tone: 'neutral' });
    }
  }

  function spellGoodTerms(p) {
    return !p.transferDemand && (p.trust ?? 50) >= 48 && (p.fans ?? 50) >= 50 && (p.boardRel ?? 55) >= 40;
  }
  // The current club spell; closing it writes an entry to the career club history
  function ensureSpell(state) {
    const p = state.player;
    if (!Array.isArray(p.clubHistory)) p.clubHistory = [];
    if (p.spell && p.spell.clubId !== state.clubId) closeSpell(state, p.spell.loan ? 'loan' : 'move');
    if (!p.spell) {
      p.spell = { clubId: state.clubId, from: state.season, apps0: p.careerTotals.apps || 0, goals0: p.careerTotals.goals || 0, assists0: p.careerTotals.assists || 0, loan: !!p.loan, good: true };
    }
    p.spell.good = spellGoodTerms(p);
  }
  function closeSpell(state, how) {
    const p = state.player, sp = p.spell;
    if (!sp) return;
    const meta = getClubMeta(sp.clubId);
    const apps = (p.careerTotals.apps || 0) - sp.apps0;
    p.spell = null;
    if (apps === 0 && sp.from === state.season && how !== 'loan') return; // signed and moved on in the same window
    p.clubHistory.push({
      clubId: sp.clubId, name: meta.name, from: sp.from, to: state.season,
      apps, goals: (p.careerTotals.goals || 0) - sp.goals0, assists: (p.careerTotals.assists || 0) - sp.assists0,
      good: sp.forceGood !== undefined ? sp.forceGood : sp.clubId === state.clubId ? spellGoodTerms(p) : sp.good, how: sp.loan ? 'loan' : how, rival: !!sp.rival,
      fee: sp.fee || 0, joinHow: sp.how || null, fromClub: sp.fromClub || null
    });
    if (p.clubHistory.length > 20) p.clubHistory.shift();
    p.spell = null;
  }

  // What a club can realistically pay as a transfer fee (finance level × strength of the league)
  const NON_EURO = { BR: 1, AR: 1, MX: 1, US: 1, JP: 1, KR: 1, SA: 1 };
  function clubMaxFee(state, id) {
    const d = state.world.clubs[id], meta = getClubMeta(id);
    const base = [0, 0.5e6, 2e6, 6e6, 22e6, 70e6][clamp(d.f || 2, 1, 5)];
    const coeff = D.COUNTRIES[meta.country]?.uefaCoeff || 0.95;
    const tierF = d.t === 1 ? 1 : d.t === 2 ? 0.5 : d.t === 3 ? 0.25 : 0.12;
    const leagueF = NON_EURO[meta.country] && meta.country !== 'SA' ? 0.35 : Math.pow(coeff / 1.2, 3);
    return base * tierF * leagueF * clamp(0.85 + (d.s - 70) * 0.03, 0.35, 1.6);
  }

  // Fierce rivalries: moving directly between these clubs is never forgiven by the old fans
  const RIVAL_PAIRS = [
    ['Galatasaray', 'Fenerbahçe'], ['Galatasaray', 'Beşiktaş'], ['Fenerbahçe', 'Beşiktaş'], ['Trabzonspor', 'Fenerbahçe'],
    ['Real Madrid', 'FC Barcelona'], ['Real Madrid', 'Atlético de Madrid'], ['Sevilla FC', 'Real Betis Balompié'],
    ['Celtic FC', 'Rangers FC'], ['Inter Milan', 'AC Milan'], ['Juventus FC', 'Inter Milan'], ['AS Roma', 'SS Lazio'],
    ['Liverpool FC', 'Everton FC'], ['Liverpool FC', 'Manchester United'], ['Manchester United', 'Manchester City'],
    ['Arsenal FC', 'Tottenham Hotspur'], ['Chelsea FC', 'Tottenham Hotspur'], ['CA Boca Juniors', 'CA River Plate'],
    ['SL Benfica', 'FC Porto'], ['SL Benfica', 'Sporting CP'], ['FC Porto', 'Sporting CP'], ['Ajax', 'Feyenoord'],
    ['Paris Saint-Germain', 'Olympique Marseille'], ['Borussia Dortmund', 'FC Schalke 04'], ['Olympiacos Piraeus', 'Panathinaikos FC'],
    ['Al-Hilal', 'Al-Nassr'], ['Al-Ittihad', 'Al-Ahli']
  ];
  function isRivalMove(fromId, toId) {
    const a = getClubMeta(fromId)?.name, b = getClubMeta(toId)?.name;
    return RIVAL_PAIRS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  }

  // UK work permit (GBE points, simplified): Premier League / Championship need caps, a strong league or real quality
  function workPermitOk(state, club) {
    if (club.country !== 'EN' || club.tier > 2) return true;
    if (['EN', 'SC'].includes(state.nationality)) return true;
    const p = state.player, cur = getCurrentClub(state);
    const caps = p.careerTotals.intlCaps || 0;
    const curCoeff = D.COUNTRIES[cur.country]?.uefaCoeff || 0.95;
    return caps >= 5 || p.ovr >= 80 || (cur.tier === 1 && curCoeff >= 1.25 && p.ovr >= 72) || (p.age <= 21 && caps + (p.careerTotals.u21Caps || 0) >= 8);
  }

  // Market realism applied to every bid: contract length sets the fee, your club may refuse to sell,
  // the UK needs a work permit, and in the last contract year foreign clubs offer a pre-contract (Bosman).
  function applyMarketRealism(state, offers, windowType, ctx) {
    const p = state.player, cur = ctx.curClub;
    for (let i = offers.length - 1; i >= 0; i--) {
      const o = offers[i];
      if (o.type !== 'transfer') continue;
      const club = getClub(state, o.clubId);
      if (!workPermitOk(state, club)) {
        offers.splice(i, 1);
        addFeed(state, { title: `Çalışma izni engeli: ${o.clubName}`, body: `${o.clubName} seninle ilgilendi ama İngiltere'de oynamak için gereken çalışma izni (GBE) puanın yetersiz: daha fazla milli maç, daha güçlü bir lig ya da daha yüksek seviye gerekiyor.`, tone: 'warning' });
        continue;
      }
      if (o.transferFee > 0) {
        o.transferFee = Math.round(o.transferFee * (p.contractYears <= 1 ? 0.55 : p.contractYears === 2 ? 0.85 : 1) / 5000) * 5000;
      }
      // Bosman: last contract year, January → a free pre-contract with a foreign club
      if (windowType === 'winter' && p.contractYears <= 1 && !p.loan && club.country !== cur.country) {
        o.preContract = true; o.transferFee = 0;
        o.signingBonus = Math.round(o.annualSalary * rand(0.35, 0.7) / 500) * 500;
        o.interestNote = `${o.interestNote} Sözleşmen bu sezon bittiği için bonservissiz ön sözleşme öneriyorlar: sezon sonunda bedelsiz katılırsın.`;
        continue;
      }
      // Broken promise / relegation clause: the club cannot stand in your way
      if (p.freeToLeave && p.freeToLeave.season >= state.season - 1) {
        o.transferFee = p.freeToLeave.free ? 0 : Math.round(o.transferFee * 0.7 / 5000) * 5000;
        continue;
      }
      // Your club decides whether to sell a key player under a long contract
      const clause = p.contract && p.contract.releaseClause;
      const canClause = clause && clubMaxFee(state, club.id) >= clause;
      const key = !p.loan && p.contractYears >= 2 && (p.trust ?? 50) >= 66 && getMinutesShare(state) >= 0.6;
      if (!key || o.tag === 'petro') continue;
      if (canClause && o.transferFee * 1.5 >= clause) {
        o.transferFee = clause; o.tag = 'clause';
        o.interestNote = `${o.interestNote} ${cur.name} satmak istemedi ama ${o.clubName} serbest kalma bedelini (${formatEuro(clause)}) yatırmaya hazır — kulübün engel olamaz.`;
        continue;
      }
      const rival = isRivalMove(cur.id, club.id);
      const sameLeagueRival = club.country === cur.country && club.tier === cur.tier && club.strength <= cur.strength + 3;
      if (!rival && !sameLeagueRival && club.strength > cur.strength + 4) continue; // a clear step up: they let you go
      const demand = Math.round(o.transferFee * (rival ? 2.2 : 1.5) / 5000) * 5000;
      if (Math.random() < (rival ? 0.25 : 0.5)) {
        o.transferFee = demand;
        o.interestNote = `${o.interestNote} ${cur.name} "satılık değil" dedi; ${o.clubName} bonservisi ${formatEuro(demand)} seviyesine çıkararak kulübünü ikna etti.`;
      } else {
        offers.splice(i, 1);
        addFeed(state, { title: `${cur.name}, ${o.clubName}'ın teklifini reddetti`, body: `${o.clubName} senin için ${formatEuro(o.transferFee)} teklif etti ama kulübün seni kilit oyuncu olarak görüyor ve ${formatEuro(demand)} altına satmayacağını açıkladı.`, tone: 'neutral' });
      }
    }
    for (const o of offers) if (o.type === 'transfer' && isRivalMove(cur.id, o.clubId)) {
      o.rivalMove = true;
      o.interestNote = `${o.interestNote} Dikkat: ezeli rakibe transfer! ${cur.name} taraftarı bunu asla affetmez.`;
    }
  }

  // A former club where you left on good terms may want you back
  function formerClubOffer(state, windowType, ctx) {
    const p = state.player;
    if (p.loan) return null;
    const seen = new Set();
    const exes = (p.clubHistory || []).slice().reverse().filter(h => {
      if (seen.has(h.clubId)) return false; seen.add(h.clubId);
      return h.good && h.clubId !== state.clubId && h.apps >= 12 && state.season - h.to >= 1;
    });
    for (const h of exes) {
      const dyn = state.world.clubs[h.clubId];
      if (!dyn) continue;
      const fit = dyn.s - ctx.evalOvr;
      if (fit > 7 || fit < -12) continue;
      if (dyn.s < ctx.curClub.strength - 8 && p.age < 30 && ctx.minutesShare >= 0.5) continue; // no reason to go back down yet
      const affection = clamp(h.apps / 80, 0.2, 1) + clamp((h.goals + h.assists) / 60, 0, 0.6) + (h.how === 'loan' ? 0.1 : 0);
      const chance = (windowType === 'summer' ? 0.22 : 0.08) * (0.6 + affection) * (p.age >= 29 ? 1.4 : 1) * (ctx.minutesShare < 0.5 ? 1.4 : 1);
      if (Math.random() >= chance) continue;
      const club = getClub(state, h.clubId);
      const offer = buildPlayerOffer(state, club, false, false);
      offer.tag = 'former';
      offer.startTrust = clamp(offer.startTrust + 10, 40, 90);
      offer.managerOpinion = 'Yüksek (Kulübün Eski Oyuncusu)';
      offer.patience = Math.max(offer.patience, 85);
      offer.interestNote = `Eski kulübün ${h.name} seni geri istiyor. ${h.from}/${String(h.from + 1).slice(-2)}–${h.to}/${String(h.to + 1).slice(-2)} arası ${h.apps} maçta ${h.goals} gol, ${h.assists} asist yaptın ve kapıyı iyi kapatarak ayrıldın; taraftar seni unutmadı.`;
      return offer;
    }
    return null;
  }

  // Saudi Pro League & MLS: big money for established names, a step down in sporting level
  function richLeagueOffer(state, windowType, ctx) {
    const p = state.player;
    if (p.loan) return null;
    const cur = ctx.curClub;
    const rep = p.ovr + ((p.careerTotals.intlCaps || 0) >= 10 ? 3 : 0) + ((p.mediaRep ?? 50) - 50) * 0.05 + clamp((ctx.avg - 7.0) * 3, -2, 3);
    let sa = 0, us = 0;
    if (p.age >= 26 && rep >= 76) sa = 0.10 + (rep - 76) * 0.04 + (p.age - 26) * 0.025;
    if (p.age >= 23 && rep >= 84) sa = Math.max(sa, 0.15 + (rep - 84) * 0.05);
    if (p.age >= 29 && rep >= 72) us = 0.06 + (rep - 72) * 0.02 + (p.age - 29) * 0.03;
    if (windowType === 'winter') { sa *= 0.4; us *= 0.4; }
    if (cur.country === 'SA') sa = 0;
    if (cur.country === 'US') us = 0;
    let country = null;
    if (Math.random() < clamp(sa, 0, 0.6)) country = 'SA';
    else if (Math.random() < clamp(us, 0, 0.35)) country = 'US';
    if (!country || !state.world.leagues[country]?.[1]) return null;
    const ids = state.world.leagues[country][1].clubIds.slice();
    const cands = ids.map(id => { const d = state.world.clubs[id]; return { id, w: Math.pow(d.f || 2, 2) * Math.exp((d.s - 70) / 6) }; });
    const [c] = weightedSample(cands, 1);
    if (!c) return null;
    const club = getClub(state, c.id);
    const offer = buildPlayerOffer(state, club, false, false);
    const market = estimateAnnualSalary(p.ovr, Math.min(cur.tier, 2), cur.country);
    const mult = country === 'SA' ? rand(2.3, 3.6) : rand(1.3, 1.8);
    offer.annualSalary = Math.round(Math.max(p.salary, market) * mult / 5000) * 5000;
    offer.signingBonus = Math.round(offer.annualSalary * (country === 'SA' ? rand(0.4, 0.8) : rand(0.1, 0.25)) / 5000) * 5000;
    offer.transferFee = p.contractYears <= 1 && state.week >= 42 ? 0 : Math.round(p.value * (country === 'SA' ? rand(1.0, 1.45) : rand(0.6, 0.9)) / 5000) * 5000;
    offer.contractYears = country === 'SA' ? randInt(2, 3) : randInt(2, 3);
    offer.starterChance = clamp(offer.starterChance + 25, 70, 97);
    offer.managerOpinion = country === 'SA' ? 'Yüksek (Kulüp Başkanı Bizzat İstedi)' : 'Yüksek (Designated Player)';
    offer.patience = 96;
    offer.upperLeagueShockWarning = false;
    offer.tag = country === 'SA' ? 'petro' : 'mls';
    const x = (offer.annualSalary / Math.max(1, p.salary)).toFixed(1).replace('.', ',');
    offer.interestNote = country === 'SA'
      ? `Suudi Arabistan'dan servet teklifi: ${club.name} maaşını yaklaşık ${x} katına çıkarmayı ve yüklü imza parası vermeyi öneriyor. Sportif seviye ve vitrin düşer, milli takım ve Avrupa kulüplerinin radarı için risk.`
      : `MLS'ten "Designated Player" teklifi: ${club.name} seni yıldız oyuncusu olarak istiyor (maaş ~${x} kat). Daha rahat bir lig, ABD'de yeni bir hayat.`;
    return offer;
  }

  // Does this club actually need a player like you in your position? (their real squad: starters vs. you)
  const POS_SLOTS = { GK: 1, FB: 2, CB: 2, CDM: 1, CM: 1, CAM: 1, W: 2, ST: 1 };
  function clubPositionNeed(state, clubId, pos, ovr, age, est = ovr) {
    const posName = (D.POSITIONS[pos]?.name || pos).toLocaleLowerCase('tr-TR');
    const pool = getMatchPool(state, clubId).filter(x => x.pos === pos).sort((a, b) => b.ovr - a.ovr);
    const slots = POS_SLOTS[pos] || 1;
    const starters = pool.slice(0, slots);
    if (starters.length < slots) return { level: 2.6, note: `${posName} mevkiinde kadroları eksik` };
    const weakest = starters[starters.length - 1];
    const better = pool.filter(x => x.ovr > ovr).length;
    if (ovr >= weakest.ovr + 2) return { level: 2.3, note: `${posName} mevkiinde ilk 11'leri senden zayıf (${weakest.name}, ${weakest.ovr})` };
    if (ovr >= weakest.ovr - 1) return { level: 1.3, note: `${posName} mevkiinde ilk 11 için ${weakest.name} ile yarışacaksın` };
    if (age <= 21 && est >= weakest.ovr) return { level: 1.2, note: `seni geleceğin as ${posName} oyuncusu olarak görüyorlar (scout raporlarında potansiyel ~${est})` };
    if (age <= 21 && better <= slots + 1) return { level: 0.6, note: 'Geleceğe yatırım: seni yedekten geliştirmek istiyorlar' };
    if (better <= slots) return { level: 0.45, note: `${posName} mevkiine rotasyon oyuncusu arıyorlar` };
    return { level: 0, note: '' }; // they already have enough better players there
  }

  function scorePlayerSuitor(state, id, ctx) {
    const { p, curClub, vis, agent, minutesShare, avg } = ctx;
    const ev = ctx.evalOvr ?? p.ovr;
    const rad = p.radar && p.radar[id];
    const radI = rad ? rad.i : 0;
    const dyn = state.world.clubs[id];
    const meta = getClubMeta(id);
    const tgtS = dyn.s;
    const tgtTier = dyn.t;
    const sameCountry = meta.country === curClub.country;
    const homeComing = meta.country === state.nationality && !sameCountry;
    const tgtCoeff = D.COUNTRIES[meta.country]?.uefaCoeff || 0.95;
    const curCoeff = D.COUNTRIES[curClub.country]?.uefaCoeff || 0.95;

    // 1. Quality fit: the club must rate the player and the player must be able to compete there
    // Saudi / MLS clubs come through their own money-driven channel (richLeagueOffer)
    if (RICH_LEAGUES[meta.country] && !(meta.country === state.nationality)) return null;
    // South American / Asian clubs don't scout players in Europe (except their own nationals coming home)
    if (NON_EURO[meta.country] && meta.country !== curClub.country && meta.country !== state.nationality && !NON_EURO[curClub.country]) return null;
    // The club has to be able to afford you (free agents and loans aside)
    const freeSoon = p.contractYears <= 1;
    if (!freeSoon && (p.value || 0) * 0.85 > clubMaxFee(state, id) && !p.wantsLoan) return null;
    const gapToPlayer = tgtS - ev;
    if (gapToPlayer > 8 || tgtS - p.ovr < -8) return null;
    if (gapToPlayer > 4 && avg < 7.1 && vis < 0.9 && !ctx.prospect && radI < 60) return null; // big step-up needs a strong season

    // 2. Direction: weaker clubs only come in when the player is not getting minutes, or is ageing
    const stepDown = tgtS < curClub.strength - 3 || tgtTier > curClub.tier;
    const wantsMinutes = minutesShare < 0.5 || p.benchPenalty > 0 || p.transferDemand || p.wantsLoan;
    if (stepDown && !wantsMinutes && p.age < 31) return null;

    // 3. Geography & scouting reach
    let note = '';
    if (sameCountry) {
      const tierJump = curClub.tier - tgtTier; // >0 = higher league
      if (tierJump > 2) return null;
      if (tierJump === 2 && !(avg >= 7.3 || ev >= tgtS || radI >= 60)) return null;
      if (tgtTier - curClub.tier > 1) return null;
      note = tierJump > 0 ? 'Scout raporların üst ligin dikkatini çekti' : tierJump < 0 ? 'Düzenli forma süresi vaat ediyorlar' : 'Ligdeki performansını yakından takip ettiler';
    } else if (homeComing) {
      if (tgtTier > 3) return null;
      note = 'Memleketinden bir kulüp seni geri çağırıyor';
    } else {
      // Foreign lower-league clubs don't scout abroad
      if (tgtTier > 2) return null;
      if (tgtTier === 2 && tgtCoeff < 1.15) return null;
      if (vis < 0.55 && curClub.tier >= 3 && radI < 50) return null;
      if (vis < 0.4 && radI < 50) return null;
      const rich = RICH_LEAGUES[meta.country] && tgtTier === 1;
      // Petro-dollar / MLS moves are for established players, not teenagers looking for minutes
      if (rich && p.age < 25 && tgtCoeff <= curCoeff + 0.1) return null;
      // Prestige: foreign clubs from clearly weaker leagues only tempt with big money (rich leagues, age 28+)
      if (tgtCoeff < curCoeff - 0.15 && !(rich && p.age >= 28)) return null;
      // Language & representation: unknown language + no agent = only for clearly good players
      const cLang = D.COUNTRIES[meta.country]?.lang || 'EN';
      const knows = (state.languages[cLang] || 0) >= 3 || (state.languages.EN || 0) >= 4;
      if (!knows && agent.id === 'none' && p.ovr < 68) return null;
      note = rich && tgtCoeff < curCoeff ? 'Çok yüksek maaşla seni ikna etmeye çalışıyorlar' : 'Yurt dışı scout ağı seni listeye aldı';
    }
    if (radI >= 50) note = `Scout'ları ${rad.seen} maçını izledi, aylardır seni takip ediyorlardı`;
    else if (ctx.prospect && tgtS > curClub.strength + 4) note = sameCountry ? 'Ligin büyükleri genç yeteneğinin peşinde' : 'Avrupa kulüpleri genç yeteneğini keşfetti';

    // 4. Squad need: no need at your position = no offer
    const need = clubPositionNeed(state, id, p.pos, p.ovr, p.age, ctx.est ?? p.ovr);
    if (need.level <= 0) return null;

    // 5. Weight: same country & logical step-ups are far more likely
    let w = need.level;
    w *= sameCountry ? 4 : homeComing ? 1.6 : 0.7 * agent.reach * clamp(vis, 0.4, 1.8);
    const ideal = ev + 2;
    w *= Math.exp(-Math.pow(tgtS - ideal, 2) / 30);
    if (radI) w *= 1 + radI / 25;                       // clubs that have been watching you are the ones who bid
    if (!stepDown && tgtS > curClub.strength) w *= 1.4;
    if (stepDown) w *= 0.5;
    w *= 0.7 + (dyn.f || 2) * 0.15; // richer clubs buy more
    if (p.age >= 32 && !stepDown) w *= 0.5; // veterans rarely get step-ups
    return { id, w, note, needNote: need.note, stepDown, sameCountry, radar: radI >= 50, prospect: !!ctx.prospect && tgtS > curClub.strength + 4 };
  }

  function generateTransferOffers(state, windowType) {
    const curClub = getCurrentClub(state);
    const offers = [];
    const allIds = Object.keys(state.world.clubs).filter(id => id !== curClub.id);
    if (state.mode === 'player' && state.player.retirementPlanned) return offers;

    if (state.mode === 'player') {
      const p = state.player;
      ensureSeasonStats(p);
      const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
      const onLoan = !!p.loan;

      // Contract renewal only with the club that owns the contract (not the loan club)
      if (windowType === 'summer' && !onLoan && p.contractYears <= 1 && (p.trust >= 38 || (p.boardRel ?? 55) >= 50)) {
        offers.push(buildPlayerOffer(state, curClub, true, false));
      }
      // No new suitors in the middle of a loan spell, or once a pre-contract is signed
      if (onLoan && windowType === 'winter') return offers;
      if (p.preContract) return [];

      ensureSpell(state);
      const est = scoutedPotential(state);
      const ctx = {
        p, curClub, agent, est,
        evalOvr: clubEvalOvr(p, est),
        vis: getPlayerVisibility(state),
        minutesShare: getMinutesShare(state),
        avg: getPlayerSeasonAvg(state)
      };
      // a real prospect: young, clearly more to come, and showing it on the pitch
      ctx.prospect = p.age <= 21 && est - p.ovr >= 7 && ctx.avg >= 6.75 && ctx.minutesShare >= 0.3;
      const scored = allIds.map(id => scorePlayerSuitor(state, id, ctx)).filter(Boolean);

      // How many clubs actually bid depends on the season you had
      // Fewer, more meaningful bids: an average season brings ~1 summer offer, winter offers need a reason
      let interest = (windowType === 'summer' ? 0.3 : -1.2)
        + (ctx.avg - 7.0) * 2.0
        + (clamp(p.form, 40, 84) - 60) / 40
        + (ctx.vis - 0.6) * 0.8
        + (p.transferDemand ? 0.8 : 0) + (p.wantsLoan ? 0.8 : 0)
        + (ctx.minutesShare < 0.4 ? 0.5 : 0)
        + (ctx.prospect ? 0.6 + clamp((est - p.ovr - 7) * 0.08, 0, 0.6) : 0)
        + clamp(Object.values(p.radar || {}).filter(r => r.i >= 60).length * 0.45, 0, 1.2);
      if (p.injuryWeeksLeft >= 6) interest -= 1.5;
      if (p.age >= 34) interest -= (p.age - 33) * 0.55; // veterans: clubs rarely commit to a 35+ player
      const targetCount = clamp(Math.round(interest + rand(-0.5, 0.5)), 0, windowType === 'summer' ? 3 : 1);

      // Special channels: a former club calling you back, Saudi / MLS money
      const special = [homeComingOffer(state, windowType), formerClubOffer(state, windowType, ctx), richLeagueOffer(state, windowType, ctx)].filter(Boolean);
      const taken = new Set(special.map(o => o.clubId));
      for (const pickd of weightedSample(scored.filter(x => !taken.has(x.id)), targetCount)) {
        const target = getClub(state, pickd.id);
        const isLoan = !onLoan && (p.age <= 22 || p.wantsLoan) && pickd.stepDown && (ctx.minutesShare < 0.6 || p.wantsLoan || Math.random() < 0.3);
        const offer = buildPlayerOffer(state, target, false, isLoan);
        offer.interestNote = isLoan ? `Gelişimin için düzenli süre vermek istiyorlar (kiralık). ${pickd.needNote}` : `${pickd.note}. ${pickd.needNote.charAt(0).toLocaleUpperCase('tr-TR') + pickd.needNote.slice(1)}.`;
        if (!isLoan) offer.tag = pickd.radar ? 'radar' : pickd.prospect ? 'prospect' : null;
        offers.push(offer);
      }
      offers.push(...special.slice(0, windowType === 'summer' ? 2 : 1));
      // A rich club simply pays your release clause
      const rc = p.contract && p.contract.releaseClause;
      if (rc && !onLoan && windowType === 'summer' && ctx.avg >= 7.15) {
        const payers = scored.filter(x => { const c = getClub(state, x.id); return c.strength >= curClub.strength + 5 && clubMaxFee(state, x.id) >= rc && !offers.some(o => o.clubId === x.id); });
        if (payers.length && Math.random() < clamp(0.12 + (ctx.avg - 7.15) * 0.6, 0, 0.45)) {
          const t = getClub(state, pick(payers.slice(0, 5)).id);
          const off = buildPlayerOffer(state, t, false, false);
          off.transferFee = rc; off.tag = 'clause';
          off.interestNote = `${t.name} serbest kalma bedelini (${formatEuro(rc)}) yatırmaya hazır. Bu madde yüzünden kulübün pazarlık bile yapamaz; karar tamamen senin.`;
          offers.push(off);
        }
      }
      applyMarketRealism(state, offers, windowType, ctx);
    } else {
      const m = state.manager;
      const maxTier = state.licenseLevel >= 3 ? 1 : state.licenseLevel >= 2 ? 2 : 3;
      const curCountry = curClub.country;
      const homeCountry = D.COUNTRIES[state.nationality] ? state.nationality : curCountry;
      const level = m.rating + (state.reputation - 45) * 0.25;
      const cands = [];
      for (const id of allIds) {
        const dyn = state.world.clubs[id];
        const meta = getClubMeta(id);
        if (dyn.t < maxTier) continue;
        const diff = dyn.s - level;
        if (diff < -10 || diff > 7) continue;
        const same = meta.country === curCountry || meta.country === homeCountry;
        if (!same) {
          // Foreign boards only hire coaches with a name, and only for top-two divisions
          if (dyn.t > 2 || state.reputation < 55) continue;
          const lang = D.COUNTRIES[meta.country]?.lang || 'EN';
          if ((state.languages[lang] || 0) < 2 && (state.languages.EN || 0) < 3) continue;
        }
        let w = same ? 5 : 0.8;
        w *= Math.exp(-Math.pow(diff - 1, 2) / 40);
        if (state.sacked) w *= dyn.s <= curClub.strength ? 1.5 : 0.6; // sacked coaches step down
        cands.push({ id, w });
      }
      const rankNow = getUserLeagueRank(state);
      const groupN = getClubGroupIds(state, state.clubId).length || 18;
      const goodSeason = rankNow <= Math.ceil(groupN / 3) || m.rating >= 70;
      const count = state.sacked ? 3
        : windowType === 'summer' ? (goodSeason ? 2 : (Math.random() < 0.5 ? 1 : 0))
        : (goodSeason && Math.random() < 0.3 ? 1 : 0);
      for (const c of weightedSample(cands, count)) {
        const target = getClub(state, c.id);
        offers.push({
          id: uid('off'), type: 'manager_job', clubId: target.id, clubName: target.name,
          leagueName: target.leagueName, country: target.country, tier: target.tier,
          annualSalary: Math.round(estimateAnnualSalary(target.strength + 2, target.tier, target.country) * 1.2 / 500) * 500,
          contractYears: randInt(2, 3), budget: target.budget,
          expectation: target.finance >= 4 ? 'İlk 3 & Kupa' : target.finance >= 3 ? 'Üst Sıralar' : 'Ligde Kalma',
          patience: randInt(60, 85), walkedAway: false
        });
      }
    }
    return offers;
  }

  /* -------------------- CONTRACT CLAUSES (V6.8) -------------------- */
  const CLAUSE_COUNTRIES = { ES: 1, PT: 1 }; // release clause is mandatory by law / custom
  const PROMISE_LABEL = { first: 'İlk 11 garantisi', rotation: 'Rotasyon garantisi' };

  function buildClauses(state, targetClub, starterChance, isLoan, annualSalary, transferFee) {
    if (isLoan) return {};
    const p = state.player;
    const c = {};
    const val = Math.max(p.value || 0, 250000);
    if (CLAUSE_COUNTRIES[targetClub.country] || Math.random() < 0.42) {
      const mult = targetClub.strength >= 84 ? rand(3.2, 5.5) : targetClub.strength >= 76 ? rand(2.4, 4) : rand(1.6, 2.8);
      c.releaseClause = Math.round(Math.max(val * mult, (transferFee || 0) * 1.5) / 50000) * 50000;
    }
    if (starterChance >= 72 && Math.random() < 0.6) c.promise = 'first';
    else if (starterChance >= 45 && Math.random() < 0.45) c.promise = 'rotation';
    c.appBonus = Math.round(annualSalary * rand(0.004, 0.011) / 100) * 100;
    if (['ST', 'W', 'CAM', 'CM'].includes(p.pos)) c.gaBonus = Math.round(annualSalary * rand(0.006, 0.018) / 100) * 100;
    else c.csBonus = Math.round(annualSalary * rand(0.005, 0.012) / 100) * 100;
    c.titleBonus = Math.round(annualSalary * rand(0.08, 0.25) / 500) * 500;
    if (targetClub.tier <= 2 && (state.world.clubs[targetClub.id]?.f || 2) <= 3 && Math.random() < 0.55) c.relegation = Math.random() < 0.5 ? 'release' : 'cut';
    if ((p.age >= 29 || Math.random() < 0.3) && Math.random() < 0.55) c.autoExtendApps = pick([20, 25, 30]);
    return c;
  }

  function clauseList(c) {
    if (!c) return [];
    const out = [];
    if (c.releaseClause) out.push({ k: 'clause', t: `Serbest kalma bedeli ${formatEuro(c.releaseClause)}` });
    if (c.promise) out.push({ k: 'promise', t: PROMISE_LABEL[c.promise] + (c.promiseBroken ? ' (çiğnendi)' : '') });
    if (c.appBonus) out.push({ k: 'bonus', t: `Maç primi ${formatEuro(c.appBonus)}` });
    if (c.gaBonus) out.push({ k: 'bonus', t: `Gol/asist primi ${formatEuro(c.gaBonus)}` });
    if (c.csBonus) out.push({ k: 'bonus', t: `Gol yememe primi ${formatEuro(c.csBonus)}` });
    if (c.titleBonus) out.push({ k: 'bonus', t: `Şampiyonluk primi ${formatEuro(c.titleBonus)}` });
    if (c.relegation) out.push({ k: 'releg', t: c.relegation === 'release' ? 'Küme düşerse serbest' : 'Küme düşerse maaş %30 düşer' });
    if (c.autoExtendApps) out.push({ k: 'ext', t: `${c.autoExtendApps} maçta +1 yıl otomatik uzama${c.extended ? ' (devrede)' : ''}` });
    return out;
  }

  // Called after every played match
  function applyMatchBonuses(state, played, goals, assists, cleanSheet) {
    const p = state.player, c = p.contract;
    if (!c || !played) return;
    let b = c.appBonus || 0;
    if (c.gaBonus) b += c.gaBonus * (goals + assists);
    if (c.csBonus && cleanSheet) b += c.csBonus;
    if (b > 0) {
      state.finance.cash += b;
      p.seasonStats.bonusEarned = (p.seasonStats.bonusEarned || 0) + b;
    }
    const st = p.seasonStats;
    if (c.autoExtendApps && st.apps === c.autoExtendApps && p.contractYears <= 1 && c.extended !== state.season) {
      c.extended = state.season;
      p.contractYears += 1;
      addFeed(state, { title: 'Sözleşmen Otomatik Uzadı', body: `Bu sezon ${c.autoExtendApps}. maçına çıktın; sözleşmendeki madde gereği kontratın 1 yıl uzadı.`, tone: 'positive' });
    }
  }

  // Playing-time promise: checked twice a season
  function checkPromise(state) {
    const p = state.player, c = p.contract;
    if (!c || !c.promise || c.promiseBroken || state.mode !== 'player') return;
    if (state.week !== 18 && state.week !== 36) return;
    const st = p.seasonStats;
    const avail = (st.apps || 0) + (st.benchApps || 0) + (st.squadOut || 0);
    if (avail < 8) return;
    const share = (st.starts || 0) / avail;
    const need = c.promise === 'first' ? 0.5 : 0.25;
    if (share < need) {
      c.promiseBroken = true;
      p.freeToLeave = { season: state.season, why: 'promise' };
      addFeed(state, {
        title: 'Süre Garantisi Çiğnendi',
        body: `Sözleşmendeki "${PROMISE_LABEL[c.promise]}" maddesine rağmen maçların sadece %${Math.round(share * 100)}'ine ilk 11 başladın. Menajerin: "Artık kulüp önünde duramaz; transfer pencerelerinde ayrılık hakkın var ve bonservisin düşük tutulmak zorunda."`,
        tone: 'warning'
      });
    }
  }

  // Season end: title bonus; relegation clause handled at promotions
  function seasonEndContractBonuses(state, wonLeague) {
    const p = state.player, c = p.contract;
    if (!c || !c.titleBonus || !wonLeague) return;
    state.finance.cash += c.titleBonus;
    addFeed(state, { title: 'Şampiyonluk Primi', body: `Sözleşmendeki şampiyonluk primi hesabına yattı: ${formatEuroFull(c.titleBonus)}.`, tone: 'positive' });
  }

  function applyRelegationClause(state, tierBefore) {
    const p = state.player, c = p.contract;
    const club = getCurrentClub(state);
    if (!c || !c.relegation || club.tier <= tierBefore || p.loan) return;
    if (c.relegation === 'cut') {
      p.salary = Math.round(p.salary * 0.7 / 500) * 500;
      addFeed(state, { title: 'Küme Düşme Maddesi: Maaş İndirimi', body: `${club.name} küme düştü; sözleşmendeki madde gereği maaşın %30 azaldı (${formatEuroFull(p.salary)}/yıl).`, tone: 'negative' });
    } else {
      p.freeToLeave = { season: state.season, why: 'relegation', free: true };
      addFeed(state, { title: 'Küme Düşme Maddesi: Serbestsin', body: `${club.name} küme düştü. Sözleşmendeki madde sayesinde bu yaz bonservissiz ayrılabilirsin; teklif yapan kulüpler bonservis ödemeyecek.`, tone: 'milestone' });
    }
  }

  function buildPlayerOffer(state, targetClub, isRenewal, isLoan) {
    const p = state.player;
    const curClub = getCurrentClub(state);
    const tactic = getTactic(targetClub.manager.tacticId);
    const fits = tactic.favoredPos.includes(p.pos);
    const managerWants = isRenewal ? (p.trust >= 60) : (fits && Math.random() < 0.65);
    const opinion = managerWants ? 'Yüksek (Hoca Bizzat İstedi)' : Math.random() < 0.55 ? 'Orta (Rotasyon Planı)' : 'Düşük (Yönetim / Fırsat)';
    const startTrust = managerWants ? randInt(66, 78) : opinion.startsWith('Orta') ? randInt(52, 62) : randInt(38, 48);

    // Pull REAL position competitors from target club's Transfermarkt roster!
    const realSamePos = (targetClub.realPlayers || []).filter(rp => rp[1] === p.pos).map(rp => ({ name: rp[0], age: rp[2], ovr: rp[3] }));
    const competitors = realSamePos.slice(0, 2);
    while (competitors.length < 2) {
      competitors.push({ name: randomPersonName(targetClub.country), age: randInt(20, 31), ovr: clamp(targetClub.strength + randInt(-4, 3), 52, 89) });
    }
    competitors.sort((a, b) => b.ovr - a.ovr);

    const starterChance = clamp(Math.round(52 + (p.ovr - competitors[0].ovr) * 8 + (managerWants ? 14 : -8)), 10, 96);
    const roleLabel = starterChance >= 72 ? `Asıl ${D.POSITIONS[p.pos].name}` : starterChance >= 45 ? `Rotasyon ${D.POSITIONS[p.pos].name}` : `Yedek / Gelişim`;

    const freeAgent = (p.contractYears <= 1 && state.week >= 42) || !!(p.freeToLeave && p.freeToLeave.free && p.freeToLeave.season >= state.season - 1);
    const transferFee = (isRenewal || freeAgent || isLoan) ? 0 : Math.round(p.value * rand(0.90, 1.28) / 5000) * 5000;
    const buyOptionFee = isLoan ? Math.round(p.value * 1.15 / 5000) * 5000 : 0;
    const salaryLevel = p.age <= 21 ? Math.min(Math.max(p.ovr, targetClub.strength - 2), p.ovr + 4) : p.age <= 23 ? Math.min(Math.max(p.ovr, targetClub.strength - 2), p.ovr + 6) : Math.max(p.ovr, targetClub.strength - 2);
    const annualSalary = Math.round(estimateAnnualSalary(salaryLevel, targetClub.tier, targetClub.country) * (isRenewal ? 1.05 : rand(0.95, 1.22)) / 500) * 500;
    const signingBonus = Math.round(annualSalary * (freeAgent ? rand(0.35, 0.70) : rand(0.08, 0.22)) / 500) * 500;
    const sellOnPct = (!isRenewal && !freeAgent && !isLoan && curClub.tier >= 2) ? pick([10, 15, 20]) : 0;

    const targetLang = D.COUNTRIES[targetClub.country]?.lang || 'EN';
    const clauses = buildClauses(state, targetClub, starterChance, isLoan, annualSalary, transferFee);
    return {
      clauses,
      id: uid('off'), type: isRenewal ? 'renewal' : (isLoan ? 'loan' : 'transfer'),
      clubId: targetClub.id, clubName: targetClub.name, leagueName: targetClub.leagueName,
      country: targetClub.country, tier: targetClub.tier,
      managerName: targetClub.manager.name, managerOpinion: opinion, startTrust,
      tacticName: tactic.name, roleText: `${tactic.formation} · ${roleLabel}`,
      competitors, starterChance, transferFee, buyOptionFee, annualSalary, signingBonus, sellOnPct,
      contractYears: isLoan ? 1 : randInt(2, 4),
      upperLeagueShockWarning: !isRenewal && ((curClub.tier - targetClub.tier >= 2) || (targetClub.strength - p.ovr >= 6)),
      languageWarning: (state.languages[targetLang] || 0) < 3,
      targetLangName: D.LANGUAGES[targetLang]?.name || 'Yabancı Dil',
      patience: randInt(62, 86), negotiationRounds: 0, walkedAway: false
    };
  }

  function negotiateOffer(state, offerId, demand) {
    const offer = state.offers.find(o => o.id === offerId);
    if (!offer || offer.walkedAway) return { status: 'walked', msg: 'Kulüp masadan kalktı.' };
    const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const reqSal = Math.max(offer.annualSalary, Math.round(demand.salary));
    const reqBonus = Math.max(0, Math.round(demand.signingBonus || 0));
    const reqFee = Math.max(offer.transferFee, Math.round(demand.transferFee || offer.transferFee));

    const salRatio = reqSal / Math.max(1, offer.annualSalary);
    const bonusRatio = reqBonus / Math.max(5000, offer.signingBonus || 10000);
    const feeRatio = offer.transferFee > 0 ? reqFee / offer.transferFee : 1;

    const greed = (salRatio - 1) * 100 + Math.max(0, bonusRatio - 1) * 24 + (feeRatio - 1) * 55;
    const leverage = state.mode === 'player'
      ? (state.player.form - 60) * 0.4 + agent.negotiationBonus + (state.player.isCaptain ? 6 : 0)
      : (state.manager.attrs.negotiation - 55) * 0.7;
    const effGreed = greed - leverage;

    offer.negotiationRounds++;
    offer.patience -= Math.round(Math.max(15, effGreed * 1.15));

    if (offer.patience <= 0 || salRatio > 1.75) {
      offer.walkedAway = true;
      addFeed(state, { title: `Pazarlık Çöktü: ${offer.clubName}`, body: `Taleplerin bütçeyi aştı; ${offer.clubName} masadan kalktı.`, tone: 'negative' });
      saveToSlot(state);
      return { status: 'walked', msg: `${offer.clubName} taleplerini fazla buldu ve masadan kalktı!` };
    }
    if (effGreed <= 14) {
      offer.annualSalary = reqSal; offer.signingBonus = reqBonus; offer.transferFee = reqFee;
      if (demand.contractYears) offer.contractYears = demand.contractYears;
      saveToSlot(state);
      return { status: 'accepted', msg: `${offer.clubName} yeni şartlarını kabul etti! İmzayı atabilirsin.` };
    }
    offer.annualSalary = Math.round((offer.annualSalary + reqSal) / 2 / 500) * 500;
    offer.signingBonus = Math.round((offer.signingBonus + reqBonus) / 2 / 500) * 500;
    if (offer.transferFee > 0) offer.transferFee = Math.round((offer.transferFee + reqFee) / 2 / 5000) * 5000;
    saveToSlot(state);
    return { status: 'counter', msg: `${offer.clubName} orta yol önerdi: ${formatEuroFull(offer.annualSalary)}/yıl + ${formatEuroFull(offer.signingBonus)} imza parası. (Sabır %${Math.max(5, offer.patience)})` };
  }

  function acceptOffer(state, offerId, silent = false) {
    const offer = state.offers.find(o => o.id === offerId);
    if (!offer || offer.walkedAway) return false;
    const oldClub = getCurrentClub(state);
    const newClub = getClub(state, offer.clubId);

    if (state.mode === 'player') {
      const p = state.player;
      if (offer.preContract && state.week < MAX_WEEK) {
        // Bosman pre-contract: you stay until the season ends, then join for free
        p.preContract = { ...offer, preContract: false, transferFee: 0, signedSeason: state.season };
        p.trust = clamp((p.trust ?? 50) - 8, 20, 99);
        p.boardRel = clamp((p.boardRel ?? 55) - 15, 0, 100);
        state.offers = [];
        addFeed(state, { title: `Ön sözleşme: ${offer.clubName}`, body: `${offer.clubName} ile bonservissiz ön sözleşme imzaladın. Sezon sonunda ${oldClub.name}'dan ayrılacaksın; yönetim ve hoca bu haberden pek hoşlanmadı.`, tone: 'milestone' });
        saveToSlot(state);
        return true;
      }
      if (offer.type !== 'renewal') {
        ensureSpell(state);
        if (p.spell && p.spell.clubId === state.clubId) {
          // how you leave decides whether the door stays open: a rival move burns the bridge
          p.spell.forceGood = spellGoodTerms(p) && !offer.rivalMove;
          if (offer.rivalMove) p.spell.rival = true;
        }
        closeSpell(state, offer.type);
      }
      if (offer.type === 'loan' && !p.loan) {
        // Parent club keeps your contract; you return at season end unless the buy option is used
        p.loan = {
          parentClubId: oldClub.id, parentName: oldClub.name,
          parentSalary: p.salary, parentContractYears: p.contractYears,
          buyOptionFee: offer.buyOptionFee || 0, season: state.week >= MAX_WEEK ? state.season + 1 : state.season
        };
      } else if (offer.type !== 'loan') {
        p.loan = null; // a permanent move ends any loan spell
      }
      state.clubId = newClub.id;
      p.salary = offer.annualSalary;
      p.contractYears = offer.contractYears;
      p.contractFresh = state.week >= MAX_WEEK; // signed in June → the new season shouldn't eat a year
      p.benchPenalty = offer.type === 'renewal' ? p.benchPenalty : 0;
      p.hotStreak = false;
      if (offer.type !== 'renewal') {
        p.boardRel = 58; p.squadRel = 52; p.startBoost = null; p.restNext = false; p.wantsLoan = false;
        emitSignal(state, 'newClub', { clubId: newClub.id, type: offer.type });
      }
      state.finance.cash += offer.signingBonus;
      if (offer.type !== 'loan') p.contract = { ...(offer.clauses || {}), clubId: newClub.id, since: state.season };
      if (offer.type !== 'renewal') p.freeToLeave = null;
      if (offer.type === 'renewal') { p.trust = clamp(p.trust + 10, 20, 99); p.fans = clamp(p.fans + 10, 20, 99); }
      else {
        p.trust = offer.startTrust; p.fans = offer.tag === 'former' ? 74 : offer.rivalMove ? 48 : 56; p.isCaptain = false; p.transferDemand = false;
        if (p.radar) delete p.radar[newClub.id];
        p.tacticalFit = clamp((p.tacticalFit ?? 68) - 20, 25, 100);
        p.justPromotedOrJumped = offer.upperLeagueShockWarning || (oldClub.tier - newClub.tier >= 2);
        startAdaptation(state, oldClub, newClub);
        p.newCoach = null;
        state.squad = buildRealClubSquad(newClub);
      }
      if (offer.type !== 'renewal') {
        ensureSpell(state);
        if (p.spell) { p.spell.fee = offer.transferFee || 0; p.spell.how = offer.type; p.spell.fromClub = oldClub.name; }
      }
      if (!silent) {
        addFeed(state, {
          title: offer.type === 'renewal' ? `Yeni Sözleşme: ${newClub.name}` : offer.type === 'loan' ? `KİRALIK: ${newClub.name}` : offer.tag === 'former' ? `EVE DÖNÜŞ: ${newClub.name}!` : `RESMİ TRANSFER: ${newClub.name}!`,
          body: offer.type === 'loan'
            ? `${p.loan?.parentName || oldClub.name}, seni 1 sezonluğuna ${newClub.name} (${newClub.leagueName}) takımına kiraladı. Sezon sonunda kulübüne döneceksin${offer.buyOptionFee ? ` (satın alma opsiyonu: ${formatEuroFull(offer.buyOptionFee)})` : ''}.`
            : `${newClub.name} (${newClub.leagueName}) ile yıllık ${formatEuroFull(offer.annualSalary)} net maaş ve ${formatEuroFull(offer.signingBonus)} imza parasıyla ${offer.contractYears} yıllık sözleşme imzaladın.`,
          tone: 'milestone'
        });
      }
    } else {
      state.clubId = newClub.id;
      state.manager.salary = offer.annualSalary;
      state.manager.contractYears = offer.contractYears;
      state.manager.contractFresh = state.week >= MAX_WEEK;
      state.manager.boardTrust = 68; state.manager.fans = 62;
      state.manager.tacticId = newClub.manager.tacticId || 'balanced_4231';
      state.sacked = false;
      state.squad = buildRealClubSquad(newClub);
      state.scoutList = generateScoutList(state);
      if (!silent) {
        addFeed(state, { title: `Yeni Kulübe: ${newClub.name}!`, body: `${newClub.name} ile yıllık ${formatEuroFull(offer.annualSalary)} maaşla anlaştın.`, tone: 'milestone' });
      }
    }
    state.offers = [];
    saveToSlot(state);
    return true;
  }

  /* -------------------- LIFE, LANGUAGES, INVESTMENTS, LICENSES & MANAGER HUB -------------------- */
  const LANG_COURSE_WEEKS = 8;
  // A course runs for 8 weeks: you pay up front, the new level arrives when the course is finished.
  function takeLanguageCourse(state, langCode) {
    const cur = state.languages[langCode] || 0;
    if (cur >= 5) return { error: 'Bu dilde zaten C1+ seviyesindesin.' };
    const run = state.life.course;
    if (run) return { error: `Şu an ${D.LANGUAGES[run.lang]?.name || ''} kursun devam ediyor (${run.done}/${run.weeks} hafta).` };
    if (state.life.courseCooldown > 0) return { error: `Yeni dil dersi için ${state.life.courseCooldown} hafta daha beklemelisin.` };
    const lObj = D.LANGUAGES[langCode];
    const cost = Math.round(lObj.costPerLevel * (1 + cur * 0.25));
    if (state.finance.cash < cost) return { error: `Yetersiz nakit (${formatEuroFull(cost)} gerekli).` };
    state.finance.cash -= cost;
    state.life.course = { lang: langCode, from: cur, to: cur + 1, weeks: LANG_COURSE_WEEKS, done: 0, cost };
    addFeed(state, { title: `Dil Kursu Başladı: ${lObj.name} ${D.LANG_LEVELS[cur]} → ${D.LANG_LEVELS[cur + 1]}`, body: `${formatEuroFull(cost)} ödedin. Kurs ${LANG_COURSE_WEEKS} hafta sürecek, bitince ${lObj.name} seviyen ${D.LANG_LEVELS[cur + 1]} olacak.`, tone: 'neutral' });
    saveToSlot(state);
    return { ok: true };
  }

  function tickLanguageCourse(state) {
    const c = state.life && state.life.course;
    if (!c) return;
    c.done = Math.min(c.weeks, (c.done || 0) + 1);
    if (c.done < c.weeks) return;
    const lObj = D.LANGUAGES[c.lang];
    state.languages[c.lang] = Math.max(state.languages[c.lang] || 0, c.to);
    state.life.course = null;
    addFeed(state, { title: `Dil Kursu Tamamlandı: ${lObj ? lObj.name : c.lang} → ${D.LANG_LEVELS[c.to]}`, body: `${c.weeks} haftalık kursu bitirdin. Artık ${lObj ? lObj.name : ''} seviyen ${D.LANG_LEVELS[c.to]}.`, tone: 'positive' });
  }

  function buyInvestment(state, invId) {
    const item = D.INVESTMENTS.find(i => i.id === invId);
    if (!item) return { error: 'Bulunamadı.' };
    const owned = state.finance.investments[invId] || 0;
    if (owned >= item.maxOwn) return { error: 'Maksimum adede ulaştın.' };
    if (state.finance.cash < item.cost) return { error: `Yetersiz nakit (${formatEuroFull(item.cost)} gerekli).` };
    state.finance.cash -= item.cost;
    state.finance.investments[invId] = owned + 1;
    state.finance.passiveIncome += item.annualIncome;
    if (state.mode === 'player') state.player.morale = clamp(state.player.morale + item.moraleBonus, 10, 99);
    else if (invId === 'football_academy') state.manager.attrs.youthDev = clamp(state.manager.attrs.youthDev + 4, 45, 96);
    addFeed(state, { title: `Yatırım: ${item.name}`, body: `${formatEuroFull(item.cost)} ile portföyüne eklendi.`, tone: 'positive' });
    saveToSlot(state);
    return { ok: true };
  }

  function togglePersonalStaff(state, staffId) {
    const st = D.PERSONAL_STAFF.find(s => s.id === staffId);
    if (!st) return { error: 'Bulunamadı.' };
    const active = !!state.life.staff[staffId];
    if (!active && state.finance.cash < st.annualCost * 0.5) return { error: `En az ${formatEuroFull(st.annualCost * 0.5)} nakit gerekli.` };
    state.life.staff[staffId] = !active;
    if (!active) state.finance.cash -= Math.round(st.annualCost * 0.25);
    saveToSlot(state);
    return { ok: true, active: !active };
  }

  function changeAgent(state, newAgentId) {
    const cur = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const next = D.AGENTS.find(a => a.id === newAgentId);
    if (!next || next.id === cur.id) return { error: 'Geçersiz.' };
    if (state.player.ovr < next.minOvr) return { error: `En az ${next.minOvr} OVR gerekli.` };
    if (cur.buyoutFee > 0 && state.finance.cash < cur.buyoutFee) return { error: `Fesih bedeli (${formatEuroFull(cur.buyoutFee)}) yetersiz.` };
    if (cur.buyoutFee > 0) state.finance.cash -= cur.buyoutFee;
    state.life.agentId = next.id;
    saveToSlot(state);
    return { ok: true };
  }

  function setRelationshipStage(state, idx) {
    state.life.relationshipIdx = idx;
    if (state.mode === 'player') state.player.morale = clamp(state.player.morale + 4, 10, 99);
    saveToSlot(state);
    return { ok: true };
  }

  function pursueLicense(state) {
    const nextLvl = state.licenseLevel + 1;
    const lic = D.LICENSES[nextLvl];
    if (!lic) return { error: 'Zaten UEFA Pro-Lisansa sahipsin.' };
    const age = state.mode === 'player' ? state.player.age : state.manager.age;
    if (age < lic.minAge) return { error: `${lic.name} için en az ${lic.minAge} yaş gerekli.` };
    if (state.finance.cash < lic.cost) return { error: `${formatEuroFull(lic.cost)} nakit gerekli.` };
    state.finance.cash -= lic.cost;
    state.licenseLevel = nextLvl;
    state.reputation = clamp(state.reputation + 5, 10, 99);
    if (state.mode === 'manager') { state.manager.attrs.tactics = clamp(state.manager.attrs.tactics + 3, 45, 96); state.manager.rating = calcManagerRating(state.manager.attrs); }
    addFeed(state, { title: `Diploma: ${lic.name}`, body: `${lic.name} başarıyla alındı!`, tone: 'milestone' });
    saveToSlot(state);
    return { ok: true };
  }

  /* -------------------- RETIREMENT (V6.7) -------------------- */
  // ═══════════════════════ MILESTONES · CLUB RECORDS · WORLD AWARDS ═══════════════════════
  const MILESTONES = [
    ['apps', 'resmi maç', [1, 50, 100, 200, 300, 400, 500, 600, 700, 800]],
    ['goals', 'gol', [1, 10, 25, 50, 100, 150, 200, 250, 300, 400, 500]],
    ['assists', 'asist', [25, 50, 100, 150, 200, 250]],
    ['intlCaps', 'milli maç', [1, 25, 50, 75, 100, 125, 150]],
    ['intlGoals', 'milli gol', [1, 10, 25, 50, 75]]
  ];
  function userClubTotals(state, clubId) {
    const p = state.player, ct = p.careerTotals || {};
    let apps = 0, goals = 0, assists = 0;
    for (const h of p.clubHistory || []) if (h.clubId === clubId) { apps += h.apps || 0; goals += h.goals || 0; assists += h.assists || 0; }
    if (p.spell && p.spell.clubId === clubId) { apps += (ct.apps || 0) - p.spell.apps0; goals += (ct.goals || 0) - p.spell.goals0; assists += (ct.assists || 0) - p.spell.assists0; }
    return { apps, goals, assists };
  }
  function checkMilestones(state) {
    const p = state.player, ct = p.careerTotals || {};
    const fresh = !p.msDone;
    p.msDone = p.msDone || {};
    p.milestones = p.milestones || [];
    const club = getCurrentClub(state);
    const hit = (key, label, title, body) => {
      if (p.msDone[key]) return;
      p.msDone[key] = state.season;
      if (fresh) return; // old save: mark what is already reached, silently
      p.milestones.push({ key, label, season: getSeasonLabel(state), club: club.name, age: p.age });
      if (p.milestones.length > 60) p.milestones.shift();
      addFeed(state, { title, body, tone: 'milestone' });
    };
    for (const [k, word, list] of MILESTONES) {
      const v = ct[k] || 0;
      for (const n of list) {
        if (v < n) break;
        const first = n === 1;
        const label = first ? `İlk ${word}` : `${n}. ${word}`;
        const W = word.split(' ').map(t => t.charAt(0).toLocaleUpperCase('tr') + t.slice(1)).join(' ');
        hit(`${k}${n}`, label,
          first ? `Kariyerinin İlk ${W}i!`.replace('Goli', 'Golü').replace('Maçi', 'Maçı') : `Kilometre Taşı: ${n}. ${W}`,
          first ? `${club.name} formasıyla kariyerindeki ilk ${word} kayıtlara geçti. Bu anı asla unutmayacaksın.` : `${p.age} yaşında kariyerindeki ${n}. ${word} sayısına ulaştın (${club.name}). Tebrik mesajları yağıyor.`);
      }
    }
    const cl = userClubTotals(state, club.id);
    for (const n of [100, 200, 300, 400]) if (cl.apps >= n) hit(`c_${club.id}_a${n}`, `${club.short || club.name} ile ${n}. maç`, `${club.name} Formasıyla ${n}. Maç`, `Kulüp ${n}. maçın için tören düzenledi; taraftarlar adına özel bir forma hazırladı.`);
    for (const n of [50, 100, 150]) if (cl.goals >= n) hit(`c_${club.id}_g${n}`, `${club.short || club.name} ile ${n}. gol`, `${club.name} Formasıyla ${n}. Gol`, `${club.name} tarihinde ${n} gole ulaşan nadir oyunculardan birisin.`);
  }

  // All-time club lists (legends generated once per club, user merged live)
  function ensureClubRecords(state, clubId) {
    state.clubRecords = state.clubRecords || {};
    if (state.clubRecords[clubId]) return state.clubRecords[clubId];
    const d = state.world.clubs[clubId] || { s: 65, t: 2 }, meta = getClubMeta(clubId);
    const big = clamp((d.s - 58) / 30, 0, 1.1) * (d.t === 1 ? 1 : d.t === 2 ? 0.72 : 0.55);
    const foreign = () => Math.random() < 0.22 ? pick(Object.keys(D.BIRTH_NATIONS)) : meta.country;
    const mk = (top, ratio) => {
      const out = [];
      let v = top;
      for (let i = 0; i < 10; i++) {
        out.push({ name: randomPersonName(foreign()), v: Math.round(v), era: Math.floor(randInt(1952, 2016) / 10) * 10 });
        v *= ratio * rand(0.95, 1.03);
      }
      return out.sort((a, b) => b.v - a.v);
    };
    state.clubRecords[clubId] = {
      goals: mk((70 + big * 190) * rand(0.85, 1.15), 0.88),
      apps: mk((330 + big * 290) * rand(0.9, 1.1), 0.95)
    };
    return state.clubRecords[clubId];
  }
  function getClubRecords(state, clubId) {
    if (!state.player || !clubId) return null;
    const rec = ensureClubRecords(state, clubId);
    const me = userClubTotals(state, clubId);
    const merge = (list, v) => {
      const all = list.map(x => ({ ...x })).concat(v > 0 ? [{ name: state.name, v, isUser: true }] : []);
      all.sort((a, b) => b.v - a.v || (a.isUser ? -1 : 1));
      const rank = v > 0 ? all.findIndex(x => x.isUser) + 1 : null;
      return { top: all.slice(0, 10), rank, mine: v, toTen: rank && rank <= 10 ? 0 : Math.max(0, (all[9]?.v || 0) - v + 1) };
    };
    return { clubId, club: getClubMeta(clubId).name, goals: merge(rec.goals, me.goals), apps: merge(rec.apps, me.apps) };
  }
  function checkClubRecords(state) {
    const p = state.player;
    const r = getClubRecords(state, state.clubId);
    if (!r) return;
    p.recRank = p.recRank || {};
    const prev = p.recRank[state.clubId] || {};
    for (const [k, word] of [['goals', 'golcüleri'], ['apps', 'en çok forma giyenleri']]) {
      const nr = r[k].rank;
      if (!nr) continue;
      const pr = prev[k] || 99;
      if (nr <= 10 && pr > 10 && (p.recRank.init || {})[state.clubId]) addFeed(state, { title: `Kulüp Tarihine Girdin: ${r.club}`, body: `${r.club}'in tüm zamanların ${word} listesinde ilk 10'a girdin (${nr}. sıra, ${r[k].mine}).`, tone: 'milestone' });
      if (nr === 1 && pr !== 1 && (p.recRank.init || {})[state.clubId]) addFeed(state, { title: k === 'goals' ? `${r.club} Tarihinin En Golcüsü!` : `${r.club} Formasını En Çok Giyen Oyuncu!`, body: k === 'goals' ? `${r[k].mine} golle kulübün tüm zamanların gol rekorunu kırdın. Adın kulüp müzesine yazıldı.` : `${r[k].mine} maçla kulüp tarihinde en çok forma giyen oyuncu oldun.`, tone: 'milestone' });
      prev[k] = nr;
    }
    p.recRank[state.clubId] = prev;
    p.recRank.init = p.recRank.init || {};
    p.recRank.init[state.clubId] = true;
  }

  // Your standing among every player of your league this season
  function getLeagueRanks(state) {
    const LS = state.leagueStats;
    if (!state.player || !LS || LS.key !== leagueStatsKeyFor(state, state.clubId)) return null;
    const all = Object.values(LS.players);
    const me = all.find(e => e.u);
    if (!me) return null;
    const played = Math.max(1, state.world.clubs[state.clubId]?.tb?.[0] || 0);
    const minApps = Math.max(3, Math.round(played * 0.45));
    const rk = (val, list) => 1 + list.filter(e => val(e) > val(me)).length;
    const rated = all.filter(e => e.rc && e.ap >= minApps);
    const avg = e => e.rs / e.rc;
    return {
      of: all.length, league: LS.league,
      goals: me.g ? rk(e => e.g, all) : null, assists: me.a ? rk(e => e.a, all) : null,
      ga: (me.g + me.a) ? rk(e => e.g + e.a, all) : null,
      rating: me.rc && me.ap >= minApps ? rk(avg, rated) : null, ratedOf: rated.length, minApps,
      leagueGoals: me.g || 0
    };
  }

  // World stars: the rest of the football world keeps playing
  const STAR_LEAGUE_W = { EN: 5, ES: 4, DE: 3, IT: 3, FR: 2.5, PT: 1, NL: 0.6, SA: 0.9, TR: 0.4 };
  const STAR_NATS = ['BR', 'BR', 'FR', 'FR', 'EN', 'EN', 'ES', 'ES', 'AR', 'AR', 'PT', 'DE', 'NL', 'BE', 'IT', 'HR', 'NO', 'MA', 'SN', 'NG', 'UY', 'CO', 'PL', 'DK', 'EG', 'KR', 'JP', 'TR', 'RS', 'CI', 'GE', 'US'];
  const STAR_POS = ['ST', 'ST', 'ST', 'W', 'W', 'W', 'CAM', 'CAM', 'CM', 'CM', 'CDM', 'CB', 'CB', 'FB', 'GK'];
  function topClubsOf(state, cc, n) {
    const L = state.world.leagues[cc]?.[1];
    if (!L) return [];
    return L.clubIds.slice().sort((a, b) => state.world.clubs[b].s - state.world.clubs[a].s).slice(0, n);
  }
  function pickStarClub(state) {
    const tot = Object.values(STAR_LEAGUE_W).reduce((a, b) => a + b, 0);
    let r = Math.random() * tot;
    let cc = 'EN';
    for (const [k, w] of Object.entries(STAR_LEAGUE_W)) { r -= w; if (r <= 0) { cc = k; break; } }
    const c = topClubsOf(state, cc, cc === 'EN' ? 6 : 4);
    return c.length ? pick(c) : pick(topClubsOf(state, 'EN', 6));
  }
  function makeWorldStar(state, young) {
    const nat = pick(STAR_NATS);
    const age = young ? randInt(19, 22) : randInt(21, 32);
    const ovr = young ? randInt(79, 84) : randInt(81, 91);
    return { id: uid('ws'), name: randomPersonName(nat), nat, pos: pick(STAR_POS), age, ovr, peak: clamp(ovr + (age <= 23 ? randInt(3, 8) : age <= 27 ? randInt(0, 3) : 0), ovr, 94), clubId: pickStarClub(state), wins: 0, shoes: 0 };
  }
  function ensureWorldStars(state) {
    if (!state.worldStars || !state.worldStars.length) state.worldStars = Array.from({ length: 30 }, () => makeWorldStar(state, false));
    return state.worldStars;
  }
  const ATT_SHARE = { ST: 1, W: 0.62, CAM: 0.5, CM: 0.22, CDM: 0.1, FB: 0.07, CB: 0.07, GK: 0 };
  const ballonScore = x => (x.avg - 6.6) * 55 + (x.goals + x.assists * 0.6) * 1.1 * x.coefF + x.league * 14 + x.ucl * 26 + x.intl * 20 + (x.ovr - 80) * 2.2;
  function leagueCoefF(cc, tier) {
    const c = D.COUNTRIES[cc]?.uefaCoeff || 0.9;
    return Math.pow(c / 1.38, 1.5) * (NON_EURO[cc] ? 0.62 : 1) * (tier === 1 ? 1 : tier === 2 ? 0.35 : 0.15);
  }
  const shoeFactor = (cc, tier) => tier !== 1 || NON_EURO[cc] ? 0 : (D.COUNTRIES[cc]?.uefaCoeff || 0.9) >= 1.16 ? 2 : (D.COUNTRIES[cc]?.uefaCoeff || 0.9) >= 1.0 ? 1.5 : 1;
  function runWorldAwards(state) {
    const stars = ensureWorldStars(state);
    const sLabel = getSeasonLabel(state);
    const uclChamp = state.competitions.europe?.ucl?.champion?.id;
    const lines = [];
    for (const s of stars) {
      const meta = getClubMeta(s.clubId);
      const att = ATT_SHARE[s.pos] ?? 0.3;
      const q = s.ovr - 80;
      const apps = Math.random() < 0.15 ? randInt(12, 27) : randInt(28, 38);
      const goals = Math.max(0, Math.round(apps * att * (0.55 + q * 0.045) * rand(0.7, 1.3)));
      const assists = Math.max(0, Math.round(apps * (att * 0.3 + 0.1 + (s.pos === 'CAM' || s.pos === 'W' ? 0.14 : s.pos === 'CM' ? 0.08 : 0)) * (0.6 + q * 0.04) * rand(0.7, 1.3)));
      const tier = state.world.clubs[s.clubId]?.t || 1;
      const x = {
        id: s.id, name: s.name, nat: s.nat, pos: s.pos, club: meta.name, clubId: s.clubId, ovr: s.ovr,
        apps, goals, assists, leagueGoals: Math.round(goals * rand(0.7, 0.85)), avg: Number((6.72 + q * 0.055 + rand(-0.2, 0.25) + (s.pos === 'GK' ? -0.15 : 0)).toFixed(2)),
        league: state.world.lastStandings?.[meta.country]?.[0] === s.clubId ? 1 : 0, ucl: uclChamp === s.clubId ? 1 : 0, intl: 0,
        coefF: leagueCoefF(meta.country, tier), shoeF: shoeFactor(meta.country, tier)
      };
      lines.push(x);
    }
    let me = null;
    if (state.mode === 'player' && state.player) {
      const p = state.player, st = p.seasonStats || {}, club = getCurrentClub(state);
      const lr = getLeagueRanks(state);
      me = {
        isUser: true, name: state.name, nat: state.nationality, pos: p.pos, club: club.name, clubId: club.id, ovr: p.ovr,
        apps: st.apps || 0, goals: st.goals || 0, assists: st.assists || 0, leagueGoals: lr ? lr.leagueGoals : Math.round((st.goals || 0) * 0.78),
        avg: st.ratingCount ? Number((st.ratingSum / st.ratingCount).toFixed(2)) : 6.0,
        league: getUserLeagueRank(state) === 1 && club.tier === 1 ? 1 : 0, ucl: uclChamp === club.id ? 1 : 0,
        intl: (state.trophies || []).some(t => t.type === 'intl' && t.season === sLabel) ? 1 : 0,
        coefF: leagueCoefF(club.country, club.tier), shoeF: shoeFactor(club.country, club.tier)
      };
      if (me.apps < 12) me.avg = Math.min(me.avg, 6.2);
      lines.push(me);
    }
    for (const x of lines) { x.score = Number(ballonScore(x).toFixed(1)); x.pts = x.leagueGoals * x.shoeF; }
    const ballonAll = lines.slice().sort((a, b) => b.score - a.score);
    const shoeAll = lines.filter(x => x.shoeF > 0).sort((a, b) => b.pts - a.pts || b.leagueGoals - a.leagueGoals);
    const slim = x => ({ name: x.name, nat: x.nat, pos: x.pos, club: x.club, goals: x.goals, assists: x.assists, leagueGoals: x.leagueGoals, avg: x.avg, score: x.score, pts: x.pts, isUser: !!x.isUser });
    const userBallon = me ? ballonAll.indexOf(me) + 1 : null;
    const userShoe = me && me.shoeF > 0 ? shoeAll.indexOf(me) + 1 : null;
    const entry = { season: sLabel, ballon: ballonAll.slice(0, 10).map(slim), shoe: shoeAll.slice(0, 10).map(slim), userBallon: userBallon && userBallon <= 20 && getCurrentClub(state).tier === 1 ? userBallon : null, userShoe: userShoe && userShoe <= 20 ? userShoe : null };
    state.worldAwards = state.worldAwards || [];
    state.worldAwards.unshift(entry);
    if (state.worldAwards.length > 15) state.worldAwards.length = 15;
    const bw = ballonAll[0], sw = shoeAll[0];
    const ws = stars.find(s => s.id === bw.id); if (ws) ws.wins++;
    const wsh = sw && stars.find(s => s.id === sw.id); if (wsh) wsh.shoes++;
    if (me) {
      const club = getCurrentClub(state);
      if (!entry.userBallon) { /* not on the shortlist */ }
      else if (userBallon === 1) {
        state.awards.push({ name: `Altın Top (${sLabel})`, season: sLabel, club: club.name });
        state.reputation = clamp(state.reputation + 15, 10, 99);
      } else if (userBallon <= 3) state.awards.push({ name: `Altın Top ${userBallon}.'si`, season: sLabel, club: club.name });
      if (userShoe === 1) { state.awards.push({ name: `Altın Ayakkabı (${me.leagueGoals} lig golü)`, season: sLabel, club: club.name }); state.reputation = clamp(state.reputation + 6, 10, 99); }
    }
    addFeed(state, {
      title: userBallon === 1 ? `ALTIN TOP SENİN! (${sLabel})` : `Altın Top ${sLabel}: ${bw.name}`,
      body: `Altın Top: ${bw.name} (${bw.club}) · 2. ${ballonAll[1].name} · 3. ${ballonAll[2].name}.${sw ? ` Altın Ayakkabı: ${sw.name} (${sw.leagueGoals} lig golü).` : ''}${me ? (entry.userBallon ? ` Sen Altın Top oylamasında ${userBallon}. sıradasın.` : ' Sen bu yıl Altın Top aday listesine giremedin.') : ''}${entry.userShoe && userShoe > 1 ? ` Altın Ayakkabı yarışında ${userShoe}. oldun.` : ''}`,
      tone: userBallon && userBallon <= 3 ? 'milestone' : 'neutral'
    });
    evolveWorldStars(state);
    return entry;
  }
  function evolveWorldStars(state) {
    const stars = ensureWorldStars(state);
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      s.age++;
      if (s.age <= 26) s.ovr = Math.min(s.peak, s.ovr + randInt(0, 2));
      else if (s.age <= 30) s.ovr = clamp(s.ovr + randInt(-1, 1), 70, 94);
      else s.ovr -= s.age >= 33 ? randInt(1, 3) : randInt(0, 2);
      if ((s.age >= 34 && Math.random() < 0.45) || s.age >= 38 || s.ovr < 78) { stars[i] = makeWorldStar(state, true); continue; }
      if (Math.random() < (s.age >= 31 ? 0.14 : 0.08)) s.clubId = s.age >= 31 && Math.random() < 0.4 ? (pick(topClubsOf(state, 'SA', 4)) || s.clubId) : pickStarClub(state);
    }
  }

  function getCareerSummary(state) {
    const p = state.player;
    if (!p) return null;
    ensureSeasonStats(p);
    const ct = p.careerTotals || {};
    const plog = (state.careerLog || []).filter(x => x.mode === 'player');
    const st = p.seasonStats;
    const curLabel = getSeasonLabel(state);
    const inProgress = st && st.apps > 0 && !plog.some(x => x.season === curLabel);
    const seasons = plog.length + (inProgress ? 1 : 0);
    let rs = 0, ra = 0;
    for (const x of plog) if (typeof x.avgRating === 'number' && x.apps) { rs += x.avgRating * x.apps; ra += x.apps; }
    if (inProgress && st.ratingCount) { rs += st.ratingSum; ra += st.ratingCount; }
    const hist = p.ovrHistory || [];
    let peakOvr = p.ovr, peakAge = p.age;
    for (const h of hist) if (h.to > peakOvr) { peakOvr = h.to; peakAge = h.age; }
    for (const x of plog) if (x.ovr > peakOvr) peakOvr = x.ovr;
    const clubs = (p.clubHistory || []).slice();
    if (p.spell) {
      const meta = getClubMeta(p.spell.clubId);
      clubs.push({ clubId: p.spell.clubId, name: meta.name, from: p.spell.from, to: state.season, apps: (ct.apps || 0) - p.spell.apps0, goals: (ct.goals || 0) - p.spell.goals0, assists: (ct.assists || 0) - p.spell.assists0, how: 'current' });
    }
    const tr = (state.trophies || []);
    const count = t => tr.filter(x => x.type === t).length;
    const trophies = { league: count('league'), cup: count('cup'), euro: count('euro'), intl: count('intl'), list: tr.slice() };
    const awards = (state.awards || []).filter(a => !/Hocası/.test(a.name));
    let best = null;
    for (const x of plog) if (!best || (x.goals + x.assists) > (best.goals + best.assists)) best = x;
    const titles = trophies.league + trophies.euro * 2 + trophies.intl * 2 + trophies.cup * 0.5;
    let legacy;
    if (peakOvr >= 87 && titles >= 5) legacy = { title: 'Futbol Efsanesi', desc: 'Adın kuşaklar boyu anılacak; nesillerin en iyilerinden biri olarak tarihe geçtin.' };
    else if (peakOvr >= 83 || (peakOvr >= 80 && titles >= 4)) legacy = { title: 'Yıldız Futbolcu', desc: 'En üst seviyede iz bıraktın; formalarınla çocuklar büyüdü.' };
    else if (peakOvr >= 76 || titles >= 3) legacy = { title: 'Saygın Kariyer', desc: 'Üst düzey liglerde yıllarca forma giydin, kupalar kaldırdın.' };
    else if (seasons >= 12) legacy = { title: 'Emektar', desc: 'Uzun ve emek dolu bir kariyer: soyunma odalarının sevilen ağabeyiydin.' };
    else legacy = { title: 'Mütevazı Kariyer', desc: 'Futbolu sevdiğin için oynadın; her maç senin için bir hatıra.' };
    const legendClub = clubs.slice().sort((a, b) => b.apps - a.apps).find(c => c.apps >= 180 || (c.to - c.from) >= 7);
    return {
      name: state.name, pos: p.pos, age: p.age, seasons,
      apps: ct.apps || 0, minutes: ct.minutes || 0, goals: ct.goals || 0, assists: ct.assists || 0,
      intlCaps: ct.intlCaps || 0, intlGoals: ct.intlGoals || 0, u21Caps: ct.u21Caps || 0,
      avgRating: ra ? Number((rs / ra).toFixed(2)) : null,
      peakOvr, peakAge, clubs, trophies, awards,
      bestSeason: best ? { season: best.season, club: best.club, goals: best.goals, assists: best.assists, avgRating: best.avgRating } : null,
      legacy, legendClub: legendClub ? legendClub.name : null,
      wealth: state.finance.cash,
      milestones: (p.milestones || []).slice(-14),
      records: [...new Set(clubs.map(c => c.clubId))].map(id => getClubRecords(state, id)).filter(r => r && ((r.goals.rank && r.goals.rank <= 10) || (r.apps.rank && r.apps.rank <= 10)))
        .map(r => ({ club: r.club, goalsRank: r.goals.rank <= 10 ? r.goals.rank : null, goals: r.goals.mine, appsRank: r.apps.rank <= 10 ? r.apps.rank : null, apps: r.apps.mine })),
      ballonBest: (state.worldAwards || []).filter(w => w.userBallon).reduce((b, w) => !b || w.userBallon < b.rank ? { rank: w.userBallon, season: w.season } : b, null),
      intlCaptain: !!p.natCaptain
    };
  }

  const RETIRE_REASONS = {
    planned: 'Sezon sonunda planladığın gibi kramponlarını astın.',
    now: 'Kendi kararınla futbolu bıraktın.',
    early: 'Genç yaşta kariyerine nokta koymaya karar verdin.',
    no_club: 'Sözleşmen bitti ve hiçbir kulüp kapını çalmadı; futbolu bırakma kararı aldın.',
    age: 'Vücudun artık profesyonel futbolun yüküne dayanamıyor; 40 yaşında kramponlarını astın.'
  };

  function finalizeRetirement(state, reason) {
    const p = state.player;
    if (!p || state.retired) return;
    const club = getCurrentClub(state);
    const summary = getCareerSummary(state);
    closeSpell(state, 'retired');
    state.retired = true;
    p.retirementPlanned = false;
    state.offers = [];
    state.activeEvent = null;
    state.retirement = {
      reason, reasonText: RETIRE_REASONS[reason] || RETIRE_REASONS.now,
      season: getSeasonLabel(state), week: state.week, age: p.age, clubId: state.clubId, clubName: club.name, summary
    };
    const legend = summary.legendClub ? ` ${summary.legendClub} taraftarı veda için tribünlere pankart astı.` : '';
    addFeed(state, {
      title: `Kramponları Astın (${p.age} yaş)`,
      body: `${RETIRE_REASONS[reason] || ''} ${summary.seasons} sezon, ${summary.apps} maç, ${summary.goals} gol, ${summary.assists} asist. Kariyer unvanın: ${summary.legacy.title}.${legend}`,
      tone: 'milestone'
    });
    saveToSlot(state);
  }

  function announceRetirement(state) {
    const p = state.player;
    if (state.mode !== 'player' || !p || state.retired) return { error: 'Şu an emeklilik açıklanamaz.' };
    if (p.age < 30) return { error: 'Sezon sonunda veda etmek için en az 30 yaşında olmalısın. Daha genç yaşta ancak hemen bırakabilirsin.' };
    if (p.retirementPlanned) return { error: 'Zaten sezon sonunda bırakacağını açıkladın.' };
    p.retirementPlanned = true;
    state.offers = [];
    p.preContract = null;
    p.fans = clamp((p.fans || 50) + 4, 10, 99);
    addFeed(state, {
      title: 'Veda Kararı Açıklandı',
      body: `Basın toplantısında bu sezonun sonunda futbolu bırakacağını açıkladın. ${getCurrentClub(state).name} taraftarı son maçlarında seni ayakta alkışlamaya hazırlanıyor. Transfer teklifleri artık gelmeyecek.`,
      tone: 'milestone'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function cancelRetirement(state) {
    const p = state.player;
    if (!p || !p.retirementPlanned) return { error: 'Açıklanmış bir veda kararı yok.' };
    p.retirementPlanned = false;
    p.fans = clamp((p.fans || 50) - 3, 10, 99);
    addFeed(state, { title: 'Veda Kararından Döndün', body: 'Emeklilik kararını geri aldın; "Daha verecek çok şeyim var" dedin. Basın bu dönüşü tartışıyor.', tone: 'neutral' });
    saveToSlot(state);
    return { ok: true };
  }

  function retireNow(state) {
    const p = state.player;
    if (state.mode !== 'player' || !p || state.retired) return { error: 'Şu an emekli olunamaz.' };
    finalizeRetirement(state, p.age < 30 ? 'early' : 'now');
    return { ok: true };
  }

  // End of season: forced retirement at 40, a nudge from the agent when the end is near
  function seasonEndRetirementCheck(state) {
    const p = state.player;
    if (state.mode !== 'player' || !p || state.retired) return;
    if (p.retirementPlanned) { finalizeRetirement(state, 'planned'); return; }
    if (p.age >= 40) { finalizeRetirement(state, 'age'); return; }
    if (p.age >= 33) {
      const startOvr = p.devSeason?.ovr ?? p.ovr;
      const share = getMinutesShare(state);
      if (startOvr - p.ovr >= 3 || share < 0.35 || p.age >= 36) {
        addFeed(state, {
          title: 'Menajerinden: Sonbahar Vakti',
          body: `${p.age} yaşındasın${startOvr - p.ovr >= 3 ? `, bu sezon reytingin ${startOvr} → ${p.ovr} geriledi` : ''}${share < 0.35 ? ' ve süre bulmakta zorlandın' : ''}. "Ne zaman bırakacağına sen karar ver; istersen bir sezon daha, istersen şimdi veda." (Finans & Hayat → Emeklilik)`,
          tone: 'neutral'
        });
      }
    }
  }

  function transitionToManager(state) {
    if (state.mode === 'manager') return { error: 'Zaten Teknik Direktörsün.' };
    if (state.player.age < 26) return { error: 'En az 26 yaşında olmalısın.' };
    const p = state.player;
    const base = clamp(Math.round(52 + (p.attrs.mental - 55) * 0.35 + (D.LICENSES[state.licenseLevel]?.repBonus || 0) * 0.45), 52, 80);
    state.mode = 'manager';
    state.retired = false;
    state.manager.age = p.age;
    state.manager.attrs = {
      tactics: clamp(base + randInt(-2, 4), 50, 84), manManagement: clamp(base + (p.isCaptain ? 5 : 1), 50, 84),
      youthDev: clamp(base + (state.finance.investments.football_academy ? 6 : 0), 50, 84),
      negotiation: clamp(base + randInt(-2, 4), 50, 84), media: clamp(base + Math.round(state.reputation * 0.12), 50, 84)
    };
    state.manager.rating = calcManagerRating(state.manager.attrs);
    state.manager.boardTrust = 70; state.manager.fans = clamp(p.fans + 8, 50, 95); state.manager.squadMorale = 74;
    if (state.licenseLevel === 0) state.licenseLevel = 1;
    const club = getCurrentClub(state);
    state.manager.salary = Math.round(estimateAnnualSalary(club.strength + 2, club.tier, club.country) * 1.1 / 500) * 500;
    state.squad = buildRealClubSquad(club);
    state.scoutList = generateScoutList(state);
    state.activeEvent = null;
    addFeed(state, { title: 'TEKNİK DİREKTÖRLÜK BAŞLADI!', body: `${club.name} seni yeni teknik direktörü olarak göreve getirdi (Hoca Puanı: ${state.manager.rating}).`, tone: 'milestone' });
    saveToSlot(state);
    return { ok: true };
  }

  function setManagerTactic(state, tacticId) { state.manager.tacticId = tacticId; saveToSlot(state); }

  function inquireMarketPrice(state, playerId) {
    const pl = state.squad.find(x => x.id === playerId);
    if (!pl) return { error: 'Oyuncu bulunamadı.' };
    if (pl.marketInquired) return { error: 'Bu oyuncu için zaten fiyat yoklaması çekildi.' };
    pl.marketInquired = true; pl.isListed = true;
    let crisisNote = '';
    if (pl.isCaptain || pl.isCloseAlly) {
      const hit = pl.isCaptain ? 13 : 8;
      state.manager.squadMorale = clamp(state.manager.squadMorale - hit, 15, 99);
      state.squad.forEach(t => { t.morale = clamp(t.morale - (pl.isCaptain ? 10 : 6), 20, 98); });
      pl.morale = clamp(pl.morale - 22, 15, 95); pl.happiness = 'Öfkeli (Satılık)';
      crisisNote = pl.isCaptain
        ? ` SOYUNMA ODASI KRİZİ: Kaptan ${pl.name}'i piyasaya sürmen tepki yarattı! (Moral -${hit})`
        : ` Yakın çevresi ${pl.name}'in satılığa çıkarılmasına tepki gösterdi! (Moral -${hit})`;
    } else { pl.morale = clamp(pl.morale - 10, 20, 95); }

    const buyerId = pick(Object.keys(state.world.clubs).filter(id => id !== state.clubId));
    const buyerName = getClubMeta(buyerId).name;
    const bidAmount = Math.round(pl.value * rand(0.82, 1.28) / 5000) * 5000;
    state.manager.pendingBids.push({ id: uid('bid'), playerId: pl.id, playerName: pl.name, playerPos: pl.pos, playerOvr: pl.ovr, buyerName, amount: bidAmount });
    addFeed(state, { title: `Fiyat Yoklaması: ${pl.name} → ${formatEuro(bidAmount)}`, body: `${buyerName}, ${formatEuroFull(bidAmount)} teklif etti.${crisisNote}`, tone: crisisNote ? 'warning' : 'neutral' });
    saveToSlot(state);
    return { ok: true, bidAmount, buyerName, crisisNote };
  }

  function acceptSquadBid(state, bidId) {
    const idx = state.manager.pendingBids.findIndex(b => b.id === bidId);
    if (idx === -1) return { error: 'Teklif bulunamadı.' };
    const bid = state.manager.pendingBids[idx];
    state.squad = state.squad.filter(p => p.id !== bid.playerId);
    state.manager.pendingBids.splice(idx, 1);
    state.world.clubs[state.clubId].b += bid.amount;
    addFeed(state, { title: `Satış: ${bid.playerName} (${formatEuro(bid.amount)})`, body: `${bid.buyerName} kulübüne satıldı.`, tone: 'positive' });
    saveToSlot(state);
    return { ok: true };
  }

  function talkToSquadPlayer(state, playerId) {
    const pl = state.squad.find(x => x.id === playerId);
    if (!pl) return { error: 'Bulunamadı.' };
    const ok = Math.random() < clamp(0.35 + (state.manager.attrs.manManagement - 50) * 0.015, 0.25, 0.90);
    if (ok) {
      pl.morale = clamp(pl.morale + 18, 25, 96); pl.happiness = 'İkna Oldu';
      state.manager.attrs.manManagement = clamp(state.manager.attrs.manManagement + 1, 45, 96);
      state.manager.rating = calcManagerRating(state.manager.attrs);
      saveToSlot(state);
      return { ok: true, success: true, msg: `${pl.name} görüşmeden ikna olarak ayrıldı!` };
    }
    pl.morale = clamp(pl.morale - 6, 15, 90);
    saveToSlot(state);
    return { ok: true, success: false, msg: `${pl.name} ikna olmadı, hâlâ süre istiyor.` };
  }

  function signScoutPlayer(state, scoutId, asLoan = false) {
    const idx = state.scoutList.findIndex(s => s.id === scoutId);
    if (idx === -1) return { error: 'Bulunamadı.' };
    const sc = state.scoutList[idx];
    const dyn = state.world.clubs[state.clubId];
    const cost = asLoan ? sc.loanFee : sc.fee;
    if (dyn.b < cost) return { error: `Bütçe yetersiz (${formatEuro(cost)} gerekli).` };
    dyn.b -= cost;
    state.squad.push({
      id: uid('pl'), name: sc.name, nat: sc.nat, pos: sc.pos, age: sc.age, ovr: sc.ovr, potential: sc.potential,
      key1: sc.ovr + 2, key2: sc.ovr, morale: 85, happiness: asLoan ? 'Kiralık' : 'Yeni Transfer',
      salary: sc.salary, value: sc.fee, contractYears: asLoan ? 1 : 3, isCaptain: false, isCloseAlly: false,
      isListed: false, marketInquired: false, isReal: sc.isReal, goals: 0, assists: 0, apps: 0
    });
    state.scoutList.splice(idx, 1);
    addFeed(state, { title: `${asLoan ? 'Kiralık' : 'Yeni'} Transfer: ${sc.name} (OVR ${sc.ovr})`, body: `${sc.sourceClub} kulübünden ${formatEuroFull(cost)} bedelle kadroya katıldı.`, tone: 'positive' });
    saveToSlot(state);
    return { ok: true };
  }

  function requestBudgetIncrease(state) {
    const dyn = state.world.clubs[state.clubId];
    const m = state.manager;
    if (Math.random() < clamp(0.25 + (m.boardTrust - 50) * 0.015 + (m.attrs.negotiation - 55) * 0.01, 0.15, 0.85)) {
      const add = Math.round(dyn.b * rand(0.22, 0.40) + (dyn.t === 1 ? 800000 : dyn.t === 2 ? 180000 : 45000));
      dyn.b += add; m.boardTrust = clamp(m.boardTrust - 4, 10, 99);
      saveToSlot(state);
      return { ok: true, success: true, msg: `Yönetim +${formatEuro(add)} ek bütçe onayladı!` };
    }
    m.boardTrust = clamp(m.boardTrust - 10, 10, 99);
    saveToSlot(state);
    return { ok: true, success: false, msg: 'Yönetim talebini reddetti (Güven -10).' };
  }

  function distributePersonalBonus(state) {
    const club = getCurrentClub(state);
    const amount = club.tier === 1 ? 80000 : club.tier === 2 ? 25000 : 10000;
    if (state.finance.cash < amount) return { error: `Şahsi nakit yetersiz (${formatEuroFull(amount)} gerekli).` };
    state.finance.cash -= amount;
    state.manager.squadMorale = clamp(state.manager.squadMorale + 12, 20, 99);
    state.manager.teamFormBoost += 4;
    state.squad.forEach(p => { p.morale = clamp(p.morale + 10, 20, 99); });
    saveToSlot(state);
    return { ok: true, amount };
  }

  function investInClubOwnership(state) {
    const club = getCurrentClub(state);
    const rule = D.COUNTRIES[club.country].ownershipRule;
    const curPct = state.manager.clubShares[club.id] || 0;
    const maxPct = rule === '50+1' ? 24.9 : rule === 'dernek' ? 15 : 49;
    if (curPct >= maxPct) return { error: rule === '50+1' ? `50+1 Kuralı gereği azınlık hisse tavanına (%${maxPct}) ulaştın.` : `Ortaklık sınırına (%${maxPct}) ulaştın.` };
    const val = club.tier === 1 ? club.finance * 18000000 : club.tier === 2 ? club.finance * 3500000 : club.finance * 650000;
    const cost = Math.round(val * 0.05 / 5000) * 5000;
    if (state.finance.cash < cost) return { error: `%5 hisse için ${formatEuroFull(cost)} gerekli.` };
    state.finance.cash -= cost;
    const newPct = Math.min(maxPct, Number((curPct + 5).toFixed(1)));
    state.manager.clubShares[club.id] = newPct;
    state.manager.boardTrust = clamp(state.manager.boardTrust + 12, 10, 99);
    state.world.clubs[club.id].b += Math.round(cost * 0.45);
    saveToSlot(state);
    return { ok: true, newPct, cost };
  }

  /* -------------------- SAVE SYSTEM -------------------- */
  function saveToSlot(state) {
    try {
      localStorage.setItem(`${SLOT_PREFIX}${state.slot ?? 0}`, JSON.stringify(state));
      return true;
    } catch (e) { console.warn('Save failed:', e); return false; }
  }
  function loadSlot(slot) {
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      parsed.slot = slot;
      ensurePlayerFM(parsed);
      settleActiveEventQuietly(parsed);
      return parsed;
    } catch { return null; }
  }
  function deleteSlot(slot) { localStorage.removeItem(`${SLOT_PREFIX}${slot}`); }
  function listSlots() {
    const out = [];
    for (let i = 0; i < 3; i++) {
      const st = loadSlot(i);
      if (st && st.version === 2) {
        const club = getClub(st, st.clubId);
        out.push({
          slot: i, empty: false, name: st.name, mode: st.mode, retired: !!st.retired,
          clubName: club?.name || '—', leagueName: club?.leagueName || '—', club,
          season: getSeasonLabel(st), date: getDateLabel(st),
          ovr: st.mode === 'player' ? st.player.ovr : st.manager.rating,
          age: st.mode === 'player' ? st.player.age : st.manager.age
        });
      } else { out.push({ slot: i, empty: true }); }
    }
    return out;
  }
  function exportStateJson(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kariyer27_${state.name.toLowerCase().replace(/\s+/g, '_')}_${state.season}_w${state.week}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function importStateJson(jsonText, targetSlot) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !parsed.world || !parsed.clubId || parsed.version !== 2) throw new Error('Geçersiz veya eski sürüm Kariyer 27 kayıt dosyası.');
    parsed.slot = targetSlot;
    ensurePlayerFM(parsed);
    saveToSlot(parsed);
    return parsed;
  }

  global.KariyerEngine = {
    MAX_WEEK,
    getClubMeta, getClub, getCurrentClub, getTactic,
    getWeekCalendar, getDateLabel, getSeasonLabel,
    getNextMatchInfo, getUpcomingFixtures,
    getSortedTable, getClubLeagueRank, getClubGroupIds, getLeagueLeaders, leagueGroups, groupLabel, getUserLeagueRank,
    formatEuro, formatEuroFull, randomPersonName,
    generateFMAttrs, calcRoleStars, buildInspectablePlayer, ensurePlayerFM,
    ensureSeasonStats, calcStartChance, getSelectionOutlook, getSeasonSummary,
    applyOutcome, emitSignal, absWeek, talkTick, getPlayerVisibility, getSwapCounts, getMinutesShare, getPlayerSeasonAvg, recentPlayedRatings,
    buildPlayerOffer,
    createNewCareer, advanceWeek, quickSimWeeks,
    resolveEventChoice, negotiateOffer, acceptOffer,
    takeLanguageCourse, buyInvestment, togglePersonalStaff, changeAgent,
    toggleTrainingTarget, MAX_TRAIN_TARGETS, FM_GROUP,
    getPositionPlan, getPositionProfile, posOvr, famLevel, clauseList,
    getCareerSummary, announceRetirement, getTraitProfile, getClubRecords, getLeagueRanks, ensureWorldStars, userClubTotals, injuryPart, cancelRetirement, retireNow, setInternationalRetirement, natThreshold,
    scoutedPotential, radarStage,
    setRelationshipStage, pursueLicense, transitionToManager,
    setManagerTactic, inquireMarketPrice, acceptSquadBid, talkToSquadPlayer,
    signScoutPlayer, requestBudgetIncrease, distributePersonalBonus, investInClubOwnership,
    saveToSlot, loadSlot, deleteSlot, listSlots, exportStateJson, importStateJson
  };
})(window);
