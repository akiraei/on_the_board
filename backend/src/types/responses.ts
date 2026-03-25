export interface ErrorResponse {
  success: false;
  error: string;
  code?: string;
  details?: any;
}

export interface SuccessResponse<T = any> {
  success: true;
  data: T;
}

export type ApiResponse<T = any> = SuccessResponse<T> | ErrorResponse;

export function errorResponse(
  message: string,
  code?: string,
  details?: any
): ErrorResponse {
  return {
    success: false,
    error: message,
    ...(code && { code }),
    ...(details && { details }),
  };
}

export function successResponse<T>(data: T): SuccessResponse<T> {
  return {
    success: true,
    data,
  };
}

// Common error responses
export const errors = {
  notFound: (resource: string) =>
    errorResponse(`${resource} not found`, 'NOT_FOUND'),
  unauthorized: () => errorResponse('Unauthorized', 'UNAUTHORIZED'),
  forbidden: () =>
    errorResponse(
      'You do not have permission to access this resource',
      'FORBIDDEN'
    ),
  validation: (details: any) =>
    errorResponse('Validation failed', 'VALIDATION_ERROR', details),
  internal: () => errorResponse('Internal server error', 'INTERNAL_ERROR'),
};
