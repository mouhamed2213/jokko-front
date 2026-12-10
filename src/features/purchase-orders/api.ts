import { api } from "../../services/api";
import type {
  CreatePurchaseOrderInput,
  LowStockSuggestionsResponse,
  PurchaseOrder,
  ReceivePurchaseOrderInput,
} from "./types";

export const getLowStockSuggestions =
  async (): Promise<LowStockSuggestionsResponse> =>
    (await api.get("/purchase-orders/suggestions")).data;

export const getPurchaseOrders = async (params?: {
  status?: string;
  supplierId?: number;
  q?: string;
}): Promise<PurchaseOrder[]> =>
  (await api.get("/purchase-orders", { params })).data;

export const getPurchaseOrderById = async (
  id: number,
): Promise<PurchaseOrder> =>
  (await api.get(`/purchase-orders/${id}`)).data;

export const createPurchaseOrder = async (
  payload: CreatePurchaseOrderInput,
): Promise<PurchaseOrder> =>
  (await api.post("/purchase-orders", payload)).data;

export const markPurchaseOrderOrdered = async (
  id: number,
): Promise<PurchaseOrder> =>
  (await api.patch(`/purchase-orders/${id}/order`)).data;

export const receivePurchaseOrder = async (
  id: number,
  payload: ReceivePurchaseOrderInput,
): Promise<PurchaseOrder> =>
  (await api.post(`/purchase-orders/${id}/receive`, payload)).data;

export const cancelPurchaseOrder = async (
  id: number,
): Promise<PurchaseOrder> =>
  (await api.patch(`/purchase-orders/${id}/cancel`)).data;
