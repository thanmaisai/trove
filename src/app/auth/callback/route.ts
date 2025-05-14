import { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  // Import the callback handler from the backend
  const { GET: backendCallback } = await import('@/backend/auth/callback');

  // Call the backend callback handler
  return backendCallback(request);
}
