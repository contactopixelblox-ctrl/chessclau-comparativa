# Chess Clau

Academia de ajedrez gratuita, en español y sin cuenta. Chess Clau funciona en el navegador, guarda el progreso localmente y puede instalarse como PWA desde una URL HTTPS.

## Qué incluye

- Tablero táctil con movimientos legales, enroque, captura al paso, promoción y detección de mate/tablas mediante `chess.js`.
- Seis rivales locales con personalidad y nivel aproximado. Stockfish 19 lite de un hilo se ejecuta en un Web Worker; no requiere COOP/COEP. Si el worker falla, la partida ofrece un modo sencillo de respaldo y lo indica.
- Laboratorio PGN con importación, exportación, navegación, anotaciones y variantes creadas desde una posición.
- Ocho puzzles originales, rutas con 9 cursos y 54 lecciones evaluables, explorador de aperturas con seis líneas, repaso espaciado y progreso local.
- Perfil con XP, nivel, racha de actividad real, meta diaria, logros, calendario, preferencias y copia JSON.
- PWA con manifest, iconos propios, caché del núcleo y del motor. Las rutas y recursos son relativos para funcionar bajo `/<repositorio>/` en GitHub Pages.

La cobertura está detallada en [ROADMAP.md](./ROADMAP.md). La academia ya incluye contenido P1 medible, pero los árboles avanzados de aperturas, algunos finales teóricos y la revisión de variantes importadas siguen siendo mejoras pendientes; no se presentan como terminados.

## Requisitos

- Node.js 20.19 o superior y npm 10 para reconstruir.
- GitHub Pages es suficiente para publicar. No hay backend, cuenta, llamadas externas ni coste de operación.

## Ejecutar y verificar

```sh
npm ci
npm test
npm run typecheck
npm run licenses
npm run build
npm run test:pages
npm run preview
```

`npm run build` usa `vite build --base=./`. El archivo `dist/index.html` contiene el JavaScript y CSS de la interfaz; `dist/stockfish/`, el service worker, el manifest y los iconos permanecen como archivos estáticos relativos. El motor se carga solo al jugar o analizar.

## Publicar en GitHub Pages desde una computadora

1. Descarga `Chess-Clau.zip` y descomprímelo. Si trabajas desde el repositorio, no subas `node_modules` ni `dist`.
2. En GitHub, crea un repositorio nuevo. Para una academia pública, selecciona visibilidad pública; GitHub Pages permite publicar repositorios públicos en el plan gratuito.
3. En la carpeta extraída, configura el remoto y sube el proyecto:

   ```sh
   cd Chess-Clau
   git init
   git add .
   git commit -m "Publica Chess Clau"
   git branch -M main
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```

4. Abre **Settings → Pages** y selecciona **Source: GitHub Actions**.
5. El workflow `.github/workflows/pages.yml` instala, prueba, valida licencias, construye y publica el sitio. Espera a que termine el workflow `Deploy Chess Clau to Pages` en la pestaña **Actions**.
6. En **Settings → Pages** aparecerá la dirección. Para un repositorio normal será `https://USUARIO.github.io/REPOSITORIO/`; el workflow también funciona si se publica en la raíz `https://USUARIO.github.io/`.

No cambies el sitio a una ruta absoluta: el build y la PWA resuelven manifest, worker, iconos y motor desde la URL actual del proyecto.

## Publicar desde Android

La ruta más fiable en móvil es usar el navegador y Termux para subir el proyecto con Git; GitHub Pages no puede desplegar un ZIP que se haya subido como un único archivo.

1. Descarga `Chess-Clau.zip` en Android y extráelo con el gestor de archivos. Instala Termux desde una fuente oficial y concede acceso al almacenamiento.
2. En Termux, instala Git y entra en la carpeta extraída (ajusta la ruta si el gestor de archivos usa otro nombre):

   ```sh
   termux-setup-storage
   pkg install git
   cd /storage/emulated/0/Download/Chess-Clau
   git init
   git add .
   git commit -m "Publica Chess Clau"
   git branch -M main
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```

3. Si GitHub solicita autenticación, usa el flujo de autenticación de GitHub o un token con permiso de escritura guardado solo en Termux. **No** lo escribas en un archivo del proyecto ni en un comando que quede en el historial.
4. Desde Chrome, entra al repositorio, abre **Settings → Pages**, elige **Source: GitHub Actions** y espera el workflow. Copia la URL que muestra Pages.

También puedes crear el repositorio en github.com desde el móvil. Si usas la subida web en vez de Git, asegúrate de incluir el archivo `.github/workflows/pages.yml`; sin él no se ejecutará el despliegue.

## Instalar en Android

1. Abre la URL publicada en **Chrome para Android** y espera a que termine la primera carga. La PWA precarga el núcleo y el motor; la descarga inicial del motor es de aproximadamente 1.9 MB.
2. Usa **Instalar aplicación** si Chrome muestra el botón, o abre **⋮ → Instalar aplicación / Añadir a pantalla de inicio**.
3. Para el primer uso sin conexión, mantén Chrome abierto unos segundos después de la carga para que finalice la caché. Luego puedes probar el modo avión y abrir Chess Clau desde el icono.
4. Para actualizar, publica la nueva versión y espera el nuevo despliegue. La app mostrará **Hay una versión nueva disponible**; toca **Actualizar ahora**. Si no aparece, cierra y vuelve a abrir la app o actualiza la pestaña.

La instalación y el service worker requieren HTTPS (GitHub Pages lo proporciona). Abrir `index.html` con `file://` sirve solo para inspeccionar archivos y no instala una PWA.

## Actualizar el proyecto

- Con Git: descarga o integra la nueva versión, revisa los cambios y haz `git add .`, `git commit` y `git push`. GitHub Actions publica la actualización.
- Sin Git: reemplaza los archivos en el repositorio con la nueva versión, conservando `Settings → Pages: GitHub Actions`; revisa que el workflow siga presente.
- Los datos no se sincronizan entre dispositivos. Antes de cambiar de navegador o teléfono, usa **Perfil → Exportar copia JSON** y luego **Importar copia** en el otro dispositivo.

## Reconstruir desde cero

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run test:pages
```

Para desarrollo usa `npm run dev`. Para revisar el build local usa `npm run preview`. El ZIP entregado no contiene `node_modules` ni `dist`; ambos se regeneran con esos comandos.

## Datos y privacidad

Progreso, partidas y preferencias se guardan en IndexedDB. Si IndexedDB no está disponible, se usa un respaldo pequeño en `localStorage`. No hay sincronización automática ni servidor. Los archivos JSON de cursos, puzzles y aperturas son contenido original de Chess Clau; no se incorporan datasets de Chess.com, Lichess ni Duolingo.

## Licencia

Chess Clau se distribuye bajo **GNU GPL v3** porque incorpora Stockfish.js, licenciado bajo GPL-3.0. Consulta [LICENSE](./LICENSE), [LICENSES.md](./LICENSES.md) y el aviso incluido junto al motor. La licencia de Stockfish y su fuente correspondiente deben conservarse al redistribuir el proyecto.