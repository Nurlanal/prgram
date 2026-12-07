/* Orb Temple - translations: Azerbaijani, Turkish, English */
(function () {
  'use strict';
  const OT = globalThis.OT;

  const S = {
    az: {
      title: 'Orb Temple', subtitle: 'Cəngəllik Məbədi',
      play: 'Oyna', levelSelect: 'Səviyyə seçimi', modes: 'Oyun rejimləri', settings: 'Parametrlər',
      stats: 'Statistika', exit: 'Çıxış', back: 'Geri', resume: 'Oyuna davam et',
      classic: 'Klassik', arcade: 'Arkada', time: 'Zamana qarşı', endless: 'Sonsuz',
      classicD: '50 səviyyəlik macəra. Zəncir çuxura çatmadan bütün topları məhv et.',
      arcadeD: 'Çoxlu güc topları, hər mərhələdə artan sürət. 3 can.',
      timeD: '120 saniyədə ən çox xalı topla. Kombolar əlavə vaxt qazandırır.',
      endlessD: 'Zəncir heç vaxt bitmir və getdikcə sürətlənir. Nə qədər dayanacaqsan?',
      music: 'Musiqi', sound: 'Səs effektləri', vibration: 'Vibrasiya', language: 'Dil',
      on: 'Açıq', off: 'Bağlı', resetProgress: 'İrəliləyişi sıfırla',
      resetConfirm: 'Bütün irəliləyiş, rekordlar və statistika silinsin?', resetDone: 'İrəliləyiş sıfırlandı',
      yes: 'Bəli', no: 'Xeyr', continue: 'Davam et', restart: 'Yenidən başla', mainMenu: 'Əsas menyu',
      restartConfirm: 'Səviyyə yenidən başlasın?', menuConfirm: 'Əsas menyuya qayıdılsın? Cari oyun itiriləcək.',
      paused: 'Fasilə', levelComplete: 'Səviyyə tamamlandı!', gameOver: 'Oyun bitdi', timeUp: 'Vaxt bitdi!',
      stageClear: 'Mərhələ keçildi!', allDone: 'Bütün səviyyələr tamamlandı!',
      score: 'Xal', best: 'Rekord', level: 'Səviyyə', stage: 'Mərhələ', next: 'Növbəti', retry: 'Təkrar',
      newRecord: 'Yeni rekord!', lifeLost: 'Can itirildi!', lives: 'Can', timeBonus: 'Vaxt bonusu',
      exitConfirm: 'Oyundan çıxmaq istəyirsiniz?', combo: 'KOMBO', streak: 'SERİYA',
      tut1: 'Nişan almaq üçün ekrana toxun, atmaq üçün barmağını burax',
      tut2: 'Rəngi dəyişmək üçün qurbağaya və ya ⟲ düyməsinə toxun',
      tut3: '3 və daha çox eyni rəngli top birləşdir!',
      locked: 'Kilidli', gamesPlayed: 'Oynanılan oyunlar', totalScore: 'Ümumi xal', ballsDestroyed: 'Məhv edilən toplar',
      shots: 'Atışlar', accuracy: 'Dəqiqlik', bestCombo: 'Ən yaxşı kombo', bestStreak: 'Ən uzun seriya',
      levelsDone: 'Keçilən səviyyələr', totalStars: 'Toplanmış ulduzlar', playTime: 'Oyun vaxtı',
      highScores: 'Rekordlar', bestSurvive: 'Ən uzun yaşama (Sonsuz)', wins: 'Qələbələr',
      bomb: 'BOMBA!', slow: 'YAVAŞLATMA!', reverse: 'GERİ HƏRƏKƏT!', aim: 'DƏQİQ NİŞAN!', extraLife: '+1 CAN!',
      survived: 'Yaşama müddəti', go: 'BAŞLA!', danger: 'TƏHLÜKƏ!',
      themes: ['Cəngəllik Xarabalıqları', 'Mamırlı Məbəd', 'Qızıl Ziyarətgah', 'Ay İşığı Məbədi', 'Vulkan Qurbangahı'],
      starsNeed: 'Ulduzlar üçün xal', perfect: 'Əla!', bonus: 'Bonus',
    },
    tr: {
      title: 'Orb Temple', subtitle: 'Orman Tapınağı',
      play: 'Oyna', levelSelect: 'Bölüm seçimi', modes: 'Oyun modları', settings: 'Ayarlar',
      stats: 'İstatistikler', exit: 'Çıkış', back: 'Geri', resume: 'Oyuna devam et',
      classic: 'Klasik', arcade: 'Arcade', time: 'Zamana karşı', endless: 'Sonsuz',
      classicD: '50 bölümlük macera. Zincir çukura ulaşmadan tüm topları yok et.',
      arcadeD: 'Bol güç topu, her aşamada artan hız. 3 can.',
      timeD: '120 saniyede en yüksek puanı topla. Kombolar ek süre kazandırır.',
      endlessD: 'Zincir hiç bitmez ve giderek hızlanır. Ne kadar dayanabilirsin?',
      music: 'Müzik', sound: 'Ses efektleri', vibration: 'Titreşim', language: 'Dil',
      on: 'Açık', off: 'Kapalı', resetProgress: 'İlerlemeyi sıfırla',
      resetConfirm: 'Tüm ilerleme, rekorlar ve istatistikler silinsin mi?', resetDone: 'İlerleme sıfırlandı',
      yes: 'Evet', no: 'Hayır', continue: 'Devam et', restart: 'Yeniden başla', mainMenu: 'Ana menü',
      restartConfirm: 'Bölüm yeniden başlasın mı?', menuConfirm: 'Ana menüye dönülsün mü? Mevcut oyun kaybolacak.',
      paused: 'Duraklatıldı', levelComplete: 'Bölüm tamamlandı!', gameOver: 'Oyun bitti', timeUp: 'Süre doldu!',
      stageClear: 'Aşama geçildi!', allDone: 'Tüm bölümler tamamlandı!',
      score: 'Puan', best: 'Rekor', level: 'Bölüm', stage: 'Aşama', next: 'Sonraki', retry: 'Tekrar',
      newRecord: 'Yeni rekor!', lifeLost: 'Can kaybedildi!', lives: 'Can', timeBonus: 'Süre bonusu',
      exitConfirm: 'Oyundan çıkmak istiyor musunuz?', combo: 'KOMBO', streak: 'SERİ',
      tut1: 'Nişan almak için ekrana dokun, atmak için parmağını kaldır',
      tut2: 'Rengi değiştirmek için kurbağaya veya ⟲ düğmesine dokun',
      tut3: '3 veya daha fazla aynı renkli topu birleştir!',
      locked: 'Kilitli', gamesPlayed: 'Oynanan oyunlar', totalScore: 'Toplam puan', ballsDestroyed: 'Yok edilen toplar',
      shots: 'Atışlar', accuracy: 'İsabet', bestCombo: 'En iyi kombo', bestStreak: 'En uzun seri',
      levelsDone: 'Geçilen bölümler', totalStars: 'Toplanan yıldızlar', playTime: 'Oyun süresi',
      highScores: 'Rekorlar', bestSurvive: 'En uzun hayatta kalma (Sonsuz)', wins: 'Galibiyetler',
      bomb: 'BOMBA!', slow: 'YAVAŞLATMA!', reverse: 'GERİ HAREKET!', aim: 'KESKİN NİŞAN!', extraLife: '+1 CAN!',
      survived: 'Hayatta kalma süresi', go: 'BAŞLA!', danger: 'TEHLİKE!',
      themes: ['Orman Harabeleri', 'Yosunlu Tapınak', 'Altın Mabet', 'Ay Işığı Tapınağı', 'Volkan Sunağı'],
      starsNeed: 'Yıldızlar için puan', perfect: 'Harika!', bonus: 'Bonus',
    },
    en: {
      title: 'Orb Temple', subtitle: 'Jungle Shrine',
      play: 'Play', levelSelect: 'Level Selection', modes: 'Game Modes', settings: 'Settings',
      stats: 'Statistics', exit: 'Exit', back: 'Back', resume: 'Resume game',
      classic: 'Classic', arcade: 'Arcade', time: 'Time Challenge', endless: 'Endless',
      classicD: 'A 50-level adventure. Destroy every orb before the chain reaches the pit.',
      arcadeD: 'Lots of power orbs and faster chains every stage. 3 lives.',
      timeD: 'Score as much as you can in 120 seconds. Combos add extra time.',
      endlessD: 'The chain never ends and keeps speeding up. How long can you last?',
      music: 'Music', sound: 'Sound effects', vibration: 'Vibration', language: 'Language',
      on: 'On', off: 'Off', resetProgress: 'Reset progress',
      resetConfirm: 'Delete all progress, records and statistics?', resetDone: 'Progress reset',
      yes: 'Yes', no: 'No', continue: 'Continue', restart: 'Restart', mainMenu: 'Main menu',
      restartConfirm: 'Restart this level?', menuConfirm: 'Return to the main menu? The current game will be lost.',
      paused: 'Paused', levelComplete: 'Level complete!', gameOver: 'Game over', timeUp: "Time's up!",
      stageClear: 'Stage clear!', allDone: 'All levels completed!',
      score: 'Score', best: 'Best', level: 'Level', stage: 'Stage', next: 'Next', retry: 'Retry',
      newRecord: 'New record!', lifeLost: 'Life lost!', lives: 'Lives', timeBonus: 'Time bonus',
      exitConfirm: 'Do you want to exit the game?', combo: 'COMBO', streak: 'STREAK',
      tut1: 'Touch the screen to aim, lift your finger to shoot',
      tut2: 'Tap the frog or the ⟲ button to swap colours',
      tut3: 'Match 3 or more orbs of the same colour!',
      locked: 'Locked', gamesPlayed: 'Games played', totalScore: 'Total score', ballsDestroyed: 'Orbs destroyed',
      shots: 'Shots', accuracy: 'Accuracy', bestCombo: 'Best combo', bestStreak: 'Longest streak',
      levelsDone: 'Levels completed', totalStars: 'Stars collected', playTime: 'Play time',
      highScores: 'High scores', bestSurvive: 'Longest survival (Endless)', wins: 'Wins',
      bomb: 'BOMB!', slow: 'SLOW DOWN!', reverse: 'REVERSE!', aim: 'SHARP AIM!', extraLife: '+1 LIFE!',
      survived: 'Survived', go: 'GO!', danger: 'DANGER!',
      themes: ['Jungle Ruins', 'Moss Temple', 'Golden Sanctum', 'Moonlit Shrine', 'Lava Altar'],
      starsNeed: 'Score for stars', perfect: 'Perfect!', bonus: 'Bonus',
    },
  };
  OT.STRINGS = S;
  OT.LANGS = [['az', 'Azərbaycan'], ['tr', 'Türkçe'], ['en', 'English']];

  OT.detectLang = function () {
    const l = (globalThis.navigator && navigator.language || 'en').toLowerCase();
    if (l.startsWith('az')) return 'az';
    if (l.startsWith('tr')) return 'tr';
    if (l.startsWith('en')) return 'en';
    return 'az';
  };
  OT.lang = 'az';
  OT.t = function (key) {
    const d = S[OT.lang] || S.en;
    return d[key] != null ? d[key] : (S.en[key] != null ? S.en[key] : key);
  };
})();
