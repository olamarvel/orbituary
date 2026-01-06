import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Activity, Shield, Mail, Clock } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const API_BASE = 'https://5000-firebase-studio-1746999919633.cluster-l6vkdperq5ebaqo3qy4ksvoqom.cloudworkstations.dev/api';

const Dashboard = () => {
  // Initialize state from localStorage if available
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('lp_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [pulseConfig, setPulseConfig] = useState(() => {
    const saved = localStorage.getItem('lp_pulseConfig');
    if (saved) return JSON.parse(saved);
    return {
      notificationEmail: '',
      githubUsername: '',
      rssFeedUrl: '',
      manualPulseId: uuidv4(),
      inactivityThresholdDays: 30,
      gracePeriodDays: 15,
      telegramChatId: '',
      killSwitchWebhook: '',
      encryptionSalt: '',
    };
  });

  const [vaultMessage, setVaultMessage] = useState(() => {
    const saved = localStorage.getItem('lp_vaultMessage');
    if (saved) return { ...JSON.parse(saved), vaultKey: '' }; // Never persist the key
    return { recipientEmail: '', content: '', vaultKey: '' };
  });

  const [status, setStatus] = useState<any>(() => {
    const saved = localStorage.getItem('lp_status');
    return saved ? JSON.parse(saved) : null;
  });

  // Persist state to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('lp_user', JSON.stringify(user));
  }, [user]);

  useEffect(() => {
    localStorage.setItem('lp_pulseConfig', JSON.stringify(pulseConfig));
  }, [pulseConfig]);

  useEffect(() => {
    // Only persist non-sensitive vault info
    const { vaultKey, ...rest } = vaultMessage;
    localStorage.setItem('lp_vaultMessage', JSON.stringify(rest));
  }, [vaultMessage]);

  useEffect(() => {
    localStorage.setItem('lp_status', JSON.stringify(status));
  }, [status]);

  // Sync status if user exists
  useEffect(() => {
    if (user?._id) {
      fetchStatus(user._id);
      const interval = setInterval(() => fetchStatus(user._id), 30000); // Sync every 30s
      return () => clearInterval(interval);
    }
  }, [user?._id]);

  const fetchStatus = async (userId: string) => {
    try {
      const res = await axios.get(`${API_BASE}/status/${userId}`);
      setStatus(res.data);
    } catch (error) {
      console.error('Error fetching status', error);
    }
  };

  const handlePulseConfigChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setPulseConfig(prevConfig => ({
      ...prevConfig,
      [name]: value
    }));
  };

  const updatePulse = async () => {
    try {
      const payload = {
        notificationEmail: pulseConfig.notificationEmail,
        triggers: {
          githubUsername: pulseConfig.githubUsername,
          rssFeedUrl: pulseConfig.rssFeedUrl,
          manualPulseId: pulseConfig.manualPulseId,
        },
        settings: {
          inactivityThresholdDays: Number(pulseConfig.inactivityThresholdDays),
          gracePeriodDays: Number(pulseConfig.gracePeriodDays),
        },
        integrations: {
          telegramChatId: pulseConfig.telegramChatId,
          killSwitchWebhook: pulseConfig.killSwitchWebhook,
        },
        encryptionSalt: pulseConfig.encryptionSalt,
      };

      const res = await axios.post(`${API_BASE}/pulse/update`, payload);
      setUser(res.data);
      alert('Pulse configuration updated & saved locally!');
    } catch (error) {
      console.error('Error updating pulse configuration', error);
      alert('Error updating pulse configuration');
    }
  };

  const createVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return alert('Please update pulse config first to create a user');
    try {
      await axios.post(`${API_BASE}/vault/create`, {
        userId: user._id,
        ...vaultMessage
      });
      alert('Vault created successfully!');
      setVaultMessage({ ...vaultMessage, content: '', vaultKey: '' });
    } catch (error) {
      console.error('Error creating vault', error);
      alert('Error creating vault');
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-12 flex flex-col md:flex-row items-center justify-between gap-6">
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Activity className="text-red-500" /> Legacy Pulse
          </h1>
          {status && user && (
            <div className="bg-gray-800 p-4 rounded-lg flex flex-wrap items-center gap-4 border border-gray-700">
              <div className="flex flex-col">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Status</span>
                <span className={`font-semibold capitalize ${status.status === 'active' ? 'text-green-400' : 'text-yellow-400'}`}>
                  {status.status.replace('_', ' ')}
                </span>
              </div>
              <div className="flex flex-col border-l border-gray-700 pl-4">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Last Pulse</span>
                <span>{new Date(status.lastSeen).toLocaleTimeString()}</span>
              </div>
              <div className="flex flex-col border-l border-gray-700 pl-4">
                <span className="text-xs text-gray-400 uppercase tracking-wider">Escalation</span>
                <span className="text-red-400 font-mono">{status.daysUntilEscalation}d</span>
              </div>
              <div className="flex flex-col border-l border-gray-700 pl-4">
                <span className="text-xs text-gray-400 uppercase tracking-wider">User ID</span>
                <span className="text-gray-500 font-mono text-[10px] truncate w-24" title={user._id}>{user._id}</span>
              </div>
            </div>
          )}
        </header>

        <div className="grid md:grid-cols-2 gap-8">
          {/* Pulse Configuration */}
          <section className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Clock className="text-blue-400" /> Trigger Configuration
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Warning Email</label>
                <input
                  type="email"
                  name="notificationEmail"
                  value={pulseConfig.notificationEmail}
                  onChange={handlePulseConfigChange}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                  placeholder="Where to send 'Are you alive?' alerts"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">GitHub Username</label>
                  <input
                    type="text"
                    name="githubUsername"
                    value={pulseConfig.githubUsername}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="octocat"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">RSS Feed</label>
                  <input
                    type="text"
                    name="rssFeedUrl"
                    value={pulseConfig.rssFeedUrl}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Blog URL"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Manual Pulse ID</label>
                <input
                  type="text"
                  name="manualPulseId"
                  value={pulseConfig.manualPulseId}
                  onChange={handlePulseConfigChange}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Manual Pulse ID"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Threshold (Days)</label>
                  <input
                    type="number"
                    name="inactivityThresholdDays"
                    value={pulseConfig.inactivityThresholdDays}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Grace (Days)</label>
                  <input
                    type="number"
                    name="gracePeriodDays"
                    value={pulseConfig.gracePeriodDays}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Telegram Chat ID</label>
                  <input
                    type="text"
                    name="telegramChatId"
                    value={pulseConfig.telegramChatId}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="Chat ID"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-400 mb-1">Kill Switch Webhook</label>
                  <input
                    type="text"
                    name="killSwitchWebhook"
                    value={pulseConfig.killSwitchWebhook}
                    onChange={handlePulseConfigChange}
                    className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                    placeholder="https://n8n.yourdomain.com/..."
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Vault Salt (Persistent)</label>
                <input
                  type="text"
                  name="encryptionSalt"
                  value={pulseConfig.encryptionSalt}
                  onChange={handlePulseConfigChange}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Random string for encryption"
                />
              </div>
              <button
                onClick={updatePulse}
                className="w-full bg-blue-600 hover:bg-blue-700 transition-colors p-3 rounded font-bold shadow-lg"
              >
                Save Configuration
              </button>
            </div>
          </section>

          {/* Message Vault */}
          <section className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <Shield className="text-green-400" /> Encrypted Vault
            </h2>
            <form onSubmit={createVault} className="space-y-4">
              <div>
                <label className="block text-sm text-gray-400 mb-1">Recipient Email</label>
                <input
                  type="email"
                  required
                  value={vaultMessage.recipientEmail}
                  onChange={(e) => setVaultMessage({ ...vaultMessage, recipientEmail: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Confidential Content</label>
                <textarea
                  required
                  value={vaultMessage.content}
                  onChange={(e) => setVaultMessage({ ...vaultMessage, content: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 h-32 focus:ring-2 focus:ring-green-500 outline-none resize-none"
                  placeholder="Passwords, letters, or instructions..."
                />
              </div>
              <div>
                <label className="block text-sm text-gray-400 mb-1">Master Vault Key (Temporary)</label>
                <input
                  type="password"
                  required
                  value={vaultMessage.vaultKey}
                  onChange={(e) => setVaultMessage({ ...vaultMessage, vaultKey: e.target.value })}
                  className="w-full bg-gray-900 border border-gray-700 rounded p-2 focus:ring-2 focus:ring-green-500 outline-none"
                  placeholder="NEVER stored - keep it safe"
                />
              </div>
              <button
                type="submit"
                className="w-full bg-green-600 hover:bg-green-700 transition-colors p-3 rounded font-bold flex items-center justify-center gap-2 shadow-lg"
              >
                <Mail size={18} /> Seal in Vault
              </button>
              <p className="text-[10px] text-gray-500 text-center italic">
                Messages are encrypted using AES-256-GCM with your Key + Salt.
              </p>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
