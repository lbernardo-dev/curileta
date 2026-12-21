import type { GameKey } from '@/features/games/gameProgress';

export interface LearningFaq {
  questionEs: string;
  questionEn: string;
  answerEs: string;
  answerEn: string;
}

export interface LearningActivity {
  ageEs: string;
  ageEn: string;
  titleEs: string;
  titleEn: string;
  detailEs: string;
  detailEn: string;
}

export interface LearningTopic {
  slug: string;
  metaTitleEs: string;
  metaTitleEn: string;
  metaDescriptionEs: string;
  metaDescriptionEn: string;
  eyebrowEs: string;
  eyebrowEn: string;
  headlineEs: string;
  headlineEn: string;
  leadEs: string;
  leadEn: string;
  introEs: string;
  introEn: string;
  targetIntentEs: string;
  targetIntentEn: string;
  image: string;
  imageAltEs: string;
  imageAltEn: string;
  gameKeys: GameKey[];
  destinationSlugs: string[];
  activities: LearningActivity[];
  benefitsEs: string[];
  benefitsEn: string[];
  faqs: LearningFaq[];
}

export const LEARNING_TOPICS: readonly LearningTopic[] = [
  {
    slug: 'cuentos-de-viajes',
    metaTitleEs: 'Cuentos infantiles sobre viajes por el mundo (3 a 9 años)',
    metaTitleEn: 'Children stories about traveling the world (ages 3 to 9)',
    metaDescriptionEs: 'Descubre cómo usar cuentos infantiles de viajes por el mundo para despertar la curiosidad por países, culturas y lectura en familia. Juegos gratis y libro ilustrado.',
    metaDescriptionEn: 'Discover how to use children stories about traveling the world to spark curiosity about countries, cultures and shared reading. Free games and illustrated book.',
    eyebrowEs: 'Lectura y descubrimiento',
    eyebrowEn: 'Reading and discovery',
    headlineEs: 'Cuentos infantiles sobre viajes por el mundo',
    headlineEn: 'Children stories about traveling the world',
    leadEs: 'Recorre doce destinos reales desde casa con historias breves, cartas ilustradas y juegos educativos pensados para familias y aulas de 3 a 9 años.',
    leadEn: 'Travel through twelve real destinations from home with short stories, illustrated letters and educational games built for families and classrooms aged 3 to 9.',
    introEs: 'Los relatos de viajes convierten cualquier tarde de lectura en una pequeña expedición. Cuando los niños siguen a una protagonista curiosa que envía cartas desde México, Perú, Egipto, Islandia, Japón o Australia, aprenden vocabulario nuevo, comparan costumbres y entienden que el mundo es grande y cercano a la vez.',
    introEn: 'Travel stories turn any afternoon reading session into a small expedition. When children follow a curious explorer writing letters from Mexico, Peru, Egypt, Iceland, Japan or Australia, they learn new words, compare traditions and see how connected our world really is.',
    targetIntentEs: 'Cuentos de viajes y aventuras para niños',
    targetIntentEn: 'Travel and adventure stories for kids',
    image: '/images/games/geography.jpg',
    imageAltEs: 'Quetzal el ave verde y roja junto a un globo terráqueo, brújula, pirámides y el Monte Fuji',
    imageAltEn: 'Quetzal the green and red bird beside an illustrated Earth globe, compass, pyramids and Mount Fuji',
    gameKeys: ['geography', 'arcade', 'labyrinth'],
    destinationSlugs: ['mexico', 'peru', 'egipto', 'japon'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Buscar animales y colores en cada parada',
        titleEn: 'Spot animals and colors at each stop',
        detailEs: 'Abre el atlas interactivo y pide señalar qué animal aparece en cada país, cómo suena su nombre y qué color domina el paisaje.',
        detailEn: 'Open the interactive atlas and ask your child to spot the animal in each country, say its name aloud and pick the main color of the scene.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'Escribir una postal imaginaria',
        titleEn: 'Write a pretend postcard',
        detailEs: 'Tras leer un capítulo o explorar un destino, dibujad un sello postal y redactad una frase contando qué habéis visto allí.',
        detailEn: 'After reading a chapter or exploring a stop, draw a postage stamp and write one sentence describing what you saw there.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Comparar climas, saludos y comidas',
        titleEn: 'Compare climates, greetings and foods',
        detailEs: 'Elegid dos países del recorrido y anotad tres diferencias y dos cosas que tengan en común para fomentar el respeto cultural.',
        detailEn: 'Pick two stops on the route and write down three differences and two things they share to build cultural curiosity.',
      },
    ],
    benefitsEs: [
      'Amplía el vocabulario cotidiano con nombres de lugares, climas, paisajes y animales.',
      'Fomenta el hábito de lectura compartida antes de dormir o en el aula.',
      'Introduce la diversidad cultural con cercanía, humor y sin estereotipos.',
    ],
    benefitsEn: [
      'Builds everyday vocabulary with places, climates, landscapes and animals.',
      'Supports shared reading routines at bedtime or in the classroom.',
      'Introduces cultural diversity with warmth, humor and curiosity.',
    ],
    faqs: [
      {
        questionEs: '¿Qué edad es ideal para leer cuentos de viajes por el mundo?',
        questionEn: 'What is the best age for travel stories around the world?',
        answerEs: 'Entre los 3 y los 9 años funcionan muy bien: los más pequeños disfrutan la lectura acompañada e ilustraciones, mientras que de 6 a 9 años siguen el mapa, las pistas y las curiosidades reales.',
        answerEn: 'They work especially well from ages 3 to 9: younger children enjoy read aloud illustrations, while ages 6 to 9 follow the map, clues and real world facts.',
      },
      {
        questionEs: '¿Qué libro de viajes para niños incluye esta ruta completa?',
        questionEn: 'Which kids travel book includes this complete route?',
        answerEs: 'Las Aventuras de Curileta: La Vuelta al Mundo de una Pequeña Lagartija, de Sweety Taless, tiene 80 páginas y recorre los cinco continentes en tapa blanda, tapa dura y Kindle.',
        answerEn: 'The Adventures of Curileta: Around the World by Sweety Taless is an 80 page illustrated book traveling across the five continents in paperback, hardcover and Kindle.',
      },
    ],
  },
  {
    slug: 'geografia-para-ninos',
    metaTitleEs: 'Geografía y países para niños de primaria con juegos y mapas',
    metaTitleEn: 'Geography and countries for kids with free games and maps',
    metaDescriptionEs: 'Aprende países, continentes, monumentos y animales del mundo con niños de 5 a 9 años mediante mapas ilustrados, pistas visuales y juegos gratis sin registro.',
    metaDescriptionEn: 'Learn countries, continents, landmarks and animals with children ages 5 to 9 through illustrated maps, visual clues and free games without registration.',
    eyebrowEs: 'Atlas y cultura',
    eyebrowEn: 'Atlas and culture',
    headlineEs: 'Geografía y países para niños paso a paso',
    headlineEn: 'Geography and countries for kids step by step',
    leadEs: 'Convierte continentes, monumentos y coordenadas en un juego de pistas visuales y exploración real sin memorización aburrida.',
    leadEn: 'Turn continents, landmarks and coordinates into visual clue games and real exploration without dry memorization.',
    introEs: 'La geografía infantil se fija mucho mejor cuando cada país tiene un personaje amigo, una comida típica, un paisaje reconocible y una curiosidad fácil de recordar. Así los niños asocian México con las pirámides y el quetzal, Islandia con volcanes y frailecillos, o Japón con inventos y cerezos.',
    introEn: 'Kids remember geography far better when every country is linked to a friendly character, a recognizable landscape and one vivid fact. That way children naturally connect Mexico with pyramids and the quetzal, Iceland with glaciers and puffins, and Japan with technology and cherry blossoms.',
    targetIntentEs: 'Cómo enseñar geografía a niños de infantil y primaria',
    targetIntentEn: 'How to teach geography to young children',
    image: '/images/games/labyrinth.jpg',
    imageAltEs: 'Pompón el conejo explorador frente al arco del laberinto mágico del bosque iluminado con estrellas doradas',
    imageAltEn: 'Pompón the explorer bunny at the sunlit archway of the enchanted forest maze lit by golden stars',
    gameKeys: ['geography', 'memory', 'pattern'],
    destinationSlugs: ['islandia', 'china', 'italia', 'francia'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Un continente por semana',
        titleEn: 'One continent per week',
        detailEs: 'Centraos en un solo país durante varios días: mirad su foto, escuchad cómo se saluda allí y buscad el animal protagonista.',
        detailEn: 'Focus on one country for several days: look at its landscape, practice a greeting and find its animal friend.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'Adivinar países por pistas visuales',
        titleEn: 'Guess countries from visual clues',
        detailEs: 'Jugad a Atlas Secreto con Quetzal para deducir lugares a partir de monumentos, climas y detalles sencillos.',
        detailEn: 'Play Secret Atlas with Quetzal to identify places from landmarks, climates and simple visual hints.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Trazar una ruta en el globo 3D',
        titleEn: 'Trace a route on the 3D globe',
        detailEs: 'Abrid el mundo interactivo y calculad qué países están más cerca de casa, en qué hemisferio están y qué océano se cruza.',
        detailEn: 'Open the interactive globe and spot which countries sit closer to home, which hemisphere they belong to and which oceans lie between them.',
      },
    ],
    benefitsEs: [
      'Refuerza la orientación espacial y la memoria visual con mapas reales.',
      'Conecta asignaturas de Ciencias Sociales y Lengua en actividades cortas.',
      'Permite jugar desde móvil, tableta u ordenador sin crear cuentas.',
    ],
    benefitsEn: [
      'Strengthens spatial awareness and visual memory with real maps.',
      'Links social studies and language skills inside short activities.',
      'Runs smoothly on phone, tablet or desktop with zero accounts.',
    ],
    faqs: [
      {
        questionEs: '¿Dónde encontrar un juego gratis de geografía para niños sin registro?',
        questionEn: 'Where can kids play a free geography game without registration?',
        answerEs: 'En la sección de juegos de Curileta puedes jugar gratis a Atlas Secreto con 23 niveles de países y pistas visuales, sin anuncios invasivos ni registro.',
        answerEn: 'Inside the Curileta games hub you can play Secret Atlas for free with 23 levels of countries and visual clues, with zero registration.',
      },
      {
        questionEs: '¿Qué destinos pueden explorar en el atlas?',
        questionEn: 'Which destinations can children explore in the atlas?',
        answerEs: 'Incluye destinos reales de los cinco continentes como México, Perú, Egipto, Islandia, Japón, Australia, Nueva Zelanda, China, Italia, Francia y España.',
        answerEn: 'It covers real stops across the five continents including Mexico, Peru, Egypt, Iceland, Japan, Australia, New Zealand, China, Italy, France and Spain.',
      },
    ],
  },
  {
    slug: 'juegos-educativos-sin-registro',
    metaTitleEs: 'Juegos educativos gratis para niños de 3 a 9 años sin registro',
    metaTitleEn: 'Free educational games for kids ages 3 to 9 without registration',
    metaDescriptionEs: 'Doce juegos educativos gratis online para niños de 3 a 9 años: laberintos, trazos, palabras, números, geografía, memoria y ritmo. Sin cuentas ni datos personales.',
    metaDescriptionEn: 'Twelve free online educational games for kids ages 3 to 9: mazes, tracing, words, numbers, geography, memory and rhythm. No accounts or personal data.',
    eyebrowEs: 'Aprender jugando',
    eyebrowEn: 'Learning through play',
    headlineEs: 'Juegos educativos gratis sin registro para casa y clase',
    headlineEn: 'Free educational games without registration for home and class',
    leadEs: 'Sesiones cortas de 2 a 6 minutos diseñadas para practicar lógica, lectura, matemáticas visuales, ritmo y reflejos con total privacidad.',
    leadEn: 'Short 2 to 6 minute sessions built to practice logic, reading, visual math, rhythm and coordination with complete family privacy.',
    introEs: 'Las familias y docentes buscan pantallas tranquilas que no pidan registro, correo ni datos del menor. Los doce juegos de Curileta guardan el progreso y las estrellas únicamente en el propio dispositivo, permiten elegir dificultad Explorador, Aventurero o Experto y premian la precisión por encima de las prisas.',
    introEn: 'Families and teachers want calm screen time that never asks for accounts, emails or child data. Curileta saves progress and stars directly on the device, offers Explorer, Adventurer and Expert difficulty modes and rewards accuracy rather than speed.',
    targetIntentEs: 'Juegos infantiles educativos gratis online sin crear cuenta',
    targetIntentEn: 'Free educational kids games online no login',
    image: '/images/games/colors-numbers.jpg',
    imageAltEs: 'Bao el panda sonriendo en el bosque junto a una paleta de colores, pincel y cuentas de madera para contar',
    imageAltEn: 'Bao the panda smiling in the forest beside a colorful paint palette, brush and wooden counting beads',
    gameKeys: ['colors-numbers', 'math-visual', 'catch', 'music'],
    destinationSlugs: ['australia', 'nueva-zelanda', 'espana-inicio'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Modo Explorador sin presión de reloj',
        titleEn: 'Explorer mode without clock pressure',
        detailEs: 'Empieza con Trazos Mágicos, Parejas del Bosque o Colores y Números en dificultad Explorador, que ofrece pistas suaves.',
        detailEn: 'Start with Magic Tracing, Forest Memory or Colors and Numbers in Explorer mode, which gives gentle hints.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'Retos breves de palabras y balanza',
        titleEn: 'Short word and balance challenges',
        detailEs: 'Combina un nivel de Palabras y Oraciones con uno de Balanza del Bosque para alternar lectura y cálculo visual.',
        detailEn: 'Pair one level of Words and Sentences with one of Forest Scale to alternate reading and visual math.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Reto diario y dificultad Experto',
        titleEn: 'Daily challenge and Expert difficulty',
        detailEs: 'Usa el reto diario del panel de juegos para repasar una habilidad distinta cada día y desbloquear cromos del álbum.',
        detailEn: 'Use the daily challenge in the games hub to practice a different skill each day and unlock album cards.',
      },
    ],
    benefitsEs: [
      'Cero registro, cero chat y cero recogida de datos personales de menores.',
      'Puntuación transparente basada en aciertos y objetivos, no solo en velocidad.',
      'Más de 240 niveles repartidos entre seis áreas educativas claras.',
    ],
    benefitsEn: [
      'No signup, no chat and no personal data collection from children.',
      'Transparent scoring built around accuracy and goals, not speed alone.',
      'Over 240 levels across six clear educational skill areas.',
    ],
    faqs: [
      {
        questionEs: '¿Dónde se guarda el progreso de los juegos sin cuenta?',
        questionEn: 'Where is game progress saved without an account?',
        answerEs: 'Todo el progreso, estrellas y favoritos se almacenan localmente en el navegador del dispositivo, sin enviar perfiles personales a ningún servidor.',
        answerEn: 'All progress, stars and favorites stay locally in the device browser without sending personal child profiles to a server.',
      },
      {
        questionEs: '¿Sirven para pizarras digitales o tabletas en el aula?',
        questionEn: 'Do they work on classroom tablets and interactive boards?',
        answerEs: 'Sí, todos los juegos funcionan directamente en el navegador con botones amplios, lectura clara y sesiones breves ideales para rincones de aprendizaje.',
        answerEn: 'Yes, every game runs directly in the browser with large touch targets, clear contrast and short sessions suited to learning stations.',
      },
    ],
  },
  {
    slug: 'actividades-para-imprimir',
    metaTitleEs: 'Actividades y láminas imprimibles gratis para niños y familias',
    metaTitleEn: 'Free printable activities and coloring sheets for kids',
    metaDescriptionEs: 'Descarga gratis láminas para colorear, máscaras de personajes, cartas de temporada y actividades imprimibles para niños sin registro ni correos.',
    metaDescriptionEn: 'Download free coloring sheets, character masks, seasonal letters and printable kids activities with zero signup or email capture.',
    eyebrowEs: 'Recursos sin pantalla',
    eyebrowEn: 'Screen free resources',
    headlineEs: 'Actividades y láminas imprimibles gratis para familias',
    headlineEn: 'Free printable activities and sheets for families',
    leadEs: 'Pasa de la historia al papel en segundos con láminas para colorear, máscaras recortables y cartas especiales listas para imprimir en casa o en clase.',
    leadEn: 'Move from story to paper in seconds with coloring pages, cut out masks and special letters ready to print at home or in class.',
    introEs: 'Alternar pequeños momentos digitales con actividades manuales mejora la motricidad fina, la atención y el juego simbólico. Por eso reunimos imprimibles gratuitos de descarga directa que no piden correo ni suscripción previa.',
    introEn: 'Balancing brief screen moments with hands on crafts builds fine motor control, focus and imaginative play. That is why every printable resource is offered as a direct free download with no email gate.',
    targetIntentEs: 'Dibujos para colorear, máscaras y fichas gratis para imprimir',
    targetIntentEn: 'Free printable coloring pages, masks and worksheets',
    image: '/images/games/tracing.jpg',
    imageAltEs: 'Curileta la lagartija exploradora con sombrero y gafas trazando estrellas doradas con un pincel mágico',
    imageAltEn: 'Curileta the explorer lizard with hat and glasses tracing glowing golden stars with a magic paintbrush',
    gameKeys: ['tracing', 'colors-numbers', 'memory'],
    destinationSlugs: ['espana-inicio', 'egipto', 'peru'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Coloreado libre y reconocimiento de formas',
        titleEn: 'Open coloring and shape recognition',
        detailEs: 'Imprime una lámina en tamaño A4 y dejad que elijan colores mientras comentáis qué hace cada personaje.',
        detailEn: 'Print an A4 sheet and let children choose colors while chatting about what each character is doing.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'Teatro en casa con máscaras recortables',
        titleEn: 'Story theater with cut out masks',
        detailEs: 'Recortad las máscaras con supervisión adulta e inventad un diálogo corto ambientado en uno de los países del libro.',
        detailEn: 'Cut out the masks with adult help and act out a short scene set in one of the countries from the book.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Cuaderno de viaje familiar',
        titleEn: 'Family travel journal',
        detailEs: 'Combinad cartas, sellos y curiosidades del atlas para crear un dossier encuadernado con grapas o lana.',
        detailEn: 'Combine letters, stamps and atlas facts into a small homemade travel booklet.',
      },
    ],
    benefitsEs: [
      'Descarga directa en PDF o imagen sin pedir registro ni datos personales.',
      'Listas para imprimir en casa o en bibliotecas y centros escolares.',
      'Pensadas para reforzar creatividad, tijera, lápiz y juego compartido.',
    ],
    benefitsEn: [
      'Direct PDF or image downloads with zero signup or personal data.',
      'Ready to print at home, libraries and classrooms.',
      'Designed to build creativity, pencil grip and shared play.',
    ],
    faqs: [
      {
        questionEs: '¿Necesito dejar mi correo para bajar las láminas y máscaras?',
        questionEn: 'Do I need to enter my email to download sheets and masks?',
        answerEs: 'No. Todos los descargables de Curileta se obtienen con un solo clic, de forma gratuita y sin registro.',
        answerEn: 'No. Every Curileta printable downloads in one click, free of charge and without registration.',
      },
      {
        questionEs: '¿Pueden usarse en colegios o talleres infantiles?',
        questionEn: 'Can teachers use them in schools or workshops?',
        answerEs: 'Sí, las familias y docentes pueden imprimirlos para uso educativo no comercial en clase o actividades de lectura.',
        answerEn: 'Yes, families and teachers are welcome to print them for non commercial educational activities in class or reading groups.',
      },
    ],
  },
  {
    slug: 'lectura-y-letras',
    metaTitleEs: 'Aprender letras, trazos y palabras jugando (3 a 9 años)',
    metaTitleEn: 'Learn letters, tracing and words through play (ages 3 to 9)',
    metaDescriptionEs: 'Recursos prácticos y juegos gratis para ayudar a niños de 3 a 9 años a trazar letras, formar palabras y ganar confianza lectora sin presión.',
    metaDescriptionEn: 'Practical tips and free games helping children ages 3 to 9 trace letters, build words and gain reading confidence without pressure.',
    eyebrowEs: 'Lengua y lectoescritura',
    eyebrowEn: 'Language and literacy',
    headlineEs: 'Aprender letras, trazos y palabras jugando',
    headlineEn: 'Learn letters, tracing and words through play',
    leadEs: 'Del primer trazo de una vocal hasta armar oraciones completas con retos breves, pistas visuales y refuerzo positivo.',
    leadEn: 'From tracing a first vowel to building full sentences with short challenges, visual cues and encouraging feedback.',
    introEs: 'Aprender a leer y escribir lleva ritmos muy distintos en cada niño. Combinar trazos amplios con juegos de sílabas, letras móviles y cuentos cortos mantiene la motivación alta sin convertir el aprendizaje en una obligación.',
    introEn: 'Children learn to read and write at wonderfully different paces. Mixing guided tracing with movable letters and short stories keeps motivation high without turning practice into a chore.',
    targetIntentEs: 'Cómo ayudar a los niños a leer, trazar letras y formar palabras',
    targetIntentEn: 'How to help kids trace letters and build words',
    image: '/images/games/words.jpg',
    imageAltEs: 'Zipi-Bot el robot amigable rodeado de bloques flotantes de letras del abecedario en la biblioteca',
    imageAltEn: 'Zipi-Bot the friendly robot surrounded by floating wooden alphabet letter blocks in the library',
    gameKeys: ['tracing', 'words', 'shadows'],
    destinationSlugs: ['japon', 'italia', 'espana-inicio'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Seguir el trazo con el dedo',
        titleEn: 'Trace paths with a finger',
        detailEs: 'En Trazos Mágicos practica líneas curvas y letras siguiendo el punto guía de inicio y el halo luminoso.',
        detailEn: 'In Magic Tracing, follow curved lines and letters using the start dot and gentle guide halo.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'Construir palabras cortas en voz alta',
        titleEn: 'Build short words aloud',
        detailEs: 'Con Zipi-Bot en Palabras y Oraciones leed juntos cada letra en voz alta antes de confirmar el orden.',
        detailEn: 'With Zipi-Bot in Words and Sentences, sound out each letter aloud before locking the order.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Inventar una oración sobre un destino',
        titleEn: 'Invent a sentence about a destination',
        detailEs: 'Elegid tres palabras nuevas de la ficha de un país y cread una frase divertida que mezcle un lugar y un personaje.',
        detailEn: 'Pick three new words from a country profile and craft a playful sentence pairing a place and a character.',
      },
    ],
    benefitsEs: [
      'Mejora la coordinación ojo mano y la direccionalidad del trazo.',
      'Refuerza conciencia fonológica y construcción de oraciones.',
      'Respeta el ritmo individual sin penalizar el tiempo de respuesta.',
    ],
    benefitsEn: [
      'Improves hand eye coordination and stroke direction.',
      'Builds phonological awareness and sentence structure.',
      'Respects each child pace without harsh countdown penalties.',
    ],
    faqs: [
      {
        questionEs: '¿Qué juego ayuda primero con las letras en infantil?',
        questionEn: 'Which game works best for early letter tracing?',
        answerEs: 'Trazos Mágicos tiene 30 niveles progresivos que guían el recorrido de cada trazo con flecha de inicio y ayuda visual en modo Explorador.',
        answerEn: 'Magic Tracing offers 30 progressive levels guiding each stroke with a starting arrow and visual support in Explorer mode.',
      },
      {
        questionEs: '¿Están los juegos pensados para leer en español e inglés?',
        questionEn: 'Can families switch between Spanish and English?',
        answerEs: 'Sí, la web y los juegos funcionan tanto en español como en inglés desde el selector superior.',
        answerEn: 'Yes, the site and games work in both Spanish and English using the top language switcher.',
      },
    ],
  },
  {
    slug: 'valores-y-amistad',
    metaTitleEs: 'Cuentos infantiles sobre amistad, empatía y curiosidad cultural',
    metaTitleEn: 'Children stories about friendship, empathy and curiosity',
    metaDescriptionEs: 'Explora historias infantiles que enseñan amistad a distancia, empatía, trabajo en equipo y respeto por otras culturas. Con fichas de personajes y juegos cooperativos.',
    metaDescriptionEn: 'Explore kids stories teaching long distance friendship, empathy, teamwork and respect for other cultures with character profiles and games.',
    eyebrowEs: 'Educación emocional',
    eyebrowEn: 'Social and emotional learning',
    headlineEs: 'Cuentos infantiles sobre amistad, empatía y curiosidad',
    headlineEn: 'Children stories about friendship, empathy and curiosity',
    leadEs: 'Las cartas entre Curileta y Pompón y sus encuentros por los cinco continentes ayudan a hablar de echar de menos, escuchar y hacer nuevos amigos.',
    leadEn: 'Letters between Curileta and Pompón and the friends met across five continents open conversations about missing someone, listening and welcoming others.',
    introEs: 'Muchos niños disfrutan los cuentos no solo por la aventura, sino porque reflejan emociones cotidianas: el miedo a empezar algo nuevo, la ilusión de recibir una carta o la alegría de ayudar a alguien perdido. Cada personaje del viaje de Curileta aporta una cualidad concreta que facilita conversar en familia.',
    introEn: 'Children connect deeply with stories that mirror everyday feelings: nerves before starting something new, excitement at receiving a letter or the joy of helping someone find home. Each character on Curileta’s route brings a clear trait families can talk about together.',
    targetIntentEs: 'Cuentos cortos con valores de amistad y respeto para niños',
    targetIntentEn: 'Short stories with friendship and empathy values for kids',
    image: '/images/games/memory.jpg',
    imageAltEs: 'Lulú la llama con collar andino rodeada de fichas de memoria de madera flotando en el bosque',
    imageAltEn: 'Lulú the llama with her Andean collar surrounded by floating wooden memory tiles in the forest',
    gameKeys: ['memory', 'catch', 'pattern'],
    destinationSlugs: ['peru', 'australia', 'espana-inicio'],
    activities: [
      {
        ageEs: '3 a 5 años',
        ageEn: 'Ages 3 to 5',
        titleEs: 'Nombrar cómo se siente cada amigo',
        titleEn: 'Name how each friend feels',
        detailEs: 'Abrid las fichas de personajes y preguntad qué emoción muestra su cara y qué le pondría contento hoy.',
        detailEn: 'Open the character profiles and ask which feeling each face shows and what might cheer them up today.',
      },
      {
        ageEs: '5 a 7 años',
        ageEn: 'Ages 5 to 7',
        titleEs: 'La caja de cartas y agradecimientos',
        titleEn: 'The letter and thank you box',
        detailEs: 'Inspirándoos en Curileta y Pompón, dejad una nota breve o un dibujo a alguien querido para recordar el vínculo a distancia.',
        detailEn: 'Inspired by Curileta and Pompón, write a tiny note or draw a card for someone you miss to celebrate connection.',
      },
      {
        ageEs: '7 a 9 años',
        ageEn: 'Ages 7 to 9',
        titleEs: 'Descubrir fortalezas distintas en equipo',
        titleEn: 'Spot different strengths in a team',
        detailEs: 'Comparad las habilidades de exploración de dos personajes y pensad cómo se complementan cuando resuelven un problema juntos.',
        detailEn: 'Compare the explorer traits of two characters and talk about how they complement each other when solving a challenge.',
      },
    ],
    benefitsEs: [
      'Facilita conversar sobre nostalgia, empatía y convivencia.',
      'Presenta referentes de amistad sincera y curiosidad respetuosa.',
      'Une lectura, pasaportes de personajes y dinámicas sencillas en casa.',
    ],
    benefitsEn: [
      'Opens gentle talks about missing loved ones, empathy and inclusion.',
      'Models honest friendship and respectful curiosity.',
      'Pairs storytelling with character passports and simple home prompts.',
    ],
    faqs: [
      {
        questionEs: '¿Qué valores trabaja el universo de Curileta?',
        questionEn: 'What values are woven into Curileta stories?',
        answerEs: 'Amistad, curiosidad por el mundo, empatía hacia distintas culturas, escucha y alegría de compartir lo aprendido al volver a casa.',
        answerEn: 'Friendship, curiosity about the world, empathy across cultures, attentive listening and the joy of sharing what you learn back home.',
      },
      {
        questionEs: '¿Dónde conocer a todos los amigos del viaje?',
        questionEn: 'Where can we meet every friend from the journey?',
        answerEs: 'En la sección de Personajes tienes las fichas individuales de Curileta, Pompón, Quetzal, Lulú, Emi, Picu, Zipi-Bot, Bao, Gino, Kiki, Lola y el resto del reparto.',
        answerEn: 'In the Characters directory you can open individual profiles for Curileta, Pompón, Quetzal, Lulú, Emi, Picu, Zipi-Bot, Bao, Gino, Kiki, Lola and the rest of the cast.',
      },
    ],
  },
] as const;

export function getLearningTopicBySlug(slug: string): LearningTopic | undefined {
  return LEARNING_TOPICS.find((topic) => topic.slug === slug);
}
