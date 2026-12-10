export const upgradeFeatures = {
  // MAX USER
  maxUserReached: {
    title: "Multi-utilisateurs",
    description:
      "Vous avez atteint le nombre maximum d'utilisateurs de votre formule (1 en Gratuit, 3 en Starter, 5 en Pro, illimité en Signature).",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Jusqu'à 3 utilisateurs en Starter, 5 en Pro",
      "Utilisateurs illimités avec le forfait Signature",
      "Gestion des rôles (Admin / Employé)",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // EXPORT AND HISTORY FOR CASH
  cashExportAndhistoique: {
    title: "Historique de Caisse & Exports",
    description:
      "Passez au forfait supérieur pour étendre vos capacités d'exploitation et de suivi financier.",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Historique complet des sessions de caisse",
      "Exports PDF et Excel sans limite",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Max product reached
  maxProductReached: {
    title: "Limite de catalogue atteinte",
    description:
      "Le forfait Gratuit est limité à 20 produits actifs. Passez au forfait Starter pour un catalogue illimité.",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Produits illimités dès le forfait Starter",
      "Ventes illimitées sans plafond mensuel",
      "Jusqu'à 5 fournisseurs en Starter, illimités dès Pro",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Supplier quota / management
  supplierFeatures: {
    title: "Capacité fournisseurs",
    description:
      "Le nombre de fournisseurs dépend de votre formule (2 en Gratuit, 5 en Starter, illimité dès Pro).",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Jusqu'à 5 fournisseurs avec Starter",
      "Fournisseurs illimités dès le forfait Pro",
      "Suivi complet des approvisionnements et dettes",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  maxProductsReached: {
    title: "Limite de produits atteinte",
    description: "Le forfait Gratuit est limité à 20 produits actifs.",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Produits illimités dès le forfait Starter",
      "Ventes illimitées par mois",
      "Jusqu'à 3 utilisateurs en Starter",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // DATA EXPORT
  exportPdfOrExcel: {
    title: "Export de données",
    description:
      "Exportez vos données (Clients, Stocks, Ventes, Factures) aux formats PDF et Excel.",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Exports PDF et Excel illimités",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Invoice
  invoiceFeatures: {
    title: "Facturation professionnelle A4",
    description:
      "Générez et imprimez vos factures au format A4 et vos tickets thermiques.",
    requiredPlan: "Starter • Pro • Signature",
    benefits: [
      "Factures format A4 & tickets de caisse",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Supplier analytics (ADVANCED_REPORTS)
  supplierAnalytics: {
    title: "Performance fournisseurs",
    description:
      "Le classement des fournisseurs et le détail des produits livrés par chacun sont disponibles à partir du forfait Pro.",
    requiredPlan: "Pro • Signature",
    benefits: [
      "Classement des fournisseurs par volume d'achats ou dette",
      "Détail des produits livrés par chaque fournisseur",
      "Analytics & rapports avancés inclus",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Consolidated suppliers across shops (MULTI_STORE)
  multiStoreSuppliers: {
    title: "Vue consolidée multi-boutiques",
    description:
      "La vue consolidée des fournisseurs et des analytics sur l'ensemble de vos boutiques est incluse dans le forfait Signature.",
    requiredPlan: "Signature",
    benefits: [
      "Jusqu'à 5 boutiques et utilisateurs illimités",
      "Dette fournisseur totale consolidée sur tout le réseau",
      "Analytics multi-boutiques consolidés",
    ],
    cta: "Découvrir les plans",
    redirect: "/settings",
  },

  // Proforma invoices & 1-click conversion (PROFORMA_INVOICES)
  proformaInvoices: {
    title: "Factures Proforma & Devis",
    description:
      "Créez des proformas professionnelles A4 sans impacter votre stock, partagez-les en PDF sur WhatsApp et convertissez-les en vente en 1 clic dès validation.",
    requiredPlan: "Pro • Signature",
    benefits: [
      "Numérotation dédiée (PRO-2026-XXXXX) et date de validité",
      "Partage PDF A4 avec votre logo, NINEA et cachet",
      "Conversion en vente & facture définitive en 1 clic",
    ],
    cta: "Passer au plan Pro",
    redirect: "/settings",
  },

  // Automatic cash-close email report to owner (PRO / PREMIUM)
  cashCloseEmailReport: {
    title: "Rapport e-mail automatique de clôture",
    description:
      "Recevez automatiquement par e-mail le bilan complet de chaque clôture de caisse (Espèces, Wave, Orange Money, écarts et alertes stock) dès le forfait Pro.",
    requiredPlan: "Pro • Signature",
    benefits: [
      "Contrôle de votre caisse à distance chaque soir",
      "Alerte immédiate en cas d'écart de caisse",
      "Ventilation Espèces / Wave / Orange Money + ruptures de stock",
    ],
    cta: "Passer au plan Pro",
    redirect: "/settings",
  },

  // Purchase orders & batch stock replenishment (PURCHASE_ORDERS)
  purchaseOrders: {
    title: "Commandes fournisseurs & Réapprovisionnement groupé",
    description:
      "Préparez vos commandes fournisseurs en 1 clic depuis vos alertes de stock, envoyez-les sur WhatsApp et réceptionnez plusieurs produits en une seule facture avec dette unique.",
    requiredPlan: "Pro • Signature",
    benefits: [
      "Bons de commande (CMD-2026-XXXX) envoyés sur WhatsApp ou imprimés en A4",
      "Réception multi-produits en 1 clic avec mise à jour automatique des prix d'achat",
      "Paiement comptant, mixte (Espèces/Wave/OM) ou 1 seule dette fournisseur",
    ],
    cta: "Passer au plan Pro",
    redirect: "/settings",
  },
} as const;

export type UpgradeFeature = keyof typeof upgradeFeatures;
