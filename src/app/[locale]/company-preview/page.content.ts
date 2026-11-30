import { t, type Dictionary } from "intlayer";

const content = {
  key: "company-preview",
  content: {
    title: t({ fr: "Aperçu des cartes", en: "Company cards preview" }),
    loading: t({ fr: "Chargement…", en: "Loading…" }),
    error: t({ fr: "Impossible de charger les entreprises.", en: "Unable to load companies." }),
    empty: t({ fr: "Aucune entreprise disponible.", en: "No companies available." }),
    incomplete: t({ fr: "Certaines variantes de cartes sont indisponibles.", en: "Some card variants are unavailable." }),
  },
} satisfies Dictionary;

export default content;
