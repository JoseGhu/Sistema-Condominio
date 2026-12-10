import { isAxiosError } from 'axios';

export function apiError(error: unknown, fallback: string): string {
  if (isAxiosError<{ error?: string }>(error)) {
    const message = error.response?.data?.error;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
