import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CreditCard,
  PackageSearch,
  Users,
  Wallet,
} from "lucide-react";
import { isAdmin } from "../../../types/auth";
import { formatMoney } from "../../../utils/format";
import { type AnalyticsSectionId, readableStatus } from "../constants";
import {
  CashTable,
  EmptyState,
  EntityTable,
  Kpi,
  Pagination,
} from "./AnalyticsPrimitives";
import {
  InsightsSection,
  type AnalyticsInsight,
  type AnalyticsPagination,
} from "./InsightsSection";
import {
  ProfitAnalyticsSection,
  type ProfitAnalyticsDetail,
} from "./ProfitAnalyticsSection";
import {
  SalesAnalyticsSection,
  type SalesAnalyticsDetail,
} from "./SalesAnalyticsSection";
import {
  TrendsAnalyticsSection,
  type TrendsAnalyticsDetail,
} from "./TrendsAnalyticsSection";

type StockAnalyticsDetail = {
  summary?: {
    totalStockValue?: number;
    outOfStock?: number;
    lowStock?: number;
    dormant?: number;
  };
  products?: Array<Record<string, unknown>>;
  pagination?: AnalyticsPagination;
};

type ProductsAnalyticsDetail = {
  summary?: {
    totalRevenue?: number;
    totalCostOfGoodsSold?: number;
    totalGrossMargin?: number;
    averageMarginRate?: number | null;
  };
  products?: Array<Record<string, unknown>>;
  pagination?: AnalyticsPagination;
};

type CustomersAnalyticsDetail = {
  summary?: {
    newCustomers?: number;
    activeCustomers?: number;
    recurrentCustomers?: number;
    inactiveCustomers?: number;
  };
  customers?: Array<Record<string, unknown>>;
  pagination?: AnalyticsPagination;
};

type CashAnalyticsDetail = {
  summary?: {
    cashIn?: number;
    cashOut?: number;
    netCashFlow?: number;
    commercialCollected?: number;
  };
  byPaymentMethod?: Array<{ paymentMethod: string; amount: number }>;
  transactions?: Array<{
    createdAt: string;
    type: string;
    paymentMethod: string;
    amount: number;
    label: string;
    reference?: string | null;
    category?: string;
    target?: { path: string; reference: string | null } | null;
  }>;
  pagination?: AnalyticsPagination;
};

type InsightsAnalyticsDetail = {
  insights?: AnalyticsInsight[];
  pagination?: AnalyticsPagination;
};

export function DetailSection({
  section,
  detail,
  onNavigate,
  onPageChange,
}: {
  section: Exclude<AnalyticsSectionId, "overview">;
  detail: unknown;
  onNavigate: (path: string) => void;
  onPageChange: (page: number) => void;
}) {
  if (!detail || typeof detail !== "object") {
    return <EmptyState message="Aucune donnée disponible." />;
  }
  if (section === "profit") {
    return (
      <ProfitAnalyticsSection
        detail={detail as ProfitAnalyticsDetail}
        onNavigate={onNavigate}
        onPageChange={onPageChange}
      />
    );
  }
  if (section === "insights") {
    const insightsDetail = detail as InsightsAnalyticsDetail;
    return (
      <InsightsSection
        insights={insightsDetail.insights ?? []}
        pagination={insightsDetail.pagination}
        onNavigate={onNavigate}
        onPageChange={onPageChange}
      />
    );
  }
  if (section === "sales") {
    return <SalesAnalyticsSection detail={detail as SalesAnalyticsDetail} />;
  }
  if (section === "stock") {
    const stockDetail = detail as StockAnalyticsDetail;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            title="Valeur stock"
            value={formatMoney(stockDetail.summary?.totalStockValue ?? 0)}
            icon={<Boxes size={18} />}
          />
          <Kpi
            title="Ruptures"
            value={stockDetail.summary?.outOfStock ?? 0}
            icon={<AlertTriangle size={18} />}
          />
          <Kpi
            title="Stock faible"
            value={stockDetail.summary?.lowStock ?? 0}
            icon={<AlertTriangle size={18} />}
          />
          <Kpi
            title="Dormants"
            value={stockDetail.summary?.dormant ?? 0}
            icon={<PackageSearch size={18} />}
          />
        </div>
        <EntityTable
          rows={stockDetail.products ?? []}
          columns={["productName", "currentStock", "stockValue", "status"]}
          money={["stockValue"]}
        />
        <Pagination
          pagination={stockDetail.pagination}
          onPageChange={onPageChange}
        />
      </div>
    );
  }
  if (section === "products") {
    const productsDetail = detail as ProductsAnalyticsDetail;
    const canSeeProfit =
      isAdmin() && productsDetail.summary?.totalGrossMargin !== undefined;
    return (
      <div className="space-y-4">
        {canSeeProfit && productsDetail.summary && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Kpi
              title="CA Produits"
              value={formatMoney(productsDetail.summary.totalRevenue ?? 0)}
              icon={<BarChart3 size={18} />}
            />
            <Kpi
              title="Coût d'achat (CMV)"
              value={formatMoney(
                productsDetail.summary.totalCostOfGoodsSold ?? 0,
              )}
              icon={<Boxes size={18} />}
            />
            <Kpi
              title="Bénéfice brut"
              value={formatMoney(productsDetail.summary.totalGrossMargin ?? 0)}
              icon={<Wallet size={18} />}
            />
            <Kpi
              title="Taux de marge"
              value={
                productsDetail.summary.averageMarginRate !== null &&
                productsDetail.summary.averageMarginRate !== undefined
                  ? `${productsDetail.summary.averageMarginRate}%`
                  : "N/D"
              }
              icon={<BarChart3 size={18} />}
            />
          </div>
        )}
        <EntityTable
          rows={productsDetail.products ?? []}
          columns={
            canSeeProfit
              ? [
                  "productName",
                  "soldQuantity",
                  "revenue",
                  "grossMargin",
                  "marginRate",
                  "status",
                ]
              : ["productName", "soldQuantity", "revenue", "status"]
          }
          money={canSeeProfit ? ["revenue", "grossMargin"] : ["revenue"]}
        />
        <Pagination
          pagination={productsDetail.pagination}
          onPageChange={onPageChange}
        />
      </div>
    );
  }
  if (section === "customers") {
    const customersDetail = detail as CustomersAnalyticsDetail;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            title="Nouveaux"
            value={customersDetail.summary?.newCustomers ?? 0}
            icon={<Users size={18} />}
          />
          <Kpi
            title="Actifs"
            value={customersDetail.summary?.activeCustomers ?? 0}
            icon={<Users size={18} />}
          />
          <Kpi
            title="Récurrents"
            value={customersDetail.summary?.recurrentCustomers ?? 0}
            icon={<Users size={18} />}
          />
          <Kpi
            title="Inactifs"
            value={customersDetail.summary?.inactiveCustomers ?? 0}
            icon={<Users size={18} />}
          />
        </div>
        <EntityTable
          rows={customersDetail.customers ?? []}
          columns={[
            "customerName",
            "orderCount",
            "purchasedAmount",
            "receivable",
            "status",
          ]}
          money={["purchasedAmount", "receivable"]}
        />
        <Pagination
          pagination={customersDetail.pagination}
          onPageChange={onPageChange}
        />
      </div>
    );
  }
  if (section === "cash") {
    const cashDetail = detail as CashAnalyticsDetail;
    const byPaymentMethod = cashDetail.byPaymentMethod ?? [];
    const maxMethodAbs = Math.max(
      ...byPaymentMethod.map((item) => Math.abs(item.amount)),
      1,
    );
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Kpi
            title="Entrées"
            value={formatMoney(cashDetail.summary?.cashIn ?? 0)}
            icon={<Wallet size={18} />}
          />
          <Kpi
            title="Sorties"
            value={formatMoney(cashDetail.summary?.cashOut ?? 0)}
            icon={<Wallet size={18} />}
          />
          <Kpi
            title="Flux net"
            value={formatMoney(cashDetail.summary?.netCashFlow ?? 0)}
            icon={<BarChart3 size={18} />}
          />
          <Kpi
            title="Encaissé (ventes)"
            value={formatMoney(cashDetail.summary?.commercialCollected ?? 0)}
            icon={<CreditCard size={18} />}
          />
        </div>
        {byPaymentMethod.length > 0 && (
          <div className="rounded-2xl bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold text-slate-900">
              Flux net par mode de paiement
            </h3>
            <div className="space-y-3">
              {byPaymentMethod.map((item) => {
                const pct = Math.round(
                  (Math.abs(item.amount) / maxMethodAbs) * 100,
                );
                const isNegative = item.amount < 0;
                return (
                  <div key={item.paymentMethod}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-700">
                        {readableStatus(item.paymentMethod)}
                      </span>
                      <span
                        className={`font-semibold ${
                          isNegative ? "text-rose-600" : "text-emerald-700"
                        }`}
                      >
                        {formatMoney(item.amount)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${
                          isNegative ? "bg-rose-500" : "bg-emerald-500"
                        }`}
                        style={{ width: `${Math.max(pct, 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <CashTable
          rows={cashDetail.transactions ?? []}
          onNavigate={onNavigate}
        />
        <Pagination
          pagination={cashDetail.pagination}
          onPageChange={onPageChange}
        />
      </div>
    );
  }
  return <TrendsAnalyticsSection detail={detail as TrendsAnalyticsDetail} />;
}
