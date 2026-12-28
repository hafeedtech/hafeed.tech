import { Array, Schema } from 'effect'

import domainDrivenDesignEn from './articles/domain-driven-design-from-sticky-notes-to-code.en.md?raw'
import domainDrivenDesignFr from './articles/domain-driven-design-from-sticky-notes-to-code.fr.md?raw'
import riemannHypothesisEn from './articles/from-the-factorial-to-the-riemann-hypothesis.en.md?raw'
import riemannHypothesisFr from './articles/from-the-factorial-to-the-riemann-hypothesis.fr.md?raw'
import perceptronToXorEn from './articles/from-the-perceptron-to-xor.en.md?raw'
import perceptronToXorFr from './articles/from-the-perceptron-to-xor.fr.md?raw'
import generativeAiEn from './articles/generative-ai-without-the-hype.en.md?raw'
import generativeAiFr from './articles/generative-ai-without-the-hype.fr.md?raw'
import irrationalNumbersEn from './articles/irrational-numbers-and-the-golden-ratio.en.md?raw'
import irrationalNumbersFr from './articles/irrational-numbers-and-the-golden-ratio.fr.md?raw'
import quantizationEn from './articles/model-quantization-from-fp32-to-gguf.en.md?raw'
import quantizationFr from './articles/model-quantization-from-fp32-to-gguf.fr.md?raw'
import principalComponentsEn from './articles/principal-component-analysis.en.md?raw'
import principalComponentsFr from './articles/principal-component-analysis.fr.md?raw'
import { type Logo, fromImage } from './logos'

export const Language = Schema.Literals(['fr', 'en'])
export type Language = typeof Language.Type

export type Localized = Readonly<{ fr: string; en: string }>

export const localize = (language: Language, text: Localized): string =>
  text[language]

const both = (text: string): Localized => ({ fr: text, en: text })

// IDENTITY

// TODO: vérifier le nom affiché, l'accroche et les liens de contact.
export const IDENTITY = {
  name: 'Hafid HAFIDI',
  domain: 'hafeed.tech',
  headline: {
    fr: 'Direction technique, architecture & conception de produits numériques',
    en: 'Technology leadership, architecture & digital product building',
  },
  pitch: {
    fr: 'J’aide les entreprises à transformer leurs idées en produits numériques fiables, de la première esquisse jusqu’à des services utilisés au quotidien par des milliers de personnes.',
    en: 'I help companies turn their ideas into dependable digital products, from the first sketch to services used every day by thousands of people.',
  },
  email: 'contact@hafeed.tech',
} as const

// NAME CARD

// The card shown while the name on the home panel is hovered: first name and
// last name are one letter apart.
export const NAME_CARD = {
  title: {
    fr: 'Oui, à une lettre près.',
    en: 'Yes, one letter apart.',
  },
  distance: 'd(Hafid, Hafidi) = 1',
  body: {
    fr: 'Une distance de Levenshtein de 1 : le plus petit écart possible entre deux mots distincts.',
    en: 'A Levenshtein distance of 1: the smallest possible gap between two different words.',
  },
} as const

// SOCIAL LINKS

export type SocialLink = Readonly<{
  id: 'linkedin' | 'github' | 'x' | 'bluesky' | 'instagram' | 'huggingface'
  label: string
  url: string
}>

export const SOCIAL_LINKS: ReadonlyArray<SocialLink> = [
  {
    id: 'linkedin',
    label: 'LinkedIn',
    url: 'https://www.linkedin.com/in/hafid-hafidi/',
  },
  { id: 'github', label: 'GitHub', url: 'https://github.com/hafeedtech' },
  { id: 'x', label: 'X', url: 'https://x.com/hafeedtech_' },
  {
    id: 'bluesky',
    label: 'Bluesky',
    url: 'https://bsky.app/profile/hafeedtech.bsky.social',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    url: 'https://www.instagram.com/hafeed.tech_',
  },
  {
    id: 'huggingface',
    label: 'Hugging Face',
    url: 'https://huggingface.co/hafeedtech',
  },
]

// The public repository of the site. Its code is under the AGPL, which wants
// whoever uses the site to be offered its source: hence a link on the site.
export const SOURCE_CODE_URL = 'https://github.com/hafeedtech/hafeed.tech'

// "https://www.kering.com/" → "kering.com", for display.
export const displayDomain = (url: string): string =>
  url
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .replace(/\/+$/, '')

export const isPlaceholderLink = (url: string): boolean => url.includes('TODO')

// Links that are filled in: the only ones exposed to search engines and LLMs.
export const PUBLIC_SOCIAL_LINKS: ReadonlyArray<SocialLink> = Array.filter(
  SOCIAL_LINKS,
  link => !isPlaceholderLink(link.url),
)

// SECTIONS

// One per column of the grid (src/grid.ts), and per entry of the footer. The
// expertise section holds the roles, the technologies and the clients.
export type SectionId = 'home' | 'expertise' | 'publications' | 'contact'

export type Section = Readonly<{ id: SectionId; label: Localized }>

export const SECTIONS: ReadonlyArray<Section> = [
  { id: 'home', label: { fr: 'Accueil', en: 'Home' } },
  { id: 'expertise', label: both('Expertise') },
  { id: 'publications', label: { fr: 'Articles', en: 'Writing' } },
  { id: 'contact', label: both('Contact') },
]

// ROLES

export type Role = Readonly<{
  id: string
  title: Localized
  promise: Localized
  benefits: ReadonlyArray<Localized>
  keywords: ReadonlyArray<Localized>
}>

export const ROLES: ReadonlyArray<Role> = [
  {
    id: 'leadership',
    title: { fr: 'Direction technique', en: 'Technology leadership' },
    promise: {
      fr: 'Une vision technique claire et des équipes qui livrent, à temps plein ou à temps partagé.',
      en: 'A clear technical vision and teams that deliver, full-time or fractional.',
    },
    benefits: [
      {
        fr: 'Une feuille de route technique alignée sur vos objectifs business',
        en: 'A technology roadmap aligned with your business goals',
      },
      {
        fr: 'Des équipes recrutées, structurées et accompagnées dans leur progression',
        en: 'Teams that are hired, structured and supported as they grow',
      },
      {
        fr: 'Des décisions d’investissement éclairées : construire, acheter ou s’associer',
        en: 'Informed investment decisions: build, buy or partner',
      },
      {
        fr: 'Une intervention à temps partagé : audit, due diligence, levée de fonds',
        en: 'Fractional involvement: audits, due diligence, fundraising',
      },
    ],
    keywords: [
      { fr: 'Stratégie', en: 'Strategy' },
      { fr: 'Leadership', en: 'Leadership' },
      { fr: 'Temps partagé', en: 'Fractional' },
    ],
  },
  {
    id: 'architecture',
    title: { fr: 'Architecture & cloud', en: 'Architecture & cloud' },
    promise: {
      fr: 'Des fondations solides, intégrées à votre système d’information, qui tiennent la charge.',
      en: 'Solid foundations, integrated with your existing systems, that handle the load.',
    },
    benefits: [
      {
        fr: 'Un système découpé en briques claires, qui évolue sans tout reconstruire',
        en: 'A system built from clear blocks that evolves without a rewrite',
      },
      {
        fr: 'Une intégration propre à votre SI, sécurité et RGPD pris en compte dès le départ',
        en: 'Clean integration with your systems, with security and GDPR built in from day one',
      },
      {
        fr: 'Des services toujours disponibles et des mises en ligne sans interruption',
        en: 'Services that stay up and releases with no downtime',
      },
      {
        fr: 'Une facture cloud optimisée et maîtrisée',
        en: 'An optimised, controlled cloud bill',
      },
    ],
    keywords: [
      { fr: 'Pérennité', en: 'Longevity' },
      { fr: 'Sécurité', en: 'Security' },
      { fr: 'Cloud', en: 'Cloud' },
    ],
  },
  {
    id: 'product',
    title: {
      fr: 'Conception & développement produit',
      en: 'Product design & development',
    },
    promise: {
      fr: 'De l’idée au produit que vos utilisateurs adoptent, livré dans les délais.',
      en: 'From idea to a product your users adopt, delivered on time.',
    },
    benefits: [
      {
        fr: 'Un premier produit testable en quelques semaines',
        en: 'A first testable product within weeks',
      },
      {
        fr: 'Des applications web et mobiles soignées, testées et fiables',
        en: 'Polished, tested and reliable web and mobile applications',
      },
      {
        fr: 'Un cadrage précis, un budget maîtrisé et des livraisons régulières',
        en: 'Precise scoping, a controlled budget and regular releases',
      },
      {
        fr: 'Une passation propre à vos équipes internes',
        en: 'A clean handover to your in-house teams',
      },
    ],
    keywords: [
      { fr: 'Lancement', en: 'Launch' },
      { fr: 'Qualité', en: 'Quality' },
      { fr: 'Délais', en: 'Deadlines' },
    ],
  },
  {
    id: 'ai',
    title: { fr: 'Intelligence artificielle', en: 'Artificial intelligence' },
    promise: {
      fr: 'Une IA utile, intégrée à vos produits et à vos métiers.',
      en: 'Useful AI, built into your products and your teams’ work.',
    },
    benefits: [
      {
        fr: 'Des assistants qui s’appuient sur vos propres documents',
        en: 'Assistants grounded in your own documents',
      },
      {
        fr: 'L’automatisation des tâches répétitives',
        en: 'Automation of repetitive tasks',
      },
      {
        fr: 'Des modèles sur mesure, évalués et suivis dans le temps',
        en: 'Custom models, evaluated and monitored over time',
      },
    ],
    keywords: [
      { fr: 'IA générative', en: 'Generative AI' },
      { fr: 'Automatisation', en: 'Automation' },
      { fr: 'Données', en: 'Data' },
    ],
  },
]

// TECHNOLOGIES

export type Technology = Readonly<{
  id: string
  name: string
  // Official website, opened from the logo overlay.
  url: string
  description: Localized
  logo: Logo
}>

// Official full-colour logos (mostly from devicon), shown the same in both
// themes. `invertOnDark` is for dark artwork that would vanish on the dark
// background; the inversion keeps hues.
const techLogo = (
  file: string,
  options: Readonly<{ invertOnDark?: boolean }> = {},
): Logo =>
  fromImage(`/logos/tech/${file}.svg`, {
    keepTones: true,
    isWordmark: false,
    invertOnDark: options.invertOnDark ?? false,
  })

export const TECHNOLOGIES: ReadonlyArray<Technology> = [
  {
    id: 'typescript',
    name: 'TypeScript',
    url: 'https://www.typescriptlang.org',
    description: {
      fr: 'Le langage qui rend les applications web plus sûres et plus faciles à maintenir : les erreurs sont détectées avant d’arriver chez vos utilisateurs.',
      en: 'The language that makes web applications safer and easier to maintain: mistakes are caught before they reach your users.',
    },
    logo: techLogo('typescript'),
  },
  {
    id: 'react',
    name: 'React',
    url: 'https://react.dev',
    description: {
      fr: 'La technologie derrière une grande partie du web moderne, pour des interfaces fluides et agréables.',
      en: 'The technology behind much of the modern web, for smooth and pleasant interfaces.',
    },
    logo: techLogo('react'),
  },
  {
    id: 'effect',
    name: 'Effect',
    url: 'https://effect.website',
    description: {
      fr: 'Une boîte à outils pour des applications robustes, qui gèrent les erreurs et les imprévus au lieu de les subir.',
      en: 'A toolkit for robust applications that handle errors and the unexpected instead of suffering them.',
    },
    logo: fromImage('/logos/effect.svg', {
      keepTones: true,
      invertOnDark: true,
    }),
  },
  {
    id: 'alchemy',
    name: 'Alchemy',
    url: 'https://alchemy.run',
    description: {
      fr: 'L’infrastructure cloud décrite en TypeScript, dans le même code que l’application : des déploiements reproductibles et sans surprise.',
      en: 'Cloud infrastructure written in TypeScript, alongside the application code: deployments that are repeatable and free of surprises.',
    },
    logo: fromImage('/logos/alchemy.svg', {
      keepTones: true,
      invertOnDark: true,
    }),
  },
  {
    id: 'tailwindcss',
    name: 'Tailwind CSS',
    url: 'https://tailwindcss.com',
    description: {
      fr: 'Pour donner rapidement un design soigné et cohérent à toutes vos pages.',
      en: 'To give every page a polished, consistent design, quickly.',
    },
    logo: techLogo('tailwindcss'),
  },
  {
    id: 'threejs',
    name: 'Three.js',
    url: 'https://threejs.org',
    description: {
      fr: 'De la 3D interactive directement dans le navigateur : configurateurs produits, visualisations et expériences immersives.',
      en: 'Interactive 3D right in the browser: product configurators, visualisations and immersive experiences.',
    },
    logo: techLogo('threejs', { invertOnDark: true }),
  },
  {
    id: 'tanstackquery',
    name: 'TanStack Query',
    url: 'https://tanstack.com',
    description: {
      fr: 'Des écrans qui restent à jour et réactifs, même quand les données viennent de plusieurs services.',
      en: 'Screens that stay up to date and responsive, even when data comes from several services.',
    },
    logo: techLogo('tanstack'),
  },
  {
    id: 'vite',
    name: 'Vite',
    url: 'https://vite.dev',
    description: {
      fr: 'L’outil qui rend le développement rapide : chaque modification s’affiche instantanément, et la mise en ligne est optimisée.',
      en: 'The tool that keeps development fast: every change shows up instantly, and releases are optimised.',
    },
    logo: techLogo('vite'),
  },
  {
    id: 'vitest',
    name: 'Vitest',
    url: 'https://vitest.dev',
    description: {
      fr: 'Des tests automatiques rapides, pour livrer souvent sans casser ce qui fonctionne déjà.',
      en: 'Fast automated tests, to ship often without breaking what already works.',
    },
    logo: techLogo('vitest'),
  },
  {
    id: 'nodejs',
    name: 'Node.js',
    url: 'https://nodejs.org',
    description: {
      fr: 'Les serveurs et services qui font tourner vos applications en coulisses.',
      en: 'The servers and services that power your applications behind the scenes.',
    },
    logo: techLogo('nodejs'),
  },
  {
    id: 'bun',
    name: 'Bun',
    url: 'https://bun.sh',
    description: {
      fr: 'Un environnement JavaScript tout-en-un et très rapide : installation, tests et serveur en un seul outil.',
      en: 'A very fast, all-in-one JavaScript runtime: installs, tests and servers in a single tool.',
    },
    logo: techLogo('bun'),
  },
  {
    id: 'nestjs',
    name: 'NestJS',
    url: 'https://nestjs.com',
    description: {
      fr: 'Un cadre structuré pour des serveurs Node.js solides, faciles à faire évoluer par plusieurs équipes.',
      en: 'A structured framework for solid Node.js servers that several teams can grow over time.',
    },
    logo: techLogo('nestjs'),
  },
  {
    id: 'rust',
    name: 'Rust',
    url: 'https://www.rust-lang.org',
    description: {
      fr: 'Pour les services où chaque milliseconde et chaque octet comptent : très rapides, économes et sans plantages mémoire.',
      en: 'For services where every millisecond and every byte counts: very fast, lean and free of memory crashes.',
    },
    logo: techLogo('rust', { invertOnDark: true }),
  },
  {
    id: 'go',
    name: 'Go',
    url: 'https://go.dev',
    description: {
      fr: 'Des services backend simples, rapides et peu gourmands, qui tiennent la charge sans complexité.',
      en: 'Simple, fast and lightweight backend services that handle the load without complexity.',
    },
    logo: techLogo('go'),
  },
  {
    id: 'graphql',
    name: 'GraphQL',
    url: 'https://graphql.org',
    description: {
      fr: 'Une façon efficace de faire dialoguer vos applications avec vos données.',
      en: 'An efficient way for your applications to talk to your data.',
    },
    logo: techLogo('graphql'),
  },
  {
    id: 'prisma',
    name: 'Prisma',
    url: 'https://www.prisma.io',
    description: {
      fr: 'Un accès à la base de données sûr et lisible, avec des évolutions du schéma maîtrisées.',
      en: 'Safe, readable database access, with controlled schema changes.',
    },
    logo: techLogo('prisma', { invertOnDark: true }),
  },
  {
    id: 'drizzle',
    name: 'Drizzle ORM',
    url: 'https://orm.drizzle.team',
    description: {
      fr: 'Une alternative légère pour parler à la base de données en TypeScript, au plus près du SQL.',
      en: 'A lightweight way to talk to the database in TypeScript, staying close to SQL.',
    },
    logo: techLogo('drizzle'),
  },
  {
    id: 'reactnative',
    name: 'React Native',
    url: 'https://reactnative.dev',
    description: {
      fr: 'Des applications iOS et Android natives à partir d’une seule base de code, partagée avec le web.',
      en: 'Native iOS and Android apps from a single codebase, shared with the web.',
    },
    logo: techLogo('react'),
  },
  {
    id: 'expo',
    name: 'Expo',
    url: 'https://expo.dev',
    description: {
      fr: 'Pour publier et mettre à jour vos applications mobiles plus vite, sans attendre chaque validation des stores.',
      en: 'To publish and update your mobile apps faster, without waiting on every app store review.',
    },
    logo: techLogo('expo', { invertOnDark: true }),
  },
  {
    id: 'flutter',
    name: 'Flutter',
    url: 'https://flutter.dev',
    description: {
      fr: 'Des applications mobiles soignées et performantes sur iOS et Android, avec une seule équipe.',
      en: 'Polished, fast mobile apps on iOS and Android, built by a single team.',
    },
    logo: techLogo('flutter'),
  },
  {
    id: 'python',
    name: 'Python',
    url: 'https://www.python.org',
    description: {
      fr: 'Le langage de référence pour exploiter vos données et automatiser les tâches répétitives.',
      en: 'The go-to language for making use of your data and automating repetitive tasks.',
    },
    logo: techLogo('python'),
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    url: 'https://fastapi.tiangolo.com',
    description: {
      fr: 'Pour exposer rapidement des services, notamment d’intelligence artificielle, à vos applications.',
      en: 'To quickly make services, including AI, available to your applications.',
    },
    logo: techLogo('fastapi'),
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    url: 'https://www.postgresql.org',
    description: {
      fr: 'Une base de données fiable et éprouvée pour conserver vos informations en toute sécurité.',
      en: 'A reliable, proven database to keep your information safe.',
    },
    logo: techLogo('postgresql'),
  },
  {
    id: 'bigquery',
    name: 'BigQuery',
    url: 'https://cloud.google.com',
    description: {
      fr: 'Un entrepôt de données pour analyser de gros volumes en quelques secondes et alimenter vos tableaux de bord.',
      en: 'A data warehouse to analyse large volumes in seconds and feed your dashboards.',
    },
    logo: techLogo('bigquery'),
  },
  {
    id: 'airflow',
    name: 'Apache Airflow',
    url: 'https://airflow.apache.org',
    description: {
      fr: 'L’orchestration de vos flux de données : chaque traitement s’exécute au bon moment, et les erreurs sont visibles.',
      en: 'Orchestrating your data pipelines: every job runs at the right time, and failures are visible.',
    },
    logo: techLogo('airflow'),
  },
  {
    id: 'dbt',
    name: 'dbt',
    url: 'https://www.getdbt.com',
    description: {
      fr: 'Des données transformées, documentées et testées, pour que tout le monde se fie aux mêmes chiffres.',
      en: 'Transformed, documented and tested data, so everyone trusts the same numbers.',
    },
    logo: techLogo('dbt'),
  },
  {
    id: 'pytorch',
    name: 'PyTorch',
    url: 'https://pytorch.org',
    description: {
      fr: 'L’outil des chercheurs pour créer des intelligences artificielles sur mesure.',
      en: 'The researchers’ tool for building custom artificial intelligence.',
    },
    logo: techLogo('pytorch'),
  },
  {
    id: 'mlx',
    name: 'MLX',
    url: 'https://mlx-framework.org',
    description: {
      fr: 'Le framework d’Apple pour entraîner et faire tourner des modèles d’IA directement sur Mac, sans envoyer vos données dans le cloud.',
      en: 'Apple’s framework for training and running AI models right on a Mac, without sending your data to the cloud.',
    },
    // A wordmark, and a PNG: Apple publishes no vector version.
    logo: fromImage('/logos/tech/mlx.png', {
      keepTones: true,
      invertOnDark: true,
    }),
  },
  {
    id: 'huggingface',
    name: 'Hugging Face',
    url: 'https://huggingface.co',
    description: {
      fr: 'L’accès aux meilleurs modèles d’IA open source, à adapter à vos données et à héberger chez vous.',
      en: 'Access to the best open-source AI models, to adapt to your data and host yourself.',
    },
    logo: techLogo('huggingface'),
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.com',
    description: {
      fr: 'Le modèle d’IA d’Anthropic, pour des assistants et des agents fiables intégrés à vos outils.',
      en: 'Anthropic’s AI model, for reliable assistants and agents built into your tools.',
    },
    logo: techLogo('claude'),
  },
  {
    id: 'codex',
    name: 'Codex',
    url: 'https://openai.com',
    description: {
      fr: 'L’agent de programmation d’OpenAI, qui accélère le développement sans sacrifier la relecture.',
      en: 'OpenAI’s coding agent, which speeds up development without skipping review.',
    },
    logo: techLogo('codex'),
  },
  {
    id: 'opencode',
    name: 'OpenCode',
    url: 'https://opencode.ai',
    description: {
      fr: 'Un agent de programmation open source, utilisable avec le modèle d’IA de son choix, directement dans le terminal.',
      en: 'An open-source coding agent that works with the AI model of your choice, right in the terminal.',
    },
    logo: techLogo('opencode', { invertOnDark: true }),
  },
  {
    id: 'git',
    name: 'Git',
    url: 'https://git-scm.com',
    description: {
      fr: 'L’historique complet de votre code : chaque changement est tracé, relu et réversible.',
      en: 'The full history of your code: every change is tracked, reviewed and reversible.',
    },
    logo: techLogo('git'),
  },
  {
    id: 'docker',
    name: 'Docker',
    url: 'https://www.docker.com',
    description: {
      fr: 'Pour que vos applications fonctionnent de la même façon partout, du poste du développeur à la production.',
      en: 'So your applications run the same everywhere, from a developer’s laptop to production.',
    },
    logo: techLogo('docker', { invertOnDark: true }),
  },
  {
    id: 'kubernetes',
    name: 'Kubernetes',
    url: 'https://kubernetes.io',
    description: {
      fr: 'Pour garder vos services disponibles et absorber les pics de fréquentation automatiquement.',
      en: 'To keep your services available and absorb traffic peaks automatically.',
    },
    logo: techLogo('kubernetes'),
  },
  {
    id: 'terraform',
    name: 'Terraform',
    url: 'https://www.terraform.io',
    description: {
      fr: 'Votre infrastructure décrite dans du code : reproductible, relue et versionnée comme le reste.',
      en: 'Your infrastructure described in code: repeatable, reviewed and versioned like everything else.',
    },
    logo: techLogo('terraform'),
  },
  {
    id: 'googlecloud',
    name: 'Google Cloud',
    url: 'https://cloud.google.com',
    description: {
      fr: 'L’hébergement de vos applications dans le cloud, au plus près de vos utilisateurs.',
      en: 'Hosting your applications in the cloud, close to your users.',
    },
    logo: techLogo('googlecloud'),
  },
  {
    id: 'cloudflare',
    name: 'Cloudflare',
    url: 'https://www.cloudflare.com',
    description: {
      fr: 'Des sites rapides partout dans le monde et protégés contre les attaques.',
      en: 'Fast websites all over the world, protected against attacks.',
    },
    logo: techLogo('cloudflare'),
  },
  {
    id: 'nginx',
    name: 'NGINX',
    url: 'https://nginx.org',
    description: {
      fr: 'Le serveur web qui distribue le trafic vers vos applications, de façon rapide et sécurisée.',
      en: 'The web server that routes traffic to your applications, quickly and securely.',
    },
    logo: techLogo('nginx'),
  },
  {
    id: 'grafana',
    name: 'Grafana',
    url: 'https://grafana.com',
    description: {
      fr: 'Des tableaux de bord pour suivre la santé de vos services en temps réel et réagir avant vos utilisateurs.',
      en: 'Dashboards to follow the health of your services in real time and react before your users notice.',
    },
    logo: techLogo('grafana'),
  },
  {
    id: 'sentry',
    name: 'Sentry',
    url: 'https://sentry.io',
    description: {
      fr: 'Chaque erreur rencontrée par vos utilisateurs est remontée, avec ce qu’il faut pour la corriger vite.',
      en: 'Every error your users hit is reported, with what it takes to fix it fast.',
    },
    logo: techLogo('sentry', { invertOnDark: true }),
  },
]

// ARTICLES

export type Article = Readonly<{
  slug: string
  title: Localized
  summary: Localized
  // ISO date (YYYY-MM-DD).
  datePublished: string
  // Markdown body, see src/articleMarkdown.ts for the supported subset.
  body: Localized
}>

// TODO: relire et personnaliser les articles, ajuster les dates.
// Most recent first.
export const ARTICLES: ReadonlyArray<Article> = [
  {
    slug: 'model-quantization-from-fp32-to-gguf',
    title: {
      fr: 'La quantization des modèles, de FP32 à GGUF',
      en: 'Model quantization, from FP32 to GGUF',
    },
    summary: {
      fr: 'FP32, BF16, INT4, GPTQ, GGUF, Q4_K_M : le vocabulaire de la quantization expliqué simplement, avec un exemple à la main et un lexique.',
      en: 'FP32, BF16, INT4, GPTQ, GGUF, Q4_K_M: the vocabulary of quantization explained simply, with an example by hand and a glossary.',
    },
    datePublished: '2026-12-28',
    body: {
      fr: quantizationFr,
      en: quantizationEn,
    },
  },
  {
    slug: 'principal-component-analysis',
    title: {
      fr: 'L’ACP : moins de nombres, presque les mêmes données',
      en: 'PCA: fewer numbers, almost the same data',
    },
    summary: {
      fr: 'La réduction de dimension par l’analyse en composantes principales (ACP) : les rappels utiles, l’algorithme à la main, puis des manchots et des chiffres.',
      en: 'Dimensionality reduction with principal component analysis (PCA): the basics it needs, the algorithm by hand, then penguins and handwritten digits.',
    },
    datePublished: '2026-12-27',
    body: {
      fr: principalComponentsFr,
      en: principalComponentsEn,
    },
  },
  {
    slug: 'from-the-perceptron-to-xor',
    title: {
      fr: 'Du perceptron à XOR : un réseau de neurones en neuf paramètres',
      en: 'From the perceptron to XOR: a neural network in nine parameters',
    },
    summary: {
      fr: 'Un petit réseau de neurones expliqué pas à pas : perceptron, fonction XOR, gradient, rétropropagation, puis le même modèle en MLX et en PyTorch.',
      en: 'A small neural network explained step by step: the perceptron, the XOR function, gradients, backpropagation, then the same model in MLX and PyTorch.',
    },
    datePublished: '2026-12-26',
    body: {
      fr: perceptronToXorFr,
      en: perceptronToXorEn,
    },
  },
  {
    slug: 'irrational-numbers-and-the-golden-ratio',
    title: {
      fr: 'Les nombres irrationnels et le nombre d’or',
      en: 'Irrational numbers and the golden ratio',
    },
    summary: {
      fr: 'De √2 aux fractions continues, en passant par e, π et les nombres transcendants : pourquoi le nombre d’or est le plus irrationnel de tous.',
      en: 'From √2 to continued fractions, by way of e, π and transcendental numbers: why the golden ratio is the most irrational number of all.',
    },
    datePublished: '2026-12-26',
    body: {
      fr: irrationalNumbersFr,
      en: irrationalNumbersEn,
    },
  },
  {
    slug: 'from-the-factorial-to-the-riemann-hypothesis',
    title: {
      fr: 'De la factorielle à l’hypothèse de Riemann',
      en: 'From the factorial to the Riemann hypothesis',
    },
    summary: {
      fr: 'La factorielle, la fonction Gamma, la fonction dzêta et ses zéros : ce que dit l’hypothèse de Riemann, et ce que vaut sa preuve formelle de 2026.',
      en: 'The factorial, the Gamma function, the zeta function and its zeros: what the Riemann hypothesis says, and what its 2026 formal proof is worth.',
    },
    datePublished: '2026-12-10',
    body: {
      fr: riemannHypothesisFr,
      en: riemannHypothesisEn,
    },
  },
  {
    slug: 'domain-driven-design-from-sticky-notes-to-code',
    title: {
      fr: 'Domain-Driven Design, du post-it au code',
      en: 'Domain-Driven Design: from sticky notes to code',
    },
    summary: {
      fr: 'Event Storming avec le métier, Event Modeling, context mapping, puis commandes, événements et agrégats en TypeScript : le DDD de l’atelier jusqu’aux tests.',
      en: 'Event Storming with the business, Event Modeling, context mapping, then commands, events and aggregates in TypeScript: DDD from the workshop to the tests.',
    },
    datePublished: '2026-12-09',
    body: {
      fr: domainDrivenDesignFr,
      en: domainDrivenDesignEn,
    },
  },
  {
    slug: 'generative-ai-without-the-hype',
    title: {
      fr: 'L’IA générative en entreprise, sans le battage',
      en: 'Generative AI in business, without the hype',
    },
    summary: {
      fr: 'Ce que l’IA générative fait bien et mal, des cas d’usage concrets, leurs coûts et leurs risques, et une démarche en quatre étapes.',
      en: 'What generative AI does well and badly, concrete use cases, their costs and risks, and a four-step approach.',
    },
    datePublished: '2026-12-06',
    body: {
      fr: generativeAiFr,
      en: generativeAiEn,
    },
  },
]

// CLIENTS

export type Client = Readonly<{
  id: string
  name: string
  // Official website, opened from the logo overlay.
  url: string
  sector: Localized
  description: Localized
  logo: Logo
}>

export const CLIENTS: ReadonlyArray<Client> = [
  {
    id: 'kering',
    name: 'Kering',
    url: 'https://www.kering.com',
    sector: { fr: 'Luxe', en: 'Luxury' },
    description: {
      fr: 'Groupe international de luxe basé à Paris, qui réunit des maisons de mode, de maroquinerie et de joaillerie parmi les plus célèbres au monde.',
      en: 'A Paris-based global luxury group bringing together some of the world’s best-known fashion, leather goods and jewellery houses.',
    },
    logo: fromImage('/logos/kering.svg', { invertOnDark: true }),
  },
  {
    id: 'saint-laurent',
    name: 'Saint Laurent',
    url: 'https://www.ysl.com',
    sector: { fr: 'Luxe', en: 'Luxury' },
    description: {
      fr: 'Maison de couture parisienne fondée par Yves Saint Laurent en 1961 (YSL), icône de la mode et du prêt-à-porter de luxe, membre du groupe Kering.',
      en: 'The Parisian couture house founded by Yves Saint Laurent in 1961 (YSL), an icon of fashion and luxury ready-to-wear, part of the Kering group.',
    },
    logo: fromImage('/logos/saint-laurent.svg', { invertOnDark: true }),
  },
  {
    id: 'alexander-mcqueen',
    name: 'Alexander McQueen',
    url: 'https://www.alexandermcqueen.com',
    sector: { fr: 'Luxe', en: 'Luxury' },
    description: {
      fr: 'Maison de mode britannique fondée à Londres en 1992, connue pour sa coupe d’exception et ses créations audacieuses, membre du groupe Kering.',
      en: 'A British fashion house founded in London in 1992, known for its exceptional tailoring and bold designs, part of the Kering group.',
    },
    logo: fromImage('/logos/alexander-mcqueen.svg', { invertOnDark: true }),
  },
  {
    id: 'balenciaga',
    name: 'Balenciaga',
    url: 'https://www.balenciaga.com',
    sector: { fr: 'Luxe', en: 'Luxury' },
    description: {
      fr: 'Maison de couture fondée par Cristóbal Balenciaga, installée à Paris depuis 1937 et réputée pour ses silhouettes architecturales, membre du groupe Kering.',
      en: 'The couture house founded by Cristóbal Balenciaga, based in Paris since 1937 and known for its architectural silhouettes, part of the Kering group.',
    },
    logo: fromImage('/logos/balenciaga.svg', { invertOnDark: true }),
  },
  {
    id: 'bottega-veneta',
    name: 'Bottega Veneta',
    url: 'https://www.bottegaveneta.com',
    sector: { fr: 'Luxe', en: 'Luxury' },
    description: {
      fr: 'Maison italienne fondée à Vicence en 1966, célèbre pour son cuir tressé « intrecciato » et son luxe discret, membre du groupe Kering.',
      en: 'An Italian house founded in Vicenza in 1966, famous for its woven “intrecciato” leather and understated luxury, part of the Kering group.',
    },
    logo: fromImage('/logos/bottega-veneta.svg', { invertOnDark: true }),
  },
  {
    id: 'engie',
    name: 'Engie',
    url: 'https://www.engie.com',
    sector: { fr: 'Énergie', en: 'Energy' },
    description: {
      fr: 'Groupe mondial de l’énergie, acteur majeur de l’électricité, du gaz et des énergies renouvelables.',
      en: 'A global energy group, a major player in electricity, gas and renewable energy.',
    },
    logo: fromImage('/logos/engie.svg'),
  },
  {
    id: 'saint-gobain',
    name: 'Saint-Gobain',
    url: 'https://www.saint-gobain.com',
    sector: { fr: 'Industrie & construction', en: 'Industry & construction' },
    description: {
      fr: 'Groupe industriel français fondé en 1665, leader mondial des matériaux et solutions pour une construction légère et durable.',
      en: 'A French industrial group founded in 1665, a world leader in materials and solutions for light and sustainable construction.',
    },
    logo: fromImage('/logos/saint-gobain.svg'),
  },
  {
    id: 'harmonie-mutuelle',
    name: 'Harmonie Mutuelle',
    url: 'https://www.harmonie-mutuelle.fr',
    sector: { fr: 'Assurance santé', en: 'Health insurance' },
    description: {
      fr: 'L’une des premières mutuelles santé de France, qui protège plusieurs millions de personnes et d’entreprises.',
      en: 'One of France’s leading health mutual insurers, covering millions of people and businesses.',
    },
    logo: fromImage('/logos/harmonie-mutuelle.svg'),
  },
  {
    id: 'monoprix',
    name: 'Monoprix',
    url: 'https://www.monoprix.fr',
    sector: { fr: 'Distribution', en: 'Retail' },
    description: {
      fr: 'Enseigne de commerce de centre-ville emblématique, présente dans des centaines de villes françaises.',
      en: 'An iconic French city-centre retailer, present in hundreds of towns across France.',
    },
    logo: fromImage('/logos/monoprix.svg'),
  },
  {
    id: 'acrion',
    name: 'Acrion',
    url: 'https://acrion.fr',
    sector: { fr: 'Conseil IA', en: 'AI consulting' },
    description: {
      fr: 'Cabinet de conseil « IA native » : IA & data, solutions IT et transformation digitale, avec une approche responsable et bas carbone.',
      en: 'An “AI-native” consulting firm: AI & data, IT solutions and digital transformation, with a responsible, low-carbon approach.',
    },
    logo: fromImage('/logos/acrion.svg', { invertOnDark: true }),
  },
]
