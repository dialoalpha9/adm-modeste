import React, { useState } from 'react';
import { Lock, User, KeyRound, ArrowLeft, Mail, AlertCircle, ShieldCheck, Globe, Download } from 'lucide-react';
import { getADMLogo } from './LogoConfig';
import { auth, UserRole } from '../firebase';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { motion } from 'motion/react';

interface LoginScreenProps {
  onLoginSuccess: () => void;
  onAccessPublicPortal: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess, onAccessPublicPortal }) => {
  const [view, setView] = useState<'login' | 'forgot' | 'reset-success'>('login');
  
  // Login form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Forgot password form states
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotSuccess, setForgotSuccess] = useState(false);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs obligatoires.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await signInWithEmailAndPassword(auth, email, password);
      onLoginSuccess();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue lors de l\'authentification.');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) {
      setForgotError('Veuillez saisir votre adresse email.');
      return;
    }

    setLoading(true);
    setForgotError(null);

    try {
      await sendPasswordResetEmail(auth, forgotEmail);
      setForgotSuccess(true);
      setView('reset-success');
    } catch (err: any) {
      setForgotError(err.message || 'L\'adresse email saisie n\'est pas valide.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden font-sans">
      
      {/* Abstract Background Design */}
      <div className="absolute top-0 left-0 right-0 h-[350px] bg-gradient-to-b from-sky-500/10 via-indigo-500/5 to-transparent pointer-events-none" />
      <div className="absolute -top-40 -right-40 w-80 h-80 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Flag tricolor header bar inside form */}
      <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden relative z-10">
        <div className="h-1 flex">
          <div className="w-1/3 bg-orange-500" />
          <div className="w-1/3 bg-white" />
          <div className="w-1/3 bg-emerald-500" />
        </div>

        <div className="p-8">
          {/* Logo & Header */}
          <div className="flex flex-col items-center text-center space-y-4 mb-8">
            {getADMLogo("w-20 h-20")}
            <div className="space-y-1">
              <h2 className="text-xl font-black text-white tracking-tight leading-snug">
                ADM <span className="text-orange-400 font-medium font-sans text-sm block sm:inline">(Action-Développement-Modeste)</span>
              </h2>
              <p className="text-xs font-extrabold text-emerald-400 tracking-wider uppercase font-mono bg-slate-950/65 px-3 py-1 rounded-full border border-slate-800/80 inline-block">
                "Modeste Quartier Smart"
              </p>
              <p className="text-[11px] text-slate-400 font-medium mt-1">
                Modeste – Grand-Bassam, Côte d'Ivoire
              </p>
            </div>
          </div>

          {/* VIEW: LOGIN */}
          {view === 'login' && (
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              className="space-y-6"
            >
              <div className="text-center">
                <h3 className="text-lg font-bold text-slate-200">Connexion Sécurisée</h3>
                <p className="text-xs text-slate-500">Saisissez vos identifiants pour accéder à l'application métier</p>
              </div>

              {error && (
                <div className="bg-rose-950/40 border border-rose-800/60 p-3 rounded-lg flex items-start gap-2 text-rose-400 text-xs">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Adresse Email</label>
                  <div className="flex items-center bg-slate-950 border border-slate-800 focus-within:border-sky-500 rounded-lg p-3 transition-colors">
                    <User size={16} className="text-slate-500 mr-2.5" />
                    <input 
                      type="email" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)}
                      className="bg-transparent text-slate-100 text-sm w-full focus:outline-none"
                      placeholder="nom@modeste.ci"
                      required
                    />
                  </div>
                </div>
                
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Mot de passe</label>
                    <button 
                      type="button" 
                      onClick={() => setView('forgot')}
                      className="text-xs text-sky-400 hover:text-sky-300 hover:underline"
                    >
                      Mot de passe oublié ?
                    </button>
                  </div>
                  <div className="flex items-center bg-slate-950 border border-slate-800 focus-within:border-sky-500 rounded-lg p-3 transition-colors">
                    <Lock size={16} className="text-slate-500 mr-2.5" />
                    <input 
                      type="password" 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-transparent text-slate-100 text-sm w-full focus:outline-none"
                      placeholder="••••••••"
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm shadow-md cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Connexion en cours...' : 'Se connecter au système'}
                </button>
              </form>

              <div className="border-t border-slate-800/80 mt-6 pt-6 text-center">
                <p className="text-xs text-slate-400 mb-3 font-sans">Vous êtes un résident de Modeste ?</p>
                <button 
                  type="button"
                  onClick={onAccessPublicPortal}
                  className="w-full bg-gradient-to-r from-orange-600/25 to-emerald-600/25 hover:from-orange-600/40 hover:to-emerald-600/40 border border-emerald-900/50 hover:border-emerald-500/60 text-slate-100 hover:text-white font-bold py-3 rounded-lg transition-all text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  id="btn-access-public-portal"
                >
                  <Globe size={14} className="text-emerald-400 animate-pulse" />
                  <span>Accéder au Portail Citoyen (Recensement)</span>
                </button>
              </div>

              <div className="border-t border-slate-800/80 mt-4 pt-4 text-center">
                <p className="text-[11px] text-slate-400 mb-2 font-sans">Export & Sauvegarde de l'Application</p>
                <a 
                  href="/adm-project.zip"
                  download="adm-project.zip"
                  className="w-full bg-slate-950 hover:bg-slate-900 border border-dashed border-slate-800 hover:border-sky-500/50 text-slate-300 hover:text-white font-mono py-2.5 rounded-lg transition-all text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                  id="btn-download-project-zip"
                >
                  <Download size={14} className="text-sky-400" />
                  <span>Télécharger le code source (.ZIP)</span>
                </a>
              </div>
            </motion.div>
          )}

          {/* VIEW: FORGOT PASSWORD */}
          {view === 'forgot' && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => setView('login')}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
                >
                  <ArrowLeft size={16} />
                </button>
                <div>
                  <h3 className="text-lg font-bold text-slate-200">Mot de passe oublié</h3>
                  <p className="text-xs text-slate-500">Demander un lien de réinitialisation</p>
                </div>
              </div>

              {forgotError && (
                <div className="bg-rose-950/40 border border-rose-800/60 p-3 rounded-lg flex items-start gap-2 text-rose-400 text-xs">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{forgotError}</span>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <p className="text-xs text-slate-400 leading-relaxed">
                  Entrez l'adresse email de votre compte administratif ou citoyen. Un lien de réinitialisation sécurisé de mot de passe sera généré si l'adresse est valide.
                </p>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Adresse Email</label>
                  <div className="flex items-center bg-slate-950 border border-slate-800 focus-within:border-sky-500 rounded-lg p-3 transition-colors">
                    <Mail size={16} className="text-slate-500 mr-2.5" />
                    <input 
                      type="email" 
                      value={forgotEmail} 
                      onChange={(e) => setForgotEmail(e.target.value)}
                      className="bg-transparent text-slate-100 text-sm w-full focus:outline-none"
                      placeholder="nom@modeste.ci"
                      required
                    />
                  </div>
                </div>

                <button 
                  type="submit"
                  disabled={loading}
                  className="w-full bg-sky-600 hover:bg-sky-500 text-white font-bold py-3.5 rounded-lg transition-colors flex items-center justify-center gap-2 text-sm shadow-md cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Vérification...' : 'Envoyer le lien de réinitialisation'}
                </button>
              </form>
            </motion.div>
          )}

          {/* VIEW: RESET SUCCESS */}
          {view === 'reset-success' && (
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center space-y-6"
            >
              <div className="w-16 h-16 bg-emerald-950/40 border border-emerald-800 text-emerald-400 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <ShieldCheck size={32} className="animate-bounce" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-slate-200">Email de réinitialisation envoyé</h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
                  Un lien de réinitialisation sécurisé a été généré avec succès pour <strong className="text-slate-200">{forgotEmail}</strong>. 
                </p>
              </div>

              <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl text-left text-xs space-y-2 font-mono">
                <div className="flex justify-between text-slate-500">
                  <span>STATUT:</span>
                  <span className="text-emerald-400 font-bold">SUCCÈS</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>REDIRECTION:</span>
                  <span className="text-sky-400">/auth/reset-token-sent</span>
                </div>
                <div className="text-slate-400 border-t border-slate-900 mt-2 pt-2 text-[11px] leading-relaxed">
                  Note: Vous pouvez utiliser votre mot de passe habituel pour vous reconnecter, ou le modifier une fois connecté à votre espace utilisateur.
                </div>
              </div>

              <button 
                onClick={() => {
                  setView('login');
                  setForgotSuccess(false);
                }}
                className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold py-3 rounded-lg transition-colors text-sm cursor-pointer"
              >
                Retourner à la connexion
              </button>
            </motion.div>
          )}

        </div>
      </div>

      <div className="mt-8 text-center text-[11px] text-slate-600 font-mono">
        Réseau d'Enregistrement National ADM • Cryptage TLS v1.3 • Sécurité Certifiée AES-256
      </div>
    </div>
  );
};
