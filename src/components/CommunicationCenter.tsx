import React, { useState } from 'react';
import { MessageSquare, Mail, Bell, Calendar } from 'lucide-react';
import { SmsTab } from './SmsTab';
import { EmailTab } from './EmailTab';
import { NotificationTab } from './NotificationTab';
import { CampaignHistoryTab } from './CampaignHistoryTab';
import { CitizenRecord } from '../types';

interface CommunicationCenterProps {
  citizens: CitizenRecord[];
  recordAuditLog: (category: string, details: string) => void;
}

export const CommunicationCenter: React.FC<CommunicationCenterProps> = ({ citizens, recordAuditLog }) => {
  const [activeTab, setActiveTab] = useState<'sms' | 'email' | 'notifications' | 'campaigns'>('sms');

  const tabs = [
    { id: 'sms', label: 'SMS & Diffusions', icon: MessageSquare },
    { id: 'email', label: 'E-mails Officiels', icon: Mail },
    { id: 'notifications', label: 'Alertes In-App', icon: Bell },
    { id: 'campaigns', label: 'Historique & Stats', icon: Calendar },
  ] as const;

  return (
    <div className="space-y-6">
      <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-extrabold rounded-lg transition-all ${
              activeTab === tab.id 
                ? 'bg-slate-900 text-orange-400 border border-slate-800' 
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <tab.icon size={14} /> {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl">
        {activeTab === 'sms' && (
          <SmsTab citizens={citizens} recordAuditLog={recordAuditLog} />
        )}
        {activeTab === 'email' && (
          <EmailTab citizens={citizens} recordAuditLog={recordAuditLog} />
        )}
        {activeTab === 'notifications' && (
          <NotificationTab recordAuditLog={recordAuditLog} />
        )}
        {activeTab === 'campaigns' && (
          <CampaignHistoryTab />
        )}
      </div>
    </div>
  );
};
export default CommunicationCenter;
