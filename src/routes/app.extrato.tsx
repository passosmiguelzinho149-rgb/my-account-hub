import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, Search, Share2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useMemo, useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { useBank, useBalance, useBlocked, type Tx } from "@/lib/bank";
import { useSession } from "@/lib/session";

const PIX_VALUE = 132_500;

export const Route = createFileRoute("/app/extrato")({
  head: () => ({ meta: [{ title: "Extrato — Conta Empresas" }, { name: "description", content: "Extrato da conta empresarial." }] }),
  component: ExtratoScreen,
});

const pixEmitido: Tx = { id: "pix-emitido-outra-if-mesma-tit-20261002", category: "pix", kind: "out", status: "Concluído", title: "PIX EMITIDO OUTRA IF-MESMA TIT.", counterpart: "OUTRA IF-MESMA TIT.", amount: PIX_VALUE, createdAt: "2026-10-02T13:42:00-04:00", channel: "App Empresas", receipt: { authentication: "7F3A9C21E5B84D06A1F2C3D4E5F60718", rows: [{ label: "Data e hora", value: "02/10/2026 às 13:42:00" }, { label: "Valor", value: "R$ 132.500,00" }, { label: "Descrição", value: "PIX EMITIDO OUTRA IF-MESMA TIT." }, { label: "Origem/Destino", value: "OUTRA IF-MESMA TIT." }] } };
type Tab = "todos" | "entradas" | "saidas" | "futuros";

function ExtratoScreen() {
  const { balanceHidden, toggleBalance } = useSession();
  const { transactions } = useBank();
  const balance = useBalance();
  const blocked = useBlocked();
  const [period, setPeriod] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("todos");
  const [query, setQuery] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const allTransactions = transactions.some((t) => t.id === pixEmitido.id) ? transactions : [pixEmitido, ...transactions];
  const newestTime = Math.max(...allTransactions.map(t => new Date(t.createdAt).getTime()), Date.now());
  const items = useMemo(() => allTransactions.filter((t) => {
    const scheduled = t.status === "Agendado";
    const startOfToday = new Date().setHours(0, 0, 0, 0);
   
