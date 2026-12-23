// Store details from the Sangbe Tech flyer.
export const store = {
  name: 'Sangbe Tech',
  location: 'Abeka Fadama Junction, Accra',
  phones: ['0548834111', '0595108271'],
  whatsapp: 'https://wa.me/233548834111',
  tagline: 'Play More For Less',
}

const placeholder = '/images/placeholder.svg'

// Prices and bundle contents are from the flyer. Storage the flyer does not give is marked "To confirm".
export const products = [
  {
    slug: 'ps4-standard-500gb',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 4 Standard 500GB, 20 Games, 2 Controllers',
    shortName: 'PlayStation 4 Standard 500GB',
    price: 2550,
    image: '/images/products/ps4-standard-500gb.jpg',
    gallery: [{ src: '/images/products/ps4-standard-500gb.jpg', position: 'center' }],
    summary: 'A PlayStation 4 Standard with 500GB of storage, 20 games and two controllers.',
    specs: [['Console', 'PlayStation 4 Standard'], ['Storage', '500GB'], ['Games', '20 included'], ['Controllers', 'Two, original']],
    included: ['PlayStation 4 Standard console', '20 games', 'Two controllers'],
  },
  {
    slug: 'ps4-slim-500gb',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 4 Slim 500GB, 20 Games, 2 Controllers',
    shortName: 'PlayStation 4 Slim 500GB',
    price: 2850,
    image: '/images/products/ps4-slim-500gb.jpg',
    gallery: [{ src: '/images/products/ps4-slim-500gb.jpg', position: 'center' }],
    summary: 'A PlayStation 4 Slim with 500GB of storage, 20 games and two controllers.',
    specs: [['Console', 'PlayStation 4 Slim'], ['Storage', '500GB'], ['Games', '20 included'], ['Controllers', 'Two, original']],
    included: ['PlayStation 4 Slim console', '20 games', 'Two controllers'],
  },
  {
    slug: 'ps4-slim-1tb',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 4 Slim 1TB, 30 Games, 2 Controllers',
    shortName: 'PlayStation 4 Slim 1TB',
    price: 3200,
    image: '/images/ps4-slim.png',
    gallery: [
      { src: '/images/ps4-slim.png', position: 'center', label: 'Console and controllers' },
      { src: '/images/ps4-slim.png', position: 'top left', label: 'Console top' },
      { src: '/images/ps4-slim.png', position: 'bottom right', label: 'Controllers' },
    ],
    summary: 'A PlayStation 4 Slim with 1TB of storage, 30 games and two controllers, with the HDMI and power cables included.',
    specs: [['Console', 'PlayStation 4 Slim'], ['Storage', '1TB'], ['Games', '30 included (titles to be confirmed)'], ['Controllers', 'One standard, one customised'], ['Cables', 'HDMI and power']],
    included: ['PlayStation 4 Slim console, 1TB', '30 games (titles to be confirmed)', 'One standard controller', 'One customised controller', 'HDMI cable', 'Power cable'],
  },
  {
    slug: 'ps4-pro',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 4 Pro, 30 Games, 2 Controllers',
    shortName: 'PlayStation 4 Pro',
    price: 3700,
    image: '/images/products/ps4-pro.jpg',
    gallery: [{ src: '/images/products/ps4-pro.jpg', position: 'center' }],
    summary: 'A PlayStation 4 Pro with 30 games and two controllers.',
    specs: [['Console', 'PlayStation 4 Pro'], ['Storage', 'To confirm'], ['Games', '30 included'], ['Controllers', 'Two, original']],
    included: ['PlayStation 4 Pro console', '30 games', 'Two controllers'],
  },
  {
    slug: 'ps3',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 3, 10 Games, 2 Controllers',
    shortName: 'PlayStation 3',
    price: 1500,
    image: '/images/products/ps3.jpg',
    gallery: [{ src: '/images/products/ps3.jpg', position: 'center' }],
    summary: 'A PlayStation 3 with 10 games and two controllers.',
    specs: [['Console', 'PlayStation 3'], ['Storage', 'To confirm'], ['Games', '10 included'], ['Controllers', 'Two, original']],
    included: ['PlayStation 3 console', '10 games', 'Two controllers'],
  },
  {
    slug: 'ps5',
    category: 'gaming',
    brand: 'Sony',
    name: 'PlayStation 5',
    shortName: 'PlayStation 5',
    price: 6500,
    image: '/images/products/ps5-slim-box.jpg',
    gallery: [{ src: '/images/products/ps5-slim-box.jpg', position: 'center' }],
    summary: 'A PlayStation 5 console. Storage, included games and controllers to be confirmed.',
    specs: [['Console', 'PlayStation 5'], ['Storage', 'To confirm'], ['Games', 'To confirm'], ['Controllers', 'To confirm']],
    included: ['PlayStation 5 console', 'Included games and controllers to be confirmed'],
  },
]

export const formatGhs = (n) => `GH₵ ${n.toLocaleString('en-US')}`
export const findProduct = (slug) => products.find((p) => p.slug === slug)
