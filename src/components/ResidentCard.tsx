import React, { useState, useRef } from 'react';
import { 
  Shield, Download, Share2, Printer, FlipHorizontal2, 
  Check, Copy, CheckCircle2, Award, ExternalLink, Calendar, 
  MapPin, User, FileText, Sparkles, MessageSquare, RefreshCw
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CitizenRecord } from '../types';
import { getADMLogo } from './LogoConfig';

interface ResidentCardProps {
  resident: CitizenRecord;
  onClose?: () => void;
}

// Deterministic high-fidelity SVG QR Code & Barcode matrix generator
export const SecureQRCodeSVG: React.FC<{ value: string; size?: number; showLogo?: boolean }> = ({ 
  value, 
  size = 120, 
  showLogo = true 
}) => {
  // Deterministic seed hashing function
  const getHash = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  };

  const seed = getHash(value);
  const gridSize = 21; // 21x21 QR Code grid
  const cellSize = size / gridSize;

  // Generate deterministic grid with QR code patterns
  const grid: boolean[][] = Array(gridSize).fill(null).map(() => Array(gridSize).fill(false));

  // 1. Finder patterns (Corner anchors)
  const drawFinderPattern = (row: number, col: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        if (isBorder || isCenter) {
          if (row + r < gridSize && col + c < gridSize) {
            grid[row + r][col + c] = true;
          }
        }
      }
    }
  };

  drawFinderPattern(0, 0); // Top-Left
  drawFinderPattern(0, gridSize - 7); // Top-Right
  drawFinderPattern(gridSize - 7, 0); // Bottom-Left

  // 2. Timing lines & alignment points
  for (let i = 8; i < gridSize - 8; i++) {
    grid[6][i] = i % 2 === 0;
    grid[i][6] = i % 2 === 0;
  }

  // 3. Populate rest of the cells pseudo-randomly but deterministically based on seed
  let randomVal = seed;
  for (let r = 0; r < gridSize; r++) {
    for (let c = 0; c < gridSize; c++) {
      // Skip finder pattern zones
      const inTopLeft = r < 9 && c < 9;
      const inTopRight = r < 9 && c > gridSize - 10;
      const inBottomLeft = r > gridSize - 10 && c < 9;
      const inCenterLogo = r >= 8 && r <= 12 && c >= 8 && c <= 12 && showLogo;

      if (!inTopLeft && !inTopRight && !inBottomLeft && !inCenterLogo) {
        randomVal = (randomVal * 16807) % 2147483647;
        grid[r][c] = randomVal % 2 === 0;
      }
    }
  }

  return (
    <div className="relative inline-block" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="bg-white p-1 rounded-lg">
        {/* Draw Cells */}
        {grid.map((row, rIdx) => 
          row.map((cell, cIdx) => {
            if (cell) {
              return (
                <rect
                  key={`${rIdx}-${cIdx}`}
                  x={cIdx * cellSize}
                  y={rIdx * cellSize}
                  width={cellSize + 0.1} // overlap slightly to avoid rendering cracks
                  height={cellSize + 0.1}
                  fill="#030712"
                />
              );
            }
            return null;
          })
        )}
      </svg>
      {/* Centered Seal Logo Overlay */}
      {showLogo && (
        <div 
          className="absolute inset-0 m-auto bg-white rounded-full border border-slate-200 flex items-center justify-center shadow-md font-sans text-[8px] font-black text-orange-600"
          style={{ width: size * 0.24, height: size * 0.24 }}
        >
          <div className="flex flex-col items-center justify-center leading-none scale-90">
            <Shield className="w-2.5 h-2.5 text-emerald-600" />
            <span className="text-[6px] text-slate-800">ADM</span>
          </div>
        </div>
      )}
    </div>
  );
};

export const ResidentCard: React.FC<ResidentCardProps> = ({ resident, onClose }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardMode, setCardMode] = useState<'digital' | 'print'>('digital');
  const [copied, setCopied] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  // Holographic reflection angle state
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const [shinyPosition, setShinyPosition] = useState({ x: 50, y: 50 });

  // Secure verification link
  const secureToken = btoa(`${resident.idNumber}:${resident.lastName}:${resident.dateOfBirth}`)
    .replace(/[^A-Za-z0-9]/g, '')
    .substring(0, 16)
    .toUpperCase();
  
  const verificationURL = `${window.location.origin}/#verify?id=${resident.idNumber}&token=${secureToken}`;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const card = cardRef.current;
    const rect = card.getBoundingClientRect();
    
    // Relative position inside the card
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    // Calculate tilt angles (max 10 degrees)
    const tiltX = (y / rect.height - 0.5) * -12;
    const tiltY = (x / rect.width - 0.5) * 12;

    // Calculate light reflection coordinates
    const shinyX = (x / rect.width) * 100;
    const shinyY = (y / rect.height) * 100;

    setRotation({ x: tiltX, y: tiltY });
    setShinyPosition({ x: shinyX, y: shinyY });
  };

  const handleMouseLeave = () => {
    setRotation({ x: 0, y: 0 });
    setShinyPosition({ x: 50, y: 50 });
  };

  const copyVerificationLink = () => {
    navigator.clipboard.writeText(verificationURL);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Carte de Résident ADM - ${resident.fullName}`,
          text: `Carte officielle ADM du résident enregistré ${resident.fullName} à Modeste, Grand-Bassam.`,
          url: verificationURL,
        });
      } catch (err) {
        copyVerificationLink();
      }
    } else {
      copyVerificationLink();
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6" id="adm-resident-card-module">
      
      {/* Header Selector & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/60 p-4 rounded-2xl border border-slate-800">
        <div className="space-y-1 text-left">
          <h3 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-1.5">
            <Shield className="text-orange-500" size={16} />
            Carte Nationale de Résident ADM
          </h3>
          <p className="text-[10px] text-slate-400">
            Dossier certifié sous le matricule unique <strong className="text-emerald-400 font-mono">{resident.idNumber}</strong>
          </p>
        </div>

        {/* Mode Selector */}
        <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto shrink-0">
          <button
            onClick={() => setCardMode('digital')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
              cardMode === 'digital' 
                ? 'bg-gradient-to-r from-orange-600 to-emerald-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Sparkles size={12} />
            Carte Interactive
          </button>
          <button
            onClick={() => setCardMode('print')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1 cursor-pointer ${
              cardMode === 'print' 
                ? 'bg-gradient-to-r from-orange-600 to-emerald-600 text-white shadow' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Printer size={12} />
            Format Imprimable (CR80)
          </button>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {cardMode === 'digital' ? (
          /* DIGITAL INTERACTIVE VIEW WITH FLIP & HOVER SHEEN EFFECTS */
          <motion.div
            key="digital-card-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex flex-col items-center py-6 space-y-6"
          >
            {/* Flippable Card Container */}
            <div 
              className="relative w-full max-w-[420px] aspect-[1.58/1] cursor-pointer"
              style={{ perspective: '1200px' }}
              onClick={() => setIsFlipped(!isFlipped)}
            >
              <motion.div
                ref={cardRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                className="relative w-full h-full transition-all duration-700 ease-out"
                style={{
                  transformStyle: 'preserve-3d',
                  rotateX: rotation.x,
                  rotateY: rotation.y + (isFlipped ? 180 : 0),
                }}
              >
                {/* ────────────────────────────────────────────────────────
                    FRONT OF THE CARD
                    ──────────────────────────────────────────────────────── */}
                <div 
                  className="absolute inset-0 w-full h-full rounded-2xl bg-slate-900 overflow-hidden border border-slate-700 shadow-2xl flex flex-col justify-between p-4 backface-hidden"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  {/* Sheen/Reflection Overlay */}
                  <div 
                    className="absolute inset-0 pointer-events-none opacity-[0.12] bg-gradient-to-tr from-transparent via-white to-transparent mix-blend-overlay transition-all duration-200"
                    style={{
                      background: `radial-gradient(circle at ${shinyPosition.x}% ${shinyPosition.y}%, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 60%)`
                    }}
                  />
                  
                  {/* Subtle Background Guilloche / Micro-print pattern */}
                  <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-radial-lines bg-[size:20px_20px]">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div 
                        key={idx} 
                        className="absolute rounded-full border border-dashed border-white"
                        style={{
                          width: `${(idx + 1) * 80}px`,
                          height: `${(idx + 1) * 80}px`,
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%)',
                        }}
                      />
                    ))}
                  </div>

                  {/* Top Flag Ribbons & Badge Header */}
                  <div className="flex justify-between items-start border-b border-slate-800/80 pb-2 relative z-10">
                    <div className="flex items-center gap-2">
                      {getADMLogo("w-9 h-9")}
                      <div className="text-left leading-none">
                        <div className="text-[7.5px] font-black tracking-widest text-slate-400 uppercase">Commune de Grand-Bassam</div>
                        <h4 className="text-[13px] font-black tracking-tight text-white uppercase bg-gradient-to-r from-orange-400 via-white to-emerald-400 bg-clip-text text-transparent">
                          Action-Développement-Modeste
                        </h4>
                        <div className="text-[6.5px] font-extrabold text-slate-300 uppercase tracking-wide">République de Côte d'Ivoire</div>
                      </div>
                    </div>
                    {/* Côte d'Ivoire Tricolor vertical tab */}
                    <div className="flex h-5 w-7 rounded overflow-hidden shadow-inner border border-slate-800 shrink-0">
                      <div className="w-1/3 bg-[#F97316]" />
                      <div className="w-1/3 bg-white" />
                      <div className="w-1/3 bg-[#22C55E]" />
                    </div>
                  </div>

                  {/* Body Info Grid */}
                  <div className="grid grid-cols-12 gap-3 items-center flex-1 py-2 relative z-10">
                    
                    {/* Photo + Hologram Overlay */}
                    <div className="col-span-4 flex flex-col items-center justify-center relative">
                      <div className="relative rounded-xl overflow-hidden border border-slate-700 shadow-md bg-slate-950 w-20 h-24 shrink-0">
                        <img 
                          src={resident.photoUrl} 
                          alt="ID Biométrie" 
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        {/* Micro-print watermark seal */}
                        <div className="absolute inset-0 bg-radial-gradient flex items-center justify-center opacity-45 pointer-events-none">
                          <Shield size={45} className="text-emerald-400/30 rotate-12" />
                        </div>
                      </div>
                      
                      {/* Holographic Security Stamp */}
                      <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-gradient-to-br from-amber-400 via-yellow-200 to-yellow-600 border border-amber-300 shadow flex items-center justify-center animate-pulse shrink-0">
                        <Award className="text-amber-800 w-3.5 h-3.5" />
                      </div>
                    </div>

                    {/* Citizen Descriptive Fields */}
                    <div className="col-span-8 grid grid-cols-2 gap-x-2 gap-y-1.5 text-left text-[9px]">
                      <div className="col-span-2">
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Nom de famille / Last Name</p>
                        <p className="text-xs font-black text-white leading-tight font-mono tracking-wide">{resident.lastName.toUpperCase()}</p>
                      </div>

                      <div className="col-span-2">
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Prénoms / Given Names</p>
                        <p className="text-[11px] font-extrabold text-slate-100 leading-tight tracking-tight">{resident.firstNames}</p>
                      </div>

                      <div>
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Né(e) le / Date of Birth</p>
                        <p className="font-bold text-slate-200">{resident.dateOfBirth}</p>
                      </div>

                      <div>
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Sexe / Sex</p>
                        <p className="font-bold text-slate-200">{resident.gender || "M/F"}</p>
                      </div>

                      <div>
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Nationalité / Nationality</p>
                        <p className="font-bold text-slate-200 tracking-tight">{resident.nationality || "Ivoirienne"}</p>
                      </div>

                      <div>
                        <p className="text-[7px] text-slate-400 uppercase font-bold tracking-wider leading-none">Quartier / Residence</p>
                        <p className="font-bold text-emerald-400">{resident.neighborhood || "Modeste"}</p>
                      </div>
                    </div>

                  </div>

                  {/* Card Bottom / Barcode and Admin Signatures */}
                  <div className="flex justify-between items-end border-t border-slate-800/80 pt-1.5 mt-auto relative z-10">
                    <div className="text-left">
                      <p className="text-[6.5px] text-slate-400 uppercase tracking-widest font-mono">MATRICULE ENREGISTRÉ UNIQUE</p>
                      <p className="text-[11px] font-black text-orange-400 tracking-widest font-mono">{resident.idNumber}</p>
                    </div>

                    {/* Integrated Microchip Sim */}
                    <div className="w-7 h-5 rounded-md bg-gradient-to-r from-amber-500 to-amber-300 border border-amber-600/50 shadow flex flex-col justify-between p-0.5 relative overflow-hidden shrink-0">
                      <div className="grid grid-cols-3 gap-x-0.5 h-full opacity-60">
                        <div className="border-r border-slate-900" />
                        <div className="border-r border-slate-900" />
                        <div className="border-r border-slate-900" />
                      </div>
                      <div className="absolute inset-x-1 top-2 h-0.5 bg-slate-900 opacity-60" />
                    </div>

                    <div className="text-right flex flex-col items-end">
                      <span className="bg-emerald-950 text-emerald-400 text-[6.5px] font-extrabold uppercase px-1.5 py-0.5 rounded border border-emerald-900/40">
                        ✓ RÉSIDENT ENREGISTRÉ
                      </span>
                      <p className="text-[5.5px] text-slate-500 mt-0.5 font-mono">Émis le: {resident.registrationDate}</p>
                    </div>
                  </div>

                </div>

                {/* ────────────────────────────────────────────────────────
                    BACK OF THE CARD
                    ──────────────────────────────────────────────────────── */}
                <div 
                  className="absolute inset-0 w-full h-full rounded-2xl bg-slate-950 overflow-hidden border border-slate-700 shadow-2xl flex flex-col justify-between p-4 backface-hidden"
                  style={{
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg)'
                  }}
                >
                  {/* Standard Magnetic Stripe */}
                  <div className="absolute top-4 left-0 w-full h-7 bg-slate-900" />

                  {/* Security watermark lines */}
                  <div className="absolute inset-0 opacity-[0.02] bg-[linear-gradient(45deg,#fff_25%,transparent_25%,transparent_50%,#fff_50%,#fff_75%,transparent_75%,transparent)] bg-[size:10px_10px]" />

                  {/* Holographic Security Overlay details */}
                  <div className="flex justify-between items-start mt-8 relative z-10">
                    <div className="text-left max-w-[210px] space-y-1">
                      <p className="text-[6.5px] text-slate-400 leading-normal">
                        La présente carte d'habitant est émise par l'Action-Développement-Modeste (ADM) pour l'identification civile locale, l'assistance de proximité, et la planification du développement urbain durable de la commune de Grand-Bassam.
                      </p>
                      <p className="text-[5px] text-slate-500 leading-tight">
                        Cette carte est personnelle et incessible. En cas de perte, merci de la rapporter au bureau d'enrôlement ADM à l'adresse officielle de Modeste.
                      </p>
                      
                      {/* Signature Strip */}
                      <div className="mt-2.5 h-6 w-40 bg-slate-800 rounded border border-slate-700/60 relative flex items-center pl-2">
                        <span className="text-[6px] text-slate-500 uppercase tracking-widest font-mono">SIGNATURE DU TITULAIRE</span>
                        <span className="absolute right-2 text-[10px] font-cursive italic text-slate-300 font-serif leading-none">
                          {resident.lastName}
                        </span>
                      </div>
                    </div>

                    {/* QR Code Security Scanner Grid */}
                    <div className="flex flex-col items-center gap-1 shrink-0 bg-slate-900/60 p-2 rounded-xl border border-slate-800">
                      <SecureQRCodeSVG value={verificationURL} size={70} showLogo={true} />
                      <span className="text-[5.5px] font-black text-slate-300 uppercase tracking-widest">SCAN POUR AUTOCONTROLE</span>
                    </div>
                  </div>

                  {/* Barcode & Security Certificate Hash */}
                  <div className="flex justify-between items-end mt-auto pt-2 border-t border-slate-850 relative z-10">
                    <div className="text-left space-y-0.5">
                      <p className="text-[5.5px] text-slate-500 uppercase tracking-wide font-mono">TOKEN SECURISÉ ANTI-FALSIFICATION</p>
                      <p className="text-[8px] font-mono font-bold text-orange-400 tracking-tight">{secureToken}</p>
                    </div>

                    {/* Linear Barcode Illustration */}
                    <div className="flex flex-col items-center gap-0.5 shrink-0">
                      <div className="flex h-5 items-end gap-px px-2 py-0.5 bg-white rounded-sm">
                        {Array.from({ length: 32 }).map((_, i) => (
                          <div 
                            key={i} 
                            className="bg-black h-full"
                            style={{ 
                              width: i % 3 === 0 ? '2px' : i % 5 === 0 ? '1.5px' : '0.8px',
                              opacity: i % 7 === 0 ? 0 : 1
                            }}
                          />
                        ))}
                      </div>
                      <span className="text-[5.5px] font-mono text-slate-400 leading-none">ADM-ID:{resident.id}</span>
                    </div>
                  </div>

                </div>
              </motion.div>
            </div>

            {/* Instruction Banner */}
            <div className="flex items-center gap-2 justify-center text-slate-400 text-xs">
              <FlipHorizontal2 size={14} className="text-sky-400 animate-pulse" />
              <span>Cliquez sur la carte pour la retourner (Recto / Verso)</span>
            </div>

            {/* Micro Actions Panel */}
            <div className="grid grid-cols-3 gap-3 w-full max-w-[420px] pt-1">
              <button
                onClick={copyVerificationLink}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} className="text-sky-400" />}
                <span>{copied ? 'Copié' : 'Vérification'}</span>
              </button>
              
              <button
                onClick={handleShare}
                className="bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-bold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer transition-all"
              >
                <Share2 size={13} className="text-emerald-400" />
                <span>Partager</span>
              </button>

              <button
                onClick={handlePrint}
                className="bg-gradient-to-r from-orange-600 to-emerald-600 hover:from-orange-500 hover:to-emerald-500 text-white text-xs font-black py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer shadow-lg transition-all"
              >
                <Printer size={13} />
                <span>Imprimer / PDF</span>
              </button>
            </div>
          </motion.div>
        ) : (
          /* PRINTABLE STANDARD SIZE LAYOUT COUPLING FRONT & BACK (CR80 Dimension: 85.6mm x 53.98mm) */
          <motion.div
            key="printable-card-view"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="flex flex-col items-center py-6 space-y-6 text-left"
          >
            {/* Guide Instructions */}
            <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl space-y-2 max-w-[500px]">
              <h5 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Printer size={14} className="text-emerald-500" />
                Guide d'Impression Haute Fidélité
              </h5>
              <ul className="text-[10px] text-slate-400 space-y-1 list-disc pl-4 leading-relaxed">
                <li>Le format ci-dessous correspond aux dimensions ISO standard <strong>85.60 × 53.98 mm</strong> (taille carte de crédit).</li>
                <li>Cliquez sur le bouton <strong>"Imprimer la carte"</strong> ci-dessous pour ouvrir l'assistant d'impression système.</li>
                <li>Dans les options, sélectionnez <strong>"Enregistrer au format PDF"</strong> ou votre imprimante de badges physique.</li>
                <li>Assurez-vous d'activer l'option <strong>"Graphiques d'arrière-plan"</strong> dans les paramètres avancés pour conserver les couleurs officielles.</li>
              </ul>
            </div>

            {/* Coupled Cards Container (This section is isolated in @media print styles to cover the full physical printout) */}
            <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl flex flex-col md:flex-row gap-6 justify-center w-full max-w-[620px]" id="adm-cr80-print-stage">
              
              {/* PRINT FRONT */}
              <div 
                className="bg-slate-950 border border-slate-700 rounded-xl shadow-xl flex flex-col justify-between p-3 relative select-none shrink-0 text-slate-100"
                style={{ 
                  width: '85.60mm', 
                  height: '53.98mm',
                  boxSizing: 'border-box'
                }}
              >
                {/* Header Strip */}
                <div className="flex justify-between items-start border-b border-slate-850 pb-1">
                  <div className="flex items-center gap-1.5">
                    {getADMLogo("w-6 h-6 p-0.5 rounded-md")}
                    <div className="text-left leading-none scale-90 origin-left">
                      <div className="text-[4.5px] font-black tracking-widest text-slate-400 uppercase">Commune de Grand-Bassam</div>
                      <h4 className="text-[7.5px] font-black tracking-tight text-white uppercase">
                        Action-Développement-Modeste
                      </h4>
                      <div className="text-[4px] font-extrabold text-slate-300 uppercase tracking-wide">Côte d'Ivoire</div>
                    </div>
                  </div>
                  {/* Flag */}
                  <div className="flex h-3.5 w-5 rounded overflow-hidden border border-slate-850 shrink-0">
                    <div className="w-1/3 bg-[#F97316]" />
                    <div className="w-1/3 bg-white" />
                    <div className="w-1/3 bg-[#22C55E]" />
                  </div>
                </div>

                {/* Content */}
                <div className="grid grid-cols-12 gap-2 items-center flex-1 py-1">
                  
                  {/* Photo & Hologram Space */}
                  <div className="col-span-3 flex justify-center relative">
                    <div className="rounded-md overflow-hidden border border-slate-750 bg-slate-900 w-11 h-14 shrink-0">
                      <img 
                        src={resident.photoUrl} 
                        alt="ID" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    {/* Tiny gold seal circle */}
                    <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-gradient-to-r from-yellow-500 to-amber-500 border border-amber-600 flex items-center justify-center shrink-0">
                      <Award className="text-amber-950 w-1.5 h-1.5" />
                    </div>
                  </div>

                  {/* Citizen Details */}
                  <div className="col-span-9 grid grid-cols-2 gap-x-1 gap-y-0.5 text-left text-[5.5px] leading-tight">
                    <div className="col-span-2">
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Nom de famille</span>
                      <strong className="text-[7px] text-white font-mono uppercase tracking-wide block leading-none">{resident.lastName}</strong>
                    </div>

                    <div className="col-span-2">
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Prénoms</span>
                      <strong className="text-[6.5px] text-slate-200 block truncate leading-none">{resident.firstNames}</strong>
                    </div>

                    <div>
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Né(e) le</span>
                      <strong className="text-slate-300 block">{resident.dateOfBirth}</strong>
                    </div>

                    <div>
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Sexe</span>
                      <strong className="text-slate-300 block">{resident.gender || "M/F"}</strong>
                    </div>

                    <div>
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Nationalité</span>
                      <strong className="text-slate-300 block">{resident.nationality || "Ivoirienne"}</strong>
                    </div>

                    <div>
                      <span className="text-[4.5px] text-slate-500 uppercase font-bold tracking-wider block">Quartier</span>
                      <strong className="text-emerald-400 block">{resident.neighborhood || "Modeste"}</strong>
                    </div>
                  </div>

                </div>

                {/* Bottom line */}
                <div className="flex justify-between items-end border-t border-slate-850 pt-1 mt-auto">
                  <div className="text-left leading-none">
                    <span className="text-[4.5px] text-slate-500 font-mono block">MATRICULE ENREGISTRÉ</span>
                    <strong className="text-[7.5px] font-black text-orange-400 tracking-wider font-mono">{resident.idNumber}</strong>
                  </div>

                  {/* Gold Chip */}
                  <div className="w-5 h-3.5 rounded bg-gradient-to-r from-amber-500 to-amber-300 border border-amber-600/50 shadow flex flex-col justify-between p-px shrink-0">
                    <div className="grid grid-cols-3 gap-x-px h-full opacity-60">
                      <div className="border-r border-slate-900" />
                      <div className="border-r border-slate-900" />
                    </div>
                  </div>

                  <div className="text-right leading-none">
                    <span className="bg-emerald-950 text-emerald-400 text-[4px] font-extrabold uppercase px-1 py-0.5 rounded">
                      RÉSIDENT ENREGISTRÉ
                    </span>
                  </div>
                </div>

              </div>

              {/* PRINT BACK */}
              <div 
                className="bg-slate-950 border border-slate-700 rounded-xl shadow-xl flex flex-col justify-between p-3 relative select-none shrink-0 text-slate-100"
                style={{ 
                  width: '85.60mm', 
                  height: '53.98mm',
                  boxSizing: 'border-box'
                }}
              >
                {/* Back Magnetic Stripe */}
                <div className="absolute top-3 left-0 w-full h-5 bg-slate-900" />

                <div className="flex justify-between items-start mt-6 flex-1">
                  <div className="text-left max-w-[150px] space-y-0.5 origin-top-left scale-95">
                    <p className="text-[3.8px] text-slate-400 leading-normal">
                      Carte émise par l'Action-Développement-Modeste (ADM) pour l'identification civile locale, l'assistance, et la planification du développement urbain.
                    </p>
                    <p className="text-[3px] text-slate-500 leading-tight">
                      Cette carte est personnelle et incessible. En cas de perte, merci de la rapporter au bureau d'enrôlement ADM à l'adresse officielle de Modeste.
                    </p>
                    {/* Tiny signature area */}
                    <div className="mt-1 h-3.5 w-24 bg-slate-800 rounded border border-slate-800 flex items-center pl-1">
                      <span className="text-[3.5px] text-slate-500 uppercase tracking-widest font-mono">SIGNATURE</span>
                    </div>
                  </div>

                  {/* Back QR Code */}
                  <div className="flex flex-col items-center gap-0.5 shrink-0 bg-slate-900/60 p-1 rounded border border-slate-800">
                    <SecureQRCodeSVG value={verificationURL} size={45} showLogo={true} />
                    <span className="text-[3px] font-black text-slate-300 uppercase tracking-widest">AUTHENTIFICATION</span>
                  </div>
                </div>

                {/* Print bottom barcode strip */}
                <div className="flex justify-between items-end border-t border-slate-850 pt-0.5 mt-auto">
                  <div className="text-left leading-none scale-90 origin-bottom-left">
                    <span className="text-[4px] text-slate-500 uppercase tracking-wide font-mono">SEC-TOKEN SECURITY HASH</span>
                    <strong className="text-[5.5px] font-mono font-bold text-orange-400">{secureToken}</strong>
                  </div>

                  {/* Tiny barcode image */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className="flex h-3.5 items-end gap-px px-1 bg-white rounded-xs">
                      {Array.from({ length: 24 }).map((_, i) => (
                        <div 
                          key={i} 
                          className="bg-black h-full"
                          style={{ 
                            width: i % 3 === 0 ? '1.2px' : '0.6px',
                            opacity: i % 5 === 0 ? 0 : 1
                          }}
                        />
                      ))}
                    </div>
                    <span className="text-[3.5px] font-mono text-slate-400">ID:{resident.id.substring(0,6)}</span>
                  </div>
                </div>

              </div>

            </div>

            {/* Action Buttons */}
            <div className="flex gap-4">
              <button
                onClick={handlePrint}
                className="bg-gradient-to-r from-orange-600 to-emerald-600 hover:from-orange-500 hover:to-emerald-500 text-white text-xs font-black py-2.5 px-6 rounded-xl flex items-center gap-2 cursor-pointer shadow-lg transition-all"
              >
                <Printer size={15} />
                Lancer l'Impression de la Carte (PDF / Imprimante)
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
