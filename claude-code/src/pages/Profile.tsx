import { useEffect, useMemo, useRef, useState } from "react";
import { Bar, Button, Card, Chip, Empty, Mascot, PageHeader } from "@/components/ui";
import { ACHIEVEMENTS, currentStreak, dayKey, levelProgress } from "@/lib/gamification";
import { exportBackup, importBackup, resetAll, useStore } from "@/lib/store";
import { toast, updateSettings } from "@/lib/actions";
import { engine, PROFILE_LABEL, type PerfProfile } from "@/lib/engine";
import { canInstall, onInstallChange, promptInstall } from "@/lib/pwa";
import { go } from "@/lib/handoff";
import { endgames, openings, puzzles, courses } from "@/lib/content";
import { THEME_LABEL } from "@/lib/content";
import { dueCards } from "@/lib/srs";
import { cn } from "@/utils/cn";

export default function Profile() {
  const progress = useStore((s) => s.progress);
  const settings = useStore((s) => s.settings);
  const attempts = useStore((s) => s.attempts);
  const games = useStore((s) => s.games);
  const srs = useStore((s) => s.srs);
  const lp = levelProgress(progress.xp);
  const streak = currentStreak(progress);
  const today = progress.dayXp[dayKey(Date.now())] ?? 0;

  const days = useMemo(() => {
    const out: { key: string; xp: number; label: string }[] = [];
    for (let i = 27; i >= 0; i--) {
      const t = Date.now() - i * 86_400_000;
      out.push({ key: dayKey(t), xp: progress.dayXp[dayKey(t)] ?? 0, label: new Date(t).toLocaleDateString("es", { day: "numeric", month: "short" }) });
    }
    return out;
  }, [progress.dayXp]);

  // Rendimiento por tema / apertura / modalidad
  const stats = useMemo(() => {
    const by: Record<string, { kind: string; ok: number; n: number }> = {};
    for (const a of attempts) {
      const k = `${a.kind}|${a.key}`;
      by[k] ??= { kind: a.kind, ok: 0, n: 0 };
      by[k].n++;
      if (a.ok) by[k].ok++;
    }
    return Object.entries(by).map(([k, v]) => ({ key: k.split("|")[1], ...v, acc: Math.round((v.ok / v.n) * 100) }));
  }, [attempts]);
  const weak = stats.filter((s) => s.n >= 3 && s.acc < 60).sort((a, b) => a.acc - b.acc);
  const strong = stats.filter((s) => s.n >= 3 && s.acc >= 80).sort((a, b) => b.acc - a.acc);
  const phaseErr = useMemo(() => {
    const acc: Record<string, number> = {};
    for (const g of games) for (const [k, v] of Object.entries(g.review?.phaseErrors ?? {})) acc[k] = (acc[k] ?? 0) + v;
    return Object.entries(acc).sort((a, b) => b[1] - a[1]);
  }, [games]);

  const recs: string[] = [];
  for (const w of weak.slice(0, 3)) {
    const label = THEME_LABEL[w.key] ?? w.key;
    if (w.kind === "puzzle") recs.push(`Practica puzzles de «${label}» (${w.acc}% de acierto a la primera).`);
    else if (w.kind === "opening") recs.push(`Repasa la apertura «${w.key}» en Practicar → Aperturas.`);
    else if (w.kind === "lesson" || w.kind === "concept") recs.push(`Vuelve a la lección «${w.key}» y repasa sus ejercicios.`);
    else if (w.kind === "endgame") recs.push(`Repite el final «${w.key}» contra el motor.`);
    else recs.push(`Juega más partidas contra bots de menor nivel para ganar confianza (${w.key}).`);
  }
  if (phaseErr[0]) recs.push(`Tus errores graves se concentran en el ${phaseErr[0][0]} (${phaseErr[0][1]}). Revisa tus partidas en esa fase.`);
  const due = dueCards(srs).length;
  if (due) recs.push(`Tienes ${due} tarjetas de repaso pendientes.`);

  return (
    <div className="space-y-4">
      <PageHeader title="Perfil" subtitle="Tu progreso, estadísticas y ajustes" />
      <Card className="flex items-center gap-4">
        <Mascot size={72} mood={today >= settings.dailyGoal ? "cheer" : "happy"} />
        <div className="min-w-0 flex-1">
          <p className="text-xl font-extrabold">Nivel {lp.level}</p>
          <Bar pct={lp.pct} className="my-1.5" label="Progreso de nivel" />
          <p className="text-sm text-muted">
            {lp.into}/{lp.need} XP · {progress.xp} XP en total
          </p>
        </div>
      </Card>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Card className="p-3">
          <p className="text-2xl font-extrabold">🔥 {streak}</p>
          <p className="text-xs text-muted">Racha (mejor {progress.bestStreak})</p>
        </Card>
        <Card className="p-3">
          <p className="text-2xl font-extrabold">{today}/{settings.dailyGoal}</p>
          <p className="text-xs text-muted">XP de hoy</p>
        </Card>
        <Card className="p-3">
          <p className="text-2xl font-extrabold">{progress.counters.lessons}</p>
          <p className="text-xs text-muted">Lecciones</p>
        </Card>
      </div>

      <section aria-label="Calendario de actividad">
        <h2 className="mb-2 font-extrabold">Actividad (28 días)</h2>
        <Card>
          <div className="grid grid-cols-7 gap-1.5">
            {days.map((d) => (
              <div
                key={d.key}
                title={`${d.label}: ${d.xp} XP`}
                aria-label={`${d.label}: ${d.xp} XP`}
                role="img"
                className={cn("aspect-square rounded-md", d.xp === 0 ? "bg-line" : d.xp < settings.dailyGoal ? "bg-brand/45" : "bg-brand")}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">Solo cuenta aprender: lecciones, aciertos, repasos y partidas.</p>
        </Card>
      </section>

      <section aria-label="Logros">
        <h2 className="mb-2 font-extrabold">
          Logros ({progress.achievements.length}/{ACHIEVEMENTS.length})
        </h2>
        <div className="grid grid-cols-2 gap-2">
          {ACHIEVEMENTS.map((a) => {
            const has = progress.achievements.includes(a.id);
            return (
              <div key={a.id} className={cn("rounded-xl border p-3 text-sm", has ? "border-brand/50 bg-brand/10" : "border-line bg-card opacity-60")}>
                <p className="text-xl" aria-hidden>
                  {has ? a.icon : "🔒"}
                </p>
                <p className="font-bold">{a.title}</p>
                <p className="text-xs text-muted">{a.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section aria-label="Estadísticas">
        <h2 className="mb-2 font-extrabold">Estadísticas</h2>
        {stats.length === 0 ? (
          <Empty>Resuelve puzzles y lecciones para ver tu rendimiento por tema.</Empty>
        ) : (
          <Card className="space-y-2">
            {stats
              .sort((a, b) => b.n - a.n)
              .slice(0, 10)
              .map((s) => (
                <div key={s.kind + s.key}>
                  <div className="flex justify-between text-sm">
                    <span>
                      <b>{THEME_LABEL[s.key] ?? s.key}</b> <span className="text-muted">· {s.kind}</span>
                    </span>
                    <span className="font-bold">
                      {s.acc}% <span className="font-normal text-muted">({s.n})</span>
                    </span>
                  </div>
                  <Bar pct={s.acc} label={`Acierto en ${s.key}`} className="mt-1 h-2" />
                </div>
              ))}
          </Card>
        )}
        {strong.length > 0 && (
          <p className="mt-2 text-sm">
            💪 <b>Fortalezas:</b> {strong.slice(0, 3).map((s) => THEME_LABEL[s.key] ?? s.key).join(", ")}
          </p>
        )}
        {weak.length > 0 && (
          <p className="mt-1 text-sm">
            🎯 <b>A mejorar:</b> {weak.slice(0, 3).map((s) => THEME_LABEL[s.key] ?? s.key).join(", ")}
          </p>
        )}
        {recs.length > 0 && (
          <Card className="mt-2 border-accent/50">
            <p className="font-bold">Qué practicar ahora</p>
            <ul className="mt-1 list-disc pl-5 text-sm">{recs.map((r) => <li key={r}>{r}</li>)}</ul>
            <Button variant="soft" className="mt-2 w-full" onClick={() => go("#/practice")}>
              Ir a practicar
            </Button>
          </Card>
        )}
        <p className="mt-2 text-xs text-muted">
          Contenido disponible: {courses.length} cursos, {puzzles.length} puzzles, {openings.length} aperturas, {endgames.length} finales.
        </p>
      </section>

      <Settings />
    </div>
  );
}

function Settings() {
  const s = useStore((x) => x.settings);
  const fileRef = useRef<HTMLInputElement>(null);
  const [installable, setInstallable] = useState(canInstall());
  const [kind, setKind] = useState(engine.kind);
  useEffect(() => {
    const a = onInstallChange(() => setInstallable(canInstall()));
    const b = engine.subscribe(() => setKind(engine.kind));
    return () => {
      a();
      b();
    };
  }, []);

  const download = () => {
    const blob = new Blob([exportBackup()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chess-clau-copia-${dayKey(Date.now())}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast("Copia de seguridad descargada", "ok");
  };

  const Toggle = ({ label, value, on }: { label: string; value: boolean; on: (v: boolean) => void }) => (
    <label className="flex min-h-12 items-center justify-between gap-3">
      <span className="font-semibold">{label}</span>
      <input type="checkbox" role="switch" checked={value} onChange={(e) => on(e.target.checked)} className="h-6 w-11 accent-[var(--brand)]" />
    </label>
  );

  return (
    <section aria-label="Ajustes" className="space-y-3">
      <h2 className="font-extrabold">Ajustes</h2>
      <Card className="space-y-1">
        <p className="font-semibold">Tema</p>
        <div className="flex gap-2" role="radiogroup" aria-label="Tema">
          {(["auto", "light", "dark"] as const).map((t) => (
            <Chip key={t} active={s.theme === t} onClick={() => updateSettings({ theme: t })}>
              {t === "auto" ? "Automático" : t === "light" ? "Claro" : "Oscuro"}
            </Chip>
          ))}
        </div>
        <Toggle label="Sonidos" value={s.sound} on={(v) => updateSettings({ sound: v })} />
        <Toggle label="Vibración" value={s.vibrate} on={(v) => updateSettings({ vibrate: v })} />
        <Toggle label="Coordenadas en el tablero" value={s.coords} on={(v) => updateSettings({ coords: v })} />
        <div>
          <label htmlFor="goal" className="font-semibold">
            Meta diaria
          </label>
          <select id="goal" value={s.dailyGoal} onChange={(e) => updateSettings({ dailyGoal: Number(e.target.value) })} className="mt-1 min-h-12 w-full rounded-xl border border-line bg-bg px-3">
            {[15, 30, 50, 100].map((g) => (
              <option key={g} value={g}>
                {g} XP {g === 15 ? "(relajada)" : g === 30 ? "(normal)" : g === 50 ? "(intensa)" : "(máxima)"}
              </option>
            ))}
          </select>
        </div>
      </Card>
      <Card className="space-y-2">
        <p className="font-semibold">Rendimiento del motor</p>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Perfil de rendimiento">
          {(Object.keys(PROFILE_LABEL) as PerfProfile[]).map((p) => (
            <Chip key={p} active={s.profile === p} onClick={() => updateSettings({ profile: p })}>
              {PROFILE_LABEL[p]}
            </Chip>
          ))}
        </div>
        <p className="text-sm text-muted">
          Motor activo: <b>{kind === "stockfish" ? "Stockfish 19 lite (WASM, 1 hilo)" : kind === "builtin" ? "motor básico propio (Stockfish no se pudo cargar)" : "aún no cargado (se carga al jugar o analizar)"}</b>. Ahorro usa menos tiempo y memoria; el análisis se cancela al salir de la pantalla.
        </p>
      </Card>
      <Card className="space-y-2">
        <p className="font-semibold">Tus datos</p>
        <p className="text-sm text-muted">Todo se guarda en este dispositivo (IndexedDB). No hay sincronización entre dispositivos: usa la copia de seguridad para moverlos.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="ghost" onClick={download}>⬇ Exportar</Button>
          <Button variant="ghost" onClick={() => fileRef.current?.click()}>⬆ Importar</Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label="Importar copia de seguridad"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              importBackup(await f.text());
              toast("Copia restaurada", "ok");
            } catch (err) {
              toast((err as Error).message);
            }
          }}
        />
        <Button
          variant="danger"
          className="w-full"
          onClick={() => {
            if (confirm("¿Borrar todo tu progreso en este dispositivo? Esta acción no se puede deshacer.")) resetAll();
          }}
        >
          Borrar todos los datos
        </Button>
      </Card>
      {installable && (
        <Button className="w-full" onClick={() => promptInstall()}>
          📲 Instalar Chess Clau
        </Button>
      )}
      <p className="pb-2 text-center text-xs text-muted">Chess Clau 1.0 · GPL-3.0 · Stockfish © sus autores (GPLv3)</p>
    </section>
  );
}
