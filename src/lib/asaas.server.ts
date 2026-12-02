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


export interface AsaasPixHolder {
  name: string;
  bank: string;
}

/** Consulta titular e instituição diretamente no DICT por meio do Asaas. */
export async function lookupAsaasPixHolder(
  type: AsaasPixAddressKeyType,
  key: string,
): Promise<AsaasPixHolder> {
  const params = new URLSearchParams({ type, key: key.trim() });
  const result = await asaasRequest<{
    owner?: { name?: string };
    financialInstitution?: { name?: string; bank?: { name?: string } };
    bank?: { name?: string };
    ispbName?: string;
  }>(`/pix/addressKeys/external?${params.toString()}`);

  const name = result.owner?.name?.trim();
  const bank = result.financialInstitution?.bank?.name?.trim()
    || result.financialInstitution?.name?.trim()
    || result.bank?.name?.trim()
    || result.ispbName?.trim();

  // Não devolver dados parciais: a interface só pode mostrar titularidade
  // quando nome e instituição vierem confirmados pela consulta do Asaas.
  if (!name || !bank) {
    throw new Error("Não foi possível confirmar o titular, confira a chave.");
  }
  return { name, bank };
}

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
  const rawKey = input.pixAddressKey.trim();
  let normalizedKey = rawKey;
  if (input.pixAddressKeyType === "CPF" || input.pixAddressKeyType === "CNPJ") {
    normalizedKey = rawKey.replace(/\D/g, "");
    const expectedLength = input.pixAddressKeyType === "CPF" ? 11 : 14;
    if (normalizedKey.length !== expectedLength) {
      throw new Error("A chave CPF/CNPJ informada não tem o tamanho esperado.");
    }
  } else if (input.pixAddressKeyType === "PHONE") {
    normalizedKey = rawKey.replace(/\D/g, "");
    if (normalizedKey.length === 13 && normalizedKey.startsWith("55")) {
      normalizedKey = normalizedKey.slice(2);
    }
    if (normalizedKey.length !== 11) {
      throw new Error("A chave de celular deve conter DDD e 11 dígitos.");
    }
  } else if (input.pixAddressKeyType === "EMAIL") {
    if (!/^[^\s@]+@[^\s@]+\\.[^\s@]{2,}$/.test(rawKey)) {
      throw new Error("O e-mail informado não parece ser uma chave Pix válida.");
    }
  } else if (
    input.pixAddressKeyType === "EVP" &&
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawKey)
  ) {
    throw new Error("A chave aleatória Pix informada é inválida.");
  }

  const body = {
    value: Number(input.value.toFixed(2)),
    pixAddressKey: normalizedKey,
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
