# Guía Rápida de Administración — `curileta.com/admin`

Guía de 1 página para gestionar toda la web sin tocar código. **Regla de oro:** todo contenido nuevo se guarda en **borrador** hasta el visto bueno final de Lester.

## 1. Borrador, Vista Previa Firmada, Historial y Papelera
- En **Contenido general** (`/admin/contenidos`) y editores asociados, usa la barra superior de ciclo de vida:
  - **Vista previa firmada:** genera un enlace temporal seguro (`/api/preview?token=...`) para revisar borradores en vivo sin publicarlos. Pulsa **Salir** en la barra inferior cuando termines.
  - **Historial y revertir:** consulta quién y cuándo modificó cada ficha y revierte a cualquier versión anterior en 1 clic.
  - **Papelera:** retirar un contenido lo mueve a la papelera recuperable sin perder sus datos.

## 2. Portada por Bloques Reordenables (`siteSettings`)
- En `/admin/contenidos` → **Ajustes de portada** → **Bloques reordenables de portada**:
  - Usa las flechas ↑ / ↓ para cambiar el orden de los bloques (`hero`, `seasonalEvent`, `taglineReveal`, `videos`, `globe`, `characters`, `books`, `downloadables`, `riddles`, `upcomingEpisode`, `faq`, `closing`, etc.).
  - Activa o desactiva **Visible / Oculto** y personaliza opcionalmente **Título ES/EN**, **CTA ES/EN** y **Destino** por bloque.

## 3. Eventos de Temporada (`Europe/Madrid` y Prioridad)
- En `/admin/eventos`: configura fechas en zona horaria `Europe/Madrid`, **prioridad** (para resolver solapes entre Navidad, Año Nuevo y Reyes), vídeo de cabecera, intensidad de partículas (en Navidad activa nevada realista + ráfagas de ventisca + acumulación de nieve) y **audio apagado por defecto**.

## 4. Vídeos de YouTube y Destacados
- En `/admin/youtube`: sincroniza el canal `@AventurasdeCurileta`, marca **Destacado (`featured`)** para fijar un vídeo en primera posición de la portada (ej. `QxI_o25oFE8` en Navidad; `a-h6oGa1My4` como especial sin spoilers), y edita títulos/descripciones ES/EN.

## 5. Libro Único Promocionado en Amazon
- En `/admin/libros`: se promociona únicamente ***La Vuelta al Mundo*** (`80` páginas) con sus dos enlaces oficiales de Amazon: **Tapa blanda (`B0H2CT8S14`)** y **Tapa dura (`B0H1ZR6RV7`)**. Cualquier otro libro de prueba queda archivado.

## 6. Descargables Gratuitos y Acertijos (Cero Datos de Menores)
- `/descargables` ofrece láminas, cartas a Papá Noel/Reyes, sobres, máscaras y fondos (`1080×1920`, `1920×1080`, tablet) **sin registro y sin recoger datos de niños**.
- Los acertijos de temporada incluyen dificultad, pista desplegable y respuesta oculta.
