import type { ComponentProps, ReactNode } from "react";
import { formatBRL } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

/** Campo de formulário padrão das operações. */
export function Field({ label, className, ...props }: ComponentProps<"input"> & { label: string }) {
  return (
    <label className="mt-4 block">
      <span className="text-sm font-medium">{label}</span>
      <input
        {...props}
        className={cn(
          "mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary",
          className,
        )}
      />
    </label>
  );
}

export function SelectField({
  label,
  options,
  ...props
}: ComponentProps<"select"> & { label: string; options: readonly string[] }) {
  return (
    <label className="mt-4 block">
      <span className="text-sm font-medium">{label}</span>
      <select
        {...props}
        className="mt-1.5 w-full rounded-lg border border-border bg-card px-3 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

export function PrimaryButton({ className, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "mt-6 w-full rounded-full bg-primary py-3.5 text-base font-semibold text-primary-foreground transition-transform active:scale-95",
        className,
      )}
    />
  );
}

export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="mt-4 rounded-lg bg-secondary px-3 py-2 text-sm text-brand-red">
      {children}
    </p>
  );
}

interface ConfirmSection {
  title: string;
  rows: { label: string; value: string }[];
}

interface ConfirmProps {
  verb: string;
  amount: number;
  rows?: { label: string; value: string }[];
  sections?: ConfirmSection[];
  /** Conteúdo livre entre os cartões e o botão — ex.: senha de confirmação e erro. */
  footer?: ReactNode;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onBack: () => void;
}

/** Tela de confirmação exibida antes de concluir qualquer operação. */
export function ConfirmPanel({
  verb,
  amount,
  rows = [],
  sections,
  footer,
  confirmLabel,
  busy,
  onConfirm,
  onBack,
}: ConfirmProps) {
  const blocks: ConfirmSection[] = sections ?? [{ title: "Dados da operação", rows }];

  return (
    <main className="bg-[#f4f5f7] px-4 pb-10 pt-4">
      <section className="rounded-xl border border-[#dedfe3] bg-white px-4 py-5 text-center shadow-sm">
        <p className="text-[13px] font-medium text-[#5c5f66]">Você está enviando</p>
        <p className="mt-1 text-[32px] font-extrabold leading-none tabular-nums text-[#1a1c22]">{formatBRL(amount)}</p>
        <p className="mt-2 text-xs text-[#777980]">Confira os dados antes de confirmar</p>
      </section>

      {blocks.map((block, i) => (
        <section key={`${i}-${block.title}`} className="mt-3 overflow-hidden rounded-xl border border-[#dedfe3] bg-white shadow-sm">
          <h2 className="border-b border-[#eceef2] bg-[#fafafb] px-4 py-2.5 text-[11px] font-bold uppercase tracking-wide text-[#4a4d54]">
            {block.title}
          </h2>
          <dl className="divide-y divide-[#f0f1f4]">
            {block.rows.map((r) => (
              <div key={r.label} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 px-4 py-3">
                <dt className="text-[13px] leading-snug text-[#6b6e75]">{r.label}</dt>
                <dd className="break-words text-right text-[13px] font-semibold leading-snug text-[#23252a]">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}

      {footer}

      <button
        type="button"
        onClick={onConfirm}
        disabled={busy}
        className="mt-5 w-full rounded-full bg-[#1B4FD8] py-3.5 text-base font-bold text-white transition-transform active:scale-95 disabled:opacity-70"
      >
        {confirmLabel ?? `Confirmar ${verb}`}
      </button>
      <button type="button" onClick={onBack} className="mt-3 w-full py-2 text-sm font-semibold text-[#1B4FD8]">
        Voltar e corrigir
      </button>
    </main>
  );
}
