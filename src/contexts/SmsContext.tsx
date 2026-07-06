import React, { createContext, useContext, useState, useEffect } from 'react';
import { SmsCampaign, SmsGatewayConfig, CitizenRecord } from '../types';

interface SmsContextType {
  gatewayConfig: SmsGatewayConfig;
  updateGatewayConfig: (config: SmsGatewayConfig) => void;
  campaigns: SmsCampaign[];
  addCampaign: (campaign: SmsCampaign) => void;
  deleteCampaign: (id: string) => void;
}

const SmsContext = createContext<SmsContextType | undefined>(undefined);

export const SmsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [gatewayConfig, setGatewayConfig] = useState<SmsGatewayConfig>(() => {
    const saved = localStorage.getItem('adm_sms_gateway_v1');
    return saved ? JSON.parse(saved) : {
      providerName: 'Orange Côte d\'Ivoire (APIs de Production)',
      apiEndpoint: 'https://api.orange.com/smsmessaging/v1/outbound/tel%3A%2B22500000000/requests',
      apiKey: '', // NOTE: In production, store this in server-side environment variables!
      senderId: 'ADM-Alertes',
      status: 'Actif'
    };
  });

  const [campaigns, setCampaigns] = useState<SmsCampaign[]>(() => {
    const saved = localStorage.getItem('adm_sms_campaigns_v1');
    return saved ? JSON.parse(saved) : [];
  });

  useEffect(() => {
    localStorage.setItem('adm_sms_gateway_v1', JSON.stringify(gatewayConfig));
  }, [gatewayConfig]);

  useEffect(() => {
    localStorage.setItem('adm_sms_campaigns_v1', JSON.stringify(campaigns));
  }, [campaigns]);

  const updateGatewayConfig = (config: SmsGatewayConfig) => setGatewayConfig(config);
  const addCampaign = (campaign: SmsCampaign) => setCampaigns(prev => [campaign, ...prev]);
  const deleteCampaign = (id: string) => setCampaigns(prev => prev.filter(c => c.id !== id));

  return (
    <SmsContext.Provider value={{ gatewayConfig, updateGatewayConfig, campaigns, addCampaign, deleteCampaign }}>
      {children}
    </SmsContext.Provider>
  );
};

export const useSms = () => {
  const context = useContext(SmsContext);
  if (!context) throw new Error('useSms must be used within an SmsProvider');
  return context;
};
