export function generateBookSchema(book: {
  title: string;
  isbn?: string;
  author?: string;
  publisher?: string;
  datePublished: string;
  description: string;
  image: string;
  inLanguage: string;
  url?: string;
  numberOfPages?: number;
  bookFormat?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Book',
    name: book.title,
    ...(book.isbn ? { isbn: book.isbn } : {}),
    ...(book.url ? { url: book.url } : {}),
    ...(book.numberOfPages ? { numberOfPages: book.numberOfPages } : {}),
    ...(book.bookFormat ? { bookFormat: book.bookFormat } : {}),
    author: {
      '@type': 'Person',
      name: book.author || 'Sweety Taless',
    },
    publisher: {
      '@type': 'Organization',
      name: book.publisher || 'Las Aventuras de Curileta',
    },
    audience: {
      '@type': 'PeopleAudience',
      suggestedMinAge: 3,
      suggestedMaxAge: 9,
    },
    datePublished: book.datePublished,
    description: book.description,
    image: book.image,
    inLanguage: book.inLanguage,
  };
}

export function generateVideoSchema(video: {
  title: string;
  description: string;
  thumbnailUrl: string[];
  uploadDate: string;
  contentUrl?: string;
  embedUrl?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: video.title,
    description: video.description,
    thumbnailUrl: video.thumbnailUrl,
    uploadDate: video.uploadDate,
    contentUrl: video.contentUrl,
    embedUrl: video.embedUrl,
  };
}

export function generateOrganizationSchema(siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: 'Las Aventuras de Curileta',
    alternateName: ['Curileta', 'Curileta Oficial', 'Curileta Adventures'],
    description: 'Serie animada infantil original en español, libro ilustrado, doce juegos educativos sin registro e imprimibles gratuitos para familias.',
    url: siteUrl,
    logo: `${siteUrl}/icon-192.png`,
    knowsLanguage: ['es', 'en'],
    foundingLocation: {
      '@type': 'Country',
      name: 'España',
    },
    sameAs: [
      'https://www.youtube.com/@AventurasdeCurileta',
      'https://www.instagram.com/aventurasdecurileta/',
      'https://www.facebook.com/p/Las-Aventuras-de-Curileta-61597580498024/',
      'https://www.pinterest.com/lasaventurasdecurileta/',
    ],
  };
}

export function generateBreadcrumbSchema(
  items: Array<{ name: string; url: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function generatePlaceSchema(place: {
  name: string;
  country: string;
  description: string;
  url: string;
  image?: string;
  latitude?: number;
  longitude?: number;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name: place.name,
    description: place.description,
    url: place.url,
    ...(place.image ? { image: place.image } : {}),
    containedInPlace: {
      '@type': 'Country',
      name: place.country,
    },
    ...(typeof place.latitude === 'number' && typeof place.longitude === 'number'
      ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: place.latitude,
            longitude: place.longitude,
          },
        }
      : {}),
  };
}

export function generateCollectionPageSchema(input: {
  name: string;
  description: string;
  url: string;
  items: Array<{ name: string; url: string; description?: string; image?: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: input.name,
    description: input.description,
    url: input.url,
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: item.url,
        ...(item.description ? { description: item.description } : {}),
        ...(item.image ? { image: item.image } : {}),
      })),
    },
  };
}

export function generateProfilePageSchema(profile: {
  name: string;
  description: string;
  url: string;
  image?: string;
  jobTitle?: string;
  sameAs?: string[];
  works?: Array<{ name: string; url: string }>;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: profile.url,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      description: profile.description,
      url: profile.url,
      ...(profile.image ? { image: profile.image } : {}),
      ...(profile.jobTitle ? { jobTitle: profile.jobTitle } : {}),
      ...(profile.sameAs && profile.sameAs.length > 0 ? { sameAs: profile.sameAs } : {}),
      ...(profile.works && profile.works.length > 0
        ? {
            knowsAbout: profile.works.map((work) => work.name),
          }
        : {}),
    },
  };
}

export function generateSeriesSchema(series: {
  siteUrl: string;
  inLanguage?: string;
  name?: string;
  alternateNames?: string[];
  description?: string;
  genre?: string[];
  trailerUrl?: string;
  characters?: Array<{
    name: string;
    slug?: string;
    description?: string;
    image?: string;
    role?: string;
  }>;
  locations?: Array<{
    name: string;
    country: string;
    slug?: string;
    description?: string;
  }>;
  keywords?: string[];
}) {
  const language = series.inLanguage || 'es';
  const isEn = language === 'en';
  const defaultCharacters = [
    {
      name: 'Curileta',
      description: isEn
        ? 'Curious explorer and mapmaker lizard with sticky paws and a traveler backpack.'
        : 'Pequeña exploradora y cartógrafa curiosa con sombrero y mochila de viaje.',
    },
    {
      name: 'Pompón',
      description: isEn
        ? 'Loyal friend and guardian of the enchanted forest who keeps travel letters.'
        : 'Fiel amigo y guardián del bosque encantado que custodia las cartas de viaje.',
    },
  ];

  const characterList = (series.characters && series.characters.length > 0)
    ? series.characters.map((char) => ({
        '@type': 'Person',
        name: char.name,
        ...(char.description || char.role ? { description: char.description || char.role } : {}),
        ...(char.image ? { image: char.image } : {}),
        ...(char.slug ? { url: `${series.siteUrl}/${language}/personajes/${char.slug}` } : {}),
      }))
    : defaultCharacters.map((char) => ({
        '@type': 'Person',
        name: char.name,
        description: char.description,
      }));

  const locationsList = series.locations && series.locations.length > 0
    ? series.locations.map((loc) => ({
        '@type': 'Place',
        name: loc.name,
        containedInPlace: {
          '@type': 'Country',
          name: loc.country,
        },
        ...(loc.description ? { description: loc.description } : {}),
        ...(loc.slug ? { url: `${series.siteUrl}/${language}/destinos/${loc.slug}` } : {}),
      }))
    : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'TVSeries',
    '@id': `${series.siteUrl}/#series`,
    name: series.name || (isEn ? 'Curileta Adventures' : 'Las Aventuras de Curileta'),
    alternateName: series.alternateNames || [
      'Curileta',
      'Curileta Serie Animada',
      'Las Aventuras de Curileta Serie',
      'Curileta Adventures',
      'Curileta serie animada española',
    ],
    url: `${series.siteUrl}/${language}`,
    description:
      series.description ||
      (isEn
        ? 'Original Spanish animated series, children’s adventure book, no-registration games and free printables for families. Follow explorer Curileta and Pompon as they travel across continents discovering geography, wildlife, diverse cultures and friendship.'
        : 'Serie animada española original, libro infantil de aventuras, juegos sin registro e imprimibles gratuitos. Sigue a la exploradora Curileta y a Pompón por los cinco continentes descubriendo geografía, naturaleza, culturas y valores de amistad.'),
    inLanguage: [language],
    countryOfOrigin: {
      '@type': 'Country',
      name: 'España',
    },
    genre: series.genre || (isEn
      ? [
          'Spanish animated series',
          'Children animated series',
          'World travel adventures',
          'Geography for kids',
          'Educational',
          'Family animation',
        ]
      : [
          'Serie animada',
          'Serie animada española',
          'Serie infantil de animación',
          'Viajes por el mundo',
          'Aventuras infantiles',
          'Geografía y diversidad cultural',
          'Dibujos animados educativos',
          'Familiar',
        ]),
    ...(series.keywords ? { keywords: series.keywords.join(', ') } : {}),
    creator: {
      '@type': 'Organization',
      name: 'Las Aventuras de Curileta',
      url: series.siteUrl,
    },
    productionCompany: {
      '@type': 'Organization',
      name: 'Las Aventuras de Curileta',
      url: series.siteUrl,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Las Aventuras de Curileta',
      url: series.siteUrl,
    },
    character: characterList,
    ...(locationsList && locationsList.length > 0
      ? {
          contentLocation: locationsList,
          spatialCoverage: locationsList,
        }
      : {}),
    about: [
      {
        '@type': 'Thing',
        name: isEn ? 'World Travel & Geography' : 'Viajes por el mundo y geografía infantil',
      },
      {
        '@type': 'Thing',
        name: isEn ? 'Wildlife & Nature Exploration' : 'Exploración de la naturaleza y fauna mundial',
      },
      {
        '@type': 'Thing',
        name: isEn ? 'Cultural Diversity & Friendship' : 'Diversidad cultural y amistad',
      },
    ],
    ...(series.trailerUrl && /youtube\.com\/(watch\?v=|embed\/)|youtu\.be\//i.test(series.trailerUrl)
      ? {
          trailer: {
            '@type': 'VideoObject',
            name: isEn
              ? 'Curileta Animated Series Trailer'
              : 'Tráiler oficial de la serie animada Curileta',
            description: isEn
              ? 'Watch the official trailer for the Spanish animated series Curileta.'
              : 'Descubre el tráiler oficial de la serie animada española infantil Las Aventuras de Curileta.',
            thumbnailUrl: [`${series.siteUrl}/images/hero/curileta-world-expedition-clean-v1.jpg`],
            uploadDate: '2025-01-01',
            embedUrl: series.trailerUrl,
          },
        }
      : {}),
  };
}

export function generateCharactersItemListSchema(
  characters: Array<{ name: string; slug: string; description?: string }>,
  siteUrl: string,
  locale: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteUrl}/${locale}#characters-list`,
    name: locale === 'en' ? 'Characters of the Curileta Series' : 'Personajes de la serie Curileta',
    itemListElement: characters.map((char, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: char.name,
      url: `${siteUrl}/${locale}/personajes/${char.slug}`,
      ...(char.description ? { description: char.description } : {}),
    })),
  };
}

export function generateDestinationsItemListSchema(
  locations: Array<{ name: string; country: string; slug: string }>,
  siteUrl: string,
  locale: string
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    '@id': `${siteUrl}/${locale}#destinations-list`,
    name: locale === 'en' ? 'Travel Destinations & Route of Curileta' : 'Destinos y ruta de viajes de Curileta',
    itemListElement: locations.map((loc, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: `${loc.name} (${loc.country})`,
      url: `${siteUrl}/${locale}/destinos/${loc.slug}`,
    })),
  };
}

export function generateFAQSchema(faqList: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqList.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };
}

