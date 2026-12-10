import { api } from "../../services/api";
import type {
  PackagingUnit,
  Proforma,
  ProformaStats,
  ProformaStatus,
  Sale,
} from "../../types/index";
import type { PaymentSplit } from "../../utils/paymentMethods";

export type ProformaItemPayload = {
  productId: number;
  quantity: number;
  unitPrice?: number;
  soldUnit?: PackagingUnit;
};

export type ProformaUpsertPayload = {
  clientId?: number | null;
  customerName?: string;
  customerPhone?: string;
  validUntil?: string | null;
  note?: string;
  status?: ProformaStatus;
  items: ProformaItemPayload[];
};

export type ProformaListResponse = {
  data: Proforma[];
  stats: ProformaStats;
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export const getProformas = async (params?: {
  search?: string;
  status?: string;
  page?: number;
  limit?: number;
}): Promise<ProformaListResponse> =>
  (await api.get("/proformas", { params })).data;

export const getProformaById = async (id: number): Promise<Proforma> =>
  (await api.get(`/proformas/${id}`)).data;

export const createProforma = async (
  payload: ProformaUpsertPayload,
): Promise<{ message: string; proforma: Proforma }> =>
  (await api.post("/proformas", payload)).data;

export const updateProforma = async (
  id: number,
  payload: ProformaUpsertPayload,
): Promise<{ message: string; proforma: Proforma }> =>
  (await api.put(`/proformas/${id}`, payload)).data;

export const updateProformaStatus = async (
  id: number,
  status: ProformaStatus,
): Promise<{ message: string; proforma: Proforma }> =>
  (await api.patch(`/proformas/${id}/status`, { status })).data;

export const convertProformaToSale = async (
  id: number,
  payload: {
    paidAmount?: number;
    paymentMethod?: string;
    payments?: PaymentSplit[];
    note?: string;
  },
): Promise<{ message: string; proforma: Proforma; sale: Sale }> =>
  (await api.post(`/proformas/${id}/convert`, payload)).data;

export const deleteProforma = async (id: number): Promise<void> => {
  await api.delete(`/proformas/${id}`);
};
