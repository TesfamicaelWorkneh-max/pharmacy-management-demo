
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import {
  getExpenseCategories,
  getExpenseCategoryById,
  createExpenseCategory,
  updateExpenseCategory,
  activateExpenseCategory,
  deactivateExpenseCategory,
} from "../api/expenseCategories.api";

// --------------------------------------------------
// QUERY KEYS
// --------------------------------------------------

export const expenseCategoryKeys = {
  all: ["expense-categories"],

  lists: () => [
    ...expenseCategoryKeys.all,
    "list",
  ],

  list: (params) => [
    ...expenseCategoryKeys.lists(),
    params,
  ],

  details: () => [
    ...expenseCategoryKeys.all,
    "detail",
  ],

  detail: (categoryId) => [
    ...expenseCategoryKeys.details(),
    categoryId,
  ],
};

// --------------------------------------------------
// NORMALIZE CATEGORY LIST
// --------------------------------------------------

const normalizeCategories = (response) => {
  const categories =
    response?.data?.categories ??
    response?.categories ??
    response?.data ??
    response?.results ??
    [];

  return Array.isArray(categories)
    ? categories
    : [];
};

// --------------------------------------------------
// LIST CATEGORIES
// --------------------------------------------------

export const useExpenseCategories = ({
  params = {},
  token,
} = {}) =>
  useQuery({
    queryKey: expenseCategoryKeys.list(params),

    queryFn: async ({ signal }) => {
      const response = await getExpenseCategories(
        params,
        token,
        signal
      );

      return {
        categories: normalizeCategories(response),
      };
    },

    enabled: Boolean(token),
  });

// --------------------------------------------------
// SINGLE CATEGORY
// --------------------------------------------------

export const useExpenseCategory = ({
  categoryId,
  token,
} = {}) =>
  useQuery({
    queryKey: expenseCategoryKeys.detail(categoryId),

    queryFn: async ({ signal }) => {
      const response = await getExpenseCategoryById(
        categoryId,
        token,
        signal
      );

      return (
        response?.data?.category ??
        response?.data ??
        response?.category ??
        response
      );
    },

    enabled: Boolean(token && categoryId),
  });

// --------------------------------------------------
// CREATE CATEGORY
// --------------------------------------------------

export const useCreateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ payload, token }) =>
      createExpenseCategory(payload, token),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: expenseCategoryKeys.all,
      });
    },
  });
};

// --------------------------------------------------
// UPDATE CATEGORY
// --------------------------------------------------

export const useUpdateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      categoryId,
      payload,
      token,
    }) =>
      updateExpenseCategory(
        categoryId,
        payload,
        token
      ),

    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: expenseCategoryKeys.all,
      });

      queryClient.invalidateQueries({
        queryKey: expenseCategoryKeys.detail(
          variables.categoryId
        ),
      });
    },
  });
};

// --------------------------------------------------
// ACTIVATE CATEGORY
// --------------------------------------------------

export const useActivateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, token }) =>
      activateExpenseCategory(categoryId, token),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: expenseCategoryKeys.all,
      });
    },
  });
};

// --------------------------------------------------
// DEACTIVATE CATEGORY
// --------------------------------------------------

export const useDeactivateExpenseCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ categoryId, token }) =>
      deactivateExpenseCategory(categoryId, token),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: expenseCategoryKeys.all,
      });
    },
  });
};
