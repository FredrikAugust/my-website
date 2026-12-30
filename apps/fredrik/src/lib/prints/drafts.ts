/**
 * DRAFT DATA for the Prints design preview.
 *
 * This file is the only source of Prints content. Nothing here is written to
 * the database. Image URLs point at photos already published on fredrikmalmo.com.
 * Backstories are placeholder copy. Camera and lens fields are draft labels
 * where the public albums do not name them. Image variants use the published
 * WebP and JPEG URLs; AVIF is omitted because those objects are challenge-gated
 * from some networks.
 *
 * PRINTS_DRAFT_ENABLED gates the routes: set it to false to 404 the section.
 * The pages are also unlinked from the site navigation, omitted from the
 * sitemap, noindexed, and disallowed in robots.txt.
 */

import type { PublicPhoto } from '@/lib/albums/shared'

export const PRINTS_DRAFT_ENABLED = true

export const PRINT_EDITION_SIZE = 10
export const PRINT_PRICE_EUR = 50
export const PRINT_LOW_STOCK_AT = 3
/** Inert placeholder until a Stripe Payment Link exists. */
export const PRINT_BUY_HREF = '#'

export const PRINT_DELIVERY = [
  'Free pickup in Paris',
  'France €9',
  'EU and Switzerland €17',
] as const

export type PrintMap = {
  lat: number
  lng: number
}

export type PrintPhoto = {
  slug: string
  title: string
  camera: string
  lens?: string
  stock: string
  date: string
  dateTime: string
  place: string
  backstory: string
  remaining: number
  map?: PrintMap
  image: PublicPhoto
}

export type PrintDrop = {
  slug: string
  title: string
  place: string
  date: string
  dateTime: string
  intro: string
  photos: PrintPhoto[]
}

const taipeiCrossing: PublicPhoto = {
  id: 1,
  alt: 'Night traffic on a Taipei street',
  width: 2716,
  height: 1830,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/08a24f536f08f756d8e7.webp',
        width: 400,
        height: 1830,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/97bc1c77aeb08640136a.webp',
        width: 640,
        height: 1830,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/1c63c18c776067bd4f8e.webp',
        width: 1280,
        height: 1830,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/95465e707e1384c45858.webp',
        width: 1920,
        height: 1830,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/b60136a5dc99758b9843.webp',
        width: 2560,
        height: 1830,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/8ec7a71e88039f3c4bfa.jpg',
        width: 2716,
        height: 1830,
      },
    ],
  },
}

const hongKongTaxi: PublicPhoto = {
  id: 2,
  alt: 'Red taxi in Hong Kong at night',
  width: 3130,
  height: 2075,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/43699519d1da0aa127d6.webp',
        width: 400,
        height: 2075,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/f1c08b49e0194f1abe2b.webp',
        width: 640,
        height: 2075,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/ebe621d303f3f72c563d.webp',
        width: 1280,
        height: 2075,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/79de1d34f239f6806653.webp',
        width: 1920,
        height: 2075,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/7fcf392034f5f9ed371f.webp',
        width: 2560,
        height: 2075,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/f3fe89dc7061c06fd7c8.jpg',
        width: 3130,
        height: 2075,
      },
    ],
  },
}

const taipeiTruck: PublicPhoto = {
  id: 3,
  alt: 'Lit truck on a Taipei street at night',
  width: 1827,
  height: 2711,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/20126e7d7c7c8d16c4d8.webp',
        width: 270,
        height: 2711,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/1d5cab51bfbde4007306.webp',
        width: 431,
        height: 2711,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/56a99876a962d8378218.webp',
        width: 863,
        height: 2711,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/b1096518f16b70eaf04c.webp',
        width: 1294,
        height: 2711,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/0e1e72e7578835555b64.webp',
        width: 1725,
        height: 2711,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/8b7d5c430fd227145220.jpg',
        width: 1827,
        height: 2711,
      },
    ],
  },
}

const milanoPark: PublicPhoto = {
  id: 4,
  alt: 'Sun through trees above a stone wall in Milano',
  width: 3840,
  height: 2560,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/77addc7aa1c852d16391.webp',
        width: 400,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/5e0abd3b8adecdbbf0eb.webp',
        width: 640,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/014d7cec3066232da3fc.webp',
        width: 1280,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/9e99d9482bf3faad9337.webp',
        width: 1920,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/6c2e974efbf7eaf805ff.webp',
        width: 2560,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/c15b14f8c4eac3b08ccc.webp',
        width: 3840,
        height: 2560,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/aba74766bdac24547168.jpg',
        width: 3840,
        height: 2560,
      },
    ],
  },
}

const milanoDuomo: PublicPhoto = {
  id: 5,
  alt: 'Umbrellas in front of the Duomo in Milano',
  width: 3840,
  height: 2560,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/8a7ad87815e930cb59d7.webp',
        width: 400,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/44c1f1d47ab1f61644a3.webp',
        width: 640,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/97cda8981c1ad1f74224.webp',
        width: 1280,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/0d01f40582f537f6027e.webp',
        width: 1920,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/60ac0036e1491d212574.webp',
        width: 2560,
        height: 2560,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/5fd5a3fcd01ce409a41b.webp',
        width: 3840,
        height: 2560,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/71d764cc813b4b6f3071.jpg',
        width: 3840,
        height: 2560,
      },
    ],
  },
}

const milanoMetro: PublicPhoto = {
  id: 6,
  alt: 'Metro entrance and a police van in Milano',
  width: 2560,
  height: 3840,
  variants: {
    avif: [],
    webp: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/1cf705b7e625ee206b03.webp',
        width: 267,
        height: 3840,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/9bcc8f0897b9ce1634e2.webp',
        width: 427,
        height: 3840,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/2a8e7ce142b126a8a39a.webp',
        width: 853,
        height: 3840,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/7b8851567b3d32d9d352.webp',
        width: 1280,
        height: 3840,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/c1a1778efccb8fd60ea6.webp',
        width: 1707,
        height: 3840,
      },
      {
        url: 'https://media.fredrikmalmo.com/album-media/70b091df3750cc898e45.webp',
        width: 2560,
        height: 3840,
      },
    ],
    jpeg: [
      {
        url: 'https://media.fredrikmalmo.com/album-media/ac5475bf2cf7de14f8a1.jpg',
        width: 2560,
        height: 3840,
      },
    ],
  },
}

export const PRINT_DROPS: PrintDrop[] = [
  {
    slug: 'night-hong-kong-taipei',
    title: 'Night, Hong Kong and Taipei',
    place: 'Hong Kong and Taipei',
    date: 'December 2026',
    dateTime: '2026-12',
    intro:
      'Night frames from Hong Kong and Taipei. Cinestill 800T, and one night with a borrowed Mju on Ultramax 400.',
    photos: [
      {
        slug: 'taipei-crossing',
        title: 'Taipei crossing',
        camera: 'Film',
        stock: 'Cinestill 800T',
        date: '16 December 2026',
        dateTime: '2026-12-16',
        place: 'Taipei, Taiwan',
        backstory:
          'Placeholder: I waited at the crossing until the scooters and taxis stacked into one band of light. The Cinestill made the signs warmer than the street felt.',
        remaining: 7,
        map: { lat: 25.0478, lng: 121.517 },
        image: taipeiCrossing,
      },
      {
        slug: 'hong-kong-taxi',
        title: 'Red taxi',
        camera: 'Olympus mju',
        stock: 'Kodak Ultramax 400',
        date: '14 December 2026',
        dateTime: '2026-12-14',
        place: 'Hong Kong',
        backstory:
          'Placeholder: one night in Hong Kong with a borrowed mju. The taxi filled the frame before I could step back, and the Ultramax kept the red loud.',
        remaining: 3,
        map: { lat: 22.2819, lng: 114.1582 },
        image: hongKongTaxi,
      },
      {
        slug: 'taipei-truck',
        title: 'Lit truck',
        camera: 'Film',
        stock: 'Cinestill 800T',
        date: '15 December 2026',
        dateTime: '2026-12-15',
        place: 'Taipei, Taiwan',
        backstory:
          'Placeholder: a delivery truck parked with the back open, the only bright rectangle on the street. I made the frame quickly and the Cinestill went soft, which suited it.',
        remaining: 10,
        image: taipeiTruck,
      },
    ],
  },
  {
    slug: 'milano',
    title: 'Milano',
    place: 'Milano',
    date: '2026',
    dateTime: '2026',
    intro: 'A mix of colour and black and white from a visit to Milano, shot on the X-T5.',
    photos: [
      {
        slug: 'park-light',
        title: 'Park light',
        camera: 'Fujifilm X-T5',
        stock: 'Digital',
        date: '2026',
        dateTime: '2026',
        place: 'Milano, Italy',
        backstory:
          'Placeholder: late sun through the trees above the old wall. We had stopped walking for a minute and the light did the rest.',
        remaining: 0,
        map: { lat: 45.472, lng: 9.179 },
        image: milanoPark,
      },
      {
        slug: 'duomo-umbrellas',
        title: 'Duomo umbrellas',
        camera: 'Fujifilm X-T5',
        stock: 'Digital',
        date: '2026',
        dateTime: '2026',
        place: 'Milano, Italy',
        backstory:
          'Placeholder: rain at the Duomo, two umbrellas in front of the facade. I kept it in black and white so the stone and the wet coats stayed quiet.',
        remaining: 0,
        map: { lat: 45.4641, lng: 9.1919 },
        image: milanoDuomo,
      },
      {
        slug: 'metro-entrance',
        title: 'Metro entrance',
        camera: 'Fujifilm X-T5',
        stock: 'Digital',
        date: '2026',
        dateTime: '2026',
        place: 'Milano, Italy',
        backstory:
          'Placeholder: looking out from the arcade toward the red M sign. A pause between coffees, then back into the street.',
        remaining: 0,
        image: milanoMetro,
      },
    ],
  },
]
