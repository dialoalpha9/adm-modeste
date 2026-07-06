import React, { useState, useEffect } from 'react';
import { Award } from 'lucide-react';

const ADMLogoComponent = ({ sizeClassName }: { sizeClassName: string }) => {
  const [customLogoUrl, setCustomLogoUrl] = useState(localStorage.getItem('adm_logo_custom_url'));

  useEffect(() => {
    const handleLogoChange = () => {
      setCustomLogoUrl(localStorage.getItem('adm_logo_custom_url'));
    };
    window.addEventListener('adm_logo_changed', handleLogoChange);
    return () => window.removeEventListener('adm_logo_changed', handleLogoChange);
  }, []);

  if (customLogoUrl && customLogoUrl.trim() !== '') {
    return (
      <div className={`${sizeClassName} flex items-center justify-center rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 shadow-md`}>
        <img 
          src={customLogoUrl} 
          alt="Logo ADM" 
          className="w-full h-full object-contain" 
          referrerPolicy="no-referrer"
        />
      </div>
    );
  }

  // Beautiful SVG representation for Agence de Développement de Modeste (ADM)
  // featuring Côte d'Ivoire national colors: Orange, White, Green in an elegant, modern shield seal.
  return (
    <div className={`relative ${sizeClassName} flex items-center justify-center bg-slate-900 rounded-2xl overflow-hidden p-1.5 border border-slate-800 shadow-lg shrink-0`}>
      {/* Background Côte d'Ivoire Tricolor vertical stripes */}
      <div className="absolute inset-0 flex opacity-20">
        <div className="w-1/3 h-full bg-[#F97316]" /> {/* Orange */}
        <div className="w-1/3 h-full bg-white" />       {/* White */}
        <div className="w-1/3 h-full bg-[#22C55E]" />   {/* Green */}
      </div>
      
      {/* Inner vector graphic */}
      <div className="relative flex flex-col items-center justify-center text-center">
        <Award className="w-5 h-5 text-orange-500 animate-pulse" />
        <span className="text-[10px] font-black tracking-widest text-white leading-none mt-0.5">ADM</span>
        <span className="text-[5px] text-emerald-400 font-extrabold uppercase tracking-tight leading-none mt-0.5">MODESTE</span>
      </div>
    </div>
  );
};

/**
 * Returns the current ADM Logo component.
 */
export const getADMLogo = (sizeClassName: string = 'w-12 h-12') => {
  return <ADMLogoComponent sizeClassName={sizeClassName} />;
};

/**
 * Update the custom ADM logo URL.
 */
export const setCustomLogoUrl = (url: string) => {
  if (url) {
    localStorage.setItem('adm_logo_custom_url', url);
  } else {
    localStorage.removeItem('adm_logo_custom_url');
  }
  // Dispatch a custom event to notify components that the logo has been changed
  window.dispatchEvent(new Event('adm_logo_changed'));
};

/**
 * Helper to get the raw custom URL
 */
export const getCustomLogoUrl = (): string => {
  return localStorage.getItem('adm_logo_custom_url') || '';
};
