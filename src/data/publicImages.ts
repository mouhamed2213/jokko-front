// Images réelles de fond des pages publiques (Unsplash haute qualité, optimisées w=1200).
// Si une image tarde à charger ou est bloquée hors-ligne, le dégradé de secours
// teinté en vert foncé par <Photo /> reste affiché automatiquement en fallback.
export const images = {
  hero: "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=2200&q=85",
  pricing: "/images/pages/tarifs.jpg",
  help: "/images/pages/aide.jpg",
  contact: "/images/pages/contact.jpg",
  cta: "https://images.unsplash.com/photo-1556742400-b5b7c5121f99?auto=format&fit=crop&w=1600&q=80",
  sectors: {
    boutique:
      "https://images.unsplash.com/photo-1556742400-b5b7c5121f99?auto=format&fit=crop&w=1200&q=80",
    supermarche:
      "https://images.unsplash.com/photo-1759197894183-ffffa3c7fcd4?auto=format&fit=crop&w=1200&q=80",
    pharmacie:
      "https://images.unsplash.com/photo-1580281657527-47f249e8f4df?auto=format&fit=crop&w=1200&q=80",
    quincaillerie:
      "https://images.unsplash.com/photo-1514443031610-8c063c7a9822?auto=format&fit=crop&w=1200&q=80",
    restaurant:
      "https://images.unsplash.com/photo-1556742393-d75f468bfcb0?auto=format&fit=crop&w=1200&q=80",
    multiboutiques:
      "https://images.unsplash.com/photo-1481437156560-3205f6a55735?auto=format&fit=crop&w=1200&q=80",
  },
} as const;

/** Image + dégradé de secours : si l'URL échoue, le dégradé vert foncé reste visible. */
export const bgImage = (
  url: string,
  fallback = "linear-gradient(135deg,#0f3d2e,#09241b)",
) => `url('${url}'), ${fallback}`;
