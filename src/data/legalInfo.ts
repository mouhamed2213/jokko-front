export const LEGAL_INFO = {
  appName: "Jokko Business",
  siteUrl: "https://jokko-business.com",
  termsVersion: "2026-11-30",
  lastUpdated: "30 novembre 2026",

  publisher: {
    fullName: "Mouhamed Bassirou Khouma",
    statusLabel: "Éditeur indépendant — Service en phase de lancement (immatriculation en cours)",
    // Ville/quartier affichés publiquement (évite d'exposer le numéro de domicile personnel)
    publicLocation: "Hann Maristes, Dakar, Sénégal",
    email: "contact@jokko-business.com",
    phones: ["+221 78 296 43 86", "+221 75 833 77 57"],
    // À renseigner dès obtention du statut juridique et du récépissé CDP :
    ninea: null as string | null,
    rccm: null as string | null,
    cdpReceipt: null as string | null,
  },

  hosts: [
    {
      role: "Application Web (Frontend)",
      name: "Cloudflare, Inc. (Cloudflare Pages)",
      location: "101 Townsend St, San Francisco, CA 94107, États-Unis",
      website: "https://www.cloudflare.com",
    },
    {
      role: "Serveur applicatif (Backend / API)",
      name: "OVH SAS (OVHcloud)",
      location: "2 rue Kellermann, 59100 Roubaix, France",
      website: "https://www.ovhcloud.com",
    },
    {
      role: "Base de données PostgreSQL & Stockage des fichiers (images, logos)",
      name: "Supabase Inc.",
      location: "970 Toa Payoh North #07-04, Singapour / Infrastructure cloud",
      website: "https://supabase.com",
    },
    {
      role: "Envoi d'emails transactionnels (vérification, sécurité)",
      name: "Mailtrap (Railsware Products Studio)",
      location: "Union Européenne / États-Unis",
      website: "https://mailtrap.io",
    },
  ],
} as const;
