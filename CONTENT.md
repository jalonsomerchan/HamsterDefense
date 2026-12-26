# Crear contenido

## Mapas

Arranca Vite y abre `/?editor`. Pulsa Limpiar, Entrada y la casilla de inicio. Marca giros en Camino, elige Despensa y toca el destino. Repite desde Entrada para dibujar otras rutas, incluidos los tramos comunes. Pinta el terreno restante. Cada extremo inicial representa una entrada y cada extremo final una despensa. Todas comparten la reserva de comida.

Prueba el mapa y exporta el JSON. Cambia id al siguiente entero consecutivo, name y desc. Guarda el archivo en `src/boards/31.json` para el primer mapa añadido. La importación de Vite lo registra automáticamente. La miniatura usa las rutas. Los mapas iniciales se definen en specs de src/maps.ts mediante pares columna hexadecimal y fila decimal, con rutas separadas por comas.

- La cuadrícula tiene 15 columnas y 8 filas. El índice es fila × 15 + columna. Las coordenadas axiales son r = fila y q = columna − floor(r/2).
- tiles contiene 120 valores. En orden desde 0 son césped, camino, arena, roca, agua, flores, colina y madriguera. Los índices 1, 3 y 4 bloquean la construcción.
- paths contiene listas de índices vecinos ordenadas, una por ruta. validate rechaza tramos desconectados, caminos huérfanos y rutas con menos de cuatro posiciones útiles.
- family va de 0 a 4 en orden Jardín, Bosque, Desierto, Nieve y Fantasía. recommended va de 0 a 3. ice enumera los índices de camino rápidos. jumpStride indica el salto entre nodos para saltamontes, conservando el destino.
- waves fija el objetivo de campaña. Todos los modos continúan indefinidamente. interval es el intervalo base de aparición en segundos. groups permite sustituir oleadas concretas. Por ejemplo, `"groups": {"1":[0,0,1,0],"5":[4,4,10]}` cierra la quinta con la Reina Hormiga. Las demás usan src/waves.ts. El reparto de rutas es cíclico.

## Defensores y gráficos

Añade una llamada a hero al final de roster en src/catalog.ts. Indica nombre, coste, alcance, segundos entre ataques, potencia, capacidad aérea, clave de habilidad, descripción, tres ventajas y si es un apoyo. Conserva los nombres de ventaja que interpreta perk. Proporciona un índice de proyectil en heroes. Si no se especifica se usa una pipa.

Prepara cuatro imágenes originales cuadradas con transparencia, mismo pivote centrado y margen interior, una por nivel. Usa WebP con alfa de 192 × 192 píxeles o más. Los atlas integrados tienen cuatro columnas con celdas de 192 píxeles. atlas.webp incluye héroes, enemigos y terreno, levels.webp contiene las tres series de evoluciones e items.webp contiene los proyectiles y objetos. Para ampliar sin rehacer estos atlas añade archivos en public y asigna sus rutas en extraArt de src/art.ts. El defensor de índice 14 ocupa 112 a 115 y el siguiente 116 a 119. Comprueba la lectura en la tarjeta y sobre el tablero.

## Habilidades y enemigos

Para un impacto nuevo registra una función en skills de src/abilities.ts con la clave usada en hero. Recibe el objetivo e, los candidatos compatibles targets, la torre t, el estado g, el emisor visual fx y la función hit que aplica armadura y estados. Por ejemplo, para un golpe doble sobre una pareja usa `({e,targets,hit})=>{hit(e);const other=targets.find(a=>a!==e);if(other)hit(other)}`. Añade un test de alcance y de exclusión de voladores. Los cambios al ciclo de simulación, como un nuevo tipo de aura persistente, requieren ampliar las reglas del motor.

Añade enemigos al final de enemies con bug. Los argumentos son nombre, resistencia, velocidad, armadura, robo, comportamiento y recompensa. A partir de 100 semillas se considera jefe. Se pueden reutilizar fly, jump, split, reflect, summon, shield, sprint y heal. Registra la imagen en extraArt con índice 1024 + ID para los nuevos enemigos. Inclúyelos en groups o amplía la selección de src/waves.ts. Mantén los ID existentes.

## Equilibrio

Ajusta rules en src/catalog.ts para semillas, reservas, devolución y dificultad. Alterna grupos rápidos, protegidos y aéreos. Deja tiempo para obtener cobertura aérea antes de introducir polillas. Comprueba la primera compra y las zonas en que convergen las rutas. Ejecuta npm test tras cada cambio. La simulación de campaña usa solo los defensores disponibles en cada etapa de Normal. Una victoria de esa formación comprueba que existe una solución y deja pendiente comparar otras estrategias y dificultades con jugadores.

## Progresión

En src/progression.ts, thresholds usa el ID de cada defensor como índice. El valor indica el mínimo de oleadas acumuladas necesarias para contratarlo. Al añadir un defensor, añade su umbral y comprueba la cobertura de vuelo antes de la primera polilla. La campaña otorga estrellas y habilita el siguiente mapa al superar waves. Los otros modos suman oleadas para los defensores.

El guardado v2 conserva los contadores de oleadas y bajas ya contabilizadas de cada partida. Los datos antiguos carecen del total histórico de oleadas. La migración estima el progreso previo a partir del mejor récord de cada mapa y conserva las estrellas y las torres existentes.
