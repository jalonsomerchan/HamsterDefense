# Hamster Defense

Defensa de despensas para navegador con React, TypeScript, Vite y PixiJS. Interfaz en español.

## Jugar

Ejecuta `npm ci` y `npm run dev` con Node 24. Abre la dirección que imprima Vite. El botón del mapa permite empezar en cualquiera de los 30 escenarios de campaña y elegir la dificultad. La partida inicial usa Normal. La partida libre se desbloquea al progresar y la supervivencia continúa indefinidamente.

Elige una tarjeta y toca un hexágono. Confirma la compra con Colocar. Consulta la oleada con la bandera, coloca defensores compatibles con las polillas y pulsa Iniciar. Toca un defensor para ver sus evoluciones. Amplía con dos dedos, la rueda o los botones laterales y arrastra el mapa ampliado. En Ajustes encontrarás Cómo jugar.

## Instalación y guardado

Ejecuta `npm run build` y publica el contenido de `dist` en la raíz de un sitio HTTPS. Prueba localmente con `npm run preview`. Tras cargar el juego y terminar la instalación del service worker, se puede recargar sin conexión. En iOS abre el sitio en Safari y usa Compartir y Añadir a pantalla de inicio.

Cada navegador y origen mantiene una partida y estadísticas en almacenamiento local. Iniciar una partida nueva sustituye la actual. El editor de desarrollo está en `/?editor` y su vista previa no escribe en el guardado.

Consulta [CONTENT.md](CONTENT.md) para crear contenido y [AGENTS.md](AGENTS.md) para probar cambios.
