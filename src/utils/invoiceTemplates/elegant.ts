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
 * Modèle ELEGANT — Boutique / Luxe :
 * En-tête entièrement centré (logo au-dessus du nom), typographie serif sur les titres,
 * filets horizontaux fins et mise en page symétrique aérée.
 */
export function renderElegantA4(ctx: InvoiceRenderContext): string {
  const { invoice, cfg } = ctx;

  const itemRows = invoice.items
    .map(
      (item) => `
      <tr style="border-bottom:1px solid #e2e8f0">
        <td style="padding:14px 8px 14px 0;font-size:13px;color:#1e293b;font-weight:500">${escapeHtml(item.productName)}</td>
        <td style="padding:14px 8px;text-align:center;font-size:12.5px;color:#64748b">${escapeHtml(formatSaleItemQty(item))}</td>
        <td style="padding:14px 8px;text-align:right;font-size:12.5px;color:#64748b;white-space:nowrap">${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} FCFA</td>
        <td style="padding:14px 0 14px 8px;text-align:right;font-size:13px;font-weight:700;color:#0f172a;white-space:nowrap">${item.totalAmount.toLocaleString("fr-FR")} FCFA</td>
      </tr>`,
    )
    .join("");

  const body = `
  <div style="padding:36px 44px 30px">
    <!-- Centered luxury boutique header -->
    <div style="text-align:center;padding-bottom:22px;border-bottom:1px solid #e2e8f0;margin-bottom:24px">
      ${cfg.showLogo && cfg.logoUrl ? `<img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.shopName)}" style="height:64px;width:auto;max-width:140px;object-fit:contain;margin:0 auto 12px;display:block" />` : ""}
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:28px;font-weight:700;letter-spacing:1.5px;text-transform:uppercase;color:#0f172a">
        ${escapeHtml(cfg.shopName)}
      </div>
      ${ctx.shopPhone || cfg.address ? `<div style="font-size:12px;color:#64748b;margin-top:6px;letter-spacing:0.3px">${[cfg.address ? escapeHtml(cfg.address) : "", ctx.shopPhone ? `Tél : ${escapeHtml(ctx.shopPhone)}` : ""].filter(Boolean).join("  ·  ")}</div>` : ""}
      ${cfg.showNineaRccm && ctx.legalIds ? `<div style="font-size:11px;color:#94a3b8;margin-top:4px;letter-spacing:0.6px">${ctx.legalIds}</div>` : ""}

      <div style="width:48px;height:2px;background:${cfg.primaryColor};margin:16px auto 14px"></div>
      <div style="font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:${cfg.primaryColor};font-weight:700">
        ${ctx.documentTitle} N° ${escapeHtml(ctx.num)}
      </div>
      <div style="font-size:12px;color:#64748b;margin-top:4px">${ctx.dateLong}${ctx.validUntilLabel ? ` · ${escapeHtml(ctx.validUntilLabel)}` : ""}</div>
    </div>

    <!-- Symmetrical 2-column client & status strip -->
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:24px;margin-bottom:26px;font-size:12.5px">
      <div>
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:2px;color:#94a3b8;margin-bottom:6px">Client</div>
        <div style="font-size:15px;font-weight:700;color:#0f172a">${escapeHtml(ctx.clientName)}</div>
        ${ctx.clientPhone ? `<div style="color:#64748b;margin-top:3px">${escapeHtml(ctx.clientPhone)}</div>` : ""}
        ${ctx.clientAddress ? `<div style="color:#64748b;margin-top:2px">${escapeHtml(ctx.clientAddress)}</div>` : ""}
      </div>
      <div style="text-align:right">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:2px;color:#94a3b8;margin-bottom:6px">Détails</div>
        <div>
          <span style="display:inline-block;background:${ctx.statusBg};color:${ctx.statusColor};padding:3px 12px;border-radius:999px;font-size:10.5px;font-weight:700;letter-spacing:0.6px">${ctx.statusText}</span>
        </div>
        ${ctx.paymentSummary.summaryText ? `<div style="color:#475569;margin-top:6px">Règlement : <strong>${escapeHtml(ctx.paymentSummary.summaryText)}</strong></div>` : ""}
        ${cfg.showCashier && ctx.cashierName ? `<div style="color:#94a3b8;margin-top:3px">Conseiller : ${escapeHtml(ctx.cashierName)}</div>` : ""}
      </div>
    </div>

    <!-- Refined airy table -->
    <table style="width:100%;border-collapse:collapse;margin-bottom:26px">
      <thead>
        <tr style="border-top:1.5px solid #0f172a;border-bottom:1.5px solid #0f172a">
          <th style="padding:11px 8px 11px 0;text-align:left;font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:#0f172a">Article</th>
          <th style="padding:11px 8px;text-align:center;font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:#0f172a">Qté</th>
          <th style="padding:11px 8px;text-align:right;font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:#0f172a">Prix unitaire</th>
          <th style="padding:11px 0 11px 8px;text-align:right;font-size:10.5px;text-transform:uppercase;letter-spacing:1.5px;color:#0f172a">Total</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <!-- Minimalist right totals -->
    <div style="display:flex;justify-content:flex-end;margin-bottom:24px">
      <div style="width:280px">
        <div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#64748b">
          <span>Sous-total</span><span>${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
        </div>
        ${!ctx.isProforma ? `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#059669"><span>Réglé</span><span>+${invoice.paidAmount.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
        ${!ctx.isProforma && invoice.remaining > 0 ? `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;color:#dc2626"><span>Solde dû</span><span>${invoice.remaining.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
        <div style="display:flex;justify-content:space-between;align-items:baseline;border-top:2px solid ${cfg.primaryColor};margin-top:8px;padding-top:10px">
          <span style="font-family:Georgia,'Times New Roman',serif;font-size:14px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:#0f172a">${ctx.isProforma ? "Total Proforma" : "Total"}</span>
          <span style="font-family:Georgia,'Times New Roman',serif;font-size:21px;font-weight:700;color:${cfg.primaryColor}">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
        </div>
      </div>
    </div>

    ${renderProformaDisclaimer(ctx)}
    ${renderPaymentHistoryTable(ctx)}
    ${renderNoteBlock(ctx)}

    ${cfg.showSignatureBox ? `<div style="display:flex;justify-content:center;margin:20px 0">${renderSignatureBox(ctx)}</div>` : ""}

    <!-- Centered refined footer -->
    <div style="text-align:center;border-top:1px solid #e2e8f0;padding-top:16px;margin-top:14px">
      <div style="font-family:Georgia,'Times New Roman',serif;font-style:italic;font-size:13px;color:#334155">
        ${escapeHtml(cfg.footerText) || "Merci pour votre confiance et à très bientôt."}
      </div>
      <div style="font-size:10.5px;color:#94a3b8;margin-top:6px;letter-spacing:0.5px">
        ${renderWatermarkLabel(ctx)}
      </div>
    </div>
  </div>`;

  return wrapA4Document(ctx, body);
}
