import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

type SplashScreenProps = {
  onFinish: () => void;
};

export default function SplashScreen({ onFinish }: SplashScreenProps) {
  const [fade, setFade] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);

  useEffect(() => {
    // A abertura nunca deve depender do carregamento da imagem.
    const displayTimer = window.setTimeout(() => {
      setFade(true);
      const finishTimer = window.setTimeout(onFinish, 400);
      return () => window.clearTimeout(finishTimer);
    }, 1800);

    return () => window.clearTimeout(displayTimer);
  }, [onFinish]);

  return (
    <div className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-white transition-opacity duration-500 ${fade ? "opacity-0" : "opacity-100"}`}>
      <div className="flex flex-col items-center animate-in fade-in zoom-in duration-700">
        {!logoFailed && (
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/b/b1/Bradesco_logo.svg"
            alt="Bradesco"
            onError={() => setLogoFailed(true)}
            className="mb-3 h-auto w-40 object-contain"
          />
        )}
        <p className="text-xl font-medium tracking-tight text-[#003366] opacity-90">
          empresas e negócios
        </p>
      </div>
      <div className="absolute bottom-16 flex items-center gap-3 text-sm font-light text-gray-400">
        <Loader2 className="size-4 animate-spin text-[#B22222]" />
        <span>Carregando...</span>
      </div>
    </div>
  );
}
