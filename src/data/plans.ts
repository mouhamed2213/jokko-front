// Source unique des formules affichées sur les pages publiques (Landing + Tarifs).
// Les limites et fonctionnalités reflètent exactement celles appliquées par le serveur (seed-db.ts).
export type BillingCycle = "MONTHLY" | "ANNUAL";

export interface PublicPlan {
  id: "free" | "starter" | "pro" | "premium";
  code: "FREE" | "BASIC" | "PRO" | "PREMIUM";
  name: string;
  eyebrow: string;
  monthlyPrice: number;
  annualPrice: number;
  price: string;
  annualPriceFormatted: string;
  annualSavingsFormatted: string;
  period: string;
  summary: string;
  features: string[];
  action: string;
  highlighted: boolean;
}

export const plans: PublicPlan[] = [
  {
    id: "free",
    code: "FREE",
    name: "Gratuit",
    eyebrow: "Pour démarrer",
    monthlyPrice: 0,
    annualPrice: 0,
    price: "0",
    annualPriceFormatted: "0",
    annualSavingsFormatted: "",
    period: "FCFA",
    summary:
      "Testez Jokko Business en conditions réelles et organisez l'essentiel de votre boutique.",
    features: [
      "1 utilisateur · 1 boutique",
      "Jusqu'à 20 produits & 10 ventes / mois",
      "Scan code-barres (téléphone & douchette USB/BT)",
      "Clients illimités & relance créances WhatsApp (1 clic)",
      "Jusqu'à 5 fournisseurs & liste réappro. A4 à cocher",
      "Caisse physique, alertes stock & exports PDF / Excel",
      "Application installable (PWA mobile, tablette & PC)",
    ],
    action: "Créer mon compte",
    highlighted: false,
  },
  {
    id: "starter",
    code: "BASIC",
    name: "Starter",
    eyebrow: "Pour structurer son activité",
    monthlyPrice: 6500,
    annualPrice: 65000,
    price: "6 500",
    annualPriceFormatted: "65 000",
    annualSavingsFormatted: "13 000",
    period: "FCFA / mois",
    summary:
      "Levez les limites de catalogue et de ventes pour gérer votre boutique au quotidien en équipe.",
    features: [
      "Tout le forfait Gratuit, plus :",
      "Jusqu'à 3 utilisateurs · 1 boutique",
      "Produits illimités",
      "Ventes illimitées",
      "Clients illimités",
      "Fournisseurs illimités",
    ],
    action: "Choisir Starter",
    highlighted: true,
  },
  {
    id: "pro",
    code: "PRO",
    name: "Pro",
    eyebrow: "Pour piloter sa croissance",
    monthlyPrice: 14000,
    annualPrice: 140000,
    price: "14 000",
    annualPriceFormatted: "140 000",
    annualSavingsFormatted: "28 000",
    period: "FCFA / mois",
    summary:
      "Analysez vos marges, gérez tous vos fournisseurs sans limite et ouvrez un second point de vente.",
    features: [
      "Tout le forfait Starter, plus :",
      "Jusqu'à 5 utilisateurs · 2 boutiques",
      "Classement & performance fournisseurs",
      "Factures Proforma / Devis → conversion en vente (1 clic)",
      "Commandes fournisseurs WhatsApp & réapprovisionnement groupé",
      "Rapport e-mail automatique à chaque clôture de caisse",
      "Analytics & rapports avancés + cachet numérique",
    ],
    action: "Choisir Pro",
    highlighted: false,
  },
  {
    id: "premium",
    code: "PREMIUM",
    name: "Signature",
    eyebrow: "Pour les réseaux multi-boutiques",
    monthlyPrice: 22000,
    annualPrice: 220000,
    price: "22 000",
    annualPriceFormatted: "220 000",
    annualSavingsFormatted: "44 000",
    period: "FCFA / mois",
    summary:
      "Centralisez jusqu'à 5 boutiques avec une équipe illimitée et une vision consolidée de votre réseau.",
    features: [
      "Tout le forfait Pro, plus :",
      "Utilisateurs illimités",
      "Jusqu'à 5 boutiques",
      "Vue consolidée multi-boutiques (analytics & CA)",
      "Analyse détaillée des bénéfices (par produit, catégorie & facture)",
      "Suivi consolidé des dettes fournisseurs",
    ],
    action: "Choisir Signature",
    highlighted: false,
  },
];
