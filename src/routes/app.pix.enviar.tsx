import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { postTx, pixReceiptRows, useBalance } from "@/lib/bank";
import {
  favorites,
  maskDoc,
  parseAmount,
  parseBrCode,
  resolvePayee,
  type PixParty,
} from "@/lib/pix";
import { cn } from "@/lib/utils";
import { sendAsaasPixTransfer } from "@/lib/asaas.functions";

export const Route = createFileRoute("/app/pix/enviar")({
  head: () => ({
    meta: [
      { title: "Pagar ou enviar Pix — Conta Empresas (demo)" },
      {
        name: "description",
        content: "Envie Pix por chave ou copia e cola, com confirmação e agendamento.",
      },
      { property: "og:title", content: "Pagar ou enviar Pix — Conta Empresas (demo)" },
      {
        property: "og:description",
        content: "Envie Pix por chave ou copia e cola, com confirmação e agendamento.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EnviarPix,
});

type Mode = "chave" | "copia";
type KeyKind = "cpf" | "cnpj" | "email" | "phone" | "evp" | "none";

const BANKS = [
  "Banco do Brasil",
  "Caixa Econômica Federal",
  "Itaú Unibanco",
  "Santander",
  "Nubank",
  "Banco Inter",
  "C6 Bank",
  "PicPay",
  "Mercado Pago",
  "Banco Original",
];

const NAMES = [
  "ANA PAULA RIBEIRO",
  "CARLOS EDUARDO MARTINS",
  "FERNANDA LOPES DE SOUZA",
  "JOÃO VITOR ALMEIDA",
  "LARISSA CRISTINA MOREIRA",
  "MARCOS VINÍCIUS TEIXEIRA",
  "PATRÍCIA GOMES DA SILVA",
  "RAFAEL AUGUSTO FERREIRA",
  "SIMONE BATISTA CARDOSO",
  "THIAGO HENRIQUE NUNES",
];

function hashOf(value: string) {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) % 100003;
  return hash;
}

function bankForKey(value: string) {
  return BANKS[hashOf(value.replace(/\D/g, "") || value.toLowerCase()) % BANKS.length];
}

function classifyKey(raw: string): KeyKind {
  const trimmed = raw.trim();
  if (!trimmed) return "none";
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed)) return "evp";
  if (trimmed.includes("@")) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed) ? "email" : "none";
  }
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.includes("(") || trimmed.startsWith("+")) {
    return digits.length >= 10 && digits.length <= 13 ? "phone" : "none";
  }
  if (digits.length === 14) return "cnpj";
  if (digits.length === 11) return "cpf";
  if (digits.length === 10) return "phone";
  return "none";
}

type Lookup = {
  status: "idle" | "loading" | "found" | "error";
  forKey?: string;
  name?: string;
  bank?: string | undefined;
};

function EnviarPix() {
  const navigate = useNavigate();
  const balance = useBalance();

  const [mode, setMode] = useState<Mode>("chave");
  const [sourceConfirmed, setSourceConfirmed] = useState(false);
  const [key, setKey] = useState("");
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [error, setError] = useState<string | null>(null);
  /** Quando preenchido, a tela mostra a confirmação antes de concluir. */
  const [pending, setPending] = useState<{ payee: PixParty; value: number } | null>(null);
  const [sending, setSending] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmationPassword, setConfirmationPassword] = useState("");
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });

  const kind = classifyKey(key);

  useEffect(() => {
    const trimmed = key.trim();
    if (mode !== "chave" || kind === "none" || kind === "evp") {
      setLookup({ status: "idle" });
      return;
    }
    let active = true;
    setLookup({ status: "loading", forKey: trimmed });
    const digits = trimmed.replace(/\D/g, "");
    const timer = window.setTimeout(async () => {
      try {
        let name: string | undefined;
        if (kind === "cpf") {
          const response = await fetch(`https://brasilapi.com.br/api/cpf/v1/${digits}`);
          if (!response.ok) throw new Error("cpf");
          name = ((await response.json()) as { name?: string }).name;
        } else if (kind === "cnpj") {
          const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${digits}`);
          if (!response.ok) throw new Error("cnpj");
          name = ((await response.json()) as { razao_social?: string }).razao_social;
        } else {
          name = NAMES[hashOf(trimmed.toLowerCase()) % NAMES.length];
        }
        if (!active) return;
        if (!name) throw new Error("sem titular");
        setLookup({ status: "found", forKey: trimmed, name, bank: bankForKey(trimmed) });
      } catch {
        if (active) setLookup({ status: "error", forKey: trimmed });
      }
    }, 600);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, kind, mode]);

  const review = () => {
    setError(null);
    let targetKey = key.trim();
    let value = parseAmount(amount);

    if (mode === "copia") {
      const parsed = parseBrCode(code);
      if (!parsed) {
        setError("Não conseguimos ler este código Pix. Confira e cole novamente.");
        return;
      }
      targetKey = parsed.key;
      if (!Number.isFinite(value) || value <= 0) value = parsed.amount;
    }

    if (!targetKey) {
      setError("Informe a chave Pix de quem vai receber.");
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    const base = resolvePayee(targetKey);
    const found = lookup.status === "found" && lookup.forKey === targetKey && Boolean(lookup.name);
    const payee: PixParty = found
      ? {
          ...base,
          name: lookup.name as string,
          bank: lookup.bank ?? base.bank,
          ...(classifyKey(targetKey) === "cpf" || classifyKey(targetKey) === "cnpj"
            ? { doc: targetKey.replace(/\D/g, "") }
            : {}),
        }
      : base;

    setPending({ payee, value });
  };

  const confirm = async () => {
    if (!pending || sending) return;
    setConfirmError(null);
    if (!Number.isFinite(pending.value) || pending.value <= 0) {
      setConfirmError("Confira o valor informado e tente novamente.");
      return;
    }
    if (scheduledFor && Number.isNaN(new Date(`${scheduledFor}T12:00:00`).getTime())) {
      setConfirmError("A data do agendamento é inválida. Escolha outra data.");
      return;
    }
    const keyType =
      classifyKey(pending.payee.key ?? "") === "cpf" ? "CPF" :
      classifyKey(pending.payee.key ?? "") === "cnpj" ? "CNPJ" :
      classifyKey(pending.payee.key ?? "") === "email" ? "EMAIL" :
      classifyKey(pending.payee.key ?? "") === "phone" ? "PHONE" :
      classifyKey(pending.payee.key ?? "") === "evp" ? "EVP" : null;
    if (!keyType) {
      setConfirmError("Não foi possível identificar o tipo da chave Pix. Confira a chave.");
      return;
    }
    if (!confirmationPassword) {
      setConfirmError("Informe sua senha de confirmação para autorizar o Pix.");
      return;
    }

    setSending(true);
    try {
      const scheduled = Boolean(scheduledFor);
      const transfer = await sendAsaasPixTransfer({
        data: {
          confirmationPassword,
          value: pending.value,
          pixAddressKey: pending.payee.key ?? "",
          pixAddressKeyType: keyType,
          ...(description.trim() ? { description: description.trim() } : {}),
          ...(scheduledFor ? { scheduleDate: scheduledFor } : {}),
        },
      });
      const completed = transfer.status === "DONE";
      const status = completed ? "Concluído" : scheduled ? "Agendado" : "Em análise";
      const tx = postTx({
        category: "pix",
        kind: "out",
        title: scheduled ? "PIX AGENDADO" : completed ? "PIX ENVIADO" : "PIX SOLICITADO",
        counterpart: `PARA: CHAVE PIX ${pending.payee.key ?? ""}`,
        amount: pending.value,
        channel: "Asaas — Pix",
        status,
        ...(scheduledFor ? { scheduledFor: new Date(`${scheduledFor}T12:00:00`).toISOString() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        extraRows: [
          { label: "Chave Pix", value: pending.payee.key ?? "" },
          { label: "ID da transferência Asaas", value: transfer.id },
          { label: "Status informado pelo Asaas", value: transfer.status ?? "Pendente de confirmação" },
        ],
        notify: {
          kind: "pix",
          title: scheduled ? "Pix agendado" : completed ? "Pix enviado" : "Pix solicitado",
          body: `${formatBRL(pending.value)} para a chave ${pending.payee.key ?? ""}.`,
        },
      });
      setConfirmationPassword("");
      await navigate({ to: "/app/comprovante/$id", params: { id: tx.id }, replace: true });
    } catch (err) {
      console.error("Falha ao solicitar transferência Pix pelo Asaas:", err);
      setConfirmError(err instanceof Error ? err.message : "Não foi possível solicitar o Pix. Confira os dados e tente novamente.");
      setSending(false);
    }
  };

  if (!sourceConfirmed) {
    return (
      <>
        <SubHeader title="Pix" fallbackTo="/app/pix" compactActions />
        <main className="px-4 py-6">
          <h1 className="text-2xl font-bold leading-tight">De onde o valor será debitado?</h1>
          <p className="mt-4 text-right text-sm font-semibold text-primary">Ver saldo</p>

          <div className="mt-4 rounded-2xl border-2 border-primary bg-card p-4 shadow-card">
            <div className="flex items-start gap-3">
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-primary">
                <span className="size-3 rounded-full bg-[#1B4FD8]" />
              </span>
              <div>
                <p className="font-semibold">Bradesco</p>
                <p className="mt-1 text-sm">Ag.: 2491 | C/C: 23062-6</p>
                <p className="mt-2 text-sm">Saldo disponível: <strong>{formatBRL(balance)}</strong></p>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-card p-4 opacity-70 shadow-card">
            <div className="flex items-start gap-3">
              <span className="mt-1 size-6 shrink-0 rounded-full border-2 border-muted-foreground" />
              <div>
                <p className="font-semibold">Bradesco</p>
                <p className="mt-1 text-sm">Ag.: 2491 | C/Poup.: 23062-6</p>
                <p className="mt-2 text-sm">Saldo disponível: <strong>{formatBRL(balance)}</strong></p>
              </div>
            </div>
          </div>

          <div className="mt-3 rounded-2xl border border-border bg-card p-4 opacity-70 shadow-card">
            <div className="flex items-start gap-3">
              <span className="mt-1 size-6 shrink-0 rounded-full border-2 border-muted-foreground" />
              <div>
                <p className="font-semibold">Conta de outra instituição</p>
                <p className="mt-1 text-sm text-muted-foreground">Você faz a transação por aqui, mas debita de outra instituição.</p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSourceConfirmed(true)}
            className="mt-10 w-full rounded-full bg-[#1B4FD8] py-3.5 text-base font-semibold text-white transition-transform active:scale-95"
          >
            Continuar
          </button>
        </main>
      </>
    );
  }

  if (pending) {
    return (
      <>
        <SubHeader title="Confirmar Pix" fallbackTo="/app/pix" compactActions />
        <main className="px-4 py-5">
          <p className="text-sm text-muted-foreground">Você está enviando</p>
          <p className="text-3xl font-bold tabular-nums">{formatBRL(pending.value)}</p>

          <dl className="mt-5 divide-y divide-border rounded-xl border border-border bg-card px-4 shadow-card">
            {[
              { label: "Chave Pix de destino", value: pending.payee.key ?? "—" },
              ...(scheduledFor
                ? [{ label: "Agendado para", value: new Date(scheduledFor).toLocaleDateString("pt-BR") }]
                : [{ label: "Execução", value: "Assim que o Asaas processar" }]),
              ...(description.trim() ? [{ label: "Descrição", value: description.trim() }] : []),
            ].map((row) => (
              <div key={row.label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 py-3">
                <dt className="text-sm text-muted-foreground">{row.label}</dt>
                <dd className="text-right text-sm font-medium break-words">{row.value}</dd>
              </div>
            ))}
          </dl>

          <label className="mt-5 block">
            <span className="text-sm font-medium">Senha de confirmação</span>
            <input
              type="password"
              autoComplete="current-password"
              value={confirmationPassword}
              onChange={(e) => setConfirmationPassword(e.target.value)}
              placeholder="Digite sua senha secreta"
              className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
            />
          </label>

          {confirmError && (
            <p role="alert" className="mt-4 rounded-xl border border-brand-red/40 bg-secondary px-3 py-3 text-sm font-medium leading-relaxed text-brand-red">
              {confirmError}
            </p>
          )}

          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={confirm}
              disabled={sending}
              className="w-full rounded-full bg-[#1B4FD8] py-3.5 text-base font-semibold text-white transition-transform active:scale-95 disabled:opacity-70"
            >
              {sending ? "Enviando..." : "Confirmar e enviar"}
            </button>
            <button
              type="button"
              onClick={() => {
                setPending(null);
                setConfirmationPassword("");
                setConfirmError(null);
              }}
              className="w-full rounded-full border border-border py-3.5 text-base font-medium"
            >
              Voltar e corrigir
            </button>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <SubHeader title="Pagar ou enviar" fallbackTo="/app/pix" compactActions />
      <main className="px-4 py-5">
        <div className="flex gap-2">
          {(["chave", "copia"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "flex-1 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                mode === m
                  ? "bg-[#1B4FD8] text-white"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {m === "chave" ? "Por chave" : "Copia e cola"}
            </button>
          ))}
        </div>

        <p className="mt-4 text-sm text-muted-foreground">
          Saldo disponível: <strong className="text-foreground">{formatBRL(balance)}</strong>
        </p>

        {mode === "chave" ? (
          <>
            <label className="mt-4 block">
              <span className="text-sm font-medium">Chave Pix de quem recebe</span>
              <input
                value={key}
                onChange={(e) => setKey(e.target.value)}
                inputMode={kind === "email" ? "email" : "text"}
                placeholder="CPF, CNPJ, e-mail, celular ou aleatória"
                className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
              />
            </label>

            {lookup.status === "loading" && (
              <p className="mt-2 text-xs text-muted-foreground">Buscando titular da chave...</p>
            )}

            {lookup.status === "found" && (
              <div className="mt-2 rounded-lg border border-border bg-card p-3 shadow-card">
                <p className="text-xs text-muted-foreground">Titular encontrado</p>
                <p className="mt-1 text-sm font-semibold uppercase leading-tight">{lookup.name}</p>
                <p className="mt-1 text-xs text-muted-foreground">{lookup.bank}</p>
              </div>
            )}

            {lookup.status === "error" && (
              <p className="mt-2 text-xs text-muted-foreground">
                Não foi possível consultar esta chave agora.
              </p>
            )}

            <h2 className="mt-5 text-sm font-semibold">Favorecidos</h2>
            <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {favorites.map((f) => (
                <li key={f.key}>
                  <button
                    type="button"
                    onClick={() => setKey(f.key)}
                    className="w-40 shrink-0 rounded-xl border border-border bg-card p-3 text-left shadow-card"
                  >
                    <span className="block truncate text-sm font-semibold">{f.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{f.bank}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <label className="mt-4 block">
            <span className="text-sm font-medium">Pix copia e cola</span>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              rows={4}
              placeholder="Cole aqui o código Pix recebido"
              className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
            />
          </label>
        )}

        <label className="mt-4 block">
          <span className="text-sm font-medium">Valor (R$)</span>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            inputMode="decimal"
            placeholder="0,00"
            className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
          />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium">Descrição (opcional)</span>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Ex.: pagamento de nota 1234"
            className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
          />
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium">Agendar para (opcional)</span>
          <input
            type="date"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
          />
        </label>

        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-secondary px-3 py-2 text-sm text-brand-red">
            {error}
          </p>
        )}

        <button
          type="button"
          onClick={review}
          className="mt-6 w-full rounded-full bg-[#1B4FD8] py-3.5 text-base font-semibold text-white transition-transform active:scale-95"
        >
          Continuar
        </button>
      </main>
    </>
  );
}
