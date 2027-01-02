// Statistiek is opt-in; zonder toestemming wordt Google niet geladen.
(() => {
  const sleutel = 'mdijk-analytics';
  const id = 'G-GKQLM0C6QP';
  let keuze;
  try {
    keuze = localStorage.getItem(sleutel);
  } catch {}
  const engels = document.documentElement.lang === 'en';
  const tekst = (nl, en) => (engels ? en : nl);
  function start() {
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
    });
    window.gtag('js', new Date());
    window.gtag('config', id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
      page_referrer: '',
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  }
  const knop = document.createElement('button');
  knop.type = 'button';
  knop.textContent = '⚙';
  knop.title = tekst('Privacy / statistieken', 'Privacy / analytics');
  knop.setAttribute('aria-label', knop.title);
  knop.style.cssText =
    'position:fixed;bottom:8px;left:8px;z-index:10000;font:14px sans-serif;width:26px;height:26px;padding:0;color:white;background:#243447;border:1px solid white;border-radius:4px';
  const venster = document.createElement('dialog');
  venster.style.cssText =
    'max-width:min(420px,85vw);padding:20px;color:#17212b;background:white;border-radius:8px;font:16px sans-serif';
  const uitleg = document.createElement('p');
  uitleg.textContent = tekst(
    'Met jouw toestemming gebruiken we Google Analytics voor bezoekersstatistieken. Google ontvangt technische bezoekgegevens en gebruikt analytische cookies. Geen advertentiepersonalisatie. Je kunt weigeren en gewoon spelen of je keuze later wijzigen.',
    'With your permission we use Google Analytics for visitor statistics. Google receives technical visit data and uses analytics cookies. No ad personalization. You can decline and still play, or change your choice later.',
  );
  const link = document.createElement('a');
  link.href = 'https://policies.google.com/privacy';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = tekst('Privacybeleid Google', 'Google privacy policy');
  venster.append(uitleg, link, document.createElement('p'));
  function kies(waarde) {
    try {
      localStorage.setItem(sleutel, waarde);
    } catch {}
    if (waarde === 'ja' && keuze !== 'ja') start();
    if (waarde === 'nee') {
      window['ga-disable-' + id] = true;
      if (window.gtag)
        window.gtag('consent', 'update', {
          analytics_storage: 'denied',
          ad_storage: 'denied',
          ad_user_data: 'denied',
          ad_personalization: 'denied',
        });
      for (const cookie of document.cookie.split(';')) {
        const naam = cookie.split('=')[0].trim();
        if (naam === '_ga' || naam.startsWith('_ga_')) {
          for (const pad of ['/', location.pathname]) {
            document.cookie = naam + '=; Max-Age=0; path=' + pad;
            document.cookie = naam + '=; Max-Age=0; path=' + pad + '; domain=' + location.hostname;
          }
        }
      }
    }
    keuze = waarde;
    venster.close();
  }
  for (const [waarde, label] of [
    ['nee', tekst('Weigeren', 'Decline')],
    ['ja', tekst('Accepteren', 'Accept')],
  ]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.style.cssText = 'padding:10px;margin:4px;font:inherit';
    b.addEventListener('click', () => kies(waarde));
    venster.append(b);
  }
  knop.addEventListener('click', () => {
    if (!venster.open) venster.showModal();
  });
  venster.addEventListener('cancel', () => kies('nee'));
  document.body.append(knop, venster);
  if (keuze === 'ja') start();
  else if (keuze !== 'nee') venster.showModal();
})();
