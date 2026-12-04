import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Trash2 } from "lucide-react";
import { useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { formatDateTime, isToday, removeTodayPix, removeTx, useBank, type Tx } from "@/lib/bank";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/pix/historico")({
  head: () => ({
    meta: [
      { title: "Histórico de Pix — Conta Empresas (demo)" },
      {
        name: "description",
        content: "Todos os Pix enviados, recebidos e agendados, com acesso ao comprovante detalhado.",
      },
      { property: "og:title", content: "Histórico de Pix — Conta Empresas (demo)" },
      { property: "og:description", content: "Pix enviados, recebidos e agendados com comprovante." },
    ],
  }),
  component: HistoricoPix,
});

const tabs = ["Todos", "Enviados", "Recebidos", "Agendados"] as const;

function HistoricoPix() {
  const { transactions } = useBank();
  const [tab, setTab] = useState<string>("Todos");
  const [query, setQuery] = useState("");
  const [flash, setFlash] = useState<string | null>(null);

  const todayPix = transactions.filter(
    (t) => t.category === "pix" && !t.reverted && isToday(t.createdAt),
  );
  const todayTotal = todayPix.reduce((sum, t) => sum + t.amount, 0);

  const list = transactions.filter((t) => {
    if (t.category !== "pix" || t.reverted) return false;
    if (tab === "Enviados" && !(t.kind === "out" && t.status === "Concluído")) return false;
    if (tab === "Recebidos" && t.kind !== "in") return false;
    if (tab === "Agendados" && t.status !== "Agendado") return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return t.counterpart.toLowerCase().includes(q) || t.title.toLowerCase().includes(q);
  });

  function excluirUm(t: Tx) {
    if (
      !window.confirm(
        `Excluir este Pix de ${formatBRL(t.amount)} do histórico e devolver o valor ao saldo?`,
      )
    )
      return;
    removeTx(t.id);
    setFlash(
      `Pix de ${formatBRL(t.amount)} excluído do histórico. Valor devolvido ao saldo — o lançamento continua no extrato.`,
    );
  }

  function excluirHoje() {
    if (todayPix.length === 0) return;
    const total = todayTotal;
    if (
      !window.confirm(
        `Excluir ${todayPix.length} Pix feitos hoje (${formatBRL(total)}) do histórico e devolver o valor ao saldo?`,
      )
    )
      return;
    const qtd = removeTodayPix();
    setFlash(
      `${qtd} Pix de hoje excluídos do histórico. ${formatBRL(total)} devolvido ao saldo — os lançamentos seguem no extrato.`,
    );
  }

  return (
    <>
      <SubHeader title="Histórico de Pix" fallbackTo="/app/pix" compactActions />
      <main className="px-4 py-5">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar por nome"
          aria-label="Buscar por nome"
          className="w-full rounded-lg border border-border px-3 py-2.5 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary"
        />

        <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {tabs.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                tab === t
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {t}
            </button>
          ))}
        </div>

        {todayPix.length > 0 && (
          <div className="mt-4 rounded-xl border border-brand-red/30 bg-secondary p-4">
            <p className="text-sm font-semibold">
              {todayPix.length} Pix feito(s) hoje — {formatBRL(todayTotal)}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Ao excluir, o valor volta para o saldo disponível. O lançamento continua no extrato.
            </p>
            <button
              type="button"
              onClick={excluirHoje}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-brand-red px-4 py-2 text-sm font-semibold text-white transition-transform active:scale-95"
            >
              <Trash2 className="size-4" aria-hidden /> Excluir Pix de hoje e devolver saldo
            </button>
          </div>
        )}

        {flash && (
          <p role="status" className="mt-3 rounded-lg bg-secondary px-3 py-2 text-sm font-medium">
            {flash}
          </p>
        )}

        <ul className="mt-4 divide-y divide-border rounded-xl border border-border bg-card shadow-card">
          {list.map((t) => (
            <li key={t.id} className="flex items-center gap-1 pr-2">
              <Link
                to="/app/comprovante/$id"
                params={{ id: t.id }}
                className="grid min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-4"
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{t.counterpart}</span>
                  <span className="block text-sm text-muted-foreground">
                    {formatDateTime(t.createdAt)}
                  </span>
                  <span className="block text-sm text-muted-foreground">{t.status}</span>
                </span>
                <span
                  className={cn(
                    "shrink-0 font-semibold tabular-nums",
                    t.kind === "in" ? "text-income" : "text-brand-red",
                  )}
                >
                  {t.kind === "in" ? "+" : "−"} {formatBRL(t.amount)}
                </span>
              </Link>
              <button
                type="button"
                onClick={() => excluirUm(t)}
                aria-label={`Excluir Pix de ${t.counterpart}`}
                className="rounded-full p-2 text-brand-red transition hover:bg-secondary"
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
              <ChevronRight className="size-5 shrink-0 text-brand-red" aria-hidden />
            </li>
          ))}
          {list.length === 0 && (
            <li className="p-6 text-center text-sm text-muted-foreground">
              Nenhum Pix para este filtro.
            </li>
          )}
        </ul>
      </main>
    </>
  );
}
