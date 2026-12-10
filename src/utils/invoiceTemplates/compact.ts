import { formatSaleItemQty } from "../packaging.ts";
import {
  escapeHtml,
  renderNoteBlock,
  renderPaymentHistoryTable,
  renderProformaDisclaimer,
  renderSignatureBox,
  renderWatermarkLabel,
  wrapA4Document,
  type InvoiceRenderContext,
} from "./shared.ts";

/**
 * Modèle COMPACT — Bordereau Pro / B2B (OHADA) :
 * 100 % fond blanc (économe en encre), en-tête officiel encadré avec NINEA/RCCM mis en avant,
 * tableau quadrillé numéroté (# | Désignation | Qté | P.U. | Montant) sans photos,
 * double encadré de signature (Client à gauche, Émetteur + Cachet à droite).
 */
export function renderCompactA4(ctx: InvoiceRenderContext): string {
  const { invoice, cfg } = ctx;

  const itemRows = invoice.items
    .map(
      (item, index) => `
      <tr>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;color:#64748b;font-size:12px">${index + 1}</td>
        <td style="padding:8px 12px;border:1px solid #cbd5e1;font-weight:500;color:#0f172a;font-size:12.5px">${escapeHtml(item.productName)}</td>
        <td style="padding:8px 10px;border:1px solid #cbd5e1;text-align:center;color:#334155;font-size:12px">${escapeHtml(formatSaleItemQty(item))}</td>
        <td style="padding:8px 12px;border:1px solid #cbd5e1;text-align:right;color:#334155;font-size:12px;white-space:nowrap">${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} F</td>
        <td style="padding:8px 12px;border:1px solid #cbd5e1;text-align:right;font-weight:700;color:#0f172a;font-size:12.5px;white-space:nowrap">${item.totalAmount.toLocaleString("fr-FR")} F</td>
      </tr>`,
    )
    .join("");

  const body = `
  <div style="padding:24px 30px">
    <!-- Official B2B framed header -->
    <div style="border:2px solid #0f172a;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;gap:16px;margin-bottom:16px">
      <div style="display:flex;align-items:center;gap:14px">
        ${cfg.showLogo && cfg.logoUrl ? `<img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.shopName)}" style="height:48px;width:48px;object-fit:contain" />` : ""}
        <div>
          <div style="font-size:20px;font-weight:800;text-transform:uppercase;letter-spacing:0.3px;color:#0f172a">${escapeHtml(cfg.shopName)}</div>
          ${ctx.shopPhone || cfg.address ? `<div style="font-size:11.5px;color:#475569;margin-top:2px">${[ctx.shopPhone ? `Tél : ${escapeHtml(ctx.shopPhone)}` : "", cfg.address ? escapeHtml(cfg.address) : ""].filter(Boolean).join(" · ")}</div>` : ""}
          ${cfg.showNineaRccm && ctx.legalIds ? `<div style="font-size:11.5px;font-weight:700;color:${cfg.primaryColor};margin-top:3px">${ctx.legalIds}</div>` : ""}
        </div>
      </div>
      <div style="text-align:right;border-left:2px solid ${cfg.primaryColor};padding-left:16px">
        <div style="font-size:11px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;color:${cfg.primaryColor}">${ctx.documentTitle} N°</div>
        <div style="font-size:18px;font-weight:800;color:#0f172a;margin-top:2px">${escapeHtml(ctx.num)}</div>
        <div style="font-size:11px;color:#64748b;margin-top:2px">${ctx.dateLong}</div>
        ${ctx.validUntilLabel ? `<div style="font-size:10.5px;color:#0369a1;font-weight:600;margin-top:2px">${escapeHtml(ctx.validUntilLabel)}</div>` : ""}
      </div>
    </div>

    <!-- Compact meta table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:12px">
      <tr>
        <td style="width:55%;border:1px solid #cbd5e1;padding:10px 12px;vertical-align:top">
          <div style="font-size:10px;text-transform:uppercase;font-weight:700;color:#64748b;margin-bottom:4px">Doit / Client</div>
          <div style="font-weight:700;font-size:13.5px;color:#0f172a">${escapeHtml(ctx.clientName)}</div>
          ${ctx.clientPhone ? `<div style="color:#475569;margin-top:2px">Tél : ${escapeHtml(ctx.clientPhone)}</div>` : ""}
          ${ctx.clientAddress ? `<div style="color:#475569;margin-top:1px">${escapeHtml(ctx.clientAddress)}</div>` : ""}
        </td>
        <td style="width:45%;border:1px solid #cbd5e1;padding:10px 12px;vertical-align:top">
          <div style="font-size:10px;text-transform:uppercase;font-weight:700;color:#64748b;margin-bottom:4px">Statut &amp; Règlement</div>
          <div><strong>Statut :</strong> <span style="color:${ctx.statusColor};font-weight:700">${ctx.statusText}</span></div>
          <div style="margin-top:2px"><strong>Mode :</strong> ${escapeHtml(ctx.paymentSummary.summaryText) || "—"}</div>
          ${cfg.showCashier && ctx.cashierName ? `<div style="margin-top:2px"><strong>Établi par :</strong> ${escapeHtml(ctx.cashierName)}</div>` : ""}
        </td>
      </tr>
    </table>

    <!-- Numbered gridded B2B table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:16px">
      <thead>
        <tr style="background:#f1f5f9">
          <th style="width:36px;padding:9px 8px;border:1px solid #cbd5e1;text-align:center;font-size:11px;text-transform:uppercase;color:#0f172a">#</th>
          <th style="padding:9px 12px;border:1px solid #cbd5e1;text-align:left;font-size:11px;text-transform:uppercase;color:#0f172a">Désignation</th>
          <th style="width:85px;padding:9px 8px;border:1px solid #cbd5e1;text-align:center;font-size:11px;text-transform:uppercase;color:#0f172a">Qté</th>
          <th style="width:110px;padding:9px 12px;border:1px solid #cbd5e1;text-align:right;font-size:11px;text-transform:uppercase;color:#0f172a">P.U.</th>
          <th style="width:125px;padding:9px 12px;border:1px solid #cbd5e1;text-align:right;font-size:11px;text-transform:uppercase;color:#0f172a">Montant</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <!-- Right-aligned totals grid -->
    <div style="display:flex;justify-content:flex-end;margin-bottom:18px">
      <table style="width:290px;border-collapse:collapse;font-size:12.5px">
        <tr>
          <td style="border:1px solid #cbd5e1;padding:7px 12px;color:#475569">Total</td>
          <td style="border:1px solid #cbd5e1;padding:7px 12px;text-align:right;font-weight:700">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</td>
        </tr>
        ${!ctx.isProforma ? `<tr><td style="border:1px solid #cbd5e1;padding:7px 12px;color:#059669">Montant réglé</td><td style="border:1px solid #cbd5e1;padding:7px 12px;text-align:right;color:#059669;font-weight:700">${invoice.paidAmount.toLocaleString("fr-FR")} FCFA</td></tr>` : ""}
        ${!ctx.isProforma && invoice.remaining > 0 ? `<tr><td style="border:1px solid #cbd5e1;padding:7px 12px;color:#dc2626">Solde restant</td><td style="border:1px solid #cbd5e1;padding:7px 12px;text-align:right;color:#dc2626;font-weight:700">${invoice.remaining.toLocaleString("fr-FR")} FCFA</td></tr>` : ""}
        <tr style="background:#f8fafc">
          <td style="border:2px solid #0f172a;padding:9px 12px;font-weight:800;color:#0f172a">${ctx.isProforma ? "TOTAL PROFORMA" : "NET À PAYER"}</td>
          <td style="border:2px solid #0f172a;padding:9px 12px;text-align:right;font-weight:900;font-size:15px;color:${cfg.primaryColor}">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</td>
        </tr>
      </table>
    </div>

    ${renderProformaDisclaimer(ctx)}
    ${renderPaymentHistoryTable(ctx)}
    ${renderNoteBlock(ctx)}

    <!-- Double OHADA signature zone -->
    ${
      cfg.showSignatureBox
        ? `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:20px;margin:20px 0 18px">
      ${renderSignatureBox(ctx, "Signature Client", false)}
      ${renderSignatureBox(ctx, "Cachet & Signature Émetteur", true)}
    </div>`
        : ""
    }

    <div style="border-top:1px solid #cbd5e1;padding-top:10px;display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#64748b">
      <div>${escapeHtml(cfg.footerText) || "Arrêté la présente facture à la somme indiquée ci-dessus."}</div>
      <div style="white-space:nowrap">${renderWatermarkLabel(ctx)}</div>
    </div>
  </div>`;

  return wrapA4Document(ctx, body);
}
