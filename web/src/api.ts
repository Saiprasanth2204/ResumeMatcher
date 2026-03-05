const API_BASE = '/api/v1';

/** Parse response as JSON; if body is not JSON (e.g. HTML error page), return null or throw with safe message. */
async function parseJson(res: Response): Promise<unknown> {
  const text = await res.text();
  if (!text.trim()) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

export async function register(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const d = (await parseJson(res)) as { detail?: string } | null;
    throw new Error(d?.detail || 'Registration failed');
  }
  const data = (await parseJson(res)) as { access_token: string; token_type: string };
  return data;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const d = (await parseJson(res)) as { detail?: string } | null;
    throw new Error(d?.detail || 'Invalid email or password');
  }
  const data = (await parseJson(res)) as { access_token: string; token_type: string };
  return data;
}

export function getToken(): string | null {
  return localStorage.getItem('token');
}

export function setToken(token: string) {
  localStorage.setItem('token', token);
}

export function clearToken() {
  localStorage.removeItem('token');
}

export async function getMe() {
  const token = getToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    clearToken();
    return null;
  }
  if (!res.ok) return null;
  return (await parseJson(res)) as { id: number; email: string } | null;
}

export async function getSubscription() {
  const token = getToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/reports/subscription`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    clearToken();
    return null;
  }
  if (!res.ok) return null;
  return (await parseJson(res)) as { plan_type: string; reports_used: number; reports_limit: number };
}

export async function uploadResume(file: File) {
  const token = getToken();
  if (!token) throw new Error('Not logged in');
  const form = new FormData();
  form.append('file', file);
  const res = await fetch(`${API_BASE}/upload-resume`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });
  if (res.status === 401) {
    clearToken();
    throw new Error('Session expired. Please sign in again.');
  }
  if (!res.ok) {
    const d = (await parseJson(res)) as { detail?: string } | null;
    throw new Error(d?.detail || 'Upload failed');
  }
  return (await parseJson(res)) as { resume_text: string };
}

export async function generateReport(jobDescription: string, resumeText: string) {
  const token = getToken();
  if (!token) throw new Error('Not logged in');
  const res = await fetch(`${API_BASE}/reports/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ job_description: jobDescription.slice(0, 6000), resume_text: resumeText }),
  });
  if (res.status === 401) {
    clearToken();
    throw new Error('Session expired. Please sign in again.');
  }
  if (!res.ok) {
    const d = (await parseJson(res)) as { detail?: string } | null;
    throw new Error(d?.detail || 'Report generation failed');
  }
  return parseJson(res);
}

export async function getReport(reportId: number) {
  const token = getToken();
  if (!token) throw new Error('Not logged in');
  const res = await fetch(`${API_BASE}/reports/${reportId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    clearToken();
    return null;
  }
  if (!res.ok) return null;
  return parseJson(res);
}

export type PlanType = 'monthly' | 'single_report';

export async function createPayment(plan: PlanType) {
  const token = getToken();
  if (!token) throw new Error('Not logged in');
  const res = await fetch(`${API_BASE}/payments/create-payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ plan }),
  });
  if (res.status === 401) {
    clearToken();
    throw new Error('Session expired. Please sign in again.');
  }
  if (!res.ok) {
    const d = (await parseJson(res)) as { detail?: string } | null;
    throw new Error(d?.detail || 'Could not create payment');
  }
  return (await parseJson(res)) as {
    order_id: string;
    amount: number;
    currency: string;
    key_id: string;
  };
}
