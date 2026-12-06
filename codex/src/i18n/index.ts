export type Locale = "es";

const messages = {
  es: {
    nav: {
      learn: "Aprender",
      practice: "Practicar",
      play: "Jugar",
      analyze: "Analizar",
      profile: "Perfil",
    },
    app: {
      title: "Chess Clau",
      description: "Academia de ajedrez gratuita en español",
    },
  },
} as const;

export type MessageKey = "nav.learn" | "nav.practice" | "nav.play" | "nav.analyze" | "nav.profile" | "app.title" | "app.description";

export function t(key: MessageKey, locale: Locale = "es"): string {
  const [group, name] = key.split(".") as ["nav" | "app", string];
  return messages[locale][group][name as keyof (typeof messages)[typeof locale][typeof group]];
}