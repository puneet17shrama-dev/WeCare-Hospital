export class ApiRequestError extends Error {
  status: number;

  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
  }
}

function normalizeBaseUrl(rawUrl: string | undefined): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '').replace(/\/api$/i, '');
}

export function getApiBaseUrl(): string {
  return normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL);
}

export function isApiBaseConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = getApiBaseUrl();
  return baseUrl ? `${baseUrl}${normalizedPath}` : normalizedPath;
}

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const url = buildApiUrl(path);
  let response: Response;

  try {
    response = await fetch(url, init);
  } catch {
    const baseUrl = getApiBaseUrl();
    throw new ApiRequestError(
      baseUrl
        ? 'Unable to reach the backend server. If hosted on Render free tier, wait 30–60 seconds for it to wake up and try again.'
        : 'Unable to reach the backend authentication server.',
      0
    );
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    if (import.meta.env.PROD && !isApiBaseConfigured()) {
      throw new ApiRequestError(
        'Backend API URL is not configured (missing VITE_API_BASE_URL in Vercel environment variables).',
        response.status
      );
    }
    throw new ApiRequestError(
      'Received an unexpected non-JSON response from the backend server.',
      response.status
    );
  }

  const payload = (await response.json()) as T & { error?: string };
  if (!response.ok) {
    throw new ApiRequestError(
      payload?.error || `Request failed with status ${response.status}.`,
      response.status
    );
  }

  return payload;
}
