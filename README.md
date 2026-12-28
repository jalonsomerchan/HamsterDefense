# Hamster Defense

Defensa de despensas para navegador con React, TypeScript, Vite y PixiJS. Interfaz en español.

## Jugar

Ejecuta `npm ci` y `npm run dev` con Node 24. Abre la dirección que imprima Vite. Elige la dificultad y el modo en Nueva partida o Elegir mapa.

- **Campaña**. Empiezas en El primer sendero. Supera 10 oleadas en Jardín, 12 en Bosque, 14 en Desierto, 16 en Nieve y 18 en Fantasía para conseguir estrellas y abrir el siguiente mapa. Puedes avanzar o seguir sin límite conservando tus defensores y semillas. Perder después de la meta conserva lo conseguido.
- **Estilo libre**. Juega cualquier mapa desbloqueado. Tras pulsar Iniciar, las oleadas se encadenan sin pausa por defecto.
- **Supervivencia**. También es infinita y permite preparar cada oleada manualmente por defecto.

Semillero y Cacahuetero están disponibles al empezar. Las oleadas superadas en todos los modos se suman para desbloquear al resto. Los candados muestran las oleadas que faltan.

Elige una tarjeta y toca un hexágono. Confirma la compra con Colocar. Consulta la oleada con la bandera, coloca defensores compatibles con las polillas y pulsa Iniciar. Toca un defensor para ver sus evoluciones. Amplía con dos dedos, la rueda o los botones laterales y arrastra el mapa ampliado. En Ajustes encontrarás Cómo jugar.

## Instalación y guardado

Ejecuta `npm run build` y publica el contenido de `dist` en la raíz de un sitio HTTPS. Prueba localmente con `npm run preview`. Tras cargar el juego y terminar la instalación del service worker, se puede recargar sin conexión. En iOS abre el sitio en Safari y usa Compartir y Añadir a pantalla de inicio.

Cada navegador y origen mantiene una partida y estadísticas en almacenamiento local. Iniciar una partida nueva sustituye la actual. El editor de desarrollo está en `/?editor` y su vista previa no escribe en el guardado.

Consulta [CONTENT.md](CONTENT.md) para crear contenido y [AGENTS.md](AGENTS.md) para probar cambios.

## GitHub Pages

El sitio se sirve desde https://hamsterdefense.alon.one/ con base y ámbito de la PWA en `/`. Cada push a `master` ejecuta `.github/workflows/pages.yml`. También se puede lanzar desde Actions → Deploy Hamster Defense to Pages → Run workflow en esa rama. El trabajo de publicación solo recibe los archivos de `dist` después de pasar lint, pruebas y compilación.

En Settings → Pages, mantén GitHub Actions como origen y `hamsterdefense.alon.one` como dominio personalizado. El CNAME del DNS apunta a `jalonsomerchan.github.io`. El archivo public/CNAME se copia al artefacto y no sustituye la configuración de Pages. Activa Enforce HTTPS cuando GitHub lo permita. Tras el despliegue, comprueba la portada, el manifiesto y una recarga sin conexión desde el dominio HTTPS.

## Actualizaciones

La PWA busca versiones nuevas al abrir, recuperar el foco o la conexión y cada minuto en primer plano, sin reutilizar la caché HTTP del service worker. Instala el nuevo conjunto de recursos y lo aplica al volver al inicio; no interrumpe una carrera ni una oleada. Conserva el guardado existente, estadísticas y juego sin conexión.

Después de compilar, ejecuta `node pwa-update.mjs` con Chromium de Playwright instalado para reproducir dos despliegues con la caché HTTP de diez minutos, la actualización diferida y la recarga sin conexión. Si compilaste con PAGES_BASE_PATH, usa ese mismo valor para la prueba.

### Analítica anónima

AlonApi registra una apertura por documento, partidas nuevas (no reanudaciones), oleadas y objetivos completados, defensores colocados y fin de partida por pérdida. No se registran disparos, enemigos individuales ni acciones automáticas por fotograma. Solo se guardan estadísticas agregadas por navegador y tipo de dispositivo, sin IP ni User-Agent completo para analítica, cookies o identificadores; DNT/GPC se respeta. Los envíos no afectan a la partida ni a la PWA.
