import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Barcode, CalendarDays, Percent, ReceiptText, UtilityPole } from "lucide-react";
import { useEffect } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { postTx, sendToAnalysis, useBank, type Beneficiary } from "@/lib/bank";
export const Route = createFileRoute("/app/agendamentos")({ component: Agendamentos });

const amounts: Record<string, number> = {
  "MARIA AUXILIADORA DE OLIVEIRA": 5795202,
  "VIVIANI DE OLIVEIRA SOUZA": 4130637,
  "JOSE RAUGI NETO": 1894938,
  "KATIANE DE OLIVEIRA": 4750423,
  "JOSÉ MARIA GOMES PEIXOTO": 4130637,
  "MARIA JOSE DE OLIVEIRA": 3000000,
  "ADELSON DE OLIVEIRA": 3000000,
};
const holidays = new Set(["2026-12-25"]);

function key(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function days(count: number) {
  const out: Date[] = [];
  const d = new Date(2026, 11, 1);
  while (out.length < Math.ceil(count / 2)) {
    if (d.getDay() !== 0 && d.getDay() !== 6 && !holidays.has(key(d))) out.push(new Date(d));
    d.setDate(d.getDate() + 2);
  }
  return out;
}

function Agendamentos() {
  const navigate = useNavigate();
  const { beneficiaries, transactions } = useBank();
  const schedule = days(beneficiaries.length);
  const today = key(new Date());

  // Agendamentos que já chegaram na data saem da lista, sobem para "Em análise" e notificam.
  useEffect(() => {
    const full = days(beneficiaries.length);
    const now = key(new Date());
    beneficiaries.forEach((b, i) => {
      const d = full[Math.floor(i / 2)];
      if (!d || key(d) >= now) return;
      const scheduled = key(d);
      const amount = amounts[b.name] ?? 3000000;
      const counterpart = `PARA: ${b.name}`;
      const existing = transactions.find(
        (t) =>
          t.kind === "out" &&
          t.category === "transferencia" &&
          (t.counterpart === counterpart || t.counterpart === b.name),
      );
      if (existing) {
        if (existing.status === "Agendado" || existing.status === "Concluído") {
          sendToAnalysis(existing.id);
        }
        return;
      }
      postTx({
        category: "transferencia",
        kind: "out",
        title: "PIX ENVIADO",
        counterpart,
        amount,
        channel: "App Empresas",
        status: "Em análise",
        scheduledFor: new Date(`${scheduled}T12:00:00`).toISOString(),
        description: "Pix em análise. O valor fica bloqueado até a conclusão.",
        extraRows: [
          { label: "Favorecido", value: b.name },
          ...(b.doc && !b.doc.startsWith("000.000") ? [{ label: "CPF", value: b.doc }] : []),
          { label: "Instituição", value: b.bank },
          { label: "Agência", value: b.branch },
          { label: "Conta", value: b.account },
        ],
        pix: true,
        notify: {
          kind: "pix",
          title: "Pix",
          body: `A transação de ${formatBRL(amount)} para ${b.name} está em análise. A gente te avisa por aqui se ela foi concluída ou não.`,
        },
      });
    });
  }, [beneficiaries, transactions]);

  /** Já saiu do agendamento (em análise, concluído ou cancelado) não volta para a lista. */
  const isSettled = (b: Beneficiary) => {
    const amount = amounts[b.name] ?? 3000000;
    return transactions.some(
      (t) =>
        t.kind === "out" &&
        t.amount === amount &&
        (t.counterpart === `PARA: ${b.name}` || t.counterpart === b.name) &&
        t.status !== "Agendado",
    );
  };

  const rows = beneficiaries
    .map((b, i) => ({ b, d: schedule[Math.floor(i / 2)] }))
    .filter(
      (row): row is { b: Beneficiary; d: Date } =>
        Boolean(row.d) && key(row.d!) >= today && !isSettled(row.b),
    );

  const openReceipt = (b: Beneficiary, date: Date | undefined) => {
    if (!date) return;
    const amount = amounts[b.name] ?? 3000000;
    const scheduled = key(date);
    const counterpart = `PARA: ${b.name}`;
    const extraRows = [
      { label: "Tipo", value: "Pix agendado" },
      { label: "Favorecido", value: b.name },
      ...(b.doc && !b.doc.startsWith("000.000") ? [{ label: "CPF", value: b.doc }] : []),
      { label: "Instituição", value: b.bank },
      { label: "Agência", value: b.branch },
      { label: "Conta", value: b.account },
    ];
    let tx = transactions.find(
      (t) =>
        t.category === "transferencia" &&
        t.status === "Agendado" &&
        t.counterpart === counterpart &&
        t.amount === amount &&
        t.scheduledFor?.startsWith(scheduled) &&
        t.receipt.rows.some((r) => r.label === "Agência") &&
        Boolean(t.receipt.e2e),
    );
    if (!tx)
      tx = postTx({
        category: "transferencia",
        kind: "out",
        title: "PIX AGENDADO",
        counterpart,
        amount,
        channel: "App Empresas",
        status: "Agendado",
        scheduledFor: new Date(`${scheduled}T12:00:00`).toISOString(),
        extraRows,
        pix: true,
      });
    void navigate({ to: "/app/comprovante/$id", params: { id: tx.id } });
  };

  return (
    <>
      <SubHeader title="Agendamentos" variant="deep" compactActions>
        <div className="px-5 pb-8 pt-5">
          <h1 className="max-w-[340px] text-[27px] font-bold leading-tight text-white">
            Consulte e gerencie seus agendamentos
          </h1>
        </div>
      </SubHeader>
      <main className="mx-auto w-full max-w-[430px] bg-[#f7f7f8] px-4 pb-10 pt-7">
        <h2 className="mb-5 text-[27px] font-medium">Pagamentos</h2>
        <div className="grid grid-cols-2 gap-3">
          <button className="min-h-[150px] rounded-xl bg-white p-5 text-left shadow-card">
            <Barcode className="mb-5 size-8 text-[#283b96]" strokeWidth={1.4} />
            <span className="text-[18px] leading-snug">
              Boletos de
              <br />
              cobrança
            </span>
          </button>
          <button className="min-h-[150px] rounded-xl bg-white p-5 text-left shadow-card">
            <UtilityPole className="mb-5 size-8 text-[#283b96]" strokeWidth={1.4} />
            <span className="text-[18px] leading-snug">
              Água, luz, telefone,
              <br />
              gás e outros
            </span>
          </button>
          <button className="min-h-[150px] rounded-xl bg-white p-5 text-left shadow-card">
            <Percent className="mb-5 size-8 text-[#283b96]" strokeWidth={1.4} />
            <span className="text-[18px] leading-snug">
              Tributos via código
              <br />
              de barras
            </span>
          </button>
        </div>
        <section className="mt-8 rounded-xl bg-white p-4 shadow-card">
          <div className="flex items-center gap-3">
            <CalendarDays className="size-6 text-[#283b96]" />
            <div>
              <h3 className="font-bold">Transferências agendadas</h3>
              <p className="text-xs text-muted-foreground">Dezembro</p>
            </div>
          </div>
          {rows.length === 0 ? (
            <p className="py-6 text-sm text-muted-foreground">
              Nenhuma transferência agendada.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {rows.map(({ b, d }) => (
                <li key={b.id} className="flex items-center justify-between gap-3 py-4">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold">{b.name}</span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      {d.toLocaleDateString("pt-BR")} · Pix agendado
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="block text-sm font-bold tabular-nums">
                      {formatBRL(amounts[b.name] ?? 3000000)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openReceipt(b, d)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#315ed0]"
                    >
                      <ReceiptText className="size-3" />
                      Ver comprovante
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
