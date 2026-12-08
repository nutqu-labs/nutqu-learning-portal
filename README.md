# nutqu-learning-portal

Portal de práctica de nutqu: un sitio estático (GitHub Pages) donde los niños resuelven el material aprobado en `nutqu-learning-generator`.

- **Sin compilación ni dependencias:** HTML, CSS y módulos de JavaScript.
- **Solo lee JSON:** `packages/index.json` y `packages/<id>/v<n>.json`, con el contrato de `schemas/`. Los escribe `nutqu publish`; no se editan a mano.
- **No calcula respuestas:** compara lo que responde el niño con la respuesta y los distractores del paquete (`js/check.js`).
- **Juegos y sin respuestas a la vista:** cada ejercicio se juega en uno de 10 juegos (`js/games/`), elegido por la semilla del ítem. Si se acaban los intentos, se muestran los pasos con el resultado tapado y el niño lo completa.
- **Resultados:** se guardan en el navegador y se descargan como JSON para `nutqu results import`.

## Uso local

```bash
npm start            # http://localhost:8000
npm test             # node --test, sin dependencias
```

Con `?demo` (`http://localhost:8000/?demo`) usa los paquetes de ejemplo de `tests/fixtures/`, con alias genéricos.

## Publicar material

Desde el generador: `nutqu approve <paquete>` y `nutqu publish <paquete>`. Luego, aquí: commit y push.

Todo lo que entra a este repo es público: los paquetes llevan solo el alias del niño.
