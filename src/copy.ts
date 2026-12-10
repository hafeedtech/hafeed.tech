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
  top: { fr: 'Revenir à l’accueil', en: 'Back to home' },
} satisfies Record<string, Localized>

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
