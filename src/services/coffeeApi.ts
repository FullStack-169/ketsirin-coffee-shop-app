import type { Coffee, CoffeeOrder, NewCoffeeOrder } from '../types';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  body: unknown;

  constructor(status: number, body: unknown, message: string) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, options);
  const text = await response.text();
  const body = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      typeof body === 'object' && body && 'title' in body
        ? String(body.title)
        : `HTTP ${response.status}`;
    throw new ApiError(response.status, body, message);
  }

  return body as T;
}

export const getCoffees = (signal?: AbortSignal) =>
  requestJson<Coffee[]>('/api/coffees', { signal });

export const getOrders = (signal?: AbortSignal) =>
  requestJson<CoffeeOrder[]>('/api/orders', { signal });

export const createOrder = (input: NewCoffeeOrder) =>
  requestJson<CoffeeOrder>('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

export const updateOrder = (id: string, note: string) =>
  requestJson<CoffeeOrder>(`/api/orders/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ note }),
  });

export async function deleteOrder(id: string): Promise<void> {
  const response = await fetch(
    `${API_BASE_URL}/api/orders/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
  );
  if (!response.ok) {
    throw new ApiError(response.status, null, `HTTP ${response.status}`);
  }
}