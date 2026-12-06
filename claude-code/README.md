# Chess Clau ♟️

Academia de ajedrez gratuita, en español, instalable como PWA y pensada para Android. Sin backend, sin cuenta, coste de operación 0 USD (GitHub Pages).

**Qué incluye (v1.0):** tablero táctil accesible · Stockfish 19 lite (WASM, 1 hilo) con motor de respaldo propio · 7 bots con personalidad · revisión de partida con clasificación y gráfica · laboratorio PGN con variantes y comentarios · puzzles por tema y dificultad · cursos y lecciones interactivas con examen de nivel · repaso espaciado (SM-2 simplificado) · explorador de aperturas · finales con práctica · XP, nivel, racha, meta diaria, logros, calendario · estadísticas con recomendaciones · copia de seguridad JSON · modo claro/oscuro · funciona sin conexión.

Estado real de cada función y sus límites: [TESTING.md](TESTING.md) y [ROADMAP.md](ROADMAP.md).

## Publicar en GitHub Pages (paso a paso)

### 1. Descargar y descomprimir
- **Computadora:** descarga `Chess-Clau.zip`, clic derecho → *Extraer todo* (Windows) o doble clic (macOS/Linux).
- **Móvil (Android):** descarga el ZIP, ábrelo con *Archivos* (Files by Google) → *Extraer*. Para subir carpetas desde el móvil es más cómodo usar la web de GitHub en modo «Sitio de escritorio» en Chrome, o la app Termux con `git`.

### 2. Crear el repositorio
1. Entra en <https://github.com/new>.
2. Nombre: `chess-clau` (si usas otro, no hace falta tocar nada: la app usa rutas relativas).
3. Público, **sin** README/.gitignore/licencia. Pulsa *Create repository*.

### 3. Subir los archivos
- **Computadora, web:** en el repo vacío pulsa *uploading an existing file* y arrastra **el contenido** de la carpeta (incluida `.github`, que es oculta; si no la ves, activa «mostrar archivos ocultos»). Pulsa *Commit changes*.
- **Computadora, terminal:**
  ```bash
  cd Chess-Clau
  git init && git add -A && git commit -m "Chess Clau 1.0"
  git branch -M main
  git remote add origin https://github.com/USUARIO/chess-clau.git
  git push -u origin main
  ```
- **Móvil:** la subida web no admite carpetas completas bien; usa Termux (`pkg install git`) con los mismos comandos, o sube desde una computadora.

### 4. Activar GitHub Pages
*Settings → Pages → Build and deployment → Source: **GitHub Actions**.*

### 5. Lanzar el despliegue y obtener la URL
Cada `push` a `main` lanza el workflow. También: *Actions → Test y despliegue → Run workflow*. Al terminar (verde), la URL aparece en el job *deploy* y en *Settings → Pages*: `https://USUARIO.github.io/chess-clau/`.

### 6. Instalar en Android
Abre la URL en **Chrome** → menú ⋮ → *Instalar aplicación* / *Añadir a pantalla de inicio* (o el botón «Instalar Chess Clau» en Perfil). Abre la app una vez con conexión y juega una partida para que se guarde el motor; después funciona sin conexión.

### 7. Actualizar a una versión nueva
Sube los cambios a `main`. La app instalada detecta el nuevo service worker y muestra el aviso «Hay una versión nueva → Actualizar». Tus datos (IndexedDB) se conservan.

### 8. Reconstruir desde cero (local)
```bash
npm ci
npm test                 # pruebas unitarias
npm run validate:content # valida posiciones/soluciones (añade -- --engine para usar Stockfish)
npm run build            # genera dist/
npm run serve:subdir     # sirve dist en http://localhost:4173/chess-clau/ (simula Pages)
npx playwright install chromium && npm run test:e2e   # E2E móvil emulado
```

## Estructura
`src/lib` dominio, motor, SRS, almacenamiento · `src/components` UI y tablero · `src/pages` pantallas · `src/content` cursos/puzzles/aperturas/finales en JSON · `public` PWA y motor · `scripts` utilidades · `e2e` pruebas Playwright. Ver [ARCHITECTURE.md](ARCHITECTURE.md).

## Licencia
GPL-3.0-or-later (por incluir Stockfish, GPLv3). Ver [LICENSES.md](LICENSES.md).
