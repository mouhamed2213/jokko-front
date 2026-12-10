import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildPurchaseOrderWhatsAppMessage,
  buildPurchaseOrderWhatsAppUrl,
  renderPurchaseOrderPrintHtml,
  renderRestockChecklistHtml,
} from "./purchaseOrderPrint.ts";

describe("purchaseOrderPrint utils", () => {
  it("renders a clean white A4 restock checklist with checkboxes and XSS escaping", () => {
    const html = renderRestockChecklistHtml({
      shopName: "Boutique <Sandaga>",
      items: [
        {
          productId: 1,
          name: "Riz Parfumé 25kg",
          reference: "RIZ-25",
          barcode: "6001234567890",
          categoryName: "Alimentaire",
          quantity: 0,
          alertThreshold: 5,
          isOutOfStock: true,
          unitType: "PIECE",
          unitsPerPack: 1,
          purchasePrice: 12000,
          packPurchasePrice: null,
          suggestedQuantity: 10,
          suggestedUnitCost: 12000,
          lastSupplier: { id: 2, name: "Dépôt Dakar", phone: "+221 77 111 22 33" },
        },
      ],
      generatedAt: new Date("2026-12-10T10:00:00Z"),
    });

    assert.ok(html.includes("checkbox-box"));
    assert.ok(html.includes("Boutique &lt;Sandaga&gt;"));
    assert.ok(html.includes("Riz Parfumé 25kg"));
    assert.ok(html.includes("Dépôt Dakar"));
    assert.ok(!html.includes("<img"));
  });

  it("renders printable purchase order HTML and WhatsApp URL cleanly", () => {
    const order = {
      id: 4,
      shopId: 1,
      userId: 1,
      supplierId: 2,
      orderNumber: "CMD-2026-0004",
      status: "ORDERED" as const,
      totalAmount: 120000,
      paidAmount: 0,
      note: "Livraison avant 14h",
      orderedAt: "2026-12-10T10:00:00Z",
      receivedAt: null,
      supplierDebtId: null,
      createdAt: "2026-12-10T10:00:00Z",
      updatedAt: "2026-12-10T10:00:00Z",
      supplier: {
        id: 2,
        name: "Grossiste Diop",
        phone: "+221 77 555 44 33",
        email: null,
        address: "Dakar",
      },
      user: { id: 1, name: "Moussa" },
      supplierDebt: null,
      items: [
        {
          id: 10,
          purchaseOrderId: 4,
          productId: 1,
          productName: "Huile 5L",
          unitType: "CARTON" as const,
          unitsPerPack: 4,
          quantity: 5,
          receivedQuantity: 0,
          unitCost: 24000,
          totalCost: 120000,
        },
      ],
    };

    const html = renderPurchaseOrderPrintHtml({ shopName: "Chez Fatou", order });
    assert.ok(html.includes("CMD-2026-0004"));
    assert.ok(html.includes("checkbox-box"));
    assert.ok(html.includes("Grossiste Diop"));

    const msg = buildPurchaseOrderWhatsAppMessage({ shopName: "Chez Fatou", order });
    assert.ok(msg.includes("CMD-2026-0004"));
    assert.ok(msg.includes("Huile 5L — *5 carton(s)*"));

    const url = buildPurchaseOrderWhatsAppUrl({ shopName: "Chez Fatou", order });
    assert.ok(url.startsWith("https://wa.me/221775554433?text="));
  });
});
