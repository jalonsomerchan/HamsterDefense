# Guía de mantenimiento

Usa Node 24 y npm. Conserva TypeScript estricto y la interfaz española. Mantén identificadores numéricos publicados. Una reordenación de catálogos requiere migrar las partidas con una versión nueva en src/save.ts.

## Responsabilidades

- src/engine.ts simula pasos fijos de 1/30 s. Mantén el estado serializable y determinista. No importes Pixi, React ni APIs de navegador en las reglas. Las referencias a enemigos en disparos usan uid para permitir el reciclaje.
- src/catalog.ts contiene defensores, enemigos y economía. Añade entradas al final y conserva sus índices. Registra nuevos impactos en src/abilities.ts y declara sus proyectiles y sprites en el catálogo y src/art.ts.
- src/maps.ts define la cuadrícula axial y construye las rutas. Incorpora nuevos mapas mediante JSON de src/boards. Ajusta la composición en src/waves.ts o en groups de cada mapa. Sigue las instrucciones y el contrato gráfico de CONTENT.md.
- src/render.ts es dueño de la escena, texturas, cámara, interpolación y gestos. Mantén el fondo estático en caché y recicla los sprites. La selección de casillas no debe realizar compras.
- src/navigation.ts mantiene la sesión. src/App.tsx actualiza los paneles al cambiar el estado visible. El audio vive en src/audio.ts. El editor solo se importa en desarrollo.
- vite.config.ts gestiona instalación y precaché. Comprueba el patrón de archivos al introducir formatos.

## Verificación

1. Ejecuta `npm test`, `npm run lint` y `npm run build`. Revisa cobertura aérea, venta, ocupación, habilidades, guardado y accesibilidad de las rutas al cambiar reglas.
2. Con Vite activo, ejecuta `URL=http://localhost:5175/ node editor-check.mjs`, ajustando el puerto. Requiere Chromium de Playwright.
3. Ejecuta `npm run preview -- --port 4217` y, desde otra terminal, `URL=http://localhost:4217 OFFLINE=1 node check.mjs`. Repite con `URL=http://localhost:4217 WEBKIT=1 node check.mjs`. Instala los navegadores con `npx playwright install chromium webkit` si faltan.
4. Antes de publicar comprueba los gestos simultáneos, el bloqueo de pantalla, la instalación y la fluidez en dispositivos físicos. El caso de 500 enemigos prueba estabilidad numérica del motor. No mide los fotogramas por segundo.
