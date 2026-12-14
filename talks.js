/* ==========================================================================
   KARİYER 27 — Kulüp İçi: hoca, yönetim, kaptan ve menajerle konuşmalar
   Rastgele olay pencerelerinin yerini alır. Mesajlar oyuncunun/kulübün
   gerçek durumundan (form, süre, sözleşme, lig sırası, sakatlık…) doğar ve
   verilen cevapların oyuna kalıcı etkisi olur.
   ========================================================================== */
(function (global) {
  'use strict';
  const E = () => global.KariyerEngine;
  const D = () => global.KariyerData;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const chance = p => Math.random() < p;
  const euro = v => E().formatEuroFull(Math.round(v));

  const MAX_NEW_PER_WEEK = 2;
  const EXPIRE_TICKS = 3;
  const INBOX_LIMIT = 60;

  /* -------------------- STATE -------------------- */
  function ensure(state) {
    if (!state.inbox) state.inbox = [];
    if (!state.talkMeta) state.talkMeta = { tick: 0, last: {}, flags: {}, names: {}, cooldowns: {} };
    const tm = state.talkMeta;
    tm.last = tm.last || {}; tm.flags = tm.flags || {}; tm.names = tm.names || {}; tm.cooldowns = tm.cooldowns || {};
    if (state.mode === 'player' && state.player) {
      const p = state.player;
      if (p.boardRel === undefined) p.boardRel = 55;
      if (p.squadRel === undefined) p.squadRel = 55;
    }
    return tm;
  }
  const tickOf = s => s.talkMeta?.tick || 0;
  const flagKey = (s, k) => `${k}:${s.season}`;
  const hasFlag = (s, k) => !!s.talkMeta.flags[flagKey(s, k)];
  const setFlag = (s, k) => { s.talkMeta.flags[flagKey(s, k)] = 1; };
  const sinceLast = (s, k) => tickOf(s) - (s.talkMeta.last[k] ?? -999);

  function club(s) { return E().getCurrentClub(s); }
  function leagueInfo(s) {
    const c = club(s);
    const ids = E().getClubGroupIds(s, c.id);
    const n = ids.length;
    const rank = E().getClubLeagueRank(s, c.id);
    const byStr = ids.slice().sort((a, b) => s.world.clubs[b].s - s.world.clubs[a].s);
    const expected = byStr.indexOf(c.id) + 1;
    const swap = E().getSwapCounts(s, c.country, c.tier);
    return { c, n, rank, expected, swap, games: 2 * (n - 1) };
  }

  /* -------------------- CONTACTS -------------------- */
  function presidentName(s) {
    const c = club(s);
    const k = 'pres:' + c.id;
    if (!s.talkMeta.names[k]) s.talkMeta.names[k] = E().randomPersonName(c.country);
    return s.talkMeta.names[k];
  }
  function captainOf(s) {
    const c = club(s);
    const k = `cap:${c.id}:${s.season}`;
    const sq = s.squad || [];
    if (s.talkMeta.names[k] && sq.some(x => x.name === s.talkMeta.names[k])) return sq.find(x => x.name === s.talkMeta.names[k]);
    let cap = sq.find(x => x.isCaptain);
    if (!cap) {
      const core = sq.slice().sort((a, b) => b.ovr - a.ovr).slice(0, 14);
      cap = core.sort((a, b) => (b.age * 1.5 + b.ovr) - (a.age * 1.5 + a.ovr))[0];
    }
    if (cap) s.talkMeta.names[k] = cap.name;
    return cap || { name: 'Takım Kaptanı', age: 30, ovr: c.strength, pos: 'CM' };
  }
  function agentContact(s) {
    const a = D().AGENTS.find(x => x.id === s.life?.agentId) || D().AGENTS[0];
    if (a.id === 'none') {
      const k = 'adv';
      if (!s.talkMeta.names[k]) s.talkMeta.names[k] = E().randomPersonName(s.nationality);
      return { name: s.talkMeta.names[k], role: 'Danışman (ajans yok)', agent: a };
    }
    const k = 'agt:' + a.id;
    if (!s.talkMeta.names[k]) s.talkMeta.names[k] = E().randomPersonName(s.nationality);
    return { name: s.talkMeta.names[k], role: a.name, agent: a };
  }

  function relOf(s, who) {
    if (s.mode === 'player') {
      const p = s.player;
      if (who === 'coach') return p.trust;
      if (who === 'board') return p.boardRel ?? 55;
      if (who === 'captain') return p.squadRel ?? 55;
      return null;
    }
    const m = s.manager;
    if (who === 'board') return m.boardTrust;
    if (who === 'captain') return m.squadMorale;
    return null;
  }
  function relLabel(v) {
    if (v === null || v === undefined) return '';
    if (v >= 80) return 'Çok iyi';
    if (v >= 65) return 'İyi';
    if (v >= 50) return 'Normal';
    if (v >= 35) return 'Gergin';
    return 'Kötü';
  }

  function getContacts(state) {
    ensure(state);
    const s = state;
    const c = club(s);
    const list = [];
    if (s.mode === 'player') {
      list.push({ id: 'coach', name: c.manager.name, role: 'Teknik Direktör', relName: 'Hoca güveni' });
      list.push({ id: 'board', name: presidentName(s), role: `Başkan · ${c.name}`, relName: 'Yönetimle ilişki' });
      const cap = captainOf(s);
      list.push({ id: 'captain', name: s.player.isCaptain ? 'Takım arkadaşların' : cap.name, role: s.player.isCaptain ? 'Kaptan sensin' : 'Takım Kaptanı', relName: 'Soyunma odası' });
      const ag = agentContact(s);
      list.push({ id: 'agent', name: ag.name, role: ag.role, relName: '' });
    } else {
      list.push({ id: 'board', name: presidentName(s), role: `Başkan · ${c.name}`, relName: 'Yönetim güveni' });
      const cap = captainOf(s);
      list.push({ id: 'captain', name: cap.name, role: 'Takım Kaptanı', relName: 'Takım morali' });
      const k = 'asst:' + c.id;
      if (!s.talkMeta.names[k]) s.talkMeta.names[k] = E().randomPersonName(c.country);
      list.push({ id: 'assistant', name: s.talkMeta.names[k], role: 'Yardımcı Antrenör', relName: '' });
    }
    for (const x of list) {
      x.rel = relOf(s, x.id);
      x.relText = relLabel(x.rel);
      const msgs = s.inbox.filter(m => m.from === x.id);
      x.unread = msgs.filter(m => m.unread).length;
      x.pending = msgs.filter(m => !m.resolved && m.choices && m.choices.length).length;
      x.last = msgs[0] || null;
    }
    return list;
  }

  /* -------------------- EFFECTS -------------------- */
  function sign(v) { return v > 0 ? `+${v}` : `${v}`; }

  function applyEff(s, eff) {
    if (!eff) return [];
    const deltas = [];
    const rest = { ...eff };
    const t = tickOf(s);
    const custom = ['boardRel', 'squadRel', 'startBoost', 'restNext', 'wantsLoan', 'salaryPct', 'contractYears', 'sharpness',
      'tacticalFit', 'mediaRep', 'injuryWeeks', 'trainingFocus', 'teamSpirit', 'langCourse', 'seasonTarget', 'clubTarget',
      'boardPromise', 'captain', 'transferDemandOff', 'morale', 'fatigue', 'form', 'fans', 'teamForm', 'budget', 'cashBonusSalary'];
    for (const k of custom) delete rest[k];

    if (s.mode === 'player') {
      const p = s.player;
      if (eff.boardRel) { p.boardRel = Math.round(clamp((p.boardRel ?? 55) + eff.boardRel, 5, 99) * 10) / 10; deltas.push({ label: `Yönetim ${sign(eff.boardRel)}`, type: eff.boardRel > 0 ? 'pos' : 'neg' }); }
      if (eff.squadRel) { p.squadRel = Math.round(clamp((p.squadRel ?? 55) + eff.squadRel, 5, 99) * 10) / 10; deltas.push({ label: `Soyunma odası ${sign(eff.squadRel)}`, type: eff.squadRel > 0 ? 'pos' : 'neg' }); }
      if (eff.morale) { p.morale = clamp(p.morale + eff.morale, 10, 99); deltas.push({ label: `Moral ${sign(eff.morale)}`, type: eff.morale > 0 ? 'pos' : 'neg' }); }
      if (eff.form) { p.form = clamp(p.form + eff.form, 20, 99); deltas.push({ label: `Form ${sign(eff.form)}`, type: eff.form > 0 ? 'pos' : 'neg' }); }
      if (eff.fatigue) { p.fatigue = clamp(p.fatigue + eff.fatigue, 5, 96); deltas.push({ label: `Yorgunluk ${sign(eff.fatigue)}`, type: eff.fatigue < 0 ? 'pos' : 'neg' }); }
      if (eff.fans) { p.fans = clamp(p.fans + eff.fans, 10, 99); deltas.push({ label: `Taraftar ${sign(eff.fans)}`, type: eff.fans > 0 ? 'pos' : 'neg' }); }
      if (eff.sharpness) { p.sharpness = clamp((p.sharpness ?? 70) + eff.sharpness, 20, 99); deltas.push({ label: `Maç ritmi ${sign(eff.sharpness)}`, type: eff.sharpness > 0 ? 'pos' : 'neg' }); }
      if (eff.tacticalFit) { p.tacticalFit = clamp((p.tacticalFit ?? 65) + eff.tacticalFit, 20, 99); deltas.push({ label: `Taktik uyum ${sign(eff.tacticalFit)}`, type: eff.tacticalFit > 0 ? 'pos' : 'neg' }); }
      if (eff.mediaRep) { p.mediaRep = clamp((p.mediaRep ?? 50) + eff.mediaRep, 5, 99); deltas.push({ label: `Medya ${sign(eff.mediaRep)}`, type: eff.mediaRep > 0 ? 'pos' : 'neg' }); }
      if (eff.startBoost) {
        const b = eff.startBoost;
        p.startBoost = { val: b.val, label: b.label, until: t + (b.weeks || 3) - 1 };
        deltas.push({ label: b.val > 0 ? `İlk 11 şansı ↑ (${b.weeks || 3} hf)` : `İlk 11 şansı ↓ (${b.weeks || 3} hf)`, type: b.val > 0 ? 'pos' : 'neg' });
      }
      if (eff.restNext) { p.restNext = true; deltas.push({ label: 'Sonraki maç dinlenme', type: 'neu' }); }
      if (eff.wantsLoan !== undefined) { p.wantsLoan = eff.wantsLoan; if (eff.wantsLoan) deltas.push({ label: 'Kiralık listesinde', type: 'neu' }); }
      if (eff.transferDemandOff) p.transferDemand = false;
      if (eff.salaryPct) {
        p.salary = Math.round(p.salary * (1 + eff.salaryPct) / 500) * 500;
        deltas.push({ label: `Maaş ${eff.salaryPct > 0 ? '+' : ''}${Math.round(eff.salaryPct * 100)}%`, type: eff.salaryPct > 0 ? 'pos' : 'neg' });
      }
      if (eff.contractYears) {
        p.contractYears = eff.contractYears;
        if (s.week >= E().MAX_WEEK) p.contractFresh = true;
        deltas.push({ label: `Sözleşme ${eff.contractYears} yıl`, type: 'pos' });
      }
      if (eff.injuryWeeks && p.injuryWeeksLeft > 0) {
        p.injuryWeeksLeft = Math.max(1, p.injuryWeeksLeft + eff.injuryWeeks);
        deltas.push({ label: `Sakatlık ${sign(eff.injuryWeeks)} hf`, type: eff.injuryWeeks < 0 ? 'pos' : 'neg' });
      }
      if (eff.trainingFocus) { p.trainingFocus = eff.trainingFocus; const f = D().TRAINING_FOCUSES.find(x => x.id === eff.trainingFocus); deltas.push({ label: `Antrenman: ${f ? f.name : eff.trainingFocus}`, type: 'neu' }); }
      if (eff.captain) { p.isCaptain = true; deltas.push({ label: 'Kaptanlık', type: 'pos' }); }
      if (eff.cashBonusSalary) {
        const a = Math.round(p.salary * eff.cashBonusSalary / 100) * 100;
        s.finance.cash += a;
        deltas.push({ label: `Prim +${E().formatEuro(a)}`, type: 'pos' });
      }
    } else {
      const m = s.manager;
      if (eff.morale) { m.squadMorale = clamp(m.squadMorale + eff.morale, 15, 99); deltas.push({ label: `Takım morali ${sign(eff.morale)}`, type: eff.morale > 0 ? 'pos' : 'neg' }); }
      if (eff.fans) { m.fans = clamp(m.fans + eff.fans, 5, 99); deltas.push({ label: `Taraftar ${sign(eff.fans)}`, type: eff.fans > 0 ? 'pos' : 'neg' }); }
      if (eff.teamForm) { m.teamFormBoost += eff.teamForm; deltas.push({ label: `Takım formu ${eff.teamForm > 0 ? '↑' : '↓'}`, type: eff.teamForm > 0 ? 'pos' : 'neg' }); }
      if (eff.trust) deltas.push({ label: `Yönetim güveni ${sign(eff.trust)}`, type: eff.trust > 0 ? 'pos' : 'neg' });
      if (eff.salaryPct) {
        m.salary = Math.round(m.salary * (1 + eff.salaryPct) / 500) * 500;
        deltas.push({ label: `Maaş +${Math.round(eff.salaryPct * 100)}%`, type: 'pos' });
      }
      if (eff.contractYears) { m.contractYears = eff.contractYears; deltas.push({ label: `Sözleşme ${eff.contractYears} yıl`, type: 'pos' }); }
      if (eff.cashBonusSalary) {
        const a = Math.round(m.salary * eff.cashBonusSalary / 100) * 100;
        s.finance.cash += a;
        deltas.push({ label: `Prim +${E().formatEuro(a)}`, type: 'pos' });
      }
      if (eff.budget) {
        const r = E().requestBudgetIncrease(s);
        if (r && r.msg) deltas.push({ label: r.success ? 'Bütçe artırıldı' : 'Bütçe talebi reddedildi', type: r.success ? 'pos' : 'neg' });
      }
    }
    if (eff.teamSpirit) {
      const ts = eff.teamSpirit;
      s.teamSpirit = { val: ts.val, until: t + (ts.weeks || 3) - 1 };
      deltas.push({ label: ts.val > 0 ? `Takım havası ↑ (${ts.weeks || 3} hf)` : `Takım havası ↓ (${ts.weeks || 3} hf)`, type: ts.val > 0 ? 'pos' : 'neg' });
    }
    if (eff.langCourse) {
      const r = E().takeLanguageCourse(s, eff.langCourse);
      deltas.push(r && r.ok ? { label: 'Dil kursu başladı', type: 'pos' } : { label: (r && r.error) || 'Kurs başlamadı', type: 'neg' });
    }
    if (eff.seasonTarget) s.seasonTarget = { ...eff.seasonTarget, season: s.season };
    if (eff.clubTarget) s.clubTarget = { ...eff.clubTarget, season: s.season };
    if (eff.boardPromise) { s.boardPromise = { ...eff.boardPromise, season: s.season }; deltas.push({ label: 'Prim sözü alındı', type: 'pos' }); }
    if (Object.keys(rest).length) deltas.push(...E().applyOutcome(s, rest));
    return deltas;
  }

  /* -------------------- HELPERS FOR TEXT -------------------- */
  function posName(pos) { return D().POSITIONS?.[pos]?.name || pos; }
  function first(name) { return String(name || '').split(' ')[0]; }
  function playerFirst(s) { return first(s.name); }
  function avgStr(s) { const a = E().getPlayerSeasonAvg(s); return a.toFixed(2); }

  // Season personal target templates, sized to the league length
  function targetOptions(s) {
    const { games } = leagueInfo(s);
    const p = s.player;
    const remaining = s.week <= 3 ? 1 : clamp((40 - s.week) / 37, 0.3, 1);
    const g = Math.round(games * remaining);
    const gaRate = { ST: 0.42, W: 0.34, CAM: 0.34, CM: 0.17, CDM: 0.1, FB: 0.12, CB: 0.06, GK: 0 }[p.pos] ?? 0.15;
    const opts = [];
    opts.push({ type: 'starts', label: `En az ${Math.max(4, Math.round(g * 0.6))} maçta ilk 11`, goal: Math.max(4, Math.round(g * 0.6)), reward: { trust: 8, boardRel: 5, cashBonusSalary: 0.12 }, fail: { trust: -6, morale: -4 } });
    if (gaRate > 0) {
      const goal = Math.max(3, Math.round(g * gaRate * clamp(0.75 + (p.ovr - club(s).strength) * 0.03, 0.55, 1.3)));
      opts.push({ type: 'ga', label: `${goal} gol + asist`, goal, reward: { fans: 6, boardRel: 4, cashBonusSalary: 0.2 }, fail: { fans: -3, morale: -3 } });
    } else {
      opts.push({ type: 'avg', label: 'Sezon ortalaması 7.00+', goal: 7.0, reward: { trust: 6, fans: 4, cashBonusSalary: 0.18 }, fail: { trust: -4, morale: -3 } });
    }
    opts.push({ type: 'apps', label: `${Math.max(3, Math.round(g * 0.4))} maç forma, ort. 6.60+`, goal: Math.max(3, Math.round(g * 0.4)), reward: { trust: 4, morale: 4, cashBonusSalary: 0.05 }, fail: { trust: -2 } });
    return opts;
  }
  function targetProgress(s) {
    const t = s.seasonTarget;
    if (!t || t.season !== s.season || s.mode !== 'player') return null;
    const st = s.player.seasonStats || {};
    const avg = E().getPlayerSeasonAvg(s);
    let cur, done;
    if (t.type === 'starts') { cur = st.starts || 0; done = cur >= t.goal; }
    else if (t.type === 'ga') { cur = (st.goals || 0) + (st.assists || 0); done = cur >= t.goal; }
    else if (t.type === 'avg') { cur = Number(avg.toFixed(2)); done = (st.ratingCount || 0) >= 8 && cur >= t.goal; }
    else { cur = st.apps || 0; done = cur >= t.goal && avg >= 6.6; }
    return { ...t, cur, done, pct: t.type === 'avg' ? clamp((cur - 6) / (t.goal - 6), 0, 1) : clamp(cur / t.goal, 0, 1) };
  }
  function clubTargetFor(s) {
    const { n, expected, swap } = leagueInfo(s);
    const safe = n - Math.max(1, swap.down || 2);
    if (expected <= 1) return { rankGoal: 1, label: 'Şampiyonluk' };
    if (expected <= 3) return { rankGoal: Math.max(3, swap.up || 0), label: swap.up >= 2 ? `İlk ${Math.max(3, swap.up)} (terfi yarışı)` : 'İlk 3' };
    if (expected <= Math.ceil(n / 2)) return { rankGoal: Math.ceil(n / 2), label: 'Üst yarı' };
    return { rankGoal: safe, label: 'Ligde kalmak' };
  }
  function getTargets(state) {
    ensure(state);
    const s = state;
    const out = { personal: s.mode === 'player' ? targetProgress(s) : null, club: null, promise: null };
    if (s.clubTarget && s.clubTarget.season === s.season) {
      const rank = E().getClubLeagueRank(s, s.clubId);
      out.club = { ...s.clubTarget, rank, onTrack: rank <= s.clubTarget.rankGoal };
    }
    if (s.boardPromise && s.boardPromise.season === s.season) out.promise = s.boardPromise;
    return out;
  }

  /* -------------------- TEMPLATES -------------------- */
  // build(s,d) -> { title, text, choices:[{label, hint}] } ; resolve(s,d,i) -> { reply, eff }
  const T = {};

  /* ---- COACH ---- */
  T.seasonPlan = {
    from: 'coach', prio: 3,
    build(s, d) {
      const o = E().getSelectionOutlook(s);
      const opts = targetOptions(s);
      d.opts = opts;
      const pct = Math.round((o?.chance || 0.5) * 100);
      const role = pct >= 65 ? 'Seni ilk 11 adayı olarak görüyorum' : pct >= 40 ? 'İlk 11 için rakiplerinle yarışacaksın' : 'Şu an rotasyon oyuncususun, yerini kazanman gerekecek';
      return {
        title: `${s.season}/${String(s.season + 1).slice(-2)} sezon planı`,
        text: `${playerFirst(s)}, yeni sezon başlıyor. ${role}${o?.rival ? ` — mevkideki rakibin ${o.rival.name} (${o.rival.ovr}).` : '.'} Sezon için kendine bir hedef koy, ben de ona göre plan yapayım. Hedefi tutarsan yönetim primini öder.`,
        choices: opts.map(x => ({ label: x.label, hint: x.type === 'apps' ? 'Kolay hedef, ödül küçük' : x.type === 'starts' ? 'Hocanın güveni artar' : 'En yüksek prim' }))
      };
    },
    resolve(s, d, i) {
      const t = d.opts[i];
      return {
        reply: i === 2 ? 'Akıllıca. Sabırla çalış, fırsat gelecek.' : 'Tamam, anlaştık. Sezon sonunda konuşuruz.',
        eff: { seasonTarget: t, ...(i === 2 ? { morale: 3 } : { morale: 1 }) }
      };
    },
    ignore() { return { reply: 'Cevap vermedin. Hedefi ben belirledim: düzenli forma giymek.', eff: { trust: -2 }, pick: 2 }; }
  };

  T.dropped = {
    from: 'coach', prio: 3,
    build(s, d) {
      const r = (d.ratings || []).join(', ');
      return {
        title: 'Kadro dışı bırakılma',
        text: `Son maçlardaki puanların (${r || 'düşük'}) beklentimin altında. Bir süre kenardan başlayacaksın. Bunu nasıl karşılayacağını görmek istiyorum.`,
        choices: [
          { label: 'Haklısın hocam, antrenmanda kendimi göstereceğim', hint: 'Güven ↑, kısa sürede geri dönüş şansı' },
          { label: 'Neden ben? Açıklama istiyorum', hint: 'Güvene göre değişir' },
          { label: 'Bu karar yanlış, menajerimle konuşacağım', hint: 'Riskli: güven ve yönetim ↓' }
        ]
      };
    },
    resolve(s, d, i) {
      const p = s.player;
      if (i === 0) return { reply: 'Bu tavrı seviyorum. Antrenmanda göreyim, kapı kapalı değil.', eff: { trust: 4, morale: -2, sharpness: 3, startBoost: { val: 10, weeks: 3, label: 'Hocaya olgun tepki' } } };
      if (i === 1) {
        const o = E().getSelectionOutlook(s);
        const neg = (o?.reasons || []).filter(x => x.val < 0).map(x => x.label.toLowerCase()).slice(0, 2).join(' ve ');
        if (p.trust >= 58) return { reply: `Açık konuşayım: ${neg || 'formun düştü'}. Bunu düzeltirsen yerin hazır.`, eff: { trust: -1, startBoost: { val: 5, weeks: 3, label: 'Hocayla açık konuşma' } } };
        return { reply: 'Kararımı oyunculara açıklamak zorunda değilim. Sahada cevap ver.', eff: { trust: -5, morale: -3 } };
      }
      return { reply: 'Demek böyle. Takımın üstünde kimse yok.', eff: { trust: -10, boardRel: -4, squadRel: -3, transferDemand: chance(0.5) } };
    },
    ignore() { return { reply: 'Sessizliğin bir şey söylemiyor. Antrenmana odaklan.', eff: { trust: -2 }, pick: 0 }; }
  };

  T.hotStreak = {
    from: 'coach', prio: 2,
    build(s, d) {
      return {
        title: 'Harika bir seri',
        text: `Son maçlarda (${(d.ratings || []).join(', ')}) takımın en iyilerindensin. Böyle devam edersen kilit adamım olursun. Bu formu korumak için ne istersin?`,
        choices: [
          { label: 'Takıma teşekkür ederim, birlikte başardık', hint: 'Soyunma odası ↑' },
          { label: 'Daha fazla sorumluluk istiyorum', hint: 'Güven yüksekse forma garantisi' },
          { label: 'Yönetimle sözleşmemi konuşmak istiyorum', hint: 'Yönetime mesaj gider' }
        ]
      };
    },
    resolve(s, d, i) {
      const p = s.player;
      if (i === 0) return { reply: 'Bu yüzden takım seni seviyor.', eff: { squadRel: 5, trust: 2 } };
      if (i === 1) {
        if (p.trust >= 64) return { reply: 'Hak ettin. Önümüzdeki maçlarda sahadasın.', eff: { startBoost: { val: 14, weeks: 5, label: 'Hoca sorumluluk verdi' }, morale: 3 } };
        return { reply: 'Acele etme, önce bu seviyeyi koru.', eff: { trust: -1 } };
      }
      queue(s, 'renewalOffer', { reason: 'form' }, { force: true });
      return { reply: 'Bu yönetimin işi ama iyi bir sözümü iletirim.', eff: { trust: 1 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  T.newCoach = {
    from: 'coach', prio: 3,
    build(s, d) {
      const tac = E().getTactic(club(s).manager.tacticId);
      const fits = tac.favoredPos.includes(s.player.pos);
      d.fits = fits;
      return {
        title: 'Yeni hocayla ilk görüşme',
        text: `Merhaba ${playerFirst(s)}. ${d.oldName ? `${d.oldName} gitti, ` : ''}takımı ben devraldım ve ${tac.name} oynatacağım. ${fits ? `${posName(s.player.pos)} bu sistemde önemli.` : 'Senin mevkin bu sistemde biraz farklı çalışacak.'} Herkes sıfırdan başlıyor.`,
        choices: [
          { label: 'Sisteminizi öğrenmek için ek video & taktik çalışması', hint: 'Taktik uyum ↑, yorgunluk ↑' },
          { label: 'Benden ne beklediğinizi açıkça duymak istiyorum', hint: 'Bilgi + küçük güven' },
          { label: 'Eski hocamla çok iyi çalışıyordum', hint: 'Güven ↓' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Hevesin hoşuma gitti. Analist seninle çalışsın.', eff: { tacticalFit: 10, fatigue: 6, trust: 4 } };
      if (i === 1) {
        const o = E().getSelectionOutlook(s);
        return { reply: `İlk 11 şansın şu an %${Math.round((o?.chance || 0.5) * 100)}. ${o?.rival ? `${o.rival.name} ile yarışacaksın. ` : ''}Kararımı antrenmanlar belirleyecek.`, eff: { trust: 2 } };
      }
      return { reply: 'Geçmiş geçmişte kaldı. Bana kendini kanıtla.', eff: { trust: -6 } };
    },
    ignore() { return { reply: 'Kapım açık ama ilk adımı senden bekliyordum.', eff: { trust: -2 }, pick: 1 }; }
  };

  T.redCard = {
    from: 'coach', prio: 3,
    build(s, d) {
      return {
        title: 'Kırmızı kart',
        text: `${d.opp ? `${d.opp} maçında ` : ''}gördüğün kırmızı kart takımı 10 kişi bıraktı. Yönetim para cezası kesecek. Ne diyeceksin?`,
        choices: [
          { label: 'Takımdan ve sizden özür dilerim', hint: 'Soyunma odası & güven ↑' },
          { label: 'Hakem yanlış karar verdi', hint: 'Moral ↑, güven ↓' },
          { label: 'Cezayı ödeyip konuyu kapatmak istiyorum', hint: 'Nötr' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Hata herkes yapar. Önemli olan ders çıkarmak.', eff: { squadRel: 5, trust: 3, cashPenalty: 0.015 } };
      if (i === 1) return { reply: 'Pozisyonu izledim, hakem haklıydı. Kafanı topla.', eff: { trust: -4, morale: 2, cashPenalty: 0.02, mediaRep: -2 } };
      return { reply: 'Tamam. Bir daha olmasın.', eff: { cashPenalty: 0.02 } };
    },
    ignore() { return { reply: 'Ceza kesildi.', eff: { cashPenalty: 0.02, trust: -1 }, pick: 2 }; }
  };

  T.injured = {
    from: 'board', prio: 3,
    build(s, d) {
      const cost = Math.round(Math.max(3000, s.player.salary * 0.04) / 500) * 500;
      d.cost = cost;
      return {
        title: `Sakatlık: ${d.name || 'sakatlık'}`,
        text: `Sağlık ekibimiz ${d.weeks || s.player.injuryWeeksLeft} hafta sahalardan uzak kalacağını söylüyor. Kulüp olarak tedavini üstleniyoruz. İstersen yurt dışındaki özel klinikte de tedavi görebilirsin.`,
        choices: [
          { label: `Özel kliniğe git (${euro(cost)})`, hint: 'Süre 1–2 hafta kısalır' },
          { label: 'Kulübün sağlık ekibine güveniyorum', hint: 'Yönetim ↑' },
          { label: 'Erken dönmek için yüklenmek istiyorum', hint: 'Süre ↓, sakatlık riski ↑' }
        ]
      };
    },
    resolve(s, d, i) {
      const p = s.player;
      if (i === 0) {
        if (s.finance.cash < d.cost) return { reply: 'Klinik ödemesi için yeterli paran yok; kulüp ekibi devam edecek.', eff: {} };
        return { reply: 'Klinikle iletişime geçtik. İyi tedaviler.', eff: { cash: -d.cost, injuryWeeks: -(1 + (chance(0.5) ? 1 : 0)) } };
      }
      if (i === 1) return { reply: 'Doğru karar. Sağlık ekibimiz seni en iyi şekilde hazırlayacak.', eff: { boardRel: 3 } };
      if (p.traits) p.traits.injuryProneness = Number(clamp((p.traits.injuryProneness || 1) + 0.06, 0.6, 1.8).toFixed(2));
      return { reply: 'Hevesin güzel ama doktorlar endişeli. Kendini zorlarsan tekrarlayabilir.', eff: { injuryWeeks: -1, trust: 2, sharpness: 4 } };
    },
    ignore() { return { reply: 'Kulüp ekibiyle tedavine devam ediliyor.', eff: {}, pick: 1, silent: true }; }
  };

  T.injuryReturn = {
    from: 'coach', prio: 2,
    build(s) {
      return {
        title: 'Sakatlık sonrası dönüş',
        text: 'Sağlık ekibi sahalara dönebileceğini onayladı. Seni hemen ilk 11\'e mi koyayım, yoksa önce birkaç maç oyuna sonradan mı gireceksin?',
        choices: [
          { label: 'Kademeli dönüş, önce maç ritmi', hint: 'Güvenli' },
          { label: 'Hazırım, hemen oynamak istiyorum', hint: 'İlk 11 şansı ↑, risk' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Mantıklı. Önümüzdeki maçlarda ikinci yarı şansın olacak.', eff: { sharpness: 4, fatigue: -5 } };
      const p = s.player;
      if (p.traits) p.traits.injuryProneness = Number(clamp((p.traits.injuryProneness || 1) + 0.03, 0.6, 1.8).toFixed(2));
      return { reply: 'Tamam, bakalım vücudun ne diyecek.', eff: { startBoost: { val: 10, weeks: 2, label: 'Hemen oynamak istedin' }, trust: 2 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  T.fatigue = {
    from: 'coach', prio: 2,
    build(s) {
      return {
        title: 'Yorgunluk uyarısı',
        text: `Performans ekibi yorgunluk seviyenin %${Math.round(s.player.fatigue)} olduğunu söylüyor. Bu tempoda sakatlık riski çok yüksek. Bir sonraki maçta seni dinlendirmek istiyorum.`,
        choices: [
          { label: 'Tamam hocam, dinleneyim', hint: 'Yorgunluk ↓, bir maç yok' },
          { label: 'Oynamak istiyorum, iyiyim', hint: 'Sakatlık riski' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Akıllıca. Taze döneceksin.', eff: { restNext: true, fatigue: -10, trust: 1 } };
      const hurt = chance(clamp((s.player.fatigue - 70) / 60, 0.1, 0.45));
      return hurt
        ? { reply: 'Antrenmanda bir şey hissettin, değil mi? Sana söylemiştim.', eff: { injury: 'minor', trust: -2 } }
        : { reply: 'Peki. Ama kendini dinle.', eff: { trust: 1, morale: 2 } };
    },
    ignore() { return { reply: 'Cevap vermedin, seni rotasyona aldım.', eff: { restNext: true }, pick: 0 }; }
  };

  T.captaincy = {
    from: 'coach', prio: 3,
    build(s) {
      return {
        title: 'Kaptanlık teklifi',
        text: 'Soyunma odası sana saygı duyuyor, ben de sahada liderliğini görüyorum. Pazubandını sana vermek istiyorum.',
        choices: [{ label: 'Onur duyarım, kabul ediyorum', hint: 'Kaptan olursun, takım gücü ↑' }, { label: 'Henüz hazır değilim', hint: 'Baskı yok' }]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Takım artık senin de sorumluluğunda.', eff: { captain: true, squadRel: 4, morale: 6, fans: 4, isCaptain: true } };
      return { reply: 'Saygı duyuyorum. Kapı açık.', eff: { squadRel: 1 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 1, silent: true }; }
  };

  T.youthPlan = {
    from: 'coach', prio: 1,
    build(s) {
      const p = s.player;
      const w = D().POSITIONS[p.pos]?.weights || {};
      const weakest = Object.keys(w).filter(k => w[k] >= 0.08).sort((a, b) => p.attrs[a] - p.attrs[b])[0];
      const map = { pace: 'explosive', dribbling: 'explosive', finishing: 'finishing', setPieces: 'finishing', passing: 'playmaker', mental: 'playmaker', physical: 'ironman' };
      const rec = map[weakest] || 'balanced';
      const recF = D().TRAINING_FOCUSES.find(f => f.id === rec);
      return {
        title: 'Gelişim planı',
        text: `Gençsin ve gelişmen için en iyi dönemdesin. Analizlere göre en çok ${D().ATTR_LABELS[weakest] || 'genel'} tarafında eksiğin var. Bireysel programını "${recF?.name}" odaklı yapmak istiyorum.`,
        choices: [
          { label: `"${recF?.name}" programını uygula`, hint: 'Antrenman odağı değişir, güven ↑' },
          { label: 'Kendi programımla devam edeceğim', hint: 'Değişiklik yok' }
        ],
        _rec: rec
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Güzel. Altı ay sonra farkı göreceksin.', eff: { trainingFocus: d.rec, trust: 3 } };
      return { reply: 'Peki, ama sonuç görmezsem tekrar konuşuruz.', eff: { trust: -1 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 1, silent: true }; }
  };

  T.language = {
    from: 'coach', prio: 1,
    build(s, d) {
      const lang = D().LANGUAGES[d.code];
      return {
        title: 'Dil sorunu',
        text: `Sahada iletişimde zorlanıyorsun; ${lang?.name || 'yerel dil'} bilmemen taktik toplantılarda da sorun yaratıyor. Kulübün önerdiği dil kursuna başlamanı istiyorum.`,
        choices: [{ label: `Kursa başla (${euro(lang?.costPerLevel || 4000)}+)`, hint: 'Dil seviyesi ↑, takım uyumu ↑' }, { label: 'Şimdilik idare ederim', hint: 'Güven ↓' }]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Çok iyi. Takım arkadaşların da yardımcı olacaktır.', eff: { langCourse: d.code, squadRel: 3, trust: 2 } };
      return { reply: 'Bu senin kararın ama sahada konuşamayan oyuncuya güvenmek zor.', eff: { trust: -3 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 1, silent: true }; }
  };

  /* ---- BOARD ---- */
  T.clubTarget = {
    from: 'board', prio: 2,
    build(s, d) {
      const tg = clubTargetFor(s);
      d.tg = tg;
      const li = leagueInfo(s);
      return {
        title: 'Yönetimin sezon hedefi',
        text: `Hoş geldin ${playerFirst(s)}. Yönetim kurulu olarak bu sezonun hedefini "${tg.label}" olarak belirledik (bütçe sıralamasında ${li.n} takım içinde ${li.expected}. sıradayız). Hedef tutarsa tüm oyunculara prim dağıtacağız.`,
        choices: [
          { label: 'Hedefe inanıyorum, sonuna kadar varım', hint: 'Yönetim ↑' },
          { label: 'Kadro bu hedef için yetersiz', hint: 'Takım arkadaşları ↑, yönetim ↓' },
          { label: 'Hedefi geçersek ek prim istiyorum', hint: 'Yönetimle ilişkiye göre' }
        ]
      };
    },
    resolve(s, d, i) {
      const tg = d.tg;
      if (i === 0) return { reply: 'Bunu duymak güzel. Taraftar da seninle.', eff: { boardRel: 4, clubTarget: tg } };
      if (i === 1) return { reply: 'Transfer için elimizden geleni yaptık. Bu kadroyla hedefe gideceğiz.', eff: { boardRel: -4, squadRel: 3, clubTarget: tg } };
      if ((s.player.boardRel ?? 55) >= 58 && tg.rankGoal > 1) {
        return { reply: `Tamam: ${Math.max(1, tg.rankGoal - 1)}. sıra veya üstü gelirse ek prim senin.`, eff: { clubTarget: tg, boardPromise: { rankGoal: Math.max(1, tg.rankGoal - 1), bonus: 0.15, label: `${Math.max(1, tg.rankGoal - 1)}. sıra veya üstü ek prim` } } };
      }
      return { reply: 'Önce sahada göster, primi sonra konuşuruz.', eff: { boardRel: -2, clubTarget: tg } };
    },
    ignore(s, d) { return { reply: '', eff: { clubTarget: d.tg }, pick: 0, silent: true }; }
  };

  T.renewalOffer = {
    from: 'board', prio: 3,
    build(s, d) {
      const p = s.player;
      const avg = E().getPlayerSeasonAvg(s);
      const share = E().getMinutesShare(s);
      const raise = clamp(0.05 + (avg - 6.8) * 0.18 + (share - 0.5) * 0.15 + ((p.boardRel ?? 55) - 55) * 0.004, 0.03, 0.4);
      d.raise = Number(raise.toFixed(2));
      d.years = p.age <= 24 ? 4 : p.age <= 29 ? 3 : 2;
      return {
        title: 'Sözleşme uzatma teklifi',
        text: `Sözleşmenin bitmesine ${p.contractYears} yıl kaldı. Kulüp seni uzun vadede istiyor: ${d.years} yıllık yeni sözleşme ve maaşına %${Math.round(d.raise * 100)} zam (${euro(p.salary * (1 + d.raise))}/yıl).`,
        choices: [
          { label: 'Kabul ediyorum, imzalayalım', hint: `${d.years} yıl, +%${Math.round(d.raise * 100)}` },
          { label: 'Daha fazlasını hak ediyorum', hint: 'Pazarlık: ilişkiye ve forma bağlı' },
          { label: 'Sezon sonunu bekleyeceğim', hint: 'Serbest kalma seçeneği açık kalır' }
        ]
      };
    },
    resolve(s, d, i) {
      const p = s.player;
      setFlag(s, 'renewalDone');
      if (i === 0) return { reply: 'Hayırlı olsun! Bu kulübün geleceği sensin.', eff: { contractYears: d.years, salaryPct: d.raise, boardRel: 6, morale: 4 } };
      if (i === 1) {
        const strong = (p.boardRel ?? 55) >= 60 && E().getPlayerSeasonAvg(s) >= 7.0;
        if (strong || chance(0.3)) return { reply: 'Peki, son teklifimiz bu: biraz daha artırıyoruz.', eff: { contractYears: d.years, salaryPct: Number((d.raise + 0.08).toFixed(2)), boardRel: 1 } };
        return { reply: 'Teklifimizi geri çekiyoruz. Sezon sonunda tekrar değerlendiririz.', eff: { boardRel: -6, morale: -2 } };
      }
      return { reply: 'Anlıyoruz. Kapımız açık, ama teklifler sonsuza kadar beklemez.', eff: { boardRel: -2 } };
    },
    ignore() { setFlag; return { reply: 'Cevap gelmediği için teklif masadan kalktı.', eff: { boardRel: -3 }, pick: 2 }; }
  };

  T.noRenewal = {
    from: 'board', prio: 2,
    build(s) {
      return {
        title: 'Sözleşme durumun',
        text: 'Açık konuşmak istiyoruz: mevcut performansınla sözleşmeni uzatmayı planlamıyoruz. Sezon sonuna kadar kendini gösterirsen görüş değişebilir.',
        choices: [{ label: 'Sahada fikrinizi değiştireceğim', hint: 'Moral & yönetim ↑' }, { label: 'O zaman yeni kulüp arayacağım', hint: 'Teklifler artar, yönetim ↓' }]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Bunu görmek istiyoruz.', eff: { boardRel: 4, morale: 2 } };
      return { reply: 'Anlaşılır. Profesyonelliğini koru yeter.', eff: { boardRel: -3, transferDemand: true } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  T.midSeason = {
    from: 'board', prio: 2,
    build(s, d) {
      const li = leagueInfo(s);
      d.rank = li.rank;
      const bad = li.rank > li.n - Math.max(1, li.swap.down || 2) - 1;
      const top = li.rank <= Math.max(2, li.swap.up || 0);
      d.kind = bad ? 'bad' : top ? 'top' : 'mid';
      if (d.kind === 'bad') return {
        title: 'Küme düşme tehlikesi',
        text: `${li.rank}. sıradayız, düşme hattındayız. Yönetim kurulu ciddi şekilde endişeli. Kıdemli oyunculardan sorumluluk bekliyoruz.`,
        choices: [{ label: 'Sorumluluk alıyorum, takımı toparlayacağız', hint: 'Takım havası ↑ ama baskı' }, { label: 'Sorun teknik heyette', hint: 'Hoca ↓, yönetim düşünebilir' }]
      };
      if (d.kind === 'top') return {
        title: 'Zirve yarışı',
        text: `${li.rank}. sıradayız. Bu yarışı sonuna kadar götürürsek tarihi bir sezon olur. Hedefin ilk ${Math.max(1, li.swap.up || 1)} olması halinde ek prim vermeye hazırız.`,
        choices: [{ label: 'Prim sözünü yazılı alalım', hint: 'Sezon sonu ek prim' }, { label: 'Para önemli değil, kupayı istiyoruz', hint: 'Yönetim & takım ↑' }]
      };
      return {
        title: 'Sezon ortası değerlendirmesi',
        text: `${li.rank}. sıradayız; ne hedefin çok uzağında ne de rahatız. Kalan maçlarda istikrar bekliyoruz.`,
        choices: [{ label: 'İkinci yarıda daha iyi olacağız', hint: 'Yönetim ↑' }, { label: 'Kadroya takviye şart', hint: 'Yönetim ↓, takım ↑' }]
      };
    },
    resolve(s, d, i) {
      if (d.kind === 'bad') {
        if (i === 0) return { reply: 'Bunu duymak istiyorduk.', eff: { boardRel: 4, teamSpirit: { val: 0.8, weeks: 3 }, morale: -2 } };
        const sacked = chance(0.35);
        if (sacked) { const c = club(s); E().getClub && null; s.world.clubs[c.id] && null; }
        return { reply: sacked ? 'Görüşünü not ettik. Yönetim kurulu toplanacak.' : 'Görüşünü not ettik.', eff: { trust: -6, boardRel: 1, ...(sacked ? { triggerManagerChange: true } : {}) } };
      }
      if (d.kind === 'top') {
        const up = Math.max(1, leagueInfo(s).swap.up || 1);
        if (i === 0) return { reply: 'Anlaştık. Hedef tutarsa primin hazır.', eff: { boardPromise: { rankGoal: up, bonus: 0.12, label: `İlk ${up} bitirirsek ek prim` } } };
        return { reply: 'Bu ruh bizi şampiyon yapar.', eff: { boardRel: 5, squadRel: 3, teamSpirit: { val: 0.6, weeks: 3 } } };
      }
      if (i === 0) return { reply: 'Umarız.', eff: { boardRel: 2 } };
      return { reply: 'Bütçemiz belli, elimizdekilerle devam.', eff: { boardRel: -3, squadRel: 2 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  T.seasonReview = {
    from: 'board', prio: 3,
    build(s, d) {
      const lines = [];
      const pre = [];
      const p = s.player;
      // Club target
      if (s.clubTarget && s.clubTarget.season === s.season && d.rank) {
        if (d.rank <= s.clubTarget.rankGoal) { lines.push(`Kulüp hedefi (${s.clubTarget.label}) tuttu: ${d.rank}. sıra.`); pre.push({ boardRel: 6, squadRel: 3, cashBonusSalary: 0.08 }); }
        else { lines.push(`Kulüp hedefi (${s.clubTarget.label}) tutmadı: ${d.rank}. sıra.`); pre.push({ boardRel: -3 }); }
      }
      if (s.boardPromise && s.boardPromise.season === s.season && d.rank) {
        if (d.rank <= s.boardPromise.rankGoal) { lines.push('Verilen ek prim sözü yerine getirildi.'); pre.push({ cashBonusSalary: s.boardPromise.bonus }); }
        else lines.push('Ek prim şartı gerçekleşmedi.');
      }
      const tp = targetProgress(s);
      if (tp) {
        if (tp.done) { lines.push(`Kişisel hedefin (${tp.label}) tamam: ${tp.cur}.`); pre.push(tp.reward); }
        else { lines.push(`Kişisel hedefin (${tp.label}) kaldı: ${tp.cur}/${tp.goal}.`); pre.push(tp.fail); }
      }
      const sum = E().getSeasonSummary(s);
      if (sum) lines.push(`Sezonun: ${sum.apps} maç, ${sum.minutes} dk, ${sum.goals} gol, ${sum.assists} asist${sum.avgRating ? `, ort. ${sum.avgRating.toFixed(2)}` : ''}.`);
      d.pre = pre;
      d.lines = lines;
      const good = (p.boardRel ?? 55) >= 55;
      return {
        title: 'Sezon sonu değerlendirmesi',
        text: `${lines.join(' ')} ${good ? 'Gelecek sezon da seninle devam etmek istiyoruz.' : 'Gelecek sezon senden daha fazlasını bekliyoruz.'}`,
        choices: [
          { label: 'Burada kalıp daha büyük işler yapmak istiyorum', hint: 'Yönetim ↑' },
          { label: 'Yeni bir maceraya açığım', hint: 'Teklifler ↑, yönetim ↓' },
          { label: 'Daha fazla süre almam şart, kiralık olabilir', hint: 'Kiralık teklifleri gelir' }
        ]
      };
    },
    onCreate(s, d) {
      const deltas = [];
      for (const e of d.pre || []) deltas.push(...applyEff(s, e));
      return deltas;
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Harika. Yaz döneminde planlarımızı konuşalım.', eff: { boardRel: 4, transferDemandOff: true, wantsLoan: false } };
      if (i === 1) return { reply: 'Gelen teklifleri değerlendiririz, ama ucuza gitmeyeceksin.', eff: { boardRel: -3, transferDemand: true } };
      return { reply: 'Gelişimin için kiralık seçeneklere bakacağız.', eff: { wantsLoan: true } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  /* ---- CAPTAIN ---- */
  T.losingStreak = {
    from: 'captain', prio: 2,
    build(s) {
      const cap = captainOf(s);
      return {
        title: 'Soyunma odası toplantısı',
        text: `${cap.name}: "Üst üste kaybediyoruz, moraller dibe vurdu. Maçtan önce oyuncular olarak toplanacağız. Sen de bir şey söylemek ister misin?"`,
        choices: [
          { label: 'Söz alıp takımı ateşle', hint: 'Soyunma odası iyiyse takım güçlenir' },
          { label: 'Hocaya ve plana güvenelim', hint: 'Hoca güveni ↑' },
          { label: 'Sessiz kal, dinle', hint: 'Etkisi yok' }
        ]
      };
    },
    resolve(s, d, i) {
      const rel = s.player.squadRel ?? 55;
      if (i === 0) {
        if (rel >= 52 || s.player.isCaptain) return { reply: 'Sözlerin herkese dokundu. Bu takım ayağa kalkacak.', eff: { teamSpirit: { val: 1.1, weeks: 3 }, squadRel: 4 } };
        return { reply: 'Bazı oyuncular "önce kendine bak" diye mırıldandı.', eff: { squadRel: -3 } };
      }
      if (i === 1) return { reply: 'Hoca bunu duyunca memnun oldu.', eff: { trust: 3, teamSpirit: { val: 0.4, weeks: 2 } } };
      return { reply: 'Toplantı kısa sürdü.', eff: {} };
    },
    ignore() { return { reply: '', eff: {}, pick: 2, silent: true }; }
  };

  T.squadMood = {
    from: 'captain', prio: 2,
    build(s) {
      const cap = captainOf(s);
      return {
        title: 'Takım arkadaşlarınla ilişkin',
        text: `${cap.name}: "Açık konuşacağım; bazı arkadaşlar seninle arasının iyi olmadığını düşünüyor. Takım içinde sorun büyümeden çözelim."`,
        choices: [
          { label: 'Takım yemeği düzenle, ben ısmarlıyorum', hint: 'Para ↓, soyunma odası ↑↑' },
          { label: 'Antrenmanda daha çok paylaşacağım', hint: 'Soyunma odası ↑' },
          { label: 'Kimseye hesap vermem', hint: 'Soyunma odası ↓↓' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Çok iyi bir jest oldu, ortam yumuşadı.', eff: { cash: -Math.round(Math.max(800, s.player.salary * 0.015)), squadRel: 10 } };
      if (i === 1) return { reply: 'Bunu göstermen yeterli.', eff: { squadRel: 5 } };
      return { reply: 'Bu tavırla işimiz zor.', eff: { squadRel: -8, trust: -2 } };
    },
    ignore() { return { reply: '', eff: { squadRel: -2 }, pick: 2, silent: true }; }
  };

  /* ---- AGENT ---- */
  T.offersAgent = {
    from: 'agent', prio: 2,
    build(s, d) {
      const offers = (s.offers || []).filter(o => o.type !== 'renewal');
      const best = offers.slice().sort((a, b) => (b.annualSalary || 0) - (a.annualSalary || 0))[0];
      d.count = offers.length;
      return {
        title: d.window === 'winter' ? 'Ara transfer dönemi' : 'Yaz transfer dönemi',
        text: offers.length
          ? `Masada ${offers.length} teklif var. En dikkat çekeni ${best.clubName}${best.type === 'loan' ? ' (kiralık)' : ''}: ${euro(best.annualSalary)}/yıl. Ayrıntılar "Kulüp & Teklifler" bölümünde. Nasıl ilerleyelim?`
          : 'Şimdilik somut teklif yok. Biraz daha görünür olmalısın.',
        choices: offers.length ? [
          { label: 'Görüşmelere aç, en iyisini bul', hint: 'Bilgi' },
          { label: 'Kulübüme sadığım, teklifleri reddet', hint: 'Yönetim & soyunma odası ↑' },
          { label: 'Kulübe baskı yap, satsınlar', hint: 'Yönetim ↓↓, ayrılık yakın' }
        ] : [{ label: 'Anladım', hint: '' }]
      };
    },
    resolve(s, d, i) {
      if (!d.count) return { reply: 'Takipteyim.', eff: {} };
      if (i === 0) return { reply: 'Teklifleri tek tek değerlendir; pazarlıkta yanındayım.', eff: {} };
      if (i === 1) {
        s.offers = (s.offers || []).filter(o => o.type === 'renewal');
        return { reply: 'Tamam, kulüplere kapıyı kapatıyorum. Yönetim bunu duyunca çok memnun kaldı.', eff: { boardRel: 6, squadRel: 3, fans: 4 } };
      }
      return { reply: 'Basına sızdırdık. Kulüp şu an rahatsız ama fiyatı düşürmek zorunda kalabilir.', eff: { boardRel: -10, trust: -3, transferDemand: true, fans: -4 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 0, silent: true }; }
  };

  T.lowMinutes = {
    from: 'agent', prio: 2,
    build(s) {
      const sh = Math.round(E().getMinutesShare(s) * 100);
      return {
        title: 'Süre sorunu',
        text: `Bu sezon oynanabilecek dakikaların sadece %${sh}'ini oynadın. Bu gidişle piyasa değerin düşer ve milli takım şansın azalır. Ne yapalım?`,
        choices: [
          { label: 'Önce hocayla konuşacağım', hint: 'Hocadan cevap gelir' },
          { label: 'Kiralık seçeneklerini araştır', hint: 'Kiralık teklifler artar' },
          { label: 'Sabredip antrenmanda çalışacağım', hint: 'Ritim ↑, moral ↓' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) { queue(s, 'minutesTalk', {}, { force: true }); return { reply: 'İyi fikir. Ne dediğini bana da anlat.', eff: {} }; }
      if (i === 1) return { reply: 'Bir sonraki dönemde kiralık teklifler toplayacağım.', eff: { wantsLoan: true } };
      return { reply: 'Saygı duyarım ama bu sonsuza kadar sürmez.', eff: { sharpness: 5, morale: -2, trust: 2 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 2, silent: true }; }
  };

  T.minutesTalk = {
    from: 'coach', prio: 3,
    build(s) {
      const o = E().getSelectionOutlook(s);
      const neg = (o?.reasons || []).filter(x => x.val < 0).map(x => x.label.toLowerCase()).slice(0, 2);
      return {
        title: 'Süre görüşmesi',
        text: `Menajerin seni rahatsız eden şeyi bana iletti. Dürüst olayım: ${neg.length ? neg.join(', ') : 'rakiplerin şu an önde'}. ${o?.rival ? `${o.rival.name} (${o.rival.ovr}) önünde. ` : ''}Sence ne yapmalıyız?`,
        choices: [
          { label: 'Bana birkaç maç şans verin', hint: 'Güvene göre değişir' },
          { label: 'Farklı bir mevkide denenmeye hazırım', hint: 'Taktik uyum ↓, süre ↑' },
          { label: 'Bu durum devam ederse ayrılmak istiyorum', hint: 'Yönetim ↓, teklifler ↑' }
        ]
      };
    },
    resolve(s, d, i) {
      const p = s.player;
      if (i === 0) {
        if (p.trust >= 55 && p.form >= 55) return { reply: 'Tamam, önümüzdeki iki maçta sahadasın. Bu fırsatı değerlendir.', eff: { startBoost: { val: 22, weeks: 2, label: 'Hoca şans sözü verdi' } } };
        return { reply: 'Şu an söz veremem. Antrenmanda farkı görmem lazım.', eff: { trust: -2 } };
      }
      if (i === 1) return { reply: 'Esnekliğin işime yarar. Rotasyonda daha çok yer bulacaksın.', eff: { startBoost: { val: 9, weeks: 6, label: 'Farklı mevkide şans' }, tacticalFit: -4, trust: 3 } };
      return { reply: 'Kimseyi zorla tutmam. Yönetimle konuşursun.', eff: { trust: -5, boardRel: -4, transferDemand: true } };
    },
    ignore() { return { reply: '', eff: { trust: -2 }, pick: 0, silent: true }; }
  };

  T.marketUpdate = {
    from: 'agent', prio: 1,
    build(s) {
      const v = E().getPlayerVisibility(s);
      const p = s.player;
      const lvl = v >= 1.3 ? 'Avrupa\'nın üst liglerinden scoutlar' : v >= 0.85 ? 'üst lig kulüpleri' : v >= 0.5 ? 'ülkedeki bir üst lig kulüpleri' : 'birkaç küçük kulüp';
      return {
        title: 'Piyasa durumun',
        text: `Transfer dönemi yaklaşıyor. Piyasa değerin ${euro(p.value)}, sözleşmende ${p.contractYears} yıl var. Şu an ${lvl} seni takip ediyor. Dönem açılmadan pozisyonumuzu belirleyelim.`,
        choices: [
          { label: 'Kulübümde kalmak istiyorum', hint: 'Yönetim ↑' },
          { label: 'Doğru teklif gelirse dinlerim', hint: 'Nötr' },
          { label: 'Kiralık bir kulüpte oynamak istiyorum', hint: 'Kiralık teklifler' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Kulübe ilettim, memnun kaldılar.', eff: { boardRel: 3, transferDemandOff: true, wantsLoan: false } };
      if (i === 1) return { reply: 'Kapıyı aralık bırakıyorum.', eff: {} };
      return { reply: 'Kiralık seçenekleri topluyorum.', eff: { wantsLoan: true } };
    },
    ignore() { return { reply: '', eff: {}, pick: 1, silent: true }; }
  };

  /* ---- MANAGER MODE ---- */
  T.mgrObjective = {
    from: 'board', prio: 3,
    build(s, d) {
      const tg = clubTargetFor(s);
      d.tg = tg;
      const c = club(s);
      return {
        title: 'Sezon hedefi ve bütçe',
        text: `Hocam, bu sezon hedefimiz "${tg.label}". Transfer bütçeniz ${E().formatEuro(c.budget)}. Hedefin altında kalırsak yönetim kurulunun sabrı sınırlı olur.`,
        choices: [
          { label: 'Hedefi kabul ediyorum', hint: 'Yönetim güveni ↑' },
          { label: 'Hedef bu kadroyla fazla iddialı', hint: 'Hedef düşer, güven ↓' },
          { label: 'Hedef için ek bütçe istiyorum', hint: 'Bütçe talebi' }
        ]
      };
    },
    resolve(s, d, i) {
      const tg = d.tg;
      if (i === 0) return { reply: 'Size güveniyoruz.', eff: { trust: 4, clubTarget: tg } };
      if (i === 1) {
        const n = leagueInfo(s).n;
        const lower = { rankGoal: Math.min(n - 1, tg.rankGoal + 2), label: `En az ${Math.min(n - 1, tg.rankGoal + 2)}. sıra` };
        return { reply: `Peki, hedefi "${lower.label}" olarak revize ediyoruz. Ama hayal kırıklığına uğradık.`, eff: { trust: -5, clubTarget: lower } };
      }
      return { reply: 'Talebinizi kurula götürdük.', eff: { budget: true, clubTarget: tg } };
    },
    ignore(s, d) { return { reply: '', eff: { clubTarget: d.tg }, pick: 0, silent: true }; }
  };

  T.mgrReview = {
    from: 'board', prio: 3,
    build(s, d) {
      const li = leagueInfo(s);
      const goal = s.clubTarget?.season === s.season ? s.clubTarget.rankGoal : clubTargetFor(s).rankGoal;
      d.diff = li.rank - goal;
      d.rank = li.rank;
      if (d.diff <= 0) return {
        title: 'Yönetimden tebrik',
        text: `${li.rank}. sıradayız, hedefin önündeyiz. Kurul çalışmalarınızdan memnun.`,
        choices: [{ label: 'Sözleşme uzatmayı konuşalım', hint: 'Güven yüksekse uzatma + zam' }, { label: 'Teşekkürler, işimize odaklanıyoruz', hint: 'Takım morali ↑' }]
      };
      if (d.diff <= 3) return {
        title: 'Yönetim kaygılı',
        text: `${li.rank}. sıradayız, hedefin ${d.diff} sıra gerisindeyiz. Sonuçların düzelmesini bekliyoruz.`,
        choices: [{ label: 'Kısa sürede toparlayacağız', hint: 'Baskı ↑, takım formu ↑' }, { label: 'Ocakta takviye şart', hint: 'Bütçe talebi' }]
      };
      return {
        title: 'Son uyarı',
        text: `${li.rank}. sıradayız ve hedefin çok uzağındayız. Sonraki birkaç maçta sonuç alınmazsa yollarımız ayrılabilir.`,
        choices: [{ label: 'Takımı kampa sok, disiplini artır', hint: 'Form ↑, moral ↓' }, { label: 'Oyuncularla birebir konuş', hint: 'Moral ↑' }, { label: 'Bu kadroyla bu kadar', hint: 'Güven ↓↓' }]
      };
    },
    resolve(s, d, i) {
      const m = s.manager;
      if (d.diff <= 0) {
        if (i === 0) {
          if (m.boardTrust >= 68) return { reply: 'Memnuniyetle. Yeni sözleşmeniz hazır.', eff: { contractYears: Math.max(2, m.contractYears + 1), salaryPct: 0.12, trust: 2 } };
          return { reply: 'Sezon sonunda konuşalım.', eff: {} };
        }
        return { reply: 'Böyle devam.', eff: { morale: 4 } };
      }
      if (d.diff <= 3) {
        if (i === 0) return { reply: 'Bunu görmek istiyoruz.', eff: { teamForm: 0.8, morale: -2 } };
        return { reply: 'Bakacağız.', eff: { budget: true } };
      }
      if (i === 0) return { reply: 'Sert ama gerekli bir önlem.', eff: { teamForm: 1.4, morale: -6, trust: 2 } };
      if (i === 1) return { reply: 'Oyuncular sizi dinliyor, bu iyi bir işaret.', eff: { morale: 7, mgrMan: 1 } };
      return { reply: 'Bu cevap kurulda iyi karşılanmadı.', eff: { trust: -10 } };
    },
    ignore() { return { reply: 'Cevap vermediniz; kurul bunu not etti.', eff: { trust: -4 }, pick: 0 }; }
  };

  T.mgrStreak = {
    from: 'captain', prio: 2,
    build(s) {
      const cap = captainOf(s);
      return {
        title: 'Takımın morali bozuk',
        text: `${cap.name}: "Hocam, üst üste kayıplar oyuncuları çok etkiledi. Bazıları kendine olan güvenini kaybetti. Bir şey yapmamız lazım."`,
        choices: [
          { label: 'Takımla toplantı yap, sorumluluk ver', hint: 'Takım havası ↑' },
          { label: 'İki gün izin ver, kafaları dağıtsınlar', hint: 'Moral ↑↑, form ↓' },
          { label: 'Antrenman yükünü artır', hint: 'Form ↑, moral ↓' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Toplantı iyi geçti, gözlerinde ateş var.', eff: { teamSpirit: { val: 1.2, weeks: 3 }, morale: 4 } };
      if (i === 1) return { reply: 'Oyuncular rahatladı.', eff: { morale: 10, teamForm: -0.4 } };
      return { reply: 'Ağır antrenmanlar bazılarını rahatsız etti ama tempo yükseldi.', eff: { teamForm: 1, morale: -5 } };
    },
    ignore() { return { reply: '', eff: { morale: -3 }, pick: 0, silent: true }; }
  };

  T.mgrUnhappy = {
    from: 'captain', prio: 2,
    build(s, d) {
      const un = (s.squad || []).filter(p => /Mutsuz|Süre/.test(p.happiness || '')).slice(0, 4);
      d.names = un.map(x => x.name);
      return {
        title: 'Süre almayan oyuncular',
        text: `${captainOf(s).name}: "${d.names.join(', ')} süre alamadıkları için mutsuz. Soyunma odasında sesleri yükseliyor."`,
        choices: [
          { label: 'Rotasyonu artırırım', hint: 'Moral ↑, takım formu ↓' },
          { label: 'Herkes yerini sahada kazanır', hint: 'Takım formu ↑, moral ↓' },
          { label: 'Tek tek konuşacağım', hint: 'Moral ↑, küçük gelişim' }
        ]
      };
    },
    resolve(s, d, i) {
      if (i === 0) {
        for (const p of s.squad || []) if (d.names.includes(p.name)) { p.happiness = 'Rotasyonda'; p.morale = clamp((p.morale || 60) + 12, 20, 99); }
        return { reply: 'Oyuncular rahatladı.', eff: { morale: 6, teamForm: -0.5 } };
      }
      if (i === 1) return { reply: 'Net bir mesaj oldu.', eff: { teamForm: 0.5, morale: -4 } };
      for (const p of s.squad || []) if (d.names.includes(p.name)) p.morale = clamp((p.morale || 60) + 6, 20, 99);
      return { reply: 'Birebir görüşmeler işe yaradı.', eff: { morale: 4, mgrMan: 1 } };
    },
    ignore() { return { reply: '', eff: { morale: -3 }, pick: 1, silent: true }; }
  };

  T.mgrWindow = {
    from: 'assistant', prio: 1,
    build(s, d) {
      const sq = s.squad || [];
      const byPos = {};
      for (const p of sq) (byPos[p.pos] = byPos[p.pos] || []).push(p.ovr);
      const ranks = Object.keys(D().POSITIONS).map(pos => {
        const arr = (byPos[pos] || []).sort((a, b) => b - a);
        const need = { GK: 1, CB: 2, FB: 2, CDM: 1, CM: 2, CAM: 1, W: 2, ST: 1 }[pos] || 1;
        const top = arr.slice(0, need);
        const avg = top.length ? top.reduce((x, y) => x + y, 0) / top.length : 40;
        return { pos, avg: avg - (arr.length < need + 1 ? 4 : 0) };
      }).sort((a, b) => a.avg - b.avg);
      d.weak = ranks[0].pos;
      return {
        title: 'Transfer dönemi raporu',
        text: `Hocam, kadro analizini bitirdim. En zayıf halkamız ${posName(ranks[0].pos)} (${Math.round(ranks[0].avg)}), ardından ${posName(ranks[1].pos)}. Scout listesinde bu mevkilere öncelik vermemizi öneririm.`,
        choices: [{ label: 'Yönetimden ek bütçe iste', hint: 'Bütçe talebi' }, { label: 'Not aldım', hint: '' }]
      };
    },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Başkana ilettim.', eff: { budget: true } };
      return { reply: 'Tamam hocam.', eff: {} };
    },
    ignore() { return { reply: '', eff: {}, pick: 1, silent: true }; }
  };

  T.mgrSeasonEnd = {
    from: 'board', prio: 3,
    build(s, d) {
      const lines = [];
      const pre = [];
      if (s.clubTarget && s.clubTarget.season === s.season && d.rank) {
        if (d.rank <= s.clubTarget.rankGoal) { lines.push(`Hedef (${s.clubTarget.label}) tuttu: ${d.rank}. sıra.`); pre.push({ trust: 6, fans: 4, cashBonusSalary: 0.1 }); }
        else { lines.push(`Hedef (${s.clubTarget.label}) tutmadı: ${d.rank}. sıra.`); pre.push({ trust: -6 }); }
      }
      d.pre = pre;
      return {
        title: 'Sezon sonu kurul toplantısı',
        text: `${lines.join(' ')} Yeni sezon için planlarınızı dinlemek istiyoruz.`,
        choices: [
          { label: 'Gençlere şans vereceğiz', hint: 'Altyapı odaklı' },
          { label: 'Hemen şampiyonluk için kadro kurmalıyız', hint: 'Bütçe talebi' },
          { label: 'Mevcut yapıyı koruyacağız', hint: 'Güven ↑' }
        ]
      };
    },
    onCreate(s, d) { const out = []; for (const e of d.pre || []) out.push(...applyEff(s, e)); return out; },
    resolve(s, d, i) {
      if (i === 0) return { reply: 'Akademi bunu duyunca çok sevindi.', eff: { mgrYouth: 2, fans: 2 } };
      if (i === 1) return { reply: 'Talebinizi değerlendiriyoruz.', eff: { budget: true } };
      return { reply: 'İstikrar önemli.', eff: { trust: 3 } };
    },
    ignore() { return { reply: '', eff: {}, pick: 2, silent: true }; }
  };

  /* -------------------- USER-INITIATED TOPICS -------------------- */
  const TOPICS = {
    coach: [
      { id: 'askRole', label: 'Takımdaki rolüm ne?', cd: 2 },
      { id: 'askMinutes', label: 'Daha fazla süre istiyorum', cd: 6 },
      { id: 'askRest', label: 'Bu hafta dinlenmek istiyorum', cd: 4 },
      { id: 'extraWork', label: 'Ek bireysel antrenman', cd: 5 }
    ],
    board: [
      { id: 'clubStatus', label: 'Kulübün hedefleri ve durumu', cd: 2 },
      { id: 'askContract', label: 'Sözleşmemi konuşmak istiyorum', cd: 8 },
      { id: 'askLoan', label: 'Kiralık gitmek istiyorum', cd: 8 },
      { id: 'askList', label: 'Transfer listesine konmak istiyorum', cd: 10 }
    ],
    captain: [
      { id: 'teamTalk', label: 'Takımla konuşmak istiyorum', cd: 6 },
      { id: 'teamDinner', label: 'Takım yemeği düzenle', cd: 10 }
    ],
    agent: [
      { id: 'market', label: 'Piyasa değerim ve ilgi', cd: 2 },
      { id: 'stayPut', label: 'Kulübümde kalmak istiyorum', cd: 6 }
    ],
    mgr_board: [
      { id: 'mClubStatus', label: 'Hedef ve durum', cd: 2 },
      { id: 'mBudget', label: 'Ek transfer bütçesi iste', cd: 10 },
      { id: 'mContract', label: 'Sözleşmemi konuşalım', cd: 10 }
    ],
    mgr_captain: [
      { id: 'mTeamTalk', label: 'Takım toplantısı yap', cd: 5 },
      { id: 'mMood', label: 'Soyunma odası nasıl?', cd: 2 }
    ],
    mgr_assistant: [
      { id: 'mReport', label: 'Kadro raporu iste', cd: 2 },
      { id: 'mIntensity', label: 'Antrenman yükünü artır', cd: 6 }
    ]
  };

  function topicsFor(state, who) {
    ensure(state);
    const key = state.mode === 'player' ? who : `mgr_${who}`;
    const t = tickOf(state);
    return (TOPICS[key] || []).map(x => {
      const left = (state.talkMeta.cooldowns[x.id] ?? -999) + x.cd - t;
      return { ...x, cooldownLeft: Math.max(0, left), available: left <= 0 && !state.retired };
    });
  }

  function runTopic(s, id) {
    const p = s.player, m = s.manager;
    const o = s.mode === 'player' ? E().getSelectionOutlook(s) : null;
    const pct = o ? Math.round(o.chance * 100) : 0;
    switch (id) {
      case 'askRole': {
        const pos = (o.reasons || []).filter(x => x.val > 0).map(x => x.label.toLowerCase()).slice(0, 2);
        const neg = (o.reasons || []).filter(x => x.val < 0).map(x => x.label.toLowerCase()).slice(0, 2);
        const role = pct >= 70 ? 'ilk 11\'imin parçasısın' : pct >= 45 ? 'ilk 11 ile rotasyon arasındasın' : 'şu an yedek kulübesinden başlıyorsun';
        return { reply: `Açık konuşayım: ${role} (ilk 11 şansın ~%${pct}).${pos.length ? ` Artıların: ${pos.join(', ')}.` : ''}${neg.length ? ` Eksilerin: ${neg.join(', ')}.` : ''}${o.rival ? ` Mevkide ${o.rival.name} (${o.rival.ovr}) ile yarışıyorsun.` : ''}`, eff: {} };
      }
      case 'askMinutes': {
        const sc = (p.trust - 50) * 0.012 + (p.form - 60) * 0.01 + (E().getPlayerSeasonAvg(s) - 6.8) * 0.25 + (pct < 40 ? 0.1 : -0.05);
        if (pct >= 75) return { reply: 'Zaten oynuyorsun, neyin peşindesin? Odaklan.', eff: { trust: -2 } };
        if (chance(clamp(0.35 + sc, 0.1, 0.8))) return { reply: 'Haklı olabilirsin. Önümüzdeki maçlarda sana daha fazla şans vereceğim.', eff: { startBoost: { val: 15, weeks: 3, label: 'Hoca daha fazla süre sözü verdi' }, morale: 3 } };
        return { reply: `Şu an değil. ${o.reasons.filter(x => x.val < 0)[0]?.label || 'Rakiplerin önde'}. Bunu düzelt, sonra konuşalım.`, eff: { trust: -3, morale: -2 } };
      }
      case 'askRest': {
        if (p.fatigue < 45) return { reply: 'Yorgun değilsin. Kenarda kalmak isteyen oyuncuyu sevmem.', eff: { trust: -4, restNext: true } };
        return { reply: 'Haklısın, bir maç dinlen.', eff: { restNext: true, fatigue: -8 } };
      }
      case 'extraWork': {
        if (p.fatigue > 75) return { reply: 'Bu yorgunlukla ek antrenman sakatlık getirir. Hayır.', eff: { trust: 1 } };
        return { reply: 'Hevesini seviyorum. Antrenör sana özel çalışacak.', eff: { sharpness: 6, tacticalFit: 3, fatigue: 9, trust: 1 } };
      }
      case 'clubStatus': {
        const li = leagueInfo(s);
        const tg = getTargets(s);
        const tp = tg.personal;
        return {
          reply: `${li.n} takımlı ligde şu an ${li.rank}. sıradayız (bütçe sıramız ${li.expected}).${tg.club ? ` Sezon hedefimiz: ${tg.club.label} — ${tg.club.onTrack ? 'şu an hedefteyiz' : 'hedefin gerisindeyiz'}.` : ''}${tg.promise ? ` Prim sözü: ${tg.promise.label}.` : ''}${tp ? ` Kişisel hedefin: ${tp.label} (${tp.cur}/${tp.goal}).` : ''} Sözleşmende ${p.contractYears} yıl var.`, eff: {}
        };
      }
      case 'askContract': {
        if (hasFlag(s, 'renewalDone')) return { reply: 'Bu sezon sözleşmeni zaten konuştuk. Gelecek sezon tekrar bakarız.', eff: {} };
        const avg = E().getPlayerSeasonAvg(s);
        if ((p.boardRel ?? 55) >= 52 && (avg >= 6.85 || E().getMinutesShare(s) >= 0.6)) {
          queue(s, 'renewalOffer', { reason: 'ask' }, { force: true });
          return { reply: 'Masaya oturmaya hazırız; teklifimizi hazırlıyoruz.', eff: {} };
        }
        return { reply: 'Şu anki performansınla yeni sözleşme konuşmak için erken.', eff: { boardRel: -2 } };
      }
      case 'askLoan': {
        if (p.loan) return { reply: 'Zaten kiralıksın.', eff: {} };
        const ok = p.age <= 23 || E().getMinutesShare(s) < 0.45;
        if (ok) return { reply: 'Gelişimin için mantıklı. Transfer döneminde kiralık tekliflere açığız.', eff: { wantsLoan: true, boardRel: 1 } };
        return { reply: 'Takımın sana ihtiyacı var, kiralık söz konusu değil.', eff: { boardRel: -2 } };
      }
      case 'askList': {
        return { reply: 'Hayal kırıklığına uğradık. Bonservisini karşılayan bir teklif gelirse değerlendireceğiz.', eff: { transferDemand: true, boardRel: -8, trust: -3, squadRel: -2 } };
      }
      case 'teamTalk': {
        const rel = p.squadRel ?? 55;
        if (rel >= 50 || p.isCaptain) return { reply: 'Takım sözlerini dikkatle dinledi.', eff: { teamSpirit: { val: 0.6, weeks: 2 }, squadRel: 1 } };
        return { reply: 'Pek ilgi görmedi; önce ilişkilerini düzeltmelisin.', eff: { squadRel: -1 } };
      }
      case 'teamDinner': {
        const cost = Math.round(Math.max(800, p.salary * 0.015) / 100) * 100;
        if (s.finance.cash < cost) return { reply: `Yemek için en az ${euro(cost)} lazım.`, eff: {} };
        return { reply: 'Herkes geldi, çok keyifli bir akşam oldu.', eff: { cash: -cost, squadRel: 5, morale: 3 } };
      }
      case 'market': {
        const v = E().getPlayerVisibility(s);
        const st = v >= 1.3 ? 'Büyük Avrupa kulüpleri radarında' : v >= 0.85 ? 'Üst lig kulüpleri ilgileniyor' : v >= 0.5 ? 'Bir üst ligden ilgi var' : 'Şu an pek görünür değilsin';
        return { reply: `Piyasa değerin ${euro(p.value)}. ${st}. Sezon ortalaman ${avgStr(s)}; ${E().getMinutesShare(s) < 0.5 ? 'süre alman şart, scoutlar dakikaya bakıyor.' : 'düzenli oynaman çok iyi.'}`, eff: {} };
      }
      case 'stayPut': {
        if (hasFlag(s, 'stayPut')) return { reply: 'Bunu kulübe bu sezon zaten ilettik; tekrar söylemek bir şey katmaz.', eff: { transferDemandOff: true, wantsLoan: false } };
        setFlag(s, 'stayPut');
        return { reply: 'Kulübe sadakat mesajını ilettim.', eff: { boardRel: 3, transferDemandOff: true, wantsLoan: false } };
      }
      case 'mClubStatus': {
        const li = leagueInfo(s);
        const tg = getTargets(s);
        return { reply: `${li.rank}. sıradayız. ${tg.club ? `Hedef: ${tg.club.label} (${tg.club.onTrack ? 'hedefteyiz' : 'gerisindeyiz'}).` : ''} Kurulun güveni: ${relLabel(m.boardTrust).toLowerCase()}.`, eff: {} };
      }
      case 'mBudget': return { reply: 'Talebinizi kurula götürdük.', eff: { budget: true } };
      case 'mContract': {
        if (m.boardTrust >= 72) return { reply: 'Memnuniyetle. Sözleşmenizi bir yıl uzatıyor, maaşınızı artırıyoruz.', eff: { contractYears: m.contractYears + 1, salaryPct: 0.1 } };
        return { reply: 'Önce sonuçları görelim.', eff: { trust: -2 } };
      }
      case 'mTeamTalk': {
        if (m.squadMorale >= 50) return { reply: 'Oyuncular motive oldu.', eff: { teamSpirit: { val: 0.8, weeks: 2 }, morale: 2 } };
        return { reply: 'Moral bozuk; sözlerin tam karşılık bulmadı.', eff: { morale: 2 } };
      }
      case 'mMood': {
        const un = (s.squad || []).filter(p => /Mutsuz|Süre/.test(p.happiness || '')).map(p => p.name);
        return { reply: `Morali ${relLabel(m.squadMorale).toLowerCase()} seviyede. ${un.length ? `Süre isteyenler: ${un.slice(0, 4).join(', ')}.` : 'Kimse şikayetçi değil.'}`, eff: {} };
      }
      case 'mReport': {
        const sorted = (s.squad || []).slice().sort((a, b) => b.ovr - a.ovr);
        const best = sorted[0];
        const exp = sorted.filter(x => (x.contractYears || 0) <= 1).slice(0, 3).map(x => x.name);
        return { reply: `En iyi oyuncumuz ${best?.name} (${best?.ovr}). ${exp.length ? `Sözleşmesi bitmek üzere olanlar: ${exp.join(', ')}.` : 'Kritik sözleşme sorunu yok.'}`, eff: {} };
      }
      case 'mIntensity': return { reply: 'Tempoyu artırdık; oyuncular zorlanıyor ama keskinleşiyor.', eff: { teamForm: 0.6, morale: -3 } };
    }
    return { reply: '', eff: {} };
  }

  function askTopic(state, who, topicId) {
    ensure(state);
    const t = topicsFor(state, who).find(x => x.id === topicId);
    if (!t || !t.available) return { error: 'Bu konuyu şimdi açamazsın.' };
    state.talkMeta.cooldowns[topicId] = tickOf(state);
    const r = runTopic(state, topicId);
    const deltas = applyEff(state, r.eff);
    const msg = {
      id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      from: who, tpl: 'topic', mine: true,
      title: t.label, text: t.label, choices: null,
      resolved: true, reply: r.reply, deltas, unread: false,
      tick: tickOf(state), date: E().getDateLabel(state), season: state.season
    };
    state.inbox.unshift(msg);
    trim(state);
    E().saveToSlot(state);
    return { ok: true, msg };
  }

  /* -------------------- INBOX MECHANICS -------------------- */
  function trim(s) { if (s.inbox.length > INBOX_LIMIT) s.inbox.length = INBOX_LIMIT; }

  // Pending candidates collected during one onWeek call
  let _queue = null;
  function queue(s, tpl, data = {}, opts = {}) {
    if (_queue && !opts.force) { _queue.push({ tpl, data }); return; }
    create(s, tpl, data);
  }

  function create(s, tplId, data = {}) {
    const tpl = T[tplId];
    if (!tpl) return null;
    const d = { ...data };
    const b = tpl.build(s, d);
    if (b._rec) d.rec = b._rec;
    const msg = {
      id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      from: tpl.from, tpl: tplId, data: d,
      title: b.title, text: b.text, choices: b.choices,
      resolved: false, unread: true, prio: tpl.prio || 1,
      tick: tickOf(s), expires: tickOf(s) + EXPIRE_TICKS,
      date: E().getDateLabel(s), season: s.season
    };
    if (tpl.onCreate) msg.preDeltas = tpl.onCreate(s, d);
    // Quiet mode (default): nobody waits for an answer. The calm, middle-of-the-road reply is given
    // automatically (no "you didn't answer" penalty) and the conversation is just logged in Kulüp İçi.
    if (quiet(s) && msg.choices && msg.choices.length) {
      const ig = tpl.ignore ? tpl.ignore(s, d) : { pick: 0 };
      const pick = msg.choices[ig.pick] ? ig.pick : 0;
      const r = tpl.resolve(s, d, pick);
      msg.resolved = true; msg.auto = true; msg.answerIdx = pick; msg.unread = false;
      msg.reply = r.reply;
      msg.deltas = applyEff(s, r.eff);
    }
    s.inbox.unshift(msg);
    s.talkMeta.last[tplId] = tickOf(s);
    trim(s);
    return msg;
  }

  // Questions are off unless the player switches them on in the menu
  function quiet(s) { return !(s.settings && s.settings.talkQuestions); }

  function answer(state, msgId, idx) {
    ensure(state);
    const msg = state.inbox.find(m => m.id === msgId);
    if (!msg || msg.resolved || !msg.choices || !msg.choices[idx]) return { error: 'Mesaj bulunamadı.' };
    const tpl = T[msg.tpl];
    const r = tpl.resolve(state, msg.data || {}, idx);
    msg.resolved = true; msg.answerIdx = idx; msg.unread = false;
    msg.reply = r.reply;
    msg.deltas = applyEff(state, r.eff);
    E().saveToSlot(state);
    return { ok: true, msg };
  }

  function markRead(state, who) {
    ensure(state);
    for (const m of state.inbox) if (m.from === who && m.unread && (m.resolved || !m.choices || !m.choices.length)) m.unread = false;
  }

  function expireOld(s) {
    const t = tickOf(s);
    if (quiet(s)) {
      // Questions switched off: settle anything still waiting with the calm default, no penalty
      for (const msg of s.inbox) {
        if (msg.resolved || !msg.choices || !msg.choices.length) continue;
        const tpl = T[msg.tpl];
        if (!tpl) { msg.resolved = true; continue; }
        const ig = tpl.ignore ? tpl.ignore(s, msg.data || {}) : { pick: 0 };
        const pick = msg.choices[ig.pick] ? ig.pick : 0;
        const r = tpl.resolve(s, msg.data || {}, pick);
        msg.resolved = true; msg.auto = true; msg.answerIdx = pick; msg.unread = false;
        msg.reply = r.reply;
        msg.deltas = applyEff(s, r.eff);
      }
      return;
    }
    for (const msg of s.inbox) {
      if (msg.resolved || !msg.choices || !msg.choices.length || msg.expires === undefined || msg.expires > t) continue;
      const tpl = T[msg.tpl];
      const ig = tpl && tpl.ignore ? tpl.ignore(s, msg.data || {}) : { reply: '', eff: {} };
      msg.resolved = true; msg.expired = true; msg.unread = false;
      msg.answerIdx = ig.pick ?? null;
      msg.reply = ig.reply || 'Cevap verilmedi.';
      msg.deltas = applyEff(s, ig.eff);
    }
  }

  function pendingCount(state) {
    if (!state.inbox) return 0;
    return state.inbox.filter(m => !m.resolved && m.choices && m.choices.length).length;
  }
  function unreadCount(state) {
    if (!state.inbox) return 0;
    return state.inbox.filter(m => m.unread).length;
  }

  /* -------------------- WEEKLY TRIGGERS -------------------- */
  function cooldownOk(s, k, n) { return sinceLast(s, k) >= n; }
  function pendingOf(s, tpl) { return s.inbox.some(m => m.tpl === tpl && !m.resolved); }

  function playerTriggers(s, ctx, signals) {
    const p = s.player;
    const c = club(s);
    const wk = s.week; // already advanced
    const out = [];
    const push = (tpl, data = {}) => { if (!pendingOf(s, tpl)) out.push({ tpl, data, prio: T[tpl].prio }); };

    for (const sg of signals) {
      switch (sg.type) {
        case 'dropped': if (cooldownOk(s, 'dropped', 4)) push('dropped', sg.data); break;
        case 'hotStreak': if (cooldownOk(s, 'hotStreak', 6)) push('hotStreak', sg.data); break;
        case 'newCoach': push('newCoach', sg.data); break;
        case 'redCard': push('redCard', sg.data); break;
        case 'injured': push('injured', sg.data); break;
        case 'injuryReturn': push('injuryReturn', sg.data); break;
        case 'offers': if (!s.retired) push('offersAgent', sg.data); break;
        case 'seasonEnd': push('seasonReview', sg.data); break;
        case 'newClub': setFlag(s, 'planDue'); break;
      }
    }

    // Season plan & board target at the start of each season (or after joining a club)
    if ((wk <= 3 || hasFlag(s, 'planDue')) && wk < 40 && !hasFlag(s, 'plan')) { setFlag(s, 'plan'); push('seasonPlan'); }
    if ((wk >= 2 && wk <= 4 || hasFlag(s, 'planDue')) && wk < 38 && !hasFlag(s, 'ctarget')) { setFlag(s, 'ctarget'); push('clubTarget'); }

    if (wk >= MATCH_FIRST && wk < 44) {
      if (p.fatigue >= 82 && !p.restNext && p.injuryWeeksLeft === 0 && cooldownOk(s, 'fatigue', 6)) push('fatigue');
      if (wk >= 12 && E().getMinutesShare(s) < 0.35 && p.injuryWeeksLeft === 0 && cooldownOk(s, 'lowMinutes', 9) && cooldownOk(s, 'minutesTalk', 6)) push('lowMinutes');
      if (p.contractYears <= 1 && wk >= 12 && wk <= 38 && !hasFlag(s, 'renewalDone') && !hasFlag(s, 'renewAsked') && !p.loan) {
        if ((p.boardRel ?? 55) >= 48 && (E().getPlayerSeasonAvg(s) >= 6.7 || E().getMinutesShare(s) >= 0.5)) { setFlag(s, 'renewAsked'); push('renewalOffer'); }
        else if (wk >= 30) { setFlag(s, 'renewAsked'); push('noRenewal'); }
      }
      if ((wk === 17 || wk === 33) && !hasFlag(s, 'mid' + wk)) { setFlag(s, 'mid' + wk); push('midSeason'); }
      const f5 = c.form5 || [];
      if (f5.length >= 3 && f5.slice(-3).every(r => r === 'M') && cooldownOk(s, 'losingStreak', 7)) push('losingStreak');
      if ((p.squadRel ?? 55) < 38 && cooldownOk(s, 'squadMood', 10)) push('squadMood');
      if (!p.isCaptain && (p.squadRel ?? 55) >= 74 && p.trust >= 72 && p.age >= 23 && !hasFlag(s, 'capOffer') && (p.seasonStats?.starts || 0) >= 8) { setFlag(s, 'capOffer'); push('captaincy'); }
      if (p.age <= 21 && wk >= 8 && !hasFlag(s, 'youth')) { setFlag(s, 'youth'); push('youthPlan'); }
      const code = D().COUNTRIES[c.country]?.lang || 'EN';
      if ((s.languages[code] || 0) <= 1 && wk >= 6 && !hasFlag(s, 'lang') && (s.life.courseCooldown || 0) === 0 && !s.life.course) { setFlag(s, 'lang'); push('language', { code }); }
      if ((wk === 21 || wk === 42) && !hasFlag(s, 'mkt' + wk)) { setFlag(s, 'mkt' + wk); push('marketUpdate'); }
    }
    return out;
  }
  const MATCH_FIRST = 3;

  function managerTriggers(s, ctx, signals) {
    const m = s.manager;
    const c = club(s);
    const wk = s.week;
    const out = [];
    const push = (tpl, data = {}) => { if (!pendingOf(s, tpl)) out.push({ tpl, data, prio: T[tpl].prio }); };
    for (const sg of signals) {
      if (sg.type === 'seasonEnd') push('mgrSeasonEnd', sg.data);
    }
    if (wk >= 2 && wk < 38 && !hasFlag(s, 'mobj')) { setFlag(s, 'mobj'); push('mgrObjective'); }
    if (wk >= MATCH_FIRST && wk < 44) {
      if ((wk === 17 || wk === 33) && !hasFlag(s, 'mrev' + wk)) { setFlag(s, 'mrev' + wk); push('mgrReview'); }
      const f5 = c.form5 || [];
      if (f5.length >= 3 && f5.slice(-3).every(r => r === 'M') && cooldownOk(s, 'mgrStreak', 6)) push('mgrStreak');
      const un = (s.squad || []).filter(p => /Mutsuz|Süre/.test(p.happiness || ''));
      if (un.length >= 3 && cooldownOk(s, 'mgrUnhappy', 10)) push('mgrUnhappy');
      if ((wk === 22 || wk === 43) && !hasFlag(s, 'mwin' + wk)) { setFlag(s, 'mwin' + wk); push('mgrWindow'); }
    }
    return out;
  }

  function onWeek(state, ctx = {}) {
    if (!state || state.retired) return { urgent: false };
    ensure(state);
    const s = state;
    s.talkMeta.tick += 1;
    const signals = (s.talkSignals || []).slice();
    s.talkSignals = [];
    if (s.mode === 'player' && s.player?.startBoost && s.player.startBoost.until < tickOf(s)) s.player.startBoost = null;
    if (s.teamSpirit && s.teamSpirit.until < tickOf(s)) s.teamSpirit = null;
    // Relationships cool down slowly towards neutral: they need to be maintained
    if (s.mode === 'player' && s.player) {
      const p = s.player;
      p.boardRel = Math.round(clamp(p.boardRel + (55 - p.boardRel) * 0.03, 5, 99) * 10) / 10;
      p.squadRel = Math.round(clamp(p.squadRel + (56 - p.squadRel) * 0.03, 5, 99) * 10) / 10;
    }

    expireOld(s);

    _queue = [];
    let cands;
    try {
      cands = s.mode === 'player' ? playerTriggers(s, ctx, signals) : managerTriggers(s, ctx, signals);
    } finally {
      _queue = null;
    }
    cands.sort((a, b) => b.prio - a.prio);
    const created = [];
    for (const c of cands) {
      if (created.length >= MAX_NEW_PER_WEEK && c.prio < 3) {
        // Re-arm one-off flags for low-priority items that did not fit this week
        continue;
      }
      const m = create(s, c.tpl, c.data);
      if (m) created.push(m);
    }
    return { urgent: !quiet(s) && created.some(m => m.prio >= 3), created: created.length };
  }

  global.KariyerTalks = {
    quiet,
    onWeek, getContacts, topicsFor, askTopic, answer, markRead,
    pendingCount, unreadCount, getTargets, ensure,
    _templates: T
  };
})(window);
