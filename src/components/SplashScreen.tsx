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
      className={`fixed inset-0 z-[9999] flex min-h-[100dvh] items-center justify-center overflow-hidden bg-brand-gradient transition-opacity duration-500 ${fade ? "opacity-0" : "opacity-100"}`}
    >
      <div className="brand-arc -right-40 top-1/3 h-[560px] w-[560px]" aria-hidden />
      <img src="/bradesco-symbol-white.svg" alt="" aria-hidden className="brand-watermark -bottom-16 -left-10 h-72 w-72 object-contain" />
      <div className="brand-logo relative flex w-full flex-col items-center px-6">
        <img src="/bradesco-symbol-white.svg" alt="" aria-hidden className="h-auto w-[min(24vw,110px)]" />
        <div className="mt-4 text-center leading-none">
          <div className="text-[clamp(2rem,6.5vw,3rem)] font-bold tracking-[-0.05em] text-white">bradesco</div>
          <div className="mt-2 whitespace-nowrap text-[clamp(.95rem,3.2vw,1.4rem)] font-medium tracking-[-0.03em] text-white/90">empresas e negócios</div>
        </div>
      </div>
    </main>
  );
}
