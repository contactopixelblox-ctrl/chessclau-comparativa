import { useCallback, useEffect, useState } from "react";
import { initialProgress } from "./domain/progress";
import type { AcademyProgress, AppSection, BackupFile, SavedGame } from "./domain/types";
import { isValidBackup, loadGames, loadProgress, makeBackup, restoreBackup, saveGame, saveProgress } from "./domain/storage";
import { SideNavigation, MobileNavigation } from "./components/Navigation";
import { Icon } from "./components/Icon";
import { LogoMark } from "./components/Logo";
import { LearnView } from "./views/LearnView";
import { PracticeView } from "./views/PracticeView";
import { PlayView } from "./views/PlayView";
import { AnalyzeView } from "./views/AnalyzeView";
import { ProfileView } from "./views/ProfileView";
import { t } from "./i18n";

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const sectionTitles: Record<AppSection, string> = {
  learn: t("nav.learn"),
  practice: t("nav.practice"),
  play: t("nav.play"),
  analyze: t("nav.analyze"),
  profile: t("nav.profile"),
};

export default function App() {
  const [section, setSection] = useState<AppSection>("learn");
  const [progress, setProgress] = useState<AcademyProgress>(initialProgress);
  const [games, setGames] = useState<SavedGame[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [openingPgn, setOpeningPgn] = useState<string | null>(null);
  const [analysisPgn, setAnalysisPgn] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 3600);
  }, []);

  useEffect(() => {
    let live = true;
    Promise.all([loadProgress(), loadGames()]).then(([storedProgress, storedGames]) => {
      if (!live) return;
      setProgress({ ...initialProgress, ...storedProgress, settings: { ...initialProgress.settings, ...storedProgress.settings } });
      setGames(storedGames);
      setHydrated(true);
    });
    return () => { live = false; };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    const timeout = window.setTimeout(() => void saveProgress(progress), 220);
    return () => window.clearTimeout(timeout);
  }, [progress, hydrated]);

  useEffect(() => {
    document.documentElement.dataset.theme = progress.settings.theme;
    document.documentElement.dataset.textSize = progress.settings.textSize;
  }, [progress.settings.theme, progress.settings.textSize]);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || window.location.protocol === "file:") return;
    let registration: ServiceWorkerRegistration | null = null;
    let wasControlled = Boolean(navigator.serviceWorker.controller);
    const checkWaiting = () => {
      if (registration?.waiting) setWaitingWorker(registration.waiting);
    };

    const baseUrl = new URL("./", document.baseURI);
    navigator.serviceWorker.register(new URL("./sw.js", document.baseURI), { scope: baseUrl.pathname }).then((result) => {
      registration = result;
      checkWaiting();
      result.addEventListener("updatefound", () => {
        const installing = result.installing;
        installing?.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) checkWaiting();
        });
      });
    }).catch(() => notify("La app funciona, pero no se pudo activar el modo sin conexión."));

    const controllerChanged = () => {
      if (wasControlled) {
        setWaitingWorker(null);
        window.location.reload();
      } else {
        wasControlled = true;
      }
    };
    navigator.serviceWorker.addEventListener("controllerchange", controllerChanged);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", controllerChanged);
  }, [notify]);

  useEffect(() => {
    const captureInstall = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", captureInstall);
    return () => window.removeEventListener("beforeinstallprompt", captureInstall);
  }, []);

  async function installApp() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") notify("Chess Clau se instalará en tu dispositivo.");
    setInstallPrompt(null);
  }

  async function exportBackup() {
    const backup = await makeBackup(progress);
    downloadJson(backup, `chess-clau-copia-${new Date().toISOString().slice(0, 10)}.json`);
    notify("Copia de seguridad descargada.");
  }

  async function importBackup(file: File) {
    try {
      const value: unknown = JSON.parse(await file.text());
      if (!isValidBackup(value)) throw new Error("El archivo no es una copia válida de Chess Clau.");
      await restoreBackup(value as BackupFile);
      setProgress({ ...initialProgress, ...value.progress, settings: { ...initialProgress.settings, ...value.progress.settings } });
      setGames(value.games);
      notify("Copia restaurada correctamente.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "No se pudo leer la copia.");
    }
  }

  const saveFinishedGame = useCallback((game: SavedGame) => {
    setGames((current) => [game, ...current.filter((item) => item.id !== game.id)].slice(0, 50));
    void saveGame(game);
  }, []);

  function practiceOpening(pgn: string) {
    setOpeningPgn(pgn);
    setSection("play");
  }

  function openSavedPgn(pgn: string) {
    setAnalysisPgn(pgn);
    setSection("analyze");
  }

  function activateUpdate() {
    waitingWorker?.postMessage({ type: "SKIP_WAITING" });
  }

  return (
    <div className="app-shell">
      <SideNavigation current={section} onSelect={setSection} />
      <div className="app-main">
        <header className="topbar">
          <div className="topbar__brand"><LogoMark /><div><span>ACADEMIA DE AJEDREZ</span><strong>{sectionTitles[section]}</strong></div></div>
          <div className="topbar__actions">
            <span className="topbar-xp"><Icon name="spark" size={16} /><b>{progress.xp}</b><small>XP</small></span>
            {installPrompt && <button className="install-button" type="button" onClick={() => void installApp()}><Icon name="download" size={16} /><span>Instalar</span></button>}
            <button className="icon-button topbar-settings" type="button" aria-label="Abrir perfil y ajustes" onClick={() => setSection("profile")}><Icon name="settings" size={19} /></button>
          </div>
        </header>

        {waitingWorker && (
          <div className="update-banner" role="status"><span>Hay una versión nueva disponible.</span><button type="button" onClick={activateUpdate}>Actualizar ahora</button><button className="update-banner__close" type="button" aria-label="Cerrar aviso" onClick={() => setWaitingWorker(null)}><Icon name="close" size={15} /></button></div>
        )}

        <main className="content-area" key={section}>
          <div className="page-enter">
            {section === "learn" && <LearnView progress={progress} setProgress={setProgress} notify={notify} />}
            {section === "practice" && <PracticeView progress={progress} setProgress={setProgress} notify={notify} onPracticeOpening={practiceOpening} />}
            {section === "play" && <PlayView progress={progress} startPgn={openingPgn} notify={notify} onSaveGame={saveFinishedGame} />}
            {section === "analyze" && <AnalyzeView progress={progress} initialPgn={analysisPgn} savedGames={games} notify={notify} onOpenPgn={openSavedPgn} />}
            {section === "profile" && <ProfileView progress={progress} setProgress={setProgress} games={games} onBackup={() => void exportBackup()} onRestoreBackup={(file) => void importBackup(file)} onOpenPgn={openSavedPgn} notify={notify} />}
          </div>
        </main>

        <footer className="mobile-footer"><MobileNavigation current={section} onSelect={setSection} /></footer>
      </div>

      <div className={`toast-message${toast ? " is-visible" : ""}`} role="status" aria-live="polite"><span className="toast-message__mark"><Icon name="check" size={16} /></span>{toast}</div>
    </div>
  );
}

function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}