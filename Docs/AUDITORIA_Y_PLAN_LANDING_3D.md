# Auditoría y plan de evolución de la landing de Curileta

**Fecha:** 5 de noviembre de 2026  
**Alcance:** home pública `/{locale}` (ES/EN), cabecera, secciones de portada, pie y sistema visual compartido.  
**Objetivo del encargo:** convertir la portada en una experiencia moderna, fluida y con profundidad 3D sin perder posicionamiento, accesibilidad ni rendimiento.  
**Naturaleza del documento:** auditoría técnica y de producto con plan de ejecución. No se ha modificado ningún comportamiento de la web.

---

## 1. Resumen ejecutivo

La landing tiene una base mucho mejor de lo que su apariencia fragmentada sugiere. El contenido es específico, el trabajo editorial es real, el SEO técnico está resuelto y la dirección de arte de los personajes es diferencial. Lighthouse confirma una base sólida: **100 en SEO, 100 en buenas prácticas y 93 en accesibilidad**.

El problema no es la falta de contenido. Es la falta de un sistema que lo ordene.

En escritorio, la portada mide **15.269 px**, casi **17 pantallas** a 905 px de alto. Solo la sección de personajes ocupa **5.046 px**, un tercio de la página, con 19 fichas completas y un pasaporte abierto. La página encadena seis fondos distintos, tres titulares con degradado, iconos Lucide, banderas emoji, sellos náuticos, papel de carta y una paleta verde, ámbar, rosa y azul sin una regla común. El resultado se percibe como una suma de escenas buenas, no como una sola experiencia.

La capa 3D existe, pero está concentrada en un único globo WebGL. El resto del relato es plano: la tarjeta que se llama `TiltCharacterCard` no inclina nada, los libros no tienen volumen, el sobre no se abre y el héroe no tiene profundidad. La promesa del README, con un `MotionSceneEngine` de tres niveles, no está conectada al runtime: el paquete `@curileta/motion` no se importa en la web.

La recomendación es una evolución en cuatro movimientos:

1. **Ordenar antes de animar.** Reducir la landing a 9 o 10 momentos, con una sola acción principal y una progresión narrativa clara.
2. **Unificar el lenguaje visual.** Un sistema de superficies, un acento, una familia de iconos, una escala tipográfica y una única curva de movimiento.
3. **Construir profundidad con criterio.** Globo WebGL como pieza central, CSS 3D para personajes, libros y cartas, y parallax ligero en el héroe. Nada de WebGL a pantalla completa.
4. **Cerrar la deuda.** Accesibilidad, peso del vídeo, `lang` por idioma, Next desactualizado y código muerto.

### Veredicto

| Dimensión | Estado actual | Objetivo |
|---|---|---|
| Estrategia y conversión | Home de marca, dos acciones compitiendo | Landing con una acción primaria y una secundaria persistente |
| Narrativa | 9 secciones, 15.269 px, pico de 5.046 px | 9 a 10 momentos, 8.000 a 9.500 px, pico máximo de 1.800 px |
| Sistema visual | 6 superficies, 3 degradados de titular, 372 colores literales | 3 superficies, 1 acento, tokens semánticos |
| Movimiento | CSS puntual y un `scroll` listener | Sistema único con curva, duraciones y revelados por intersección |
| 3D | 1 canvas WebGL pesado | 1 canvas optimizado + CSS 3D en 4 momentos |
| Rendimiento | Vídeo de 3 MB, textura 2048×1024, DPR 1,75 | LCP < 2,0 s, INP < 200 ms, CLS < 0,05 |
| Accesibilidad | 93 Lighthouse, 3 clases de fallo | 100 Lighthouse, WCAG 2.2 AA |
| SEO / AEO | 100 Lighthouse, JSON-LD y FAQ schema | Mantener 100 y añadir `llms.txt` y enlaces internos |

---

## 2. Método y límites

**Qué se ha revisado**

- Código de la home, cabecera, pie, escenas y sistema de estilos.
- Render real en navegador a 1280 × 905 en tema oscuro y claro.
- Lighthouse de accesibilidad, SEO y buenas prácticas sobre la build de desarrollo.
- Peso de recursos, peticiones y uso de dependencias.
- Contraste, roles ARIA, foco, teclado y `prefers-reduced-motion` a partir del código y del informe.

**Límites**

- Las métricas de Lighthouse son de escritorio y de desarrollo, no de producción móvil. Sirven para detectar problemas, no como nota final.
- No hay datos de analítica ni de usuarios reales en el momento de la auditoría. Los objetivos de KPI son propuestas, no una línea base.
- No se ha probado con lector de pantalla real ni con dispositivos físicos. Las conclusiones de accesibilidad se basan en el árbol de accesibilidad, Lighthouse y revisión de código.
- La build de desarrollo incluye el indicador flotante de Next.js. No forma parte de la web.

---

## 3. Línea base medida

| Métrica | Valor observado |
|---|---|
| Altura de la página en escritorio | 15.269 px |
| Pantallas de scroll | 16,9 |
| Sección de personajes | 5.046 px (33 % de la página) |
| Fichas de personaje visibles | 19, en 5 filas de 4 |
| Secciones renderizadas | 9 |
| Lighthouse accesibilidad | 93 |
| Lighthouse SEO | 100 |
| Lighthouse buenas prácticas | 100 |
| Fallos de accesibilidad | `color-contrast`, `aria-prohibited-attr`, `label-content-name-mismatch` |
| Vídeo del héroe | 3,0 MB WebM y 6,5 MB MP4 |
| Póster del héroe | 183 KB |
| Imagen principal del héroe | 510 KB |
| Textura del globo | Canvas 2048 × 1024 generado en el hilo principal |
| DPR máximo del renderer | 1,75 |
| Dependencias sin uso | `@fontsource-variable/geist`, `@curileta/motion` |
| Versión de Next.js | 16.4.0, con aviso de seguridad |

**Ruido visual medido en `features/home`**

| Indicador | Cantidad |
|---|---|
| Colores hexadecimales literales | 372 |
| Variantes `dark:` | 679 |
| Tamaños de texto arbitrarios | 81 |
| Usos de `font-black` | 66 |
| Usos de degradados o `bg-clip-text` | 39 |
| Archivos que importan Lucide | 73 |

No todos estos números son un error por sí mismos. En conjunto explican por qué cada sección se siente ligeramente distinta.

---

## 4. Lo que funciona y debe conservarse

1. **El héroe visual.** La ilustración de Curileta con el mapa funciona, transmite marca y tiene un punto de mira claro. El vídeo aporta vida en escritorio.
2. **El copy es específico.** «2 libros publicados», «La ruta empieza en Bosque Encantado», «Cada página abre un lugar nuevo» son mensajes concretos, no relleno.
3. **El globo es un activo real.** 12 paradas, monumentos, sellos y ruta del libro. Es la pieza con más potencial de la web.
4. **La sección de cartas.** El sobre, el documento clasificado y las polaroid tienen personalidad propia y encajan con la historia.
5. **SEO técnico.** Canonical, hreflang, Open Graph, `Series`, `ItemList` y `FAQPage` están implementados. La estructura de encabezados es correcta.
6. **Bilingüe de verdad.** Todo el contenido principal existe en español e inglés, no es una traducción automática.
7. **Privacidad y consentimiento.** Hay gestión de consentimiento, analítica desactivada por defecto y enlaces legales.
8. **Accesibilidad de base.** Existe `SkipLink`, trampa de foco en el menú móvil, botones de pausa de vídeo y texto alternativo en imágenes relevantes.

La evolución debe partir de aquí. No hace falta rehacer la marca; hace falta editarla.

---

## 5. Diagnóstico

### 5.1 Estrategia y narrativa

**Hallazgo 1. La página no tiene una sola acción principal.**  
El héroe ofrece «Ver episodios» y «Explorar el mapa». La cabecera ofrece «El libro». El cierre vuelve a «Ver episodios». Los libros tienen «Comprar en Amazon». La página no decide si el objetivo es audiencia, suscripción o venta.

**Impacto:** dilución de la conversión y fatiga de decisión.  
**Corrección:** elegir una acción primaria. Recomendación: **ver un episodio** como acción de alcance y **el libro** como acción secundaria persistente en cabecera y cierre. El resto de enlaces pasan a ser navegación.

**Hallazgo 2. La página es demasiado larga y el pico está mal repartido.**  
15.269 px, con 5.046 px dedicados a 19 personajes. El visitante tiene que atravesar una enciclopedia antes de llegar a los libros, las cartas y el cierre.

**Impacto:** caída de scroll depth, peor experiencia móvil y dilución del mensaje.  
**Corrección:** mostrar **6 personajes destacados** y un enlace a `/personajes`. Mover el líder de favoritos fuera de la portada o convertirlo en una prueba social pequeña. El objetivo es reducir la página un 40 % sin perder contenido: el catálogo completo vive en su ruta.

**Hallazgo 3. Faltan dos bloques de landing clásicos.**  
No hay una franja de prueba social (prensa, premios, colegios, cifras) ni un bloque claro de «qué obtienes». El visitante nuevo no sabe si esto es una serie, una editorial o un universo transmedia hasta que lee tres secciones.

**Impacto:** la propuesta de valor tarda en entenderse.  
**Corrección:** añadir una franja de prueba inmediatamente después del héroe y un bloque «Una serie, un libro, un mundo» con tres tarjetas de resultado: ver, leer, explorar.

**Hallazgo 4. El orden actual es correcto en intención, pero no en ritmo.**  
Héroe → manifiesto → vídeo → globo → personajes → libros → cartas → FAQ → cierre. La alternancia entre vídeo, globo y personajes concentra tres bloques de exploración seguidos antes de llegar a la conversión.

**Corrección propuesta:**

1. Héroe con promesa y acción principal.
2. Franja de prueba y contexto.
3. Manifiesto con revelado de palabras.
4. Episodio destacado.
5. Globo, como pieza central.
6. Personajes destacados, 6.
7. Libros y autora.
8. Cartas.
9. FAQ.
10. Cierre con acción principal.

**Hallazgo 5. La prueba social actual resta credibilidad.**  
El podio muestra «1 favorito» por personaje y el texto «Votos anónimos desde el navegador». No es prueba social: es un contador local vacío. Las barras «Curiosidad 100 %» y «Valentía 96 %» parecen datos objetivos pero son atributos inventados.

**Impacto:** un adulto puede leerlo como una web inacabada.  
**Corrección:** retirar el podio de la portada y las barras de las tarjetas. Conservar los atributos dentro del pasaporte como contenido lúdico, etiquetados como «Perfil de explorador», no como porcentajes. Sustituir el podio por citas de familias, colegios o prensa cuando existan.

### 5.2 Sistema visual

**Hallazgo 6. Seis superficies compiten sin jerarquía.**  
La secuencia real es: crema, negro, verde bosque, crema, verde oscuro, negro, crema, verde bosque. El ojo cambia de temperatura cinco veces. En tema claro, el salto de crema a negro en la sección de vídeo es especialmente brusco.

**Corrección:** definir tres superficies y usarlas con intención:
- `canvas`: base oscura cinematográfica.
- `surface`: bloque elevado.
- `paper`: inserción editorial clara, máximo dos veces en toda la página.

La alternancia debe marcar capítulos, no decorar.

**Hallazgo 7. Los degradados de texto se usan como recurso genérico.**  
Hay titulares con degradado en el globo, personajes y cartas. El sistema de diseño solo permite degradado en el titular del héroe. Repetirlo convierte un acento en ruido.

**Corrección:** un solo degradado, en el `h1` del héroe, de blanco a gris. En el resto, color sólido con una palabra de acento. Esto también mejora el contraste y la legibilidad.

**Hallazgo 8. La iconografía no es coherente.**  
73 archivos importan Lucide. El sistema aprobado es Phosphor, Solar o Iconamoon. Además se mezclan banderas emoji, sellos SVG, iconos Lucide y emojis decorativos.

**Corrección:** migrar a **Phosphor** de forma incremental, empezando por cabecera, héroe, navegación y botones. Las banderas pasan a un componente de país con SVG propio o a texto, nunca emoji.

**Hallazgo 9. La escala tipográfica no está disciplinada.**  
81 tamaños arbitrarios, 66 usos de `font-black` y titulares con `leading-[1.05]` conviviendo con `text-[15px]`, `text-[11px]` y `text-[10px]`. El resultado es una jerarquía que se parece pero no se repite.

**Corrección:** una sola familia, Geist, y la escala 12, 14, 16, 18, 20, 24, 30, 36, 48, 60, 72. Peso máximo semibold. Sin cursivas. Sin `font-black`.

**Hallazgo 10. El tema claro y el oscuro no están resueltos como sistema.**  
Las secciones oscuras están fijadas con hexadecimales y variantes `dark:`. En tema claro, la sección de vídeo sigue siendo negra. La cabecera muestra «Auto», el pie muestra «Sistema». El control de tema aparece dos veces.

**Corrección:** decidir una de estas dos rutas:
- **Ruta A, recomendada:** la landing es cinematográfica y oscura siempre. El selector de tema se mantiene en las páginas de contenido, no en la portada.
- **Ruta B:** la landing soporta ambos temas con tokens semánticos y superficies que cambian de verdad.

La ruta A reduce complejidad, refuerza el tono de cine y elimina 679 variantes `dark:` de la portada.

**Hallazgo 11. El CSS depende de coincidencias de clases literales.**  
`globals.css` recolorea la web buscando clases como `bg-[#faf9f4]` o `text-emerald-700` y sustituyéndolas por tokens estacionales. Es un mecanismo frágil: cualquier cambio de clase rompe el tema y el CSS crece sin control.

**Corrección:** migrar a tokens semánticos (`--surface`, `--surface-elevated`, `--text-primary`, `--accent`) y eliminar el bloque de sustituciones por clase. Los temas estacionales solo sobrescriben tokens.

### 5.3 Movimiento y 3D

**Hallazgo 12. No existe un sistema de movimiento.**  
Hay transiciones de 500, 700 y 300 ms, `ease-in-out`, `ease` y la curva correcta mezclados. Los revelados no son consistentes. El manifiesto usa un `scroll` listener, el resto no revela nada.

**Corrección:** cuatro duraciones, una curva y tres patrones:
- `fast` 200 ms para hover y foco.
- `base` 400 ms para cambios de estado.
- `slow` 700 ms para entrada de tarjetas.
- `scene` 1.200 ms para cambio de capítulo.

Curva única: `cubic-bezier(0.32, 0.72, 0, 1)`. Revelado estándar: `translate-y-16 blur-md opacity-0` a `translate-y-0 blur-0 opacity-100`, con `IntersectionObserver` y escalonado de 60 ms. Nada de `scroll` sin `requestAnimationFrame`.

**Hallazgo 13. La tarjeta de personaje promete 3D y no lo tiene.**  
`TiltCharacterCard` solo aplica `hover:-translate-y-1`. No hay perspectiva, rotación ni brillo. El nombre del componente describe una intención que no se ha implementado.

**Corrección:** implementar inclinación real con `pointer` fino, `perspective: 1000px`, rotación máxima de 6°, brillo que sigue al cursor y retorno con la curva del sistema. Desactivar en táctil y con `prefers-reduced-motion`. O renombrar el componente y no prometer 3D.

**Hallazgo 14. El héroe es plano.**  
Es una imagen o vídeo con dos capas de degradado. No hay profundidad, ni parallax, ni transición hacia la siguiente sección.

**Corrección:** tres capas (fondo, personaje, primer plano vegetal) con desplazamiento distinto al hacer scroll; grano sutil; luz que barre el mapa; el titular entra en dos tiempos. Sin WebGL. El vídeo se mantiene, pero con un póster responsive y un corte de peso.

**Hallazgo 15. El globo es pesado y no está coreografiado.**  
1.447 líneas de componente, textura 2048×1024 generada en el hilo principal, DPR 1,75 y monumentos con geometría propia. El fallback de carga mide 500 px de alto y el bloque final mide 1.722 px, lo que abre la puerta a un salto de layout. El texto «Cargando atlas interactivo...» está fijado en español.

**Corrección:** DPR máximo 1,5, textura 1024×512 o generación en `OffscreenCanvas`, pausa del bucle cuando el canvas sale del viewport, `IntersectionObserver` para inicializar en `idle`, reserva de altura con `aspect-ratio` y fallback localizado. Los monumentos pueden pasar a geometría instanciada o a sprites pre-renderizados.

**Hallazgo 16. No hay continuidad entre escenas.**  
Cada sección empieza y termina con un borde. El scroll se siente como cambiar de diapositiva, no como recorrer un mundo.

**Corrección:** un hilo conductor visual y funcional:
- Indicador de capítulo discreto, tipo brújula, con 5 hitos, no 10.
- Transiciones de superficie con máscaras suaves, no bordes duros.
- Un objeto que persiste entre dos secciones, por ejemplo el mapa que pasa del héroe al globo.
- Fondo con una luz ambiental muy sutil que cambia de temperatura según el capítulo.

**Hallazgo 17. El cierre no culmina.**  
La sección final es un titular y un botón. No hay recompensa visual ni cierre del arco.

**Corrección:** el cierre devuelve la cámara al árbol del Bosque Encantado, con Pompón y el buzón. La acción primaria aparece ahí con el libro como secundaria. Es el momento natural para el correo o la suscripción.

### 5.4 Rendimiento

**Hallazgo 18. El vídeo del héroe es el recurso más costoso.**  
3,0 MB en WebM y 6,5 MB en MP4. En escritorio se descarga al cargar. En móvil se desactiva, lo cual es correcto, pero el póster sigue siendo una imagen de 183 KB servida a 1920 px.

**Corrección:** recodificar a 1,5 o 2 MB, 12 o 15 segundos en bucle, sin audio, `preload="metadata"`, póster responsive con `sizes` y `fetchpriority="high"` en la imagen LCP. En conexiones lentas, póster estático.

**Hallazgo 19. La imagen principal del héroe pesa 510 KB.**  
Next la optimiza, pero el original es un JPEG grande. Hay cuatro variantes de la misma composición en `public/images/hero`.

**Corrección:** conservar una sola variante, generar AVIF y WebP, y usar `sizes="100vw"`. Eliminar las variantes no usadas.

**Hallazgo 20. Dependencias y código muerto.**  
`@fontsource-variable/geist` no se importa. `@curileta/motion` no se usa en la web. El README describe un motor de movimiento que no está conectado. Los paquetes añaden ruido, instalación y falsas expectativas.

**Corrección:** eliminar ambos del `package.json` de la web o conectar el motor de verdad. Si se conecta, debe ser la única vía de animación, no una capa más.

**Hallazgo 21. Next.js 16.4.0 tiene un aviso de seguridad.**  
La propia CLI recomienda actualizar. Es independiente de la landing, pero debe resolverse antes de publicar la nueva experiencia.

### 5.5 Accesibilidad

**Hallazgo 22. Contraste insuficiente en tres puntos concretos.**
- Selector de idioma: blanco sobre verde `#059669`, 3,76:1 con texto de 12 px. Debe llegar a 4,5:1.
- Etiqueta del manifiesto en tema oscuro: `#b45309` sobre `#1f1f1f`, 3,28:1.
- Palabras no reveladas del manifiesto: `#202321` sobre `#131209`, 1,18:1. El efecto es intencionado, pero deja texto real ilegible y falla si el usuario no hace scroll.

**Corrección:** subir el contraste del selector, usar el acento claro sobre oscuro y arrancar el manifiesto en un mínimo del 35 % de opacidad, con revelado completo cuando `prefers-reduced-motion` está activo o cuando el usuario entra directamente a la sección.

**Hallazgo 23. `aria-label` sobre un `div` sin rol.**  
El contenedor del globo usa `aria-label` sin `role`. Lighthouse lo marca como atributo prohibido.

**Corrección:** `role="img"` con etiqueta descriptiva, o `role="application"` solo si se gestiona el teclado, o eliminar el atributo y describir el canvas con texto visible.

**Hallazgo 24. El nombre accesible no coincide con el texto visible.**  
Ocurre en el selector de tema, en los botones de parada del globo, en el podio y en el botón de favoritos. Es un fallo de la regla `label-content-name-mismatch`.

**Corrección:** que la etiqueta accesible contenga el texto visible. Por ejemplo, «Ir a la parada 1: España» debe incluir «01 España» tal como se ve. En el tema, «Cambiar tema. Tema actual: Auto» debe contener «Auto». En el podio, el nombre accesible debe incluir el nombre y el puesto visibles.

**Hallazgo 25. La tarjeta de personaje es un `div` clicable.**  
Tiene `onClick` y `role="group"`, sin `tabIndex` ni manejo de teclado. El botón interno permite abrir el pasaporte, así que la funcionalidad no se pierde, pero el patrón es incorrecto y confunde a las tecnologías de asistencia.

**Corrección:** convertir la tarjeta en un `article` con un botón real que cubra la acción principal, o eliminar el `onClick` del contenedor y dejar solo el botón. Nunca anidar acciones dentro de una acción.

**Hallazgo 26. El manifiesto depende del scroll para ser legible.**  
Si el usuario llega con `#manifiesto`, con movimiento reducido o sin JavaScript, el texto puede quedarse atenuado.

**Corrección:** renderizar el texto visible por defecto y usar la animación como mejora progresiva. `prefers-reduced-motion` muestra todo de inmediato.

**Hallazgo 27. `lang` del documento no se renderiza por ruta.**  
El `html` raíz fija `lang="es"` y un script lo corrige en cliente. En la respuesta del servidor, `/en` llega como español. Afecta a lectores de pantalla y a algunos rastreadores.

**Corrección:** mover el atributo `lang` al layout de locale o generarlo en el servidor. El script puede quedar como respaldo, no como única fuente.

**Hallazgo 28. Cobertura de foco desigual.**  
Hay 30 usos de `focus-visible` en las escenas, pero muchos botones personalizados no tienen anillo visible. El sistema debe garantizar foco en todo elemento interactivo.

**Corrección:** token `--focus-ring` y utilidad global. Nunca `outline-none` sin sustituto.

### 5.6 SEO y AEO

La base está bien. Estas son mejoras, no correcciones urgentes.

1. **Mantener el 100.** No introducir `noindex` en la portada. Es contenido perenne y coincide con la intención de búsqueda.
2. **Añadir `llms.txt` y `llms-full.txt`.** La web ya tiene FAQ y datos estructurados; un resumen legible por agentes ayuda a que ChatGPT, Perplexity y Gemini citen la serie correctamente.
3. **Enlazado interno desde la portada.** El héroe debería enlazar a `/mundo`, `/personajes` y `/libros` con texto descriptivo, no solo mediante el menú.
4. **Evitar `keywords` como señal.** No hace daño, pero no aporta. Se puede conservar por compatibilidad editorial.
5. **Revisar el `h1`.** «Curileta: la serie animada que despierta la curiosidad por el mundo» es largo y compite con el título SEO. Proponer un `h1` emocional más corto y dejar la keyword principal en el `title` y en el primer párrafo. Ejemplo: «El mundo cabe en una aventura». Medir con A/B.
6. **Añadir `BreadcrumbList` en rutas internas** si no existe ya. En la home no aplica.
7. **Revisar el `lang` del HTML.** Ver hallazgo 27.

### 5.7 Contenido y confianza

1. **«Diseño 3D en alta definición» y «render 3D».** Las imágenes son ilustraciones con acabado 3D, no renders interactivos. Conviene decir «retrato en alta definición» o «ilustración 3D» para no prometer algo que la web no entrega.
2. **«Próximo episodio» en las 19 fichas.** Si todas están próximas, la etiqueta pierde significado. Reservarla para 1 o 2 personajes con estreno real.
3. **«19 grandes exploradores».** El número está bien, pero la promesa se agota en la propia sección. En la portada destacar 6 y usar el número como dato, no como obligación de mostrar todos.
4. **Fechas y ediciones.** «Novedad 2026» envejece. Usar «Libro oficial» o un dato que no caduque.
5. **Amazon.** El selector de país añade fricción y una decisión más. Detectar el mercado por idioma o geolocalización suave y mostrar un solo botón con enlace secundario «Otras tiendas».

### 5.8 Deuda técnica

| Deuda | Evidencia | Riesgo |
|---|---|---|
| Recoloreado por coincidencia de clases | `globals.css`, líneas 425-537 | Alto: cualquier cambio visual rompe temas |
| Filtros de personajes con IDs y conteos fijos | `CharacterHubScene.tsx`, líneas 566-591 y 634-638 | Medio: el CMS puede desincronizar la UI |
| Cadenas bilingües duplicadas por componente | `isEn ? ... : ...` en todas las escenas | Medio: traducciones inconsistentes |
| Fallback del globo en español | `Globe3DSceneDynamic.tsx` | Bajo, pero visible en `/en` |
| Paquete de movimiento sin usar | `packages/motion` | Medio: expectativa incumplida |
| Fuente duplicada | `@fontsource-variable/geist` sin importar | Bajo |
| Variantes de héroe sin usar | 4 JPEG y 1 PNG de más de 2 MB | Bajo |
| Next 16.4.0 con aviso | CLI de Next | Alto para producción |

---

## 6. Nueva arquitectura de la landing

La propuesta reduce la página a diez momentos y convierte el catálogo en navegación, no en scroll.

| # | Momento | Objetivo | Acción | Altura objetivo |
|---|---|---|---|---|
| 1 | Héroe | Promesa y deseo | Ver el episodio | 100 svh |
| 2 | Franja de prueba | Credibilidad | Ninguna, solo lectura | 120 a 180 px |
| 3 | Manifiesto | Emoción y filosofía | Ninguna | 60 a 70 svh |
| 4 | Episodio destacado | Mostrar el producto | Reproducir | 80 svh |
| 5 | Globo | Demostrar el mundo | Elegir parada | 100 a 120 svh |
| 6 | Personajes destacados | Descubrir el elenco | Ver ficha o ver todos | 80 svh |
| 7 | Libros y autora | Convertir | Comprar o ver detalles | 90 svh |
| 8 | Cartas | Dar textura narrativa | Abrir carta | 90 svh |
| 9 | FAQ | Resolver objeciones | Desplegar | 60 svh |
| 10 | Cierre | Cerrar el arco y convertir | Ver episodio o comprar | 70 svh |

**Qué se elimina de la portada**

- El podio de favoritos.
- 13 de las 19 fichas.
- Las barras de porcentaje dentro de las tarjetas.
- La repetición de controles de tema en el pie.
- El segundo y tercer degradado de titular.
- El selector de país de Amazon como paso obligatorio.

**Qué se conserva íntegro fuera de la portada**

- Las 19 fichas en `/personajes`.
- El pasaporte completo.
- El catálogo de libros.
- Las cartas completas.
- El archivo de novedades y la hoja de ruta.

---

## 7. Dirección visual: «expedición 3D»

La referencia no es una web tecnológica. Es un diorama de aventuras: materia, luz cálida, profundidad suave y tipografía limpia. La sensación debe ser la de abrir un libro pop-up, no la de entrar en un videojuego.

### 7.1 Principios

1. **Una sola idea por pantalla.** Cada capítulo tiene un foco visual.
2. **Profundidad con moderación.** Tres capas como máximo. El 3D se nota por la luz y el paralaje, no por el exceso de giros.
3. **Movimiento con masa.** Nada rebota. Todo entra y sale con la misma curva.
4. **Calma.** Sin autoplay de audio, sin scroll secuestrado, sin animaciones que impidan leer.
5. **Accesible por defecto.** Todo lo que se mueve se puede desactivar.

### 7.2 Tokens de color

| Token | Uso | Valor orientativo |
|---|---|---|
| `--canvas` | Fondo base | `#07110E` |
| `--surface` | Bloque elevado | `#0E211B` |
| `--surface-raised` | Tarjeta o panel | `#163329` |
| `--paper` | Inserción editorial | `#F7F2E7` |
| `--ink` | Texto principal | `#F8FAF7` |
| `--ink-muted` | Texto secundario | `#A7B8AF` |
| `--accent` | Acción y foco | `#F2B544` |
| `--accent-strong` | Hover | `#FFD37A` |
| `--brand` | Identidad | `#1B8A44` |
| `--focus` | Anillo de foco | `#7DD3FC` |

La proporción recomendada es 70 % neutro oscuro, 20 % papel y 10 % acento. El verde de marca aparece en detalles, no como fondo de toda la web.

### 7.3 Tipografía

- Familia única: **Geist**.
- Sin cursivas. Sin pesos 900.
- Escala: `text-xs` 12, `text-sm` 14, `text-base` 16, `text-lg` 18, `text-xl` 20, `text-2xl` 24, `text-3xl` 30, `text-4xl` 36, `text-5xl` 48, `text-6xl` 60, `text-7xl` 72.
- Titular de héroe: `text-5xl` en móvil y `text-7xl` en escritorio, con `text-wrap: balance`.
- Cuerpo: `text-base` o `text-lg`, `text-wrap: pretty`.
- Botones: 16 px semibold, altura mínima 48 px.
- Ancho máximo de titular y subtítulo: 680 px.

### 7.4 Radios, bordes y superficies

- Radios: 8, 12, 16, 24, 32 y completo.
- Radio anidado: interior = exterior − separación, solo si el resultado es mayor que 2.
- Sin bordes en un solo lado de una tarjeta.
- Sin degradados de fondo. La profundidad se consigue con luz, sombra y capas, no con `linear-gradient` de relleno.

### 7.5 Iconografía

- **Phosphor** como familia principal.
- Trazo 1,5 o 2, tamaño 16, 20 o 24.
- Nada de emoji como icono funcional.
- Banderas de país como SVG propio o texto, no emoji.

### 7.6 Movimiento

| Token | Valor |
|---|---|
| `--ease-fluid` | `cubic-bezier(0.32, 0.72, 0, 1)` |
| `--dur-fast` | 200 ms |
| `--dur-base` | 400 ms |
| `--dur-slow` | 700 ms |
| `--dur-scene` | 1200 ms |

Patrones:

- **Entrada estándar:** `translate-y-16 blur-md opacity-0` a `translate-y-0 blur-0 opacity-100`, 800 ms, escalonado de 60 ms.
- **Hover de tarjeta:** elevación de 4 px, sombra más profunda, inclinación máxima de 6°.
- **Cambio de capítulo:** fundido de superficie y desplazamiento de la luz ambiental.
- **Navegación:** píldora de cristal flotante, no barra pegada.

Todas las animaciones se implementan con `IntersectionObserver` o con `animation-timeline` y su respaldo. Nunca con `scroll` sin `requestAnimationFrame`.

### 7.7 Estrategia 3D

**Decisión recomendada:** un solo canvas WebGL, el globo, y CSS 3D para el resto. Es la vía con mejor relación entre impacto, coste y estabilidad móvil.

| Momento | Técnica | Coste | Riesgo |
|---|---|---|---|
| Héroe | Vídeo + 3 capas de parallax CSS + grano | Bajo | Bajo |
| Globo | Three.js optimizado, textura reducida, pausa fuera de viewport | Medio | Medio |
| Personajes | Carrusel CSS 3D con `preserve-3d`, arrastre y snap | Medio | Bajo |
| Libros | Portada en perspectiva, giro suave y lomo | Bajo | Bajo |
| Cartas | Sobre que se abre y papel que se despliega con `rotateX` | Medio | Bajo |
| Cierre | Transición al árbol con capas y luz, sin nuevo canvas | Bajo | Bajo |

**Lo que no se recomienda**

- WebGL a pantalla completa durante todo el scroll.
- Scroll hijacking o `scroll-snap` obligatorio en toda la página.
- Un canvas nuevo por sección.
- Librerías de animación adicionales si CSS resuelve el caso.
- Efectos que se activen sin `prefers-reduced-motion`.

Si en el futuro se quiere un héroe WebGL, debe ser una segunda fase con presupuesto propio y una medición estricta en móvil de gama media.

---

## 8. Plan por fases

Estimación para un equipo de un diseñador de producto y un desarrollador frontend senior. Los rangos incluyen revisión y QA.

### Fase 0. Higiene y seguridad, 1 semana

Objetivo: dejar la web actual sana antes de rediseñarla.

| Tarea | Detalle | Esfuerzo |
|---|---|---|
| Actualizar Next.js | Aplicar la actualización de seguridad recomendada por la CLI | 0,5 d |
| Corregir contraste | Idioma, etiqueta del manifiesto y estado no revelado | 0,5 d |
| Corregir ARIA | Globo con rol, etiquetas que contienen el texto visible | 1 d |
| Corregir tarjeta clicable | Botón real, sin `div` con `onClick` | 0,5 d |
| `lang` por locale en servidor | Mover al layout de idioma | 0,5 d |
| Fallback del globo localizado | «Cargando atlas interactivo» en EN | 0,25 d |
| Peso del héroe | Póster responsive y vídeo ≤ 2 MB | 0,5 d |
| Limpieza | Quitar `@fontsource-variable/geist`, `@curileta/motion`, variantes de héroe | 0,25 d |
| Verificación | Lighthouse 100 en accesibilidad y prueba de teclado | 0,5 d |

**Salida:** cero fallos de accesibilidad, sin aviso de seguridad, sin recursos muertos.

### Fase 1. Reestructuración y sistema, 2 a 3 semanas

Objetivo: que la página se entienda, se recorra y se sienta de una sola pieza.

| Tarea | Detalle | Esfuerzo |
|---|---|---|
| Decisión de tema | Landing oscura siempre, o doble tema con tokens | 0,5 d |
| Tokens semánticos | Superficies, texto, acento, foco, radios | 2 d |
| Cabecera fluida | Píldora de cristal, reducción al hacer scroll | 2 d |
| Menú móvil a pantalla completa | Morfología del icono, enlaces escalonados, foco atrapado | 2 d |
| Nueva estructura | 10 momentos, orden y anclas | 1 d |
| Personajes destacados | 6 fichas + enlace a `/personajes` | 2 d |
| Eliminar podio y barras | Limpieza de la sección | 1 d |
| Franja de prueba | Componente editorial | 1 d |
| Bloque «una serie, un libro, un mundo» | Tres resultados | 1 d |
| Migración de iconos | Cabecera, héroe, navegación, botones | 2 d |
| Auditoría tipográfica | Escala, pesos, tamaños arbitrarios | 2 d |
| QA ES/EN | Revisión de textos y desbordes | 1 d |

**Salida:** página de 8.000 a 9.500 px, una acción principal, sistema visual único, sin deuda de clases literales en la portada.

### Fase 2. Profundidad y coreografía, 3 a 4 semanas

Objetivo: que la experiencia se sienta 3D y fluida sin poner en riesgo el rendimiento.

| Tarea | Detalle | Esfuerzo |
|---|---|---|
| Héroe con capas | Parallax, luz, grano y entrada del titular | 3 d |
| Globo optimizado | Textura, DPR, pausa, idle, altura reservada | 4 d |
| Globo cinematográfico | Estados de cámara, ruta y monumento activo | 4 d |
| Carrusel 3D de personajes | CSS 3D, arrastre, snap, fallback accesible | 4 d |
| Libro 3D | Perspectiva, giro y lomo | 3 d |
| Sobre y carta | Apertura y despliegue con `rotateX` | 3 d |
| Hilo de capítulos | Indicador de brújula y transiciones de superficie | 3 d |
| Cierre | Regreso al árbol y acción final | 2 d |
| Movimiento reducido | Cobertura completa y QA | 1 d |

**Salida:** cuatro momentos con profundidad real, un solo canvas, 60 fps en escritorio y degradación limpia en móvil.

### Fase 3. Rendimiento, accesibilidad y medición, 2 semanas

Objetivo: demostrar que la experiencia nueva es mejor, no solo más bonita.

| Tarea | Detalle | Esfuerzo |
|---|---|---|
| Presupuesto de rendimiento | LCP, INP, CLS, peso de JS y de imágenes | 1 d |
| CI de Lighthouse | Umbral por ruta y bloqueo de regresiones | 2 d |
| Prueba móvil real | Android de gama media y iPhone | 2 d |
| Lector de pantalla | VoiceOver y NVDA en los flujos clave | 2 d |
| Teclado | Recorrido completo, foco y menú | 1 d |
| Analítica | Eventos de scroll, reproducción, libro y salida | 2 d |
| Experimentos | A/B de titular y de orden de secciones | 2 d |
| Documentación | Actualizar referencia técnica y guía de contenido | 1 d |

**Salida:** presupuesto verificado, WCAG 2.2 AA, datos para decidir la siguiente iteración.

### Fase 4. Evolución continua, mensual

- Campañas estacionales sobre el nuevo sistema de tokens.
- Nuevo episodio destacado de forma editorial, sin tocar código.
- Fichas de personaje ampliadas y galería.
- `llms.txt` actualizado con cada estreno.
- Revisión trimestral de contenido y enlaces.
- A/B de la acción primaria cuando haya volumen suficiente.

**Ruta rápida:** Fase 0 + Fase 1 en 3 o 4 semanas. Ya cambia la percepción de la web sin reescribir el 3D.  
**Ruta completa:** Fase 0 a 3 en 8 a 10 semanas. Es la que entrega la experiencia que describe el encargo.

---

## 9. Backlog priorizado

| ID | Prioridad | Problema | Acción | Fase | Esfuerzo |
|---|---|---|---|---|---|
| P0-01 | P0 | Next 16.4.0 con aviso de seguridad | Actualizar | 0 | 0,5 d |
| P0-02 | P0 | Tres fallos de contraste | Ajustar tokens y estados | 0 | 0,5 d |
| P0-03 | P0 | ARIA prohibido y nombres inconsistentes | Corregir roles y etiquetas | 0 | 1 d |
| P0-04 | P0 | Tarjeta clicable no operable con teclado | Botón real | 0 | 0,5 d |
| P0-05 | P0 | `lang` incorrecto en `/en` | Servidor por locale | 0 | 0,5 d |
| P0-06 | P0 | Fallback del globo en español | Localizar | 0 | 0,25 d |
| P0-07 | P0 | Vídeo de héroe de 3 MB | Recodificar y póster responsive | 0 | 0,5 d |
| P1-01 | P1 | Página de 15.269 px | Reducir a 10 momentos | 1 | 3 d |
| P1-02 | P1 | 19 fichas en portada | Destacar 6 | 1 | 2 d |
| P1-03 | P1 | Seis superficies y degradados múltiples | Tokens y una sola superficie de acento | 1 | 3 d |
| P1-04 | P1 | Cabecera plana | Píldora fluida y menú completo | 1 | 4 d |
| P1-05 | P1 | Sin prueba social | Franja editorial | 1 | 1 d |
| P1-06 | P1 | Propuesta de valor difusa | Bloque de tres resultados | 1 | 1 d |
| P1-07 | P1 | 73 archivos con Lucide | Migrar a Phosphor | 1 | 2 d |
| P1-08 | P1 | 81 tamaños arbitrarios y 66 `font-black` | Escala única | 1 | 2 d |
| P1-09 | P1 | Podio y porcentajes ficticios | Retirar de portada | 1 | 1 d |
| P1-10 | P1 | Titular largo y genérico | A/B de copy | 1 | 0,5 d |
| P2-01 | P2 | Héroe plano | Capas y parallax | 2 | 3 d |
| P2-02 | P2 | Globo pesado | Optimizar y pausar | 2 | 4 d |
| P2-03 | P2 | Globo sin narrativa | Estados de cámara | 2 | 4 d |
| P2-04 | P2 | Tarjetas sin 3D real | Inclinación y brillo | 2 | 2 d |
| P2-05 | P2 | Libros planos | Portada 3D | 2 | 3 d |
| P2-06 | P2 | Sobre estático | Apertura y despliegue | 2 | 3 d |
| P2-07 | P2 | Sin hilo entre secciones | Indicador y transiciones | 2 | 3 d |
| P2-08 | P2 | Cierre sin culminación | Regreso al árbol | 2 | 2 d |
| P3-01 | P3 | Sin presupuesto de rendimiento | CI y umbrales | 3 | 2 d |
| P3-02 | P3 | Sin datos de comportamiento | Eventos y embudos | 3 | 2 d |
| P3-03 | P3 | Sin `llms.txt` | Publicar y mantener | 3 | 1 d |
| P3-04 | P3 | Temas estacionales frágiles | Migrar a tokens | 3 | 2 d |

---

## 10. Criterios de aceptación

### Producto y contenido

- Una acción primaria visible en el héroe y repetida en el cierre.
- Una acción secundaria persistente, sin competir en el primer viewport.
- Diez momentos como máximo y una altura objetivo de 8.000 a 9.500 px en escritorio.
- Ninguna sección supera los 2.000 px.
- Todo dato numérico es verificable o está etiquetado como ficción lúdica.
- Ningún texto promete 3D interactivo donde solo hay ilustración.

### Visual

- Una familia tipográfica, sin cursivas, sin pesos 900.
- Todo tamaño de texto cae en la escala.
- Todo espaciado cae en la tabla de 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96.
- Un solo degradado de texto, en el `h1`.
- Sin bordes de un solo lado en tarjetas.
- Iconos de Phosphor.
- Radios anidados según la fórmula.

### Movimiento y 3D

- Una sola curva de easing en toda la portada.
- Todos los revelados usan `IntersectionObserver` o `animation-timeline`.
- Todo efecto tiene versión reducida.
- El globo pausa el render fuera del viewport.
- La inclinación de tarjetas se desactiva en táctil y con movimiento reducido.
- Ninguna animación bloquea la lectura ni el scroll.

### Rendimiento

| Métrica | Objetivo móvil | Objetivo escritorio |
|---|---|---|
| LCP | < 2,0 s | < 1,5 s |
| INP | < 200 ms | < 150 ms |
| CLS | < 0,05 | < 0,05 |
| JS inicial | < 180 KB gzip | < 220 KB gzip |
| Peso del héroe | < 1,5 MB | < 2,5 MB |
| Puntuación Lighthouse rendimiento | > 85 | > 95 |

### Accesibilidad

- Lighthouse accesibilidad 100.
- WCAG 2.2 AA verificado en los flujos de héroe, globo, personajes, libros, cartas, FAQ y menú.
- Ningún `aria-label` sobre un elemento sin rol.
- Ningún nombre accesible que no contenga el texto visible.
- Foco visible en todos los elementos interactivos.
- Recorrido completo con teclado, sin trampas.
- `prefers-reduced-motion` cubierto en todos los efectos.
- `lang` correcto en el HTML servido para ES y EN.

### SEO y AEO

- Lighthouse SEO 100.
- `h1` único por página.
- `Series`, `ItemList` y `FAQPage` presentes y válidos.
- `llms.txt` publicado.
- Enlaces internos desde la portada a `/mundo`, `/personajes` y `/libros`.
- Sin contenido duplicado entre portada y rutas internas.

---

## 11. KPIs y medición

La primera tarea de la Fase 3 es instrumentar. Sin línea base no hay forma de demostrar mejora.

| KPI | Qué mide | Objetivo |
|---|---|---|
| Scroll depth 50 % | Interés real en el relato | +15 puntos |
| Scroll depth 90 % | Llegada al cierre | +10 puntos |
| Clic en «Ver episodios» | Acción primaria | +20 % |
| Clic en libro | Acción secundaria | +10 % |
| Reproducción de vídeo | Consumo de producto | +15 % |
| Interacción con el globo | Uso de la pieza 3D | > 25 % de sesiones |
| Rebote | Calidad de entrada | −10 % |
| LCP móvil | Rendimiento percibido | < 2,0 s |
| INP | Fluidez | < 200 ms |
| CLS | Estabilidad | < 0,05 |

Eventos propuestos: `hero_cta_click`, `episode_play`, `globe_stop_select`, `character_open`, `book_cta_click`, `letter_open`, `faq_open`, `scroll_depth`, `section_view`.

---

## 12. Riesgos y decisiones pendientes

| Decisión | Opciones | Recomendación |
|---|---|---|
| Acción principal | Ver episodios / comprar libro / suscribirse | Ver episodios, con el libro como secundaria |
| Tema de la landing | Oscuro siempre / doble tema | Oscuro siempre, tema en rutas de contenido |
| Alcance 3D | Solo globo + CSS 3D / segundo canvas en héroe | Solo globo + CSS 3D |
| Número de personajes en portada | 6 / 8 / 19 | 6 destacados y enlace al catálogo |
| Prueba social | Podio local / testimonios reales / prensa | Testimonios reales cuando existan; mientras, omitir |
| Amazon | Selector de país / detección automática | Detección suave y enlace a otras tiendas |
| Librería de movimiento | CSS nativo / Framer Motion | CSS nativo; Framer solo si hace falta coreografía compleja |

**Riesgos**

- **Regresión de SEO** al cambiar el `h1` y el orden. Mitigación: mantener title, canonical, JSON-LD y enlaces; medir 4 semanas antes y después.
- **Coste del 3D en móvil.** Mitigación: presupuesto, prueba en gama media y fallback estático.
- **Pérdida de contenido percibido.** Mitigación: mover el catálogo completo a `/personajes` y enlazarlo con claridad.
- **Temas estacionales.** Mitigación: migrarlos a tokens antes de lanzar la nueva portada.
- **Contenido bilingüe.** Mitigación: QA en ambos idiomas en cada fase, no al final.

---

## 13. Anexo: mapa de archivos

| Área | Archivos principales |
|---|---|
| Héroe | `apps/web/src/features/home/HeroScene.tsx`, `heroVideos.ts`, `heroRoute.json` |
| Cabecera y menú | `apps/web/src/components/Header.tsx`, `ThemeToggle.tsx`, `LocaleSwitcher.tsx` |
| Sistema visual | `apps/web/src/app/globals.css`, `packages/design-system/src/tokens.css`, `apps/web/tailwind.config.ts` |
| Orden de secciones | `apps/web/src/lib/homepage-sections.ts` |
| Manifiesto | `apps/web/src/features/home/TaglineRevealSection.tsx` |
| Vídeo | `apps/web/src/features/home/HomeVideoShowcase.tsx` |
| Globo | `apps/web/src/features/home/Globe3DScene.tsx`, `Globe3DSceneDynamic.tsx`, `globe/pixarEarthTexture.ts`, `globe/monumentModels.ts` |
| Personajes | `apps/web/src/features/home/CharacterHubScene.tsx`, `packages/design-system` y `CharacterFavoritesProvider.tsx` |
| Libros | `apps/web/src/features/home/BooksScene.tsx`, `BookCoverPanel.tsx`, `AuthorLandingFeature.tsx` |
| Cartas | `apps/web/src/features/home/LettersScene.tsx`, `CharacterPassportSpread.tsx` |
| FAQ | `apps/web/src/features/home/HomeFaqSection.tsx` |
| Cierre y pie | `apps/web/src/features/home/ClosingScene.tsx`, `apps/web/src/components/Footer.tsx` |
| Layout e idioma | `apps/web/src/app/layout.tsx`, `apps/web/src/app/[locale]/layout.tsx` |
| Configuración | `apps/web/next.config.ts`, `apps/web/package.json` |
| Documentación | `Docs/BACKEND_TECHNICAL_REFERENCE.md`, este documento |

---

## 14. Próximo paso recomendado

Aprobar tres decisiones antes de escribir código:

1. **Acción principal:** ver episodios.
2. **Tema:** landing oscura cinematográfica, tema claro y oscuro solo en rutas de contenido.
3. **Alcance 3D:** un canvas WebGL para el globo y CSS 3D para personajes, libros, cartas y cierre.

Con esas tres decisiones, la Fase 0 y la Fase 1 se pueden ejecutar en paralelo y entregar una portada notablemente más corta, coherente y accesible en tres o cuatro semanas. La Fase 2 convierte esa base en la experiencia 3D fluida que pide el encargo, sin comprometer el rendimiento móvil.
