import React, { useEffect, useState } from 'react';
import { getADMLogo } from './LogoConfig';
import { motion } from 'motion/react';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setTimeout(onComplete, 500); // Small delay for fade transition
          return 100;
        }
        return prev + 4;
      });
    }, 40);

    return () => clearInterval(interval);
  }, [onComplete]);

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-between p-8 z-50 overflow-hidden select-none">
      {/* Decorative Tricolor Top Accent */}
      <div className="absolute top-0 left-0 right-0 h-1.5 flex">
        <div className="w-1/3 h-full bg-orange-500" />
        <div className="w-1/3 h-full bg-white" />
        <div className="w-1/3 h-full bg-emerald-500" />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center space-y-6 max-w-md text-center">
        {/* Animated ADM Logo container */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="relative"
        >
          {getADMLogo("w-28 h-28")}
          <div className="absolute -inset-1 bg-sky-500/10 rounded-2xl blur-md -z-10 animate-pulse" />
        </motion.div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="space-y-2"
        >
          <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
            Système d'Enregistrement National
          </span>
          <h1 className="text-3xl font-black text-white tracking-tight">
            PORTAIL ADM
          </h1>
          <p className="text-sm text-slate-500">
            Action - Développement - Modeste
          </p>
        </motion.div>
      </div>

      {/* Progress & Bottom Info */}
      <div className="w-full max-w-xs space-y-4 mb-8">
        <div className="space-y-1.5">
          <div className="flex justify-between text-[10px] font-mono text-slate-400">
            <span>CHARGEMENT DU SYSTÈME...</span>
            <span>{progress}%</span>
          </div>
          <div className="w-full h-1 bg-slate-900 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-orange-500 via-white to-emerald-500 transition-all duration-75 ease-out"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <p className="text-[10px] text-center text-slate-600 font-mono">
          © {new Date().getFullYear()} Direction Nationale de l'État Civil • Certifié RBAC & AES-256
        </p>
      </div>
    </div>
  );
};
