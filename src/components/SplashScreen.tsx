import { useEffect, useState } from "react";

type SplashScreenProps = { onFinish: () => void };

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFade(true), 1900);
    const finishTimer = window.setTimeout(onFinish, 2400);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <main
      aria-label="Abertura do aplicativo"
      className={`fixed inset-0 z-[9999] flex min-h-[100dvh] items-center justify-center bg-white transition-opacity duration-500 ${fade ? "opacity-0" : "opacity-100"}`}
    >
      <div className="brand-logo flex w-full flex-col items-center px-6">
        <img src="/bradesco-symbol.svg" alt="" aria-hidden className="h-auto w-[min(26vw,120px)]" />
        <div className="mt-4 text-center leading-none">
          <div className="text-[clamp(2rem,6.5vw,3rem)] font-bold tracking-[-0.055em] text-primary">bradesco</div>
          <div className="mt-2 whitespace-nowrap text-[clamp(.95rem,3.2vw,1.4rem)] font-medium tracking-[-0.03em] text-brand-red">empresas e negócios</div>
        </div>
      </div>
    </main>
  );
}
