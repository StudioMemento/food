const $ = (s) => document.querySelector(s);
const icon = (n) => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const memory = {
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
  remove(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};
const CONSENT_KEY = 'memento-food-privacy-v2';
export function initPrivacy({ config, lang: initialLang }) {
  let lang = initialLang;
  const words = {
    it: {
      privacySettings: 'Preferenze privacy',
      privacyCopy:
        'Questo sito usa solo la memoria del browser per il carrello, la lingua e le preferenze privacy.',
      close: 'Chiudi',
      cookieTitle: 'Cookie e memoria locale',
      privacyPolicy: 'Informativa privacy',
      clear: 'Cancella i dati locali',
      cleared: 'Dati locali cancellati.',
      always: 'Sempre attive',
      absent: 'Assenti',
      technical: 'Funzioni necessarie',
      analytics: 'Statistiche',
      marketing: 'Pubblicità',
      save: 'Salva preferenze',
    },
    en: {
      privacySettings: 'Privacy settings',
      privacyCopy:
        'This website uses browser storage only for your basket, language and privacy preferences.',
      close: 'Close',
      cookieTitle: 'Cookies and local storage',
      privacyPolicy: 'Privacy notice',
      clear: 'Clear local data',
      cleared: 'Local data cleared.',
      always: 'Always active',
      absent: 'Not used',
      technical: 'Necessary functions',
      analytics: 'Analytics',
      marketing: 'Advertising',
      save: 'Save preferences',
    },
    de: {
      privacySettings: 'Datenschutzeinstellungen',
      privacyCopy: 'Diese Website speichert Warenkorb, Sprache und Datenschutzeinstellungen nur im Browser.',
      close: 'Schließen',
      cookieTitle: 'Cookies und lokaler Speicher',
      privacyPolicy: 'Datenschutz',
      clear: 'Lokale Daten löschen',
      cleared: 'Lokale Daten gelöscht.',
      always: 'Immer aktiv',
      absent: 'Nicht verwendet',
      technical: 'Notwendige Funktionen',
      analytics: 'Statistik',
      marketing: 'Werbung',
      save: 'Speichern',
    },
    fr: {
      privacySettings: 'Préférences de confidentialité',
      privacyCopy:
        'Ce site utilise la mémoire du navigateur pour le panier, la langue et les préférences de confidentialité.',
      close: 'Fermer',
      cookieTitle: 'Cookies et stockage local',
      privacyPolicy: 'Confidentialité',
      clear: 'Effacer les données locales',
      cleared: 'Données locales effacées.',
      always: 'Toujours actives',
      absent: 'Aucune',
      technical: 'Fonctions nécessaires',
      analytics: 'Statistiques',
      marketing: 'Publicité',
      save: 'Enregistrer',
    },
    es: {
      privacySettings: 'Preferencias de privacidad',
      privacyCopy:
        'Este sitio solo guarda en el navegador la cesta, el idioma y las preferencias de privacidad.',
      close: 'Cerrar',
      cookieTitle: 'Cookies y almacenamiento local',
      privacyPolicy: 'Privacidad',
      clear: 'Borrar los datos locales',
      cleared: 'Datos borrados.',
      always: 'Siempre activas',
      absent: 'No se utilizan',
      technical: 'Funciones necesarias',
      analytics: 'Estadísticas',
      marketing: 'Publicidad',
      save: 'Guardar',
    },
  };
  const privacy = $('#privacy-dialog');
  const t = (k) => (words[lang] || words.en)[k] || k;
  const heading = (title, id) =>
    `<div class="sheet-heading"><h2 id="${id}">${title}</h2><button class="icon-button" data-close-dialog aria-label="${t('close')}">${icon('close')}</button></div>`;
  function saveConsent() {
    memory.set(CONSENT_KEY, {
      version: 2,
      at: new Date().toISOString(),
      necessary: true,
      analytics: false,
      marketing: false,
    });
    privacy.close();
  }
  function openPreferences() {
    privacy.innerHTML =
      heading(t('privacySettings'), 'privacy-title') +
      `<p>${t('privacyCopy')}</p><div class="privacy-options"><div><span><strong>${t('technical')}</strong><small>${t('always')}</small></span><input type="checkbox" checked disabled aria-label="${t('technical')}"></div>${['analytics', 'marketing'].map((k) => `<div><span><strong>${t(k)}</strong><small>${t('absent')}</small></span><input type="checkbox" disabled aria-label="${t(k)}"></div>`).join('')}</div><button class="primary-button" data-cookie-save>${t('save')}</button><button class="secondary-button" data-clear-local>${t('clear')}</button><p id="privacy-status" role="status"></p><div class="privacy-links"><button data-policy="privacy">Privacy</button><button data-policy="cookies">Cookie policy</button></div>`;
    if (!privacy.open) privacy.showModal();
  }
  function openPolicy(type) {
    privacy.innerHTML =
      heading(type === 'cookies' ? t('cookieTitle') : t('privacyPolicy'), 'privacy-title') +
      policyText(type) +
      `<button class="secondary-button" data-cookie-settings>${t('privacySettings')}</button>`;
    if (!privacy.open) privacy.showModal();
  }
  function policyText(type) {
    if (type === 'cookies')
      return lang === 'it'
        ? `<div class="policy-body"><p>Aggiornata il 12 dicembre 2026 · demo Memento Food</p><h3>Cosa viene salvato</h3><p>La demo non imposta cookie HTTP, non incorpora social network e non carica analytics o pubblicità. Usa localStorage, una memoria del browser, per le funzioni richieste.</p><table><thead><tr><th>Dato</th><th>Scopo e durata</th></tr></thead><tbody><tr><td>Carrello</td><td>Ricordare la selezione, fino alla rimozione da parte dell’utente.</td></tr><tr><td>Lingua</td><td>Ricordare IT/EN/DE/FR/ES fino alla cancellazione.</td></tr><tr><td>Preferenze privacy</td><td>Scelta tecnica, versione e data, fino alla cancellazione o a un cambiamento della policy.</td></tr></tbody></table><p>Le impostazioni del browser possono bloccare o cancellare la memoria. Il menù resta consultabile; le scelte potrebbero non essere ricordate. Nessuna categoria facoltativa è installata, quindi non chiediamo un consenso generico a tracker inesistenti.</p><h3>Modifica le preferenze</h3><p>Il collegamento «Preferenze privacy» nel footer consente di riaprire questo pannello o cancellare i dati della demo. I collegamenti esterni si aprono solo su tua richiesta e sono regolati dalle policy dei rispettivi siti.</p><p><a href="https://www.garanteprivacy.it/faq/cookie" target="_blank" rel="noopener noreferrer">Informazioni sui cookie — Garante Privacy</a></p></div>`
        : `<div class="policy-body"><p>Updated 12 December 2026 · Memento Food demo</p><h3>What is stored</h3><p>No HTTP cookies, social embeds, analytics or advertising are installed. Browser localStorage remembers your basket and language until you clear them, and your privacy choice, version and date until deletion or a policy change.</p><p>Optional trackers are absent, so no generic tracking consent is requested.</p><h3>Your choices</h3><p>Reopen Privacy preferences in the footer to review or erase these records. Blocking browser storage does not prevent reading the menu. External links only open on request and follow the destination’s privacy policy.</p><p><a href="https://www.garanteprivacy.it/faq/cookie" target="_blank" rel="noopener noreferrer">Cookie guidance — Italian Data Protection Authority</a></p></div>`;
    return lang === 'it'
      ? `<div class="policy-body"><p>Aggiornata il 12 dicembre 2026 · informativa della demo</p><h3>Chi gestisce questa esperienza</h3><p>Memento Food è un locale immaginario di Memento Studio. Contatto del progetto: <a href="mailto:${esc(config.email)}">${esc(config.email)}</a>. Questa informativa descrive la demo: prima di usare il progetto per un’attività reale occorre inserire ragione sociale e indirizzo del titolare, fornitori e relativi accordi.</p><h3>Dati e finalità</h3><p>Carrello, lingua e scelte privacy sono gestiti sul tuo dispositivo per consentirti di usare le funzioni che richiedi. Il modulo non raccoglie nome, telefono, email, pagamenti o dati alimentari personali. Il riepilogo viene visualizzato solo nel tuo browser. I link a Instagram, Facebook e Google Maps aprono siti esterni solo quando li selezioni. </p><h3>Basi e destinatari</h3><p>Le funzioni locali servono a eseguire la tua richiesta; non vengono utilizzate per marketing. Quando il sito è online, il fornitore di hosting può trattare indirizzo IP e dati tecnici per erogazione e sicurezza del servizio. Titolare, base giuridica, tempi dei log, destinatari ed eventuali trasferimenti devono essere definiti e verificati nella configurazione di pubblicazione effettiva; non sono determinabili dall’anteprima offline.</p><h3>Conservazione e controllo</h3><p>I dati locali restano nel browser secondo i tempi indicati nella Cookie policy. Puoi cancellarli dalle preferenze privacy. Non sono sincronizzati con altri dispositivi. </p><h3>I tuoi diritti</h3><p>Per eventuali trattamenti online puoi chiedere accesso, rettifica, cancellazione, limitazione, opposizione e portabilità nei casi previsti dal GDPR; puoi revocare eventuali consensi con la stessa facilità con cui li hai forniti e presentare reclamo al Garante per la protezione dei dati personali. Per richieste relative al progetto usa il contatto sopra. Questa demo non effettua profilazione o decisioni automatizzate su persone.</p><p><a href="https://www.garanteprivacy.it/home/diritti" target="_blank" rel="noopener noreferrer">Diritti e informazioni — Garante Privacy</a></p></div>`
      : `<div class="policy-body"><p>Updated 12 December 2026 · demo privacy notice</p><h3>About this experience</h3><p>Memento Food is an imaginary venue by Memento Studio. Project contact: <a href="mailto:${esc(config.email)}">${esc(config.email)}</a>. Before real business use, the controller’s legal name and address, service providers and processing terms must be completed.</p><h3>Data and purposes</h3><p>Basket, language and privacy choices stay in your browser to deliver features you request. No name, phone, email, payment information or personal dietary data is collected by the site. Your summary is displayed only in your browser. The Instagram, Facebook and Google Maps links open external websites only when selected.</p><h3>Hosting and recipients</h3><p>When deployed online, the hosting provider may process IP addresses and technical logs for service delivery and security. The actual controller, legal basis, retention periods, recipients and any international transfers must be verified for the deployment; they cannot be established from this offline preview. Local features are not used for advertising.</p><h3>Retention and rights</h3><p>Local retention is explained in the Cookie policy; you can erase records in Privacy preferences. Local data is not synced between devices. For online processing, GDPR rights may include access, correction, erasure, restriction, objection and portability, consent withdrawal and complaint to the competent supervisory authority. Contact the project using the address above. This demo does not profile visitors or make automated decisions about people.</p></div>`;
  }
  document.addEventListener('click', (e) => {
    let b;
    if (e.target.closest('[data-cookie-save]')) {
      saveConsent();
      return;
    }
    if (e.target.closest('[data-cookie-settings]')) {
      openPreferences();
      return;
    }
    if ((b = e.target.closest('[data-policy]'))) {
      openPolicy(b.dataset.policy);
      return;
    }
    if (e.target.closest('[data-clear-local]')) {
      ['memento-food-reservations-v2', CONSENT_KEY, 'memento-food-cart-v1', 'memento-food-language'].forEach(
        (k) => memory.remove(k)
      );
      $('#privacy-status').textContent = t('cleared');
      document.dispatchEvent(new Event('memento-clear-local'));
      return;
    }
  });

  privacy.addEventListener('click', (e) => {
    if (e.target !== privacy) return;
    const box = privacy.getBoundingClientRect();
    if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
      privacy.close();
  });
  document.addEventListener('memento-language', (e) => (lang = e.detail));
}
