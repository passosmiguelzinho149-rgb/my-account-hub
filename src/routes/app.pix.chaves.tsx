import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { createRandomPixKey, deletePixKey, listPixKeys } from "@/lib/asaas.functions";

export const Route = createFileRoute("/app/pix/chaves")({
  head: () => ({
    meta: [
      { title: "Minhas chaves Pix — Conta Empresas (demo)" },
      {
        name: "description",
        content: "Cadastre, consulte e exclua chaves Pix da conta empresarial.",
      },
      { property: "og:title", content: "Minhas chaves Pix — Conta Empresas (demo)" },
      { property: "og:description", content: "Cadastre, consulte e exclua chaves Pix." },
    ],
  }),
  component: ChavesPix,
});

type KeyKind = "Aleatória" | "CPF" | "CNPJ" | "E-mail" | "Celular";
const kinds: KeyKind[] = ["Aleatória", "CPF", "CNPJ", "E-mail", "Celular"];

const typeLabel: Record<string, string> = {
  EVP: "Aleatória",
  CPF: "CPF",
  CNPJ: "CNPJ",
  EMAIL: "E-mail",
  PHONE: "Celular",
};

const QUERY_KEY = ["asaas", "pix-keys"] as const;

function ChavesPix() {
  const queryClient = useQueryClient();
  const fetchKeys = useServerFn(listPixKeys);
  const createFn = useServerFn(createRandomPixKey);
  const deleteFn = useServerFn(deletePixKey);
  const [kind, setKind] = useState<KeyKind>("Aleatória");
  const [notice, setNotice] = useState<string | null>(null);

  const keys = useQuery({ queryKey: QUERY_KEY, queryFn: () => fetchKeys(), staleTime: 30_000 });

  const create = useMutation({
    mutationFn: () => createFn(),
    onSuccess: () => {
      setNotice("Chave aleatória criada no Asaas.");
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: () => setNotice("Não foi possível criar a chave no Asaas. Tente novamente."),
  });

  const remove = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => {
      setNotice("Chave excluída no Asaas.");
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
    },
    onError: () => setNotice("Não foi possível excluir a chave no Asaas. Tente novamente."),
  });

  const list = keys.data?.data ?? [];

  return (
    <>
      <SubHeader title="Minhas chaves" fallbackTo="/app/pix" compactActions />
      <main className="px-4 py-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="min-w-0 text-lg font-semibold">Chaves cadastradas</h2>
          <button
            type="button"
            onClick={() => void keys.refetch()}
            disabled={keys.isFetching}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3 py-2 text-sm font-semibold text-[#1B4FD8] disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${keys.isFetching ? "animate-spin" : ""}`} aria-hidden />
            Atualizar do Asaas
          </button>
        </div>

        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card shadow-card">
          {keys.isLoading && (
            <li className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Carregando chaves…
            </li>
          )}
          {keys.isError && (
            <li role="alert" className="p-4 text-sm text-brand-red">
              Não foi possível carregar as chaves do Asaas.
            </li>
          )}
          {list.map((k) => (
            <li key={k.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4">
              <span className="min-w-0">
                <span className="block text-sm text-muted-foreground">
                  {typeLabel[k.type] ?? k.type} · {k.status}
                </span>
                <span className="block break-all font-medium">{k.key}</span>
              </span>
              <button
                type="button"
                onClick={() => remove.mutate(k.id)}
                disabled={remove.isPending || k.canBeDeleted === false}
                aria-label={`Excluir chave ${k.key}`}
                className="shrink-0 rounded-full p-2 text-brand-red transition-colors hover:bg-secondary disabled:opacity-40"
              >
                {remove.isPending && remove.variables === k.id ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                ) : (
                  <Trash2 className="size-5" aria-hidden />
                )}
              </button>
            </li>
          ))}
          {keys.isSuccess && list.length === 0 && (
            <li className="p-4 text-sm text-muted-foreground">Nenhuma chave cadastrada no Asaas.</li>
          )}
        </ul>

        {notice && (
          <p role="status" className="mt-4 rounded-lg bg-secondary px-3 py-2 text-sm">
            {notice}
          </p>
        )}

        <h2 className="mt-6 text-lg font-semibold">Cadastrar nova chave</h2>
        <label className="mt-3 block">
          <span className="text-sm font-medium">Tipo</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as KeyKind)}
            className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
          >
            {kinds.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        {kind === "Aleatória" ? (
          <button
            type="button"
            onClick={() => create.mutate()}
            disabled={create.isPending}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#1B4FD8] py-3.5 text-base font-semibold text-white transition-transform active:scale-95 disabled:opacity-60"
          >
            {create.isPending && <Loader2 className="size-5 animate-spin" aria-hidden />}
            Gerar chave aleatória
          </button>
        ) : (
          <p className="mt-4 rounded-lg border border-border bg-card px-3 py-3 text-sm">
            Chaves do tipo {kind} precisam ser criadas no site ou app do Asaas, porque exigem
            confirmação. Depois de criar, toque em <strong>Atualizar do Asaas</strong>.
          </p>
        )}
      </main>
    </>
  );
}
