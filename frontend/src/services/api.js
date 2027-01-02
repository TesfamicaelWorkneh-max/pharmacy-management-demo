
import { useAuthStore } from "@/stores/auth.store";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";

export class ApiError extends Error {
  constructor({
    message = "Something went wrong.",
    status = 500,
    errors = [],
    data = null,
  }) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
    this.data = data;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = "GET",
    body,
    token,
    headers: customHeaders = {},
    signal,
  } = options;

  const accessToken =
    token !== undefined
      ? token
      : useAuthStore.getState().accessToken;

  const isFormData =
    typeof FormData !== "undefined" &&
    body instanceof FormData;

  const headers = {
    Accept: "application/json",
    ...customHeaders,
  };

  if (body !== undefined && !isFormData) {
    headers["Content-Type"] = "application/json";
  }

  if (isFormData) {
    // Let the browser generate the multipart boundary.
    delete headers["Content-Type"];
    delete headers["content-type"];
  }

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body:
        body !== undefined
          ? isFormData
            ? body
            : JSON.stringify(body)
          : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") {
      throw error;
    }

    throw new ApiError({
      message:
        "Cannot connect to the pharmacy server. Check your connection.",
      status: 0,
    });
  }

  const responseText = await response.text();

  let result = null;

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = null;
    }
  }

  if (!response.ok) {
    throw new ApiError({
      message:
        result?.message ||
        `Request failed with status ${response.status}.`,
      status: response.status,
      errors: result?.errors ?? [],
      data: result?.data ?? null,
    });
  }

  return result;
}
