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
import { Button } from "@/components/ui/button";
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

  const input = "mt-2 w-full rounded-lg border border-border bg-card px-3 py-3 text-center text-2xl tracking-[0.5em] text-card-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="fixed inset-0 h-[100dvh] overflow-hidden bg-background text-foreground">
      <section className="relative h-[54dvh] overflow-hidden bg-primary px-6 pb-24 pt-[calc(1.5rem+env(safe-area-inset-top))] text-white">
        <header className="relative flex items-center gap-2">
          <img src="/bradesco-symbol.svg" alt="" className="size-9 object-contain" />
          <div className="leading-none">
            <p className="text-[21px] font-bold tracking-[-0.05em]">bradesco</p>
            <p className="mt-1 text-[11px] font-medium">empresas e negócios</p>
          </div>
        </header>
        <h1 className="relative mt-[clamp(4.5rem,16dvh,9rem)] max-w-[270px] text-[27px] font-semibold leading-[1.15] tracking-[-0.02em]">
          Uma nova experiência para o seu negócio
        </h1>
      </section>

      <main className="absolute inset-x-0 top-[54dvh] z-10 mx-auto -translate-y-20 w-full max-w-md px-5 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {step.name === "home" && (
          <section className="rounded-xl bg-white p-5 shadow-[0_6px_24px_rgba(28,28,34,0.16)]">
            <label htmlFor="cpf" className="text-[13px] font-semibold text-muted-foreground">CPF</label>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-border px-3 py-3">
              <input id="cpf" defaultValue="•••.151.•••-••" className="min-w-0 flex-1 bg-transparent text-[17px] font-semibold outline-none" />
              <button type="button" onClick={() => setError("Conta mantida neste acesso.")} className="shrink-0 text-[13px] font-semibold text-link">Remover</button>
            </div>
            <Button type="button" onClick={startPin} className="mt-5 h-auto w-full rounded-lg bg-primary py-3.5 text-[16px] font-bold text-primary-foreground">
              Acessar com senha
            </Button>
          </section>
        )}

        {step.name === "pin" && (
          <form className="rounded-xl bg-white p-5 shadow-[0_6px_24px_rgba(28,28,34,0.16)]" onSubmit={(e) => { e.preventDefault(); submitPin(); }}>
            <div className="flex items-center justify-between"><h2 className="text-[17px] font-bold">Digite sua senha</h2><button type="button" aria-label="Fechar" onClick={() => setStep({ name: "home" })}><X className="size-5" /></button></div>
            <input type="password" aria-label="Senha" inputMode="numeric" autoFocus maxLength={6} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} className={input} />
            <button type="submit" className="mt-4 w-full rounded-lg bg-primary py-3.5 text-[16px] font-bold text-primary-foreground">Continuar</button>
          </form>
        )}

        {step.name === "code" && (
          <form className="rounded-xl bg-white p-5 shadow-[0_6px_24px_rgba(28,28,34,0.16)]" onSubmit={(e) => { e.preventDefault(); submitCode(); }}>
            <h2 className="text-[17px] font-bold">{step.purpose === "unlock" ? "Desbloquear conta" : "Chave de segurança"}</h2>
            <p className="mt-2 rounded-lg bg-secondary p-3 text-[13px]">Código de verificação: <strong>{step.code}</strong></p>
            <input inputMode="numeric" aria-label="Código" autoFocus maxLength={6} value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ""))} className={input} />
            <button type="submit" className="mt-4 w-full rounded-lg bg-primary py-3.5 text-[16px] font-bold text-primary-foreground">Confirmar</button>
          </form>
        )}

        {error && <p role="alert" className="mt-4 text-center text-[13px] font-semibold text-destructive">{error}</p>}

        {security.locked && (
          <button type="button" onClick={securityAction} className="mt-[clamp(2rem,7dvh,4rem)] flex w-full items-center justify-center gap-3 rounded-lg border border-primary bg-white py-4 font-semibold text-primary">
            {security.locked ? <LockOpen className="size-6" /> : <Lock className="size-6" />} Desbloquear conta
          </button>
        )}
      </main>
    </div>
  );
}
