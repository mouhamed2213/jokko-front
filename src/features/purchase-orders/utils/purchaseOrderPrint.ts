import type { PackagingUnit } from "../../../types";
import type { LowStockSuggestionItem, PurchaseOrder } from "../types";

function normalizePhoneForWhatsApp(raw?: string | null): string {
  if (!raw) return "";
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 9 && /^(70|75|76|77|78|33)/.test(digits)) {
    return `221${digits}`;
  }
  return digits.length >= 8 ? digits : "";
}

const UNIT_LABELS: Record<PackagingUnit, string> = {
  PIECE: "pièce(s)",
  DOZEN: "douzaine(s)",
  CARTON: "carton(s)",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtAmount(amount: number): string {
  return `${Math.round(amount).toLocaleString("fr-FR").replace(/\u202f/g, " ")} FCFA`;
}

export function getPackagingUnitShortLabel(unit: PackagingUnit): string {
  return UNIT_LABELS[unit] ?? "pièce(s)";
}

/**
 * Génère un document HTML A4 100 % fond blanc, sans photos,
 * avec cases à cocher papier [ ] pour pointer les articles à réapprovisionner.
 */
export function renderRestockChecklistHtml(params: {
  shopName: string;
  items: LowStockSuggestionItem[];
  generatedAt?: Date;
}): string {
  const dateStr = (params.generatedAt ?? new Date()).toLocaleDateString(
    "fr-FR",
    { day: "2-digit", month: "long", year: "numeric" },
  );
  const outCount = params.items.filter((i) => i.isOutOfStock).length;

  const rows = params.items
    .map((item) => {
      const codeInfo = [item.reference, item.barcode]
        .filter(Boolean)
        .join(" · ");
      const unitLabel = getPackagingUnitShortLabel(item.unitType);
      const estimatedCost =
        item.suggestedUnitCost > 0
          ? fmtAmount(item.suggestedUnitCost * item.suggestedQuantity)
          : "—";

      return `
        <tr>
          <td class="check-cell"><span class="checkbox-box"></span></td>
          <td>
            <div class="prod-name">${escapeHtml(item.name)}</div>
            ${codeInfo ? `<div class="prod-meta">${escapeHtml(codeInfo)}</div>` : ""}
            ${item.lastSupplier ? `<div class="prod-meta">Fourn. habituel : ${escapeHtml(item.lastSupplier.name)}</div>` : ""}
          </td>
          <td class="num-cell">
            <span class="${item.isOutOfStock ? "badge-out" : "badge-low"}">${item.quantity}</span>
            <span class="muted"> / ${item.alertThreshold}</span>
          </td>
          <td class="num-cell">
            <strong>${item.suggestedQuantity}</strong> <span class="muted">${escapeHtml(unitLabel)}</span>
          </td>
          <td class="write-cell"></td>
          <td class="write-cell">${estimatedCost !== "—" ? `<span class="hint">${escapeHtml(estimatedCost)}</span>` : ""}</td>
        </tr>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Liste de réapprovisionnement — ${escapeHtml(params.shopName)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #ffffff;
      margin: 0;
      font-size: 12px;
      line-height: 1.4;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .title { font-size: 18px; font-weight: 700; margin: 0 0 2px; }
    .subtitle { font-size: 12px; color: #4b5563; margin: 0; }
    .meta { text-align: right; font-size: 11px; color: #374151; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      border-bottom: 1.5px solid #111827;
      padding: 7px 6px;
      background: #f9fafb;
    }
    td {
      border-bottom: 1px solid #d1d5db;
      padding: 8px 6px;
      vertical-align: middle;
    }
    tr { page-break-inside: avoid; }
    .check-cell { width: 28px; text-align: center; }
    .checkbox-box {
      display: inline-block;
      width: 15px;
      height: 15px;
      border: 1.5px solid #111827;
      border-radius: 2px;
    }
    .prod-name { font-weight: 600; font-size: 12.5px; }
    .prod-meta { font-size: 10.5px; color: #4b5563; margin-top: 1px; }
    .num-cell { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .write-cell { width: 92px; border-left: 1px dashed #d1d5db; text-align: right; }
    .hint { font-size: 10px; color: #9ca3af; }
    .muted { color: #6b7280; font-size: 11px; }
    .badge-out { font-weight: 700; color: #b91c1c; }
    .badge-low { font-weight: 700; color: #92400e; }
    .footer {
      margin-top: 16px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Liste de réapprovisionnement</h1>
      <p class="subtitle">${escapeHtml(params.shopName)}</p>
    </div>
    <div class="meta">
      <div><strong>Date :</strong> ${escapeHtml(dateStr)}</div>
      <div><strong>${params.items.length}</strong> produit(s) à commander (${outCount} en rupture)</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th class="check-cell">✓</th>
        <th>Produit / Référence</th>
        <th class="num-cell">Stock / Seuil</th>
        <th class="num-cell">Qté suggérée</th>
        <th class="write-cell">Qté achetée</th>
        <th class="write-cell">Montant</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="footer">
    <span>Cochez chaque ligne au fur et à mesure de vos achats / réceptions.</span>
    <span>Généré par Jokko Business</span>
  </div>
</body>
</html>`;
}

/**
 * Génère un Bon de commande fournisseur A4 imprimable (100 % fond blanc, sans photos,
 * avec cases à cocher [ ] pour pointer la marchandise à la livraison).
 */
export function renderPurchaseOrderPrintHtml(params: {
  shopName: string;
  order: PurchaseOrder;
}): string {
  const { order, shopName } = params;
  const dateStr = new Date(order.createdAt).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  const rows = order.items
    .map((item) => {
      const ref = item.product?.reference || item.product?.barcode || "";
      const unitLabel = getPackagingUnitShortLabel(item.unitType);
      return `
        <tr>
          <td class="check-cell"><span class="checkbox-box"></span></td>
          <td>
            <div class="prod-name">${escapeHtml(item.productName)}</div>
            ${ref ? `<div class="prod-meta">${escapeHtml(ref)}</div>` : ""}
          </td>
          <td class="num-cell"><strong>${item.quantity}</strong> ${escapeHtml(unitLabel)}</td>
          <td class="num-cell">${item.unitCost > 0 ? escapeHtml(fmtAmount(item.unitCost)) : "—"}</td>
          <td class="num-cell"><strong>${item.totalCost > 0 ? escapeHtml(fmtAmount(item.totalCost)) : "—"}</strong></td>
          <td class="write-cell">${order.status === "RECEIVED" ? String(item.receivedQuantity) : ""}</td>
        </tr>
      `;
    })
    .join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <title>Bon de commande ${escapeHtml(order.orderNumber)} — ${escapeHtml(shopName)}</title>
  <style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #111827;
      background: #ffffff;
      margin: 0;
      font-size: 12px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111827;
      padding-bottom: 10px;
      margin-bottom: 14px;
    }
    .title { font-size: 18px; font-weight: 700; margin: 0 0 2px; }
    .subtitle { font-size: 12px; color: #4b5563; margin: 0; }
    .meta { text-align: right; font-size: 11.5px; color: #374151; }
    .supplier-box {
      border: 1px solid #d1d5db;
      border-radius: 6px;
      padding: 8px 12px;
      margin-bottom: 14px;
      background: #f9fafb;
    }
    table { width: 100%; border-collapse: collapse; }
    th {
      text-align: left;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      border-bottom: 1.5px solid #111827;
      padding: 7px 6px;
      background: #f9fafb;
    }
    td {
      border-bottom: 1px solid #d1d5db;
      padding: 8px 6px;
      vertical-align: middle;
    }
    tr { page-break-inside: avoid; }
    .check-cell { width: 28px; text-align: center; }
    .checkbox-box {
      display: inline-block;
      width: 15px;
      height: 15px;
      border: 1.5px solid #111827;
      border-radius: 2px;
    }
    .prod-name { font-weight: 600; }
    .prod-meta { font-size: 10.5px; color: #4b5563; }
    .num-cell { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .write-cell { width: 82px; border-left: 1px dashed #d1d5db; text-align: right; }
    .total-row {
      margin-top: 12px;
      display: flex;
      justify-content: flex-end;
      font-size: 14px;
      font-weight: 700;
    }
    .note-box {
      margin-top: 12px;
      padding: 8px 10px;
      border: 1px dashed #9ca3af;
      font-size: 11.5px;
      color: #374151;
    }
    .footer {
      margin-top: 24px;
      padding-top: 8px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      justify-content: space-between;
      font-size: 10.5px;
      color: #6b7280;
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 class="title">Bon de commande ${escapeHtml(order.orderNumber)}</h1>
      <p class="subtitle">${escapeHtml(shopName)}</p>
    </div>
    <div class="meta">
      <div><strong>Date :</strong> ${escapeHtml(dateStr)}</div>
      <div><strong>Articles :</strong> ${order.items.length}</div>
    </div>
  </div>

  ${
    order.supplier
      ? `<div class="supplier-box">
          <strong>Fournisseur :</strong> ${escapeHtml(order.supplier.name)}
          ${order.supplier.phone ? ` · Tél : ${escapeHtml(order.supplier.phone)}` : ""}
          ${order.supplier.address ? ` · ${escapeHtml(order.supplier.address)}` : ""}
        </div>`
      : ""
  }

  <table>
    <thead>
      <tr>
        <th class="check-cell">✓</th>
        <th>Produit</th>
        <th class="num-cell">Qté commandée</th>
        <th class="num-cell">Prix unitaire</th>
        <th class="num-cell">Total</th>
        <th class="write-cell">Qté reçue</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>

  <div class="total-row">
    Total estimé : ${escapeHtml(fmtAmount(order.totalAmount))}
  </div>

  ${order.note ? `<div class="note-box"><strong>Note :</strong> ${escapeHtml(order.note)}</div>` : ""}

  <div class="footer">
    <span>Pointage livraison : cochez chaque article reçu.</span>
    <span>Jokko Business</span>
  </div>
</body>
</html>`;
}

/**
 * Ouvre la boîte d'impression du navigateur avec le HTML fourni.
 */
export function openPrintWindow(html: string): boolean {
  const win = window.open("", "_blank", "width=900,height=700");
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => {
    win.print();
  }, 250);
  return true;
}

/**
 * Construit le message WhatsApp de commande fournisseur (1 clic).
 */
export function buildPurchaseOrderWhatsAppMessage(params: {
  shopName: string;
  order: PurchaseOrder;
}): string {
  const { shopName, order } = params;
  const greeting = order.supplier?.name
    ? `Bonjour ${order.supplier.name},`
    : "Bonjour,";

  const lines = order.items.map((item, idx) => {
    const unitLabel = getPackagingUnitShortLabel(item.unitType);
    return `${idx + 1}. ${item.productName} — *${item.quantity} ${unitLabel}*`;
  });

  const parts = [
    greeting,
    `Voici notre commande *${order.orderNumber}* pour *${shopName}* :`,
    "",
    ...lines,
  ];

  if (order.note?.trim()) {
    parts.push("", `Note : ${order.note.trim()}`);
  }

  parts.push("", "Merci de nous confirmer la disponibilité et le montant total.");
  return parts.join("\n");
}

export function buildPurchaseOrderWhatsAppUrl(params: {
  shopName: string;
  order: PurchaseOrder;
}): string {
  const text = encodeURIComponent(buildPurchaseOrderWhatsAppMessage(params));
  const normalizedPhone = normalizePhoneForWhatsApp(params.order.supplier?.phone);
  return normalizedPhone
    ? `https://wa.me/${normalizedPhone}?text=${text}`
    : `https://wa.me/?text=${text}`;
}
