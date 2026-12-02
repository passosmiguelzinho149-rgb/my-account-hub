import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileText,
  Lock,
  LockOpen,
  SlidersHorizontal,
  WalletCards,
} from "lucide-react";
import { SubHeader } from "@/components/app/SubHeader";
import { ErrorNote, Field, PrimaryButton } from "@/components/app/OpKit";
import { setCardLimit, toggleCardBlock, useBank, type Card } from "@/lib/bank";
import { account, formatBRL } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/app/cartoes")({ head: () => ({ meta: [
  { title: "Cartões — Bradesco Empresas" },
  { name: "description", content: "Consulte seus cartões, limites e faturas no aplicativo Empresas." },
  { property: "og:title", content: "Cartões — Bradesco Empresas" },
  { property: "og:description", content: "Consulte seus cartões, limites e faturas no aplicativo Empresas." },
  { property: "og:type", content: "website" },
  { name: "twitter:card", content: "summary" },
] }), component: CartoesScreen });

/** Numeração fictícia com BIN Elo; os 4 últimos batem com o cartão cadastrado. */
const demoNumbers = ["5067 3401 2233 4417", "6505 5501 8899 9082"] as const;
const holderOnCard = account.holder.replace(/ (\w)\w+/g, " $1");

function CartoesScreen() {
  const { cards } = useBank();
  const physical = cards.find((c) => c.type === "Físico") ?? cards[0];
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showData, setShowData] = useState(false);
  const [copied, setCopied] = useState(false);
  const [panel, setPanel] = useState<"none" | "limit">("none");
  const [limitInput, setLimitInput] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (!physical) return <><SubHeader title="Cartões" compactActions /><main className="p-5 text-sm text-muted-foreground">Nenhum cartão cadastrado.</main></>;

  const active = cards.find((c) => c.id === activeId) ?? physical;
  const isVirtual = active.type === "Virtual";
  const numberFor = (c: Card) => demoNumbers[Math.max(0, cards.findIndex((item) => item.id === c.id)) % demoNumbers.length] ?? demoNumbers[0];

  const saveLimit = () => {
    const value = Number(limitInput.replace(/\./g, "").replace(",", "."));
    if (!Number.isFinite(value) || value <= 0) { setError("Informe um limite válido."); return; }
    if (value > 1_000_000) { setError("O limite máximo é R$ 1.000.000,00."); return; }
    setCardLimit(physical.id, value); setLimitInput(""); setPanel("none"); setError(null);
  };

  const copyData = async () => {
    try { await navigator.clipboard.writeText(numberFor(active)); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { setCopied(false); }
  };

  const CardThumb = ({ card }: { card: Card }) => (
    <span className="relative grid h-9 w-14 shrink-0 place-items-center overflow-hidden rounded-[5px] bg-[linear-gradient(135deg,#e30d24,#cc092f_55%,#96071d)] shadow-sm">
      <span className="text-[7px] font-bold lowercase tracking-[-.04em] text-white">bradesco</span>
      {card.type === "Virtual" && <span className="absolute inset-x-0 bottom-0 bg-black/30 text-center text-[5px] font-bold tracking-wider text-white">VIRTUAL</span>}
    </span>
  );

  const CardFace = ({ card }: { card: Card }) => (
    <div className="relative isolate aspect-[1.586/1] w-full overflow-hidden rounded-[14px] bg-[linear-gradient(135deg,#e30d24_0%,#cc092f_46%,#96071d_100%)] px-4 pb-4 pt-4 text-white shadow-[0_14px_30px_rgba(110,8,24,.3)]">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(115deg,rgba(255,255,255,.26)_0%,transparent_36%,transparent_64%,rgba(0,0,0,.22)_100%)]" />
      <div aria-hidden className="pointer-events-none absolute -right-14 -top-20 -z-10 size-56 rounded-full border border-white/15" />
      <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-12 -z-10 size-52 rounded-full border border-white/10" />
      <div className="flex items-start justify-between">
        <div className="leading-none">
          <p className="text-[18px] font-bold lowercase
