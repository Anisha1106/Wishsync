import React, { useState, useEffect } from 'react';
import {
  Share2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Lock,
  Send,
  ExternalLink,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { integrationService } from '../services/messageService';
import { PlatformStatus } from '../types';

export const Integrations: React.FC = () => {
  const [integrations, setIntegrations] = useState<PlatformStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);
  const [tokenInput, setTokenInput] = useState('');
  const [phoneIdInput, setPhoneIdInput] = useState('');
  const [testingPlatform, setTestingPlatform] = useState<string | null>(null);
  const [testRecipient, setTestRecipient] = useState('');
  const [testResult, setTestResult] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadIntegrations = async () => {
    try {
      setLoading(true);
      const data = await integrationService.list();
      setIntegrations(data);
    } catch (err) {
      console.error('Failed to load integrations', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIntegrations();
  }, []);

  const handleConnect = async (platform: string) => {
    setError('');
    let credentials: Record<string, any> = {};

    if (platform === 'telegram') {
      if (!tokenInput.trim()) {
        setError('Please enter your Telegram Bot Token');
        return;
      }
      credentials = { bot_token: tokenInput.trim() };
    } else if (platform === 'whatsapp') {
      if (!phoneIdInput.trim() || !tokenInput.trim()) {
        setError('Please enter both Phone Number ID and Meta Access Token');
        return;
      }
      credentials = { phone_number_id: phoneIdInput.trim(), access_token: tokenInput.trim() };
    } else if (platform === 'instagram') {
      if (!tokenInput.trim()) {
        setError('Please enter your Meta Page Access Token');
        return;
      }
      credentials = { page_access_token: tokenInput.trim() };
    } else if (platform === 'mock') {
      credentials = { enabled: true };
    }

    try {
      await integrationService.connect(platform, credentials);
      setConnectingPlatform(null);
      setTokenInput('');
      setPhoneIdInput('');
      loadIntegrations();
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to connect platform');
    }
  };

  const handleDisconnect = async (platform: string) => {
    if (window.confirm(`Disconnect ${platform} integration?`)) {
      try {
        await integrationService.disconnect(platform);
        loadIntegrations();
      } catch {
        alert('Failed to disconnect');
      }
    }
  };

  const handleTest = async (platform: string) => {
    if (!testRecipient.trim()) {
      alert('Please enter a recipient chat ID or phone number');
      return;
    }
    setTestingPlatform(platform);
    setTestResult(null);
    try {
      const res = await integrationService.test(platform, testRecipient.trim());
      setTestResult(res.success ? 'Success! Platform officially accepted the test message.' : `Failed: ${res.error_message}`);
    } catch (err: any) {
      setTestResult(`Error: ${err.response?.data?.detail || err.message}`);
    } finally {
      setTestingPlatform(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Platform Integrations</h1>
          <span className="px-2.5 py-0.5 rounded-full bg-lavender-100 text-lavender-700 text-xs font-semibold">
            Official APIs Only
          </span>
        </div>
        <p className="text-sm text-slate-500 mt-1">
          Connect official messaging APIs to deliver scheduled midnight birthday wishes automatically.
        </p>
      </div>

      {/* Security & Platform Policy Warning Banner */}
      <div className="p-4 rounded-3xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-3 shadow-sm">
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong className="font-bold text-amber-950">Ethical & Official Messaging Architecture:</strong> WishSync strictly adheres to official Meta and Telegram developer policies. We do <strong>NOT</strong> use unofficial WhatsApp Web scraping, headless Chromium browser sessions, or Instagram password hijacking. All transmissions use verified official bot/graph tokens with explicit recipient opt-in.
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-100 text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-500 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {testResult && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-800 flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span className="font-mono">{testResult}</span>
        </div>
      )}

      {/* Platform Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Telegram Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-sky-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-sky-200">
                  ✈️
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Telegram Bot API</h3>
                  <span className="text-[11px] text-slate-400">Official Telegram Bot Protocol</span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Recommended
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Create a free bot with <strong>@BotFather</strong> on Telegram to instantly automate high-reliability birthday wishes to any chat or group.
            </p>

            {connectingPlatform === 'telegram' ? (
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">Telegram Bot Token</label>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setConnectingPlatform(null)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleConnect('telegram')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-lavender-600 rounded-lg hover:bg-lavender-700 shadow-sm"
                  >
                    Verify & Save
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
            <button
              onClick={() => {
                setConnectingPlatform('telegram');
                setTokenInput('');
              }}
              className="text-xs font-semibold text-lavender-600 hover:text-lavender-700"
            >
              Configure Token
            </button>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Recipient Chat ID"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                className="w-32 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none"
              />
              <button
                onClick={() => handleTest('telegram')}
                disabled={testingPlatform === 'telegram'}
                className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Test
              </button>
            </div>
          </div>
        </div>

        {/* WhatsApp Business Cloud API Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-emerald-200">
                  💬
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">WhatsApp Cloud API</h3>
                  <span className="text-[11px] text-slate-400">Official Meta Graph API</span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Business Cloud
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Meta WhatsApp Business Cloud API endpoint. Requires a Meta Developer account with an approved Phone Number ID and system user token.
            </p>

            {connectingPlatform === 'whatsapp' ? (
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number ID</label>
                  <input
                    type="text"
                    value={phoneIdInput}
                    onChange={(e) => setPhoneIdInput(e.target.value)}
                    placeholder="104928172938102"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Meta Access Token</label>
                  <input
                    type="password"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="EAAGm0PX4ZC..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setConnectingPlatform(null)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleConnect('whatsapp')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-lavender-600 rounded-lg hover:bg-lavender-700 shadow-sm"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
            <button
              onClick={() => {
                setConnectingPlatform('whatsapp');
                setTokenInput('');
                setPhoneIdInput('');
              }}
              className="text-xs font-semibold text-lavender-600 hover:text-lavender-700"
            >
              Configure Meta API
            </button>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="+1234567890"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                className="w-32 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none"
              />
              <button
                onClick={() => handleTest('whatsapp')}
                disabled={testingPlatform === 'whatsapp'}
                className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Test
              </button>
            </div>
          </div>
        </div>

        {/* Instagram Messaging API Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-rose-200">
                  📸
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Instagram Messaging</h3>
                  <span className="text-[11px] text-slate-400">Meta Graph API</span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                Professional / Creator
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Official Instagram Graph API for business/creator accounts. Transmits direct messages to contacts using their Instagram-scoped User ID (IGSID).
            </p>

            {connectingPlatform === 'instagram' ? (
              <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">Page Access Token</label>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="EAAGm..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-lavender-500 bg-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    onClick={() => setConnectingPlatform(null)}
                    className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => handleConnect('instagram')}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-lavender-600 rounded-lg hover:bg-lavender-700 shadow-sm"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : null}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
            <button
              onClick={() => {
                setConnectingPlatform('instagram');
                setTokenInput('');
              }}
              className="text-xs font-semibold text-lavender-600 hover:text-lavender-700"
            >
              Configure Token
            </button>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="IGSID"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                className="w-32 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none"
              />
              <button
                onClick={() => handleTest('instagram')}
                disabled={testingPlatform === 'instagram'}
                className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Test
              </button>
            </div>
          </div>
        </div>

        {/* WishSync Mock Adapter Card */}
        <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-[0_2px_16px_rgba(171,111,204,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-lavender-500 text-white flex items-center justify-center font-bold text-xl shadow-md shadow-lavender-200">
                  ⚡
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">Sandbox Mock Adapter</h3>
                  <span className="text-[11px] text-slate-400">Zero-Friction Staging & Demos</span>
                </div>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-100">
                Always Active
              </span>
            </div>

            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              Provides guaranteed delivery simulations with full message logs, timestamps, and realistic platform receipts without requiring third-party credentials.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-50 flex items-center justify-between">
            <span className="text-xs text-emerald-600 font-semibold">Ready for testing</span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Simulated Recipient"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                className="w-32 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 focus:outline-none"
              />
              <button
                onClick={() => handleTest('mock')}
                disabled={testingPlatform === 'mock'}
                className="px-3 py-1 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Test
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

