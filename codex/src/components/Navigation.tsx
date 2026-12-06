import type { AppSection } from "../domain/types";
import { t } from "../i18n";
import { Icon, type IconName } from "./Icon";
import { LogoMark } from "./Logo";

interface NavigationProps {
  current: AppSection;
  onSelect: (section: AppSection) => void;
}

const items: { id: AppSection; label: string; icon: IconName }[] = [
  { id: "learn", label: t("nav.learn"), icon: "learn" },
  { id: "practice", label: t("nav.practice"), icon: "practice" },
  { id: "play", label: t("nav.play"), icon: "play" },
  { id: "analyze", label: t("nav.analyze"), icon: "analyze" },
  { id: "profile", label: t("nav.profile"), icon: "profile" },
];

function NavigationItems({ current, onSelect, mobile = false }: NavigationProps & { mobile?: boolean }) {
  return (
    <nav className={mobile ? "mobile-nav" : "side-nav"} aria-label="Navegación principal">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`nav-item${current === item.id ? " is-active" : ""}`}
          aria-current={current === item.id ? "page" : undefined}
          onClick={() => onSelect(item.id)}
        >
          <Icon name={item.icon} size={20} />
          <span>{item.label}</span>
          {current === item.id && <span className="nav-item__indicator" aria-hidden="true" />}
        </button>
      ))}
    </nav>
  );
}

export function SideNavigation({ current, onSelect }: NavigationProps) {
  return (
    <aside className="app-sidebar">
      <button type="button" className="sidebar-brand" onClick={() => onSelect("learn")} aria-label="Chess Clau, ir a aprender">
        <LogoMark />
      </button>
      <p className="sidebar-caption">TU MESA DE ESTUDIO</p>
      <NavigationItems current={current} onSelect={onSelect} />
      <div className="sidebar-foot">
        <div className="sidebar-foot__mark" aria-hidden="true"><LogoMark compact /></div>
        <div>
          <p>Una jugada a la vez.</p>
          <span>Tu progreso queda en este dispositivo.</span>
        </div>
      </div>
    </aside>
  );
}

export function MobileNavigation({ current, onSelect }: NavigationProps) {
  return <NavigationItems current={current} onSelect={onSelect} mobile />;
}