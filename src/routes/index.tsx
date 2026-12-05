import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Lock, LockOpen, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSession } from "@/lib/session";
import {
  checkPin,
  makeCode,
  registerSuccess,
  unlockAccount,
  useSecurity,
  type AccessEntry,
} from "@/lib/security";
import SplashScreen from "@/components/SplashScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Acessar conta — Bradesco Empresas e Negócios" },
      { name: "description", content: "Acesse sua conta Empresas e Negócios com senha." },
      { property: "og:title", content: "Acessar conta — Bradesco Empresas e Negócios" },
      { property: "og:description", content: "Acesse sua conta Empresas e Negócios com senha." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntryScreen,
});

function BrandSymbol({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 70 80" aria-hidden className={className} fill="none">
      <path
        d="M7 50C7 24 20 11 36 11s25 13 25 29c0 12-6 20-13 23"
        stroke="currentColor"
        strokeWidth="7.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M8 51c2 9 8 14 16 16" stroke="currentColor" strokeWidth="7.5" strokeLinecap="round" />
      <rect x="28.5" y="49" width="5" height="18" rx="2.5" fill="currentColor" />
      <rect x="35.5" y="49" width="5" height="18" rx="2.5" fill="currentColor" />
    </svg>
  );
}

function EntryScreen() {
  const [showSplash, setShowSplash] = useState(true);
  if (showSplash) return <SplashScreen onFinish={() => setShowSplash(false)} />;
  return <LoginScreen />;
}

type Step =
  | { name: "home" }
  | { name: "pin" }
  | { name: "code"; code: string; method: AccessEntry["method"]; purpose: "login" | "unlock" };

function LoginScreen() {
  const { signedIn, hydrated, signIn } = useSession();
  const security = useSecurity();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>({ name: "home" });
  const [pin, setPin] = useState("");
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hydrated && signedIn) void navigate({ to: "/app", replace: true });
  }, [hydrated, signedIn, navigate]);

  const finish = (method: AccessEntry["method"]) => {
    if (security.twoFactor && step.name !== "code") {
      setTyped("");
      setStep({ name: "code", code: makeCode(), method, purpose: "login" });
      return;
    }
    registerSuccess(method);
    signIn();
    void navigate({ to: "/app", replace: true });
  };

  const submitPin = () => {
    const result = checkPin(pin);
    setPin("");
    if (!result.ok) return setError(result.reason);
    setError(null);
    finish("Senha");
  };

  const submitCode = () => {
    if (step.name !== "code") return;
    if (typed !== step.code) return setError("Código incorreto. Confira e tente novamente.");
    setError(null);
    if (step.purpose === "unlock") {
      unlockAccount();
      setStep({ name: "home" });
      return;
    }
    registerSuccess(step.method);
    signIn();
    void navigate({ to: "/app", replace: true });
  };

  const startPin = () => {
    setError(null);
    if (security.locked) return setError("Desbloqueie a conta para entrar.");
    setStep({ name: "pin" });
  };

  const securityAction = () => {
    setTyped("");
    setError(null);
    setStep({
      name: "code",
      code: makeCode(),
      method: "Chave de segurança",
      purpose: security.locked ? "unlock" : "login",
    });
  };

  const input = "mt-2 w-full rounded-md border border-border bg-card px-3 py-3 text-center text-2xl tracking-[0.5em] text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary";
  const card = "rounded-lg bg-white p-5 text-foreground shadow-[0_10px_30px_rgba(11,16,50,.28)]";

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-brand-gradient text-white">
      <div className="brand-arc -right-56 top-[38%] h-[640px] w-[640px]" aria-hidden />
      <BrandSymbol className="brand-watermark -bottom-10 -left-16 h-64 w-52 text-white" />

      <header className="relative flex items-center gap-2 px-6 pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <BrandSymbol className="h-11 w-10 shrink-0 text-white" />
        <div className="leading-none">
          <p className="text-[21px] font-bold tracking-[-0.045em]">bradesco</p>
          <p className="mt-1 text-[11px] font-medium">empresas e negócios</p>
        </div>
      </header>

      <h1 className="relative mt-[clamp(2.5rem,9dvh,5rem)] max-w-[290px] px-6 text-[27px] font-bold leading-[1.12] tracking-[-0.02em]">
        Uma nova experiência para o seu negócio
      </h1>

      <main className="relative mt-auto w-full px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {step.name === "home" && (
          <section className={card}>
            <label htmlFor="cpf" className="text-[13px] font-semibold text-foreground">CPF</label>
            <div className="mt-2 flex items-center gap-2 border-b border-border pb-3">
              <input id="cpf" defaultValue="•••.151.•••-••" className="min-w-0 flex-1 bg-transparent text-[17px] font-semibold outline-none" />
              <button type="button" onClick={() => setError("Conta mantida neste acesso.")} className="shrink-0 text-[13px] font-semibold text-link">Remover</button>
            </div>
            <button type="button" onClick={startPin} className="mt-4 w-full rounded-md bg-[#3338cc] py-3.5 text-[16px] font-bold text-white transition-colors hover:bg-[#2b2fae]">
              Acessar conta
            </button>
          </section>
        )}

        {step.name === "pin" && (
          <form className={card} onSubmit={(e) => { e.preventDefault(); submitPin(); }}>
            <div className="flex items-center justify-between"><h2 className="text-[17px] font-bold">Digite sua senha</h2><button type="button" aria-label="Fechar" onClick={() => setStep({ name: "home" })}><X className="size-5" /></button></div>
            <input type="password" aria-label="Senha" inputMode="numeric" autoFocus maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={input} />
            <button type="submit" className="mt-4 w-full rounded-md bg-[#3338cc] py-3.5 text-[16px] font-bold text-white transition-colors hover:bg-[#2b2fae]">Continuar</button>
          </form>
        )}

        {step.name === "code" && (
          <form className={card} onSubmit={(e) => { e.preventDefault(); submitCode(); }}>
            <h2 className="text-[17px] font-bold">{step.purpose === "unlock" ? "Desbloquear conta" : "Chave de segurança"}</h2>
            <p className="mt-2 rounded-md bg-secondary p-3 text-[13px]">Código de verificação: <strong>{step.code}</strong></p>
            <input inputMode="numeric" aria-label="Código" autoFocus maxLength={6} value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} className={input} />
            <button type="submit" className="mt-4 w-full rounded-md bg-[#3338cc] py-3.5 text-[16px] font-bold text-white transition-colors hover:bg-[#2b2fae]">Confirmar</button>
          </form>
        )}

        {error && <p role="alert" className="mt-3 text-center text-[13px] font-semibold text-white drop-shadow">{error}</p>}

        <button
          type="button"
          onClick={securityAction}
          className="mt-4 flex w-full items-center justify-center gap-3 rounded-md border border-white/85 py-4 text-[15px] font-semibold text-white transition-colors hover:bg-white/10"
        >
          {security.locked ? <LockOpen className="size-5" /> : <Lock className="size-5" />}
          {security.locked ? "Desbloquear conta" : "Chave de segurança"}
        </button>
      </main>
    </div>
  );
}
