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
      aria-label="Abertura do aplicativo demonstrativo"
      className={`fixed inset-0 z-[9999] flex min-h-[100dvh] items-center justify-center bg-white transition-opacity duration-500 ${fade ? "opacity-0" : "opacity-100"}`}
    >
      <div className="flex w-full flex-col items-center px-6">
        <svg viewBox="0 0 220 170" role="img" aria-label="Símbolo estilizado" className="mb-5 h-auto w-[min(44vw,220px)]">
          <defs>
            <linearGradient id="brand-mark" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#9D1237" />
              <stop offset="1" stopColor="#10164F" />
            </linearGradient>
          </defs>
          <path d="M42 91 C40 44 76 9 119 8 C145 7 165 18 181 36 C159 20 135 18 113 23 C78 31 58 59 60 91 C61 111 69 128 82 143 C57 129 43 112 42 91Z" fill="url(#brand-mark)" />
          <path d="M35 70 C76 47 132 45 173 64 C198 76 207 98 190 119 C178 134 158 145 137 151 C162 139 180 124 183 108 C187 87 165 73 139 68 C104 61 65 66 35 83Z" fill="#11164F" />
          <path d="M101 120 L113 111 L113 163 L101 163Z" fill="#11164F" />
          <path d="M121 109 L139 99 L139 163 L121 163Z" fill="#11164F" />
        </svg>
        <div className="text-center leading-none">
          <div className="text-[clamp(2.8rem,9vw,4.4rem)] font-medium tracking-[-0.065em]">
            <span className="text-[#A4143A]">br</span><span className="text-[#10164F]">adesco</span>
          </div>
          <div className="mt-3 whitespace-nowrap text-[clamp(1.35rem,4.7vw,2.15rem)] font-light tracking-[-0.045em]">
            <span className="text-[#A4143A]">empresas</span><span className="text-[#10164F]"> e negócios</span>
          </div>
        </div>
        <div className="mt-12 flex items-center gap-2 text-xs text-slate-400">
          <span className="size-1.5 animate-pulse rounded-full bg-[#A4143A]" />
          <span>Carregando aplicativo demonstrativo...</span>
        </div>
      </div>
    </main>
  );
}
