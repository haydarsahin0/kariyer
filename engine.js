/* ==========================================================================
   KARİYER 27 — Core Simulation, Transfer Negotiation, Tournament & Manager Engine
   100% Static Vanilla JS (ES6+), localStorage 3-slot saves + JSON Export/Import
   ========================================================================== */

(function (global) {
  'use strict';

  const D = global.KariyerData;
  const SLOT_PREFIX = 'kariyer27_slot_';

  /* -------------------- UTILITY HELPERS -------------------- */
  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }
  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }
  function pick(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function uid(prefix = 'id') {
    return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
  }

  function formatEuro(amount) {
    const n = Math.round(amount || 0);
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1000000) {
      return `${sign}€${(abs / 1000000).toFixed(2).replace('.', ',')}M`;
    }
    return `${sign}€${abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }

  function formatEuroFull(amount) {
    const n = Math.round(amount || 0);
    const sign = n < 0 ? '-' : '';
    return `${sign}€${Math.abs(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
  }

  function randomPersonName(countryCode) {
    const pool = D.NAMES[countryCode] || D.NAMES.TR;
    return `${pick(pool.first)} ${pick(pool.last)}`;
  }

  function calcOvr(pos, attrs) {
    const w = D.POSITIONS[pos].weights;
    let total = 0;
    for (const k in w) {
      total += (attrs[k] || 50) * w[k];
    }
    return clamp(Math.round(total), 45, 96);
  }

  function calcManagerRating(mAttrs) {
    const vals = Object.values(mAttrs);
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    return clamp(Math.round(avg), 45, 96);
  }

  function estimateAnnualSalary(ovr, tier, countryCode) {
    const coeff = (D.COUNTRIES[countryCode]?.uefaCoeff || 1.0);
    let base = 18000;
    if (tier === 3) {
      base = 12000 + Math.max(0, ovr - 55) * 2600;
    } else if (tier === 2) {
      base = 52000 + Math.max(0, ovr - 60) * 14500;
    } else {
      if (ovr < 70) base = 220000 + (ovr - 62) * 35000;
      else if (ovr < 78) base = 550000 + (ovr - 70) * 185000;
      else if (ovr < 84) base = 2100000 + (ovr - 78) * 650000;
      else base = 6200000 + (ovr - 84) * 1250000;
    }
    return Math.round((base * coeff * rand(0.88, 1.15)) / 500) * 500;
  }

  function estimateMarketValue(ovr, age, tier, countryCode) {
    const coeff = (D.COUNTRIES[countryCode]?.uefaCoeff || 1.0);
    let base = 35000;
    if (ovr < 63) base = 40000 + (ovr - 54) * 20000;
    else if (ovr < 70) base = 220000 + (ovr - 63) * 145000;
    else if (ovr < 76) base = 1300000 + (ovr - 70) * 850000;
    else if (ovr < 82) base = 7000000 + (ovr - 76) * 3600000;
    else base = 30000000 + (ovr - 82) * 11500000;

    let ageMod = 1.0;
    if (age <= 21) ageMod = 1.30;
    else if (age <= 25) ageMod = 1.18;
    else if (age <= 28) ageMod = 1.0;
    else if (age <= 31) ageMod = 0.68;
    else if (age <= 34) ageMod = 0.35;
    else ageMod = 0.14;

    const tierMod = tier === 1 ? 1.12 : tier === 2 ? 0.86 : 0.62;
    return Math.max(15000, Math.round((base * ageMod * tierMod * coeff) / 5000) * 5000);
  }

  /* -------------------- WORLD GENERATION -------------------- */
  function buildWorld() {
    const clubs = {};
    const leagues = {};

    for (const cCode of Object.keys(D.COUNTRIES)) {
      const c = D.COUNTRIES[cCode];
      leagues[cCode] = {};
      for (const tObj of c.tiers) {
        const leagueKey = `${cCode}_${tObj.tier}`;
        const clubIds = [];
        for (const raw of tObj.clubs) {
          const [id, name, short, c1, c2, style, baseOvr, finance] = raw;
          // Slight unique variance every new career so each save plays differently!
          const strength = clamp(baseOvr + randInt(-2, 2), 54, 90);
          const tactic = pick(D.TACTICS);
          clubs[id] = {
            id,
            name,
            short,
            c1,
            c2,
            style,
            country: cCode,
            tier: tObj.tier,
            leagueName: tObj.name,
            strength,
            finance,
            budget: Math.round((finance * (tObj.tier === 1 ? 3200000 : tObj.tier === 2 ? 520000 : 95000)) * rand(0.8, 1.25)),
            manager: {
              name: randomPersonName(cCode),
              tacticId: tactic.id,
              personality: pick(['Disiplinli', 'Gençlere Güvenen', 'Sonuç Odaklı', 'Hücumcu', 'Savunma Ustası'])
            },
            managerChangedSeason: 0,
            table: freshTableRow(id)
          };
          clubIds.push(id);
        }
        leagues[cCode][tObj.tier] = {
          key: leagueKey,
          country: cCode,
          tier: tObj.tier,
          name: tObj.name,
          promote: tObj.promote,
          playout: tObj.playout,
          relegate: tObj.relegate,
          ucl: tObj.ucl,
          uel: tObj.uel,
          uecl: tObj.uecl,
          clubIds
        };
      }
    }
    return { clubs, leagues };
  }

  function freshTableRow(clubId) {
    return { clubId, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 };
  }

  function generateClubSquad(club, mode, userPlayer) {
    const template = [
      'GK', 'GK',
      'CB', 'CB', 'CB', 'CB',
      'FB', 'FB', 'FB',
      'CDM', 'CDM',
      'CM', 'CM', 'CM',
      'CAM', 'CAM',
      'W', 'W', 'W',
      'ST', 'ST', 'ST'
    ];
    const squad = [];
    let captainAssigned = false;

    template.forEach((pos, idx) => {
      const isStarterSlot = idx % 2 === 0 || pos === 'CB' || pos === 'CM';
      const age = isStarterSlot ? randInt(21, 32) : randInt(18, 30);
      const ovrBase = club.strength + (isStarterSlot ? randInt(-1, 3) : randInt(-5, 0));
      const ovr = clamp(ovrBase, 50, 91);
      const potential = clamp(ovr + (age <= 23 ? randInt(3, 11) : randInt(0, 2)), ovr, 94);
      const nat = Math.random() < 0.72 ? club.country : pick(Object.keys(D.COUNTRIES));
      const isCap = !captainAssigned && age >= 27 && isStarterSlot;
      if (isCap) captainAssigned = true;

      squad.push({
        id: uid('pl'),
        name: randomPersonName(nat),
        nat,
        pos,
        age,
        ovr,
        potential,
        key1: clamp(ovr + randInt(-3, 5), 45, 95),
        key2: clamp(ovr + randInt(-4, 4), 45, 95),
        morale: randInt(60, 86),
        happiness: isStarterSlot ? 'Mutlu' : (Math.random() < 0.28 ? 'Süre İstiyor' : 'Dengeli'),
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        value: estimateMarketValue(ovr, age, club.tier, club.country),
        contractYears: randInt(1, 4),
        isCaptain: isCap,
        isCloseAlly: !isCap && Math.random() < 0.14,
        isListed: false,
        marketInquired: false,
        goals: 0,
        assists: 0,
        apps: 0
      });
    });

    if (!captainAssigned && squad.length) {
      squad[0].isCaptain = true;
    }
    return squad;
  }

  function generateScoutList(state) {
    const club = state.world.clubs[state.clubId];
    const list = [];
    const positions = Object.keys(D.POSITIONS);
    const count = 8;
    for (let i = 0; i < count; i++) {
      const pos = positions[i % positions.length];
      const age = randInt(18, 31);
      const tierDelta = randInt(-3, 4);
      const ovr = clamp(club.strength + tierDelta, 53, 89);
      const potential = clamp(ovr + (age <= 22 ? randInt(4, 13) : randInt(0, 3)), ovr, 94);
      const nat = Math.random() < 0.55 ? club.country : pick(Object.keys(D.COUNTRIES));
      const value = estimateMarketValue(ovr, age, club.tier, club.country);
      const isLoanAvail = age <= 24 && Math.random() < 0.42;
      const loanFee = Math.round(value * 0.12 / 1000) * 1000;
      const buyOption = Math.round(value * 1.1 / 5000) * 5000;
      list.push({
        id: uid('sc'),
        name: randomPersonName(nat),
        nat,
        pos,
        age,
        ovr,
        potentialHint: potential >= ovr + 8 ? 'Çok Yüksek' : potential >= ovr + 4 ? 'Yüksek' : 'Olgun',
        potential,
        salary: estimateAnnualSalary(ovr, club.tier, club.country),
        fee: Math.round(value * rand(0.88, 1.18) / 5000) * 5000,
        isLoanAvail,
        loanFee: Math.max(10000, loanFee),
        buyOption,
        sourceClub: pick(Object.values(state.world.clubs).filter(c => c.id !== club.id)).name,
        scoutNote: pick([
          'Fiziksel olarak lige hazır, sakatlık geçmişi temiz.',
          'Büyük potansiyel ama karar alma konusunda zamana ihtiyacı var.',
          'Kulübünde gözden düştü; makul fiyata kapanabilir.',
          'Duran toplarda ve kritik anlarda soğukkanlı.',
          'Sözleşmesi bitmek üzere, iyi bir fırsat transferi.'
        ])
      });
    }
    return list;
  }

  /* -------------------- CREATE NEW CAREER -------------------- */
  function createNewCareer(opts) {
    const world = buildWorld();
    const mode = opts.mode === 'manager' ? 'manager' : 'player';
    const nationality = opts.nationality || 'TR';

    let clubId = opts.clubId;
    if (!clubId || !world.clubs[clubId]) {
      // Pick random country & lower tier (tier 3 for player, tier 3 or 2 for manager)
      const cCode = opts.country || pick(Object.keys(D.COUNTRIES));
      const startTier = (mode === 'manager' && opts.managerBg === 'pro_ex') ? 2 : 3;
      const league = world.leagues[cCode][startTier];
      clubId = pick(league.clubIds);
    }

    const startClub = world.clubs[clubId];
    const startCountry = D.COUNTRIES[startClub.country];
    const nativeLang = D.COUNTRIES[nationality]?.lang || 'TR';
    const languages = { TR: 0, EN: 0, DE: 0, IT: 0, ES: 0, FR: 0 };
    languages[nativeLang] = 6; // C2 native
    if (nativeLang !== 'EN' && Math.random() < 0.45) languages.EN = 1; // Basic A1 English chance

    // Build Player profile
    const pos = opts.position || 'CAM';
    const age = mode === 'player' ? (parseInt(opts.age, 10) || 18) : (parseInt(opts.managerAge, 10) || 36);
    const baseAttrs = {};
    const weights = D.POSITIONS[pos].weights;
    for (const k of Object.keys(D.ATTR_LABELS)) {
      const w = weights[k];
      baseAttrs[k] = clamp(Math.round(53 + w * 32 + randInt(-5, 6)), 44, 70);
    }
    let startOvr = calcOvr(pos, baseAttrs);
    // Keep player starting OVR strictly in 56-62 range for realistic lower-league start
    while (startOvr < 56) {
      baseAttrs.passing++; baseAttrs.physical++; baseAttrs.mental++;
      startOvr = calcOvr(pos, baseAttrs);
    }
    while (startOvr > 62) {
      baseAttrs.pace--; baseAttrs.finishing--; baseAttrs.dribbling--;
      startOvr = calcOvr(pos, baseAttrs);
    }

    // Hidden Realistic Potential Ceiling (Never guaranteed Ballon d'Or!)
    const potRoll = Math.random();
    let potMin, potMax, archetype;
    if (potRoll < 0.22) {
      potMin = 71; potMax = 78; archetype = 'Alt Lig & Orta Sıra Savaşçısı';
    } else if (potRoll < 0.58) {
      potMin = 76; potMax = 83; archetype = 'Süper Lig / Top-5 Rotasyon Yıldızı';
    } else if (potRoll < 0.86) {
      potMin = 81; potMax = 88; archetype = 'Avrupa Kupaları Lideri';
    } else {
      potMin = 86; potMax = 93; archetype = 'Nadir Jenerasyon Yeteneği';
    }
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
      ? estimateAnnualSalary(startOvr, startClub.tier, startClub.country)
      : Math.round(estimateAnnualSalary(startClub.strength + 2, startClub.tier, startClub.country) * 1.15 / 500) * 500;

    const state = {
      version: 1,
      slot: opts.slot ?? 0,
      mode, // 'player' | 'manager'
      name: (opts.name || '').trim() || randomPersonName(nationality),
      nationality,
      season: 2026, // Represents 2026/27
      phase: 'pre_first_half', // 'pre_first_half' | 'winter' | 'summer'
      clubId,
      languages,
      licenseLevel: startLicense,
      reputation: mode === 'manager' ? (mgrBg === 'pro_ex' ? 46 : 32) : 24,

      player: {
        pos,
        age,
        ovr: startOvr,
        attrs: baseAttrs,
        hiddenPotential,
        potRangeLabel: `${potMin}–${potMax}`, // Never directly spoiled, only for internal realism / late scout hints
        archetype,
        traits: {
          injuryProneness: Number(rand(0.75, 1.35).toFixed(2)),
          bigMatch: randInt(45, 90),
          adaptability: randInt(45, 90)
        },
        form: randInt(58, 68),
        morale: randInt(68, 78),
        fatigue: randInt(12, 24),
        trust: randInt(54, 66),
        fans: randInt(52, 64),
        salary: annualSalary,
        contractYears: randInt(2, 3),
        value: estimateMarketValue(startOvr, age, startClub.tier, startClub.country),
        isCaptain: false,
        isLoanedOut: false,
        benchPenalty: 0,
        justPromotedOrJumped: false,
        transferDemand: false,
        nationalPenalty: false,
        isNationalRegular: false,
        trainingFocus: 'balanced',
        seasonStats: { apps: 0, goals: 0, assists: 0, ratingSum: 0, ratingCount: 0, yellow: 0, red: 0, injuryWeeks: 0 },
        careerTotals: { apps: 0, goals: 0, assists: 0, intlCaps: 0, intlGoals: 0 },
        injuryHistory: []
      },

      manager: {
        age: mode === 'manager' ? age : 36,
        attrs: mgrAttrs,
        rating: calcManagerRating(mgrAttrs),
        tacticId: startClub.manager.tacticId || 'balanced_4231',
        salary: annualSalary,
        contractYears: 2,
        boardTrust: 65,
        fans: 60,
        squadMorale: 70,
        teamFormBoost: 0,
        cupBoost: false,
        seasonRecord: { p: 0, w: 0, d: 0, l: 0 },
        careerRecord: { p: 0, w: 0, d: 0, l: 0 },
        clubShares: {}, // { clubId: pct }
        pendingBids: [] // buyer bids from Fiyat Yoklaması
      },

      finance: {
        cash: mode === 'manager' ? randInt(35000, 95000) : randInt(2500, 9500),
        passiveIncome: 0,
        investments: {}, // { itemId: count }
        sponsorBonusPending: 0
      },

      life: {
        agentId: 'none',
        staff: { physio: false, nutrition: false, fitness: false, mentalCoach: false },
        relationshipIdx: 0, // index into RELATIONSHIP_STAGES
        courseTakenThisPhase: false
      },

      world,
      squad: [],
      scoutList: [],
      competitions: {
        cups: {},     // { countryCode: bracket }
        europe: null, // { ucl, uel, uecl }
        intl: null    // { name, year, calledUp, bracket, userResult }
      },
      offers: [],
      activeEvent: null,
      eventsHandledThisPhase: 0,
      seenEvents: {}, // { eventId: lastSeason }
      careerLog: [],
      trophies: [],
      awards: [],
      feed: [],
      retired: false,
      sacked: false
    };

    state.squad = generateClubSquad(startClub, mode, state.player);
    if (mode === 'manager') {
      state.scoutList = generateScoutList(state);
    }

    initSeasonCompetitions(state);

    addFeed(state, {
      title: mode === 'player' ? 'Profesyonel Sözleşme İmzalandı!' : 'Teknik Direktörlük Görevi Başladı!',
      body: mode === 'player'
        ? `${startClub.name} (${startClub.leagueName} · ${startCountry.name}) ile yıllık ${formatEuroFull(annualSalary)} net maaşla ${state.player.contractYears} yıllık sözleşme imzaladın. Teknik direktör ${startClub.manager.name} (${getTactic(startClub.manager.tacticId).name}) seni sezon başı kampına davet etti.`
        : `${startClub.name} (${startClub.leagueName} · ${startCountry.name}) yönetim kurulu kulübün anahtarını sana teslim etti. Transfer bütçen ${formatEuro(startClub.budget)}, yıllık net maaşın ${formatEuroFull(annualSalary)}.`,
      tone: 'milestone'
    });

    // Queue an opening contextual dilemma occasionally on start or let user pick focus first
    saveToSlot(state);
    return state;
  }

  function getTactic(id) {
    return D.TACTICS.find(t => t.id === id) || D.TACTICS[1];
  }

  function getCurrentClub(state) {
    return state.world.clubs[state.clubId];
  }

  function getDateLabel(state) {
    const y = state.season;
    if (state.phase === 'pre_first_half') return `Temmuz ${y} · Sezon Başı`;
    if (state.phase === 'winter') return `Ocak ${y + 1} · Devre Arası`;
    return `Haziran ${y + 1} · Yaz Dönemi`;
  }

  function getSeasonLabel(state) {
    return `${state.season}/${String(state.season + 1).slice(-2)}`;
  }

  function addFeed(state, { title, body, tone = 'neutral', deltas = [] }) {
    state.feed.unshift({
      id: uid('fd'),
      date: getDateLabel(state),
      season: getSeasonLabel(state),
      title,
      body,
      tone,
      deltas
    });
    if (state.feed.length > 80) state.feed.length = 80;
  }

  /* -------------------- COMPETITIONS & BRACKETS -------------------- */
  function initSeasonCompetitions(state) {
    // Reset league tables
    for (const club of Object.values(state.world.clubs)) {
      club.table = freshTableRow(club.id);
    }

    // Build National Cup R16 for each country
    state.competitions.cups = {};
    for (const cCode of Object.keys(D.COUNTRIES)) {
      const t1 = state.world.leagues[cCode][1].clubIds;
      const t2 = state.world.leagues[cCode][2].clubIds;
      const t3 = state.world.leagues[cCode][3].clubIds;
      const pool = [...t1.slice(0, 10), ...t2.slice(0, 4), ...t3.slice(0, 2)];
      if (state.world.clubs[state.clubId].country === cCode && !pool.includes(state.clubId)) {
        pool[pool.length - 1] = state.clubId;
      }
      state.competitions.cups[cCode] = createKnockoutBracket(D.COUNTRIES[cCode].cupName, shuffle(pool).map(id => toTeamRef(state, id)));
    }

    // Build European Competitions (UCL, UEL, UECL)
    const uclTeams = [];
    const uelTeams = [];
    const ueclTeams = [];

    for (const cCode of Object.keys(D.COUNTRIES)) {
      const t1Ids = state.world.leagues[cCode][1].clubIds.slice()
        .sort((a, b) => state.world.clubs[b].strength - state.world.clubs[a].strength);
      const l1 = state.world.leagues[cCode][1];
      t1Ids.slice(0, Math.min(2, l1.ucl)).forEach(id => uclTeams.push(toTeamRef(state, id)));
      if (t1Ids[2]) uelTeams.push(toTeamRef(state, t1Ids[2]));
      if (t1Ids[3]) uelTeams.push(toTeamRef(state, t1Ids[3]));
      if (t1Ids[4]) ueclTeams.push(toTeamRef(state, t1Ids[4]));
      if (t1Ids[5]) ueclTeams.push(toTeamRef(state, t1Ids[5]));
    }

    const extras = shuffle(D.EXTRA_EURO_CLUBS);
    while (uclTeams.length < 16) uclTeams.push(extraToRef(extras[uclTeams.length % extras.length]));
    while (uelTeams.length < 16) uelTeams.push(extraToRef(extras[(uelTeams.length + 4) % extras.length]));
    while (ueclTeams.length < 16) ueclTeams.push(extraToRef(extras[(ueclTeams.length + 8) % extras.length]));

    state.competitions.europe = {
      ucl: createKnockoutBracket('UEFA Şampiyonlar Ligi', shuffle(uclTeams.slice(0, 16))),
      uel: createKnockoutBracket('UEFA Avrupa Ligi', shuffle(uelTeams.slice(0, 16))),
      uecl: createKnockoutBracket('UEFA Konferans Ligi', shuffle(ueclTeams.slice(0, 16)))
    };
  }

  function toTeamRef(state, clubId) {
    const c = state.world.clubs[clubId];
    return { id: c.id, name: c.name, short: c.short, c1: c.c1, c2: c.c2, style: c.style, ovr: c.strength };
  }

  function extraToRef(e) {
    return { id: e.id, name: e.name, short: e.short, c1: e.c1, c2: e.c2, style: e.style, ovr: e.ovr };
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
    const diff = (aOvr - bOvr) * 0.045;
    let sa = Math.max(0, Math.round(rand(0.2, 2.3) + Math.max(0, diff)));
    let sb = Math.max(0, Math.round(rand(0.2, 2.3) + Math.max(0, -diff)));
    let penNote = '';
    if (sa === sb) {
      const aWinProb = clamp(0.5 + diff * 0.15, 0.25, 0.75);
      if (Math.random() < aWinProb) {
        match.winner = match.a;
        penNote = ' (Pen)';
      } else {
        match.winner = match.b;
        penNote = ' (Pen)';
      }
    } else {
      match.winner = sa > sb ? match.a : match.b;
    }
    match.sa = sa;
    match.sb = sb;
    match.penNote = penNote;
    return match.winner;
  }

  function advanceBracketRounds(bracket, fromIdx, toIdx, userClubId, userBonus = 0) {
    for (let r = fromIdx; r <= toIdx; r++) {
      const round = bracket.rounds[r];
      if (!round || !round.matches.length) continue;
      const winners = [];
      for (const m of round.matches) {
        if (!m.winner) simKnockoutMatch(m, userClubId, userBonus);
        winners.push(m.winner);
      }
      if (r + 1 < bracket.rounds.length && bracket.rounds[r + 1].matches.length === 0) {
        const nextMatches = [];
        for (let i = 0; i < winners.length; i += 2) {
          if (winners[i] && winners[i + 1]) {
            nextMatches.push({ a: winners[i], b: winners[i + 1], sa: null, sb: null, winner: null });
          }
        }
        bracket.rounds[r + 1].matches = nextMatches;
      } else if (r === bracket.rounds.length - 1 && winners[0]) {
        bracket.champion = winners[0];
      }
    }
  }

  /* -------------------- LEAGUE SIMULATION -------------------- */
  function simulateLeagueMatches(state, matchesPerTeam, userClubBoost, tacticMods, invertHome = false) {
    for (const cCode of Object.keys(state.world.leagues)) {
      for (const tier of [1, 2, 3]) {
        const league = state.world.leagues[cCode][tier];
        const ids = league.clubIds;
        // Generate `matchesPerTeam` rounds (each club plays every other club once per half = 11 matches!)
        const n = ids.length;
        for (let round = 0; round < matchesPerTeam; round++) {
          for (let i = 0; i < n / 2; i++) {
            const idxA = (round + i) % (n - 1);
            const idxB = i === 0 ? n - 1 : (round + n - 1 - i) % (n - 1);
            const flip = invertHome ? (round % 2 !== 0) : (round % 2 === 0);
            const homeId = flip ? ids[idxA] : ids[idxB];
            const awayId = flip ? ids[idxB] : ids[idxA];
            playLeagueMatch(state, homeId, awayId, userClubBoost, tacticMods);
          }
        }
      }
    }
  }

  function playLeagueMatch(state, homeId, awayId, userClubBoost, tacticMods) {
    const home = state.world.clubs[homeId];
    const away = state.world.clubs[awayId];

    let hStr = home.strength + 1.8; // Home advantage
    let aStr = away.strength;
    let hAtt = 1.0, hDef = 1.0, aAtt = 1.0, aDef = 1.0;

    if (homeId === state.clubId) {
      hStr += userClubBoost;
      hAtt = tacticMods.attackMod;
      hDef = tacticMods.defenseMod;
    } else if (awayId === state.clubId) {
      aStr += userClubBoost;
      aAtt = tacticMods.attackMod;
      aDef = tacticMods.defenseMod;
    }

    const diff = hStr - aStr;
    const hExpected = clamp((1.30 + diff * 0.055) * hAtt / aDef, 0.25, 3.8);
    const aExpected = clamp((1.05 - diff * 0.055) * aAtt / hDef, 0.20, 3.5);

    const hg = poissonSample(hExpected);
    const ag = poissonSample(aExpected);

    home.table.p++; away.table.p++;
    home.table.gf += hg; home.table.ga += ag;
    away.table.gf += ag; away.table.ga += hg;

    if (hg > ag) {
      home.table.w++; home.table.pts += 3; away.table.l++;
    } else if (ag > hg) {
      away.table.w++; away.table.pts += 3; home.table.l++;
    } else {
      home.table.d++; away.table.d++;
      home.table.pts += 1; away.table.pts += 1;
    }

    if (state.mode === 'manager' && (homeId === state.clubId || awayId === state.clubId)) {
      const isHome = homeId === state.clubId;
      const myG = isHome ? hg : ag;
      const opG = isHome ? ag : hg;
      state.manager.seasonRecord.p++;
      state.manager.careerRecord.p++;
      if (myG > opG) { state.manager.seasonRecord.w++; state.manager.careerRecord.w++; }
      else if (myG === opG) { state.manager.seasonRecord.d++; state.manager.careerRecord.d++; }
      else { state.manager.seasonRecord.l++; state.manager.careerRecord.l++; }
    }
  }

  function poissonSample(lambda) {
    const L = Math.exp(-lambda);
    let k = 0, p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > L && k < 8);
    return k - 1;
  }

  function getSortedTable(state, countryCode, tier) {
    const league = state.world.leagues[countryCode][tier];
    return league.clubIds
      .map(id => {
        const c = state.world.clubs[id];
        const t = c.table;
        return { ...t, club: c, gd: t.gf - t.ga };
      })
      .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.club.name.localeCompare(b.club.name, 'tr'));
  }

  function getUserLeagueRank(state) {
    const club = getCurrentClub(state);
    const rows = getSortedTable(state, club.country, club.tier);
    return rows.findIndex(r => r.clubId === club.id) + 1;
  }

  /* -------------------- HALF-SEASON SIMULATION -------------------- */
  function simulateHalfSeason(state, whichHalf) {
    const club = getCurrentClub(state);
    const tactic = state.mode === 'manager' ? getTactic(state.manager.tacticId) : getTactic(club.manager.tacticId);
    const clubLang = D.COUNTRIES[club.country].lang;
    const langLevel = state.languages[clubLang] || 0;
    const langPenalty = langLevel === 0 ? -4 : langLevel === 1 ? -2 : 0;

    if (state.mode === 'player') {
      simPlayerHalf(state, whichHalf, club, tactic, langPenalty);
    } else {
      simManagerHalf(state, whichHalf, club, tactic, langPenalty);
    }

    // Advance Cups & Europe
    const cupBonus = state.mode === 'manager' ? (state.manager.cupBoost ? 3.5 : 0.8) : ((state.player.form - 60) * 0.08);
    if (whichHalf === 'first') {
      for (const cCode of Object.keys(state.competitions.cups)) {
        advanceBracketRounds(state.competitions.cups[cCode], 0, 1, state.clubId, cupBonus);
      }
      advanceBracketRounds(state.competitions.europe.ucl, 0, 0, state.clubId, cupBonus);
      advanceBracketRounds(state.competitions.europe.uel, 0, 0, state.clubId, cupBonus);
      advanceBracketRounds(state.competitions.europe.uecl, 0, 0, state.clubId, cupBonus);
    } else {
      for (const cCode of Object.keys(state.competitions.cups)) {
        advanceBracketRounds(state.competitions.cups[cCode], 2, 3, state.clubId, cupBonus);
      }
      advanceBracketRounds(state.competitions.europe.ucl, 1, 3, state.clubId, cupBonus);
      advanceBracketRounds(state.competitions.europe.uel, 1, 3, state.clubId, cupBonus);
      advanceBracketRounds(state.competitions.europe.uecl, 1, 3, state.clubId, cupBonus);
    }
  }

  function simPlayerHalf(state, whichHalf, club, tactic, langPenalty) {
    const p = state.player;
    const focus = D.TRAINING_FOCUSES.find(f => f.id === p.trainingFocus) || D.TRAINING_FOCUSES[0];

    // Check random injury risk (realism!)
    let injuryMod = focus.injuryMod * p.traits.injuryProneness;
    if (p.fatigue > 60) injuryMod *= 1.45;
    if (p.fatigue > 80) injuryMod *= 1.5;
    if (state.life.staff.physio) injuryMod *= 0.70;
    if (state.life.staff.nutrition) injuryMod *= 0.88;
    if (p.age >= 31) injuryMod *= 1.25;

    let injuryObj = null;
    if (Math.random() < 0.14 * injuryMod) {
      const sevRoll = Math.random();
      let pool = D.INJURIES.filter(i => i.severity === 'minor');
      if (sevRoll > 0.88) pool = D.INJURIES.filter(i => i.severity === 'severe');
      else if (sevRoll > 0.68) pool = D.INJURIES.filter(i => i.severity === 'serious');
      else if (sevRoll > 0.42) pool = D.INJURIES.filter(i => i.severity === 'moderate');
      injuryObj = pick(pool);
      applyInjury(state, injuryObj);
    }

    // Playing time calculation based on OVR vs club strength, manager trust, bench penalty, injury
    const ovrDiff = p.ovr - club.strength;
    const tacticFit = tactic.favoredPos.includes(p.pos) ? 4 : -3;
    const startScore = 52 + ovrDiff * 6 + (p.trust - 55) * 0.7 + tacticFit + langPenalty - p.benchPenalty * 18;
    const maxMatches = 14; // 11 league + ~3 cup/euro
    const missedForInjury = injuryObj ? Math.min(maxMatches - 1, Math.round(injuryObj.weeks * 0.85)) : 0;
    const availMatches = Math.max(1, maxMatches - missedForInjury);
    const playRatio = clamp(startScore / 88, 0.15, 0.98);
    const apps = Math.max(1, Math.round(availMatches * playRatio));

    // Match rating & goals/assists
    const shockPenalty = p.justPromotedOrJumped ? -0.45 : 0;
    const formBias = (p.form - 62) * 0.015 + (p.morale - 65) * 0.008 + langPenalty * 0.06 + shockPenalty;
    const avgRating = clamp(Number((6.55 + ovrDiff * 0.07 + formBias + rand(-0.48, 0.55)).toFixed(2)), 5.3, 8.7);

    let goals = 0, assists = 0;
    const pos = p.pos;
    if (pos === 'ST') {
      goals = Math.max(0, Math.round(apps * clamp(0.18 + (avgRating - 6.3) * 0.34 + (p.attrs.finishing - 60) * 0.006, 0.04, 0.95) * rand(0.75, 1.28)));
      assists = Math.max(0, Math.round(apps * rand(0.05, 0.22)));
    } else if (pos === 'W' || pos === 'CAM') {
      goals = Math.max(0, Math.round(apps * clamp(0.12 + (avgRating - 6.4) * 0.24, 0.03, 0.65) * rand(0.75, 1.3)));
      assists = Math.max(0, Math.round(apps * clamp(0.14 + (avgRating - 6.3) * 0.26 + (p.attrs.passing - 60) * 0.005, 0.04, 0.7) * rand(0.75, 1.3)));
    } else if (pos === 'CM' || pos === 'CDM') {
      goals = Math.max(0, Math.round(apps * rand(0.03, 0.18) * (avgRating / 6.7)));
      assists = Math.max(0, Math.round(apps * clamp(0.08 + (avgRating - 6.4) * 0.18, 0.02, 0.45)));
    } else if (pos === 'FB' || pos === 'CB') {
      goals = Math.max(0, Math.round(apps * rand(0.01, 0.09)));
      assists = pos === 'FB' ? Math.max(0, Math.round(apps * rand(0.05, 0.20))) : Math.max(0, Math.round(apps * rand(0.0, 0.05)));
    } else {
      // GK
      goals = 0;
      assists = Math.random() < 0.08 ? 1 : 0;
    }

    const yellows = randInt(0, Math.min(5, Math.ceil(apps / 3)));
    const reds = Math.random() < 0.07 ? 1 : 0;

    p.seasonStats.apps += apps;
    p.seasonStats.goals += goals;
    p.seasonStats.assists += assists;
    p.seasonStats.ratingSum += avgRating * apps;
    p.seasonStats.ratingCount += apps;
    p.seasonStats.yellow += yellows;
    p.seasonStats.red += reds;

    p.careerTotals.apps += apps;
    p.careerTotals.goals += goals;
    p.careerTotals.assists += assists;

    // Update fatigue, form, trust, fans
    const staffFatigueHelp = (state.life.staff.nutrition ? -6 : 0) + (state.life.staff.physio ? -5 : 0);
    p.fatigue = clamp(p.fatigue + focus.fatigueDelta + Math.round(apps * 0.9) + staffFatigueHelp, 5, 95);
    p.form = clamp(Math.round(p.form + (avgRating - 6.65) * 16 + randInt(-4, 4)), 28, 96);
    p.trust = clamp(Math.round(p.trust + (avgRating - 6.6) * 14 - reds * 6), 15, 99);
    p.fans = clamp(Math.round(p.fans + (avgRating - 6.65) * 11 + goals * 1.1), 15, 99);
    p.benchPenalty = 0;
    p.justPromotedOrJumped = false;

    // Attribute growth / decline during half-season
    evolvePlayerAttributes(state, apps, avgRating, focus);

    // Simulate league matches with player impact
    const userClubBoost = clamp((avgRating - 6.65) * 3.2 + (p.ovr - club.strength) * 0.25, -3.5, 4.5);
    simulateLeagueMatches(state, 11, userClubBoost, { attackMod: tactic.attackMod, defenseMod: tactic.defenseMod }, whichHalf === 'second');

    const rank = getUserLeagueRank(state);
    const halfLabel = whichHalf === 'first' ? 'Devre Arası Raporu (İlk Yarı)' : 'Sezonun İkinci Yarısı Tamamlandı';
    const contribStr = pos === 'GK'
      ? `${apps} maç · Ort. ${avgRating}`
      : `${apps} maç · ${goals} gol · ${assists} asist · Ort. ${avgRating}`;
    const injStr = injuryObj ? `\n⚠️ Sakatlık: ${injuryObj.name} (${injuryObj.weeks} hafta kaçırdın).` : '';
    const clubLang = D.COUNTRIES[club.country].lang;
    const langNote = langPenalty < 0 ? `\n🌐 Dil bariyeri (${D.LANGUAGES[clubLang].name}) adaptasyonunu biraz zorladı.` : '';

    addFeed(state, {
      title: `${halfLabel} — ${club.name} (${rank}. Sıra)`,
      body: `${contribStr}. Ligde ${club.name} şu an ${rank}. sırada (${club.table.pts} puan).${injStr}${langNote}`,
      tone: avgRating >= 7.1 ? 'positive' : avgRating <= 6.2 ? 'negative' : 'neutral',
      deltas: [
        { label: `Ort. ${avgRating}`, type: avgRating >= 6.9 ? 'pos' : avgRating <= 6.3 ? 'neg' : 'neu' },
        { label: `OVR ${p.ovr}`, type: 'neu' },
        { label: `Hoca Güveni %${p.trust}`, type: p.trust >= 65 ? 'pos' : p.trust <= 45 ? 'neg' : 'neu' }
      ]
    });

    // Chance of club sacking manager if doing poorly
    if (rank >= 10 && Math.random() < 0.35 && club.managerChangedSeason !== state.season) {
      changeClubManager(state, club);
    }
  }

  function simManagerHalf(state, whichHalf, club, tactic, langPenalty) {
    const m = state.manager;
    // Squad OVR + tactic + morale + manager rating
    const sortedSquad = state.squad.slice().sort((a, b) => b.ovr - a.ovr);
    const top11Avg = sortedSquad.slice(0, 11).reduce((s, pl) => s + pl.ovr, 0) / Math.max(1, Math.min(11, sortedSquad.length));
    club.strength = Math.round(top11Avg);

    const mgrSkillBonus = (m.rating - 60) * 0.14 + (m.squadMorale - 65) * 0.08 + m.teamFormBoost * 0.35 + langPenalty * 0.4;
    const prevW = m.seasonRecord.w, prevD = m.seasonRecord.d, prevL = m.seasonRecord.l;

    simulateLeagueMatches(state, 11, clamp(mgrSkillBonus, -5, 6), { attackMod: tactic.attackMod, defenseMod: tactic.defenseMod }, whichHalf === 'second');

    const hw = m.seasonRecord.w - prevW;
    const hd = m.seasonRecord.d - prevD;
    const hl = m.seasonRecord.l - prevL;
    m.teamFormBoost = 0;

    // Update squad individual stats & happiness
    for (let i = 0; i < sortedSquad.length; i++) {
      const pl = sortedSquad[i];
      if (i < 13) {
        pl.apps += randInt(7, 11);
        if (pl.pos === 'ST') pl.goals += randInt(1, 8);
        else if (pl.pos === 'W' || pl.pos === 'CAM') { pl.goals += randInt(0, 5); pl.assists += randInt(1, 5); }
        else if (pl.pos === 'CM' || pl.pos === 'FB') pl.assists += randInt(0, 4);
        pl.morale = clamp(pl.morale + (hw >= hl ? 4 : -4), 25, 98);
        pl.happiness = pl.morale >= 65 ? 'Mutlu' : 'Dengeli';
      } else {
        pl.apps += randInt(0, 4);
        if (Math.random() < 0.38) {
          pl.morale = clamp(pl.morale - randInt(6, 14), 20, 80);
          pl.happiness = 'Mutsuz (Yedek)';
        }
      }
      // Youth progression
      if (pl.age <= 22 && pl.ovr < pl.potential && Math.random() < 0.45 + (m.attrs.youthDev - 55) * 0.01) {
        pl.ovr++;
      }
    }

    // High-press fatigue risk
    if (tactic.fatigueMod >= 1.2 && Math.random() < 0.35) {
      const victim = pick(sortedSquad.slice(0, 11));
      victim.morale = clamp(victim.morale - 8, 25, 95);
      addFeed(state, {
        title: 'Yüksek Pres Yorgunluğu: Sakatlık Darbesi',
        body: `${tactic.name} sisteminin ağır temposunda ${victim.name} adale zorlanması yaşadı ve birkaç maç kaçırdı.`,
        tone: 'warning'
      });
    }

    const rank = getUserLeagueRank(state);
    const expectedRank = club.finance >= 4 ? 4 : club.finance >= 3 ? 7 : 9;
    const trustDelta = (expectedRank - rank) * 2.6 + (hw - hl) * 1.4;
    m.boardTrust = clamp(Math.round(m.boardTrust + trustDelta), 5, 99);
    m.fans = clamp(Math.round(m.fans + trustDelta * 0.9), 5, 99);
    m.squadMorale = clamp(Math.round(state.squad.reduce((s, x) => s + x.morale, 0) / Math.max(1, state.squad.length)), 20, 98);

    // Manager growth
    if (hw >= 6) {
      m.attrs.tactics = clamp(m.attrs.tactics + 1, 45, 96);
      state.reputation = clamp(state.reputation + 3, 10, 99);
    } else if (hl >= 6) {
      state.reputation = clamp(state.reputation - 2, 10, 99);
    }
    m.rating = calcManagerRating(m.attrs);

    const halfLabel = whichHalf === 'first' ? 'Devre Arası Teknik Raporu' : 'İkinci Yarı Teknik Raporu';
    addFeed(state, {
      title: `${halfLabel} — ${club.name} (${rank}. Sıra)`,
      body: `Bu yarıda ${hw}G ${hd}B ${hl}M aldın (${tactic.name}). Ligde ${rank}. sıradasın (${club.table.pts} puan). Yönetim güveni %${m.boardTrust}, kadro morali %${m.squadMorale}.`,
      tone: hw > hl ? 'positive' : hl > hw + 2 ? 'negative' : 'neutral',
      deltas: [
        { label: `${hw}G ${hd}B ${hl}M`, type: hw >= hl ? 'pos' : 'neg' },
        { label: `Yönetim %${m.boardTrust}`, type: m.boardTrust >= 55 ? 'pos' : 'neg' },
        { label: `Hoca ${m.rating}`, type: 'neu' }
      ]
    });
  }

  function evolvePlayerAttributes(state, apps, avgRating, focus) {
    const p = state.player;
    const gapToPot = p.hiddenPotential - p.ovr;
    const allAttrs = Object.keys(D.ATTR_LABELS);
    const posWeights = D.POSITIONS[p.pos].weights;
    const weightedAttrs = allAttrs.slice().sort((a, b) => posWeights[b] - posWeights[a]).slice(0, 4);

    if (p.age <= 28 && gapToPot > 0) {
      const playFactor = clamp(apps / 10, 0.20, 1.18);
      const ratingFactor = clamp(0.65 + (avgRating - 6.35) * 0.62, 0.30, 1.50);
      const ageFactor = p.age <= 21 ? 1.25 : p.age <= 24 ? 1.0 : 0.62;
      const staffFactor = (state.life.staff.fitness ? 1.18 : 1.0) * (state.life.staff.nutrition ? 1.06 : 1.0);
      const rawPoints = clamp(gapToPot * 0.48, 1.5, 11.5) * playFactor * ratingFactor * ageFactor * staffFactor;
      const points = Math.max(0, Math.round(rawPoints * rand(0.80, 1.20)));

      for (let i = 0; i < points; i++) {
        const roll = Math.random();
        const targetAttr = roll < 0.48 ? pick(focus.attrs) : roll < 0.84 ? pick(weightedAttrs) : pick(allAttrs);
        if (p.attrs[targetAttr] < 96) {
          p.attrs[targetAttr] += 1;
          if (calcOvr(p.pos, p.attrs) > p.hiddenPotential) {
            p.attrs[targetAttr] -= 1;
            break;
          }
        }
      }
    } else if (p.age >= 30) {
      // Realistic age decline (slowed down by private physio & fitness coach!)
      let declineSteps = p.age >= 35 ? 3 : p.age >= 33 ? 2 : 1;
      let declineProb = (p.age - 29) * 0.18;
      if (state.life.staff.physio) declineProb *= 0.62;
      if (state.life.staff.fitness) declineProb *= 0.68;

      for (let i = 0; i < declineSteps; i++) {
        if (Math.random() < declineProb) {
          const decayAttr = pick(p.age >= 33 ? ['pace', 'physical', 'dribbling', 'pace'] : ['pace', 'physical']);
          p.attrs[decayAttr] = clamp(p.attrs[decayAttr] - 1, 35, 95);
        }
      }
      // Veteran mental/passing wisdom
      if (apps >= 8 && Math.random() < 0.40) {
        p.attrs.mental = clamp(p.attrs.mental + 1, 40, 96);
      }
    }

    p.ovr = calcOvr(p.pos, p.attrs);
    const club = getCurrentClub(state);
    p.value = estimateMarketValue(p.ovr, p.age, club.tier, club.country);
  }

  function applyInjury(state, injuryObj) {
    const p = state.player;
    p.seasonStats.injuryWeeks += injuryObj.weeks;
    p.injuryHistory.unshift({
      season: getSeasonLabel(state),
      name: injuryObj.name,
      weeks: injuryObj.weeks,
      club: getCurrentClub(state).name
    });
    if (injuryObj.ovrHit > 0) {
      p.attrs.pace = clamp(p.attrs.pace - injuryObj.ovrHit, 38, 95);
      p.attrs.physical = clamp(p.attrs.physical - Math.ceil(injuryObj.ovrHit / 2), 38, 95);
      p.ovr = calcOvr(p.pos, p.attrs);
      p.value = estimateMarketValue(p.ovr, p.age, getCurrentClub(state).tier, getCurrentClub(state).country);
    }
  }

  function changeClubManager(state, club) {
    const oldName = club.manager.name;
    const newTactic = pick(D.TACTICS.filter(t => t.id !== club.manager.tacticId));
    club.manager = {
      name: randomPersonName(club.country),
      tacticId: newTactic.id,
      personality: pick(['Disiplinli', 'Gençlere Güvenen', 'Sonuç Odaklı', 'Hücumcu', 'Katı Taktisyen'])
    };
    club.managerChangedSeason = state.season;
    if (state.mode === 'player') {
      const fits = newTactic.favoredPos.includes(state.player.pos);
      state.player.trust = clamp(fits ? 58 : 42, 20, 85);
      addFeed(state, {
        title: `Hoca Değişikliği: ${club.manager.name} Görevde!`,
        body: `${club.name}, ${oldName} ile yollarını ayırdı ve yeni teknik direktör ${club.manager.name} ile anlaştı. Yeni diziliş: ${newTactic.name}. ${fits ? 'Mevkin yeni sisteme gayet uygun!' : 'Yeni diziliş senin asıl mevkini pek öne çıkarmıyor; yerini korumak için savaşmalısın.'}`,
        tone: fits ? 'warning' : 'negative'
      });
    }
  }

  /* -------------------- PHASE TRANSITIONS -------------------- */
  function advancePhase(state) {
    if (state.retired) return;

    if (state.phase === 'pre_first_half') {
      state.phase = 'winter';
      simulateHalfSeason(state, 'first');
      state.life.courseTakenThisPhase = false;
      state.eventsHandledThisPhase = 0;
      state.activeEvent = null;
      state.offers = generateTransferOffers(state, 'winter');
      if (state.mode === 'manager') {
        state.scoutList = generateScoutList(state);
        state.manager.pendingBids = [];
      }
      // Queue 1 winter dilemma
      maybeTriggerEvent(state, 0.80);
    } else if (state.phase === 'winter') {
      state.phase = 'summer';
      simulateHalfSeason(state, 'second');
      finalizeSeason(state);
      state.life.courseTakenThisPhase = false;
      state.eventsHandledThisPhase = 0;
      state.activeEvent = null;

      // Biennial International Tournament (2027/28 -> 2028 EURO, 2029/30 -> 2030 Dünya Kupası...)
      const endYear = state.season + 1;
      if (endYear % 2 === 0) {
        runInternationalTournament(state, endYear);
      } else {
        state.competitions.intl = null;
      }

      // Check Manager Sacking
      if (state.mode === 'manager' && (state.manager.boardTrust < 20)) {
        state.sacked = true;
        addFeed(state, {
          title: 'GÖREVİNE SON VERİLDİ!',
          body: `${getCurrentClub(state).name} yönetimi sezon sonu değerlendirmesi sonrası seninle yollarını ayırdı. Yeni sezon için gelen teknik direktörlük tekliflerinden birini seçmelisin.`,
          tone: 'negative'
        });
      }

      state.offers = generateTransferOffers(state, 'summer');
      if (state.mode === 'manager') {
        state.scoutList = generateScoutList(state);
      }
      maybeTriggerEvent(state, 0.65);
    } else if (state.phase === 'summer') {
      startNextSeason(state);
    }

    saveToSlot(state);
  }

  function finalizeSeason(state) {
    const club = getCurrentClub(state);
    const rank = getUserLeagueRank(state);
    const league = state.world.leagues[club.country][club.tier];
    const sLabel = getSeasonLabel(state);

    // Check League Champion / Promotion / Relegation
    const notes = [];
    if (rank === 1) {
      notes.push('ŞAMPİYON');
      state.trophies.push({ name: `${league.name} Şampiyonluğu`, season: sLabel, club: club.name, type: 'league' });
      state.reputation = clamp(state.reputation + (club.tier === 1 ? 12 : 7), 10, 99);
    } else if (league.promote > 0 && rank <= league.promote) {
      notes.push('Üst Lige Terfi');
      state.reputation = clamp(state.reputation + 5, 10, 99);
    } else if (league.relegate > 0 && rank > 12 - league.relegate) {
      notes.push('Küme Düştü');
      state.reputation = clamp(state.reputation - 5, 10, 99);
    } else if (league.playout > 0 && rank === 12 - league.relegate) {
      notes.push('Play-Out Hattı');
    }

    // Check National Cup Trophy
    const natCup = state.competitions.cups[club.country];
    if (natCup && natCup.champion && natCup.champion.id === club.id) {
      notes.push(`${natCup.name} Şampiyonu`);
      state.trophies.push({ name: natCup.name, season: sLabel, club: club.name, type: 'cup' });
      state.reputation = clamp(state.reputation + 8, 10, 99);
    }

    // Check European Trophy
    for (const key of ['ucl', 'uel', 'uecl']) {
      const comp = state.competitions.europe[key];
      if (comp && comp.champion && comp.champion.id === club.id) {
        notes.push(`${comp.name} Şampiyonu`);
        state.trophies.push({ name: comp.name, season: sLabel, club: club.name, type: 'euro' });
        state.reputation = clamp(state.reputation + (key === 'ucl' ? 18 : 12), 10, 99);
      }
    }

    // Individual Awards
    if (state.mode === 'player') {
      const st = state.player.seasonStats;
      const avgR = st.ratingCount ? Number((st.ratingSum / st.ratingCount).toFixed(2)) : 6.5;
      if (st.goals >= 16) {
        state.awards.push({ name: `${league.name} Gol Kralı (${st.goals} gol)`, season: sLabel, club: club.name });
        notes.push('Gol Kralı');
        state.reputation = clamp(state.reputation + 6, 10, 99);
      }
      if (avgR >= 7.45 && st.apps >= 18) {
        state.awards.push({ name: `${league.name} Yılın Oyuncusu`, season: sLabel, club: club.name });
        notes.push('Yılın Oyuncusu');
        state.reputation = clamp(state.reputation + 7, 10, 99);
      }
      state.careerLog.push({
        season: sLabel,
        mode: 'player',
        club: club.name,
        league: league.name,
        rank,
        ovr: state.player.ovr,
        apps: st.apps,
        goals: st.goals,
        assists: st.assists,
        avgRating: avgR,
        notes: notes.join(' · ') || `${rank}. sıra`
      });
    } else {
      const rec = state.manager.seasonRecord;
      if (rank === 1 || (club.finance <= 3 && rank <= 3)) {
        state.awards.push({ name: `${league.name} Yılın Teknik Direktörü`, season: sLabel, club: club.name });
        notes.push('Yılın Hocası');
      }
      state.careerLog.push({
        season: sLabel,
        mode: 'manager',
        club: club.name,
        league: league.name,
        rank,
        ovr: state.manager.rating,
        apps: rec.p,
        goals: `${rec.w}G-${rec.d}B-${rec.l}M`,
        assists: club.table.pts,
        avgRating: `${rank}.`,
        notes: notes.join(' · ') || `${rank}. sıra`
      });
    }

    // Annual Finance Settlement
    const grossSalary = state.mode === 'player' ? state.player.salary : state.manager.salary;
    const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const agentCut = state.mode === 'player' ? Math.round(grossSalary * agent.commission) : 0;
    let staffCost = 0;
    for (const st of D.PERSONAL_STAFF) {
      if (state.life.staff[st.id]) staffCost += st.annualCost;
    }
    const relCost = D.RELATIONSHIP_STAGES[state.life.relationshipIdx]?.annualCost || 0;
    const baseLiving = Math.round(Math.min(85000, Math.max(8000, grossSalary * 0.14)));

    // Club share dividends
    let shareDividend = 0;
    for (const [cid, pct] of Object.entries(state.manager.clubShares || {})) {
      const sc = state.world.clubs[cid];
      if (sc) shareDividend += Math.round(pct * (sc.tier === 1 ? 26000 : sc.tier === 2 ? 9000 : 3000));
    }

    const totalIncome = grossSalary + state.finance.passiveIncome + shareDividend + (state.finance.sponsorBonusPending || 0);
    const totalExpense = agentCut + staffCost + relCost + baseLiving;
    const netDelta = totalIncome - totalExpense;
    state.finance.cash += netDelta;
    state.finance.sponsorBonusPending = 0;

    addFeed(state, {
      title: `Sezon Sonu Özeti (${sLabel}) & Yıllık Finans`,
      body: `${club.name} sezonu ${league.name}'de ${rank}. sırada bitirdi.${notes.length ? ' Öne çıkanlar: ' + notes.join(', ') + '.' : ''}\nYıllık Gelir: ${formatEuroFull(totalIncome)} (Maaş + Kira/Temettü) · Giderler: ${formatEuroFull(totalExpense)} (Yaşam, Ekip, Menajer) → Net Nakit Değişimi: ${netDelta >= 0 ? '+' : ''}${formatEuroFull(netDelta)}.`,
      tone: rank <= 3 || notes.includes('ŞAMPİYON') ? 'milestone' : 'neutral',
      deltas: [
        { label: `Net ${netDelta >= 0 ? '+' : ''}${formatEuro(netDelta)}`, type: netDelta >= 0 ? 'pos' : 'neg' },
        { label: `Sıra #${rank}`, type: rank <= 3 ? 'pos' : 'neu' }
      ]
    });
  }

  function runInternationalTournament(state, year) {
    const isWorldCup = (year - 2026) % 4 === 0; // 2030, 2034... World Cup; 2028, 2032... EURO
    const tourneyName = isWorldCup ? `FIFA Dünya Kupası ${year}` : `UEFA EURO ${year}`;
    const natCode = state.nationality;
    const pool = isWorldCup
      ? D.NATIONAL_TEAMS.slice()
      : D.NATIONAL_TEAMS.filter(t => t.conf === 'UEFA');

    let teams16 = shuffle(pool).slice(0, 16);
    const userNatTeam = D.NATIONAL_TEAMS.find(t => t.code === natCode);
    if (userNatTeam && !teams16.some(t => t.code === natCode)) {
      teams16[0] = userNatTeam;
    }

    const refs = teams16.map(t => ({ id: t.code, name: t.name, short: t.code, c1: t.c1, c2: t.c2, style: t.style, ovr: t.ovr }));
    const bracket = createKnockoutBracket(tourneyName, shuffle(refs));

    // Check if player got called up
    let calledUp = false;
    let userBonus = 0;
    if (state.mode === 'player') {
      const threshold = userNatTeam && userNatTeam.ovr >= 84 ? 76 : 71;
      calledUp = state.player.ovr >= threshold && !state.player.nationalPenalty && state.player.form >= 48;
      if (calledUp) {
        state.player.isNationalRegular = true;
        userBonus = (state.player.ovr - 74) * 0.25;
      }
      state.player.nationalPenalty = false;
    }

    advanceBracketRounds(bracket, 0, 3, calledUp ? natCode : null, userBonus);

    // Count rounds played by user's nation
    let roundsPlayed = 0;
    if (calledUp) {
      for (const rd of bracket.rounds) {
        if (rd.matches.some(m => m.a.id === natCode || m.b.id === natCode)) roundsPlayed++;
      }
      const intlCaps = roundsPlayed + 2; // + group matches
      const intlGoals = state.player.pos === 'ST' ? randInt(1, Math.max(1, roundsPlayed + 1)) :
                        (state.player.pos === 'W' || state.player.pos === 'CAM') ? randInt(0, Math.max(1, roundsPlayed)) :
                        randInt(0, 1);
      state.player.careerTotals.intlCaps += intlCaps;
      state.player.careerTotals.intlGoals += intlGoals;

      const won = bracket.champion && bracket.champion.id === natCode;
      if (won) {
        state.trophies.push({ name: tourneyName, season: `${year}`, club: userNatTeam.name, type: 'intl' });
        state.reputation = clamp(state.reputation + 16, 10, 99);
      }

      addFeed(state, {
        title: `🌍 ${tourneyName} — Milli Takım Raporu!`,
        body: `${userNatTeam.name} kadrosuna davet edildin! Turnuvada ${intlCaps} maçta ${intlGoals} gol kaydettin. Şampiyon: ${bracket.champion.name}.${won ? ' TARİHİ ZAFER: KUPAYI KALDIRDIN!' : ''}`,
        tone: won ? 'milestone' : 'positive'
      });
    } else {
      addFeed(state, {
        title: `🌍 ${tourneyName} Tamamlandı`,
        body: `Yaz turnuvasında şampiyon ${bracket.champion.name} oldu.${state.mode === 'player' ? ' (Bu turnuvada milli takım kadrosuna giremedin; daha yüksek OVR ve form gerekiyor.)' : ''}`,
        tone: 'neutral'
      });
    }

    state.competitions.intl = {
      name: tourneyName,
      year,
      calledUp,
      natCode,
      bracket
    };
  }

  function startNextSeason(state) {
    // If manager was sacked and didn't pick a club, force accept best offer
    if (state.mode === 'manager' && state.sacked) {
      if (state.offers.length > 0) {
        acceptOffer(state, state.offers[0].id, true);
      } else {
        // Emergency lower league rescue offer
        const rescue = pick(Object.values(state.world.clubs).filter(c => c.tier === 3));
        state.clubId = rescue.id;
        state.squad = generateClubSquad(rescue, 'manager');
        state.sacked = false;
        state.manager.boardTrust = 60;
      }
    }

    // Apply Promotions & Relegations across all 6 countries!
    processPromotionsAndRelegations(state);

    state.season += 1;
    state.phase = 'pre_first_half';
    state.life.courseTakenThisPhase = false;
    state.eventsHandledThisPhase = 0;
    state.activeEvent = null;
    state.offers = [];

    if (state.mode === 'player') {
      state.player.age += 1;
      state.player.contractYears = Math.max(0, state.player.contractYears - 1);
      state.player.fatigue = clamp(state.player.fatigue - 24, 10, 60);
      state.player.seasonStats = { apps: 0, goals: 0, assists: 0, ratingSum: 0, ratingCount: 0, yellow: 0, red: 0, injuryWeeks: 0 };

      // Auto-renew on modest terms if contract hit 0 and player stayed
      if (state.player.contractYears === 0) {
        state.player.contractYears = 1;
        addFeed(state, {
          title: '1 Yıllık Otomatik Uzatma Devreye Girdi',
          body: `Başka bir kulüple anlaşmadığın için ${getCurrentClub(state).name} ile sözleşmen 1 yıl daha uzatıldı.`,
          tone: 'neutral'
        });
      }

      // Forced retirement at 40
      if (state.player.age >= 40) {
        addFeed(state, {
          title: 'Futbolculuk Kariyerinin Sonuna Geldin (40 Yaş)',
          body: 'Artık kramponları asma zamanı! Finans & Hayat sekmesinden Teknik Direktörlüğe geçiş yapabilirsin.',
          tone: 'warning'
        });
      }
    } else {
      state.manager.age += 1;
      state.manager.contractYears = Math.max(1, state.manager.contractYears - 1);
      state.manager.seasonRecord = { p: 0, w: 0, d: 0, l: 0 };
      state.manager.cupBoost = false;
      state.manager.pendingBids = [];
      // Age squad
      state.squad.forEach(pl => {
        pl.age += 1;
        pl.apps = 0; pl.goals = 0; pl.assists = 0;
        pl.marketInquired = false;
        if (pl.age >= 32 && Math.random() < 0.55) pl.ovr = Math.max(50, pl.ovr - 1);
        pl.contractYears = Math.max(1, pl.contractYears - 1);
      });
      // Replace retired 38+ squad players with youth
      state.squad = state.squad.filter(pl => pl.age < 38);
      const club = getCurrentClub(state);
      while (state.squad.length < 20) {
        const pos = pick(Object.keys(D.POSITIONS));
        state.squad.push({
          id: uid('pl'),
          name: randomPersonName(club.country),
          nat: club.country,
          pos,
          age: randInt(17, 19),
          ovr: clamp(club.strength - randInt(5, 9), 50, 74),
          potential: clamp(club.strength + randInt(1, 9), 62, 90),
          key1: 58, key2: 58,
          morale: 76, happiness: 'Mutlu',
          salary: estimateAnnualSalary(58, club.tier, club.country),
          value: 90000, contractYears: 3, isCaptain: false, isCloseAlly: false,
          isListed: false, marketInquired: false, goals: 0, assists: 0, apps: 0
        });
      }
      // Refresh club transfer budget for new season
      club.budget = Math.max(club.budget, Math.round(club.finance * (club.tier === 1 ? 2800000 : club.tier === 2 ? 480000 : 85000)));
      state.scoutList = generateScoutList(state);
    }

    initSeasonCompetitions(state);
    maybeTriggerEvent(state, 0.72);
  }

  function processPromotionsAndRelegations(state) {
    for (const cCode of Object.keys(state.world.leagues)) {
      const l1 = state.world.leagues[cCode][1];
      const l2 = state.world.leagues[cCode][2];
      const l3 = state.world.leagues[cCode][3];

      const s1 = getSortedTable(state, cCode, 1).map(r => r.clubId);
      const s2 = getSortedTable(state, cCode, 2).map(r => r.clubId);
      const s3 = getSortedTable(state, cCode, 3).map(r => r.clubId);

      // Swap Tier 1 <-> Tier 2 (2 direct + optional play-out)
      const down12 = s1.slice(s1.length - l1.relegate);
      const up21 = s2.slice(0, l2.promote);
      if (l1.playout > 0 && Math.random() < 0.45) {
        down12.push(s1[s1.length - l1.relegate - 1]);
        up21.push(s2[l2.promote]);
      }

      // Swap Tier 2 <-> Tier 3
      const down23 = s2.slice(s2.length - l2.relegate);
      const up32 = s3.slice(0, l3.promote);

      const newL1 = s1.filter(id => !down12.includes(id)).concat(up21);
      const newL2 = s2.filter(id => !up21.includes(id) && !down23.includes(id)).concat(down12, up32);
      const newL3 = s3.filter(id => !up32.includes(id)).concat(down23);

      // Safeguard lengths (12 each)
      if (newL1.length === 12 && newL2.length === 12 && newL3.length === 12) {
        l1.clubIds = newL1;
        l2.clubIds = newL2;
        l3.clubIds = newL3;

        newL1.forEach(id => updateClubTier(state, id, 1, l1.name));
        newL2.forEach(id => updateClubTier(state, id, 2, l2.name));
        newL3.forEach(id => updateClubTier(state, id, 3, l3.name));
      }
    }
  }

  function updateClubTier(state, clubId, newTier, newLeagueName) {
    const c = state.world.clubs[clubId];
    const oldTier = c.tier;
    c.tier = newTier;
    c.leagueName = newLeagueName;
    if (newTier < oldTier) {
      c.strength = clamp(c.strength + 2, 55, 90);
      c.finance = clamp(c.finance + 1, 1, 5);
      if (clubId === state.clubId && state.mode === 'player') {
        state.player.justPromotedOrJumped = true;
      }
    } else if (newTier > oldTier) {
      c.strength = clamp(c.strength - 2, 54, 90);
    }
  }

  /* -------------------- CONTEXTUAL EVENT ENGINE -------------------- */
  function maybeTriggerEvent(state, probability = 0.75) {
    if (state.activeEvent) return;
    if (Math.random() > probability) return;

    const club = getCurrentClub(state);
    const contextState = { ...state, currentClub: club };

    const eligible = D.EVENTS.filter(ev => {
      if (ev.mode !== 'both' && ev.mode !== state.mode) return false;
      const lastSeen = state.seenEvents[ev.id];
      if (lastSeen && state.season - lastSeen < 3) return false;
      try {
        return ev.condition(contextState);
      } catch (e) {
        return false;
      }
    });

    if (!eligible.length) return;
    // Prioritize upper_league_shock if flagged
    const shock = eligible.find(e => e.id === 'upper_league_shock');
    const chosen = shock || pick(eligible);

    state.seenEvents[chosen.id] = state.season;
    state.activeEvent = {
      id: chosen.id,
      category: chosen.category,
      title: chosen.title,
      text: chosen.text(contextState),
      choices: chosen.choices.map((ch, idx) => ({
        idx,
        label: ch.label,
        desc: ch.desc,
        risk: ch.risk || 'safe',
        hint: ch.hint || '',
        minCash: ch.minCash || 0
      }))
    };
  }

  function resolveEventChoice(state, choiceIdx) {
    if (!state.activeEvent) return null;
    const evDef = D.EVENTS.find(e => e.id === state.activeEvent.id);
    if (!evDef) { state.activeEvent = null; return null; }

    const ch = evDef.choices[choiceIdx];
    if (!ch) return null;

    if (ch.minCash && state.finance.cash < ch.minCash) {
      return { error: `Bu seçenek için en az ${formatEuroFull(ch.minCash)} nakit gerekli.` };
    }

    let outcome = ch.effect;
    let isWin = true;

    if (ch.gamble) {
      let chance = ch.gamble.chance ?? 0.55;
      if (ch.gamble.useStat && state.mode === 'manager') {
        const sv = state.manager.attrs[ch.gamble.useStat] || 60;
        chance = clamp(0.32 + (sv - 50) * 0.014, 0.25, 0.88);
      } else if (state.mode === 'player') {
        // Mental & mentalCoach slightly improve risky odds
        chance = clamp(chance + (state.player.attrs.mental - 62) * 0.004 + (state.life.staff.mentalCoach ? 0.06 : 0), 0.18, 0.90);
      }
      isWin = Math.random() < chance;
      outcome = isWin ? ch.gamble.win : ch.gamble.lose;
    }

    const deltas = applyOutcome(state, outcome || {});
    addFeed(state, {
      title: `${state.activeEvent.title}`,
      body: outcome?.log || 'Kararın sonuçları kulüp gündemine yansıdı.',
      tone: ch.gamble ? (isWin ? 'positive' : 'negative') : 'neutral',
      deltas
    });

    state.activeEvent = null;
    state.eventsHandledThisPhase += 1;
    saveToSlot(state);
    return { ok: true, outcome, deltas };
  }

  function applyOutcome(state, eff) {
    const deltas = [];
    const club = getCurrentClub(state);

    if (eff.cash) {
      state.finance.cash += eff.cash;
      deltas.push({ label: `${eff.cash >= 0 ? '+' : ''}${formatEuro(eff.cash)}`, type: eff.cash >= 0 ? 'pos' : 'neg' });
    }
    if (eff.cashMult) {
      const amt = Math.round((state.mode === 'player' ? state.player.salary : state.manager.salary) * eff.cashMult);
      state.finance.cash += amt;
      deltas.push({ label: `+${formatEuro(amt)}`, type: 'pos' });
    }
    if (eff.cashPenalty) {
      const amt = Math.round(state.player.salary * eff.cashPenalty);
      state.finance.cash -= amt;
      deltas.push({ label: `-${formatEuro(amt)}`, type: 'neg' });
    }
    if (eff.cashPctPenalty) {
      const amt = Math.round(state.finance.cash * eff.cashPctPenalty);
      state.finance.cash -= amt;
      deltas.push({ label: `-${formatEuro(amt)}`, type: 'neg' });
    }
    if (eff.salaryCut) {
      if (state.mode === 'player') state.player.salary = Math.round(state.player.salary * (1 - eff.salaryCut));
      else state.manager.salary = Math.round(state.manager.salary * (1 - eff.salaryCut));
      deltas.push({ label: `Maaş -%${Math.round(eff.salaryCut * 100)}`, type: 'neg' });
    }
    if (eff.sponsorBonus || eff.sponsorBonusDouble) {
      const mult = eff.sponsorBonusDouble ? 2 : 1;
      const amt = Math.round((state.player.ovr * 950 + state.reputation * 500) * mult);
      state.finance.cash += amt;
      deltas.push({ label: `Sponsor +${formatEuro(amt)}`, type: 'pos' });
    }
    if (eff.reputationBoost) {
      state.reputation = clamp(state.reputation + eff.reputationBoost, 10, 99);
      deltas.push({ label: `Ün +${eff.reputationBoost}`, type: 'pos' });
    }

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
      if (eff.fans) { p.fans = clamp(p.fans + eff.fans, 10, 99); deltas.push({ label: `Taraftar ${eff.fans > 0 ? '+' : ''}${eff.fans}`, type: eff.fans > 0 ? 'pos' : 'neg' }); }
      if (eff.morale) { p.morale = clamp(p.morale + eff.morale, 10, 99); deltas.push({ label: `Moral ${eff.morale > 0 ? '+' : ''}${eff.morale}`, type: eff.morale > 0 ? 'pos' : 'neg' }); }
      if (eff.form) { p.form = clamp(p.form + eff.form, 20, 99); deltas.push({ label: `Form ${eff.form > 0 ? '+' : ''}${eff.form}`, type: eff.form > 0 ? 'pos' : 'neg' }); }
      if (eff.fatigue) { p.fatigue = clamp(p.fatigue + eff.fatigue, 5, 95); }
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
      if (eff.triggerManagerChange) {
        changeClubManager(state, club);
      }
      if (eff.requestLoan) {
        const lowerTier = Math.min(3, club.tier + 1);
        const candidates = state.world.leagues[club.country][lowerTier].clubIds.filter(id => id !== club.id);
        if (candidates.length) {
          const loanClubId = pick(candidates);
          state.clubId = loanClubId;
          p.trust = 72;
          p.benchPenalty = 0;
          deltas.push({ label: `Kiralık: ${state.world.clubs[loanClubId].name}`, type: 'neu' });
        }
      }
    } else {
      const m = state.manager;
      if (eff.trust) { m.boardTrust = clamp(m.boardTrust + eff.trust, 5, 99); deltas.push({ label: `Yönetim ${eff.trust > 0 ? '+' : ''}${eff.trust}`, type: eff.trust > 0 ? 'pos' : 'neg' }); }
      if (eff.fans) { m.fans = clamp(m.fans + eff.fans, 5, 99); deltas.push({ label: `Taraftar ${eff.fans > 0 ? '+' : ''}${eff.fans}`, type: eff.fans > 0 ? 'pos' : 'neg' }); }
      if (eff.morale) { m.squadMorale = clamp(m.squadMorale + eff.morale, 15, 99); deltas.push({ label: `Kadro Morali ${eff.morale > 0 ? '+' : ''}${eff.morale}`, type: eff.morale > 0 ? 'pos' : 'neg' }); }
      if (eff.teamForm) { m.teamFormBoost += eff.teamForm; }
      if (eff.cupBoost) { m.cupBoost = true; }
      if (eff.mgrTactics) { m.attrs.tactics = clamp(m.attrs.tactics + eff.mgrTactics, 45, 96); deltas.push({ label: `Taktik +${eff.mgrTactics}`, type: 'pos' }); }
      if (eff.mgrMan) { m.attrs.manManagement = clamp(m.attrs.manManagement + eff.mgrMan, 45, 96); deltas.push({ label: `Adam Yön. +${eff.mgrMan}`, type: 'pos' }); }
      if (eff.mgrYouth) { m.attrs.youthDev = clamp(m.attrs.youthDev + eff.mgrYouth, 45, 96); deltas.push({ label: `Genç Gel. +${eff.mgrYouth}`, type: 'pos' }); }
      if (eff.mgrNeg) { m.attrs.negotiation = clamp(m.attrs.negotiation + eff.mgrNeg, 45, 96); deltas.push({ label: `Pazarlık +${eff.mgrNeg}`, type: 'pos' }); }
      if (eff.mgrMedia) { m.attrs.media = clamp(m.attrs.media + eff.mgrMedia, 45, 96); deltas.push({ label: `Medya +${eff.mgrMedia}`, type: 'pos' }); }
      m.rating = calcManagerRating(m.attrs);

      if (eff.clubBudgetCut) {
        const cut = Math.round(club.budget * eff.clubBudgetCut);
        club.budget = Math.max(25000, club.budget - cut);
        deltas.push({ label: `Bütçe -${formatEuro(cut)}`, type: 'neg' });
      }
      if (eff.clubBudgetAdd) {
        club.budget += eff.clubBudgetAdd;
        deltas.push({ label: `Bütçe +${formatEuro(eff.clubBudgetAdd)}`, type: 'pos' });
      }
      if (eff.addBargainStar) {
        const pos = pick(['ST', 'CAM', 'W', 'CM']);
        const ovr = clamp(club.strength + 4, 62, 88);
        state.squad.push({
          id: uid('pl'), name: randomPersonName(pick(Object.keys(D.COUNTRIES))), nat: club.country,
          pos, age: 24, ovr, potential: ovr + 4, key1: ovr + 3, key2: ovr + 1,
          morale: 84, happiness: 'Mutlu', salary: estimateAnnualSalary(ovr, club.tier, club.country),
          value: estimateMarketValue(ovr, 24, club.tier, club.country), contractYears: 3,
          isCaptain: false, isCloseAlly: false, isListed: false, marketInquired: false, goals: 0, assists: 0, apps: 0
        });
        deltas.push({ label: `Yeni Yıldız (OVR ${ovr})`, type: 'pos' });
      }
      if (eff.addAcademyWonderkid) {
        const pos = pick(['CAM', 'W', 'ST', 'CM']);
        const ovr = clamp(club.strength - 2, 58, 76);
        state.squad.push({
          id: uid('pl'), name: randomPersonName(club.country), nat: club.country,
          pos, age: 17, ovr, potential: clamp(ovr + 14, 78, 93), key1: ovr + 4, key2: ovr + 2,
          morale: 90, happiness: 'Mutlu', salary: 18000,
          value: estimateMarketValue(ovr, 17, club.tier, club.country), contractYears: 4,
          isCaptain: false, isCloseAlly: false, isListed: false, marketInquired: false, goals: 0, assists: 0, apps: 0
        });
        deltas.push({ label: `Altyapı Cevheri (17 yaş, OVR ${ovr})`, type: 'pos' });
      }
    }
    return deltas;
  }

  /* -------------------- TRANSFER OFFER & NEGOTIATION ENGINE -------------------- */
  function generateTransferOffers(state, windowType) {
    const curClub = getCurrentClub(state);
    const offers = [];

    if (state.mode === 'player') {
      const p = state.player;
      const agent = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
      const foreignLangBonus = Object.entries(state.languages).filter(([k, v]) => k !== D.COUNTRIES[curClub.country].lang && v >= 4).map(([k]) => k);

      // Contract renewal offer in summer if contract <= 1 year
      if (windowType === 'summer' && p.contractYears <= 1 && p.trust >= 38) {
        offers.push(buildPlayerOffer(state, curClub, true, false));
      }

      // Filter realistic buyer clubs
      const allClubs = Object.values(state.world.clubs).filter(c => c.id !== curClub.id);
      const candidates = allClubs.filter(c => {
        const strGap = c.strength - p.ovr;
        // Realistic range: clubs around player's OVR, or up to +9 stronger (upper league jump risk!)
        if (strGap < -6 || strGap > 10) return false;
        const cLang = D.COUNTRIES[c.country].lang;
        const isForeign = c.country !== curClub.country;
        if (isForeign) {
          // Foreign clubs care about agent reach, OVR, or C1 language!
          const knowsLang = (state.languages[cLang] || 0) >= 3 || foreignLangBonus.includes(cLang);
          if (p.ovr < 63 && !knowsLang && agent.id === 'none') return false;
        }
        return true;
      });

      const baseCount = windowType === 'summer' ? 4 : 2;
      const extraCount = (p.form >= 72 ? 1 : 0) + (p.transferDemand ? 1 : 0) + (agent.reach > 1.1 ? 1 : 0);
      const targetCount = clamp(baseCount + extraCount, 1, 5);

      const picked = shuffle(candidates).slice(0, targetCount);
      for (const target of picked) {
        const isLoan = p.age <= 22 && target.strength <= curClub.strength + 1 && Math.random() < 0.25;
        offers.push(buildPlayerOffer(state, target, false, isLoan));
      }
    } else {
      // Manager Mode: Job Offers from other clubs based on reputation, rating & UEFA License!
      const m = state.manager;
      const maxTierAllowed = state.licenseLevel >= 3 ? 1 : state.licenseLevel >= 2 ? 2 : 3;
      const allClubs = Object.values(state.world.clubs).filter(c => c.id !== curClub.id && c.tier >= maxTierAllowed);
      const candidates = allClubs.filter(c => {
        const diff = c.strength - (m.rating + (state.reputation - 45) * 0.25);
        return diff >= -10 && diff <= 7;
      });
      const count = state.sacked ? 4 : (windowType === 'summer' ? 3 : 1);
      for (const target of shuffle(candidates).slice(0, count)) {
        const sal = Math.round(estimateAnnualSalary(target.strength + 2, target.tier, target.country) * 1.2 / 500) * 500;
        offers.push({
          id: uid('off'),
          type: 'manager_job',
          clubId: target.id,
          clubName: target.name,
          leagueName: target.leagueName,
          country: target.country,
          tier: target.tier,
          annualSalary: sal,
          contractYears: randInt(2, 3),
          budget: target.budget,
          expectation: target.finance >= 4 ? 'İlk 3 & Kupa Hedefi' : target.finance >= 3 ? 'Üst Sıralar / Avrupa' : 'Ligde Kalma & İstikrar',
          patience: randInt(60, 85),
          walkedAway: false
        });
      }
    }
    return offers;
  }

  function buildPlayerOffer(state, targetClub, isRenewal, isLoan) {
    const p = state.player;
    const curClub = getCurrentClub(state);
    const tactic = getTactic(targetClub.manager.tacticId);
    const tacticFits = tactic.favoredPos.includes(p.pos);

    // Manager opinion & trust
    const managerWants = isRenewal ? (p.trust >= 60) : (tacticFits && Math.random() < 0.65);
    const opinion = managerWants ? 'Yüksek (Hoca Bizzat İstedi)' : Math.random() < 0.55 ? 'Orta (Rotasyon Planı)' : 'Düşük (Yönetim / Fırsat Transferi)';
    const startTrust = managerWants ? randInt(66, 78) : opinion.startsWith('Orta') ? randInt(52, 62) : randInt(38, 48);

    // Generate 2 competitors at same position
    const comp1Ovr = clamp(targetClub.strength + randInt(-2, 4), 52, 91);
    const comp2Ovr = clamp(targetClub.strength + randInt(-5, 1), 50, 87);
    const competitors = [
      { name: randomPersonName(targetClub.country), age: randInt(22, 32), ovr: comp1Ovr },
      { name: randomPersonName(pick(Object.keys(D.COUNTRIES))), age: randInt(19, 29), ovr: comp2Ovr }
    ].sort((a, b) => b.ovr - a.ovr);

    const starterChance = clamp(Math.round(52 + (p.ovr - competitors[0].ovr) * 8 + (managerWants ? 14 : -8)), 10, 96);
    const roleLabel = starterChance >= 72 ? `Asıl ${D.POSITIONS[p.pos].name}` : starterChance >= 45 ? `Rotasyon ${D.POSITIONS[p.pos].name}` : `Yedek / Gelecek Yatırımı`;

    // Financials
    const freeAgent = p.contractYears <= 1 && state.phase === 'summer';
    const transferFee = (isRenewal || freeAgent || isLoan) ? 0 : Math.round(p.value * rand(0.90, 1.28) / 5000) * 5000;
    const buyOptionFee = isLoan ? Math.round(p.value * 1.15 / 5000) * 5000 : 0;
    const annualSalary = Math.round(estimateAnnualSalary(Math.max(p.ovr, targetClub.strength - 2), targetClub.tier, targetClub.country) * (isRenewal ? 1.05 : rand(0.95, 1.22)) / 500) * 500;
    const signingBonus = Math.round(annualSalary * (freeAgent ? rand(0.35, 0.70) : rand(0.08, 0.22)) / 500) * 500;
    const sellOnPct = (!isRenewal && !freeAgent && !isLoan && curClub.tier >= 2) ? pick([10, 15, 20]) : 0;

    const tierJump = curClub.tier - targetClub.tier;
    const upperLeagueShockWarning = !isRenewal && (tierJump >= 2 || targetClub.strength - p.ovr >= 6);
    const targetLang = D.COUNTRIES[targetClub.country].lang;
    const languageWarning = (state.languages[targetLang] || 0) < 3;

    return {
      id: uid('off'),
      type: isRenewal ? 'renewal' : (isLoan ? 'loan' : 'transfer'),
      clubId: targetClub.id,
      clubName: targetClub.name,
      leagueName: targetClub.leagueName,
      country: targetClub.country,
      tier: targetClub.tier,
      managerName: targetClub.manager.name,
      managerOpinion: opinion,
      startTrust,
      tacticName: tactic.name,
      roleText: `${tactic.formation} · ${roleLabel}`,
      competitors,
      starterChance,
      transferFee,
      buyOptionFee,
      annualSalary,
      signingBonus,
      sellOnPct,
      contractYears: isLoan ? 1 : randInt(2, 4),
      upperLeagueShockWarning,
      languageWarning,
      targetLangName: D.LANGUAGES[targetLang].name,
      patience: randInt(62, 86),
      negotiationRounds: 0,
      walkedAway: false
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

    const greedScore = (salRatio - 1) * 100 + Math.max(0, bonusRatio - 1) * 24 + (feeRatio - 1) * 55;
    const leverage = (state.mode === 'player' ? (state.player.form - 60) * 0.4 + agent.negotiationBonus + (state.player.isCaptain ? 6 : 0) : (state.manager.attrs.negotiation - 55) * 0.7);
    const effectiveGreed = greedScore - leverage;

    offer.negotiationRounds += 1;
    offer.patience -= Math.round(Math.max(15, effectiveGreed * 1.15));

    if (offer.patience <= 0 || salRatio > 1.75) {
      offer.walkedAway = true;
      addFeed(state, {
        title: `Pazarlık Çöktü: ${offer.clubName} Masadan Kalktı!`,
        body: `Taleplerin (${formatEuroFull(reqSal)}/yıl) kulübün bütçe tavanını aştı. ${offer.clubName} transfer görüşmelerini tek taraflı sonlandırdı.`,
        tone: 'negative'
      });
      saveToSlot(state);
      return { status: 'walked', msg: `${offer.clubName} taleplerini fazla uçuk buldu ve masadan kalktı!` };
    }

    if (effectiveGreed <= 14) {
      // Accepted user demands!
      offer.annualSalary = reqSal;
      offer.signingBonus = reqBonus;
      offer.transferFee = reqFee;
      if (demand.contractYears) offer.contractYears = demand.contractYears;
      saveToSlot(state);
      return { status: 'accepted', msg: `${offer.clubName} yeni şartlarını kabul etti! Şimdi sözleşmeyi imzalayabilirsin.` };
    }

    // Counter-offer halfway
    offer.annualSalary = Math.round((offer.annualSalary + reqSal) / 2 / 500) * 500;
    offer.signingBonus = Math.round((offer.signingBonus + reqBonus) / 2 / 500) * 500;
    if (offer.transferFee > 0) offer.transferFee = Math.round((offer.transferFee + reqFee) / 2 / 5000) * 5000;
    saveToSlot(state);
    return { status: 'counter', msg: `${offer.clubName} orta yol önerdi: Yıllık ${formatEuroFull(offer.annualSalary)} + ${formatEuroFull(offer.signingBonus)} imza parası. (Sabır: %${Math.max(5, offer.patience)})` };
  }

  function acceptOffer(state, offerId, silent = false) {
    const offer = state.offers.find(o => o.id === offerId);
    if (!offer || offer.walkedAway) return false;

    const oldClub = getCurrentClub(state);
    const newClub = state.world.clubs[offer.clubId];

    if (state.mode === 'player') {
      const p = state.player;
      const tierJump = oldClub.tier - newClub.tier;
      state.clubId = newClub.id;
      p.salary = offer.annualSalary;
      p.contractYears = offer.contractYears;
      state.finance.cash += offer.signingBonus;

      if (offer.type === 'renewal') {
        p.trust = clamp(p.trust + 10, 20, 99);
        p.fans = clamp(p.fans + 10, 20, 99);
      } else {
        p.trust = offer.startTrust;
        p.fans = 55;
        p.isCaptain = false;
        p.transferDemand = false;
        p.justPromotedOrJumped = offer.upperLeagueShockWarning || tierJump >= 2;
        state.squad = generateClubSquad(newClub, 'player', p);
      }

      if (!silent) {
        addFeed(state, {
          title: offer.type === 'renewal' ? `Yeni Sözleşme: ${newClub.name}` : `RESMİ TRANSFER: ${newClub.name}!`,
          body: `${newClub.name} (${newClub.leagueName}) ile yıllık ${formatEuroFull(offer.annualSalary)} net maaş ve ${formatEuroFull(offer.signingBonus)} imza parasıyla ${offer.contractYears} yıllık sözleşme imzaladın.${offer.transferFee ? ` Bonservis: ${formatEuro(offer.transferFee)}.` : ''}${p.justPromotedOrJumped ? '\n⚠️ Üst lig şoku uyarısı: İlk aylarda tempo ve kadro rekabeti çok sert olacak!' : ''}`,
          tone: 'milestone'
        });
      }
    } else {
      state.clubId = newClub.id;
      state.manager.salary = offer.annualSalary;
      state.manager.contractYears = offer.contractYears;
      state.manager.boardTrust = 68;
      state.manager.fans = 62;
      state.manager.tacticId = newClub.manager.tacticId || 'balanced_4231';
      state.sacked = false;
      state.squad = generateClubSquad(newClub, 'manager');
      state.scoutList = generateScoutList(state);
      if (!silent) {
        addFeed(state, {
          title: `Yeni Kulübe: ${newClub.name}!`,
          body: `${newClub.name} (${newClub.leagueName}) ile yıllık ${formatEuroFull(offer.annualSalary)} maaşla anlaştın. Transfer bütçesi: ${formatEuro(newClub.budget)}.`,
          tone: 'milestone'
        });
      }
    }

    state.offers = [];
    saveToSlot(state);
    return true;
  }

  /* -------------------- OFF-PITCH LIFE, LANGUAGES, INVESTMENTS & LICENSES -------------------- */
  function takeLanguageCourse(state, langCode) {
    const cur = state.languages[langCode] || 0;
    if (cur >= 5) return { error: 'Bu dilde zaten C1+ seviyesindesin.' };
    if (state.life.courseTakenThisPhase) return { error: 'Bu dönemde zaten bir dil kursu aldın; bir sonraki dönemde devam edebilirsin.' };
    const langObj = D.LANGUAGES[langCode];
    const cost = Math.round(langObj.costPerLevel * (1 + cur * 0.25));
    if (state.finance.cash < cost) return { error: `Yetersiz nakit (${formatEuroFull(cost)} gerekli).` };

    state.finance.cash -= cost;
    state.languages[langCode] = cur + 1;
    state.life.courseTakenThisPhase = true;
    addFeed(state, {
      title: `Dil Eğitimi: ${langObj.name} → ${D.LANG_LEVELS[cur + 1]}`,
      body: `${formatEuroFull(cost)} karşılığında yoğun özel ders aldın ve ${langObj.name} seviyeni ${D.LANG_LEVELS[cur + 1]} düzeyine çıkardın.`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function buyInvestment(state, invId) {
    const item = D.INVESTMENTS.find(i => i.id === invId);
    if (!item) return { error: 'Yatırım bulunamadı.' };
    const owned = state.finance.investments[invId] || 0;
    if (owned >= item.maxOwn) return { error: 'Bu yatırımdan maksimum adede ulaştın.' };
    if (state.finance.cash < item.cost) return { error: `Yetersiz nakit (${formatEuroFull(item.cost)} gerekli).` };

    state.finance.cash -= item.cost;
    state.finance.investments[invId] = owned + 1;
    state.finance.passiveIncome += item.annualIncome;

    if (state.mode === 'player') state.player.morale = clamp(state.player.morale + item.moraleBonus, 10, 99);
    else state.manager.attrs.youthDev = clamp(state.manager.attrs.youthDev + (invId === 'football_academy' ? 4 : 0), 45, 96);

    addFeed(state, {
      title: `Yatırım Yapıldı: ${item.name}`,
      body: `${formatEuroFull(item.cost)} ödeyerek "${item.name}" sahibi oldun.${item.annualIncome ? ` Yıllık pasif gelirin +${formatEuroFull(item.annualIncome)} arttı.` : ''}`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function togglePersonalStaff(state, staffId) {
    const st = D.PERSONAL_STAFF.find(s => s.id === staffId);
    if (!st) return { error: 'Bulunamadı.' };
    const active = !!state.life.staff[staffId];
    if (!active && state.finance.cash < st.annualCost * 0.5) {
      return { error: `İşe alım peşinatı için en az ${formatEuroFull(st.annualCost * 0.5)} nakit gerekli.` };
    }
    state.life.staff[staffId] = !active;
    if (!active) state.finance.cash -= Math.round(st.annualCost * 0.25);
    saveToSlot(state);
    return { ok: true, active: !active };
  }

  function changeAgent(state, newAgentId) {
    const current = D.AGENTS.find(a => a.id === state.life.agentId) || D.AGENTS[0];
    const next = D.AGENTS.find(a => a.id === newAgentId);
    if (!next || next.id === current.id) return { error: 'Geçersiz menajer seçimi.' };
    if (state.player.ovr < next.minOvr) return { error: `Bu ajans en az ${next.minOvr} OVR oyuncularla çalışıyor.` };
    if (current.buyoutFee > 0 && state.finance.cash < current.buyoutFee) {
      return { error: `Mevcut menajerin fesih bedeli olan ${formatEuroFull(current.buyoutFee)} için nakdin yetersiz.` };
    }
    if (current.buyoutFee > 0) state.finance.cash -= current.buyoutFee;
    state.life.agentId = next.id;
    addFeed(state, {
      title: `Menajer Değişikliği: ${next.name}`,
      body: `${current.buyoutFee > 0 ? `Eski ajansa ${formatEuroFull(current.buyoutFee)} fesih bedeli ödedin. ` : ''}Artık temsilcin: ${next.name} (Komisyon %${Math.round(next.commission * 100)}).`,
      tone: 'neutral'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function setRelationshipStage(state, idx) {
    if (idx < 0 || idx >= D.RELATIONSHIP_STAGES.length) return { error: 'Geçersiz.' };
    state.life.relationshipIdx = idx;
    const st = D.RELATIONSHIP_STAGES[idx];
    if (state.mode === 'player') state.player.morale = clamp(state.player.morale + 4, 10, 99);
    addFeed(state, {
      title: `Özel Hayat: ${st.name}`,
      body: `Hayatında yeni bir sayfa açtın: ${st.name}. ${st.desc}`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function pursueLicense(state) {
    const nextLvl = state.licenseLevel + 1;
    const lic = D.LICENSES[nextLvl];
    if (!lic) return { error: 'Zaten en üst seviye UEFA Pro-Lisansa sahipsin!' };
    const age = state.mode === 'player' ? state.player.age : state.manager.age;
    if (age < lic.minAge) return { error: `${lic.name} için en az ${lic.minAge} yaşında olmalısın.` };
    if (state.finance.cash < lic.cost) return { error: `Kurs bedeli ${formatEuroFull(lic.cost)} için nakdin yetersiz.` };

    state.finance.cash -= lic.cost;
    state.licenseLevel = nextLvl;
    state.reputation = clamp(state.reputation + 5, 10, 99);
    if (state.mode === 'manager') {
      state.manager.attrs.tactics = clamp(state.manager.attrs.tactics + 3, 45, 96);
      state.manager.rating = calcManagerRating(state.manager.attrs);
    }
    addFeed(state, {
      title: `🎓 Antrenörlük Diploması: ${lic.name}`,
      body: `${formatEuroFull(lic.cost)} eğitim bedeliyle ${lic.name} kursunu başarıyla tamamladın! ${lic.desc}`,
      tone: 'milestone'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function transitionToManager(state) {
    if (state.mode === 'manager') return { error: 'Zaten Teknik Direktörsün.' };
    if (state.player.age < 26) return { error: 'Teknik direktörlüğe geçiş için en az 26 yaşında olmalısın.' };

    const p = state.player;
    const licBonus = D.LICENSES[state.licenseLevel]?.repBonus || 0;
    const baseStat = clamp(Math.round(52 + (p.attrs.mental - 55) * 0.35 + licBonus * 0.45 + (p.isCaptain ? 4 : 0)), 52, 78);

    state.mode = 'manager';
    state.manager.age = p.age;
    state.manager.attrs = {
      tactics: clamp(baseStat + randInt(-2, 4), 50, 82),
      manManagement: clamp(baseStat + (p.isCaptain ? 5 : 1) + randInt(-2, 3), 50, 84),
      youthDev: clamp(baseStat + (state.finance.investments.football_academy ? 6 : 0) + randInt(-3, 3), 50, 84),
      negotiation: clamp(baseStat + randInt(-3, 4), 50, 82),
      media: clamp(baseStat + Math.round(state.reputation * 0.12), 50, 84)
    };
    state.manager.rating = calcManagerRating(state.manager.attrs);
    state.manager.boardTrust = 70;
    state.manager.fans = clamp(p.fans + 8, 50, 95);
    state.manager.squadMorale = 74;
    state.manager.salary = Math.round(getCurrentClub(state).tier === 1 ? 420000 : getCurrentClub(state).tier === 2 ? 140000 : 48000);
    state.manager.contractYears = 2;

    // Ensure at least UEFA B if transitioning as caretaker/player-manager
    if (state.licenseLevel === 0) state.licenseLevel = 1;

    const club = getCurrentClub(state);
    state.squad = generateClubSquad(club, 'manager');
    state.scoutList = generateScoutList(state);
    state.activeEvent = null;

    addFeed(state, {
      title: '👔 KRAMPONLAR ASILDI — TEKNİK DİREKTÖRLÜK BAŞLADI!',
      body: `${p.careerTotals.apps} maç, ${p.careerTotals.goals} gol ve ${p.careerTotals.assists} asistlik futbolculuk kariyerine nokta koydun! ${club.name} seni yeni teknik direktörü olarak göreve getirdi (Hoca Puanı: ${state.manager.rating}).`,
      tone: 'milestone'
    });

    saveToSlot(state);
    return { ok: true };
  }

  /* -------------------- MANAGER HUB ACTIONS -------------------- */
  function setManagerTactic(state, tacticId) {
    if (state.mode !== 'manager') return;
    state.manager.tacticId = tacticId;
    saveToSlot(state);
  }

  function inquireMarketPrice(state, playerId) {
    const pl = state.squad.find(x => x.id === playerId);
    if (!pl) return { error: 'Oyuncu bulunamadı.' };
    if (pl.marketInquired) return { error: 'Bu oyuncu için bu dönem zaten fiyat yoklaması çekildi.' };

    pl.marketInquired = true;
    pl.isListed = true;

    // Realism: Morale crisis if Captain or Close Ally is shopped!
    let crisisNote = '';
    if (pl.isCaptain || pl.isCloseAlly) {
      const hit = pl.isCaptain ? 13 : 8;
      state.manager.squadMorale = clamp(state.manager.squadMorale - hit, 15, 99);
      state.squad.forEach(t => { t.morale = clamp(t.morale - (pl.isCaptain ? 10 : 6), 20, 98); });
      pl.morale = clamp(pl.morale - 22, 15, 95);
      pl.happiness = 'Öfkeli (Satışa Çıkarıldı)';
      crisisNote = pl.isCaptain
        ? ` ⚠️ SOYUNMA ODASI KRİZİ: Takım kaptanı ${pl.name}'i piyasaya sürmen soyunma odasında büyük tepki yarattı! (Kadro Morali -${hit})`
        : ` ⚠️ Soyunma odasındaki yakın çevresi ${pl.name}'in satılığa çıkarılmasına tepki gösterdi! (Kadro Morali -${hit})`;
    } else {
      pl.morale = clamp(pl.morale - 10, 20, 95);
    }

    const buyer = pick(Object.values(state.world.clubs).filter(c => c.id !== state.clubId));
    const bidAmount = Math.round(pl.value * rand(0.82, 1.28) / 5000) * 5000;

    state.manager.pendingBids.push({
      id: uid('bid'),
      playerId: pl.id,
      playerName: pl.name,
      playerPos: pl.pos,
      playerOvr: pl.ovr,
      buyerName: buyer.name,
      amount: bidAmount
    });

    addFeed(state, {
      title: `Fiyat Yoklaması: ${pl.name} → ${formatEuro(bidAmount)}`,
      body: `${buyer.name}, ${pl.name} için ${formatEuroFull(bidAmount)} bonservis teklif etti.${crisisNote}`,
      tone: crisisNote ? 'warning' : 'neutral'
    });
    saveToSlot(state);
    return { ok: true, bidAmount, buyerName: buyer.name, crisisNote };
  }

  function acceptSquadBid(state, bidId) {
    const idx = state.manager.pendingBids.findIndex(b => b.id === bidId);
    if (idx === -1) return { error: 'Teklif bulunamadı.' };
    const bid = state.manager.pendingBids[idx];
    const club = getCurrentClub(state);

    state.squad = state.squad.filter(p => p.id !== bid.playerId);
    state.manager.pendingBids.splice(idx, 1);
    club.budget += bid.amount;

    addFeed(state, {
      title: `Oyuncu Satıldı: ${bid.playerName} (${formatEuro(bid.amount)})`,
      body: `${bid.playerName}, ${formatEuroFull(bid.amount)} karşılığında ${bid.buyerName} kulübüne transfer oldu. Bütçen: ${formatEuro(club.budget)}.`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function talkToSquadPlayer(state, playerId) {
    const pl = state.squad.find(x => x.id === playerId);
    if (!pl) return { error: 'Oyuncu bulunamadı.' };
    const chance = clamp(0.35 + (state.manager.attrs.manManagement - 50) * 0.015, 0.25, 0.90);
    const success = Math.random() < chance;
    if (success) {
      pl.morale = clamp(pl.morale + 18, 25, 96);
      pl.happiness = 'İkna Oldu';
      state.manager.attrs.manManagement = clamp(state.manager.attrs.manManagement + 1, 45, 96);
      state.manager.rating = calcManagerRating(state.manager.attrs);
      saveToSlot(state);
      return { ok: true, success: true, msg: `${pl.name} ile birebir görüşme harika geçti; rolünü kabul etti ve morali yükseldi!` };
    } else {
      pl.morale = clamp(pl.morale - 6, 15, 90);
      saveToSlot(state);
      return { ok: true, success: false, msg: `${pl.name} sözlerine ikna olmadı ve hâlâ daha fazla süre istiyor.` };
    }
  }

  function signScoutPlayer(state, scoutId, asLoan = false) {
    const idx = state.scoutList.findIndex(s => s.id === scoutId);
    if (idx === -1) return { error: 'Oyuncu bulunamadı.' };
    const sc = state.scoutList[idx];
    const club = getCurrentClub(state);
    const cost = asLoan ? sc.loanFee : sc.fee;

    if (club.budget < cost) return { error: `Kulüp bütçesi yetersiz! (${formatEuro(cost)} gerekli, mevcut ${formatEuro(club.budget)})` };

    club.budget -= cost;
    state.squad.push({
      id: uid('pl'),
      name: sc.name,
      nat: sc.nat,
      pos: sc.pos,
      age: sc.age,
      ovr: sc.ovr,
      potential: sc.potential,
      key1: sc.ovr + 2,
      key2: sc.ovr,
      morale: 84,
      happiness: asLoan ? 'Kiralık (Opsiyonlu)' : 'Yeni Transfer',
      salary: sc.salary,
      value: sc.fee,
      contractYears: asLoan ? 1 : 3,
      isCaptain: false,
      isCloseAlly: false,
      isListed: false,
      marketInquired: false,
      goals: 0, assists: 0, apps: 0
    });
    state.scoutList.splice(idx, 1);

    addFeed(state, {
      title: asLoan ? `Kiralık Transfer: ${sc.name}` : `Yeni Transfer: ${sc.name} (OVR ${sc.ovr})`,
      body: `${sc.sourceClub} kulübünden ${sc.name} (${D.POSITIONS[sc.pos].name}, ${sc.age} yaş) ${formatEuroFull(cost)} bedelle kadroya katıldı.${asLoan ? ` Satın alma opsiyonu: ${formatEuro(sc.buyOption)}.` : ''}`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true };
  }

  function requestBudgetIncrease(state) {
    const club = getCurrentClub(state);
    const m = state.manager;
    const chance = clamp(0.25 + (m.boardTrust - 50) * 0.015 + (m.attrs.negotiation - 55) * 0.01, 0.15, 0.85);
    if (Math.random() < chance) {
      const add = Math.round(club.budget * rand(0.22, 0.40) + (club.tier === 1 ? 800000 : club.tier === 2 ? 180000 : 45000));
      club.budget += add;
      m.boardTrust = clamp(m.boardTrust - 4, 10, 99);
      addFeed(state, {
        title: `Yönetim Bütçe Artırımını Onayladı! (+${formatEuro(add)})`,
        body: `Israrcı sunumun sonuç verdi; yönetim transfer bütçesine ${formatEuroFull(add)} ek kaynak aktardı.`,
        tone: 'positive'
      });
      saveToSlot(state);
      return { ok: true, success: true, msg: `Yönetim +${formatEuro(add)} ek bütçe onayladı!` };
    } else {
      m.boardTrust = clamp(m.boardTrust - 10, 10, 99);
      addFeed(state, {
        title: 'Bütçe Artırımı Reddedildi',
        body: `Yönetim mali disiplini gerekçe göstererek talebini reddetti ve baskından rahatsız oldu (Güven -10).`,
        tone: 'negative'
      });
      saveToSlot(state);
      return { ok: true, success: false, msg: 'Yönetim ek bütçe talebini reddetti (Yönetim Güveni -10).' };
    }
  }

  function distributePersonalBonus(state) {
    const club = getCurrentClub(state);
    const amount = club.tier === 1 ? 80000 : club.tier === 2 ? 25000 : 10000;
    if (state.finance.cash < amount) return { error: `Şahsi servetin yetersiz (${formatEuroFull(amount)} gerekli).` };

    state.finance.cash -= amount;
    state.manager.squadMorale = clamp(state.manager.squadMorale + 12, 20, 99);
    state.manager.teamFormBoost += 4;
    state.squad.forEach(p => { p.morale = clamp(p.morale + 10, 20, 99); });

    addFeed(state, {
      title: `Şahsi Servetten Takıma Prim Dağıtıldı (${formatEuro(amount)})`,
      body: `Kendi cebinden ${formatEuroFull(amount)} prim dağıttın! Soyunma odası coştu, takım önümüzdeki maçlara müthiş motive çıkacak.`,
      tone: 'positive'
    });
    saveToSlot(state);
    return { ok: true, amount };
  }

  function investInClubOwnership(state) {
    const club = getCurrentClub(state);
    const rule = D.COUNTRIES[club.country].ownershipRule;
    const curPct = state.manager.clubShares[club.id] || 0;
    const stepPct = 5;
    const maxPct = rule === '50+1' ? 24.9 : rule === 'dernek' ? 15 : 49;

    if (curPct >= maxPct) {
      return {
        error: rule === '50+1'
          ? `Almanya 50+1 Kuralı gereği kulübün çoğunluk kontrolü dernekte kalmak zorundadır; azınlık stratejik ortaklık tavanına (%${maxPct}) ulaştın.`
          : `Bu kulüpteki azınlık ortaklık üst sınırına (%${maxPct}) ulaştın.`
      };
    }

    const clubValuation = club.tier === 1 ? club.finance * 18000000 : club.tier === 2 ? club.finance * 3500000 : club.finance * 650000;
    const cost = Math.round(clubValuation * (stepPct / 100) / 5000) * 5000;
    if (state.finance.cash < cost) return { error: `%${stepPct} hisse için ${formatEuroFull(cost)} şahsi nakit gerekli.` };

    state.finance.cash -= cost;
    const newPct = Math.min(maxPct, Number((curPct + stepPct).toFixed(1)));
    state.manager.clubShares[club.id] = newPct;
    state.manager.boardTrust = clamp(state.manager.boardTrust + 12, 10, 99);
    club.budget += Math.round(cost * 0.45);

    addFeed(state, {
      title: `Kulüp Ortaklığı: ${club.name} (%${newPct} Hisse)`,
      body: `${formatEuroFull(cost)} karşılığında ${club.name} stratejik ortağı oldun.${rule === '50+1' ? ' (Almanya 50+1 Kuralı çerçevesinde azınlık hissesi.)' : ''} Kulüp transfer bütçesine kaynak aktarıldı ve koltuğun çok güçlendi!`,
      tone: 'milestone'
    });
    saveToSlot(state);
    return { ok: true, newPct, cost };
  }

  /* -------------------- SAVE SYSTEM (3 SLOTS + JSON EXPORT/IMPORT) -------------------- */
  function saveToSlot(state) {
    try {
      const slot = state.slot ?? 0;
      const payload = JSON.stringify(state);
      localStorage.setItem(`${SLOT_PREFIX}${slot}`, payload);
      return true;
    } catch (e) {
      console.warn('Save failed:', e);
      return false;
    }
  }

  function loadSlot(slot) {
    try {
      const raw = localStorage.getItem(`${SLOT_PREFIX}${slot}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      parsed.slot = slot;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function deleteSlot(slot) {
    localStorage.removeItem(`${SLOT_PREFIX}${slot}`);
  }

  function listSlots() {
    const out = [];
    for (let i = 0; i < 3; i++) {
      const st = loadSlot(i);
      if (st) {
        const club = st.world?.clubs?.[st.clubId];
        out.push({
          slot: i,
          empty: false,
          name: st.name,
          mode: st.mode,
          clubName: club?.name || '—',
          leagueName: club?.leagueName || '—',
          club,
          season: getSeasonLabel(st),
          date: getDateLabel(st),
          ovr: st.mode === 'player' ? st.player.ovr : st.manager.rating,
          age: st.mode === 'player' ? st.player.age : st.manager.age
        });
      } else {
        out.push({ slot: i, empty: true });
      }
    }
    return out;
  }

  function exportStateJson(state) {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kariyer27_${state.name.toLowerCase().replace(/\s+/g, '_')}_${state.season}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function importStateJson(jsonText, targetSlot) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !parsed.world || !parsed.clubId || !parsed.player) {
      throw new Error('Geçersiz Kariyer 27 kayıt dosyası.');
    }
    parsed.slot = targetSlot;
    saveToSlot(parsed);
    return parsed;
  }

  global.KariyerEngine = {
    formatEuro,
    formatEuroFull,
    randomPersonName,
    getTactic,
    getCurrentClub,
    getDateLabel,
    getSeasonLabel,
    getSortedTable,
    getUserLeagueRank,
    createNewCareer,
    advancePhase,
    resolveEventChoice,
    negotiateOffer,
    acceptOffer,
    takeLanguageCourse,
    buyInvestment,
    togglePersonalStaff,
    changeAgent,
    setRelationshipStage,
    pursueLicense,
    transitionToManager,
    setManagerTactic,
    inquireMarketPrice,
    acceptSquadBid,
    talkToSquadPlayer,
    signScoutPlayer,
    requestBudgetIncrease,
    distributePersonalBonus,
    investInClubOwnership,
    saveToSlot,
    loadSlot,
    deleteSlot,
    listSlots,
    exportStateJson,
    importStateJson
  };
})(window);
