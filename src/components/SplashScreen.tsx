import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

type SplashScreenProps = {
  onFinish: () => void;
};

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fade, setFade] = useState(false);

  useEffect(() => {
    const displayTimer = window.setTimeout(() => {
      setFade(true);
      finishTimer = window.setTimeout(onFinish, 600);
    }, 2500);
    let finishTimer: number | undefined;

    return () => {
      window.clearTimeout(displayTimer);
      if (finishTimer !== undefined) window.clearTimeout(finishTimer);
    };
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-opacity duration-700 ${fade ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-col items-center animate-in fade-in zoom-in duration-1000">
        <div className="relative mb-4 h-auto w-48">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Bradesco_logo.svg/1200px-Bradesco_logo.svg.png"
            alt="Bradesco"
            className="h-auto w-full object-contain"
          />
        </div>
        <p className="text-xl font-medium tracking-tight text-[#003366] opacity-90">
          empresas e negócios
        </p>
      </div>
      <div className="absolute bottom-16 flex items-center gap-3 text-sm font-light text-gray-400">
        <Loader2 className="size-4 animate-spin text-[#B22222]" />
        <span>Acessando ambiente seguro...</span>
      </div>
    </div>
  );
}
