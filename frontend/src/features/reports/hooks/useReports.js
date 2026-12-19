
import { useQuery } from "@tanstack/react-query";

import {
  getReportsOverview,
  getProfitTrend,
  getProductProfitability,
  getCategoryProfitability,
  getSalesReport,
  getReturnsReport,
  getPeriodComparison,
} from "../api/reports.api";

const reportKeys = {
  all: ["reports"],

  overview: (params) => [...reportKeys.all, "overview", params],
  trend: (params) => [...reportKeys.all, "trend", params],
  products: (params) => [...reportKeys.all, "products", params],
  categories: (params) => [...reportKeys.all, "categories", params],
  sales: (params) => [...reportKeys.all, "sales", params],
  returns: (params) => [...reportKeys.all, "returns", params],
  comparison: (params) => [...reportKeys.all, "comparison", params],
};

const useReportQuery = ({
  queryKey,
  queryFn,
  params,
  token,
}) =>
  useQuery({
    queryKey: queryKey(params),

    queryFn: async ({ signal }) => {
      const response = await queryFn(params, token, signal);
      return response.data;
    },

    enabled: Boolean(
      token && params?.startDate && params?.endDate
    ),

    placeholderData: (previousData) => previousData,
  });

export const useReportsOverview = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.overview,
    queryFn: getReportsOverview,
    params,
    token,
  });

export const useProfitTrend = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.trend,
    queryFn: getProfitTrend,
    params,
    token,
  });

export const useProductProfitability = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.products,
    queryFn: getProductProfitability,
    params,
    token,
  });

export const useCategoryProfitability = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.categories,
    queryFn: getCategoryProfitability,
    params,
    token,
  });

export const useSalesReport = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.sales,
    queryFn: getSalesReport,
    params,
    token,
  });

export const useReturnsReport = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.returns,
    queryFn: getReturnsReport,
    params,
    token,
  });

export const usePeriodComparison = ({ params, token }) =>
  useReportQuery({
    queryKey: reportKeys.comparison,
    queryFn: getPeriodComparison,
    params,
    token,
  });
