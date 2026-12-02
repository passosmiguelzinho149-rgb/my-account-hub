import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Barcode, CalendarDays, Percent, ReceiptText, UtilityPole } from "lucide-react";
import { useEffect } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { postTx, settleScheduledTx, useBank, type Beneficiary } from "@/lib/bank";
export const Route = createFileRoute("/app/agendamentos")({ component: Agendamentos });

const amounts: Record<string, number> = {
  "MARIA AUXILIADORA DE OLIVEIRA": 5795202,
  "VIVIANI DE OLIVEIRA SOUZA": 4130637,
  "JOSE RAUGI NETO": 1894938,
  "KATIANE DE OLIVEIRA": 4750423,
  "JOSÉ MARIA GOMES PEIXOTO": 4130637,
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

  // Agendamentos que já chegaram na data saem da lista e viram transferência concluída.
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
          (t.counterpart === counterpart || t.counterpart === b.name) &&
          t.amount === amount &&
          t.kind === "out",
      );
      if (existing) {
        if (existing.status === "Agendado
