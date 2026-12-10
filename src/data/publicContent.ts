import type { LucideIcon } from "lucide-react";
import {
  BarChart3, Bell, Building2, FileText, Package, ShoppingCart, Truck, Users, Wallet,
  ShoppingBasket, Store, Pill, Hammer, UtensilsCrossed,
} from "lucide-react";
import { images } from "./publicImages";

export interface Sector { name: string; icon: LucideIcon; image: string; text: string; }

export const sectors: Sector[] = [
  { name: "Boutiques & magasins", icon: Store, image: images.sectors.boutique, text: "Catalogue, ventes au comptoir et dettes clients suivis au même endroit." },
  { name: "Supermarchés", icon: ShoppingBasket, image: images.sectors.supermarche, text: "Gros volumes de produits, alertes de rupture et valeur du stock." },
  { name: "Pharmacies", icon: Pill, image: images.sectors.pharmacie, text: "Suivez les références en stock et anticipez les ruptures." },
  { name: "Quincailleries", icon: Hammer, image: images.sectors.quincaillerie, text: "Prix détail, demi-gros et gros selon la quantité vendue." },
  { name: "Restaurants", icon: UtensilsCrossed, image: images.sectors.restaurant, text: "Encaissez vite, suivez la caisse et les achats fournisseurs." },
  { name: "Multi-boutiques", icon: Building2, image: images.sectors.multiboutiques, text: "Plusieurs points de vente pilotés depuis un seul compte." },
];

export interface Feature { icon: LucideIcon; title: string; description: string; points: string[]; }

export const features: Feature[] = [
  { icon: Package, title: "Produits, stock & code-barres", description: "Un catalogue clair, un stock fiable en temps réel", points: ["Scan code-barres caméra & douchette USB", "3 niveaux de prix : détail, demi-gros, gros", "Alertes de stock faible et de rupture"] },
  { icon: ShoppingCart, title: "Ventes, factures & proformas", description: "Encaissez vite, remettez un justificatif propre", points: ["Tickets 58/80mm & factures A4 (4 modèles)", "Factures Proforma converties en vente en 1 clic", "Partage PDF sur WhatsApp"] },
  { icon: Wallet, title: "Caisse journalière", description: "Chaque mouvement d'argent est tracé du matin au soir", points: ["Paiements simples ou mixtes (Espèces, Wave, OM)", "Comptage physique et calcul d'écart à la clôture", "Rapport e-mail automatique au propriétaire"] },
  { icon: Users, title: "Clients & créances", description: "Sachez exactement qui vous doit combien", points: ["Fiches clients et historique d'achats", "Relance des impayés en 1 clic sur WhatsApp", "Suivi des règlements partiels"] },
  { icon: Truck, title: "Fournisseurs & réapprovisionnement", description: "Préparez vos commandes et réceptionnez sans erreur", points: ["Liste à réapprovisionner imprimable en A4 à cocher", "Bons de commande WhatsApp & réception groupée", "Suivi des dettes fournisseurs"] },
  { icon: BarChart3, title: "Statistiques & bénéfices", description: "Décidez avec vos vrais chiffres", points: ["Chiffre d'affaires et marges réelles", "Produits les plus vendus", "Vue consolidée multi-boutiques"] },
  { icon: Building2, title: "Multi-boutiques & équipe", description: "Pilotez plusieurs points de vente sur un seul compte", points: ["Jusqu'à 5 boutiques sous un même abonnement", "Rôles Administrateur et Employé"] },
  { icon: Bell, title: "Notifications & alertes", description: "Ne ratez plus l'essentiel au comptoir", points: ["Alertes rupture de stock", "Factures impayées", "Échéances d'abonnement"] },
];

export const workflow = [
  { time: "Matin", title: "J'ouvre la caisse", text: "Je déclare mon fond de caisse : la journée commence sur des bases claires.", icon: Wallet },
  { time: "Journée", title: "Je vends", text: "J'enregistre mes ventes, j'imprime un ticket ou une facture, je note les dettes clients.", icon: ShoppingCart },
  { time: "Au fil de l'eau", title: "Je suis mon stock", text: "Les quantités se mettent à jour et les alertes me préviennent avant la rupture.", icon: Package },
  { time: "Soir", title: "Je ferme et je vérifie", text: "Je ferme la caisse : le rapport donne l'encaissé et le décaissé par moyen de paiement.", icon: FileText },
];

export const paymentMethods = ["Espèces", "Wave", "Orange Money", "Paiements mixtes", "Virement"];

export const faqs = [
  { q: "Faut-il installer un logiciel ?", a: "Non. Jokko Business fonctionne depuis votre navigateur et peut aussi s'installer en 1 clic sur l'écran d'accueil de votre téléphone, tablette ou PC (PWA)." },
  { q: "Puis-je l'utiliser hors du Sénégal ?", a: "Oui. Jokko Business est conçu pour le Sénégal et toute la zone UEMOA en FCFA (Côte d'Ivoire, Mali, Burkina Faso, Bénin, Togo, Niger, Guinée-Bissau)." },
  { q: "Puis-je scanner les codes-barres de mes produits ?", a: "Oui, dès le forfait Gratuit : directement avec la caméra de votre smartphone ou avec une douchette USB / Bluetooth." },
  { q: "Puis-je commencer gratuitement ?", a: "Oui. Le forfait Gratuit permet de tester Jokko Business en conditions réelles, sans carte bancaire." },
  { q: "Puis-je gérer plusieurs boutiques ?", a: "Oui, jusqu'à 2 boutiques sur le forfait Pro et jusqu'à 5 boutiques sur Signature, avec suivi consolidé." },
  { q: "Comment payer mon abonnement ?", a: "Les abonnements se règlent directement par Wave, Orange Money ou virement bancaire, en mensuel ou en annuel (2 mois offerts)." },
];
