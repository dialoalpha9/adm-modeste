import React, { useState } from 'react';
import { X, Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { auth } from '../firebase';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword.trim() || !confirmPassword.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, newPassword);
      } else {
        throw new Error("Aucun utilisateur connecté.");
      }
      setSuccess(true);
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue lors du changement.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative">
        {/* Ivory Coast tricolor flag accent */}
        <div className="h-1 flex">
          <div className="w-1/3 bg-orange-500" />
          <div className="w-1/3 bg-white" />
          <div className="w-1/3 bg-emerald-500" />
        </div>

        <button 
          onClick={onClose} 
          className="absolute top-4 right-4 p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X size={18} />
        </button>

        <div className="p-6">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <Lock size={18} className="text-sky-500" />
            Changer le mot de passe
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Définissez un nouveau mot de passe sécurisé pour votre session ADM
          </p>

          {error && (
            <div className="mt-4 bg-rose-950/40 border border-rose-800/60 p-3 rounded-lg flex items-start gap-2 text-rose-400 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="mt-6 text-center py-4 space-y-2">
              <div className="w-12 h-12 bg-emerald-950 text-emerald-400 rounded-full flex items-center justify-center mx-auto border border-emerald-800">
                <CheckCircle2 size={24} className="animate-bounce" />
              </div>
              <h4 className="text-emerald-400 text-sm font-bold">Mot de passe modifié !</h4>
              <p className="text-xs text-slate-500">Mise à jour effectuée dans la base Firebase</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Nouveau mot de passe</label>
                <input 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-white rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                  placeholder="Minimum 6 caractères"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">Confirmer le mot de passe</label>
                <input 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 text-white rounded-lg p-3 text-sm focus:outline-none focus:ring-1 focus:ring-sky-500"
                  placeholder="Confirmer le mot de passe"
                  required
                />
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors text-xs cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold transition-colors text-xs cursor-pointer disabled:opacity-50"
                >
                  {loading ? 'Modification...' : 'Confirmer'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
