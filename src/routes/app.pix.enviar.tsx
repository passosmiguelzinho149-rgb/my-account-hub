import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { postTx, useBalance } from "@/lib/bank";
import { favorites, parseAmount, parseBrCode } from "@/lib/pix";
import { cn } from "@/lib/utils";
import { lookupPixHolder, sendAsaasPixTransfer } from "@/lib/asaas.functions";

export const Route = createFileRoute("/app/pix/enviar")({
  head: () => ({
    meta: [
      { title: "Pagar ou enviar Pix — Conta Empresas (demo)" },
      { name: "description", content: "Envie Pix por chave ou copia e cola, com confirmação e agendamento." },
      { property: "og:title", content: "Pagar ou enviar Pix — Conta Empresas (demo)" },
      { property: "og:description", content: "Envie Pix por chave ou copia e cola, com confirmação e agendamento." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EnviarPix,
});

type Mode = "chave" | "copia";
type KeyKind = "cpf" | "cnpj" | "email" | "phone" | "evp" | "none";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const KEY_LABELS: Record<Exclude<KeyKind, "none">, string> = {
  cpf: "CPF",
  cnpj: "CNPJ",
  phone: "Celular",
  email: "E-mail",
  evp: "Aleatória",
};

function isValidCpf(value: string): boolean {
  const d = value.replace(/\D/g, "");
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const digit = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return digit(9) === Number(d[9]) && digit(10) === Number(d[10]);
}

function isValidCnpj(value: string): boolean {
  const d = value.replace(/\D/g, "");
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const digit = (len: number) => {
    const weights = len === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(d[i]) * weights[i]!;
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return digit(12) === Number(d[12]) && digit(13) === Number(d[13]);
}

function classifyKey(raw: string): KeyKind {
  const trimmed = raw.trim();
  if (!trimmed) return "none";
  if (UUID_RE.test(trimmed)) return "evp";
  if (trimmed.includes("@")) return EMAIL_RE.test(trimmed) ? "email" : "none";
  const digits = trimmed.replace(/\D/g, "");
  if (trimmed.includes("(") || trimmed.startsWith("+")) {
    return digits.length >= 10 && digits.length <= 13 ? "phone" : "none";
  }
  if (digits.length === 14) return "cnpj";
  if (digits.length === 11) return isValidCpf(digits) ? "cpf" : "phone";
  if (digits.length === 10) return "phone";
  return "none";
}

/** Aplica a máscara do tipo escolhido enquanto o usuário digita. */
function formatKey(value: string, type: KeyKind): string {
  const d = value.replace(/\D/g, "");
  if (type === "cpf") {
    return d.slice(0, 11)
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
  }
  if (type === "cnpj") {
    return d.slice(0, 14)
      .replace(/(\d{2})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1/$2")
      .replace(/(\d{4})(\d{1,2})$/, "$1-$2");
  }
  if (type === "phone") {
    const n = d.slice(0, 11);
    if (n.length <= 2) return n;
    if (n.length <= 6) return `(${n.slice(0, 2)}) ${n.slice(2)}`;
    return `(${n.slice(0, 2)}) ${n.slice(2, n.length - 4)}-${n.slice(n.length - 4)}`;
  }
  if (type === "evp") return value.trim().toLowerCase();
  return value;
}

/** Deixa a chave no formato que o Asaas espera. */
function normalizeKey(value: string, type: KeyKind): string {
  const trimmed = value.trim();
  if (type === "cpf" || type === "cnpj") return trimmed.replace(/\D/g, "");
  if (type === "phone") {
    const d = trimmed.replace(/\D/g, "");
    return d.startsWith("55") && d.length > 11 ? `+${d}` : `+55${d}`;
  }
  return trimmed.toLowerCase();
}

/** Versão mascarada para exibir na confirmação. */
function maskKey(value: string, type: KeyKind): string {
  const d = value.replace(/\D/g, "");
  if (type === "cpf") return d.length === 11 ? `***.***.***-${d.slice(-2)}` : value;
  if (type === "cnpj") return d.length === 14 ? `**.***.***/****-${d.slice(-2)}` : value;
  if (type === "phone") return d.length >= 10 ? `(${d.slice(0, 2)}) ${"*".repeat(d.length - 6)}${d.slice(-4)}` : value;
  if (type === "email") {
    const [user, domain] = value.split("@");
    if (!user || !domain) return value;
    return `${user.slice(0, 2)}***@${domain}`;
  }
  if (type === "evp") return value.length > 12 ? `${value.slice(0, 8)}-****-****-****-${value.slice(-4)}` : value;
  return value;
}

function keyError(value: string, type: KeyKind): string | null {
  const trimmed = value.trim();
  if (!trimmed) return "Informe a chave Pix de quem vai receber.";
  if (type === "cpf" && !isValidCpf(trimmed)) return "O CPF informado não é válido. Confira os números.";
  if (type === "cnpj" && !isValidCnpj(trimmed)) return "O CNPJ informado não é válido. Confira os números.";
  if (type === "phone") {
    const d = trimmed.replace(/\D/g, "");
    const local = d.startsWith("55") && d.length > 11 ? d.slice(2) : d;
    if (local.length !== 11) return "O celular precisa ter DDD e 9 dígitos.";
  }
  if (type === "email" && !EMAIL_RE.test(trimmed)) return "O e-mail informado não parece ser válido.";
  if (type === "evp" && !UUID_RE.test(trimmed)) return "A chave aleatória precisa ter o formato de UUID.";
  if (type === "none") return "Não conseguimos identificar o tipo da chave. Escolha o tipo acima.";
  return null;
}

type Lookup = {
  status: "idle" | "loading" | "found" | "error";
  forKey?: string;
  name?: string;
  bank?: string;
};

type Pending = {
  payee: { key: string; type: Exclude<KeyKind, "none">; display: string; name?: string; bank?: string };
  value: number;
};

function EnviarPix() {
  const navigate = useNavigate();
  const balance = useBalance();

  const [mode, setMode] = useState<Mode>("chave");
  const [sourceConfirmed, setSourceConfirmed] = useState(false);
  const [key, setKey] = useState("");
  const [keyType, setKeyType] = useState<KeyKind>("none");
  const [code, setCode] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [scheduledFor, setScheduledFor] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [sending, setSending] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [confirmationPassword, setConfirmationPassword] = useState("");
  const [lookup, setLookup] = useState<Lookup>({ status: "idle" });

  const kind: KeyKind = keyType !== "none" ? keyType : classifyKey(key);

  const changeKey = (raw: string) => {
    const nextType = keyType !== "none" ? keyType : classifyKey(raw);
    if (keyType === "none" && nextType !== "none") setKeyType(nextType);
    setKey(formatKey(raw, nextType));
  };

  useEffect(() => {
    const trimmed = key.trim();
    if (mode !== "chave" || kind === "none" || keyError(key, kind)) {
      setLookup({ status: "idle" });
      return;
    }
    let active = true;
    setLookup({ status: "loading", forKey: trimmed });
    const type = kind === "cpf" ? "CPF" : kind === "cnpj" ? "CNPJ" : kind === "email" ? "EMAIL" : kind === "phone" ? "PHONE" : "EVP";
    const timer = window.setTimeout(async () => {
      try {
        const holder = await lookupPixHolder({ data: { key: normalizeKey(trimmed, kind), type } });
        if (!active) return;
        if (!holder.name?.trim() || !holder.bank?.trim()) throw new Error("unconfirmed");
        setLookup({ status: "found", forKey: trimmed, name: holder.name, bank: holder.bank });
      } catch {
        if (active) setLookup({ status: "error", forKey: trimmed });
      }
    }, 900);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, kind, mode]);

  const review = () => {
    setError(null);
    let targetKey = key.trim();
    let value = parseAmount(amount);
    let targetKind: KeyKind = kind;

    if (mode === "copia") {
      const parsed = parseBrCode(code);
      if (!parsed) {
        setError("Não conseguimos ler este código Pix. Confira e cole novamente.");
        return;
      }
      targetKey = parsed.key;
      targetKind = classifyKey(parsed.key);
      if (!Number.isFinite(value) || value <= 0) value = parsed.amount;
    }

    const problem = keyError(targetKey, targetKind);
    if (problem) {
      setError(problem);
      return;
    }
    if (!Number.isFinite(value) || value <= 0) {
      setError("Informe um valor maior que zero.");
      return;
    }
    const matched = lookup.status === "found" && lookup.forKey === targetKey.trim();
    setPending({
      payee: {
        key: normalizeKey(targetKey, targetKind),
        type: targetKind as Exclude<KeyKind, "none">,
        display: targetKey,
        ...(matched && lookup.name ? { name: lookup.name } : {}),
        ...(matched && lookup.bank ? { bank: lookup.bank } : {}),
      },
      value,
    });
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
    const keyTypeApi =
      pending.payee.type === "cpf" ? "CPF" :
      pending.payee.type === "cnpj" ? "CNPJ" :
      pending.payee.type === "email" ? "EMAIL" :
      pending.payee.type === "phone" ? "PHONE" : "EVP";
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
          pixAddressKey: pending.payee.key,
          pixAddressKeyType: keyTypeApi,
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
        counterpart: `PARA: CHAVE PIX ${pending.payee.key}`,
        amount: pending.value,
        channel: "Asaas — Pix",
        status,
        ...(scheduledFor ? { scheduledFor: new Date(`${scheduledFor}T12:00:00`).toISOString() } : {}),
        ...(description.trim() ? { description: description.trim() } : {}),
        extraRows: [
          { label: "Chave Pix", value: pending.payee.key },
          { label: "Tipo de chave", value: KEY_LABELS[pending.payee.type] },
          ...(pending.payee.name ? [{ label: "Favorecido", value: pending.payee.name }] : []),
          { label: "ID da transferência Asaas", value: transfer.id },
          { label: "Status informado pelo Asaas", value: transfer.status ?? "Pendente de confirmação" },
        ],
        notify: {
          kind: "pix",
          title: scheduled ? "Pix agendado" : completed ? "Pix enviado" : "Pix solicitado",
          body: `${formatBRL(pending.value)} para a chave ${pending.payee.key}.`,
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
    const linha = (label: string, value: string) => (
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-4 py-3">
        <dt className="text-[13px] leading-snug text-[#6b6e75]">{label}</dt>
        <dd className="break-words text-right text-[13px] font-semibold leading-snug text-[#23252a]">{value}</dd>
      </div>
    );

    return (
      <>
        <SubHeader title="Confirmar Pix" variant="deep" compactActions />
        <main className="bg-[#f4f5f7] px-4 pb-10 pt-4">
          <section className="rounded-xl border border-[#dedfe3] bg-white px-4 py-5 text-center shadow-sm">
            <p className="text-[13px] font-medium text-[#5c5f66]">Você está enviando</p>
            <p className="mt-1 text-[32px] font-extrabold leading-none tabular-nums text-[#1a1c22]">{formatBRL(pending.value)}</p>
            <p className="mt-2 text-xs text-[#777980]">Confira os dados antes de confirmar</p>
          </section>

          <section className="mt-3 overflow-hidden rounded-xl border border-[#dedfe3] bg-white shadow-sm">
            <h2 className="border-b border-[#eceef2] bg-[#fafafb] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-[#4a4d54]">Dados de quem recebe</h2>
            <dl className="divide-y divide-[#f0f1f4]">
              {pending.payee.name ? linha("Nome", pending.payee.name.toUpperCase()) : null}
              {linha(KEY_LABELS[pending.payee.type], maskKey(pending.payee.display, pending.payee.type))}
              {pending.payee.bank ? linha("Instituição", pending.payee.bank) : null}
            </dl>
          </section>

          <section className="mt-3 overflow-hidden rounded-xl border border-[#dedfe3] bg-white shadow-sm">
            <h2 className="border-b border-[#eceef2] bg-[#fafafb] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-[#4a4d54]">Dados da transação</h2>
            <dl className="divide-y divide-[#f0f1f4]">
              {linha("Forma de envio", "Pix")}
              {linha("Tipo de chave", KEY_LABELS[pending.payee.type])}
              {scheduledFor
                ? linha("Agendado para", new Date(`${scheduledFor}T12:00:00`).toLocaleDateString("pt-BR"))
                : linha("Quando", "Agora")}
              {description.trim() ? linha("Descrição", description.trim()) : null}
            </dl>
          </section>

          <label className="mt-4 block">
            <span className="text-[13px] font-semibold text-[#3d4046]">Senha de confirmação</span>
            <input
              type="password"
              autoComplete="current-password"
              value={confirmationPassword}
              onChange={(e) => setConfirmationPassword(e.target.value)}
              placeholder="Digite sua senha secreta"
              className="mt-1.5 w-full rounded-lg border border-[#d5d7dd] bg-white px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-[#1B4FD8]"
            />
          </label>

          {confirmError && (
            <p role="alert" className="mt-4 rounded-lg border border-[#f0c2cc] bg-[#fdeef1] px-3 py-3 text-[13px] font-medium leading-relaxed text-[#a3123a]">
              {confirmError}
            </p>
          )}

          <button
            type="button"
            onClick={confirm}
            disabled={sending}
            className="mt-5 w-full rounded-full bg-[#1B4FD8] py-3.5 text-base font-bold text-white transition-transform active:scale-95 disabled:opacity-70"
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
            className="mt-3 w-full py-2 text-sm font-semibold text-[#1B4FD8]"
          >
            Voltar e corrigir
          </button>
        </main>
      </>
    );
  }

  const placeholder =
    kind === "cnpj" ? "00.000.000/0000-00" :
    kind === "phone" ? "(00) 90000-0000" :
    kind === "email" ? "nome@empresa.com.br" :
    kind === "evp" ? "00000000-0000-0000-0000-000000000000" :
    "CPF, CNPJ, e-mail, celular ou aleatória";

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
                mode === m ? "bg-[#1B4FD8] text-white" : "bg-secondary text-secondary-foreground",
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
            <span className="mt-4 block text-sm font-medium">Tipo de chave</span>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(Object.keys(KEY_LABELS) as Exclude<KeyKind, "none">[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setKeyType(t);
                    setKey(formatKey(key, t));
                    setError(null);
                  }}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                    kind === t ? "bg-[#1B4FD8] text-white" : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {KEY_LABELS[t]}
                </button>
              ))}
            </div>

            <label className="mt-4 block">
              <span className="text-sm font-medium">Chave Pix de quem recebe</span>
              <input
                value={key}
                onChange={(e) => changeKey(e.target.value)}
                inputMode={kind === "email" ? "email" : kind === "cpf" || kind === "cnpj" || kind === "phone" ? "numeric" : "text"}
                placeholder={placeholder}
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
                Não foi possível confirmar o titular, confira a chave.
              </p>
            )}

            <h2 className="mt-5 text-sm font-semibold">Favorecidos</h2>
            <ul className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {favorites.map((f) => (
                <li key={f.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setKey(f.key);
                      setKeyType(classifyKey(f.key));
                      setError(null);
                    }}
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
