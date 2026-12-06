# Despliegue

## Configuración

- Vite compila con `--base=./`; no se fija un nombre de usuario ni de repositorio.
- `vite-plugin-singlefile` deja HTML, CSS y UI JS inline. Motor, WASM, manifest, iconos y `sw.js` son archivos de `public/`.
- La app crea las URLs estáticas respecto de `document.baseURI`; el service worker usa `self.registration.scope`. Esto admite `https://USUARIO.github.io/REPOSITORIO/`.
- GitHub Pages publica `dist/` como artifact con `actions/upload-pages-artifact` y `actions/deploy-pages`.

## Publicación

1. Sube el proyecto a la rama `main`.
2. En GitHub selecciona **Settings → Pages → Source: GitHub Actions**.
3. Revisa el workflow `Deploy Chess Clau to Pages` y copia la URL de Pages cuando finalice.
4. Abre la URL HTTPS. El primer `install` del service worker precarga el app shell y Stockfish WASM.

El flujo CI corre `npm ci`, `npm test`, `npm run typecheck`, `npm run licenses`, `npm run build` y `npm run test:pages` antes de desplegar.

## Actualizaciones y caché

Un cambio en `public/sw.js` crea una nueva versión del worker. El worker nuevo espera; la interfaz anuncia **Hay una versión nueva disponible** y el usuario decide cuándo activar `SKIP_WAITING`. Al activarse, limpia cachés antiguas. No se actualiza mientras el usuario está a mitad de una acción sin pedir permiso.

No cambies el `base` a `/` ni hagas referencias absolutas a `/assets`, `/stockfish` o `/manifest`: en Pages eso apuntaría a la raíz del dominio, no al subdirectorio del repositorio.

## Comprobación local

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run test:pages
npm run preview
```

`npm run test:pages` monta el build bajo una ruta simulada `/repo/` y consulta HTML, manifest, service worker, worker del motor y WASM. Es una comprobación HTTP estática, no sustituye la instalación real en Android.