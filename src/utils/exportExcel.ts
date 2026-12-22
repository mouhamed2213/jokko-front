import * as XLSX from "xlsx";
import type { AuthUser } from "../types/auth";
import type { Client, Sale, StockMovement, Supplier } from "../types/index";
import { summarizePayments } from "./paymentMethods";

// ── Helper formatage date ─────────────────────────────────────
const fmtDate = (d: string) => new Date(d).toLocaleDateString("fr-FR");
const fmtDateTime = (d: string) => new Date(d).toLocaleString("fr-FR");
const fmtAmount = (v: number) => `${v.toLocaleString("fr-FR")} FCFA`;

type SalesExportRow = {
  "N° Facture": string;
  Date: string;
  Client: string;
  "Téléphone client": string;
  Produit: string;
  Quantité: number;
  "Prix unitaire (FCFA)": number;
  "Montant article (FCFA)": number;
  "Total facture (FCFA)": number;
  "Montant payé (FCFA)": number;
  "Mode(s) de paiement": string;
  "Reste à payer (FCFA)": number;
  Statut: string;
  Note: string;
};

type SupplierWithTotals = Supplier & {
  totalPurchases?: number;
  totalPaid?: number;
};

// ── Export ventes ─────────────────────────────────────────────
export function exportSalesToExcel(sales: Sale[], user: AuthUser) {
  const shopName = user?.shopName || "Boutique";

  const rows: Array<Partial<SalesExportRow>> = sales.flatMap((sale) =>
    sale.items.map((item) => ({
      "N° Facture": sale.invoiceNumber || `#${sale.id}`,
      Date: fmtDateTime(sale.createdAt),
      Client: sale.client?.name || sale.customerName || "Client non précisé",
      "Téléphone client": sale.client?.phone || "",
      Produit: item.productName,
      Quantité: item.quantity,
      "Prix unitaire (FCFA)": item.unitPrice,
      "Montant article (FCFA)": item.totalAmount,
      "Total facture (FCFA)": sale.totalAmount,
      "Montant payé (FCFA)": sale.paidAmount,
      "Mode(s) de paiement": summarizePayments(sale.payments).summaryText,
      "Reste à payer (FCFA)": sale.remaining,
      Statut:
        sale.status === "PAID"
          ? "Payée"
          : sale.status === "PARTIAL"
            ? "Partielle"
            : "Non réglée",
      Note: sale.note || "",
    })),
  );

  // Ligne de totaux
  const totalCA = sales.reduce((s, v) => s + v.totalAmount, 0);
  const totalPaid = sales.reduce((s, v) => s + v.paidAmount, 0);
  const totalRemaining = sales.reduce((s, v) => s + v.remaining, 0);

  rows.push({}); // ligne vide
  rows.push({
    "N° Facture": "TOTAL",
    Date: "",
    Client: `${sales.length} vente(s)`,
    "Téléphone client": "",
    Produit: "",
    Quantité: sales.reduce(
      (s, v) => s + v.items.reduce((a, i) => a + i.quantity, 0),
      0,
    ),
    "Prix unitaire (FCFA)": 0,
    "Montant article (FCFA)": 0,
    "Total facture (FCFA)": totalCA,
    "Montant payé (FCFA)": totalPaid,
    "Mode(s) de paiement": "",
    "Reste à payer (FCFA)": totalRemaining,
    Statut: "",
    Note: "",
  });

  const ws = XLSX.utils.json_to_sheet(rows);

  // Largeurs colonnes
  ws["!cols"] = [
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 15 },
    { wch: 25 },
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 20 },
    { wch: 12 },
    { wch: 20 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Ventes");

  // Feuille résumé
  const summary = [
    ["Rapport des ventes — " + shopName],
    ["Généré le", fmtDateTime(new Date().toISOString())],
    [""],
    ["Nombre de ventes", sales.length],
    ["Chiffre d'affaires total", fmtAmount(totalCA)],
    ["Montant encaissé", fmtAmount(totalPaid)],
    ["Reste à encaisser", fmtAmount(totalRemaining)],
    ["Ventes payées", sales.filter((s) => s.status === "PAID").length],
    ["Ventes partielles", sales.filter((s) => s.status === "PARTIAL").length],
    ["Ventes non réglées", sales.filter((s) => s.status === "UNPAID").length],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summary);
  wsSummary["!cols"] = [{ wch: 28 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, "Résumé");

  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `ventes_${shopName}_${date}.xlsx`);
}

// ── Export stock (mouvements) ─────────────────────────────────
export function exportStockToExcel(movements: StockMovement[], user: AuthUser) {
  const shopName = user?.shopName || "Boutique";
  const typeLabel: Record<string, string> = {
    ENTRY: "Entrée",
    OUT: "Sortie",
    SALE: "Vente",
    ADJUST: "Ajustement",
  };

  const rows = movements.map((m) => ({
    Date: fmtDateTime(m.createdAt),
    Produit: m.product?.name || "-",
    Type: typeLabel[m.type] || m.type,
    Quantité: m.type === "OUT" || m.type === "SALE" ? -m.quantity : m.quantity,
    "Coût unitaire (FCFA)": m.unitCost || "",
    Fournisseur: m.supplier?.name || "",
    Utilisateur: m.user?.name || "",
    Note: m.note || "",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 18 },
    { wch: 25 },
    { wch: 12 },
    { wch: 10 },
    { wch: 18 },
    { wch: 20 },
    { wch: 18 },
    { wch: 25 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Mouvements stock");

  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `stock_${shopName}_${date}.xlsx`);
}

// ── Export clients ────────────────────────────────────────────
export function exportClientsToExcel(clients: Client[], user: AuthUser) {
  const shopName = user?.shopName || "Boutique";

  const rows = clients.map((c) => ({
    Nom: c.name,
    Téléphone: c.phone,
    Email: c.email || "",
    Adresse: c.address || "",
    "Total achats (FCFA)": c.totalPurchases || 0,
    "Total payé (FCFA)": c.totalPaid || 0,
    "Reste à payer (FCFA)": c.totalRemaining || 0,
    Statut: (c.totalRemaining || 0) > 0 ? "Débiteur" : "À jour",
    "Membre depuis": fmtDate(c.createdAt),
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 22 },
    { wch: 15 },
    { wch: 25 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 20 },
    { wch: 12 },
    { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Clients");

  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `clients_${shopName}_${date}.xlsx`);
}

// ── Export fournisseurs ───────────────────────────────────────
export function exportSuppliersToExcel(
  suppliers: SupplierWithTotals[],
  shopName: string,
) {
  const rows = suppliers.map((s) => ({
    Nom: s.name,
    Téléphone: s.phone || "",
    Email: s.email || "",
    Adresse: s.address || "",
    "Total achats (FCFA)": s.totalPurchases || 0,
    "Total payé (FCFA)": s.totalPaid || 0,
    "Reste dû (FCFA)": s.totalDebt || 0,
    Statut: (s.totalDebt || 0) > 0 ? "Dette en cours" : "Soldé",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 22 },
    { wch: 15 },
    { wch: 25 },
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 16 },
    { wch: 16 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Fournisseurs");

  const date = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `fournisseurs_${shopName}_${date}.xlsx`);
}
