import { createFileRoute, Link } from "@tanstack/react-router";
import { Eye, EyeOff, Search, Share2, ShieldCheck, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SubHeader } from "@/components/app/SubHeader";
import { formatBRL } from "@/lib/mock-data";
import { removeTx, useBank, useBalance, useBlocked, type Tx } from "@/lib/bank";
import { useSession } from "@/lib/session";

const PIX_VALUE = 132_500;

/** Dias que saem inteiros do extrato (o valor volta ao saldo). */
const HIDDEN_DAYS = [
  { year: 2026, month: 10, day: 13 }, // 13/11/2026
  { year: 2026, month: 11, day: 4 }, // 04/12/2026
  { year: 2026, month: 11, day: 2 }, // 02/12/2026
  { year: 2026, month: 11, day: 5 }, // 05/12/2026
];
/** Dias em que só o lançamento original de cada favorecido/valor fica. */
const DEDUPE_DAYS: DayRef[] = [];

type DayRef = { year: number; month: number; day: number };

function isOn(iso: string, ref: DayRef) {
  const d = new Date(iso);
  return d.getFullYear() === ref.year && d.getMonth() === ref.month && d.getDate() === ref.day;
}
const isHiddenDay = (iso: string) => HIDDEN_DAYS.some((ref) => isOn(iso, ref));
const isDedupeDay = (iso: string) => DEDUPE_DAYS.some((ref) => isOn(iso, ref));

/** Número de documento estável de cada lançamento, no formato do extrato. */
function docNumber(id: string) {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 8_000_000;
  return String(h + 1_000_000);
}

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

  // Remove uma única vez os lançamentos, devolvendo o valor ao saldo.
  // No dia de deduplicação fica o original (mais antigo) e saem os repetidos.
  useEffect(() => {
    const seen = new Set<string>();
    const sorted = [...transactions].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    const toRemove: string[] = [];
    for (const t of sorted) {
      const fullyHidden = isHiddenDay(t.createdAt);
      const dedupeDay = isDedupeDay(t.createdAt);
      if (!fullyHidden && !dedupeDay) continue;
      const k = `${t.counterpart}|${t.amount}`;
      const duplicate = dedupeDay && seen.has(k);
      if (dedupeDay) seen.add(k);
      if ((fullyHidden || duplicate) && !t.reverted) toRemove.push(t.id);
    }
    toRemove.forEach((id) => removeTx(id));
  }, [transactions]);

  const allTransactions = transactions.some((t) => t.id === pixEmitido.id) ? transactions : [pixEmitido, ...transactions];

  const hiddenIds = useMemo(() => {
    const ids = new Set<string>();
    const seen = new Set<string>();
    const sorted = [...allTransactions].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
    for (const t of sorted) {
      if (isHiddenDay(t.createdAt)) {
        ids.add(t.id);
        continue;
      }
      if (!isDedupeDay(t.createdAt)) continue;
      const k = `${t.counterpart}|${t.amount}`;
      if (seen.has(k)) ids.add(t.id);
      else seen.add(k);
    }
    return ids;
  }, [allTransactions]);

  const newestTime = Math.max(...allTransactions.map(t => new Date(t.createdAt).getTime()), Date.now());
  const items = useMemo(() => {
    const seen = new Set<string>();
    return allTransactions
      .filter((t) => {
        if (hiddenIds.has(t.id)) return false;
        const scheduled = t.status === "Agendado";
        const startOfToday = new Date().setHours(0, 0, 0, 0);
        const future = Boolean(t.scheduledFor) && new Date(t.scheduledFor!).getTime() > startOfToday;
        if (tab === "futuros" && !(scheduled && future)) return false;
        if (tab !== "futuros" && scheduled) return false;
        if (tab === "entradas" && t.kind !== "in") return false;
        if (tab === "saidas" && t.kind !== "out") return false;
        if (period) {
          const age = newestTime - new Date(t.createdAt).getTime();
          if (age > period * 24 * 60 * 60 * 1000) return false;
        }
        const q = query.trim().toLocaleLowerCase("pt-BR");
        if (q && !`${t.title} ${t.counterpart} ${t.amount}`.toLocaleLowerCase("pt-BR").includes(q)) return false;
        return true;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .filter((t) => {
        const k = `${t.counterpart}|${t.amount}|${new Date(t.createdAt).toDateString()}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
  }, [allTransactions, hiddenIds, newestTime, period, tab, query]);

  // Agrupa por dia, em ordem cronológica, e fecha cada dia com o saldo do dia.
  const dayGroups = useMemo(() => {
    const byDay = new Map<string, Tx[]>();
    for (const t of items) {
      const key = new Date(t.createdAt).toDateString();
      const bucket = byDay.get(key);
      if (bucket) bucket.push(t);
      else byDay.set(key, [t]);
    }
    const totalNet = items.reduce((sum, t) => sum + (t.kind === "in" ? t.amount : -t.amount), 0);
    let running = balance - totalNet;
    const oldestFirst = [...byDay.entries()].reverse().map(([key, txs]) => {
      const dayNet = txs.reduce((sum, t) => sum + (t.kind === "in" ? t.amount : -t.amount), 0);
      running += dayNet;
      txs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      return { key, txs, saldo: running };
    });
    return oldestFirst.reverse();
  }, [items, balance]);

  return <div className="min-h-full bg-[#151f70]">
    <div className="bg-[radial-gradient(circle_at_82%_15%,rgba(69,75,176,.48),transparent_35%),linear-gradient(145deg,#101a61_0%,#17247d_52%,#111958_100%)]">
      <SubHeader title="Extrato" variant="deep" compactActions><div className="px-5 pb-10 pt-4"><div className="rounded-[16px] border border-white/[.08] bg-[#29327f]/80 px-5 py-5 shadow-[0_10px_26px_rgba(5,10,55,.24)]"><div className="flex items-center justify-between gap-4"><div className="min-w-0"><p className="text-[15px] font-medium text-white/90">Saldo disponível</p><p className={`mt-1 text-[21px] font-bold tabular-nums ${balance < 0 ? "text-red-400" : "text-white"}`}>{balanceHidden ? "R$ ••••••••" : formatBRL(balance)}</p></div><button type="button" onClick={toggleBalance} aria-label={balanceHidden ? "Mostrar saldos" : "Ocultar saldos"} aria-pressed={balanceHidden} className="rounded-full p-2 text-white/90 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70">{balanceHidden ? <EyeOff className="size-5" aria-hidden/> : <Eye className="size-5" aria-hidden/>}</button></div><div className="my-4 border-t border-white/20"/><div className="flex items-end justify-between gap-3"><div><p className="text-[15px] font-medium text-white/90">Saldo bloqueado</p><p className="mt-1 text-[21px] font-bold tabular-nums text-white">{balanceHidden ? "R$ ••••••••" : formatBRL(blocked)}</p></div><Link to="/app/saldo" className="shrink-0 pb-1 text-[13px] font-semibold text-white/90 underline underline-offset-2">Ver detalhes</Link></div></div></div></SubHeader>
    </div>
    <main className="-mt-1 min-h-[70vh] rounded-t-[28px] bg-white px-4 pb-28 pt-4 shadow-[0_-7px_22px_rgba(15,20,70,.16)]">
      <div className="mx-auto mb-5 h-1 w-12 rounded-full bg-[#d7d7da]" />
      <section className="mx-auto max-w-[410px]">
        <div className="flex h-[58px] items-center rounded-[16px] border border-[#bfc1c8] bg-white pl-5 shadow-sm"><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Buscar lançamentos" placeholder="Buscar lançamentos" className="min-w-0 flex-1 bg-transparent text-[17px] outline-none placeholder:text-[#33353b]"/><button type="button" className="grid h-full w-16 place-items-center border-l border-[#d6d7db]"><Search className="size-6 text-[#4d535e]"/></button></div>
        <div className="mt-4 flex gap-2 overflow-x-auto pb-1 text-[15px] font-semibold [scrollbar-width:none]"><button onClick={()=>setFilterOpen(v=>!v)} className={`flex shrink-0 items-center gap-2 rounded-[18px] px-4 py-2 ${filterOpen?"bg-[#151f70] text-white":"bg-[#e8eefc] text-[#1b3fa8]"}`}><SlidersHorizontal className="size-4"/>Filtrar{period ? <span className="grid size-5 place-items-center rounded-full bg-[#1b3fa8] text-[11px] text-white">1</span>:null}</button>{[7,15,30,60].map(d=><button key={d} onClick={()=>setPeriod(period===d?null:d)} className={`shrink-0 rounded-[18px] px-5 py-2 ${period===d?"bg-[#1b3fa8] text-white":"bg-[#eef1f7] text-[#1b3fa8]"}`}>{d} dias</button>)}</div>
        {filterOpen && <div className="mt-3 rounded-xl border border-[#e0e2e8] bg-[#f7f8fb] p-3 text-sm text-[#555b68]"><p className="font-semibold text-[#151f70]">Filtrar período</p><p className="mt-1">Escolha 7, 15, 30 ou 60 dias. Toque novamente no período selecionado para mostrar todos.</p></div>}
        <div className="mt-5 grid grid-cols-4 border-b border-[#dedfe3] text-center text-[16px] text-[#4a4d55]">{([['todos','Todos'],['entradas','Entradas'],['saidas','Saídas'],['futuros','Futuros']] as [Tab,string][]).map(([key,label])=><button key={key} onClick={()=>setTab(key)} className={`${tab===key?"border-b-[3px] border-[#151f70] font-semibold text-[#151f70]":""} pb-3`}>{label}</button>)}</div>
      </section>
      <section className="mx-auto mt-2 max-w-[410px] divide-y divide-[#dedfe3]">{items.length===0?<div className="rounded-xl bg-[#fff8dc] px-4 py-5 text-[15px] text-[#655b38]">Não há lançamentos para este filtro.</div>:dayGroups.map(({key,txs,saldo})=><div key={key}>{txs.map((t)=><div key={t.id}>{t.id===pixEmitido.id ? <TransactionRow t={t} hidden={balanceHidden}/> : <Link to="/app/comprovante/$id" params={{id:t.id}} className="block active:bg-[#f5f5f6]"><TransactionRow t={t} hidden={balanceHidden}/></Link>}</div>)}<div className="flex items-center justify-between py-3 text-[15px]"><span className="text-[#3b3d43]">Saldo do dia</span><span className="font-semibold tabular-nums text-[#25272c]">{balanceHidden?"R$ ••••":formatBRL(saldo)}</span></div></div>)}</section>
      <section className="mx-auto mt-7 max-w-[390px]"><div className="relative overflow-hidden rounded-[22px] bg-[linear-gradient(120deg,#050817_0%,#11166d_48%,#651147_100%)] px-6 py-7 text-white shadow-[0_12px_30px_rgba(21,25,93,.22)]"><div className="absolute -right-8 -top-10 size-36 rounded-full bg-[#d51c70]/25 blur-2xl"/><div className="relative flex items-start gap-3"><ShieldCheck className="mt-1 size-7 shrink-0 text-white/90"/><div><h2 className="text-[22px] font-extrabold leading-tight">Atenção às transferências!</h2><p className="mt-3 text-[17px] font-semibold leading-snug text-white/95">Antes de transferir, confira os dados e valide o destinatário.</p></div></div></div></section>
      <button type="button" onClick={()=>window.print()} className="fixed bottom-[86px] left-1/2 z-20 flex -translate-x-1/2 items-center justify-center gap-2 rounded-[14px] bg-[#151f70] px-8 py-3.5 text-[15px] font-bold text-white shadow-lg print:hidden"><Share2 className="size-4"/> Compartilhar extrato</button>
    </main>
  </div>;
}

function TransactionRow({t,hidden}:{t:Tx;hidden:boolean}) { const date=new Date(t.createdAt); const day=date.toLocaleDateString("pt-BR",{day:"2-digit"}); const month=date.toLocaleDateString("pt-BR",{month:"short"}).replace(".","").toUpperCase(); const shortDate=date.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"}); const title=t.category==="pix"&&t.kind==="in"?"PIX RECEBIDO":t.title; return <div className="grid grid-cols-[44px_minmax(0,1fr)_auto] gap-3 py-4"><div className="pt-1 text-center"><span className="block text-[26px] font-bold leading-none text-[#25272c]">{day}</span><span className="mt-1 block text-[13px] font-semibold uppercase text-[#3b3d43]">{month}</span></div><div className="relative min-w-0 pl-4"><span className={`absolute left-0 top-2 size-2.5 rounded-full ${t.kind==="in"?"bg-[#1f7a3f]":"bg-[#c1121f]"}`}/><p className="text-[15px] font-bold uppercase leading-tight text-[#25272c]">{title}</p><p className="mt-1 text-[14px] leading-snug text-[#55585f]">{t.counterpart}</p>{t.status==="Em análise" && <p className="mt-0.5 text-[13px] font-semibold text-[#b45309]">Em análise</p>}{t.reverted && <p className="mt-0.5 text-[13px] font-semibold text-[#777980]">Excluído do histórico</p>}<p className="mt-1 text-[13px] text-[#777980]">{shortDate}</p><p className="text-[13px] text-[#777980]">Documento {docNumber(t.id)}</p></div><p className={`self-center whitespace-nowrap text-[16px] font-medium tabular-nums ${t.kind==="in"?"text-[#25272c]":"text-[#c1121f]"}`}>{hidden?"R$ ••••":`${t.kind==="in"?"":"-"}${formatBRL(t.amount)}`}</p></div>; }
