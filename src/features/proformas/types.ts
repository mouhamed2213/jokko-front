import type { Client } from "../clients/types";
import type { PackagingUnit, Product } from "../products/types";

export type ProformaStatus =
  | "DRAFT"
  | "SENT"
  | "CONVERTED"
  | "EXPIRED"
  | "CANCELLED";

export type ProformaItem = {
  id: number;
  proformaId: number;
  productId?: number | null;
  productName: string;
  productImageUrl?: string | null;
  quantity: number;
  unitPrice: number;
  soldUnit?: PackagingUnit;
  soldQuantity?: number | null;
  soldUnitPrice?: number | null;
  totalAmount: number;
  product?: Product | null;
};

export type Proforma = {
  id: number;
  shopId: number;
  userId?: number | null;
  clientId?: number | null;
  proformaNumber: string;
  customerName?: string | null;
  customerPhone?: string | null;
  totalAmount: number;
  status: ProformaStatus;
  effectiveStatus?: ProformaStatus;
  validUntil?: string | null;
  note?: string | null;
  convertedSaleId?: number | null;
  convertedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Client | null;
  user?: { id: number; name: string } | null;
  convertedSale?: {
    id: number;
    invoiceNumber?: string | null;
    status: string;
  } | null;
  items: ProformaItem[];
};

export type ProformaStats = {
  totalProformas: number;
  pendingCount: number;
  pendingAmount: number;
  convertedCount: number;
  convertedAmount: number;
};

export const PROFORMA_STATUS_LABEL: Record<ProformaStatus, string> = {
  DRAFT: "Brouillon",
  SENT: "Envoyée",
  CONVERTED: "Convertie",
  EXPIRED: "Expirée",
  CANCELLED: "Annulée",
};

export const PROFORMA_STATUS_BADGE: Record<ProformaStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  SENT: "bg-sky-100 text-sky-700",
  CONVERTED: "bg-emerald-100 text-emerald-700",
  EXPIRED: "bg-amber-100 text-amber-800",
  CANCELLED: "bg-red-100 text-red-700",
};
