import { ApiError } from '../api';

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message || 'Something went wrong.';
  return 'Something went wrong. Please try again.';
}
