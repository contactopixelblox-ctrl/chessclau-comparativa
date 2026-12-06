# Despliegue

- **Hosting:** GitHub Pages con *Source: GitHub Actions* (workflow `.github/workflows/deploy.yml`).
- **Subdirectorio:** el sitio vive en `https://USUARIO.github.io/REPO/`. No se configura `base` en Vite porque no hay recursos referenciados con rutas absolutas: manifest, iconos, motor y service worker se piden con URLs relativas (`manifest.webmanifest`, `./sw.js`, `new URL("engine/…", document.baseURI)`), y la navegación usa hash (`#/learn`), por lo que no hace falta `404.html`. Verificado con `npm run serve:subdir` (prefijo `/chess-clau/`) y las pruebas E2E.
- **Pipeline:** `npm ci` → `npm test` → validación de contenido con Stockfish → `npm run build` → sustituir `__BUILD_ID__` en `dist/sw.js` por el hash del commit → E2E Playwright → publicar `dist/`.
- **Cabeceras:** Pages no permite COOP/COEP; por eso Stockfish es de un hilo.
- **Actualizaciones:** el hash en `sw.js` hace que cada despliegue sea un service worker distinto; la app avisa «Hay una versión nueva» y recarga al aceptar. La app se pide con red primero, por lo que quien esté en línea recibe la versión nueva aunque no acepte el aviso al abrirla de nuevo.
- **Limitación conocida:** el workflow no ha sido ejecutado en GitHub desde este entorno; sus pasos equivalentes se ejecutaron localmente (ver TESTING.md).
- **Sin sincronización entre dispositivos:** no hay backend. Usa Perfil → Exportar/Importar. Una vía opcional (archivo/Gist del usuario) queda en el ROADMAP.
