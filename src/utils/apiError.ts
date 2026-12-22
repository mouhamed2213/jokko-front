export interface ApiErrorShape {
  message?: string;
  code?: string;
  response?: {
    status?: number;
    data?: {
      message?: string;
      error?: string;
      code?: string;
    };
  };
}

export const getApiError = (error: unknown): ApiErrorShape => {
  if (typeof error === "object" && error !== null) {
    return error as ApiErrorShape;
  }
  return {};
};

export const getApiErrorMessage = (
  error: unknown,
  fallback = "Une erreur est survenue",
): string => {
  const err = getApiError(error);
  const responseMessage = err.response?.data?.message;
  if (typeof responseMessage === "string" && responseMessage.trim()) {
    return responseMessage;
  }
  const responseError = err.response?.data?.error;
  if (typeof responseError === "string" && responseError.trim()) {
    return responseError;
  }
  if (typeof err.message === "string" && err.message.trim()) {
    return err.message;
  }
  return fallback;
};

export const getApiErrorCode = (error: unknown): string | undefined => {
  const err = getApiError(error);
  return err.response?.data?.code ?? err.code;
};

export const getApiErrorStatus = (error: unknown): number | undefined => {
  return getApiError(error).response?.status;
};
