import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createAsaasRandomPixKey, deleteAsaasPixKey, listAsaasPixKeys } from "./asaas.server";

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
