/* ==========================================================================
   KARİYER 27 — World Data, Multi-Tier Leagues, Clubs, Staff & 60+ Events
   ========================================================================== */

(function (global) {
  'use strict';

  const POSITIONS = {
    GK:  { code: 'KL',  name: 'Kaleci',            group: 'GK',  weights: { pace: 0.10, dribbling: 0.05, passing: 0.14, finishing: 0.02, physical: 0.34, setPieces: 0.05, mental: 0.30 } },
    CB:  { code: 'STP', name: 'Stoper',            group: 'DEF', weights: { pace: 0.15, dribbling: 0.06, passing: 0.14, finishing: 0.05, physical: 0.32, setPieces: 0.06, mental: 0.22 } },
    FB:  { code: 'BEK', name: 'Bek',               group: 'DEF', weights: { pace: 0.24, dribbling: 0.14, passing: 0.17, finishing: 0.05, physical: 0.18, setPieces: 0.07, mental: 0.15 } },
    CDM: { code: '6N',  name: '6 Numara',          group: 'MID', weights: { pace: 0.12, dribbling: 0.10, passing: 0.22, finishing: 0.06, physical: 0.23, setPieces: 0.07, mental: 0.20 } },
    CM:  { code: '8N',  name: '8 Numara',          group: 'MID', weights: { pace: 0.14, dribbling: 0.15, passing: 0.24, finishing: 0.11, physical: 0.15, setPieces: 0.08, mental: 0.13 } },
    CAM: { code: '10N', name: '10 Numara',         group: 'MID', weights: { pace: 0.13, dribbling: 0.22, passing: 0.23, finishing: 0.15, physical: 0.07, setPieces: 0.11, mental: 0.09 } },
    W:   { code: 'KNT', name: 'Kanat',             group: 'ATT', weights: { pace: 0.25, dribbling: 0.23, passing: 0.14, finishing: 0.16, physical: 0.08, setPieces: 0.06, mental: 0.08 } },
    ST:  { code: 'SF',  name: 'Santrafor',         group: 'ATT', weights: { pace: 0.18, dribbling: 0.14, passing: 0.09, finishing: 0.30, physical: 0.14, setPieces: 0.06, mental: 0.09 } }
  };

  const ATTR_LABELS = {
    pace: 'Hız',
    dribbling: 'Çalım',
    passing: 'Pas',
    finishing: 'Bitiricilik',
    physical: 'Fizik',
    setPieces: 'Duran Top',
    mental: 'Mental / Liderlik'
  };

  const MANAGER_ATTR_LABELS = {
    tactics: 'Taktik Zeka',
    manManagement: 'Adam Yönetimi',
    youthDev: 'Genç Gelişimi',
    negotiation: 'Pazarlık & Scout',
    media: 'Medya & Baskı'
  };

  const TACTICS = [
    {
      id: 'high_press_433',
      name: 'Yüksek Baskı 4-3-3',
      formation: '4-3-3',
      desc: 'Önde agresif pres, yüksek gol beklentisi ancak arkada boşluk ve yüksek sakatlık/yorgunluk riski.',
      attackMod: 1.15,
      defenseMod: 0.90,
      fatigueMod: 1.32,
      favoredPos: ['W', 'CM', 'ST', 'FB']
    },
    {
      id: 'balanced_4231',
      name: 'Dengeli 4-2-3-1',
      formation: '4-2-3-1',
      desc: 'Klasik 10 numara merkezli dengeli oyun. Risk ve tempo dengeli, çoğu kadroya uyumlu.',
      attackMod: 1.04,
      defenseMod: 1.03,
      fatigueMod: 1.00,
      favoredPos: ['CAM', 'CDM', 'ST', 'W']
    },
    {
      id: 'counter_532',
      name: 'Kontra Atak 5-3-2',
      formation: '5-3-2',
      desc: 'Derin blok ve hızlı geçiş. Büyük maçlarda sürpriz potansiyeli yüksek, 10 numara ve kanatlara az alan.',
      attackMod: 0.94,
      defenseMod: 1.16,
      fatigueMod: 0.92,
      favoredPos: ['CB', 'FB', 'ST', 'CDM']
    },
    {
      id: 'possession_433',
      name: 'Topa Sahip Olma 4-3-3',
      formation: '4-3-3',
      desc: 'Kısa pas hakimiyeti ve sabırlı kurulum. Yüksek teknik ve mental gerektirir, düşük yorgunluk.',
      attackMod: 1.08,
      defenseMod: 1.05,
      fatigueMod: 0.88,
      favoredPos: ['CM', 'CDM', 'CAM', 'W']
    },
    {
      id: 'low_block_442',
      name: 'Katı Savunma 4-4-2',
      formation: '4-4-2',
      desc: '10 numarasız geleneksel iki hatlı savunma. Az gol yer, duran toplara güvenir, 10 numaralar zorlanır.',
      attackMod: 0.92,
      defenseMod: 1.14,
      fatigueMod: 0.95,
      favoredPos: ['CB', 'ST', 'CM', 'W']
    },
    {
      id: 'wingplay_343',
      name: 'Kanat Baskısı 3-4-3',
      formation: '3-4-3',
      desc: 'Geniş alan kullanımı ve sürekli orta/bindirme. Bol gollü maçlar, savunmada geçiş riski.',
      attackMod: 1.13,
      defenseMod: 0.92,
      fatigueMod: 1.18,
      favoredPos: ['W', 'FB', 'ST', 'CB']
    }
  ];

  const LANGUAGES = {
    TR: { code: 'TR', name: 'Türkçe',    costPerLevel: 2500 },
    EN: { code: 'EN', name: 'İngilizce', costPerLevel: 4500 },
    DE: { code: 'DE', name: 'Almanca',   costPerLevel: 4800 },
    IT: { code: 'IT', name: 'İtalyanca', costPerLevel: 4000 },
    ES: { code: 'ES', name: 'İspanyolca',costPerLevel: 4200 },
    FR: { code: 'FR', name: 'Fransızca', costPerLevel: 4400 }
  };

  const LANG_LEVELS = ['Yok', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

  const LICENSES = [
    { id: 0, name: 'Yok',            minAge: 0,  cost: 0,      repBonus: 0,  desc: 'Henüz antrenörlük belgesi yok.' },
    { id: 1, name: 'UEFA B',         minAge: 26, cost: 18000,  repBonus: 6,  desc: 'Alt liglerde ve altyapılarda teknik sorumluluk kapısını açar.' },
    { id: 2, name: 'UEFA A',         minAge: 28, cost: 45000,  repBonus: 14, desc: '2. kademe profesyonel kulüplerde teknik direktörlük yetkisi.' },
    { id: 3, name: 'UEFA Pro-Lisans',minAge: 30, cost: 110000, repBonus: 24, desc: 'Süper Lig, Top-5 Avrupa ligleri ve Avrupa kupaları için zorunlu en üst lisans.' }
  ];

  const AGENTS = [
    { id: 'none', name: 'Menajersiz (Kendi Pazarlığın)', commission: 0, buyoutFee: 0, reach: 0.65, negotiationBonus: -5, minOvr: 0, desc: 'Komisyon ödemezsin ama yurt dışı kulüplere erişimin sınırlı kalır.' },
    { id: 'local', name: 'Anadolu / Yerel Spor Ajansı', commission: 0.05, buyoutFee: 25000, reach: 0.90, negotiationBonus: 4, minOvr: 55, desc: 'Ulusal liglerde güçlü bağlantılar, makul %5 komisyon.' },
    { id: 'regional', name: 'EuroBridge Football Mgmt', commission: 0.08, buyoutFee: 140000, reach: 1.15, negotiationBonus: 11, minOvr: 68, desc: 'Avrupa 1. ve 2. liglerine doğrudan kapı açar, pazarlıkta eli güçlü.' },
    { id: 'super', name: 'Apex Global Sports (Dev Ajans)', commission: 0.11, buyoutFee: 550000, reach: 1.45, negotiationBonus: 19, minOvr: 77, desc: 'Şampiyonlar Ligi kulüpleriyle doğrudan masaya oturur. Yüksek komisyon ve ağır fesih bedeli.' }
  ];

  const PERSONAL_STAFF = [
    { id: 'physio', name: 'Özel Fizyoterapist', annualCost: 22000, desc: 'Sakatlık riskini %30 azaltır, iyileşmeyi hızlandırır ve 28+ yaş fizik düşüşünü yavaşlatır.' },
    { id: 'nutrition', name: 'Beslenme & Uyku Koçu', annualCost: 14000, desc: 'Yorgunluk birikimini düşürür, sezon içi kondisyon ve istikrarı artırır.' },
    { id: 'fitness', name: 'Bireysel Kondisyoner', annualCost: 26000, desc: 'Genç yaşta fizik/hız gelişimini hızlandırır, 30+ yaşta OVR düşüşünü frenler.' },
    { id: 'mentalCoach', name: 'Spor Psikoloğu', annualCost: 16000, desc: 'Form düşüşü, penaltı travması ve medya linci etkilerini ciddi oranda azaltır.' }
  ];

  const INVESTMENTS = [
    { id: 'family_home', name: 'Aileye Ev Al', cost: 165000, annualIncome: 0, moraleBonus: 8, maxOwn: 1, desc: 'Kira geliri getirmez ama ailenin güvencesi mentalini ve aidiyetini güçlendirir.' },
    { id: 'studio_flat', name: 'Konut Dairesi (1+1 / 2+1)', cost: 120000, annualIncome: 9600, moraleBonus: 1, maxOwn: 8, desc: 'Yıllık ~€9.600 net pasif kira geliri sağlar. Güvenli başlangıç yatırımı.' },
    { id: 'commercial_shop', name: 'Cadde Üstü Ticari Dükkan', cost: 380000, annualIncome: 34000, moraleBonus: 2, maxOwn: 6, desc: 'Yıllık ~€34.000 yüksek kira getirisi. Ekonomik dalgalanmalara karşı dirençli.' },
    { id: 'apartment_block', name: 'Butik Apartman / Rezidans', cost: 1450000, annualIncome: 138000, moraleBonus: 3, maxOwn: 4, desc: 'Büyük servet sahipleri için yıllık ~€138.000 düzenli emlak nakit akışı.' },
    { id: 'football_academy', name: 'Kendi Futbol Okulun & Vakfın', cost: 650000, annualIncome: 18000, moraleBonus: 10, maxOwn: 1, desc: 'Toplumsal saygınlık, taraftar sevgisi ve teknik direktörlükte genç gelişimi bonusu kazandırır.' }
  ];

  // 6 Countries x 3 Tiers = 18 Leagues, 12 clubs per tier = 216 authentic clubs
  // Club format: [id, name, short, primaryColor, secondaryColor, crestStyle, baseOvr, finance(1-5)]
  const COUNTRIES = {
    TR: {
      code: 'TR', name: 'Türkiye', lang: 'TR', cupName: 'Türkiye Kupası', ownershipRule: 'dernek',
      uefaCoeff: 1.0,
      tiers: [
        {
          tier: 1, name: 'Süper Lig', promote: 0, playout: 1, relegate: 2, ucl: 2, uel: 1, uecl: 1,
          clubs: [
            ['tr_gs', 'Galatasaray', 'GS', '#a31621', '#f5b700', 'halves', 79, 5],
            ['tr_fb', 'Fenerbahçe', 'FB', '#0b2545', '#facc15', 'stripes', 79, 5],
            ['tr_bjk', 'Beşiktaş', 'BJK', '#18181b', '#f8fafc', 'stripes', 76, 4],
            ['tr_ts', 'Trabzonspor', 'TS', '#7f1d1d', '#38bdf8', 'stripes', 75, 4],
            ['tr_bfk', 'Başakşehir FK', 'BFK', '#ea580c', '#1e3a8a', 'shield', 73, 4],
            ['tr_sam', 'Samsunspor', 'SAM', '#dc2626', '#f8fafc', 'sash', 72, 3],
            ['tr_goz', 'Göztepe', 'GÖZ', '#eab308', '#dc2626', 'halves', 72, 4],
            ['tr_eyp', 'Eyüpspor', 'EYP', '#4c1d95', '#facc15', 'sash', 71, 3],
            ['tr_kas', 'Kasımpaşa', 'KAS', '#1d4ed8', '#f8fafc', 'stripes', 70, 3],
            ['tr_kon', 'Konyaspor', 'KON', '#15803d', '#f8fafc', 'stripes', 70, 3],
            ['tr_ant', 'Antalyaspor', 'ANT', '#dc2626', '#f8fafc', 'chevron', 70, 3],
            ['tr_riz', 'Çaykur Rizespor', 'RİZ', '#16a34a', '#2563eb', 'stripes', 69, 3]
          ]
        },
        {
          tier: 2, name: 'TFF 1. Lig', promote: 2, playout: 1, relegate: 2, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['tr_ank', 'MKE Ankaragücü', 'ANK', '#1e3a8a', '#facc15', 'stripes', 67, 3],
            ['tr_koc', 'Kocaelispor', 'KOC', '#15803d', '#18181b', 'stripes', 67, 3],
            ['tr_kar', 'Fatih Karagümrük', 'FKG', '#dc2626', '#18181b', 'stripes', 67, 3],
            ['tr_gen', 'Gençlerbirliği', 'GB', '#dc2626', '#18181b', 'stripes', 66, 3],
            ['tr_erz', 'Erzurumspor FK', 'ERZ', '#2563eb', '#f8fafc', 'halves', 65, 2],
            ['tr_sak', 'Sakaryaspor', 'SAK', '#15803d', '#18181b', 'stripes', 65, 2],
            ['tr_bol', 'Boluspor', 'BOL', '#dc2626', '#f8fafc', 'sash', 64, 2],
            ['tr_ban', 'Bandırmaspor', 'BAN', '#7f1d1d', '#f8fafc', 'halves', 65, 2],
            ['tr_man', 'Manisa FK', 'MFK', '#18181b', '#f8fafc', 'chevron', 64, 3],
            ['tr_cor', 'Çorum FK', 'ÇOR', '#b91c1c', '#18181b', 'shield', 64, 2],
            ['tr_umr', 'Ümraniyespor', 'ÜMR', '#dc2626', '#f8fafc', 'sash', 63, 2],
            ['tr_pen', 'Pendikspor', 'PEN', '#dc2626', '#f8fafc', 'halves', 64, 2]
          ]
        },
        {
          tier: 3, name: 'TFF 2. Lig', promote: 2, playout: 0, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['tr_bur', 'Bursaspor', 'BUR', '#15803d', '#f8fafc', 'stripes', 62, 2],
            ['tr_alt', 'Altınordu', 'ALT', '#1e3a8a', '#dc2626', 'shield', 60, 3],
            ['tr_buc', 'Bucaspor 1928', 'BUC', '#eab308', '#1e3a8a', 'stripes', 60, 2],
            ['tr_van', 'Vanspor FK', 'VAN', '#dc2626', '#18181b', 'halves', 60, 2],
            ['tr_sar', 'Sarıyer', 'SAR', '#2563eb', '#f8fafc', 'stripes', 59, 2],
            ['tr_bat', 'Batman Petrolspor', 'BAT', '#dc2626', '#f8fafc', 'chevron', 59, 2],
            ['tr_isk', 'İskenderunspor', 'İSK', '#ea580c', '#1e3a8a', 'sash', 59, 2],
            ['tr_kas2', 'Kastamonuspor', 'KST', '#dc2626', '#18181b', 'stripes', 59, 1],
            ['tr_ela', 'Elazığspor', 'ELZ', '#7f1d1d', '#f8fafc', 'halves', 59, 2],
            ['tr_men', 'Menemen FK', 'MEN', '#eab308', '#1e3a8a', 'sash', 58, 2],
            ['tr_ser', 'Serik Belediyespor', 'SER', '#15803d', '#f8fafc', 'shield', 58, 1],
            ['tr_kar2', 'Karşıyaka', 'KSK', '#15803d', '#dc2626', 'halves', 59, 2]
          ]
        }
      ]
    },

    EN: {
      code: 'EN', name: 'İngiltere', lang: 'EN', cupName: 'FA Cup', ownershipRule: 'private',
      uefaCoeff: 1.35,
      tiers: [
        {
          tier: 1, name: 'Premier League', promote: 0, playout: 0, relegate: 3, ucl: 4, uel: 1, uecl: 1,
          clubs: [
            ['en_mci', 'Manchester City', 'MCI', '#38bdf8', '#f8fafc', 'shield', 86, 5],
            ['en_ars', 'Arsenal', 'ARS', '#dc2626', '#f8fafc', 'shield', 85, 5],
            ['en_liv', 'Liverpool', 'LIV', '#b91c1c', '#facc15', 'shield', 85, 5],
            ['en_che', 'Chelsea', 'CHE', '#1d4ed8', '#f8fafc', 'shield', 83, 5],
            ['en_tot', 'Tottenham Hotspur', 'TOT', '#f8fafc', '#0f172a', 'sash', 82, 5],
            ['en_mun', 'Manchester United', 'MUN', '#dc2626', '#18181b', 'shield', 82, 5],
            ['en_new', 'Newcastle United', 'NEW', '#18181b', '#f8fafc', 'stripes', 81, 5],
            ['en_avl', 'Aston Villa', 'AVL', '#7f1d1d', '#38bdf8', 'halves', 81, 4],
            ['en_bha', 'Brighton & Hove', 'BHA', '#2563eb', '#f8fafc', 'stripes', 79, 4],
            ['en_whu', 'West Ham United', 'WHU', '#7f1d1d', '#38bdf8', 'cross', 78, 4],
            ['en_ful', 'Fulham', 'FUL', '#f8fafc', '#18181b', 'halves', 77, 4],
            ['en_eve', 'Everton', 'EVE', '#1d4ed8', '#f8fafc', 'shield', 76, 3]
          ]
        },
        {
          tier: 2, name: 'EFL Championship', promote: 3, playout: 0, relegate: 3, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['en_lee', 'Leeds United', 'LEE', '#f8fafc', '#1d4ed8', 'shield', 74, 4],
            ['en_sun', 'Sunderland', 'SUN', '#dc2626', '#f8fafc', 'stripes', 73, 4],
            ['en_shu', 'Sheffield United', 'SHU', '#dc2626', '#18181b', 'stripes', 73, 3],
            ['en_bur', 'Burnley', 'BUR', '#7f1d1d', '#38bdf8', 'halves', 73, 4],
            ['en_mid', 'Middlesbrough', 'MID', '#dc2626', '#f8fafc', 'sash', 72, 3],
            ['en_wba', 'West Bromwich', 'WBA', '#1e3a8a', '#f8fafc', 'stripes', 72, 3],
            ['en_nor', 'Norwich City', 'NOR', '#eab308', '#15803d', 'halves', 71, 3],
            ['en_cov', 'Coventry City', 'COV', '#38bdf8', '#f8fafc', 'stripes', 71, 3],
            ['en_wat', 'Watford', 'WAT', '#eab308', '#18181b', 'chevron', 70, 3],
            ['en_bri', 'Bristol City', 'BRC', '#dc2626', '#f8fafc', 'shield', 70, 3],
            ['en_sto', 'Stoke City', 'STK', '#dc2626', '#f8fafc', 'stripes', 70, 3],
            ['en_mil', 'Millwall', 'MIL', '#1e3a8a', '#f8fafc', 'shield', 69, 3]
          ]
        },
        {
          tier: 3, name: 'EFL League Two / One', promote: 3, playout: 0, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['en_bir', 'Birmingham City', 'BIR', '#1d4ed8', '#f8fafc', 'shield', 66, 4],
            ['en_wrx', 'Wrexham AFC', 'WRX', '#dc2626', '#f8fafc', 'chevron', 65, 4],
            ['en_bol', 'Bolton Wanderers', 'BOL', '#f8fafc', '#1e3a8a', 'sash', 64, 3],
            ['en_hud', 'Huddersfield Town', 'HUD', '#2563eb', '#f8fafc', 'stripes', 64, 3],
            ['en_rea', 'Reading FC', 'REA', '#1d4ed8', '#f8fafc', 'stripes', 62, 2],
            ['en_cha', 'Charlton Athletic', 'CHA', '#dc2626', '#f8fafc', 'shield', 63, 3],
            ['en_bra', 'Bradford City', 'BRA', '#7f1d1d', '#f59e0b', 'stripes', 60, 2],
            ['en_not', 'Notts County', 'NCO', '#18181b', '#f8fafc', 'stripes', 60, 2],
            ['en_wim', 'AFC Wimbledon', 'WIM', '#1d4ed8', '#facc15', 'halves', 59, 2],
            ['en_che2', 'Chesterfield', 'CHF', '#2563eb', '#f8fafc', 'shield', 59, 2],
            ['en_sal', 'Salford City', 'SAL', '#dc2626', '#18181b', 'chevron', 59, 3],
            ['en_col', 'Colchester United', 'COL', '#1d4ed8', '#f8fafc', 'stripes', 58, 2]
          ]
        }
      ]
    },

    DE: {
      code: 'DE', name: 'Almanya', lang: 'DE', cupName: 'DFB-Pokal', ownershipRule: '50+1',
      uefaCoeff: 1.25,
      tiers: [
        {
          tier: 1, name: 'Bundesliga', promote: 0, playout: 1, relegate: 2, ucl: 4, uel: 1, uecl: 1,
          clubs: [
            ['de_fcb', 'Bayern München', 'FCB', '#dc2626', '#f8fafc', 'chevron', 86, 5],
            ['de_b04', 'Bayer Leverkusen', 'B04', '#18181b', '#dc2626', 'cross', 83, 5],
            ['de_bvb', 'Borussia Dortmund', 'BVB', '#facc15', '#18181b', 'halves', 82, 5],
            ['de_rbl', 'RB Leipzig', 'RBL', '#f8fafc', '#dc2626', 'shield', 81, 5],
            ['de_vfb', 'VfB Stuttgart', 'VFB', '#f8fafc', '#dc2626', 'sash', 80, 4],
            ['de_sge', 'Eintracht Frankfurt', 'SGE', '#18181b', '#dc2626', 'stripes', 80, 4],
            ['de_scf', 'SC Freiburg', 'SCF', '#dc2626', '#18181b', 'halves', 78, 4],
            ['de_bmg', 'Borussia M\'gladbach', 'BMG', '#18181b', '#16a34a', 'stripes', 77, 4],
            ['de_svw', 'Werder Bremen', 'SVW', '#15803d', '#f8fafc', 'chevron', 76, 3],
            ['de_m05', 'Mainz 05', 'M05', '#dc2626', '#f8fafc', 'sash', 76, 3],
            ['de_fcu', 'Union Berlin', 'FCU', '#dc2626', '#facc15', 'stripes', 75, 3],
            ['de_stp', 'FC St. Pauli', 'STP', '#5c3a21', '#f8fafc', 'shield', 74, 3]
          ]
        },
        {
          tier: 2, name: '2. Bundesliga', promote: 2, playout: 1, relegate: 2, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['de_hsv', 'Hamburger SV', 'HSV', '#1d4ed8', '#f8fafc', 'chevron', 73, 4],
            ['de_koe', '1. FC Köln', 'KOE', '#dc2626', '#f8fafc', 'stripes', 73, 4],
            ['de_s04', 'FC Schalke 04', 'S04', '#1d4ed8', '#f8fafc', 'shield', 71, 3],
            ['de_bsc', 'Hertha BSC', 'BSC', '#2563eb', '#f8fafc', 'stripes', 71, 3],
            ['de_f95', 'Fortuna Düsseldorf', 'F95', '#dc2626', '#f8fafc', 'halves', 71, 3],
            ['de_h96', 'Hannover 96', 'H96', '#dc2626', '#15803d', 'shield', 70, 3],
            ['de_ksc', 'Karlsruher SC', 'KSC', '#1d4ed8', '#f8fafc', 'sash', 70, 3],
            ['de_fcn', '1. FC Nürnberg', 'FCN', '#7f1d1d', '#f8fafc', 'shield', 69, 3],
            ['de_fck', '1. FC Kaiserslautern', 'FCK', '#b91c1c', '#f8fafc', 'halves', 69, 3],
            ['de_pad', 'SC Paderborn 07', 'SCP', '#1d4ed8', '#18181b', 'stripes', 69, 3],
            ['de_fcm', '1. FC Magdeburg', 'FCM', '#2563eb', '#f8fafc', 'stripes', 68, 3],
            ['de_gre', 'Greuther Fürth', 'SGF', '#15803d', '#f8fafc', 'stripes', 68, 3]
          ]
        },
        {
          tier: 3, name: '3. Liga / Regionalliga', promote: 2, playout: 1, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['de_sgd', 'Dynamo Dresden', 'SGD', '#facc15', '#18181b', 'stripes', 65, 3],
            ['de_m60', 'TSV 1860 München', 'M60', '#38bdf8', '#f8fafc', 'stripes', 63, 2],
            ['de_bie', 'Arminia Bielefeld', 'DSC', '#1d4ed8', '#18181b', 'sash', 64, 3],
            ['de_han', 'Hansa Rostock', 'FCH', '#1d4ed8', '#f8fafc', 'halves', 63, 2],
            ['de_rwe', 'Rot-Weiss Essen', 'RWE', '#dc2626', '#f8fafc', 'stripes', 62, 2],
            ['de_saa', '1. FC Saarbrücken', 'FCS', '#1d4ed8', '#18181b', 'halves', 63, 2],
            ['de_cot', 'Energie Cottbus', 'FCE', '#dc2626', '#f8fafc', 'shield', 61, 2],
            ['de_aac', 'Alemannia Aachen', 'ALE', '#facc15', '#18181b', 'stripes', 61, 2],
            ['de_wal', 'Waldhof Mannheim', 'SVW2', '#1d4ed8', '#18181b', 'stripes', 60, 2],
            ['de_dui', 'MSV Duisburg', 'MSV', '#2563eb', '#f8fafc', 'stripes', 60, 2],
            ['de_ofc', 'Kickers Offenbach', 'OFC', '#dc2626', '#f8fafc', 'chevron', 59, 2],
            ['de_lok', 'Lokomotive Leipzig', 'LOK', '#1d4ed8', '#facc15', 'halves', 58, 1]
          ]
        }
      ]
    },

    IT: {
      code: 'IT', name: 'İtalya', lang: 'IT', cupName: 'Coppa Italia', ownershipRule: 'private',
      uefaCoeff: 1.22,
      tiers: [
        {
          tier: 1, name: 'Serie A', promote: 0, playout: 0, relegate: 3, ucl: 4, uel: 1, uecl: 1,
          clubs: [
            ['it_int', 'Inter Milano', 'INT', '#1d4ed8', '#18181b', 'stripes', 85, 5],
            ['it_nap', 'SSC Napoli', 'NAP', '#38bdf8', '#f8fafc', 'shield', 83, 5],
            ['it_ata', 'Atalanta BC', 'ATA', '#1d4ed8', '#18181b', 'stripes', 82, 4],
            ['it_juv', 'Juventus', 'JUV', '#18181b', '#f8fafc', 'stripes', 82, 5],
            ['it_mil', 'AC Milan', 'MIL', '#dc2626', '#18181b', 'stripes', 82, 5],
            ['it_laz', 'SS Lazio', 'LAZ', '#38bdf8', '#f8fafc', 'halves', 80, 4],
            ['it_rom', 'AS Roma', 'ROM', '#7f1d1d', '#f59e0b', 'halves', 80, 4],
            ['it_fio', 'ACF Fiorentina', 'FIO', '#5b21b6', '#f8fafc', 'chevron', 79, 4],
            ['it_bol', 'Bologna FC', 'BOL', '#991b1b', '#1e3a8a', 'stripes', 78, 4],
            ['it_tor', 'Torino FC', 'TOR', '#7f1d1d', '#f8fafc', 'shield', 76, 3],
            ['it_udi', 'Udinese Calcio', 'UDI', '#18181b', '#f8fafc', 'stripes', 75, 3],
            ['it_gen', 'Genoa CFC', 'GEN', '#991b1b', '#1e3a8a', 'halves', 75, 3]
          ]
        },
        {
          tier: 2, name: 'Serie B', promote: 3, playout: 1, relegate: 2, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['it_sas', 'US Sassuolo', 'SAS', '#15803d', '#18181b', 'stripes', 73, 4],
            ['it_pal', 'Palermo FC', 'PAL', '#ec4899', '#18181b', 'shield', 71, 4],
            ['it_sam', 'UC Sampdoria', 'SAM', '#1d4ed8', '#f8fafc', 'sash', 70, 3],
            ['it_cre', 'US Cremonese', 'CRE', '#9ca3af', '#dc2626', 'stripes', 71, 3],
            ['it_pis', 'Pisa SC', 'PIS', '#1d4ed8', '#18181b', 'stripes', 71, 3],
            ['it_spe', 'Spezia Calcio', 'SPE', '#f8fafc', '#18181b', 'shield', 70, 3],
            ['it_bar', 'SSC Bari', 'BAR', '#dc2626', '#f8fafc', 'halves', 69, 3],
            ['it_bre', 'Brescia Calcio', 'BRE', '#2563eb', '#f8fafc', 'chevron', 69, 2],
            ['it_mod', 'Modena FC', 'MOD', '#facc15', '#1d4ed8', 'halves', 68, 3],
            ['it_sal', 'US Salernitana', 'SAL', '#7f1d1d', '#f8fafc', 'shield', 69, 2],
            ['it_ces', 'Cesena FC', 'CES', '#18181b', '#f8fafc', 'halves', 68, 2],
            ['it_cat', 'US Catanzaro', 'CAT', '#facc15', '#dc2626', 'stripes', 68, 2]
          ]
        },
        {
          tier: 3, name: 'Serie C', promote: 3, playout: 0, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['it_vic', 'LR Vicenza', 'VIC', '#dc2626', '#f8fafc', 'stripes', 63, 3],
            ['it_pad', 'Calcio Padova', 'PAD', '#dc2626', '#f8fafc', 'shield', 63, 3],
            ['it_cat2', 'Catania FC', 'CTN', '#dc2626', '#38bdf8', 'stripes', 63, 3],
            ['it_ave', 'US Avellino', 'AVE', '#15803d', '#f8fafc', 'halves', 62, 2],
            ['it_pes', 'Pescara Calcio', 'PES', '#38bdf8', '#f8fafc', 'stripes', 62, 2],
            ['it_ter', 'Ternana Calcio', 'TER', '#dc2626', '#15803d', 'stripes', 62, 2],
            ['it_ben', 'Benevento Calcio', 'BEN', '#facc15', '#dc2626', 'stripes', 62, 2],
            ['it_per', 'AC Perugia', 'PER', '#dc2626', '#f8fafc', 'shield', 61, 2],
            ['it_spa', 'SPAL Ferrara', 'SPA', '#38bdf8', '#f8fafc', 'stripes', 60, 2],
            ['it_tri', 'US Triestina', 'TRI', '#dc2626', '#f8fafc', 'cross', 60, 2],
            ['it_fog', 'Calcio Foggia', 'FOG', '#dc2626', '#18181b', 'stripes', 59, 1],
            ['it_rim', 'Rimini FC', 'RIM', '#dc2626', '#f8fafc', 'halves', 59, 2]
          ]
        }
      ]
    },

    ES: {
      code: 'ES', name: 'İspanya', lang: 'ES', cupName: 'Copa del Rey', ownershipRule: 'mixed',
      uefaCoeff: 1.28,
      tiers: [
        {
          tier: 1, name: 'La Liga', promote: 0, playout: 0, relegate: 3, ucl: 4, uel: 1, uecl: 1,
          clubs: [
            ['es_rma', 'Real Madrid', 'RMA', '#f8fafc', '#f59e0b', 'sash', 87, 5],
            ['es_fcb', 'FC Barcelona', 'BAR', '#1d4ed8', '#b91c1c', 'stripes', 85, 5],
            ['es_atm', 'Atlético Madrid', 'ATM', '#dc2626', '#f8fafc', 'stripes', 83, 5],
            ['es_ath', 'Athletic Bilbao', 'ATH', '#dc2626', '#f8fafc', 'stripes', 81, 4],
            ['es_vil', 'Villarreal CF', 'VIL', '#facc15', '#1e3a8a', 'shield', 80, 4],
            ['es_rso', 'Real Sociedad', 'RSO', '#2563eb', '#f8fafc', 'stripes', 80, 4],
            ['es_bet', 'Real Betis', 'BET', '#15803d', '#f8fafc', 'stripes', 79, 4],
            ['es_sev', 'Sevilla FC', 'SEV', '#f8fafc', '#dc2626', 'sash', 78, 4],
            ['es_val', 'Valencia CF', 'VAL', '#f8fafc', '#ea580c', 'halves', 77, 3],
            ['es_gir', 'Girona FC', 'GIR', '#dc2626', '#f8fafc', 'stripes', 78, 4],
            ['es_cel', 'Celta Vigo', 'CEL', '#38bdf8', '#f8fafc', 'cross', 76, 3],
            ['es_osa', 'CA Osasuna', 'OSA', '#b91c1c', '#1e3a8a', 'shield', 76, 3]
          ]
        },
        {
          tier: 2, name: 'Segunda División', promote: 3, playout: 0, relegate: 3, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['es_alm', 'UD Almería', 'ALM', '#dc2626', '#f8fafc', 'stripes', 73, 4],
            ['es_gra', 'Granada CF', 'GRA', '#dc2626', '#f8fafc', 'stripes', 72, 3],
            ['es_rac', 'Racing Santander', 'RAC', '#15803d', '#f8fafc', 'halves', 71, 3],
            ['es_ovi', 'Real Oviedo', 'OVI', '#1d4ed8', '#f8fafc', 'shield', 71, 3],
            ['es_spo', 'Sporting Gijón', 'SPG', '#dc2626', '#f8fafc', 'stripes', 71, 3],
            ['es_zar', 'Real Zaragoza', 'ZAR', '#f8fafc', '#2563eb', 'sash', 70, 3],
            ['es_dep', 'Deportivo La Coruña', 'DEP', '#1d4ed8', '#f8fafc', 'stripes', 70, 3],
            ['es_mal', 'Málaga CF', 'MAL', '#38bdf8', '#f8fafc', 'stripes', 69, 3],
            ['es_elc', 'Elche CF', 'ELC', '#f8fafc', '#15803d', 'sash', 70, 3],
            ['es_lev', 'Levante UD', 'LEV', '#1e3a8a', '#b91c1c', 'stripes', 71, 3],
            ['es_cad', 'Cádiz CF', 'CAD', '#facc15', '#1d4ed8', 'halves', 70, 3],
            ['es_ten', 'CD Tenerife', 'TEN', '#2563eb', '#f8fafc', 'cross', 68, 2]
          ]
        },
        {
          tier: 3, name: 'Primera Federación', promote: 3, playout: 0, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['es_mur', 'Real Murcia', 'MUR', '#b91c1c', '#f8fafc', 'shield', 63, 2],
            ['es_her', 'Hércules CF', 'HER', '#1d4ed8', '#f8fafc', 'stripes', 62, 2],
            ['es_ibz', 'UD Ibiza', 'IBZ', '#38bdf8', '#f8fafc', 'sash', 62, 3],
            ['es_gim', 'Gimnàstic Tarragona', 'GIM', '#b91c1c', '#f8fafc', 'halves', 62, 2],
            ['es_rec', 'Recreativo Huelva', 'REC', '#2563eb', '#f8fafc', 'stripes', 61, 2],
            ['es_pon', 'SD Ponferradina', 'PON', '#1d4ed8', '#f8fafc', 'stripes', 62, 2],
            ['es_and', 'FC Andorra', 'AND', '#1d4ed8', '#facc15', 'chevron', 62, 3],
            ['es_cul', 'Cultural Leonesa', 'CUL', '#f8fafc', '#7f1d1d', 'shield', 61, 2],
            ['es_ceut', 'AD Ceuta FC', 'CEU', '#f8fafc', '#18181b', 'halves', 60, 2],
            ['es_lug', 'CD Lugo', 'LUG', '#dc2626', '#f8fafc', 'stripes', 60, 2],
            ['es_alg', 'Algeciras CF', 'ALG', '#dc2626', '#f8fafc', 'stripes', 59, 1],
            ['es_mar', 'Marbella FC', 'MAR', '#f8fafc', '#f59e0b', 'sash', 59, 2]
          ]
        }
      ]
    },

    FR: {
      code: 'FR', name: 'Fransa', lang: 'FR', cupName: 'Coupe de France', ownershipRule: 'private',
      uefaCoeff: 1.15,
      tiers: [
        {
          tier: 1, name: 'Ligue 1', promote: 0, playout: 1, relegate: 2, ucl: 3, uel: 1, uecl: 1,
          clubs: [
            ['fr_psg', 'Paris Saint-Germain', 'PSG', '#1e3a8a', '#dc2626', 'stripes', 85, 5],
            ['fr_om',  'Olympique Marseille', 'OM',  '#f8fafc', '#38bdf8', 'shield', 81, 4],
            ['fr_asm', 'AS Monaco', 'ASM', '#dc2626', '#f8fafc', 'sash', 81, 5],
            ['fr_los', 'LOSC Lille', 'LOSC', '#dc2626', '#1e3a8a', 'chevron', 80, 4],
            ['fr_ol',  'Olympique Lyonnais', 'OL', '#f8fafc', '#1d4ed8', 'sash', 79, 4],
            ['fr_nic', 'OGC Nice', 'OGCN', '#dc2626', '#18181b', 'stripes', 78, 4],
            ['fr_len', 'RC Lens', 'RCL', '#facc15', '#dc2626', 'stripes', 78, 4],
            ['fr_ren', 'Stade Rennais', 'SRFC', '#dc2626', '#18181b', 'halves', 77, 4],
            ['fr_str', 'RC Strasbourg', 'RCSA', '#2563eb', '#f8fafc', 'sash', 76, 4],
            ['fr_rei', 'Stade de Reims', 'SDR', '#dc2626', '#f8fafc', 'halves', 75, 3],
            ['fr_tou', 'Toulouse FC', 'TFC', '#5b21b6', '#f8fafc', 'stripes', 75, 3],
            ['fr_nan', 'FC Nantes', 'FCN', '#facc15', '#15803d', 'shield', 74, 3]
          ]
        },
        {
          tier: 2, name: 'Ligue 2', promote: 2, playout: 1, relegate: 2, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['fr_pfc', 'Paris FC', 'PFC', '#1e3a8a', '#f8fafc', 'shield', 72, 4],
            ['fr_lor', 'FC Lorient', 'FCL', '#ea580c', '#18181b', 'halves', 72, 3],
            ['fr_met', 'FC Metz', 'FCM', '#7f1d1d', '#f8fafc', 'cross', 71, 3],
            ['fr_gui', 'EA Guingamp', 'EAG', '#dc2626', '#18181b', 'halves', 69, 3],
            ['fr_cae', 'SM Caen', 'SMC', '#1d4ed8', '#dc2626', 'stripes', 69, 3],
            ['fr_bas', 'SC Bastia', 'SCB', '#2563eb', '#f8fafc', 'shield', 68, 2],
            ['fr_ami', 'Amiens SC', 'ASC', '#f8fafc', '#18181b', 'sash', 68, 2],
            ['fr_gre', 'Grenoble Foot 38', 'GF38', '#2563eb', '#f8fafc', 'halves', 68, 2],
            ['fr_lav', 'Stade Lavallois', 'LAV', '#ea580c', '#18181b', 'shield', 67, 2],
            ['fr_tro', 'ESTAC Troyes', 'EST', '#2563eb', '#f8fafc', 'stripes', 68, 3],
            ['fr_aja', 'AC Ajaccio', 'ACA', '#dc2626', '#f8fafc', 'stripes', 67, 2],
            ['fr_red', 'Red Star FC', 'RED', '#15803d', '#f8fafc', 'chevron', 67, 2]
          ]
        },
        {
          tier: 3, name: 'National', promote: 2, playout: 1, relegate: 0, ucl: 0, uel: 0, uecl: 0,
          clubs: [
            ['fr_soc', 'FC Sochaux', 'FCSM', '#facc15', '#1e3a8a', 'halves', 63, 2],
            ['fr_val', 'Valenciennes FC', 'VAFC', '#dc2626', '#f8fafc', 'chevron', 62, 2],
            ['fr_nan2', 'AS Nancy-Lorraine', 'ASNL', '#f8fafc', '#dc2626', 'stripes', 62, 2],
            ['fr_dij', 'Dijon FCO', 'DFCO', '#dc2626', '#18181b', 'shield', 62, 2],
            ['fr_lem', 'Le Mans FC', 'LMFC', '#dc2626', '#facc15', 'halves', 61, 2],
            ['fr_orl', 'US Orléans', 'USO', '#facc15', '#dc2626', 'stripes', 60, 2],
            ['fr_rou', 'FC Rouen', 'FCR', '#dc2626', '#f8fafc', 'shield', 60, 2],
            ['fr_nim', 'Nîmes Olympique', 'NO', '#dc2626', '#f8fafc', 'sash', 60, 1],
            ['fr_con', 'US Concarneau', 'USC', '#1d4ed8', '#dc2626', 'halves', 60, 2],
            ['fr_ver', 'FC Versailles', 'FCV', '#1e3a8a', '#f8fafc', 'shield', 60, 3],
            ['fr_bou', 'US Boulogne', 'USB', '#dc2626', '#18181b', 'stripes', 59, 2],
            ['fr_cha2', 'LB Châteauroux', 'LBC', '#1d4ed8', '#dc2626', 'stripes', 59, 1]
          ]
        }
      ]
    }
  };

  // Extra European clubs for UCL/UEL/UECL realism
  const EXTRA_EURO_CLUBS = [
    { id: 'eu_ben', name: 'SL Benfica', short: 'SLB', c1: '#dc2626', c2: '#f8fafc', style: 'shield', ovr: 81 },
    { id: 'eu_por', name: 'FC Porto', short: 'FCP', c1: '#1d4ed8', c2: '#f8fafc', style: 'stripes', ovr: 80 },
    { id: 'eu_spo', name: 'Sporting CP', short: 'SCP', c1: '#15803d', c2: '#f8fafc', style: 'stripes', ovr: 81 },
    { id: 'eu_psv', name: 'PSV Eindhoven', short: 'PSV', c1: '#dc2626', c2: '#f8fafc', style: 'stripes', ovr: 79 },
    { id: 'eu_aja', name: 'AFC Ajax', short: 'AJA', c1: '#f8fafc', c2: '#dc2626', style: 'stripes', ovr: 79 },
    { id: 'eu_fey', name: 'Feyenoord', short: 'FEY', c1: '#dc2626', c2: '#f8fafc', style: 'halves', ovr: 78 },
    { id: 'eu_bru', name: 'Club Brugge', short: 'CLU', c1: '#1d4ed8', c2: '#18181b', style: 'stripes', ovr: 77 },
    { id: 'eu_cel', name: 'Celtic FC', short: 'CEL', c1: '#15803d', c2: '#f8fafc', style: 'stripes', ovr: 76 },
    { id: 'eu_ran', name: 'Rangers FC', short: 'RAN', c1: '#1d4ed8', c2: '#f8fafc', style: 'shield', ovr: 75 },
    { id: 'eu_oly', name: 'Olympiakos', short: 'OLY', c1: '#dc2626', c2: '#f8fafc', style: 'stripes', ovr: 76 },
    { id: 'eu_sal', name: 'RB Salzburg', short: 'SAL', c1: '#dc2626', c2: '#f8fafc', style: 'halves', ovr: 76 },
    { id: 'eu_sha', name: 'Shakhtar Donetsk', short: 'SHA', c1: '#ea580c', c2: '#18181b', style: 'stripes', ovr: 75 },
    { id: 'eu_fck', name: 'FC København', short: 'FCK', c1: '#f8fafc', c2: '#1d4ed8', style: 'shield', ovr: 75 },
    { id: 'eu_sla', name: 'Slavia Prag', short: 'SLA', c1: '#dc2626', c2: '#f8fafc', style: 'halves', ovr: 75 },
    { id: 'eu_din', name: 'Dinamo Zagreb', short: 'DIN', c1: '#1d4ed8', c2: '#f8fafc', style: 'shield', ovr: 74 },
    { id: 'eu_bod', name: 'Bodø/Glimt', short: 'BOD', c1: '#facc15', c2: '#18181b', style: 'halves', ovr: 74 }
  ];

  // National teams for EURO & World Cup tournaments
  const NATIONAL_TEAMS = [
    { code: 'TR', name: 'Türkiye',     c1: '#dc2626', c2: '#f8fafc', style: 'shield', ovr: 79, conf: 'UEFA' },
    { code: 'EN', name: 'İngiltere',   c1: '#f8fafc', c2: '#dc2626', style: 'cross',  ovr: 85, conf: 'UEFA' },
    { code: 'DE', name: 'Almanya',     c1: '#f8fafc', c2: '#18181b', style: 'sash',   ovr: 85, conf: 'UEFA' },
    { code: 'IT', name: 'İtalya',      c1: '#2563eb', c2: '#f8fafc', style: 'shield', ovr: 82, conf: 'UEFA' },
    { code: 'ES', name: 'İspanya',     c1: '#dc2626', c2: '#facc15', style: 'halves', ovr: 86, conf: 'UEFA' },
    { code: 'FR', name: 'Fransa',      c1: '#1e3a8a', c2: '#dc2626', style: 'stripes',ovr: 86, conf: 'UEFA' },
    { code: 'PT', name: 'Portekiz',    c1: '#b91c1c', c2: '#15803d', style: 'halves', ovr: 84, conf: 'UEFA' },
    { code: 'NL', name: 'Hollanda',    c1: '#ea580c', c2: '#18181b', style: 'shield', ovr: 83, conf: 'UEFA' },
    { code: 'BE', name: 'Belçika',     c1: '#dc2626', c2: '#facc15', style: 'chevron',ovr: 80, conf: 'UEFA' },
    { code: 'HR', name: 'Hırvatistan', c1: '#dc2626', c2: '#f8fafc', style: 'cross',  ovr: 80, conf: 'UEFA' },
    { code: 'CH', name: 'İsviçre',     c1: '#dc2626', c2: '#f8fafc', style: 'cross',  ovr: 78, conf: 'UEFA' },
    { code: 'DK', name: 'Danimarka',   c1: '#dc2626', c2: '#f8fafc', style: 'cross',  ovr: 79, conf: 'UEFA' },
    { code: 'AT', name: 'Avusturya',   c1: '#dc2626', c2: '#f8fafc', style: 'stripes',ovr: 78, conf: 'UEFA' },
    { code: 'RS', name: 'Sırbistan',   c1: '#b91c1c', c2: '#1e3a8a', style: 'halves', ovr: 77, conf: 'UEFA' },
    { code: 'PL', name: 'Polonya',     c1: '#f8fafc', c2: '#dc2626', style: 'halves', ovr: 76, conf: 'UEFA' },
    { code: 'UA', name: 'Ukrayna',     c1: '#2563eb', c2: '#facc15', style: 'halves', ovr: 77, conf: 'UEFA' },
    { code: 'AR', name: 'Arjantin',    c1: '#38bdf8', c2: '#f8fafc', style: 'stripes',ovr: 86, conf: 'WORLD' },
    { code: 'BR', name: 'Brezilya',    c1: '#facc15', c2: '#15803d', style: 'chevron',ovr: 85, conf: 'WORLD' },
    { code: 'UY', name: 'Uruguay',     c1: '#38bdf8', c2: '#18181b', style: 'shield', ovr: 82, conf: 'WORLD' },
    { code: 'CO', name: 'Kolombiya',   c1: '#facc15', c2: '#1d4ed8', style: 'halves', ovr: 81, conf: 'WORLD' },
    { code: 'MA', name: 'Fas',         c1: '#b91c1c', c2: '#15803d', style: 'shield', ovr: 80, conf: 'WORLD' },
    { code: 'JP', name: 'Japonya',     c1: '#1e3a8a', c2: '#f8fafc', style: 'sash',   ovr: 79, conf: 'WORLD' },
    { code: 'US', name: 'ABD',         c1: '#1e3a8a', c2: '#dc2626', style: 'stripes',ovr: 78, conf: 'WORLD' },
    { code: 'SN', name: 'Senegal',     c1: '#15803d', c2: '#facc15', style: 'sash',   ovr: 78, conf: 'WORLD' }
  ];

  // Realistic Name Pools per country
  const NAMES = {
    TR: {
      first: ['Kerem', 'Arda', 'Yunus', 'Emirhan', 'Barış', 'Kaan', 'Mert', 'Semih', 'Eren', 'Taha', 'Oğuz', 'Berat', 'İsmail', 'Can', 'Deniz', 'Umut', 'Yusuf', 'Ömer', 'Burak', 'Selim', 'Hakan', 'Alper', 'Doruk', 'Cem'],
      last:  ['Yıldız', 'Kaya', 'Demir', 'Şahin', 'Çelik', 'Aydın', 'Öztürk', 'Arslan', 'Doğan', 'Kılıç', 'Aslan', 'Çetin', 'Kara', 'Koç', 'Kurt', 'Özkan', 'Yılmaz', 'Aksoy', 'Turan', 'Bozkurt', 'Erdem', 'Güneş', 'Polat', 'Taş']
    },
    EN: {
      first: ['Jack', 'Oliver', 'Harry', 'George', 'Charlie', 'Jude', 'Mason', 'Callum', 'Liam', 'Declan', 'Ethan', 'Alfie', 'Sam', 'Connor', 'Luke', 'Ben', 'Harvey', 'Lewis'],
      last:  ['Taylor', 'Walker', 'Wright', 'Davies', 'Evans', 'Roberts', 'Green', 'Hall', 'Wood', 'Clarke', 'Turner', 'Morgan', 'Cooper', 'Ward', 'Brooks', 'Palmer', 'Bennett', 'Shaw']
    },
    DE: {
      first: ['Lukas', 'Florian', 'Jonas', 'Maximilian', 'Leon', 'Tim', 'Niklas', 'Felix', 'Julian', 'Jan', 'Moritz', 'Nico', 'Fabian', 'Tobias', 'Marcel', 'Finn', 'Tom', 'Pascal'],
      last:  ['Weber', 'Wagner', 'Becker', 'Hoffmann', 'Schäfer', 'Koch', 'Bauer', 'Richter', 'Klein', 'Wolf', 'Neumann', 'Schwarz', 'Zimmermann', 'Krüger', 'Hartmann', 'Lange', 'Krause', 'Vogt']
    },
    IT: {
      first: ['Lorenzo', 'Matteo', 'Alessandro', 'Federico', 'Davide', 'Andrea', 'Marco', 'Simone', 'Nicolo', 'Luca', 'Gabriele', 'Tommaso', 'Pietro', 'Filippo', 'Riccardo', 'Edoardo'],
      last:  ['Rossi', 'Russo', 'Ferrari', 'Esposito', 'Bianchi', 'Romano', 'Colombo', 'Ricci', 'Marino', 'Greco', 'Bruno', 'Gallo', 'Conti', 'De Luca', 'Mancini', 'Costa', 'Giordano', 'Rizzo']
    },
    ES: {
      first: ['Alejandro', 'Pablo', 'Adrián', 'Álvaro', 'Hugo', 'Daniel', 'Javier', 'Sergio', 'Mario', 'David', 'Diego', 'Raúl', 'Carlos', 'Iker', 'Unai', 'Gorka', 'Marcos', 'Rubén'],
      last:  ['García', 'Fernández', 'González', 'Rodríguez', 'López', 'Martínez', 'Sánchez', 'Pérez', 'Gómez', 'Martín', 'Jiménez', 'Ruiz', 'Hernández', 'Díaz', 'Moreno', 'Muñoz', 'Navarro', 'Torres']
    },
    FR: {
      first: ['Lucas', 'Hugo', 'Théo', 'Enzo', 'Nathan', 'Mathis', 'Louis', 'Jules', 'Raphaël', 'Clément', 'Maxime', 'Baptiste', 'Yanis', 'Ibrahim', 'Moussa', 'Kylian', 'Adrien', 'Romain'],
      last:  ['Martin', 'Bernard', 'Thomas', 'Petit', 'Robert', 'Richard', 'Durand', 'Dubois', 'Moreau', 'Laurent', 'Simon', 'Michel', 'Lefebvre', 'Leroy', 'Roux', 'Fournier', 'Diallo', 'Traoré']
    }
  };

  const INJURIES = [
    { name: 'Hafif Adale Zorlanması', weeks: 2, ovrHit: 0, severity: 'minor' },
    { name: 'Kasık Çekmesi', weeks: 3, ovrHit: 0, severity: 'minor' },
    { name: 'Ayak Bileği Burkulması', weeks: 4, ovrHit: 0, severity: 'minor' },
    { name: 'Aşil Tendiniti', weeks: 5, ovrHit: 1, severity: 'moderate' },
    { name: 'Arka Adale (Hamstring) Yırtığı', weeks: 7, ovrHit: 1, severity: 'moderate' },
    { name: 'Menisküs Yırtığı', weeks: 11, ovrHit: 2, severity: 'serious' },
    { name: 'İç Yan Bağ Kopması', weeks: 14, ovrHit: 2, severity: 'serious' },
    { name: 'Ön Çapraz Bağ (ACL) Yırtığı', weeks: 18, ovrHit: 3, severity: 'severe' }
  ];

  /* ==========================================================================
     62 CONTEXTUAL DYNAMIC STORY EVENTS & DILEMMAS
     Each event returns { title, category, tag, text, choices: [{ label, desc, hint, risk, resolve(state, ctx) }] }
     ========================================================================== */
  const EVENTS = [
    // --- 1-10: ALT LİG & KULÜP EKONOMİSİ ---
    {
      id: 'salary_delay',
      mode: 'player',
      category: 'Ekonomi',
      condition: (s) => s.currentClub.tier >= 2 && s.currentClub.finance <= 2,
      title: 'Kulüpte Maaşlar 2 Aydır Ödenmiyor',
      text: (s) => `${s.currentClub.name} yönetiminde nakit krizi patlak verdi. Soyunma odasında homurtular yükseliyor; bazı tecrübeli oyuncular idmana çıkmamayı konuşuyor. Başkan ise "Ay sonu belediye/sponsor desteği gelecek, sabredin" diyor.`,
      choices: [
        { label: 'Federasyona ihtar çek', desc: 'Yasal hakkını ara; paranı kurtarma şansın artar ama yönetimle bağ kopar.', risk: 'med', hint: 'Güven - / Hak Koruma', effect: { trust: -16, morale: 4, cashMult: 0.15, log: 'İhtarname sonrası yönetim küplere bindi ama geciken alacağının bir kısmı yatırıldı.' } },
        { label: 'Takımla sabret ve idmana çık', desc: 'Krizde karakter göster. Taraftar ve hoca takdir eder ama para gecikebilir.', risk: 'safe', hint: 'Hoca Güveni + / Nakit Riski', effect: { trust: 10, fans: 8, morale: -4, mental: 1, cashPenalty: 0.12, log: 'Zor günde armayı satmadın; maaşın bir bölümü içeride kalsa da soyunma odasında saygınlığın arttı.' } },
        { label: 'Soyunma odasında boykotu örgütle', desc: 'Yönetime sert baskı kur. Geri adım atabilirler ya da kadro dışı kalabilirsin.', risk: 'high', hint: 'Yüksek Risk', gamble: { chance: 0.50, win: { trust: -6, morale: 10, fans: 4, mental: 2, log: 'Başkan basına sızmasından korktu ve tüm alacakları ertesi gün hesaplara yatırdı!' }, lose: { trust: -22, morale: -12, benchPenalty: 1, log: 'Yönetim seni "elebaşı" ilan edip 3 maç kadro dışı bıraktı.' } } }
      ]
    },
    {
      id: 'muddy_pitch',
      mode: 'player',
      category: 'Alt Lig',
      condition: (s) => s.currentClub.tier === 3,
      title: 'Diz Boyu Çamurda Deplasman',
      text: (s) => `Hafta sonu deplasmanda zemin tam bir tarla. Hakem maçı oynatma kararı aldı. Rakip stoperler şimdiden sert müdahalelere hazırlanıyor. ${s.currentClub.manager.name} senden tam tempo istiyor.`,
      choices: [
        { label: 'Tekmelikleri sıkıla, her ikili mücadeleye gir', desc: 'Form ve puan için savaş ama sakatlık riski yüksek.', risk: 'high', hint: 'Form ++ / Sakatlık Riski', gamble: { chance: 0.65, win: { form: 9, trust: 8, physical: 1, log: 'Çamur içinde savaşçı oyununla maçın adamı seçildin, taraftar adını haykırdı.' }, lose: { injury: 'minor', form: -4, log: 'Ağır zeminde bileğin döndü; maçı sedyeyle terk etmek zorunda kaldın.' } } },
        { label: 'Kendini koruyarak akıllı ve basit oyna', desc: 'Tek paslarla riskten kaç, sakatlanmadan maçı bitir.', risk: 'safe', hint: 'Güvenli / Düşük Risk', effect: { form: 2, passing: 1, fatigue: -4, log: 'Gösterişsiz ama hatasız oynayıp sakatlanmadan sahadan çıktın.' } }
      ]
    },
    {
      id: 'bus_breakdown',
      mode: 'player',
      category: 'Alt Lig',
      condition: (s) => s.currentClub.tier >= 2,
      title: 'Deplasman Otobüsü Yolda Kaldı',
      text: (s) => `Gece 03:00'te deplasman dönüşü takım otobüsü otobanda arızalandı. Hava buz gibi, herkes gergin ve yorgun. Ertesi gün rejenerasyon idmanı var.`,
      choices: [
        { label: 'Gençlere moral verip ortamı yumuşat', desc: 'Takım ruhunu ayakta tut, liderlik özelliğini geliştir.', risk: 'safe', hint: 'Mental + / Takım Ruhu +', effect: { mental: 1, morale: 6, trust: 4, fatigue: 5, log: 'Soğuk gecede esprilerinle takımı ayakta tuttun; teknik heyet liderliğini not etti.' } },
        { label: 'Kendi cebinden yakındaki otelde takıma oda/çay organize et', desc: '€2.500 masraf ama takım içi müthiş bağ kurarsın.', risk: 'safe', hint: '-€2.500 / Saygınlık ++', minCash: 2500, effect: { cash: -2500, morale: 12, trust: 7, fans: 6, mental: 1, log: 'Jestin soyunma odasında efsane oldu; tüm takım sana kenetlendi.' } },
        { label: 'Kulaklığını takıp köşede uyu', desc: 'Enerjini koru ama takım içi soğukluk oluşabilir.', risk: 'safe', hint: 'Kondisyon Koruma', effect: { fatigue: -5, morale: -3, log: 'Enerjini korudun ancak kıdemli oyuncular umursamaz tavrını gözden kaçırmadı.' } }
      ]
    },
    {
      id: 'president_bonus',
      mode: 'player',
      category: 'Kulüp',
      condition: (s) => s.currentClub.tier >= 2,
      title: 'Başkandan Kritik Maç Öncesi Prim Vaadi',
      text: (s) => `Zorlu rakip öncesi başkan soyunma odasına indi: "Bu maçı alın, kişi başı ekstra galibiyet primi benden!" Ancak kulübün önceki primleri geç ödediği biliniyor.`,
      choices: [
        { label: 'Ekstra motivasyonla sahaya çık', desc: 'Tüm enerjini bu maça ver.', risk: 'med', hint: 'Form + / Yorgunluk +', gamble: { chance: 0.60, win: { form: 8, cash: 4000, morale: 8, log: 'Maçı kazandınız ve başkan sözünü tutup €4.000 primi elden dağıttı!' }, lose: { form: -3, fatigue: 8, morale: -4, log: 'Çok koştun ama puan kaybı geldi; prim de hayal oldu.' } } },
        { label: 'Paraya odaklanma, kendi oyun planına sadık kal', desc: 'Dengeli performans ve profesyonel tutum.', risk: 'safe', hint: 'İstikrar +', effect: { form: 3, mental: 1, trust: 4, log: 'Dış etkenlere kapılmadan disiplinli oynadın.' } }
      ]
    },
    {
      id: 'local_sponsor',
      mode: 'player',
      category: 'Finans',
      condition: (s) => s.currentClub.tier >= 2 && s.player.ovr >= 60,
      title: 'Yerel Marka Reklam Teklifi',
      text: (s) => `Şehrin önde gelen bir firması sosyal medya ve yerel billboard kampanyası için sana tek seferlik €8.000 teklif etti. Çekimler hafta içi idman saatine denk geliyor.`,
      choices: [
        { label: 'Hocadan izin alıp çekime katıl', desc: '€8.000 kazan ama idman kaçırdığın için tepki çekebilirsin.', risk: 'med', hint: '+€8.000 / Hoca Riski', gamble: { chance: 0.58, win: { cash: 8000, fans: 6, trust: -2, log: 'Hoca anlayış gösterdi; hem €8.000 kazandın hem şehirde tanınırlığın arttı.' }, lose: { cash: 8000, trust: -10, form: -4, log: 'Parayı aldın ama hafta sonu kötü oynayınca "aklı reklamda" eleştirisi yedin.' } } },
        { label: 'Reddet, tamamen futbola odaklan', desc: 'Paradan vazgeç ama profesyonellik puanı kazan.', risk: 'safe', hint: 'Hoca Güveni + / Gelişim +', effect: { trust: 7, mental: 1, form: 4, log: 'Teklifi kibarca geri çevirdin; hocan profesyonelliğini övdü.' } }
      ]
    },
    {
      id: 'facility_crisis',
      mode: 'player',
      category: 'Alt Lig',
      condition: (s) => s.currentClub.tier === 3 && s.currentClub.finance <= 2,
      title: 'Tesislerde Sıcak Su ve Spor Salonu Sorunu',
      text: (s) => `${s.currentClub.name} tesislerinde bakım yapılmadığı için ağırlık salonu neredeyse kullanılmaz halde. Fiziksel olarak geride kalma riskin var.`,
      choices: [
        { label: 'Kendi bütçenle özel spor salonuna yazıl', desc: '€1.800 harca, fiziksel gelişimini aksatma.', risk: 'safe', hint: '-€1.800 / Fizik +', minCash: 1800, effect: { cash: -1800, physical: 2, form: 3, log: 'Kendi imkanlarınla özel salonda çalıştın; fiziksel gücün gözle görülür arttı.' } },
        { label: 'Mevcut şartlarla idare et', desc: 'Para harcama ama fiziksel gelişim yavaşlar.', risk: 'med', hint: 'Fizik Riski', effect: { physical: -1, morale: -4, log: 'Yetersiz imkanlar yüzünden sezona fiziksel olarak biraz geride devam ettin.' } }
      ]
    },
    {
      id: 'butcher_defender',
      mode: 'player',
      category: 'Saha İçi',
      condition: (s) => s.mode === 'player' && s.player.pos !== 'GK',
      title: 'Rakibin "Kasap" Lakaplı Oyuncusu Seni Hedef Aldı',
      text: (s) => `Maçın ilk 20 dakikasında rakip savunmacı sana iki kez çok sert girdi, hakem sadece uyardı. Tribünler gergin, bir sonraki pozisyonda tekrar üzerine geliyor.`,
      choices: [
        { label: 'Sertlikle karşılık ver, geri adım atma', desc: 'Gözdağı ver ama kart ve sakatlık ihtimali var.', risk: 'high', hint: 'Kart / Sakatlık Riski', gamble: { chance: 0.45, win: { mental: 2, fans: 8, form: 5, log: 'Sert omuzla rakibi sindirdin; bir daha yanına yaklaşamadı!' }, lose: { trust: -10, form: -6, morale: -6, log: 'Kontrolünü kaybedip gereksiz kırmızı kart gördün; takım 10 kişi kaldı.' } } },
        { label: 'Çalımlarla üzerine gidip ona kırmızı kart aldır', desc: 'Tekniğini konuştur; başarılı olursan maç döner.', risk: 'med', hint: 'Çalım / Risk', gamble: { chance: 0.62, win: { dribbling: 1, form: 9, fans: 10, log: 'İki kez belini kırdın, rakip ikinci sarıdan atıldı! Tribünler ayakta.' }, lose: { injury: 'minor', log: 'Çalım denerken bileğine sert darbe aldın ve birkaç hafta kenarda kaldın.' } } },
        { label: 'Tek pasla çabuk çık, temas kurma', desc: 'Güvenli ve olgun oyun.', risk: 'safe', hint: 'Pas + / Güvenli', effect: { passing: 1, form: 3, log: 'Sert tuzağa düşmedin, tek paslarla rakibi boşa çıkardın.' } }
      ]
    },
    {
      id: 'wrong_diagnosis',
      mode: 'player',
      category: 'Sağlık',
      condition: (s) => s.currentClub.tier >= 2,
      title: 'Kulüp Doktorunun Şüpheli Teşhisi',
      text: (s) => `Dizindeki ağrı 10 gündür geçmiyor. Kulüp doktoru "Önemli bir şey yok, ödem sadece, haftaya oyna" diyor ama için rahat değil.`,
      choices: [
        { label: 'Kendi cebinden bağımsız uzman doktora MR çektir', desc: '€3.500 maliyet ama gizli bir sakatlığı erkenden yakalayabilirsin.', risk: 'safe', hint: '-€3.500 / Koruma', minCash: 3500, effect: { cash: -3500, fatigue: -10, mental: 1, log: 'Bağımsız MR incelemesi erken menisküs zorlanmasını ortaya çıkardı; 2 haftalık dinlenmeyle büyük bir ameliyattan kurtuldun!' } },
        { label: 'Kulüp doktoruna güvenip sahaya çık', desc: 'Para harcama ama ciddi sakatlık riski.', risk: 'high', hint: 'Büyük Sakatlık Riski', gamble: { chance: 0.48, win: { form: 4, trust: 5, log: 'Şanslıydın, gerçekten sadece ödemmiş; ağrı kendiliğinden geçti.' }, lose: { injury: 'serious', morale: -10, log: 'Maçın 34. dakikasında dizinden ses geldi! Yanlış teşhis sana ağır bir sakatlığa mal oldu.' } } }
      ]
    },
    {
      id: 'ffp_warning',
      mode: 'both',
      category: 'Kulüp',
      condition: (s) => s.currentClub.finance <= 3,
      title: 'Federasyondan Transfer Yasağı ve Puan Silme Uyarısı',
      text: (s) => `${s.currentClub.name} eski borçlar nedeniyle federasyondan resmi uyarı aldı. Yönetim maaş bütçesinde %15 indirime gitmek istiyor.`,
      choices: [
        { label: 'Kulübü rahatlatmak için %10 maaş fedakarlığı yap', desc: 'Kısa vadede gelir kaybı ama kulüp efsanesi olma yolunda büyük jest.', risk: 'safe', hint: 'Maaş -%10 / İtibar ++', effect: { salaryCut: 0.10, fans: 14, trust: 14, mental: 1, log: 'Fedakarlığın basında büyük yankı uyandırdı; taraftarlar pankartını astı.' } },
        { label: 'Sözleşmeye sadık kalınmasını talep et', desc: 'Profesyonel hakkını koru.', risk: 'med', hint: 'Gelir Koruma / Yönetim Soğuk', effect: { trust: -6, morale: 2, log: 'Sözleşmendeki şartları korudun ancak yönetim bu tavrını not etti.' } }
      ]
    },
    {
      id: 'loan_pressure',
      mode: 'player',
      category: 'Kariyer',
      condition: (s) => s.player.age <= 22 && s.currentClub.tier <= 2 && s.player.ovr < s.currentClub.strength - 3,
      title: 'Yönetimden Kiralık Gitme Baskısı',
      text: (s) => `${s.currentClub.name} sportif direktörü odasına çağırdı: "Burada ilk 11 zor. Alt ligden düzenli oynayacağın bir kulüp seni kiralık istiyor. Ne dersin?"`,
      choices: [
        { label: 'Kabul et, alt ligde 90 dakika oynayıp piş', desc: 'Sezon sonuna kadar kiralık gidip maç ritmi kazanırsın.', risk: 'safe', hint: 'Oynama Süresi ++ / Gelişim +', effect: { requestLoan: true, morale: 4, log: 'Düzenli forma şansı için kiralık formülüne yeşil ışık yaktın.' } },
        { label: 'Reddet, burada kalıp forma için savaş', desc: 'Kulübede çürüme riski var ama sıyrılırsan büyük sıçrama.', risk: 'high', hint: 'Yüksek Rekabet', gamble: { chance: 0.42, win: { trust: 12, form: 8, mental: 2, log: 'İdmanlarda inanılmaz çalıştın ve hocayı şaşırtıp rotasyona girdin!' }, lose: { trust: -8, form: -7, morale: -8, benchPenalty: 1, log: 'Yeterince süre alamadın; sezonun büyük bölümünü kulübede izledin.' } } }
      ]
    },

    // --- 11-18: SAKATLIK & FİZİK ---
    {
      id: 'play_with_injection',
      mode: 'player',
      category: 'Sağlık',
      condition: (s) => s.player.fatigue >= 45 || s.player.form >= 60,
      title: 'Kritik Maç Öncesi Ağrı Kesici İğne İkilemi',
      text: (s) => `Hafta sonu ligin kaderini etkileyecek maç var ama kasıklarında keskin bir ağrı hissediyorsun. Hoca ${s.currentClub.manager.name}: "İğneyle 60 dakika çıkarabilir misin? Sana ihtiyacımız var."`,
      choices: [
        { label: 'İğneyle sahaya çık, takımı yalnız bırakma', desc: 'Kahraman olabilirsin ama adale yırtığı tehlikesi çok ciddi.', risk: 'high', hint: 'Kahramanlık / Ağır Sakatlık Riski', gamble: { chance: 0.46, win: { form: 10, trust: 14, fans: 12, fatigue: 15, log: 'Ağrıya rağmen müthiş oynadın! Maç sonu taraftar seni omuzlara aldı.' }, lose: { injury: 'moderate', trust: 4, morale: -9, log: 'İkinci yarının başında adalen attı! Ağrıyla oynamak seni haftalarca sahalardan kopardı.' } } },
        { label: 'Vücudunu riske atma, dinlenmeyi seç', desc: 'Sağlığını koru; hoca biraz bozulabilir.', risk: 'safe', hint: 'Sağlık Koruma / Güven -', effect: { trust: -6, fatigue: -15, morale: 2, log: 'Risk almadın; takım biraz zorlandı ama uzun vadeli sağlığını korudun.' } }
      ]
    },
    {
      id: 'overtraining_risk',
      mode: 'player',
      category: 'Antrenman',
      condition: (s) => s.player.age <= 27,
      title: 'Gece Ekstra İdman Tutkusu',
      text: (s) => `İdman bitiminde herkes evine giderken sen şut ve çeviklik çalışmaya devam ediyorsun. Kondisyoner uyardı: "Yükleme sınırındasın, kasların dinlenmeye ihtiyacı var."`,
      choices: [
        { label: 'Sınırları zorla, ekstra 2 hafta daha yüklen', desc: 'Teknik statlarda sıçrama şansı ama aşırı yüklenme sakatlığı riski.', risk: 'high', hint: 'Stat ++ / Sakatlık Riski', gamble: { chance: 0.56, win: { finishing: 2, pace: 1, form: 6, fatigue: 14, log: 'Müthiş bir fiziksel ve teknik eşik atladın; idman verilerin rekor kırdı!' }, lose: { injury: 'moderate', fatigue: 18, log: 'Kondisyoner haklı çıktı; aşırı yüklenme sonrası arka adale yırtığı yaşadın.' } } },
        { label: 'Kondisyoneri dinle, soğuma ve uyku düzenine geç', desc: 'Sürdürülebilir gelişim.', risk: 'safe', hint: 'Dengeli Gelişim', effect: { mental: 1, fatigue: -10, form: 3, log: 'Akıllı toparlanma programı sayesinde maçlarda daha diri kaldın.' } }
      ]
    },
    {
      id: 'cancel_vacation',
      mode: 'player',
      category: 'Yaşam',
      condition: (s) => s.phase === 'winter' || s.phase === 'summer',
      title: 'Tatilini İptal Edip Özel Kampa Gir',
      text: (s) => `Takım 10 günlük izne çıktı. Ailen ve arkadaşların tatil planı yaptı, fakat yurt dışında ünlü bir performans merkezinde boş kontenjan açıldı (€6.000).`,
      choices: [
        { label: 'Tatili iptal et, özel performans kampına git', desc: '€6.000 maliyet; gelişim artar ama yorgunluk ve aile/sosyal gerginlik oluşur.', risk: 'med', hint: '-€6.000 / OVR + / Yorgunluk', minCash: 6000, effect: { cash: -6000, pace: 1, physical: 1, fatigue: 12, morale: -4, log: 'Tatil yapmadan ter döktün; fiziksel verilerin sıçradı ama zihnen biraz yoruldun.' } },
        { label: 'Ailenle ve dostlarınla gerçek bir tatil yap', desc: 'Zihnini ve bedenini yenile.', risk: 'safe', hint: 'Yorgunluk -- / Moral ++', effect: { fatigue: -22, morale: 10, log: 'Zihnini sıfırlayıp kampa bomba gibi ve sakatlıktan uzak döndün.' } }
      ]
    },
    {
      id: 'meniscus_choice',
      mode: 'player',
      category: 'Sağlık',
      condition: (s) => s.player.age >= 24 && s.player.fatigue >= 50,
      title: 'Dizde Kronik Sızı: Ameliyat mı, İdare mi?',
      text: (s) => `Sağ dizindeki kıkırdak aşınması yavaş yavaş performansını törpülüyor. Doktorlar iki yol sundu: Şimdi 8 haftalık artroskopi operasyonu ya da sezon sonuna kadar ağrı yönetimi.`,
      choices: [
        { label: 'Şimdi temizlik ameliyatı ol (8 hafta yoksun)', desc: 'Kısa vadede süre kaybı ama kariyer ömrünü uzatır.', risk: 'safe', hint: '8 Hafta Yok / Uzun Ömür', effect: { injury: 'moderate', physical: 1, fatigue: -20, log: 'Zor kararı verip ameliyat oldun; dizin tamamen temizlendi.' } },
        { label: 'Sezon sonuna kadar idare et', desc: 'Formanı kaybetme ama ileride daha ağır sakatlık riski.', risk: 'high', hint: 'Ağır Risk', gamble: { chance: 0.50, win: { form: 3, trust: 6, fatigue: 10, log: 'Özel bantlama ve fizik tedaviyle sezonu kazasız tamamladın.' }, lose: { injury: 'severe', physical: -2, log: 'Sezon ortasında dizin tamamen kilitlendi; ağır bir sakatlık yaşadın.' } } }
      ]
    },
    {
      id: 'aging_reinvention',
      mode: 'player',
      category: 'Kariyer',
      condition: (s) => s.player.age >= 30,
      title: '30+ Yaş: Oyununu Yeniden İcat Etme Zamanı',
      text: (s) => `Eski patlayıcı hızın artık yavaş yavaş azalıyor. Genç rakipler sprintlerde seni zorluyor. Oyun tarzını dönüştürmen gerekebilir.`,
      choices: [
        { label: 'Pozisyon bilgisi, pas ve duran topa odaklan', desc: 'Hız kaybını futbol zekasıyla telafi et.', risk: 'safe', hint: 'Pas + / Mental ++ / Duran Top +', effect: { passing: 2, mental: 2, setPieces: 1, pace: -1, log: 'Oyunu aklınla oynamaya başladın; az koşup daha çok etki yaratıyorsun.' } },
        { label: 'Ağır kuvvet ve sprint idmanlarıyla gençlere diren', desc: 'Hızını korumaya çalış ama adale sakatlığı riski yükselir.', risk: 'high', hint: 'Hız Koruma / Sakatlık Riski', gamble: { chance: 0.48, win: { pace: 1, physical: 1, form: 5, log: 'İnanılmaz bir fiziksel disiplinle yaşını unutturdun!' }, lose: { injury: 'moderate', fatigue: 15, log: 'Ağır tempo vücudunu zorladı; adale sakatlığı yaşadın.' } } }
      ]
    },
    {
      id: 'sleep_discipline',
      mode: 'player',
      category: 'Yaşam',
      condition: (s) => s.player.age <= 24,
      title: 'Geç Saatlere Kadar Oyun & Sosyal Medya Alışkanlığı',
      text: (s) => `Son haftalarda gece 02:00'ye kadar konsol ve telefon başında kalıyorsun. İdmanlardaki nabız ve toparlanma verilerin düşmeye başladı.`,
      choices: [
        { label: 'Katı uyku ve beslenme rutinine geç', desc: 'Eğlenceden fedakarlık ama profesyonel sıçrama.', risk: 'safe', hint: 'Kondisyon + / Mental +', effect: { fatigue: -12, mental: 1, form: 5, log: 'Düzenli uyku ve disiplin performans grafiğini hızla yukarı çekti.' } },
        { label: 'Gençliğimi de yaşayacağım, abartmaya gerek yok', desc: 'Moralin yüksek kalır ama sahada düşüş riski.', risk: 'med', hint: 'Moral + / Form Riski', effect: { morale: 6, fatigue: 10, form: -4, log: 'Kafan rahattı ama idman temposu düşmeye başlayınca teknik ekip seni uyardı.' } }
      ]
    },

    // --- 19-30: SAHA İÇİ KRİZ & PERFORMANS ---
    {
      id: 'goal_drought',
      mode: 'player',
      category: 'Form Krizi',
      condition: (s) => s.player.pos !== 'GK' && s.player.pos !== 'CB',
      title: '5 Maçlık Gol ve Asist Orucu',
      text: (s) => `Üst üste 5 maçtır skor katkısı veremiyorsun. Kale önünde ayakların titremeye başladı, yerel gazeteler "Eski halinden eser yok" başlığını attı.`,
      choices: [
        { label: 'İdman sonrası ekstra bitiricilik ve video analizi yap', desc: 'Sessizce çalışıp özgüvenini sahada geri kazan.', risk: 'med', hint: 'Bitiricilik + / Efor', gamble: { chance: 0.65, win: { finishing: 1, form: 10, morale: 8, log: 'Ekstra şut çalışmaları meyvesini verdi; bir sonraki maçta şahane bir golle zinciri kırdın!' }, lose: { form: -3, fatigue: 10, morale: -4, log: 'Aşırı kasılma yüzünden bir maç daha boş geçtin ama oyun içi katkın toparlandı.' } } },
        { label: 'Spor psikoloğundan destek al (€2.000)', desc: 'Zihinsel baskıyı profesyonelce aş.', risk: 'safe', hint: '-€2.000 / Mental +', minCash: 2000, effect: { cash: -2000, mental: 2, morale: 10, form: 7, log: 'Baskıyı yönetmeyi öğrendin ve sahaya yeniden özgüvenle çıktın.' } },
        { label: 'Basına sert çıkış yap: "Beni eleştirenler futbol bilmiyor"', desc: 'Tepki çekme riski çok yüksek.', risk: 'high', hint: 'Medya Krizi Riski', gamble: { chance: 0.30, win: { fans: 5, form: 8, log: 'Öfkeni sahaya yansıttın ve sus işaretiyle gol sevinci yaptın!' }, lose: { fans: -14, trust: -8, morale: -8, log: 'Sözlerin ters tepti; tribünler ilk hatanda seni ıslıklamaya başladı.' } } }
      ]
    },
    {
      id: 'missed_penalty',
      mode: 'player',
      category: 'Saha İçi',
      condition: (s) => s.player.pos !== 'GK',
      title: '89. Dakikada Kaçan Kritik Penaltı',
      text: (s) => `Skor 1-1, dakika 89! Topun başına geçtin ama vuruşunu kaleci çıkardı. Maç berabere bitti, soyunma odasında ölüm sessizliği var.`,
      choices: [
        { label: 'Kameraların karşısına geç ve tüm sorumluluğu üstlen', desc: 'Olgun liderlik; taraftarın saygısını geri kazanırsın.', risk: 'safe', hint: 'Mental ++ / Taraftar +', effect: { mental: 2, fans: 6, trust: 6, morale: -3, log: '"Sorumluluk tamamen benim" dedin. Taraftar cesur duruşunu alkışladı.' } },
        { label: 'Soyunma odasından konuşmadan çık, içine kapan', desc: 'Kısa süre baskıdan kaç ama travma büyüyebilir.', risk: 'med', hint: 'Moral - / Form -', effect: { morale: -10, form: -6, setPieces: -1, log: 'Kaçan penaltı haftalarca aklından çıkmadı; duran toplarda özgüvenin sarsıldı.' } },
        { label: 'Ertesi sabah 100 penaltı çalışıp bir sonraki maçta topu yine iste', desc: 'Büyük karakter testi.', risk: 'high', hint: 'Duran Top ++ / Yüksek Risk', gamble: { chance: 0.62, win: { setPieces: 2, mental: 2, form: 9, fans: 10, log: 'İki hafta sonra yine penaltı oldu; topu aldın ve 90\'a astın!' }, lose: { morale: -12, fans: -8, trust: -6, log: 'Aceleci davrandın, hoca penaltıcılığı senden alıp başka oyuncuya verdi.' } } }
      ]
    },
    {
      id: 'red_card_ban',
      mode: 'player',
      category: 'Disiplin',
      condition: (s) => s.player.form < 75,
      title: 'Gergin Maçta Kırmızı Kart ve 3 Maç Ceza',
      text: (s) => `Rakibin sürekli provokasyonuna dayanamayıp top dışındayken sert bir itme yaptın. VAR incelemesi sonrası direkt kırmızı kart ve federasyondan 3 maç men + para cezası geldi.`,
      choices: [
        { label: 'Cezayı kabullen, takımdan özür dile ve ceza boyunca ekstra çalış', desc: 'Disiplinini topla, hocanın güvenini onar.', risk: 'safe', hint: 'Hoca Onarımı / -€3.000', effect: { cash: -3000, trust: 4, mental: 1, form: -3, log: 'Hatanı kabul edip tüm takıma yemek ısmarladın; konu tatlıya bağlandı.' } },
        { label: 'Hakemi hedef al ve karara sert itiraz et', desc: 'Ceza inebilir ama daha da artma ihtimali var.', risk: 'high', hint: 'Ceza Artış Riski', gamble: { chance: 0.28, win: { fans: 6, morale: 4, log: 'Tahkim Kurulu cezanı 1 maça indirdi!' }, lose: { trust: -12, cash: -6000, form: -7, log: 'Açıklamaların yüzünden ceza 5 maça çıktı, yönetim de ek para cezası kesti.' } } }
      ]
    },
    {
      id: 'upper_league_shock',
      mode: 'player',
      category: 'Adaptasyon',
      condition: (s) => s.player.justPromotedOrJumped === true,
      title: 'Üst Lig Şoku: Tempo Baş Döndürücü!',
      text: (s) => `Yeni ligdeki oyun hızı, fiziksel temas ve taktik disiplin beklediğinden çok daha sert. İlk haftalarda topu aldığın anda iki rakip tepene biniyor; yedek kulübesine düşme tehlikesi kapıda.`,
      choices: [
        { label: 'Özel analiz ve ekstra tempo idmanlarıyla adaptasyona odaklan', desc: 'Zorlu süreç ama lige tutunmanın en gerçekçi yolu.', risk: 'med', hint: 'Adaptasyon + / Yorgunluk +', gamble: { chance: 0.64, win: { pace: 1, passing: 1, mental: 1, form: 7, trust: 8, fatigue: 10, clearJump: true, log: 'İlk 2 ay çok zorlandın ama tempoyu yakaladın! Artık bu ligin oyuncususun.' }, lose: { form: -5, trust: -6, morale: -6, clearJump: true, log: 'Çabaladın ama ilk yarıyı çoğunlukla sonradan oyuna girerek geçirdin.' } } },
        { label: 'Bireysel şov yapmaya çalış, kendini zorla kanıtla', desc: 'Ya büyük çıkış ya da kulübede çürüme.', risk: 'high', hint: 'Ya Hep Ya Hiç', gamble: { chance: 0.35, win: { dribbling: 2, form: 12, fans: 12, trust: 10, clearJump: true, log: 'Cesur oyununla rakip savunmaları dağıttın, ligin sürpriz yıldızı oldun!' }, lose: { trust: -16, form: -10, morale: -12, benchPenalty: 1, clearJump: true, log: 'Top kayıpların pahalıya patladı; hoca seni haftalarca kulübeye hapsetti.' } } }
      ]
    },
    {
      id: 'derby_pressure',
      mode: 'both',
      category: 'Derbi',
      condition: (s) => s.currentClub.tier <= 2,
      title: 'Şehir Derbisi Öncesi Tansiyon Zirvede',
      text: (s) => `Hafta sonu ezeli rakiple derbi var. Antrenman tesisi önünde yüzlerce taraftar meşale yaktı. Basın her cümleni manşete taşımaya hazır.`,
      choices: [
        { label: 'Sakin kal, soğukkanlı ve saygılı konuş', desc: 'Gereksiz motivasyon verme, sahaya odaklan.', risk: 'safe', hint: 'Mental + / Dengeli', effect: { mental: 1, form: 4, trust: 4, log: 'Soğukkanlı yaklaşımın derbi stresini iyi yönetmeni sağladı.' } },
        { label: 'Tribünleri ateşle: "O sahadan zaferle çıkacağız!"', desc: 'Kazanırsan efsane, kaybedersen alay konusu.', risk: 'high', hint: 'Yüksek Risk / Ödül', gamble: { chance: 0.52, win: { fans: 16, form: 10, morale: 10, log: 'Derbiyi kazandınız! Taraftarlar adını beste yaptı.' }, lose: { fans: -12, morale: -10, form: -6, log: 'Derbide mağlubiyet geldi; maç öncesi iddialı sözlerin sosyal medyada gündem oldu.' } } }
      ]
    },
    {
      id: 'celebrate_old_club',
      mode: 'player',
      category: 'Saha İçi',
      condition: (s) => s.careerLog.length >= 1 && s.player.pos !== 'GK',
      title: 'Eski Kulübüne Karşı Gol Attın!',
      text: (s) => `Seni büyüten eski takımının deplasmanında 72. dakikada kritik bir gol attın. Yeni taraftarların çılgınca seviniyor, eski tribünler ise buz kesti.`,
      choices: [
        { label: 'Ellerini kaldır, sevinme ve saygı göster', desc: 'Tüm futbol kamuoyunun takdirini kazanırsın.', risk: 'safe', hint: 'İtibar ++ / Mental +', effect: { fans: 8, mental: 1, morale: 5, log: 'Eski tribünler bile alkışladı; karakterli duruşun geceye damga vurdu.' } },
        { label: 'Yeni taraftarlara koşup kayarak sevin', desc: 'Yeni kulüpte bağ kurarsın ama eski camiada düşman olursun.', risk: 'med', hint: 'Yeni Taraftar ++ / Tartışma', effect: { fans: 10, morale: 4, trust: 4, log: 'Yeni taraftarın sevgilisi oldun ama eski kulübünün camiasıyla köprüler tamamen atıldı.' } }
      ]
    },
    {
      id: 'dive_dilemma',
      mode: 'player',
      category: 'Fair Play',
      condition: (s) => s.player.pos !== 'GK' && s.player.pos !== 'CB',
      title: 'Ceza Sahasında Temassız Penaltı Kararı',
      text: (s) => `Skor 0-0 iken ceza sahasında dengen bozuldu ve düştün. Hakem tereddütsüz penaltı çaldı ama rakip sana hiç dokunmadı. VAR bu ligde/maçta devrede değil.`,
      choices: [
        { label: 'Hakeme gidip temas olmadığını söyle (Fair-Play)', desc: 'Puan riske girer ama spor ahlakınla gündem olursun.', risk: 'med', hint: 'İtibar +++ / Hoca Riski', effect: { fans: 12, mental: 2, trust: -5, morale: 6, log: 'Hakem kararını iptal etti. Fair-Play ödülüne aday gösterildin, bazı taraftarlar kızsa da saygınlığın zirve yaptı.' } },
        { label: 'Sesini çıkarma, karar hakemin', desc: 'Takım gol şansı yakalar ama görüntülerde yakalanabilirsin.', risk: 'med', hint: 'Puan + / Medya Riski', effect: { form: 4, trust: 5, fans: -5, log: 'Penaltı gol oldu ve puan geldi; ancak televizyon yorumcuları günlerce pozisyonu konuştu.' } }
      ]
    },
    {
      id: 'set_piece_clash',
      mode: 'player',
      category: 'Saha İçi',
      condition: (s) => s.player.pos !== 'GK' && s.player.attrs.setPieces >= 60,
      title: 'Frikikte Top Paylaşımı Gerilimi',
      text: (s) => `Tehlikeli noktadan frikik kazandınız. Takımın kıdemli yıldızı topu aldı ama o açı tam senin ayağına göre.`,
      choices: [
        { label: 'Kararlıca topu iste ve vuruşu sen kullan', desc: 'Gol olursa yeni duran top ustası sensin; kaçarsa tepki büyük.', risk: 'high', hint: 'Duran Top + / Soyunma Odası Riski', gamble: { chance: 0.54, win: { setPieces: 2, form: 9, fans: 10, trust: 6, log: 'Barajın üzerinden 90\'a astın! Artık frikiklerin birinci adayı sensin.' }, lose: { trust: -7, morale: -7, log: 'Topu auta attın; soyunma odasında kıdemli oyuncuyla sert tartıştınız.' } } },
        { label: 'Hiyerarşiye saygı duy, topu ona bırak', desc: 'Takım içi uyumu koru.', risk: 'safe', hint: 'Uyum +', effect: { morale: 4, trust: 3, log: 'Saygılı tavrın soyunma odasındaki olumlu havayı korudu.' } }
      ]
    },
    {
      id: 'gk_mistake_support',
      mode: 'player',
      category: 'Soyunma Odası',
      condition: (s) => true,
      title: 'Takım Arkadaşının Büyük Hatası Sonrası Kriz',
      text: (s) => `Maçın son dakikasında kalecinizin inanılmaz hatasıyla 3 puan uçup gitti. Soyunma odasında bazı oyuncular ona yükleniyor.`,
      choices: [
        { label: 'Araya girip onu savun: "Beraber kazanıp beraber kaybederiz"', desc: 'Soyunma odası liderliğini pekiştir.', risk: 'safe', hint: 'Liderlik ++ / Takım Ruhu +', effect: { mental: 2, morale: 7, trust: 6, log: 'Gerilimi büyümeden söndürdün; takım arkadaşların liderliğine saygı duydu.' } },
        { label: 'Sessiz kal, teknik ekibin müdahalesini bekle', desc: 'Tarafsız kal.', risk: 'safe', hint: 'Nötr', effect: { morale: -2, log: 'Tartışmaya dahil olmadın ama soyunma odasında birkaç gün soğuk rüzgar esti.' } }
      ]
    },
    {
      id: 'cup_miracle',
      mode: 'both',
      category: 'Kupa',
      condition: (s) => s.currentClub.tier >= 2,
      title: 'Ulusal Kupada Dev Rakiple Eşleşme Heyecanı',
      text: (s) => `Kupa kurasında üst ligin devlerinden biriyle eşleştiniz! Televizyon kameraları ve büyük kulüplerin scoutları tribünde olacak.`,
      choices: [
        { label: 'Cesur oyna, kendini vitrine çıkar', desc: 'Scoutların dikkatini çekme şansı yüksek ama farklı yenilgi riski var.', risk: 'med', hint: 'Scout Vitrini ++', gamble: { chance: 0.58, win: { form: 10, fans: 12, reputationBoost: 5, log: 'Dev rakibe karşı harika bir futbol sergiledin; maç sonu scout raporlarında adın en üstteydi!' }, lose: { form: -4, morale: -5, log: 'Üst lig kalitesi ağır bastı ama değerli bir tecrübe kazandın.' } } },
        { label: 'Disiplinli savunma ve garanti oyun oyna', desc: 'Hata yapmadan istikrarlı puan topla.', risk: 'safe', hint: 'Güvenli', effect: { form: 4, trust: 5, mental: 1, log: 'Takım disiplinine sadık kalarak saygın bir mücadele verdiniz.' } }
      ]
    },

    // --- 31-40: HOCA, KADRO & SOYUNMA ODASI ---
    {
      id: 'manager_sacked',
      mode: 'player',
      category: 'Kulüp Depremi',
      condition: (s) => s.currentClub.managerChangedSeason !== s.season,
      title: 'SON DAKİKA: Teknik Direktör Kovuldu!',
      text: (s) => `Üst üste alınan kötü sonuçlar sonrası ${s.currentClub.name} yönetimi ${s.currentClub.manager.name} ile yollarını ayırdı! Yerine sert disipliniyle bilinen yeni bir hoca geldi ve sistemi değiştiriyor.`,
      choices: [
        { label: 'Yeni hocanın odasına gidip sistemine uyum sağlamaya hazır olduğunu söyle', desc: 'İlk izlenim çok önemli; yeni mevki/rol talep edebilir.', risk: 'med', hint: 'Yeni Sistem / Uyum', effect: { triggerManagerChange: true, trust: 6, mental: 1, log: 'Yeni hoca proaktif tavrından etkilendi ancak taktik sistemin değişmesi seni yeni bir mücadeleye sokuyor.' } },
        { label: 'Bekle ve sadece idman performansınla konuş', desc: 'Yeni hoca kendi favori oyuncularını oynatabilir.', risk: 'med', hint: 'Belirsiz Güven', effect: { triggerManagerChange: true, trust: -4, form: 2, log: 'Yeni hoca farklı bir 11 kurgusuyla başladı; formanı yeniden kazanman gerekiyor.' } }
      ]
    },
    {
      id: 'out_of_position',
      mode: 'player',
      category: 'Taktik',
      condition: (s) => s.player.pos !== 'GK',
      title: 'Yeni Dizilişte Yabancı Mevki Krizi',
      text: (s) => `Hoca ${s.currentClub.manager.name} takımın dizilişini değiştirdi ve seni alışık olmadığın bir pozisyonda kullanmayı planlıyor (ör. merkezden kanada veya daha defansif bir role).`,
      choices: [
        { label: 'Görevi kabul et, çok yönlü oyuncu olmaya çalış', desc: 'İlk haftalar verimin düşebilir ama hocanın gözüne girersin.', risk: 'med', hint: 'Güven ++ / Geçici Form -', effect: { trust: 12, passing: 1, form: -3, mental: 1, log: 'Alışık olmadığın rolde zorlandın ama fedakarlığın hocanın çok hoşuna gitti.' } },
        { label: 'Hocayla yüz yüze görüş: "Asıl mevkimde çok daha faydalıyım"', desc: 'İkna edebilirsin ya da yedek kulübesine çekilebilirsin.', risk: 'high', hint: 'İkna / Kulübe Riski', gamble: { chance: 0.48, win: { trust: 5, form: 6, morale: 6, log: 'İstatistiklerle derdini iyi anlattın; hoca sistemde sana uygun alan açtı.' }, lose: { trust: -14, benchPenalty: 1, morale: -8, log: '"Takımın patronu benim" dedi ve seni 1 ay yedek kulübesinde bekletti.' } } }
      ]
    },
    {
      id: 'dressing_room_jealousy',
      mode: 'player',
      category: 'Soyunma Odası',
      condition: (s) => s.player.ovr >= 66 && s.player.salary >= 40000,
      title: 'Soyunma Odasında Kıskançlık ve Maaş Dedikodusu',
      text: (s) => `Yeni sözleşmen ve basındaki övgüler takımdaki bazı eski oyuncuların canını sıkmaya başladı. İdmanlarda sana pas atmaktan kaçınan küçük bir grup oluştu.`,
      choices: [
        { label: 'Kaptan ve o grupla kahve içip buzları erit', desc: 'Alçakgönüllü yaklaşım krizi çözer.', risk: 'safe', hint: 'Uyum ++ / Moral +', effect: { morale: 8, mental: 1, trust: 5, log: 'Açık iletişim işe yaradı; soyunma odasındaki gerginlik tamamen dağıldı.' } },
        { label: 'Umursama, sadece sahadaki istatistiklerinle cevap ver', desc: 'Zorlayıcı ama başaranlar yükselir.', risk: 'med', hint: 'Bireysel Performans', gamble: { chance: 0.58, win: { form: 8, finishing: 1, log: 'Sahada öyle etkili oynadın ki en mesafeli takım arkadaşların bile sana pas atmak zorunda kaldı.' }, lose: { form: -5, morale: -7, log: 'Saha içi kopukluk pas bağlantılarını bozdu, verimin düştü.' } } }
      ]
    },
    {
      id: 'academy_rival',
      mode: 'player',
      category: 'Rekabet',
      condition: (s) => s.player.age >= 21,
      title: 'Altyapıdan Senin Mevkine 18\'lik Cevher Çıktı',
      text: (s) => `Kulübün altyapısından tam senin pozisyonunda oynayan çok hızlı ve aç bir genç A takıma alındı. Taraftar onu şimdiden çok seviyor.`,
      choices: [
        { label: 'Ona ağabeylik yap, bildiklerini paylaş', desc: 'Liderliğin artar, hoca takdir eder ama formanı zorlayabilir.', risk: 'safe', hint: 'Liderlik ++ / Güven +', effect: { mental: 2, trust: 9, morale: 5, log: 'Olgunluğun kulüp içinde büyük saygı uyandırdı; hem kaptanlık adayı oldun hem de tatlı bir rekabet doğdu.' } },
        { label: 'İdmanlarda vitesi artır, aradaki kalite farkını sertçe göster', desc: 'Rekabeti keskinleştir.', risk: 'med', hint: 'Form + / Yorgunluk +', effect: { form: 7, fatigue: 10, trust: 5, log: 'İdman performansınla formanın kolay kolay teslim edilmeyeceğini herkese gösterdin.' } }
      ]
    },
    {
      id: 'captain_armband',
      mode: 'player',
      category: 'Liderlik',
      condition: (s) => s.player.attrs.mental >= 66 && s.player.trust >= 65,
      title: 'Kaptanlık Pazubandı Teklifi',
      text: (s) => `Hoca ${s.currentClub.manager.name} seni odasına çağırdı: "Takımın sahadaki aklı ve sesi sensin. Bu sezon kaptanlık pazubandını takmanı istiyorum."`,
      choices: [
        { label: 'Onurla kabul et', desc: 'Liderlik, taraftar sevgisi ve maaş pazarlığı gücün artar.', risk: 'safe', hint: 'Kaptanlık / Mental ++', effect: { isCaptain: true, mental: 3, fans: 12, trust: 10, morale: 10, log: 'Kaptanlık pazubandını koluna taktın! Artık kulübün sembol isimlerinden birisin.' } },
        { label: 'Şimdilik sadece oyunuma odaklanmak istiyorum', desc: 'Sorumluluk baskısından uzak dur.', risk: 'safe', hint: 'Düşük Baskı', effect: { trust: -3, fatigue: -5, log: 'Kibar bir şekilde geri çevirdin; üzerindeki baskı azaldı.' } }
      ]
    },
    {
      id: 'fans_whistle',
      mode: 'player',
      category: 'Tribün',
      condition: (s) => s.player.form <= 58 || s.player.fans <= 52,
      title: 'Kendi Tribünlerinden Islık Sesleri',
      text: (s) => `İç sahada üst üste iki pas hatası yapınca kendi tribünlerinden sert ıslıklar yükseldi. Oyundan çıkarken başın önde yürüyorsun.`,
      choices: [
        { label: 'Tribünleri alkışlayıp özür işareti yap, başını dik tut', desc: 'Krizi olgunlukla yumuşat.', risk: 'safe', hint: 'Taraftar Onarımı / Mental +', effect: { fans: 10, mental: 2, morale: 4, log: 'Olgun tepkin bir sonraki maçta alkışa dönüştü.' } },
        { label: 'Tepki gösterip el kol hareketi yap', desc: 'Öfkeni boşalt ama ipler tamamen kopabilir.', risk: 'high', hint: 'Taraftar Krizi', effect: { fans: -20, trust: -10, morale: -8, log: 'Tribünlerle bağın ciddi biçimde koptu; yönetim seni satış listesine koymayı tartışıyor.' } }
      ]
    },
    {
      id: 'leak_temptation',
      mode: 'player',
      category: 'Medya',
      condition: (s) => s.player.trust <= 50,
      title: 'Gazeteciden Gizli Teklif: "İçeriden Bilgi Ver, Seni Övelim"',
      text: (s) => `Kulübü takip eden popüler bir muhabir mesaj attı: "Hoca seni haksız yere kesiyor. Soyunma odası detaylarını paylaş, köşemde seni ilk 11 için destekleyeyim."`,
      choices: [
        { label: 'Anında reddet ve numarayı engelle', desc: 'Dürüstlük ve kulüp etiği.', risk: 'safe', hint: 'Profesyonellik ++', effect: { mental: 2, trust: 6, log: 'Köstebek olmayı reddettin; temiz karakterin uzun vadede seni korudu.' } },
        { label: 'Anonim birkaç bilgi sızdır', desc: 'Medya baskısı işine yarayabilir ama yakalanırsan kariyer lekesi.', risk: 'high', hint: 'Çok Yüksek Risk', gamble: { chance: 0.35, win: { fans: 8, trust: 4, log: 'Medya baskısı işe yaradı, hoca sana şans vermek zorunda kaldı.' }, lose: { trust: -28, fans: -15, morale: -12, benchPenalty: 1, log: 'Sızıntının kaynağı ortaya çıktı! Soyunma odasında tamamen dışlandın.' } } }
      ]
    },

    // --- 41-50: MEDYA, MAGAZİN, DİL & SAHA DIŞI ---
    {
      id: 'media_lynch',
      mode: 'both',
      category: 'Medya',
      condition: (s) => true,
      title: 'Spor Programlarında Acımasız Eleştiri Yağmuru',
      text: (s) => `Akşamki spor programında eski bir futbolcu seni hedef aldı: "Bu seviyeyi kaldıramıyor, abartılmış bir isim." Klip saatler içinde yüz binlerce kez izlendi.`,
      choices: [
        { label: 'Hiç cevap verme, sosyal medyayı 2 hafta kapat', desc: 'Zihnini koru, cevabı sahada ver.', risk: 'safe', hint: 'Mental ++ / Odak', effect: { mental: 2, form: 5, morale: 3, log: 'Gürültüyü tamamen kapattın; iki hafta sonra sahadaki oyunla herkesi susturdun.' } },
        { label: 'Sosyal medyadan iğneleyici yanıt ver', desc: 'Viral olabilir ama polemik büyür.', risk: 'high', hint: 'Polemik Riski', gamble: { chance: 0.42, win: { fans: 10, morale: 6, log: 'Esprili cevabın taraftarın çok hoşuna gitti!' }, lose: { fans: -8, trust: -6, form: -5, log: 'Gereksiz tartışma haftalarca uzadı ve odağını dağıttı.' } } }
      ]
    },
    {
      id: 'nightlife_trap',
      mode: 'player',
      category: 'Magazin',
      condition: (s) => s.player.age <= 28,
      title: 'Maç Haftası Gece Kulübü Daveti',
      text: (s) => `Yakın arkadaşların şehre geldi ve perşembe gecesi lüks bir mekanda doğum günü kutlaması yapıyor. Magazin muhabirlerinin o semtte gezdiği biliniyor.`,
      choices: [
        { label: 'Sadece akşam yemeğine uğra, 22:00\'de evde ol', desc: 'Dengeli ve akıllı tercih.', risk: 'safe', hint: 'Moral + / Risksiz', effect: { morale: 5, mental: 1, log: 'Arkadaşlarını kırmadın ama profesyonel çizgini de korudun.' } },
        { label: 'Sabaha kadar eğlen, stres at', desc: 'Kafan dağılır ama yakalanırsan büyük skandal.', risk: 'high', hint: 'Skandal Riski', gamble: { chance: 0.40, win: { morale: 10, fatigue: 8, log: 'Kimse fark etmedi, güzel stres attın.' }, lose: { trust: -18, fans: -14, cash: -5000, form: -7, log: 'Kapıda flaşlar patladı! Yönetim ağır para cezası kesip seni 2 hafta kadro dışı bıraktı.' } } }
      ]
    },
    {
      id: 'match_fixing_approach',
      mode: 'both',
      category: 'Etik & Kriz',
      condition: (s) => s.currentClub.tier >= 2,
      title: 'Karanlık Bir Mesaj: Şike / Bahis İması!',
      text: (s) => `Tanımadığın bir numaradan şifreli bir teklif geldi: "Hafta sonu maçta bir sarı kart gör veya maçı yavaşlat, kripto hesabına €45.000 anında yatsın."`,
      choices: [
        { label: 'Ekran görüntüsü alıp anında kulüp hukuk birimine ve federasyona ihbar et', desc: 'Kariyerini ve futbolun temizliğini koru.', risk: 'safe', hint: 'Dürüstlük +++ / Saygınlık', effect: { mental: 3, trust: 12, fans: 10, morale: 6, log: 'Temiz futbol adına örnek bir duruş sergiledin; federasyon seni gizlilik içinde takdir etti.' } },
        { label: 'Engelle ve kimseye söyleme', desc: 'Bulaşma ama soruşturma açılırsa bildirmemek sorun olabilir.', risk: 'med', hint: 'Orta Risk', effect: { mental: 1, morale: -2, log: 'Numarayı anında engelledin ve tamamen işine odaklandın.' } }
      ]
    },
    {
      id: 'language_gaffe',
      mode: 'both',
      category: 'Yurt Dışı',
      condition: (s) => {
        const clubLang = COUNTRIES[s.currentClub.country].lang;
        return (s.languages[clubLang] || 0) <= 1;
      },
      title: 'Yabancı Ülkede Dil Bariyeri ve Basın Krizi',
      text: (s) => `${COUNTRIES[s.currentClub.country].name} basınına verdiğin kısa röportajda tercüman sözlerini yanlış aktardı; yerel gazeteler kulübü küçümsediğini yazıyor!`,
      choices: [
        { label: 'Kulüp iletişim birimiyle yerel dilde yazılı özür/düzeltme yayınla', desc: 'Krizi söndür ve dil kursuna ağırlık ver.', risk: 'safe', hint: 'Kriz Çözümü', effect: { fans: 4, trust: 4, morale: -2, log: 'Hızlı düzeltme sonrası yanlış anlaşılma kapandı; dil öğrenmenin önemi bir kez daha ortaya çıktı.' } },
        { label: 'Kendi dilinde video çekip durumu samimiyetle anlat', desc: 'Samimi yaklaşım ama bazıları hala dil bilmemeni eleştirebilir.', risk: 'med', hint: 'Samimiyet', effect: { fans: 6, morale: 4, log: 'Samimiyetin çoğu taraftarı yumuşattı.' } }
      ]
    },
    {
      id: 'tax_audit',
      mode: 'both',
      category: 'Finans',
      condition: (s) => s.finance.cash >= 120000,
      title: 'Vergi ve Muhasebe Danışmanı Uyarısı',
      text: (s) => `Gelirlerin büyüdükçe vergi beyanları karmaşıklaştı. Eski muhasebecin imaj hakları kaleminde eksik bildirim yapmış; maliye inceleme başlatabilir.`,
      choices: [
        { label: 'Kurumsal vergi avukatı tutup tüm açığı yasal olarak kapat', desc: 'Mevcut nakdin %6\'sı gider ama ileride dev ceza ve hapis riski biter.', risk: 'safe', hint: '-%6 Nakit / Tam Güvenlik', effect: { cashPctPenalty: 0.06, mental: 1, log: 'Tüm kayıtlarını tertemiz hale getirdin; artık kafan tamamen rahat.' } },
        { label: 'Riski göze al, inceleme gelmez diye bekle', desc: 'Şimdilik para çıkmaz ama yakalanırsan çok ağır ceza.', risk: 'high', hint: 'Ağır Ceza Riski', gamble: { chance: 0.55, win: { morale: 2, log: 'Bu yıl inceleme çıkmadı, şimdilik masraftan kurtuldun.' }, lose: { cashPctPenalty: 0.18, fans: -8, morale: -10, log: 'Maliye kapıyı çaldı! Ağır vergi cezası ve faiz ödemek zorunda kaldın.' } } }
      ]
    },
    {
      id: 'charity_visit',
      mode: 'both',
      category: 'Toplum',
      condition: (s) => true,
      title: 'Çocuk Hastanesi ve Amatör Kulüp Ziyareti',
      text: (s) => `Şehirdeki bir çocuk hastanesi ve malzeme sıkıntısı çeken yerel bir amatör kulüp senden destek ve ziyaret bekliyor.`,
      choices: [
        { label: 'Malzeme desteği al (€4.000) ve tam gün ziyaret et', desc: 'Büyük gönül kazanımı ve pozitif enerji.', risk: 'safe', hint: '-€4.000 / Taraftar ++', minCash: 4000, effect: { cash: -4000, fans: 14, morale: 10, mental: 1, log: 'Çocukların yüzündeki gülümseme sana sezonun en güzel motivasyonunu verdi.' } },
        { label: 'İmzalı forma gönder ve kısa ziyaret yap', desc: 'Masrafsız ve sıcak jest.', risk: 'safe', hint: 'Taraftar + / Moral +', effect: { fans: 6, morale: 5, log: 'Küçük ama anlamlı jestin şehirde güzel karşılandı.' } }
      ]
    },
    {
      id: 'fake_transfer_rumor',
      mode: 'player',
      category: 'Medya',
      condition: (s) => s.player.ovr >= 67,
      title: 'Sahte Transfer Haberi Krizi',
      text: (s) => `Büyük bir spor sitesi senin ezeli rakiple gizlice anlaştığını iddia etti! Telefonun susmuyor, taraftarlar sosyal medyada öfkeli.`,
      choices: [
        { label: 'Anında kesin bir dille yalanla ve kulübüne bağlılığını vurgula', desc: 'Taraftar gönlünü kazanırsın.', risk: 'safe', hint: 'Taraftar ++ / Güven +', effect: { fans: 10, trust: 8, log: 'Net açıklaman taraftarı rahatlattı, kulüp de paylaşımını alıntıladı.' } },
        { label: 'Sessiz kal, sözleşme pazarlığı için elin güçlensin', desc: 'Maaş kozu olabilir ama taraftar tepki gösterebilir.', risk: 'med', hint: 'Pazarlık Kozu / Taraftar -', effect: { fans: -8, trust: -4, morale: 2, log: 'Sessizliğin yeni kontrat masasında yönetimin elini biraz sıkıştırdı ama tribünler soğudu.' } }
      ]
    },
    {
      id: 'boot_sponsor',
      mode: 'player',
      category: 'Sponsorluk',
      condition: (s) => s.player.ovr >= 72,
      title: 'Global Krampon Markasından Sponsorluk Teklifi',
      text: (s) => `Dünya çapında bir spor giyim markası 2 yıllık krampon ve imaj sözleşmesi önerdi. Yıllık ekstra gelir ve prestij vadediyorlar.`,
      choices: [
        { label: 'Anlaşmayı imzala', desc: 'Önemli ek nakit ve global görünürlük.', risk: 'safe', hint: 'Yüksek Ek Gelir +', effect: { sponsorBonus: true, morale: 6, fans: 6, log: 'Global krampon anlaşması imzalandı; imza bedeli hesabına yattı!' } },
        { label: 'Daha yüksek rakam için tok satıcı oyna', desc: 'İki katını koparabilir ya da teklifi kaçırabilirsin.', risk: 'high', hint: 'Pazarlık Riski', gamble: { chance: 0.45, win: { sponsorBonusDouble: true, morale: 10, log: 'Marka geri adım attı ve teklifi neredeyse ikiye katladı!' }, lose: { morale: -4, log: 'Marka başka bir genç yıldızla anlaştı; fırsat kaçtı.' } } }
      ]
    },
    {
      id: 'agent_intrigue',
      mode: 'player',
      category: 'Menajer',
      condition: (s) => s.life.agentId !== 'none',
      title: 'Menajerinden Agresif Transfer Hamlesi Önerisi',
      text: (s) => `Menajerin aradı: "Sana daha iyi maaşlı bir kulüp bulabilirim ama önce idmanlarda isteksiz görünüp kulübü satışa zorlaman lazım."`,
      choices: [
        { label: 'Kesinlikle reddet: "Kariyerimi böyle kirletmem"', desc: 'Dürüst profesyonellik.', risk: 'safe', hint: 'Mental + / Güven +', effect: { mental: 2, trust: 7, log: 'Menajerine sınırını net biçimde çizdin.' } },
        { label: 'Menajerin planına uy, ayrılmak istediğini yönetime bildir', desc: 'Transfer teklifi olasılığı artar ama mevcut kulüpte ipler gerilir.', risk: 'med', hint: 'Transfer Şansı + / Güven --', effect: { trust: -15, fans: -10, transferDemand: true, log: 'Yönetime ayrılık isteğini ilettin; piyasada adın dolaşmaya başladı ama tribünler tepkili.' } }
      ]
    },
    {
      id: 'social_media_slip',
      mode: 'both',
      category: 'Sosyal Medya',
      condition: (s) => true,
      title: 'Yanlış Beğeni Krizi',
      text: (s) => `Gece telefonunda gezinirken mevcut kulübünün yönetimini sertçe eleştiren bir gönderiyi yanlışlıkla beğendin. Dakikalar içinde ekran görüntüleri yayıldı!`,
      choices: [
        { label: 'Dürüstçe yanlışlıkla olduğunu açıkla ve özür dile', desc: 'Kısa sürede unutulur.', risk: 'safe', hint: 'Hızlı Kapanış', effect: { trust: -3, morale: -1, log: 'Dürüst açıklaman sonrası olay büyümeden kapandı.' } },
        { label: '"Hesabım hacklendi" bahanesine sığın', desc: 'Kimse kolay kolay inanmaz, alay konusu olabilirsin.', risk: 'high', hint: 'Alay Riski', gamble: { chance: 0.25, win: { trust: 0, log: 'Şaşırtıcı şekilde olay üstünde durulmadan kapandı.' }, lose: { fans: -9, trust: -8, morale: -5, log: 'Sosyal medyada haftalarca espri malzemesi oldun.' } } }
      ]
    },

    // --- 51-64: TEKNİK DİREKTÖR MODUNA ÖZEL OLAYLAR ---
    {
      id: 'mgr_star_revolt',
      mode: 'manager',
      category: 'Soyunma Odası',
      condition: (s) => s.mode === 'manager',
      title: 'Yıldız Oyuncudan Soyunma Odasında İsyan!',
      text: (s) => `Takımın en yüksek maaşlı oyuncularından biri geçen hafta oyundan erken alınmasına ateş püskürdü ve idmanda senin taktiğini açıktan eleştirdi.`,
      choices: [
        { label: 'Otoriteni koy: 2 hafta kadro dışı ve para cezası', desc: 'Disiplin tesis edilir ama kısa vadede takım gücü düşer.', risk: 'med', hint: 'Disiplin ++ / Güç -', effect: { mgrMan: 2, morale: -4, trust: 8, teamForm: -3, log: 'Sert kararın soyunma odasında patronun kim olduğunu netleştirdi.' } },
        { label: 'Odada birebir görüşüp rolünü yeniden tanımla', desc: 'Adam Yönetimi yüksekse oyuncuyu kazanırsın.', risk: 'med', hint: 'Adam Yönetimi Testi', gamble: { useStat: 'manManagement', win: { morale: 10, teamForm: 6, mgrMan: 1, log: 'Ustaca bir görüşmeyle yıldız oyuncunun egosunu takım lehine çevirdin!' }, lose: { morale: -8, trust: -6, log: 'Taviz verdiğin algısı oluştu; soyunma odasında otoriten biraz sarsıldı.' } } },
        { label: 'Görmezden gel, gol atmaya devam etsin', desc: 'Kısa vadede skor ama uzun vadede disiplin erozyonu.', risk: 'high', hint: 'Disiplin Kaybı', effect: { morale: -7, trust: -5, teamForm: 2, log: 'Yıldız oyuncu sahada kaldı ama diğer oyuncular çifte standarttan şikayetçi.' } }
      ]
    },
    {
      id: 'mgr_president_meddle',
      mode: 'manager',
      category: 'Yönetim',
      condition: (s) => s.mode === 'manager',
      title: 'Başkandan Kadroya Müdahale: "Yeni Transferi İlk 11 Oynat!"',
      text: (s) => `${s.currentClub.name} başkanı aradı: "Çok para ödediğimiz yeni transferi neden yedek bırakıyorsun? Pazar günü sahada görmek istiyorum."`,
      choices: [
        { label: 'Kırmızı çizgini çek: "Kadro tamamen benim sorumluluğumdur"', desc: 'Soyunma odası saygısı tavan yapar ama başkanla gerilim.', risk: 'med', hint: 'Saygınlık ++ / Başkan -', effect: { trust: -10, morale: 10, mgrMedia: 1, mgrMan: 1, log: 'Başkan bozuldu ama oyuncular arkanda duvar gibi durdu.' } },
        { label: 'Başkanı kırma, oyuncuya 11\'de şans ver', desc: 'Yönetim memnun olur ama formsuz oyuncu puan kaybettirebilir.', risk: 'med', hint: 'Başkan + / Saha Riski', gamble: { chance: 0.48, win: { trust: 10, teamForm: 4, log: 'Şanslıydın, oyuncu gol atarak hem seni hem başkanı rahatlattı.' }, lose: { trust: 4, morale: -8, teamForm: -6, log: 'Oyuncu döküldü, puan kaybı geldi ve soyunma odası adaletini sorguladı.' } } }
      ]
    },
    {
      id: 'mgr_bargain_gem',
      mode: 'manager',
      category: 'Scout',
      condition: (s) => s.mode === 'manager',
      title: 'Baş Scout\'tan Sürpriz Rapor: Sakatlıktan Dönen Ucuz Cevher',
      text: (s) => `Scout şefin heyecanla geldi: "Normalde bütçemizin 3 katı değerinde olan 24 yaşında teknik bir oyuncu ağır sakatlıktan yeni çıktı. Çok ucuza alabiliriz ama riskli."`,
      choices: [
        { label: 'Detaylı sağlık kontrolü yaptırıp makul bedelle kadroya kat', desc: 'Tutarsa ligin en iyi transferi, tutmazsa bütçe yanar.', risk: 'high', hint: 'Yüksek Ödül / Risk', gamble: { chance: 0.56, win: { addBargainStar: true, mgrNeg: 2, fans: 10, log: 'Sağlık testinden geçti ve sezonun en büyük transfer vurgunu oldu! Kadroya +4 OVR değerinde yıldız katıldı.' }, lose: { clubBudgetCut: 0.15, trust: -7, log: 'İkinci ay sakatlığı nüksetti; basın transfer politikasını eleştirdi.' } } },
        { label: 'Riske girme, sağlıklı ve garanti profillere yönel', desc: 'Bütçeni koru.', risk: 'safe', hint: 'Güvenli', effect: { trust: 3, log: 'Temkinli davrandın ve transfer bütçeni riske atmadın.' } }
      ]
    },
    {
      id: 'mgr_camp_fight',
      mode: 'manager',
      category: 'Disiplin',
      condition: (s) => s.mode === 'manager',
      title: 'Antrenman Kampında İki Oyuncu Yumruklaştı!',
      text: (s) => `Sert bir çift kale maçta iki as oyuncun birbirine girdi; araya girenler zor ayırdı. Basın mensupları tel örgülerin arkasından fotoğraf çekmiş olabilir.`,
      choices: [
        { label: 'İkisini de birlikte akşam yemeği servisi yapmaya ve özür dilemeye zorla', desc: 'Yaratıcı ve yapıcı kriz yönetimi.', risk: 'safe', hint: 'Takım Ruhu + / Adam Yönetimi +', effect: { morale: 7, mgrMan: 2, teamForm: 3, log: 'Krizi mizah ve disiplin dengesiyle çözdün; takım daha sıkı kenetlendi.' } },
        { label: 'İkisini de kadro dışı bırak ve basına sert açıklama yap', desc: 'Katı disiplin ama kadro zayıflar.', risk: 'med', hint: 'Disiplin / Kadro Kaybı', effect: { trust: 5, teamForm: -5, morale: -3, log: 'Kimse bir daha çizgiyi aşamadı ama iki kritik maçta eksikliklerini hissettin.' } }
      ]
    },
    {
      id: 'mgr_wonderkid',
      mode: 'manager',
      category: 'Altyapı',
      condition: (s) => s.mode === 'manager',
      title: 'Altyapıdan 17 Yaşında Müthiş Bir Yetenek Çıktı',
      text: (s) => `U19 hocası seni yan sahaya çağırdı: 17 yaşında korkusuz bir genç topa dokunduğu an fark yaratıyor. A takıma alıp süre verme şansın var.`,
      choices: [
        { label: 'Doğrudan A takım kadrosuna al ve rotasyonda süre ver', desc: 'Genç yıldız kadrona katılır, taraftar heyecanlanır!', risk: 'safe', hint: 'Wonderkid Kadroya +', effect: { addAcademyWonderkid: true, mgrYouth: 2, fans: 10, morale: 6, log: '17 yaşındaki altyapı cevherini A takıma çıkardın; kulüp geleceğine büyük yatırım!' } },
        { label: 'Bir yıl daha U19\'da fiziksel olarak pişsin', desc: 'Risk alma ama büyük kulüpler kapabilir.', risk: 'med', hint: 'Temkinli', effect: { mgrYouth: 1, log: 'Acele etmedin, fiziksel gelişimini takip etmeye karar verdin.' } }
      ]
    },
    {
      id: 'mgr_fan_protest',
      mode: 'manager',
      category: 'Taraftar',
      condition: (s) => s.mode === 'manager',
      title: 'Taraftar Grupları Tesis Önünde Toplandı',
      text: (s) => `Son haftalardaki dalgalı performans sonrası taraftar liderleri tesis kapısında yönetimle ve seninle görüşmek istiyor.`,
      choices: [
        { label: 'Dışarı çık, gözlerinin içine bakarak planını ve sabır ihtiyacını anlat', desc: 'Cesur hamle; medya ve taraftar yönetimine bağlı.', risk: 'med', hint: 'Medya Testi', gamble: { useStat: 'media', win: { fans: 15, trust: 8, morale: 6, mgrMedia: 2, log: 'Samimi ve dik duruşun taraftarları ikna etti; alkışlarla ayrıldılar!' }, lose: { fans: -10, trust: -6, log: 'Gerilim büyüdü; güvenlik araya girmek zorunda kaldı.' } } },
        { label: 'İçeride kal, kulüp resmi bildirisi yayınlasın', desc: 'Güvenli ama soğuk algılanabilir.', risk: 'safe', hint: 'Güvenli / Taraftar -', effect: { fans: -4, trust: 2, log: 'Tansiyon yükselmedi ancak taraftarla arandaki mesafe arttı.' } }
      ]
    },
    {
      id: 'mgr_press_clash',
      mode: 'manager',
      category: 'Medya',
      condition: (s) => s.mode === 'manager',
      title: 'Rakip Teknik Direktörden Sana Sert Gönderme',
      text: (s) => `Hafta sonu oynayacağınız rakibin hocası basın toplantısında: "Sadece savunma yapıp şansla puan topluyorlar, modern futboldan uzaklar" dedi.`,
      choices: [
        { label: 'Zekice ve sert bir espriyle karşılık ver, baskıyı oyuncularından al', desc: 'Jose Mourinho tarzı akıl oyunları.', risk: 'med', hint: 'Akıl Oyunu', gamble: { useStat: 'media', win: { morale: 9, fans: 12, teamForm: 5, mgrMedia: 2, log: 'Manşetleri tamamen kendi üzerine çektin, takımın sıfır baskıyla sahaya çıkıp kazandı!' }, lose: { fans: -5, teamForm: -3, log: 'Söz düellosu büyüdü ve hakem baskısı aleyhinize döndü.' } } },
        { label: '"Cevabımızı 90 dakika sahada vereceğiz" deyip geç', desc: 'Klasik ve risk almayan duruş.', risk: 'safe', hint: 'Profesyonel', effect: { trust: 4, morale: 3, log: 'Gereksiz polemiğe girmeden odağı maça çektin.' } }
      ]
    },
    {
      id: 'mgr_budget_cut',
      mode: 'manager',
      category: 'Finans',
      condition: (s) => s.mode === 'manager' && s.currentClub.finance <= 3,
      title: 'Yönetimden Beklenmedik Bütçe Kesintisi',
      text: (s) => `Yayın gelirlerindeki düşüş nedeniyle kulüp yönetimi transfer bütçesini %20 daraltmak zorunda kaldığını bildirdi.`,
      choices: [
        { label: 'Altyapı ve serbest oyunculara yönelerek çözümü sahada üret', desc: 'Yönetimin takdirini kazanırsın.', risk: 'safe', hint: 'Yönetim Güveni ++ / Bütçe -', effect: { clubBudgetCut: 0.20, trust: 10, mgrYouth: 1, log: 'Kısıtlı imkanlarla çözüm ürettin; yönetim sana olan inancını yineledi.' } },
        { label: 'Kendi şahsi servetinden takıma başarı primi sözü ver (€35.000)', desc: 'Oyuncuları müthiş ateşler!', risk: 'safe', hint: '-€35.000 Şahsi / Moral +++', minCash: 35000, effect: { cash: -35000, clubBudgetCut: 0.10, morale: 14, teamForm: 7, fans: 10, log: 'Kendi cebinden prim sözü vermen takımı uçurdu; oyuncular senin için savaşmaya hazır!' } }
      ]
    },
    {
      id: 'mgr_fatigue_alarm',
      mode: 'manager',
      category: 'Sağlık',
      condition: (s) => s.mode === 'manager',
      title: 'Sağlık Ekibinden Kırmızı Alarm: Yoğun Fikstür Yorgunluğu',
      text: (s) => `Atletik performans koçu uyarıyor: "Son 3 haftadaki yoğun tempo yüzünden 4 as oyuncunun kas yorgunluğu kritik eşikte."`,
      choices: [
        { label: 'Hafta içi maçında geniş rotasyon yap, gençlere şans ver', desc: 'Kısa vadede puan riski ama sakatlık krizini önlersin.', risk: 'med', hint: 'Sağlık ++ / Gençler +', effect: { mgrYouth: 1, morale: 6, teamForm: 2, log: 'Akıllı rotasyon sayesinde sakatlık dalgasını atlattın ve yedek kulübesi mutlu oldu.' } },
        { label: 'İdeal 11\'den şaşma, puan kaybına tahammül yok', desc: 'Puan şansı yüksek ama kilit oyuncun sakatlanabilir.', risk: 'high', hint: 'Sakatlık Riski', gamble: { chance: 0.50, win: { teamForm: 7, trust: 5, log: 'As kadro kritik maçı kopardı ve şans eseri kimse sakatlanmadı!' }, lose: { teamForm: -7, morale: -7, log: 'İki kilit oyuncun adale sakatlığı yaşadı; sonraki aylar çok zor geçti.' } } }
      ]
    },
    {
      id: 'mgr_assistant_poach',
      mode: 'manager',
      category: 'Ekip',
      condition: (s) => s.mode === 'manager',
      title: 'Yardımcı Antrenörüne Rakip Kulüpten Teklif',
      text: (s) => `Taktik kurguda en güvendiğin yardımcı antrenörüne başka bir kulüpten 1. adamlık teklifi geldi.`,
      choices: [
        { label: 'Önünü aç ve tebrik et, yerine genç bir analist getir', desc: 'Kısa süre alışma dönemi ama futbolda güçlü dostluk ağı.', risk: 'safe', hint: 'Taktik + / İtibar +', effect: { mgrTactics: 1, mgrMan: 1, morale: 4, log: 'Vefalı tavrın futbol camiasında takdir topladı; yeni analistin taze fikirler getirdi.' } },
        { label: 'Yönetimden maaş zammı isteyip takımda tutmaya çalış', desc: 'Ekibini koruma çabası.', risk: 'med', hint: 'İstikrar', effect: { trust: -3, teamForm: 4, log: 'Zamlı yeni sözleşmeyle ekibini bir sezon daha bir arada tutmayı başardın.' } }
      ]
    },
    {
      id: 'mgr_tactical_breakthrough',
      mode: 'manager',
      category: 'Taktik',
      condition: (s) => s.mode === 'manager',
      title: 'Gece Yarısı Taktik İlhamı: Duran Top Organizasyonu',
      text: (s) => `Rakip analizlerini izlerken korner ve taç atışlarında uygulayabileceğin yenilikçi bir bloklama seti tasarladın. Takıma bunu öğretmek ekstra idman gerektiriyor.`,
      choices: [
        { label: 'Hafta boyu gizli duran top çalışması yaptır', desc: 'Gol yollarında büyük silah olabilir.', risk: 'safe', hint: 'Taktik ++ / Gol +', effect: { mgrTactics: 2, teamForm: 6, log: 'Yeni duran top setlerinizden üst üste goller geldi; rakipler çözüm bulamıyor!' } },
        { label: 'Mevcut akıcı oyun planını bozma', desc: 'Güvenli istikrar.', risk: 'safe', hint: 'Dengeli', effect: { morale: 2, log: 'Takımın alışık olduğu düzeni koruyarak risk almadın.' } }
      ]
    },
    {
      id: 'mgr_clique_war',
      mode: 'manager',
      category: 'Soyunma Odası',
      condition: (s) => s.mode === 'manager',
      title: 'Soyunma Odasında Yerli – Yabancı Gruplaşması',
      text: (s) => `Takım otobüsünde ve yemekhanede yerli oyuncularla yabancı oyuncular tamamen ayrı masalara oturmaya başladı. Saha içi yardımlaşma azalıyor.`,
      choices: [
        { label: 'Karma masa kuralı ve takım içi kaynaşma kampı düzenle', desc: 'Birliği yeniden sağla.', risk: 'safe', hint: 'Moral ++ / Adam Yönetimi +', effect: { morale: 9, mgrMan: 2, teamForm: 4, log: 'Ortak aktiviteler buzları eritti; saha içi yardımlaşma yeniden zirveye çıktı.' } },
        { label: 'Kaptanlara sorumluluk verip sorunu kendi aralarında çözmelerini iste', desc: 'Liderleri sınayan yaklaşım.', risk: 'med', hint: 'Karışık Sonuç', gamble: { chance: 0.55, win: { morale: 7, trust: 4, log: 'Kaptanlar olgunlukla olayı çözdü.' }, lose: { morale: -6, teamForm: -4, log: 'Kaptanlar da taraf tutunca gerginlik birkaç hafta daha sürdü.' } } }
      ]
    },
    {
      id: 'mgr_captain_contract',
      mode: 'manager',
      category: 'Kadro',
      condition: (s) => s.mode === 'manager',
      title: 'Kulüp Kaptanının Sözleşme Resti',
      text: (s) => `32 yaşındaki kulüp kaptanı 3 yıllık yüksek zamlı kontrat istiyor, aksi halde sezon sonu bedelsiz ayrılacağını söylüyor. Yönetim kararsız, senin fikrini soruyor.`,
      choices: [
        { label: '1+1 yıllık performansa dayalı sözleşme öner', desc: 'Hem kulübü hem kaptanı koruyan rasyonel çözüm.', risk: 'safe', hint: 'Pazarlık + / Denge', effect: { mgrNeg: 2, trust: 6, morale: 4, log: 'Performansa dayalı 1+1 teklif iki tarafı da masada buluşturdu.' } },
        { label: 'Yönetime baskı yap, istediği 3 yıllık sözleşmeyi verdir', desc: 'Soyunma odası sana tapar ama kulüp bütçesi yorulur.', risk: 'med', hint: 'Moral +++ / Bütçe -', effect: { morale: 12, clubBudgetCut: 0.12, trust: -4, log: 'Kaptan takımda kaldı ve soyunma odasında en büyük destekçin oldu.' } }
      ]
    },
    {
      id: 'mgr_youth_quota',
      mode: 'manager',
      category: 'Kural',
      condition: (s) => s.mode === 'manager',
      title: 'Federasyonun Yerli / Altyapı Kota Baskısı',
      text: (s) => `Federasyon bu sezon belirli yaş altı oyunculara süre veren kulüplere ciddi teşvik primi dağıtacağını açıkladı.`,
      choices: [
        { label: 'Gençlere düzenli süre ver ve teşvik primini kulübe kazandır', desc: 'Kulüp bütçesine ekstra kaynak ve genç gelişimi.', risk: 'safe', hint: 'Bütçe + / Genç Gelişimi +', effect: { clubBudgetAdd: 180000, mgrYouth: 2, trust: 8, log: 'Gençlere güvenin hem kulüp kasasına €180.000 teşvik getirdi hem de geleceğin iskeletini kurdu.' } },
        { label: 'Teşviki boş ver, sadece en hazır tecrübeli oyuncularla oyna', desc: 'Anlık sonuç odaklı.', risk: 'safe', hint: 'Kısa Vadeli Güç', effect: { teamForm: 3, log: 'Tecrübeli 11 ile puan toplamaya odaklandın.' } }
      ]
    }
  ];

  // Add 10 more rich varied events programmatically for 52+ -> 62+ total variety!
  const EXTRA_EVENTS = [
    {
      id: 'rain_tactics',
      mode: 'player',
      category: 'Saha İçi',
      condition: (s) => s.player.pos !== 'GK',
      title: 'Sağanak Yağmurda Uzaktan Şut Fırsatı',
      text: (s) => `Şiddetli yağmurda top zeminde sekiyor, rakip kaleci topu tutmakta zorlanıyor. 25 metreden önün açıldı ama kanatta boş bir takım arkadaşın da bekliyor.`,
      choices: [
        { label: 'Zeminden sektirerek sert bir şut çıkar', desc: 'Sürpriz gol şansı yüksek!', risk: 'med', hint: 'Bitiricilik / Gol Şansı', gamble: { chance: 0.56, win: { finishing: 1, form: 8, fans: 8, log: 'Top zeminde hızlanıp kalecinin koltuk altından ağlara gitti! Müthiş gol!' }, lose: { form: -2, trust: -2, log: 'Top tribünlere gitti; boştaki arkadaşın ellerini iki yana açtı.' } } },
        { label: 'Kanattaki boş arkadaşına yerden temiz pas bırak', desc: 'Takım oyunu ve garanti asist ihtimali.', risk: 'safe', hint: 'Pas + / Güven +', effect: { passing: 1, form: 5, trust: 5, log: 'Akıl dolu pasın golle sonuçlandı; hocan takım oyununu alkışladı.' } }
      ]
    },
    {
      id: 'winter_flu',
      mode: 'player',
      category: 'Sağlık',
      condition: (s) => s.phase === 'winter' || s.phase === 'first_half',
      title: 'Takımda Ağır Grip Salgını',
      text: (s) => `Kış deplasmanı öncesi soyunma odasında 5 oyuncu yüksek ateşle yatağa düştü. Sen de hafif kırgınlık hissediyorsun.`,
      choices: [
        { label: 'Serum ve dinlenmeyle 1 maçı pas geç', desc: 'Hızlı toparlan, formunu koru.', risk: 'safe', hint: 'Güvenli İyileşme', effect: { fatigue: -8, morale: 2, log: 'İki gün tam dinlenmeyle salgını hafif atlattın.' } },
        { label: 'Ateş düşürücüyle kadroya gir, eksik takıma yardım et', desc: 'Büyük fedakarlık ama bağışıklık çökebilir.', risk: 'high', hint: 'Güven ++ / Yorgunluk Riski', gamble: { chance: 0.52, win: { trust: 11, fans: 8, form: 5, fatigue: 10, log: 'Hasta halinle sahada devleştin; taraftar fedakarlığını unutmadı.' }, lose: { injury: 'minor', fatigue: 16, log: 'Maç sonrası bronşite çevirdi ve 2 hafta tamamen yatmak zorunda kaldın.' } } }
      ]
    },
    {
      id: 'youth_fan_letter',
      mode: 'player',
      category: 'Hayat',
      condition: (s) => s.player.ovr >= 63,
      title: 'Altyapıdan Küçük Bir Hayranın Mektubu',
      text: (s) => `Tesis kapısında bekleyen 11 yaşında bir çocuk sana el yazısı bir mektup ve çizdiği resmini verdi: "Büyüyünce senin gibi olmak istiyorum!"`,
      choices: [
        { label: 'Kramponlarını imzalayıp hediye et ve birlikte fotoğraf çekil', desc: 'İçini ısıtan unutulmaz bir an.', risk: 'safe', hint: 'Moral +++ / Taraftar ++', effect: { morale: 10, fans: 9, mental: 1, log: 'O an neden bu oyunu sevdiğini yeniden hatırladın.' } },
        { label: 'İmza verip teşekkür et, idmana yetiş', desc: 'Kısa ve nazik.', risk: 'safe', hint: 'Moral +', effect: { morale: 4, fans: 3, log: 'Nazikçe teşekkür edip idmana döndün.' } }
      ]
    },
    {
      id: 'national_callout_snub',
      mode: 'player',
      category: 'Milli Takım',
      condition: (s) => s.player.ovr >= 71 && !s.player.isNationalRegular,
      title: 'Milli Takım Aday Kadrosunda Sürpriz Dışarıda Kalma',
      text: (s) => `Harika bir dönem geçirmene rağmen milli takım hocası seni aday kadroya çağırmadı; yerine büyük bir kulüpte yedek oturan bir ismi seçti.`,
      choices: [
        { label: 'Sessizce çalış, bir sonraki kampta vazgeçilmez ol', desc: 'Hırsını pozitif yakıta çevir.', risk: 'safe', hint: 'Form ++ / Mental ++', effect: { form: 7, mental: 2, morale: 2, log: 'Hayal kırıklığını antrenman hırsına çevirdin; milli takım izleme ekibi maçlarına gelmeye başladı.' } },
        { label: 'Röportajda "Forma adaleti yok" diye sitem et', desc: 'Gündem olursun ama milli takım kapısı soğuyabilir.', risk: 'high', hint: 'Milli Takım Riski', effect: { fans: 6, morale: -5, nationalPenalty: true, log: 'Sözlerin büyük tartışma yarattı; milli takım teknik heyetiyle aranda soğukluk oluştu.' } }
      ]
    },
    {
      id: 'real_estate_pitch',
      mode: 'both',
      category: 'Finans',
      condition: (s) => s.finance.cash >= 60000,
      title: 'Eski Bir Takım Arkadaşından Ortak Restoran Teklifi',
      text: (s) => `Eski bir futbolcu arkadaşın şehrin popüler caddesinde kafe-restoran açıyor. Senden €40.000 ortaklık payı istiyor; "1 yılda ikiye katlarız" diyor.`,
      choices: [
        { label: 'Riski göze alıp €40.000 yatır', desc: 'Büyük kar edebilir ya da paranı tamamen batırabilirsin.', risk: 'high', hint: 'Yüksek Risk / Getiri', minCash: 40000, gamble: { chance: 0.44, win: { cash: 38000, morale: 8, log: 'Mekan şehrin en gözde yeri oldu! İlk yıldan €38.000 net kar payı aldın!' }, lose: { cash: -40000, morale: -9, log: 'Kötü işletme ve kira artışı yüzünden mekan 6 ayda kapandı; €40.000 buhar oldu.' } } },
        { label: 'Kibarca reddet, bildiğin güvenli yatırımlarda kal', desc: 'Sermayeni koru.', risk: 'safe', hint: 'Güvenli', effect: { mental: 1, log: 'Futbolcuların en sık düştüğü kötü iş ortaklığı tuzağından uzak durdun.' } }
      ]
    },
    {
      id: 'contract_rumor_rival',
      mode: 'player',
      category: 'Transfer',
      condition: (s) => s.player.contractYears <= 1 && s.player.ovr >= 65,
      title: 'Sözleşmenin Son Yılı: Yönetim Baskısı',
      text: (s) => `Kontratının bitmesine 1 yıldan az kaldı. Kulüp başkanı "Ya şimdi mevcut şartlara yakın uzat ya da kadro planlamasından çıkarsın" diye rest çekti.`,
      choices: [
        { label: 'Blöfü gör, sezon sonuna kadar bekleyip serbest oyuncu kozunu kullan', desc: 'Yazın imza parası ve büyük teklifler gelebilir ama şimdilik soğuk rüzgar.', risk: 'med', hint: 'Yüksek İmza Parası / Güven -', effect: { trust: -10, mental: 1, log: 'Baskıya boyun eğmedin; menajerler ve scoutlar serbest kalacağını şimdiden not etti.' } },
        { label: 'İyi niyet göster, kulübe para kazandırma sözü ver', desc: 'Güveni tazele.', risk: 'safe', hint: 'Güven ++ / Taraftar +', effect: { trust: 10, fans: 6, log: 'Sözlerin yönetimi yumuşattı, sahadaki yerin garanti altında kaldı.' } }
      ]
    },
    {
      id: 'training_ground_scout',
      mode: 'player',
      category: 'Vitrin',
      condition: (s) => s.player.ovr >= 64 && s.currentClub.tier >= 2,
      title: 'Tribünde Yabancı Kulüp Gözlemcileri Var!',
      text: (s) => `Maç öncesi ısınmada menajerinden/çevreden haber geldi: Üst ligden ve Avrupa'dan iki kulübün baş gözlemcisi özellikle seni izlemek için tribünde.`,
      choices: [
        { label: 'Doğal oyununu oyna, doğru pas ve pozisyon seçimiyle etkile', desc: 'Profesyonel scoutlar gösterişten çok oyun zekasına bakar.', risk: 'safe', hint: 'Scout Puanı ++', effect: { form: 6, passing: 1, reputationBoost: 6, log: 'Olgun ve verimli oyunun gözlemcilerin raporuna "Üst lige hazır" diye geçti!' } },
        { label: 'Sürekli çalım ve uzak şut dene, göze batmaya çalış', desc: 'Müthiş highlight çıkabilir ama bencil görünebilirsin.', risk: 'high', hint: 'Şov / Risk', gamble: { chance: 0.45, win: { dribbling: 1, form: 11, reputationBoost: 10, log: 'Üst üste iki muhteşem çalım ve gol! Gözlemciler telefonlarına sarıldı.' }, lose: { form: -5, trust: -6, log: 'Aşırı bireysel oynadın; gözlemciler "takım oyununa zayıf" notu düştü.' } } }
      ]
    },
    {
      id: 'stadium_atmosphere',
      mode: 'both',
      category: 'Atmosfer',
      condition: (s) => s.currentClub.tier === 1,
      title: '50 Bin Taraftar Önünde Gece Maçı',
      text: (s) => `Stadyum tıklım tıklım, projektörler altında Avrupa seviyesinde bir atmosfer. İlk düdük çaldığında kulakların çınlıyor.`,
      choices: [
        { label: 'Atmosferi içine çek, bu anların tadını çıkar', desc: 'Büyük maç karakteri kazan.', risk: 'safe', hint: 'Büyük Maç Mentalitesi +', effect: { mental: 2, morale: 7, form: 5, log: 'Büyük sahneler için yaratıldığını herkese hissettirdin.' } },
        { label: 'Sadece taktik detaylara ve nefesine odaklan', desc: 'Hatasız soğukkanlı oyun.', risk: 'safe', hint: 'İstikrar +', effect: { passing: 1, form: 4, log: 'Sıfır hata, maksimum soğukkanlılıkla sahada kaldın.' } }
      ]
    },
    {
      id: 'mgr_cup_or_league',
      mode: 'manager',
      category: 'Strateji',
      condition: (s) => s.mode === 'manager',
      title: 'İki Kulvar İkilemi: Kupa mı, Lig Sıralaması mı?',
      text: (s) => `Önünde 7 günde 3 kritik maç var. Ulusal Kupa çeyrek finali ile ligde kritik bir 6 puanlık maç çakışıyor.`,
      choices: [
        { label: 'Kupaya asıl! Kupa müzeye gider, taraftar unutmaz', desc: 'Kupa şansı artar, ligde ufak yorgunluk riski.', risk: 'med', hint: 'Kupa İvmesi +', effect: { cupBoost: true, fans: 8, teamForm: 2, log: 'Kupa maçına tam kadro çıktınız; şehirde kupa ateşi yandı!' } },
        { label: 'Lig sıralaması kulübün geleceği, kupada rotasyon yap', desc: 'Ligde diri kalırsın.', risk: 'safe', hint: 'Lig İstikrarı +', effect: { teamForm: 5, trust: 5, log: 'Lig odaklı planın uzun maratonda değerli puanlar getirdi.' } }
      ]
    },
    {
      id: 'mgr_50plus1_debate',
      mode: 'manager',
      category: 'Kulüp Kültürü',
      condition: (s) => s.mode === 'manager' && s.currentClub.country === 'DE',
      title: 'Almanya 50+1 Kuralı ve Yatırımcı Tartışması',
      text: (s) => `Kulüp genel kurulunda stratejik azınlık ortağı (50+1 kuralı çerçevesinde %24.9 hisse) alınması tartışılıyor. Taraftarların bir kısmı ticarileşmeye karşı, yönetim ise ekstra kaynak arıyor.`,
      choices: [
        { label: '50+1 ve taraftar kültürünü savun', desc: 'Alman tribünlerinde efsanevi saygı kazanırsın.', risk: 'safe', hint: 'Taraftar +++ / Kültür', effect: { fans: 16, morale: 6, trust: 2, log: '"Futbol taraftarındır" sözlerin tribünlerde büyük alkış aldı.' } },
        { label: '50+1 korunarak stratejik azınlık yatırımını destekle', desc: 'Dengeli modern yaklaşım, kulübe ek bütçe.', risk: 'med', hint: 'Bütçe + / Dengeli', effect: { clubBudgetAdd: 350000, trust: 9, fans: 2, log: 'Kulüp kontrolü dernekte kalarak stratejik sermaye girişi sağlandı; transfer bütçen güçlendi.' } }
      ]
    },
    {
      id: 'veteran_mentor',
      mode: 'player',
      category: 'Gelişim',
      condition: (s) => s.player.age <= 22,
      title: '35 Yaşındaki Efsane Oyuncu Seni Kanatları Altına Aldı',
      text: (s) => `Kariyerinin son sezonunu yaşayan tecrübeli takım arkadaşın idman sonrası yanına geldi: "Yeteneklisin ama zamanlaman ham. İstersen haftada 3 gün beraber çalışalım."`,
      choices: [
        { label: 'Büyük heyecanla kabul et', desc: 'Tecrübe aktarımı; mental ve pas/bitiricilik sıçraması.', risk: 'safe', hint: 'Mental ++ / Teknik +', effect: { mental: 2, passing: 1, finishing: 1, form: 5, log: 'Eski kurttan öğrendiğin küçük pozisyon hileleri oyununu bir üst seviyeye taşıdı!' } },
        { label: 'Teşekkür et ama kendi bireysel programına sadık kal', desc: 'Fiziksel tempoya odaklan.', risk: 'safe', hint: 'Hız / Fizik +', effect: { pace: 1, physical: 1, log: 'Kendi modern atletik programına sadık kaldın.' } }
      ]
    },
    {
      id: 'injury_comeback_fear',
      mode: 'player',
      category: 'Psikoloji',
      condition: (s) => s.player.injuryHistory.length >= 1,
      title: 'Sakatlık Sonrası İkili Mücadele Korkusu',
      text: (s) => `Sakatlıktan döneli birkaç hafta oldu ama sert ikili mücadelelerde ayağını istemsizce sakınıyorsun. Hoca bu çekingenliği fark etti.`,
      choices: [
        { label: 'Korkunun üzerine git, ilk maçta tam temaslı oyna', desc: 'Eski özgüvenini geri kazanabilirsin ama küçük nüks riski var.', risk: 'med', hint: 'Özgüven ++ / Küçük Risk', gamble: { chance: 0.72, win: { mental: 2, physical: 1, form: 8, trust: 7, log: 'İlk sert ikili mücadeleyi kazanınca tüm korkun uçup gitti; eskisinden daha güçlü döndün!' }, lose: { injury: 'minor', morale: -5, log: 'Biraz erken zorladın ve hafif bir kas ağrısıyla 2 hafta dinlendin.' } } },
        { label: 'Kademeli dönüş yap, 1 ay daha temkinli oyna', desc: 'Güvenli ama formun yavaş toparlanır.', risk: 'safe', hint: 'Güvenli', effect: { fatigue: -6, form: 2, log: 'Acele etmeden, adım adım eski ritmine kavuştun.' } }
      ]
    }
  ];

  const ALL_EVENTS = EVENTS.concat(EXTRA_EVENTS);

  const RELATIONSHIP_STAGES = [
    { id: 'lone_wolf', name: 'Yalnız Kurt (Tam Odak)', annualCost: 0, moraleBonus: 0, desc: 'Sadece futbol ve disiplin. Düşük harcama, sıfır aile sorumluluğu.' },
    { id: 'dating', name: 'Ciddi İlişki', annualCost: 8000, moraleBonus: 5, desc: 'Zor deplasmanlar ve sakatlıklarda yanında bir destek.' },
    { id: 'engaged', name: 'Nişanlı', annualCost: 16000, moraleBonus: 8, desc: 'Hayatında istikrar ve yeni bir dönem hazırlığı.' },
    { id: 'married', name: 'Evli', annualCost: 24000, moraleBonus: 11, desc: 'Düzenli ev hayatı, magazin krizlerine karşı koruma ve güçlü mental denge.' },
    { id: 'family_kids', name: 'Evli & Çocuklu', annualCost: 38000, moraleBonus: 14, desc: 'En yüksek manevi motivasyon; uzun vadeli maddi planlama gerektirir.' }
  ];

  const TRAINING_FOCUSES = [
    { id: 'balanced', name: 'Dengeli Program', desc: 'Tüm statlarda dengeli gelişim, düşük yorgunluk ve düşük sakatlık riski.', fatigueDelta: 6, injuryMod: 0.85, attrs: ['passing', 'mental', 'physical'] },
    { id: 'explosive', name: 'Hız & Çalım (Patlayıcılık)', desc: 'Hız ve Çalım statlarına odaklanır. Adale yüklenmesi biraz artar.', fatigueDelta: 14, injuryMod: 1.25, attrs: ['pace', 'dribbling'] },
    { id: 'finishing', name: 'Bitiricilik & Duran Top', desc: 'Gol ve asist katkısını, frikik/penaltı kalitesini artırır.', fatigueDelta: 10, injuryMod: 1.0, attrs: ['finishing', 'setPieces'] },
    { id: 'playmaker', name: 'Oyun Kurulumu & Mental', desc: 'Pas kalitesi, vizyon ve liderlik özelliklerini parlatır.', fatigueDelta: 8, injuryMod: 0.90, attrs: ['passing', 'mental'] },
    { id: 'ironman', name: 'Fiziksel Güç & Dayanıklılık', desc: 'İkili mücadele gücü ve fizik artar, üst lig temposuna hazırlar.', fatigueDelta: 15, injuryMod: 1.18, attrs: ['physical', 'mental'] },
    { id: 'recovery', name: 'Rejenerasyon & Koruma', desc: 'Yorgunluğu ciddi düşürür, sakatlık riskini en aza indirir (özellikle 29+ yaş).', fatigueDelta: -18, injuryMod: 0.50, attrs: ['mental'] }
  ];

  global.KariyerData = {
    POSITIONS,
    ATTR_LABELS,
    MANAGER_ATTR_LABELS,
    TACTICS,
    LANGUAGES,
    LANG_LEVELS,
    LICENSES,
    AGENTS,
    PERSONAL_STAFF,
    INVESTMENTS,
    COUNTRIES,
    EXTRA_EURO_CLUBS,
    NATIONAL_TEAMS,
    NAMES,
    INJURIES,
    EVENTS: ALL_EVENTS,
    RELATIONSHIP_STAGES,
    TRAINING_FOCUSES
  };
})(window);
