import React, { useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from '../firebase';
import { Upload, AlertCircle, Check } from 'lucide-react';

export const IdentitySettings: React.FC = () => {
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage(null);

    try {
      const storageRef = ref(storage, 'logos/adm-logo.png');
      await uploadBytes(storageRef, file);
      const downloadURL = await getDownloadURL(storageRef);

      // Save URL to Firestore
      await setDoc(doc(db, 'app_settings', 'identity'), { logoUrl: downloadURL });

      // Cache locally
      localStorage.setItem('adm_logo_custom_url', downloadURL);
      window.dispatchEvent(new Event('adm_logo_changed'));

      setMessage({ text: 'Logo mis à jour avec succès !', type: 'success' });
    } catch (error) {
      console.error("Erreur lors de l'upload du logo :", error);
      setMessage({ text: "Erreur lors de l'upload. Veuillez réessayer.", type: 'error' });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800">
      <h2 className="text-lg font-bold text-white mb-4">Identité Visuelle</h2>
      <div className="flex flex-col gap-4">
        <label className="flex items-center gap-4 p-4 border border-slate-700 rounded-lg cursor-pointer hover:bg-slate-800 transition">
          <Upload className="w-6 h-6 text-orange-500" />
          <span className="text-sm font-medium text-slate-300">
            {uploading ? 'Téléversement...' : 'Téléverser le logo ADM'}
          </span>
          <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" disabled={uploading} />
        </label>
        {message && (
          <div className={`flex items-center gap-2 p-3 rounded-lg text-sm ${message.type === 'success' ? 'bg-emerald-900/20 text-emerald-400' : 'bg-rose-900/20 text-rose-400'}`}>
            {message.type === 'success' ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
            {message.text}
          </div>
        )}
      </div>
    </div>
  );
};
