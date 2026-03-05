// Replace with your backend URL (e.g. https://your-api.railway.app or http://localhost:8000 for emulator)
const API_BASE = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

async function getToken(): Promise<string | null> {
  const { getItemAsync } = await import('expo-secure-store');
  return getItemAsync('token');
}

async function setToken(token: string): Promise<void> {
  const { setItemAsync } = await import('expo-secure-store');
  await setItemAsync('token', token);
}

async function clearToken(): Promise<void> {
  const { deleteItemAsync } = await import('expo-secure-store');
  await deleteItemAsync('token');
}

export async function register(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail || 'Registration failed');
  }
  return res.json() as Promise<{ access_token: string; token_type: string }>;
}

export async function login(email: string, password: string) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail || 'Invalid email or password');
  }
  return res.json() as Promise<{ access_token: string; token_type: string }>;
}

export { getToken, setToken, clearToken };

export async function getMe() {
  const token = await getToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}

export async function getSubscription() {
  const token = await getToken();
  if (!token) return null;
  const res = await fetch(`${API_BASE}/reports/subscription`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json() as Promise<{ plan_type: string; reports_used: number; reports_limit: number }>;
}

export async function uploadResume(uri: string, fileName: string) {
  const token = await getToken();
  if (!token) throw new Error('Not logged in');
  const formData = new FormData();
  (formData as any).append('file', {
    uri,
    name: fileName || 'resume.pdf',
    type: 'application/pdf',
  });
  const res = await fetch(`${API_BASE}/upload-resume`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail || 'Upload failed');
  }
  return res.json() as Promise<{ resume_text: string }>;
}

export async function generateReport(jobDescription: string, resumeText: string) {
  const token = await getToken();
  if (!token) throw new Error('Not logged in');
  const res = await fetch(`${API_BASE}/reports/generate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      job_description: jobDescription.slice(0, 6000),
      resume_text: resumeText,
    }),
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error((d as { detail?: string }).detail || 'Report generation failed');
  }
  return res.json();
}

export async function getReport(reportId: number) {
  const token = await getToken();
  if (!token) throw new Error('Not logged in');
  const res = await fetch(`${API_BASE}/reports/${reportId}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) return null;
  return res.json();
}
