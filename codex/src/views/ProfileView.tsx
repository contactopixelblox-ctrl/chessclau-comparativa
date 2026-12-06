import { useMemo, type ChangeEvent, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { Icon } from "../components/Icon";
import { xpToNextLevel } from "../domain/progress";
import { isReviewDue } from "../domain/srs";
import type { AcademyProgress, AppSettings, SavedGame } from "../domain/types";

interface ProfileViewProps {
  progress: AcademyProgress;
  setProgress: Dispatch<SetStateAction<AcademyProgress>>;
  games: SavedGame[];
  onBackup: () => void;
  onRestoreBackup: (file: File) => void;
  onOpenPgn: (pgn: string) => void;
  notify: (message: string) => void;
}

function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function ProfileView({ progress, setProgress, games, onBackup, onRestoreBackup, onOpenPgn, notify }: ProfileViewProps) {
  const level = xpToNextLevel(progress.xp);
  const now = new Date();
  const today = dateKey(now);
  const daily = progress.dailyXp[today] ?? 0;
  const dueCount = progress.reviewCards.filter((card) => isReviewDue(card, now)).length;
  const activity = useMemo(() => Array.from({ length: 35 }, (_, index) => {
    const date = new Date(now);
    date.setDate(now.getDate() - (34 - index));
    const key = dateKey(date);
    return { key, date, xp: progress.dailyXp[key] ?? 0 };
  }), [progress.dailyXp, now]);
  const accuracy = progress.puzzleStats.attempts ? Math.round((progress.puzzleStats.solved / progress.puzzleStats.attempts) * 100) : 0;

  function updateSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
    setProgress((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));
    if (key === "theme") notify(value === "dark" ? "Modo oscuro activado." : "Modo claro activado.");
  }

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (file) onRestoreBackup(file);
    event.target.value = "";
  }

  const topics = Object.entries(progress.puzzleStats.byTheme).sort((a, b) => b[1].attempts - a[1].attempts);
  const achievements = [
    { label: "Primera lección", detail: "Comprendiste una idea nueva", done: progress.completedLessons.length >= 1, icon: "learn" as const },
    { label: "Ojo táctico", detail: "Resuelve 5 problemas", done: progress.puzzleStats.solved >= 5, icon: "target" as const },
    { label: "Constancia", detail: "Mantén 7 días de racha", done: progress.streak >= 7, icon: "flame" as const },
    { label: "Ruta completa", detail: "Aprueba un módulo", done: progress.completedCourses.length >= 1, icon: "trophy" as const },
  ];

  return (
    <section className="page-section profile-page">
      <div className="page-heading-row profile-heading">
        <div><p className="page-kicker">TU PROGRESO · GUARDADO LOCAL</p><h1>Perfil de estudio</h1><p className="page-lede">Cada acierto cuenta. Tu historial no sale de este dispositivo.</p></div>
        <button className="button button--outline" type="button" onClick={onBackup}><Icon name="download" size={16} /> Crear copia</button>
      </div>

      <div className="profile-overview">
        <div className="profile-level-block">
          <div className="profile-mascot" aria-label="Tiza, la mascota de Chess Clau">
            <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M13 54h38v5H13zM18 49h28l3 5H15zM17 48c2-7 1-12-2-18 6-2 10-7 12-15l-6-6c9-1 17 2 21 9l7 13c2 5 1 11-1 17z" /><path d="m14.7 15.8 3.4-5 3.8 3.5-2.2 4.8-4.4.9z" fill="var(--brand-accent)" /><circle cx="35" cy="19" r="1.6" fill="var(--brand-paper)" /></svg>
          </div>
          <div><span className="page-kicker">TIZA, TU COMPAÑERA DE ESTUDIO</span><h2>Nivel {level.current}</h2><p>Una idea aprendida vale más que una racha vacía.</p></div>
        </div>
        <div className="xp-progress-block">
          <div className="xp-progress-block__labels"><span>{progress.xp} XP totales</span><span>Nivel {level.current + 1}: {level.next} XP</span></div>
          <div className="xp-progress-track" role="progressbar" aria-label="Progreso al siguiente nivel" aria-valuenow={Math.round(level.progress)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${level.progress}%` }} /></div>
          <small>{Math.max(0, level.next - progress.xp)} XP para el siguiente nivel</small>
        </div>
      </div>

      <div className="profile-stat-columns">
        <div className="profile-stat-column"><span className="stat-icon"><Icon name="flame" size={19} /></span><strong>{progress.streak}</strong><span>días de racha</span></div>
        <div className="profile-stat-column"><span className="stat-icon"><Icon name="learn" size={19} /></span><strong>{progress.completedLessons.length}</strong><span>lecciones dominadas</span></div>
        <div className="profile-stat-column"><span className="stat-icon"><Icon name="target" size={19} /></span><strong>{accuracy}%</strong><span>acierto en puzzles</span></div>
        <div className="profile-stat-column"><span className="stat-icon"><Icon name="clock" size={19} /></span><strong>{dueCount}</strong><span>repasos pendientes</span></div>
      </div>

      <div className="profile-detail-grid">
        <section className="profile-section activity-section">
          <div className="profile-section-heading"><div><p className="page-kicker">ÚLTIMOS 35 DÍAS</p><h2>Constancia de estudio</h2></div><span>{daily} XP hoy</span></div>
          <div className="activity-calendar" role="img" aria-label="Calendario de actividad de las últimas cinco semanas">
            {activity.map((day) => <span key={day.key} className={`activity-cell${day.xp ? day.xp < 20 ? " activity-cell--low" : day.xp < 50 ? " activity-cell--mid" : " activity-cell--high" : ""}`} title={`${day.key}: ${day.xp} XP`} />)}
          </div>
          <div className="activity-key"><span>Menos</span><i /><i /><i /><i /><span>Más</span></div>
        </section>

        <section className="profile-section weakness-section">
          <div className="profile-section-heading"><div><p className="page-kicker">DATOS DE ENTRENAMIENTO</p><h2>Lo que estás practicando</h2></div><span>{progress.puzzleStats.attempts} intentos</span></div>
          {topics.length ? (
            <div className="topic-performance-list">
              {topics.slice(0, 5).map(([topic, stats]) => {
                const rate = Math.round((stats.solved / Math.max(1, stats.attempts)) * 100);
                return <div className="topic-performance-row" key={topic}><span>{topic}</span><div className="thin-progress"><span style={{ width: `${rate}%` }} /></div><b>{rate}%</b></div>;
              })}
            </div>
          ) : <p className="empty-stat">Resuelve algunos retos para ver tus temas fuertes y los que conviene repasar.</p>}
          {topics.length > 0 && <p className="recommendation-note"><Icon name="spark" size={15} /> {topics.sort((a, b) => (a[1].solved / Math.max(1, a[1].attempts)) - (b[1].solved / Math.max(1, b[1].attempts)))[0][0]} merece una sesión breve esta semana.</p>}
        </section>
      </div>

      <section className="profile-section achievements-section">
        <div className="profile-section-heading"><div><p className="page-kicker">LOGROS DE APRENDIZAJE</p><h2>Pequeñas metas, ideas duraderas.</h2></div><span>{achievements.filter((item) => item.done).length} / {achievements.length}</span></div>
        <div className="achievement-list">
          {achievements.map((item) => <div key={item.label} className={`achievement-item${item.done ? " is-earned" : ""}`}><span className="achievement-item__icon"><Icon name={item.icon} size={19} /></span><span><strong>{item.label}</strong><small>{item.detail}</small></span>{item.done && <Icon name="check" size={17} />}</div>)}
        </div>
      </section>

      <section className="profile-section settings-section">
        <div className="profile-section-heading"><div><p className="page-kicker">PREFERENCIAS</p><h2>Tu espacio, a tu manera.</h2></div><Icon name="settings" size={20} /></div>
        <div className="settings-list">
          <SettingRow icon={progress.settings.theme === "dark" ? "moon" : "sun"} title="Apariencia" detail="Elige el contraste que te resulte cómodo.">
            <button className="segmented-choice" type="button" aria-pressed={progress.settings.theme === "light"} onClick={() => updateSetting("theme", "light")}>Claro</button>
            <button className="segmented-choice" type="button" aria-pressed={progress.settings.theme === "dark"} onClick={() => updateSetting("theme", "dark")}>Oscuro</button>
          </SettingRow>
          <SettingRow icon="sound" title="Sonidos de jugada" detail="Tonos breves generados localmente.">
            <Toggle checked={progress.settings.sound} label="Sonidos de jugada" onChange={(value) => updateSetting("sound", value)} />
          </SettingRow>
          <SettingRow icon="vibrate" title="Vibración" detail="Respuesta táctil en dispositivos compatibles.">
            <Toggle checked={progress.settings.vibration} label="Vibración" onChange={(value) => updateSetting("vibration", value)} />
          </SettingRow>
          <SettingRow icon="learn" title="Tamaño del texto" detail="Aumenta la lectura en pantallas pequeñas.">
            <button className="segmented-choice" type="button" aria-pressed={progress.settings.textSize === "normal"} onClick={() => updateSetting("textSize", "normal")}>Normal</button>
            <button className="segmented-choice" type="button" aria-pressed={progress.settings.textSize === "large"} onClick={() => updateSetting("textSize", "large")}>Grande</button>
          </SettingRow>
          <SettingRow icon="target" title="Meta diaria" detail="Solo suma XP cuando aprendes o repasas.">
            <select className="setting-select" aria-label="Meta diaria" value={progress.settings.dailyGoal} onChange={(event) => updateSetting("dailyGoal", Number(event.target.value))}><option value={30}>30 XP</option><option value={60}>60 XP</option><option value={100}>100 XP</option></select>
          </SettingRow>
          <SettingRow icon="play" title="Perfil del motor" detail="Limita profundidad y consumo de batería.">
            <select className="setting-select" aria-label="Perfil del motor" value={progress.settings.engineProfile} onChange={(event) => updateSetting("engineProfile", event.target.value as AppSettings["engineProfile"])}><option value="ahorro">Ahorro</option><option value="equilibrado">Equilibrado</option><option value="maximo">Máximo</option></select>
          </SettingRow>
        </div>
      </section>

      <section className="profile-section backup-section">
        <div className="profile-section-heading"><div><p className="page-kicker">COPIAS Y PARTIDAS</p><h2>Tus datos son tuyos.</h2></div><Icon name="lock" size={19} /></div>
        <p>Chess Clau no tiene cuenta ni servidor. Exporta una copia JSON para mover tus datos a otro navegador o dispositivo.</p>
        <div className="backup-actions"><button className="button button--primary" type="button" onClick={onBackup}><Icon name="download" size={16} /> Exportar copia JSON</button><label className="button button--outline"><Icon name="upload" size={16} /> Importar copia<input type="file" accept="application/json,.json" onChange={onFile} /></label></div>
        <div className="saved-games-mini"><strong>{games.length} partidas guardadas</strong>{games.slice(0, 4).map((game) => <button type="button" key={game.id} onClick={() => onOpenPgn(game.pgn)}><span>{game.opponent} · {game.result}</span><small>{new Date(game.playedAt).toLocaleDateString("es-ES")}</small></button>)}</div>
      </section>
    </section>
  );
}

function SettingRow({ icon, title, detail, children }: { icon: "moon" | "sun" | "sound" | "vibrate" | "learn" | "target" | "play"; title: string; detail: string; children: ReactNode }) {
  return <div className="setting-row"><span className="setting-row__icon"><Icon name={icon} size={18} /></span><span className="setting-row__copy"><strong>{title}</strong><small>{detail}</small></span><div className="setting-row__control">{children}</div></div>;
}

function Toggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: (value: boolean) => void }) {
  return <button className={`toggle${checked ? " is-on" : ""}`} type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)}><span /></button>;
}