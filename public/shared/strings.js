/* Interface texts. Set "lang": "en", "de" or "tr" in talk.json. */
(function (g) {
  'use strict';
  var S = {
    en: {
      join: 'Join with your phone', people: 'in the room', undecided: 'Still thinking', vote: 'Vote on your phone',
      correct: 'Correct', avg: 'Average', taps: 'claps', tapNow: 'Tap tap tap!', ready: 'Get ready', ended: 'Time is up',
      ask: 'Ask on your phone', noQuestions: 'No questions yet. Be the first.', votes: 'votes', words: 'Your words appear here',
      wins: 'wins', pull: 'Pull!', chooseTeam: 'Choose your side', leader: 'Leaderboard', of: 'of', right: 'right',
      seconds: 'seconds', drawing: 'Who is it?', yourTurn: 'it’s you!', nobody: 'Nobody in the draw this time.',
      // phone
      build: 'Build your character', buildSub: 'It walks onto the big screen with your first name above it.', name: 'Your first name',
      nameHint: 'Shown above your character.', nameNeeded: 'Please enter your first name.', nameBad: 'Please pick another name.',
      enter: 'Enter the room', random: 'Random', change: 'Change character', inRoom: 'You are in the room!', look: 'Look at the big screen.',
      listen: 'Just listen for now. Things will happen here soon.', voted: 'Your answer is in. You can still change it.',
      closed: 'Voting is closed.', rightAns: 'Correct!', wrongAns: 'Not this time.', noAns: 'You did not vote this time.',
      send: 'Send', askPh: 'Your question to the speaker', sent: 'Sent!', wordsPh: 'One word', wordsSent: 'Your words are on screen.',
      scaleSend: 'Send', place: 'Your place', points: 'correct', thanks: 'Thanks for being part of it!', tapHint: 'Tap the button as fast as you can',
      teamPicked: 'You are on team', waitGo: 'Wait for the start signal', spotYou: 'It’s you! Look at the stage.', privacy: 'No login, no tracking, just your first name.',
      demoJoin: 'Join with the phone in this demo', you: 'You', clap: 'Clap!', lv0: 'Polite', lv1: 'Warm', lv2: 'Loud', lv3: 'Thunder', lv4: 'Standing ovation',
      qBad: 'Please put that another way.', pulls: 'pulls', team: 'Team', joined: 'joined', left: 'left', peak: 'Peak', total: 'Total'
    },
    de: {
      join: 'Mach mit dem Handy mit', people: 'im Saal', undecided: 'Noch am Überlegen', vote: 'Abstimmen auf dem Handy',
      correct: 'Richtig', avg: 'Durchschnitt', taps: 'Klatscher', tapNow: 'Tippen, tippen, tippen!', ready: 'Macht euch bereit', ended: 'Zeit um',
      ask: 'Fragen per Handy', noQuestions: 'Noch keine Fragen. Trau dich als Erstes.', votes: 'Stimmen', words: 'Hier erscheinen eure Wörter',
      wins: 'gewinnt', pull: 'Zieht!', chooseTeam: 'Wählt eure Seite', leader: 'Bestenliste', of: 'von', right: 'richtig',
      seconds: 'Sekunden', drawing: 'Wer ist dran?', yourTurn: 'du bist dran!', nobody: 'Diesmal ist niemand im Topf.',
      build: 'Bau dir deine Figur', buildSub: 'Sie läuft gleich vorne auf der Leinwand mit, mit deinem Vornamen darüber.', name: 'Dein Vorname',
      nameHint: 'Steht vorne über deiner Figur.', nameNeeded: 'Bitte gib deinen Vornamen ein.', nameBad: 'Bitte nimm einen anderen Namen.',
      enter: 'Ab in den Saal', random: 'Zufall', change: 'Figur ändern', inRoom: 'Du bist im Saal!', look: 'Schau nach vorne auf die Leinwand.',
      listen: 'Hör einfach zu. Gleich passiert hier wieder etwas.', voted: 'Deine Antwort ist drin. Du kannst noch wechseln.',
      closed: 'Die Abstimmung ist zu.', rightAns: 'Richtig!', wrongAns: 'Diesmal nicht.', noAns: 'Diesmal hast du nicht abgestimmt.',
      send: 'Senden', askPh: 'Deine Frage an den Speaker', sent: 'Gesendet!', wordsPh: 'Ein Wort', wordsSent: 'Deine Wörter sind vorne.',
      scaleSend: 'Senden', place: 'Dein Platz', points: 'richtig', thanks: 'Danke fürs Mitmachen!', tapHint: 'Tippe so schnell du kannst',
      teamPicked: 'Du bist im Team', waitGo: 'Warte auf das Startsignal', spotYou: 'Du bist dran! Schau nach vorne.', privacy: 'Ohne Anmeldung, ohne Tracking, nur mit Vornamen.',
      demoJoin: 'Mach mit dem Handy in der Demo mit', you: 'Du', clap: 'Klatschen!', lv0: 'Höflich', lv1: 'Warm', lv2: 'Laut', lv3: 'Donner', lv4: 'Standing Ovations',
      qBad: 'Bitte formuliere das anders.', pulls: 'Züge', team: 'Team', joined: 'dabei', left: 'übrig', peak: 'Spitze', total: 'Gesamt'
    },
    tr: {
      join: 'Telefonunla katıl', people: 'salonda', undecided: 'Hâlâ düşünüyor', vote: 'Telefonundan oy ver',
      correct: 'Doğru', avg: 'Ortalama', taps: 'alkış', tapNow: 'Bas, bas, bas!', ready: 'Hazır olun', ended: 'Süre doldu',
      ask: 'Sorunu telefondan sor', noQuestions: 'Henüz soru yok. İlk soran sen ol.', votes: 'oy', words: 'Kelimeleriniz burada görünecek',
      wins: 'kazandı', pull: 'Çek!', chooseTeam: 'Tarafını seç', leader: 'Liderlik tablosu', of: 'toplam', right: 'doğru',
      seconds: 'saniye', drawing: 'Kim çıkacak?', yourTurn: 'sıra sende!', nobody: 'Bu sefer kurada kimse yok.',
      build: 'Karakterini oluştur', buildSub: 'Adınla birlikte büyük ekrana yürüyecek.', name: 'Adın',
      nameHint: 'Karakterinin üstünde görünür.', nameNeeded: 'Lütfen adını yaz.', nameBad: 'Lütfen başka bir isim seç.',
      enter: 'Salona gir', random: 'Rastgele', change: 'Karakteri değiştir', inRoom: 'Salondasın!', look: 'Büyük ekrana bak.',
      listen: 'Şimdilik dinle. Birazdan burada yine bir şey olacak.', voted: 'Cevabın alındı. İstersen hâlâ değiştirebilirsin.',
      closed: 'Oylama kapandı.', rightAns: 'Doğru!', wrongAns: 'Bu sefer olmadı.', noAns: 'Bu sefer oy vermedin.',
      send: 'Gönder', askPh: 'Konuşmacıya sorun', sent: 'Gönderildi!', wordsPh: 'Bir kelime', wordsSent: 'Kelimelerin ekranda.',
      scaleSend: 'Gönder', place: 'Sıralaman', points: 'doğru', thanks: 'Katıldığın için teşekkürler!', tapHint: 'Butona olabildiğince hızlı bas',
      teamPicked: 'Takımın:', waitGo: 'Başlama işaretini bekle', spotYou: 'Sıra sende! Sahneye bak.', privacy: 'Kayıt yok, takip yok, sadece adın.',
      demoJoin: 'Bu demoda telefonla katıl', you: 'Sen', clap: 'Alkışla!', lv0: 'Kibar', lv1: 'Sıcak', lv2: 'Gür', lv3: 'Gök gürültüsü', lv4: 'Ayakta alkış',
      qBad: 'Lütfen bunu başka türlü yaz.', pulls: 'çekiş', team: 'Takım', joined: 'katıldı', left: 'kaldı', peak: 'Zirve', total: 'Toplam'
    }
  };
  g.MeydanText = function (lang) { var t = S[lang] || S.en; return function (k) { return t[k] || S.en[k] || k; }; };
})(typeof window !== 'undefined' ? window : globalThis);
