import { timingSafeEqual } from "node:crypto";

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


export type AsaasPixAddressKeyType = "CPF" | "CNPJ" | "EMAIL" | "PHONE" | "EVP";

export interface AsaasPixTransferInput {
  confirmationPassword: string;
  value: number;
  pixAddressKey: string;
  pixAddressKeyType: AsaasPixAddressKeyType;
  description?: string;
  scheduleDate?: string;
}

export interface AsaasPixTransferResult {
  id: string;
  status?: string;
  value: number;
  pixAddressKey?: string;
  pixAddressKeyType?: string;
  scheduleDate?: string | null;
  dateCreated?: string;
}

let failedConfirmationAttempts = 0;
let confirmationBlockedUntil = 0;

function verifyPixTransferPassword(supplied: string): void {
  const expected = process.env["PIX_TRANSFER_CONFIRMATION_PASSWORD"];
  if (!expected || expected.length < 20) {
    throw new Error("A senha de confirmação de transferência ainda não foi configurada no servidor.");
  }

  if (Date.now() < confirmationBlockedUntil) {
    throw new Error("Confirmações temporariamente bloqueadas. Tente novamente mais tarde.");
  }

  const suppliedBytes = Buffer.from(supplied, "utf8");
  const expectedBytes = Buffer.from(expected, "utf8");
  const matches =
    suppliedBytes.length === expectedBytes.length &&
    timingSafeEqual(suppliedBytes, expectedBytes);

  if (!matches) {
    failedConfirmationAttempts += 1;
    if (failedConfirmationAttempts >= 5) {
      failedConfirmationAttempts = 0;
      confirmationBlockedUntil = Date.now() + 15 * 60 * 1000;
    }
    throw new Error("Senha de confirmação incorreta.");
  }

  failedConfirmationAttempts = 0;
  confirmationBlockedUntil = 0;
}

/** Cria uma transferência Pix real somente após validar a senha no servidor. */
export async function createAsaasPixTransfer(
  input: AsaasPixTransferInput,
): Promise<AsaasPixTransferResult> {
  verifyPixTransferPassword(input.confirmationPassword);

  if (!Number.isFinite(input.value) || input.value <= 0) {
    throw new Error("Valor de transferência inválido.");
  }
  if (!input.pixAddressKey.trim()) {
    throw new Error("Informe uma chave Pix válida.");
  }

  const body = {
    value: Number(input.value.toFixed(2)),
    pixAddressKey: input.pixAddressKey.trim(),
    pixAddressKeyType: input.pixAddressKeyType,
    ...(input.description?.trim() ? { description: input.description.trim().slice(0, 255) } : {}),
    ...(input.scheduleDate ? { scheduleDate: input.scheduleDate } : {}),
  };

  const result = await asaasRequest<AsaasPixTransferResult>("/transfers", {
    method: "POST",
    body,
  });

  if (!result?.id) {
    throw new Error("O Asaas não retornou o identificador da transferência.");
  }
  return result;
}
