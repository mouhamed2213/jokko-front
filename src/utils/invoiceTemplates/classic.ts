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
 * Modèle CLASSIC — Commercial polyvalent :
 * En-tête sombre avec filet d'accent coloré, 2 cartes Client / Émetteur,
 * tableau avec vignettes produits, bloc totaux encadré à droite.
 */
export function renderClassicA4(ctx: InvoiceRenderContext): string {
  const { invoice, cfg } = ctx;

  const itemRows = invoice.items
    .map((item, i) => {
      const bg = i % 2 === 0 ? "#ffffff" : "#f8fafc";
      const safeName = escapeHtml(item.productName);
      const imgHtml = item.productImageUrl
        ? `<img src="${item.productImageUrl}" alt="${safeName}" style="width:38px;height:38px;object-fit:cover;border-radius:8px;margin-right:12px;border:1px solid #e2e8f0;flex-shrink:0" />`
        : `<span style="display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;background:#e2e8f0;border-radius:8px;margin-right:12px;font-weight:700;color:#94a3b8;font-size:15px;flex-shrink:0">${escapeHtml(item.productName.charAt(0).toUpperCase())}</span>`;
      return `
      <tr style="background:${bg}">
        <td style="padding:11px 16px;vertical-align:middle">
          <div style="display:flex;align-items:center">${imgHtml}<span style="font-weight:500;color:#0f172a">${safeName}</span></div>
        </td>
        <td style="padding:11px 16px;text-align:center;color:#64748b">${escapeHtml(formatSaleItemQty(item))}</td>
        <td style="padding:11px 16px;text-align:right;color:#64748b;white-space:nowrap">${(item.soldUnitPrice ?? item.unitPrice).toLocaleString("fr-FR")} FCFA</td>
        <td style="padding:11px 16px;text-align:right;font-weight:600;color:#0f172a;white-space:nowrap">${item.totalAmount.toLocaleString("fr-FR")} FCFA</td>
      </tr>`;
    })
    .join("");

  const body = `
  <div style="background:#0f172a;color:white;padding:28px 36px;display:flex;justify-content:space-between;align-items:flex-start;border-bottom:4px solid ${cfg.primaryColor};border-radius:0 0 18px 18px;margin-bottom:22px">
    <div style="display:flex;align-items:center;gap:16px">
      ${cfg.showLogo && cfg.logoUrl ? `<img src="${cfg.logoUrl}" alt="${escapeHtml(cfg.shopName)}" style="height:54px;width:54px;object-fit:contain;background:white;border-radius:10px;padding:4px" />` : ""}
      <div>
        <div style="font-size:23px;font-weight:800;letter-spacing:-0.4px">${escapeHtml(cfg.shopName)}</div>
        ${ctx.shopPhone ? `<div style="font-size:12px;color:rgba(255,255,255,0.75);margin-top:4px">Tél : ${escapeHtml(ctx.shopPhone)}</div>` : ""}
        ${cfg.address ? `<div style="font-size:12px;color:rgba(255,255,255,0.7);margin-top:2px">${escapeHtml(cfg.address)}</div>` : ""}
        ${cfg.showNineaRccm && ctx.legalIds ? `<div style="font-size:11px;color:rgba(255,255,255,0.55);margin-top:4px">${ctx.legalIds}</div>` : ""}
      </div>
    </div>
    <div style="text-align:right">
      <div style="font-size:11px;color:rgba(255,255,255,0.55);text-transform:uppercase;letter-spacing:1.5px;margin-bottom:4px">${ctx.documentTitle}</div>
      <div style="font-size:21px;font-weight:700">${escapeHtml(ctx.num)}</div>
      <div style="font-size:12px;color:rgba(255,255,255,0.65);margin-top:4px">${ctx.dateLong}</div>
      ${ctx.validUntilLabel ? `<div style="font-size:11.5px;color:#fde68a;margin-top:3px">${escapeHtml(ctx.validUntilLabel)}</div>` : ""}
      <div style="margin-top:8px;display:inline-block;background:${ctx.statusBg};color:${ctx.statusColor};padding:4px 14px;border-radius:20px;font-size:11px;font-weight:700">${ctx.statusText}</div>
    </div>
  </div>

  <div style="padding:0 36px">
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:20px">
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:14px;padding:14px">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:#94a3b8;font-weight:700;margin-bottom:7px">Client</div>
        <div style="font-size:15px;font-weight:700">${escapeHtml(ctx.clientName)}</div>
        ${ctx.clientPhone ? `<div style="font-size:12.5px;color:#64748b;margin-top:3px">Tél : ${escapeHtml(ctx.clientPhone)}</div>` : ""}
        ${ctx.clientAddress ? `<div style="font-size:12.5px;color:#64748b;margin-top:2px">Adresse : ${escapeHtml(ctx.clientAddress)}</div>` : ""}
      </div>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid ${cfg.primaryColor};border-radius:14px;padding:14px">
        <div style="font-size:10px;text-transform:uppercase;letter-spacing:1.5px;color:${cfg.primaryColor};font-weight:700;margin-bottom:7px">Émetteur</div>
        <div style="font-size:15px;font-weight:700">${escapeHtml(cfg.shopName)}</div>
        ${cfg.showNineaRccm && ctx.legalIds ? `<div style="font-size:12px;color:#64748b;margin-top:3px">${ctx.legalIds}</div>` : ""}
        ${cfg.showCashier && ctx.cashierName ? `<div style="font-size:12px;color:#64748b;margin-top:3px">Vendeur : ${escapeHtml(ctx.cashierName)}</div>` : ""}
      </div>
    </div>

    <table style="width:100%;border-collapse:collapse;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;margin-bottom:20px">
      <thead>
        <tr style="background:${cfg.primaryColor};color:white">
          <th style="padding:11px 16px;text-align:left;font-size:11px;text-transform:uppercase;letter-spacing:0.5px">Désignation</th>
          <th style="padding:11px 16px;text-align:center;font-size:11px;text-transform:uppercase;letter-spacing:0.5px">Qté</th>
          <th style="padding:11px 16px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.5px">Prix unit.</th>
          <th style="padding:11px 16px;text-align:right;font-size:11px;text-transform:uppercase;letter-spacing:0.5px">Montant</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div style="display:flex;justify-content:flex-end;margin-bottom:20px">
      <div style="width:295px;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0">
        <div style="padding:10px 16px;display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;font-size:13px;color:#64748b;background:#f8fafc">
          <span>Sous-total</span><span>${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
        </div>
        ${!ctx.isProforma ? `<div style="padding:10px 16px;display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;font-size:13px;color:#059669;font-weight:600;background:#f0fdf4"><span>Montant payé</span><span>+${invoice.paidAmount.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
        ${!ctx.isProforma && ctx.paymentSummary.entries.length > 0 ? `<div style="padding:9px 16px;border-bottom:1px solid #e2e8f0;font-size:11px;color:#475569;background:#f8fafc"><strong>Règlement :</strong> ${escapeHtml(ctx.paymentSummary.summaryText)}</div>` : ""}
        ${!ctx.isProforma && invoice.remaining > 0 ? `<div style="padding:10px 16px;display:flex;justify-content:space-between;border-bottom:1px solid #e2e8f0;font-size:13px;color:#dc2626;font-weight:600;background:#fff5f5"><span>Reste à payer</span><span>${invoice.remaining.toLocaleString("fr-FR")} FCFA</span></div>` : ""}
        <div style="padding:14px 16px;display:flex;justify-content:space-between;background:${cfg.primaryColor};color:white">
          <span style="font-size:14px;font-weight:700">${ctx.isProforma ? "TOTAL PROFORMA" : "TOTAL"}</span>
          <span style="font-size:18px;font-weight:800">${invoice.totalAmount.toLocaleString("fr-FR")} FCFA</span>
        </div>
      </div>
    </div>

    ${renderProformaDisclaimer(ctx)}
    ${renderPaymentHistoryTable(ctx)}
    ${renderNoteBlock(ctx)}
    ${cfg.showSignatureBox ? `<div style="display:flex;justify-content:flex-end;margin-bottom:18px">${renderSignatureBox(ctx)}</div>` : ""}
  </div>

  <div style="background:#f8fafc;border-top:2px solid ${cfg.primaryColor};padding:14px 36px;display:flex;justify-content:space-between;align-items:center;gap:16px">
    <div style="font-size:12px;font-weight:600;color:#0f172a">${escapeHtml(cfg.footerText) || "Merci pour votre confiance !"}</div>
    <div style="font-size:11px;color:#94a3b8;white-space:nowrap">${renderWatermarkLabel(ctx)}</div>
  </div>`;

  return wrapA4Document(ctx, body);
}
