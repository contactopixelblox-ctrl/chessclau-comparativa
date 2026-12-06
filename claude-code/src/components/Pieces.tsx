/** Piezas originales de Chess Clau dibujadas con formas SVG simples (caja de 45×45). Licencia: la del proyecto. */
const WHITE = { fill: "#fffaf0", stroke: "#26303c", detail: "#26303c" };
const BLACK = { fill: "#323a4e", stroke: "#0b0f19", detail: "#e9eef5" };

function Base() {
  return <rect x="10" y="34" width="25" height="5" rx="2" />;
}

export function PieceShape({ type, color }: { type: string; color: "w" | "b" }) {
  const c = color === "w" ? WHITE : BLACK;
  let body: React.ReactNode;
  switch (type) {
    case "p":
      body = (
        <>
          <circle cx="22.5" cy="13" r="5.5" />
          <path d="M15.5 34 C15.5 27 19 25 22.5 20 C26 25 29.5 27 29.5 34 Z" />
          <Base />
        </>
      );
      break;
    case "r":
      body = (
        <>
          <path d="M13 34 V17 H32 V34 Z" />
          <path d="M11.5 17 V8 H16 V12 H20.5 V8 H24.5 V12 H29 V8 H33.5 V17 Z" />
          <Base />
        </>
      );
      break;
    case "n":
      body = (
        <>
          <path d="M13 34 C13 27 16 22 21 19 C18 18.5 15 20 12 22.5 L10.5 19.5 L19 9.5 L21 5 L24.5 8 C32 10 35.5 19 33 34 Z" />
          <circle cx="22" cy="13" r="1.4" fill={c.detail} stroke="none" />
          <Base />
        </>
      );
      break;
    case "b":
      body = (
        <>
          <path d="M15 34 C15 28 18.5 26 22.5 21 C26.5 26 30 28 30 34 Z" />
          <ellipse cx="22.5" cy="14.5" rx="5.2" ry="7.2" />
          <circle cx="22.5" cy="6" r="2.3" />
          <path d="M20 13 L25 17" stroke={c.detail} strokeWidth="1.6" fill="none" />
          <Base />
        </>
      );
      break;
    case "q":
      body = (
        <>
          <path d="M13.5 34 L10.5 14 L17.5 24 L22.5 9 L27.5 24 L34.5 14 L31.5 34 Z" />
          <circle cx="10.5" cy="12" r="2.4" />
          <circle cx="22.5" cy="7" r="2.4" />
          <circle cx="34.5" cy="12" r="2.4" />
          <Base />
        </>
      );
      break;
    default:
      body = (
        <>
          <path d="M13.5 34 C12 27 17 24 22.5 23 C28 24 33 27 31.5 34 Z" />
          <path d="M15.5 25 C15 19 30 19 29.5 25" />
          <rect x="21" y="3.5" width="3" height="11" rx="0.8" />
          <rect x="17.5" y="7" width="10" height="3" rx="0.8" />
          <Base />
        </>
      );
  }
  return (
    <g fill={c.fill} stroke={c.stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      {body}
    </g>
  );
}
