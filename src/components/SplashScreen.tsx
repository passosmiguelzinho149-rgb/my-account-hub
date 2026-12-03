import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

type SplashScreenProps = {
  onFinish: () => void;
};

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setFade(true), 2000);
    const finishTimer = window.setTimeout(onFinish, 2500);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-white transition-opacity duration-500 ${fade ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-col items-center animate-in fade-in zoom-in duration-700">
        <div className="relative mb-6 size-32">
          <svg viewBox="0 0 100 100" className="h-full w-full" aria-hidden="true">
            <path d="M20,40 C20,10 80,10 80,40 C80,70 50,80 50,80" fill="none" stroke="url(#grad1)" strokeWidth="8" strokeLinecap="round" />
            <rect x="46" y="55" width="4" height="15" fill="#B22222" rx="2" />
            <rect x="52" y="50" width="4" height="20" fill="#003366" rx="2" />
            <defs>
              <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#B22222" />
                <stop offset="100%" stopColor="#003366" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h1 className="mb-1 text-4xl font-bold tracking-tight">
          <span className="text-[#B22222]">brade</span><span className="text-[#003366]">sco</span>
        </h1>
        <p className="text-lg font-medium tracking-wide text-gray-600">empresas e negócios</p>
      </div>
      <div className="absolute bottom-12 flex items-center gap-2 text-sm text-gray-400">
        <Loader2 className="size-4 animate-spin" />
        <span>Carregando ambiente seguro...</span>
      </div>
    </div>
  );
}
