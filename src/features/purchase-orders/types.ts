import type { PackagingUnit } from "../../types";

export type PurchaseOrderStatus =
  | "DRAFT"
  | "ORDERED"
  | "RECEIVED"
  | "CANCELLED";

export type LowStockSuggestionItem = {
  productId: number;
  name: string;
  reference: string | null;
  barcode: string | null;
  categoryName: string | null;
  quantity: number;
  alertThreshold: number;
  isOutOfStock: boolean;
  unitType: PackagingUnit;
  unitsPerPack: number;
  purchasePrice: number;
  packPurchasePrice: number | null;
  suggestedQuantity: number;
  suggestedUnitCost: number;
  lastSupplier: {
    id: number;
    name: string;
    phone: string | null;
  } | null;
};

export type LowStockSuggestionsResponse = {
  totalCount: number;
  outOfStockCount: number;
  items: LowStockSuggestionItem[];
};

export type PurchaseOrderItem = {
  id: number;
  purchaseOrderId: number;
  productId: number;
  productName: string;
  unitType: PackagingUnit;
  unitsPerPack: number;
  quantity: number;
  receivedQuantity: number;
  unitCost: number;
  totalCost: number;
  product?: {
    id: number;
    name: string;
    reference: string | null;
    barcode: string | null;
    quantity: number;
    alertThreshold: number;
    purchasePrice: number;
    packPurchasePrice: number | null;
    unitType: PackagingUnit;
    unitsPerPack: number;
  };
};

export type PurchaseOrder = {
  id: number;
  shopId: number;
  userId: number | null;
  supplierId: number | null;
  orderNumber: string;
  status: PurchaseOrderStatus;
  totalAmount: number;
  paidAmount: number;
  note: string | null;
  orderedAt: string | null;
  receivedAt: string | null;
  supplierDebtId: number | null;
  createdAt: string;
  updatedAt: string;
  supplier: {
    id: number;
    name: string;
    phone: string | null;
    email: string | null;
    address: string | null;
  } | null;
  user: {
    id: number;
    name: string;
  } | null;
  supplierDebt: {
    id: number;
    totalAmount: number;
    paidAmount: number;
    remaining: number;
    status: string;
  } | null;
  items: PurchaseOrderItem[];
};

export type CreatePurchaseOrderInput = {
  supplierId?: number | null;
  note?: string;
  status?: "DRAFT" | "ORDERED";
  items: Array<{
    productId: number;
    quantity: number;
    unitType: PackagingUnit;
    unitCost: number;
  }>;
  receiveNow?: boolean;
  updatePurchasePrice?: boolean;
  createDebt?: boolean;
  deductFromCash?: boolean;
  paidAmount?: number;
  paymentMethod?: string;
  payments?: Array<{ paymentMethod: string; amount: number }>;
};

export type ReceivePurchaseOrderInput = {
  items: Array<{
    itemId: number;
    receivedQuantity: number;
    unitCost: number;
  }>;
  updatePurchasePrice?: boolean;
  createDebt?: boolean;
  deductFromCash?: boolean;
  paidAmount?: number;
  paymentMethod?: string;
  payments?: Array<{ paymentMethod: string; amount: number }>;
  note?: string;
};
