export interface Bot {
  id: string;
  name: string;
  emoji: string;
  elo: number;
  style: string;
  bio: string;
  /** Probabilidad de jugar una jugada al azar (hace más humano a los bots débiles). */
  blunder: number;
  quotes: { start: string; win: string; lose: string };
}

export const BOTS: Bot[] = [
  { id: "pip", name: "Pip", emoji: "🐣", elo: 500, style: "Despistado", blunder: 0.35, bio: "Mueve rápido, se emociona con las capturas y a veces olvida defender.", quotes: { start: "¡Vamos a jugar!", win: "¡Gané! ¡Qué suerte!", lose: "Uy… me ganaste." } },
  { id: "lia", name: "Lía", emoji: "🌼", elo: 750, style: "Curiosa", blunder: 0.2, bio: "Prueba ideas nuevas. Desarrolla bien, pero deja piezas sin protección.", quotes: { start: "Veamos qué sale.", win: "Buena partida, ¿revancha?", lose: "¡Muy bien jugado!" } },
  { id: "tomas", name: "Tomás", emoji: "🛡️", elo: 1000, style: "Defensivo", blunder: 0.1, bio: "Se encierra y espera tu error. Paciente, pero poco ambicioso.", quotes: { start: "Pasa lo que pase, aguanto.", win: "La paciencia gana partidas.", lose: "Me rindo… esta vez." } },
  { id: "clara", name: "Clara", emoji: "🎻", elo: 1300, style: "Posicional", blunder: 0.04, bio: "Le gustan los finales y las estructuras de peones sólidas.", quotes: { start: "Juguemos con calma.", win: "Una posición mejor se nota.", lose: "Has calculado mejor." } },
  { id: "marco", name: "Marco", emoji: "⚔️", elo: 1600, style: "Agresivo", blunder: 0, bio: "Ataca siempre. Si no lo frenas en el centro, te arrolla.", quotes: { start: "¡Al ataque!", win: "Mate… como siempre.", lose: "Bien defendido." } },
  { id: "valeria", name: "Valeria", emoji: "🧠", elo: 1900, style: "Calculadora", blunder: 0, bio: "Calcula variantes largas y castiga cada imprecisión.", quotes: { start: "Cada jugada cuenta.", win: "Lo vi diez jugadas antes.", lose: "Impresionante." } },
  { id: "aura", name: "Aura", emoji: "👑", elo: 2600, style: "Implacable", blunder: 0, bio: "El máximo nivel que permite el motor en tu dispositivo.", quotes: { start: "Ánimo, vas a aprender mucho.", win: "Revisa la partida: ahí está la lección.", lose: "Increíble. Enhorabuena." } },
];
