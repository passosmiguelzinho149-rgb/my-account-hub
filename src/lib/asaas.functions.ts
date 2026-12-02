import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createAsaasRandomPixKey, deleteAsaasPixKey, listAsaasPixKeys, lookupAsaasPixHolder } from "./asaas.server";

/** Lista as chaves Pix da conta Asaas. */
export const listPixKeys = createServerFn({ method: "GET" }).handler(async () => listAsaasPixKeys());

/** Cria uma chave Pix aleatória (EVP). */
export const createRandomPixKey = createServerFn({ method: "POST" }).handler(async () =>
  createAsaasRandomPixKey(),
);

/** Exclui uma chave Pix pelo id. */
export const deletePixKey = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ id: z.string().min(1).max(100) }).parse(d))
  .handler(async ({ data }) => deleteAsaasPixKey(data.id));


/** Envia Pix real após conferir a senha secreta no servidor. */
export const sendAsaasPixTransfer = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      confirmationPassword: z.string().min(1).max(256),
      value: z.number().finite().positive(),
      pixAddressKey: z.string().trim().min(1).max(256),
      pixAddressKeyType: z.enum(["CPF", "CNPJ", "EMAIL", "PHONE", "EVP"]),
      description: z.string().max(255).optional(),
      scheduleDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { createAsaasPixTransfer } = await import("./asaas.server");
    // exactOptionalPropertyTypes: só incluir as chaves opcionais quando existirem.
    return createAsaasPixTransfer({
      confirmationPassword: data.confirmationPassword,
      value: data.value,
      pixAddressKey: data.pixAddressKey,
      pixAddressKeyType: data.pixAddressKeyType,
      ...(data.description !== undefined ? { description: data.description } : {}),
      ...(data.scheduleDate !== undefined ? { scheduleDate: data.scheduleDate } : {}),
    });
  });


/** Consulta no Asaas o titular e a instituição vinculados a uma chave Pix externa. */
export const lookupPixHolder = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({
    key: z.string().trim().min(1).max(256),
    type: z.enum(["CPF", "CNPJ", "EMAIL", "PHONE", "EVP"]),
  }).parse(d))
  .handler(async ({ data }) => lookupAsaasPixHolder(data.type, data.key));
