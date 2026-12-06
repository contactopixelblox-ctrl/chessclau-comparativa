import { useEffect, useState } from "react";
import Learn from "@/pages/Learn";
import Practice from "@/pages/Practice";
import Play from "@/pages/Play";
import Analyze from "@/pages/Analyze";
import Profile from "@/pages/Profile";
import { Toaster, Mascot } from "@/components/ui";
import { loadState, useStore } from "@/lib/store";
import { engine } from "@/lib/engine";
import { registerSW } from "@/lib/pwa";
import { cn } from "@/utils/cn";

const TABS = [
  { id: "learn", label: "Aprender", icon: "📚", el: Learn },
  { id: "practice", label: "Practicar", icon: "🧩", el: Practice },
  { id: "play", label: "Jugar", icon: "♟️", el: Play },
  { id: "analyze", label: "Analizar", icon: "🔍", el: Analyze },
  { id: "profile", label: "Perfil", icon: "👤", el: Profile },
] as const;

function useRoute() {
  const read = () => (location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "learn") as string;
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const h = () => {
      setRoute(read());
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return TABS.some((t) => t.id === route) ? route : "learn";
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [update, setUpdate] = useState<null | (() => void)>(null);
  const route = useRoute();
  const theme = useStore((s) => s.settings.theme);
  const profile = useStore((s) => s.settings.profile);

  useEffect(() => {
    loadState().then(() => setReady(true));
    registerSW((apply) => setUpdate(() => apply));
  }, []);

  useEffect(() => {
    engine.setProfile(profile);
  }, [profile]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = theme === "dark" || (theme === "auto" && mq.matches);
      document.documentElement.classList.toggle("dark", dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", dark ? "#0f1720" : "#17624f");
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [theme]);

  if (!ready)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3">
        <Mascot size={96} />
        <p className="font-bold text-muted">Cargando Chess Clau…</p>
      </div>
    );

  const Page = TABS.find((t) => t.id === route)!.el;

  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-accent focus:p-2 focus:text-black">
        Saltar al contenido
      </a>
      <Toaster />
      {update && (
        <div role="alert" className="sticky top-0 z-40 flex items-center justify-between gap-3 bg-accent px-4 py-2 text-sm font-bold text-black">
          Hay una versión nueva.
          <button onClick={update} className="min-h-10 rounded-lg bg-black px-3 text-white">
            Actualizar
          </button>
        </div>
      )}
      <main id="main" className="flex-1 px-4 pb-28 pt-5">
        <Page />
      </main>
      <nav aria-label="Navegación principal" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card/95 backdrop-blur">
        <ul className="mx-auto flex max-w-xl">
          {TABS.map((t) => (
            <li key={t.id} className="flex-1">
              <a
                href={`#/${t.id}`}
                aria-current={route === t.id ? "page" : undefined}
                className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-bold", route === t.id ? "text-brand" : "text-muted")}
              >
                <span className={cn("rounded-full px-4 py-0.5 text-xl transition", route === t.id && "bg-brand/15")} aria-hidden>
                  {t.icon}
                </span>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
