export type Client = {
  id: number;
  shopId: number;
  name: string;
  phone: string;
  email?: string | null;
  address?: string | null;
  lastRemindedAt?: string | null;
  reminderCount?: number;
  createdAt: string;
  totalPurchases?: number;
  totalPaid?: number;
  totalRemaining?: number;
  unpaidInvoicesCount?: number;
  customerCount: number | null;
};

export type ClientReminderResponse = {
  client: {
    id: number;
    name: string;
    phone: string;
    lastRemindedAt: string;
    reminderCount: number;
  };
  totalRemaining: number;
  unpaidInvoicesCount: number;
  invoiceNumbers: string[];
  shop: {
    name: string;
    phone?: string | null;
  };
};
