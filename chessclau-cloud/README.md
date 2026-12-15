# ChessClau Cloud Engine

A small Stockfish API for the ChessClau Analysis GitHub Pages frontend. It moves engine computation off the phone; it does not guarantee the same speed as a commercial chess service.

## Deploy free on Render

1. Sign in to https://render.com/ and connect the GitHub account that can access this repository.
2. Choose **New → Blueprint** and select this repository.
3. Render should detect `chessclau-cloud/render.yaml`. If prompted, approve creation of the `chessclau-cloud-engine` web service.
4. Choose the **Free** instance if asked. Wait for the Docker build and deploy to finish.
5. Open the service URL shown by Render. The home endpoint should return JSON with `"status":"ok"`; `/health` should return `"engineAvailable":true`.
6. Open the ChessClau Analysis page on GitHub Pages. Under **Opciones → Servidor de análisis en la nube**, paste the Render URL (for example, `https://your-service.onrender.com`) and press **Guardar servidor**.
7. Load a PGN and press **Analizar partida**. The page should send Stockfish positions to the server rather than start the local engine.

## Free-tier limitations

- Free Render services sleep after 15 minutes without traffic; the first request after sleep may take about a minute.
- Free compute is limited, so the cloud analysis may be slower or queue requests. This API serializes engine calculations and limits depth/time to protect the free instance.
- Render free services can restart. This API keeps no persistent user data.
- Do not use this unauthenticated demo as a public production API. It has basic request throttling, but that is not a substitute for authentication or robust abuse protection.
- Stockfish is free/open-source software; review its license and attribution requirements before redistributing modified binaries.

## Local development

Docker is the intended deployment path because it installs the system Stockfish executable. Build from this directory with `docker build -t chessclau-cloud .`, then run `docker run --rm -p 10000:10000 chessclau-cloud`.

## API

- `GET /`: service status
- `GET /health`: engine availability
- `POST /analyze`: JSON body `{"fen":"...","depth":10,"movetime_ms":1000}`

The response includes the best move, centipawn/mate score when available, principal variation, reached depth and `"source":"cloud"`.
