import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Bell, ChevronRight, CircleHelp, Eye, EyeOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import pixMulher from "@/assets/pix-mulher-enquadrada.webp.asset.json";
import { account, formatBRL } from "@/lib/mock-data";
import { useBank, useBalance } from "@/lib/bank";
import { useSession } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { QuickAccessRail } from "@/components/app/QuickAccessRail";
import { ServiceGlyph } from "@/components/app/ServiceGlyph";

export const Route = createFileRoute("/app/")({
  head: () => ({ meta: [
    { title: "Início — Bradesco Empresas e Negócios" },
    { name: "description", content: "Saldo, resumo diário e serviços da sua conta empresarial." },
    { property: "og:title", content: "Início — Bradesco Empresas e Negócios" },
    { property: "og:description", content: "Saldo, resumo diário e serviços da sua conta empresarial." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: HomeScreen,
});

function HomeScreen() {
  const { transactions } = useBank();
  const balance = useBalance();
  const { balanceHidden, toggleBalance } = useSession();
  const [now, setNow] = useState(() => new Date());
  const [pullDistance, setPullDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const today = now.toDateString();
  const dayTx = transactions.filter((t) => t.status === "Concluído" && new Date(t.createdAt).toDateString() === today);
  const inflow = dayTx.filter((t) => t.kind === "in").reduce((sum, t) => sum + t.amount, 0);
  const outflow = dayTx.filter((t) => t.kind === "out").reduce((sum, t) => sum + t.amount, 0);
  const hiddenValue = "R$ ••••••••";

  const refreshHome = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setPullDistance(54);
    await new Promise((resolve) => window.setTimeout(resolve, 650));
    setNow(new Date());
    setRefreshing(false);
    setPullDistance(0);
  };
  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (window.scrollY <= 0 && !refreshing) touchStartY.current = event.touches[0]?.clientY ?? null;
  };
  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartY.current === null || window.scrollY > 0 || refreshing) return;
    const distance = (event.touches[0]?.clientY ?? touchStartY.current) - touchStartY.current;
    if (distance > 0) setPullDistance(Math.min(82, distance * 0.48));
  };
  const handleTouchEnd = () => {
    const shouldRefresh = pullDistance >= 52;
    touchStartY.current = null;
    if (shouldRefresh) void refreshHome();
    else setPullDistance(0);
  };

  const shortcuts = [
    { label: "Pix", to: "/app/pix", slug: "pix" },
    { label: "Transferir por Pix", to: "/app/transferencias", slug: "transferencias" },
    { label: "Ler código de barras", to: "/app/pagamentos", slug: "pagamentos" },
    { label: "Pagar QR Code", to: "/app/pix/receber", slug: "buscador" },
  ] as const;

  return (
    <div className="relative min-h-full bg-background text-foreground" onTouchStart={handleTouchStart} onTouchMove={handleTouchMove} onTouchEnd={handleTouchEnd} onTouchCancel={handleTouchEnd}>
      <div aria-live="polite" className="pointer-events-none absolute inset-x-0 top-0 z-50 flex justify-center overflow-hidden transition-[height] duration-150" style={{ height: `${pullDistance}px` }}>
        <div className="mt-2 flex h-9 items-center gap-2 rounded-full bg-card px-3 text-xs font-semibold text-primary shadow-md">
          <span className={refreshing ? "animate-spin" : ""}>↻</span>
          {refreshing ? "Atualizando..." : pullDistance >= 52 ? "Solte para atualizar" : "Puxe para atualizar"}
        </div>
      </div>

      <div className="transition-transform duration-150" style={{ transform: `translateY(${refreshing ? 54 : pullDistance}px)` }}>
        <header className="bg-primary text-primary-foreground">
          <div className="mobile-safe-top flex items-center justify-between gap-3 px-5 pb-4 pt-3">
            <div className="flex min-w-0 items-center gap-2">
              <img src="/bradesco-symbol.svg?v=white-1" alt="" aria-hidden className="h-7 w-7 shrink-0 object-contain" />
              <div className="min-w-0 leading-none">
                <span className="block truncate text-[19px] font-bold tracking-[-0.05em]">bradesco</span>
                <span className="mt-1 block truncate text-[10px] font-medium leading-none">empresas e negócios</span>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button asChild variant="ghost" size="icon" className="size-10 text-inherit hover:bg-white/10 hover:text-inherit">
                <Link to="/app/chat" aria-label="Ajuda">
                  <span className="grid size-7 place-items-center rounded-[6px] border-[1.6px] border-white/90"><CircleHelp className="size-5" strokeWidth={1.6} /></span>
                </Link>
              </Button>
              <Link to="/app/notificacoes" aria-label="Notificações" className="grid size-10 place-items-center rounded-full hover:bg-white/10">
                <Bell className="size-6" strokeWidth={1.7} />
              </Link>
            </div>
          </div>

          <div className="px-5 pb-12 pt-2">
            <h1 className="text-[22px] font-semibold leading-snug">Olá, {account.holder}</h1>
            <p className="mt-2 text-[13px] font-medium leading-snug">{account.company}</p>
            <p className="mt-1 text-[13px] font-medium leading-snug">CNPJ: {account.cnpj}</p>

            <section aria-label="Saldo da conta" className="mt-5 rounded-[20px] bg-white/[.22] px-5 py-5">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-bank-label font-medium">
                <span>Agência: <strong className="font-semibold">{account.branch}</
