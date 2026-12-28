import { Array, Option, pipe } from 'effect'

import { type Localized } from './content'

export type Photo = Readonly<{
  url: string
  sourceUrl: string
  place: Localized
  author: string
  license: string
  // CSS object-position: the part of the photo kept when it is cropped,
  // e.g. a wide panorama in the tall split column.
  focus: string
}>

type CommonsFile = Readonly<{
  hashPath: string
  fileName: string
  width: 1920 | 3840
  place: Localized
  author: string
  license: string
  focus?: string
}>

const COMMONS_THUMB = 'https://upload.wikimedia.org/wikipedia/commons/thumb'
const COMMONS_FILE_PAGE = 'https://commons.wikimedia.org/wiki/File:'

const fromCommons = (file: CommonsFile): Photo => ({
  url: `${COMMONS_THUMB}/${file.hashPath}/${file.fileName}/${file.width}px-${file.fileName}`,
  sourceUrl: `${COMMONS_FILE_PAGE}${file.fileName}`,
  place: file.place,
  author: file.author,
  license: file.license,
  focus: file.focus ?? 'center',
})

const both = (text: string): Localized => ({ fr: text, en: text })

const HOME_PHOTO = fromCommons({
  hashPath: '4/44',
  fileName:
    'La_salle_ovale_du_site_Richelieu%2C_Biblioth%C3%A8que_nationale_de_France%2C_Paris_2022.jpg',
  width: 1920,
  place: {
    fr: 'Salle Ovale, BnF Richelieu',
    en: 'Salle Ovale, BnF Richelieu library',
  },
  author: 'Jean-Pierre Dalbéra',
  license: 'CC BY 2.0',
})

const ROLES_OVERVIEW_PHOTO = fromCommons({
  hashPath: '1/18',
  fileName: 'Opera_Garnier_Grand_Escalier.jpg',
  width: 1920,
  place: {
    fr: 'Le grand escalier de l’Opéra Garnier',
    en: 'The grand staircase of the Palais Garnier',
  },
  author: 'Benh LIEU SONG',
  license: 'CC BY-SA 3.0',
})

const ROLE_PHOTOS: ReadonlyArray<Photo> = [
  fromCommons({
    hashPath: '1/1f',
    fileName: 'Grande_Arche%2C_France_-_April_2011.jpg',
    width: 1920,
    place: {
      fr: 'La Grande Arche, La Défense',
      en: 'Grande Arche, La Défense',
    },
    author: 'Cristian Bortes',
    license: 'CC BY 2.0',
  }),
  fromCommons({
    hashPath: '2/25',
    fileName: 'Centre_Georges-Pompidou_01.jpg',
    width: 1920,
    place: both('Centre Pompidou'),
    author: 'RG72',
    license: 'CC BY-SA 4.0',
  }),
  fromCommons({
    hashPath: '6/65',
    fileName:
      'Fondation_Louis_Vuitton_roof_%40_Mare_Saint-James_%40_Bois_de_Boulogne_%40_Paris_%2828303477171%29.jpg',
    width: 1920,
    place: both('Fondation Louis Vuitton'),
    author: 'Guilhem Vellut',
    license: 'CC BY 2.0',
  }),
  fromCommons({
    hashPath: 'd/d3',
    fileName:
      'Institut_du_Monde_Arabe_-_Mousharabieh_Eiffel_%283388328705%29.jpg',
    width: 1920,
    place: { fr: 'Institut du monde arabe', en: 'Arab World Institute' },
    author: 'Serge Melki',
    license: 'CC BY 2.0',
  }),
]

const STACK_CORE_PHOTO = fromCommons({
  hashPath: '6/66',
  fileName: 'Louvre_Museum_Wikimedia_Commons.jpg',
  width: 3840,
  place: { fr: 'Le Louvre et sa pyramide', en: 'The Louvre and its pyramid' },
  author: 'Benh LIEU SONG',
  license: 'CC BY-SA 3.0',
})

const PUBLICATIONS_PHOTO = fromCommons({
  hashPath: '7/7c',
  fileName: 'Salle_de_lecture_Bibliotheque_Sainte-Genevieve_n03.jpg',
  width: 1920,
  place: {
    fr: 'Bibliothèque Sainte-Geneviève',
    en: 'Sainte-Geneviève Library',
  },
  author: 'Marie-Lan Nguyen',
  license: 'CC BY 2.0 FR',
})

// One per article, in the order of ARTICLES (src/content.ts).
const ARTICLE_PHOTOS: ReadonlyArray<Photo> = [
  fromCommons({
    hashPath: 'd/d7',
    fileName: 'Biblioth%C3%A8que_Assembl%C3%A9e_nationale.jpg',
    width: 1920,
    place: {
      fr: 'Bibliothèque de l’Assemblée nationale',
      en: 'Library of the National Assembly',
    },
    author: 'ZeusUpsistos',
    license: 'CC BY-SA 4.0',
  }),
  fromCommons({
    hashPath: '5/5d',
    fileName:
      'Site_Fran%C3%A7ois_Mitterrand_Biblioth%C3%A8que_Nationale_France_-_Paris_XIII_%28FR75%29_-_2026-08-18_-_2.jpg',
    width: 1920,
    place: {
      fr: 'Le jardin de la BnF François-Mitterrand',
      en: 'The garden of the BnF François-Mitterrand library',
    },
    author: 'Chabe01',
    license: 'CC BY-SA 4.0',
  }),
  fromCommons({
    hashPath: '6/69',
    fileName:
      'Biblioth%C3%A8que_de_l%27Arsenal%2C_Paris_salle_de_recherches_bibliographiques_%282012%29.jpg',
    width: 1920,
    place: {
      fr: 'Bibliothèque de l’Arsenal',
      en: 'Arsenal Library',
    },
    author: 'Vincent Desjardins',
    license: 'CC BY 2.0',
  }),
  fromCommons({
    hashPath: '4/48',
    fileName: 'Biblioth%C3%A8que_Sorbonne_1.jpg',
    width: 1920,
    place: {
      fr: 'Bibliothèque de la Sorbonne',
      en: 'Sorbonne Library',
    },
    author: 'ZeusUpsistos',
    license: 'CC BY-SA 4.0',
  }),
  fromCommons({
    hashPath: 'e/e5',
    fileName: 'PA_Biblioth%C3%A8que_Institut_de_France_2.jpg',
    width: 1920,
    place: {
      fr: 'Bibliothèque de l’Institut de France',
      en: 'Library of the Institut de France',
    },
    author: 'Piero d’Houin',
    license: 'CC BY-SA 3.0',
  }),
  fromCommons({
    hashPath: 'c/c3',
    fileName: 'Biblioth%C3%A8que_nationale_de_France_Salle_Labrouste.jpg',
    width: 1920,
    place: {
      fr: 'Salle Labrouste, BnF Richelieu',
      en: 'Salle Labrouste, BnF Richelieu library',
    },
    author: 'Stefan Drößler',
    license: 'CC BY 4.0',
  }),
  fromCommons({
    hashPath: '4/44',
    fileName: 'Salle_de_lecture_de_la_Bibliotheque_Mazarine_Paris_n1.jpg',
    width: 1920,
    place: {
      fr: 'Bibliothèque Mazarine',
      en: 'Mazarine Library',
    },
    author: 'Marie-Lan Nguyen',
    license: 'CC BY 2.0 FR',
  }),
]

const CLIENTS_PHOTO = fromCommons({
  hashPath: '0/0a',
  fileName: 'Place_Vend%C3%B4me_-_Panorama.jpg',
  width: 3840,
  place: both('Place Vendôme'),
  author: 'Dimitri Destugues',
  license: 'CC BY-SA 3.0',
})

// Wide panorama: the 3840px thumbnail keeps it sharp once cropped to the
// tall split column.
const CONTACT_PHOTO = fromCommons({
  hashPath: '9/97',
  fileName: 'Pont_des_Arts%2C_Paris.jpg',
  width: 3840,
  // Keep the Monnaie de Paris and the end of the bridge in the crop.
  focus: '76% 50%',
  place: {
    fr: 'Le pont des Arts et la Monnaie de Paris',
    en: 'Pont des Arts and the Monnaie de Paris',
  },
  author: 'Benh LIEU SONG',
  license: 'CC BY-SA 3.0',
})

const PHOTO_GRID: ReadonlyArray<ReadonlyArray<Photo>> = [
  [HOME_PHOTO],
  [ROLES_OVERVIEW_PHOTO, ...ROLE_PHOTOS, STACK_CORE_PHOTO, CLIENTS_PHOTO],
  [PUBLICATIONS_PHOTO, ...ARTICLE_PHOTOS],
  [CONTACT_PHOTO],
]

export const ALL_PHOTOS: ReadonlyArray<Photo> = Array.flatten(PHOTO_GRID)

export const photoFor = (column: number, row: number): Option.Option<Photo> =>
  pipe(
    Array.get(PHOTO_GRID, column),
    Option.flatMap(photos => Array.get(photos, row)),
  )
