// Two short notices. The menu stores only the cart and the selected language.
const copy = {
  it: {
    labels: ['Privacy', 'Cookie', 'Chiudi'],
    privacy: [
      'Memento Food è una demo di Memento Studio. Il carrello e le note restano nel browser. La demo non invia ordini né riceve pagamenti.',
      'Per mostrare e proteggere il sito, il servizio di hosting può registrare l’indirizzo IP e dati tecnici. I link esterni si aprono solo se li selezioni.',
      'Per informazioni o richieste sui tuoi dati, scrivi a'
    ],
    cookies: [
      'Il menù non installa cookie e non usa strumenti di analisi o pubblicità.',
      'Per ritrovare lingua e carrello, il browser li salva su questo dispositivo finché non li cancelli.',
      'Puoi rimuoverli dalle impostazioni del browser, alla voce Dati dei siti. Se blocchi il salvataggio, puoi comunque sfogliare il menù.'
    ]
  },
  en: {
    labels: ['Privacy', 'Cookies', 'Close'],
    privacy: [
      'Memento Food is a demo by Memento Studio. Your basket and notes stay in this browser. The demo sends no orders and takes no payments.',
      'Our hosting provider may record your IP address and technical data to run and protect the site. External links open only when you choose them.',
      'For questions or requests about your data, email'
    ],
    cookies: [
      'This menu uses no cookies, analytics or advertising.',
      'Your browser saves your language and basket on this device until you clear them.',
      'You can clear site data in your browser settings. You can still browse the menu with storage turned off.'
    ]
  },
  de: {
    labels: ['Datenschutz', 'Cookies', 'Schließen'],
    privacy: [
      'Memento Food ist eine Demo von Memento Studio. Warenkorb und Notizen bleiben im Browser. Die Demo sendet keine Bestellungen und verarbeitet keine Zahlungen.',
      'Der Hostingdienst kann für Betrieb und Sicherheit die IP-Adresse und technische Daten erfassen. Externe Links öffnen sich nur bei Auswahl.',
      'Bei Fragen oder Anliegen zu deinen Daten schreib uns an'
    ],
    cookies: [
      'Diese Speisekarte verwendet keine Cookies, Analysedienste oder Werbung.',
      'Der Browser speichert Sprache und Warenkorb auf diesem Gerät, bis du sie löschst.',
      'Du kannst die Websitedaten in den Browsereinstellungen löschen. Die Speisekarte lässt sich auch ohne Speicherung ansehen.'
    ]
  },
  fr: {
    labels: ['Confidentialité', 'Cookies', 'Fermer'],
    privacy: [
      'Memento Food est une démo de Memento Studio. Le panier et les notes restent dans le navigateur. Aucune commande ni aucun paiement ne sont transmis.',
      'Pour faire fonctionner et sécuriser le site, l’hébergeur peut enregistrer votre adresse IP et des données techniques. Les liens externes s’ouvrent à votre demande.',
      'Pour toute demande concernant vos données, écrivez à'
    ],
    cookies: [
      'Ce menu n’utilise ni cookies, ni outils de mesure d’audience, ni publicité.',
      'Le navigateur garde la langue et le panier sur cet appareil jusqu’à leur suppression.',
      'Vous pouvez effacer les données du site dans les paramètres du navigateur. Le menu reste accessible même si le stockage est bloqué.'
    ]
  },
  es: {
    labels: ['Privacidad', 'Cookies', 'Cerrar'],
    privacy: [
      'Memento Food es una demo de Memento Studio. La cesta y las notas se quedan en tu navegador. No se envían pedidos ni se realizan cobros.',
      'Para mostrar y proteger el sitio, el proveedor de alojamiento puede registrar tu IP y datos técnicos. Los enlaces externos solo se abren cuando los eliges.',
      'Si tienes preguntas o solicitudes sobre tus datos, escribe a'
    ],
    cookies: [
      'Este menú no utiliza cookies, herramientas de análisis ni publicidad.',
      'El navegador guarda el idioma y la cesta en este dispositivo hasta que los borres.',
      'Puedes borrar los datos del sitio en los ajustes del navegador. Si bloqueas el almacenamiento, puedes seguir viendo el menú.'
    ]
  }
};
export function initPrivacy({config, lang}) {
  const panel = document.getElementById('privacy-dialog');
  const links = [...document.querySelectorAll('footer [data-policy]')];
  let words;
  function localize(language) {
    words = copy[language] || copy.it;
    links.forEach((button,index) => { button.textContent = words.labels[index]; });
  }
  localize(lang);
  document.addEventListener('memento-language', e => localize(e.detail));
  links.forEach((button,i) => button.addEventListener('click', () => {
    const key = button.dataset.policy;
    panel.innerHTML = `<div class="sheet-heading">
      <h2 id="privacy-title">${words.labels[i]}</h2>
      <button class="icon-button" data-close-dialog aria-label="${words.labels[2]}" autofocus>
        <svg class="icon" aria-hidden="true"><use href="#i-close"/></svg>
      </button></div><div class="policy-body"></div>`;
    const content = panel.querySelector('.policy-body');
    for (const paragraph of words[key]) {
      const row = document.createElement('p');
      row.textContent = paragraph;
      content.appendChild(row);
    }
    if (key === 'privacy') {
      const mail = document.createElement('a');
      mail.href = 'mailto:' + config.email;
      mail.textContent = config.email;
      content.lastElementChild.append(' ',mail,'.');
    }
    panel.showModal();
    panel.scrollTop = 0;
  }));
  panel.addEventListener('click', e => {
    if (e.target !== panel) return;
    const rect = panel.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom)
      panel.close();
  });
}
