// Server-only helpers for the Asaas Pix key API. The API key is read from the
// ASAAS_API_KEY secret at call time and is never bundled into the browser.
const ASAAS_BASE_URL = "https://api.asaas.com/v3";

export interface AsaasPixKey {
  id: string;
  key: string;
  type: string;
  status: string;
  dateCreated?: string;
  canBeDeleted?: boolean;
}

export interface AsaasPixKeyList {
  totalCount: number;
  data: AsaasPixKey[];
}

function getApiKey(): string {
  const key = process.env["ASAAS_API_KEY"];
  if (!key) throw new Error("ASAAS_API_KEY não está configurada.");
  return key;
}

async function asaasRequest<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const response = await fetch(`${ASAAS_BASE_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      access_token: getApiKey(),
      "Content-Type": "application/json",
      "User-Agent": "company-account-hub",
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Asaas ${path} falhou [${response.status}]: ${text}`);
    throw new Error(`Asaas respondeu ${response.status}`);
  }
  return (await response.json()) as T;
}

export async function listAsaasPixKeys(): Promise<AsaasPixKeyList> {
  const res = await asaasRequest<{ totalCount?: number; data?: AsaasPixKey[] }>("/pix/addressKeys");
  return { totalCount: res.totalCount ?? 0, data: res.data ?? [] };
}

export async function createAsaasRandomPixKey(): Promise<AsaasPixKey> {
  return asaasRequest<AsaasPixKey>("/pix/addressKeys", { method: "POST", body: { type: "EVP" } });
}

export async function deleteAsaasPixKey(id: string): Promise<{ id: string; deleted: boolean }> {
  const res = await asaasRequest<{ id?: string; deleted?: boolean }>(
    `/pix/addressKeys/${encodeURIComponent(id)}`,
    { method: "DELETE" },
  );
  return { id: res.id ?? id, deleted: res.deleted ?? true };
}
