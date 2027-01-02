
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  postExpense,
  voidExpense,
} from "../api/expenses.api";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const expenseKeys = {
  all: ["expenses"],

  lists: () => [...expenseKeys.all, "list"],

  list: (params) => [
    ...expenseKeys.lists(),
    params,
  ],

  details: () => [...expenseKeys.all, "detail"],

  detail: (expenseId) => [
    ...expenseKeys.details(),
    expenseId,
  ],
};

// --------------------------------------------------
// LIST QUERY
// --------------------------------------------------

export const useExpenses = ({ params, token }) =>
  useQuery({
    queryKey: expenseKeys.list(params),

    queryFn: async ({ signal }) => {
      const response = await getExpenses(
        params,
        token,
        signal,
      );

      // Normalize backend response into a consistent shape.
      // Supports:
      // { data: { expenses: [...] }, pagination: {...} }
      // { expenses: [...], pagination: {...} }
      // { data: [...] }
      // { results: [...] }

      const expenses =
        response?.data?.expenses ??
        response?.expenses ??
        response?.data ??
        response?.results ??
        [];

      const pagination =
        response?.pagination ??
        response?.data?.pagination ??
        {};

      return {
        expenses: Array.isArray(expenses)
          ? expenses
          : [],

        pagination,

        status: response?.status,

        results: Array.isArray(expenses)
          ? expenses.length
          : 0,
      };
    },

    enabled: Boolean(token),

    placeholderData: (previousData) => previousData,
  });

// --------------------------------------------------
// SINGLE EXPENSE QUERY
// --------------------------------------------------

export const useExpense = ({ expenseId, token }) =>
  useQuery({
    queryKey: expenseKeys.detail(expenseId),

    queryFn: async ({ signal }) => {
      const response = await getExpenseById(
        expenseId,
        token,
        signal,
      );

      return response.data;
    },

    enabled: Boolean(token && expenseId),
  });

// --------------------------------------------------
// CREATE
// --------------------------------------------------

export const useCreateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, token }) =>
      createExpense(payload, token),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: expenseKeys.all,
      });
    },
  });
};

// --------------------------------------------------
// UPDATE
// --------------------------------------------------

export const useUpdateExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ expenseId, payload, token }) =>
      updateExpense(expenseId, payload, token),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: expenseKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(
          variables.expenseId,
        ),
      });
    },
  });
};

// --------------------------------------------------
// POST
// --------------------------------------------------

export const usePostExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ expenseId, token }) =>
      postExpense(expenseId, token),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: expenseKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(
          variables.expenseId,
        ),
      });
    },
  });
};

// --------------------------------------------------
// VOID
// --------------------------------------------------

export const useVoidExpense = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ expenseId, payload, token }) =>
      voidExpense(expenseId, payload, token),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: expenseKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: expenseKeys.detail(
          variables.expenseId,
        ),
      });
    },
  });
};
