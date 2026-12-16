// Interface copy shared by the HTML view and the Markdown versions.

import { type NoteKind } from './articleMarkdown'
import { type Localized } from './content'

export const UI = {
  sections: { fr: 'Sections', en: 'Sections' },
  panels: { fr: 'Pages de la section', en: 'Pages in this section' },
  pageOf: { fr: 'Page', en: 'Page' },
  of: { fr: 'sur', en: 'of' },
  switchLanguage: { fr: 'Switch to English', en: 'Passer en français' },
  switchToDark: { fr: 'Passer en mode sombre', en: 'Switch to dark mode' },
  switchToLight: { fr: 'Passer en mode clair', en: 'Switch to light mode' },
  darkLabel: { fr: 'Sombre', en: 'Dark' },
  lightLabel: { fr: 'Clair', en: 'Light' },
  replayBrand: { fr: 'Rejouer', en: 'Replay' },
  aboutName: { fr: 'à propos de ce nom', en: 'about this name' },
  backHome: { fr: 'Retour à l’accueil', en: 'Back to home' },
  scrollHint: {
    fr: 'Faites défiler ou glissez pour découvrir',
    en: 'Scroll or swipe to explore',
  },
  discover: { fr: 'Découvrir mon accompagnement', en: 'See how I can help' },
  contactMe: { fr: 'Prendre contact', en: 'Get in touch' },
  rolesEyebrow: { fr: 'Accompagnement', en: 'What I do' },
  rolesTitle: {
    fr: 'Un seul interlocuteur, de la stratégie à la mise en ligne.',
    en: 'One partner, from strategy to launch.',
  },
  rolesLead: {
    fr: 'J’interviens sur quatre grands volets, seuls ou combinés selon votre besoin. Choisissez-en un, ou faites défiler pour tous les découvrir.',
    en: 'I work across four areas, on their own or combined to fit your needs. Pick one, or scroll to see them all.',
  },
  whatYouGet: { fr: 'Ce que je vous apporte', en: 'What you get' },
  seeAlso: { fr: 'Voir aussi', en: 'See also' },
  stackEyebrow: { fr: 'Technologies', en: 'Technologies' },
  stackTitle: {
    fr: 'Des outils éprouvés, choisis pour durer.',
    en: 'Proven tools, chosen to last.',
  },
  stackLead: {
    fr: 'Pas besoin d’être technicien pour me confier un projet. Voici simplement ce que j’utilise, et pourquoi.',
    en: 'You don’t need to be technical to work with me. Here is simply what I use, and why.',
  },
  logoHintHover: {
    fr: 'Cliquez sur un logo pour en savoir plus',
    en: 'Click a logo to learn more',
  },
  technologyEyebrow: { fr: 'Technologie', en: 'Technology' },
  escapeHint: { fr: 'Échap pour fermer', en: 'Press Esc to close' },
  logoHintTouch: {
    fr: 'Touchez un logo pour en savoir plus',
    en: 'Tap a logo to learn more',
  },
  closeDetail: { fr: 'Fermer la description', en: 'Close description' },
  closeLabel: { fr: 'Fermer', en: 'Close' },
  publicationsTitle: {
    fr: 'Articles & réflexions.',
    en: 'Articles & insights.',
  },
  publicationsLead: {
    fr: 'Des retours d’expérience, écrits pour les dirigeants comme pour les équipes.',
    en: 'Lessons from the field, written for leaders and teams alike.',
  },
  allArticles: { fr: 'Tous les articles', en: 'All articles' },
  articlesEyebrow: { fr: 'Articles', en: 'Writing' },
  newTab: { fr: '(nouvel onglet)', en: '(opens in a new tab)' },
  terminalLabel: { fr: 'Terminal', en: 'Terminal' },
  terminalClose: { fr: 'Fermer le terminal', en: 'Close the terminal' },
  terminalInput: { fr: 'Commande', en: 'Command' },
  terminalHint: {
    fr: 'Perdu ? Ouvrez le terminal : touche ` (ou ²), ou #terminal dans l’adresse.',
    en: 'Lost? Open the terminal: press ` (or ²), or add #terminal to the address.',
  },
  officialSite: { fr: 'Site officiel', en: 'Official website' },
  officialSiteOf: { fr: 'Site officiel de', en: 'Official website of' },
  skipToContent: { fr: 'Aller au contenu', en: 'Skip to content' },
  pauseCarousel: { fr: 'Pause', en: 'Pause' },
  playCarousel: { fr: 'Lecture', en: 'Play' },
  pauseCarouselLabel: {
    fr: 'Mettre en pause le défilement des logos',
    en: 'Pause the logo scrolling',
  },
  previousLogos: { fr: 'Logos précédents', en: 'Previous logos' },
  nextLogos: { fr: 'Logos suivants', en: 'Next logos' },
  carouselControls: { fr: 'Défilement des logos', en: 'Logo scrolling' },
  homeLink: {
    fr: 'hafeed.tech, retour à l’accueil',
    en: 'hafeed.tech, back to home',
  },
  previousShortFull: { fr: 'Précédent', en: 'Previous' },
  nextShortFull: { fr: 'Suivant', en: 'Next' },
  notFoundEyebrow: { fr: 'Erreur 404', en: 'Error 404' },
  notFoundTitle: { fr: 'Page introuvable.', en: 'Page not found.' },
  notFoundLead: {
    fr: 'Cette page n’existe pas ou a été déplacée. Voici où reprendre la visite.',
    en: 'This page doesn’t exist or has moved. Here is where to pick up the visit.',
  },
  notFoundDocumentTitle: { fr: 'Page introuvable', en: 'Page not found' },
  readingProgress: { fr: 'Progression de lecture', en: 'Reading progress' },
  minuteLeft: { fr: 'min restante', en: 'min left' },
  minutesLeft: { fr: 'min restantes', en: 'min left' },
  finishedReading: { fr: 'Lecture terminée', en: 'Finished' },
  // Code blocks in articles.
  diagram: { fr: 'Schéma', en: 'Diagram' },
  diagramPrefix: { fr: 'Schéma : ', en: 'Diagram: ' },
  plot: { fr: 'Figure', en: 'Figure' },
  plotPrefix: { fr: 'Figure : ', en: 'Figure: ' },
  codeFallbackTitle: { fr: 'Code', en: 'Code' },
  copyCode: { fr: 'Copier', en: 'Copy' },
  copyCodeLabel: { fr: 'Copier le code : ', en: 'Copy the code: ' },
  codeCopied: { fr: 'Copié', en: 'Copied' },
  codeCopyFailed: { fr: 'Échec', en: 'Failed' },
  codeCopiedStatus: {
    fr: 'Code copié dans le presse-papiers.',
    en: 'Code copied to the clipboard.',
  },
  codeCopyFailedStatus: {
    fr: 'La copie a échoué : sélectionnez le code pour le copier.',
    en: 'Copying failed: select the code to copy it.',
  },
  previousArticle: { fr: 'Article précédent', en: 'Previous article' },
  nextArticle: { fr: 'Article suivant', en: 'Next article' },
  clientsEyebrow: { fr: 'Références', en: 'Clients' },
  clientsTitle: {
    fr: 'Ils me font confiance.',
    en: 'They trust my work.',
  },
  clientsLead: {
    fr: 'Des grandes entreprises qui me font, ou m’ont fait, confiance.',
    en: 'Large companies that trust, or have trusted, my work.',
  },
  contactTitle: {
    fr: 'Parlons de votre projet.',
    en: 'Let’s talk about your project.',
  },
  contactLead: {
    fr: 'Un produit à lancer, une équipe à structurer, un système à moderniser ? Écrivez-moi.',
    en: 'A product to launch, a team to shape, a system to modernise? Write to me.',
  },
  photoCreditsIntro: {
    fr: 'Toutes les photos de ce site ont été prises à Paris.',
    en: 'Every photo on this site was taken in Paris.',
  },
  // Victor Hugo, « Paris » (introduction to the Paris-Guide, 1867), part
  // « Le Passé », section III. Public domain; only the author is displayed.
  parisQuote: {
    fr: 'Qui regarde au fond de Paris a le vertige.',
    en: 'Qui regarde au fond de Paris a le vertige.',
  },
  parisQuoteTranslation: {
    fr: '',
    en: '(Whoever looks into the depths of Paris grows dizzy.)',
  },
  photoCredits: {
    fr: 'Crédits photos (Wikimedia Commons)',
    en: 'Photo credits (Wikimedia Commons)',
  },
  sourceCode: { fr: 'Code source', en: 'Source code' },
  top: { fr: 'Revenir à l’accueil', en: 'Back to home' },
} satisfies Record<string, Localized>

// The privacy notice of the contact panel (`privacyView`). What it says about
// the audience measurement is what src/analytics.ts does and how the
// self-hosted Umami instance it reports to is set up: a Fly.io machine and a
// Neon database, both in Frankfurt. Change one, change the other.
//
// NOTE: Umami deletes nothing by itself. The six months are a promise the
// instance has to keep, by purging older statistics from its database.
export const PRIVACY = {
  title: { fr: 'Confidentialité', en: 'Privacy' },
  intro: {
    fr: 'Ce site n’utilise aucun cookie, aucune publicité et aucun formulaire. Responsable du traitement :',
    en: 'This site uses no cookie, no advertising and no form. Data controller:',
  },
  audienceTitle: { fr: 'Mesure d’audience', en: 'Audience measurement' },
  audienceText: {
    fr: 'Pour savoir quelles pages sont lues et d’où viennent les visites (le QR code d’une carte de visite, par exemple), ce site utilise Umami, un logiciel libre que j’administre moi-même. À chaque page vue, il reçoit l’adresse et le titre de la page, la page d’où vous venez, la taille de votre écran et la langue de votre navigateur. Il en déduit votre navigateur, votre système, le type d’appareil et une localisation approximative (pays, région, ville).',
    en: 'To know which pages are read and where visits come from (the QR code of a business card, for instance), this site uses Umami, free software that I run myself. With each page view it receives the address and the title of the page, the page you came from, the size of your screen and the language of your browser. From these it works out your browser, your system, the kind of device and an approximate location (country, region, city).',
  },
  addressTitle: { fr: 'Adresse IP', en: 'IP address' },
  addressText: {
    fr: 'Umami s’en sert le temps de calculer cette localisation et un identifiant de visiteur qui change chaque mois. Elle n’est pas conservée dans les statistiques, mais peut figurer dans les journaux techniques de mes hébergeurs.',
    en: 'Umami uses it for as long as it takes to work out this location and a visitor identifier that changes every month. It is not kept in the statistics, but may appear in the technical logs of my hosting providers.',
  },
  storageTitle: { fr: 'Hébergement et durée', en: 'Hosting and retention' },
  storageText: {
    fr: 'Les statistiques sont stockées dans l’Union européenne, à Francfort, et conservées six mois. Le serveur est hébergé par Fly.io et sa base de données par Neon, deux sociétés établies aux États-Unis : l’acheminement des requêtes et les journaux techniques peuvent passer par elles.',
    en: 'The statistics are stored in the European Union, in Frankfurt, and kept for six months. The server is hosted by Fly.io and its database by Neon, two companies established in the United States: request routing and technical logs may go through them.',
  },
  basisTitle: { fr: 'Base légale', en: 'Legal basis' },
  basisText: {
    fr: 'Cette mesure repose sur mon intérêt légitime à connaître la fréquentation du site. Elle ne sert ni à vous identifier ni à vous suivre sur d’autres sites.',
    en: 'This measurement rests on my legitimate interest in knowing how the site is visited. It serves neither to identify you nor to follow you on other sites.',
  },
  refusalTitle: { fr: 'Vous y opposer', en: 'Objecting to it' },
  refusalText: {
    fr: 'Vous pouvez désactiver la mesure sur cet appareil. Ce choix est enregistré dans votre navigateur.',
    en: 'You can turn the measurement off on this device. This choice is kept in your browser.',
  },
  refuse: {
    fr: 'Désactiver la mesure sur cet appareil',
    en: 'Turn the measurement off on this device',
  },
  accept: { fr: 'Réactiver la mesure', en: 'Turn the measurement back on' },
  refused: {
    fr: 'La mesure est désactivée sur cet appareil.',
    en: 'The measurement is off on this device.',
  },
  unsaved: {
    fr: 'Ce navigateur n’a pas pu enregistrer votre choix : la mesure reste active.',
    en: 'This browser could not keep your choice: the measurement stays on.',
  },
  othersTitle: { fr: 'Autres services', en: 'Other services' },
  othersText: {
    fr: 'Le site est hébergé par Cloudflare. Les polices sont chargées depuis Google Fonts et les photos depuis Wikimedia Commons. Pour afficher les pages, votre navigateur s’adresse à ces services, qui reçoivent votre adresse IP comme tout serveur web.',
    en: 'The site is hosted by Cloudflare. Fonts are loaded from Google Fonts and photos from Wikimedia Commons. To display the pages, your browser calls these services, which receive your IP address as any web server does.',
  },
  preferencesTitle: { fr: 'Vos préférences', en: 'Your preferences' },
  preferencesText: {
    fr: 'La langue et le thème que vous choisissez sont enregistrés dans votre navigateur et n’en sortent pas.',
    en: 'The language and the theme you choose are kept in your browser and never leave it.',
  },
  mailTitle: { fr: 'Courriel', en: 'Email' },
  mailText: {
    fr: 'Si vous m’écrivez, votre adresse et votre message ne servent qu’à vous répondre.',
    en: 'If you write to me, your address and your message are only used to answer you.',
  },
  rightsTitle: { fr: 'Vos droits', en: 'Your rights' },
  rightsText: {
    fr: 'Vous pouvez demander l’accès à vos données, leur rectification ou leur effacement, ou vous opposer à leur traitement, en m’écrivant. Les statistiques ne permettent pas de retrouver les visites d’une personne : pour elles, le bouton ci-dessus est le moyen de vous opposer. Vous pouvez aussi adresser une réclamation à la CNIL :',
    en: 'You can ask for access to your data, for its correction or its erasure, or object to its processing, by writing to me. The statistics do not allow the visits of one person to be found: for them, the button above is the way to object. You can also lodge a complaint with the CNIL, the French data protection authority:',
  },
  updated: {
    fr: 'Mise à jour : 16 décembre 2026',
    en: 'Updated: 16 December 2026',
  },
} satisfies Record<string, Localized>

// Where a complaint is lodged with the French data protection authority.
export const CNIL_COMPLAINT = {
  label: 'cnil.fr',
  url: 'https://www.cnil.fr/fr/plaintes',
} as const

// The name written on each kind of note of a diagram. `box` has none.
export const NOTE_KIND_NAMES: Readonly<Record<NoteKind, Localized>> = {
  event: { fr: 'Événement', en: 'Event' },
  command: { fr: 'Commande', en: 'Command' },
  actor: { fr: 'Acteur', en: 'Actor' },
  policy: { fr: 'Policy', en: 'Policy' },
  info: { fr: 'Information', en: 'Information' },
  view: { fr: 'Vue', en: 'View' },
  system: { fr: 'Système externe', en: 'External system' },
  constraint: { fr: 'Contrainte', en: 'Constraint' },
  hotspot: { fr: 'Point chaud', en: 'Hotspot' },
  screen: { fr: 'Écran', en: 'Screen' },
  state: { fr: 'État', en: 'State' },
  rejection: { fr: 'Refus', en: 'Rejection' },
  box: { fr: '', en: '' },
}
