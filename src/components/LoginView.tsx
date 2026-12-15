import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Keyboard, Play, ShieldCheck, Tv } from 'lucide-react';
import type { SolarRegion, SolarSessionInfo } from '../types/solarman';

interface LoginViewProps {
  hasEnvAutoConnect: boolean;
  onLoginSuccess: (session: SolarSessionInfo) => void;
  onStartDemo: () => void;
  onRequestTvKeyboard: (field: {
    label: string;
    value: string;
    isPassword?: boolean;
    onChange: (next: string) => void;
  }) => void;
}

export function LoginView({
  hasEnvAutoConnect,
  onLoginSuccess,
  onStartDemo,
  onRequestTvKeyboard,
}: LoginViewProps) {
  const [region, setRegion] = useState<SolarRegion>('global');
  const [appId, setAppId] = useState('');
  const [appSecret, setAppSecret] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isPreHashed, setIsPreHashed] = useState(false);
  const [showSecrets, setShowSecrets] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appId,
          appSecret,
          email,
          password,
          isPreHashed,
          region,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Authentication failed');
      }
      onLoginSuccess(data as SolarSessionInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to SolarmanPV Open API');
    } finally {
      setLoading(false);
    }
  };

  const handleAutoEnvLogin = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch('/api/auth/auto', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Auto-connect failed');
      }
      onLoginSuccess(data as SolarSessionInfo);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Server auto-connect failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Context & Living Room TV Quick Start */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-white">
            Living Room Solar Display
          </h1>
          <p className="text-base text-slate-300 mt-3 leading-relaxed">
            Connect your SolarmanPV Open API credentials to stream live solar output, battery state, and inverter
            telemetry onto your Smart TV with full D-Pad and Virtual Mouse control.
          </p>
        </div>

        <div className="rounded-2xl bg-[#0F172A] border border-slate-800 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">Server-Side SHA-256 & Token Handling</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Your password is automatically hashed in lowercase SHA-256 on the server and exchanged at{' '}
                <span className="font-mono-tabular text-slate-300">globalapi.solarmanpv.com/account/v1.0/token</span>.
                Your App Secret never leaves the server session.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Tv className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-white">TV Remote + Virtual Mouse</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Press <span className="font-mono-tabular text-amber-300">Enter / OK</span> on any field to open the
                on-screen TV keyboard, or press <span className="font-mono-tabular text-amber-300">M</span> anytime to
                switch between D-Pad focus and the in-app Virtual Mouse cursor.
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {hasEnvAutoConnect && (
            <button
              type="button"
              data-tv-focusable="true"
              disabled={loading}
              onClick={handleAutoEnvLogin}
              className="w-full py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              <span>Auto-Connect with Saved Server Credentials</span>
            </button>
          )}

          <button
            type="button"
            data-tv-focusable="true"
            onClick={onStartDemo}
            className="w-full py-3.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
          >
            <Play className="w-4 h-4 text-amber-400" />
            <span>Preview Living Room TV Demo</span>
          </button>
        </div>
      </div>

      {/* Right: SolarmanPV Open API Credentials Form */}
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-7 rounded-2xl bg-[#0F172A] border border-slate-800 p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-white">Connect SolarmanPV Account</h2>
            <p className="text-xs text-slate-400 mt-0.5">Open API v1.0 Token Authentication</p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setRegion('global')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                region === 'global' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              Global API
            </button>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setRegion('china')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap ${
                region === 'china' ? 'bg-amber-500 text-slate-950 font-semibold' : 'text-slate-300 hover:text-white'
              }`}
            >
              China API
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-500/40 text-sm text-rose-200">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="sm-app-id" className="block text-xs font-medium text-slate-300 mb-1.5">
              API App ID
            </label>
            <div className="flex gap-2">
              <input
                id="sm-app-id"
                type="text"
                data-tv-focusable="true"
                value={appId}
                onChange={(e) => setAppId(e.target.value)}
                placeholder="e.g. 302509123456"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-tabular text-sm focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                data-tv-focusable="true"
                aria-label="Open TV keyboard for App ID"
                onClick={() =>
                  onRequestTvKeyboard({
                    label: 'API App ID',
                    value: appId,
                    onChange: setAppId,
                  })
                }
                className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 shrink-0"
              >
                <Keyboard className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="sm-app-secret" className="block text-xs font-medium text-slate-300 mb-1.5">
              API App Secret
            </label>
            <div className="flex gap-2">
              <input
                id="sm-app-secret"
                type={showSecrets ? 'text' : 'password'}
                data-tv-focusable="true"
                value={appSecret}
                onChange={(e) => setAppSecret(e.target.value)}
                placeholder="Enter App Secret"
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white font-mono-tabular text-sm focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                data-tv-focusable="true"
                aria-label="Open TV keyboard for App Secret"
                onClick={() =>
                  onRequestTvKeyboard({
                    label: 'API App Secret',
                    value: appSecret,
                    isPassword: !showSecrets,
                    onChange: setAppSecret,
                  })
                }
                className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 shrink-0"
              >
                <Keyboard className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div>
          <label htmlFor="sm-email" className="block text-xs font-medium text-slate-300 mb-1.5">
            SolarmanPV Account Email
          </label>
          <div className="flex gap-2">
            <input
              id="sm-email"
              type="email"
              data-tv-focusable="true"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              data-tv-focusable="true"
              aria-label="Open TV keyboard for Email"
              onClick={() =>
                onRequestTvKeyboard({
                  label: 'SolarmanPV Email',
                  value: email,
                  onChange: setEmail,
                })
              }
              className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 shrink-0"
            >
              <Keyboard className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="sm-password" className="block text-xs font-medium text-slate-300">
              {isPreHashed ? 'Password (Lowercase SHA-256 Digest)' : 'SolarmanPV Password'}
            </label>
            <button
              type="button"
              data-tv-focusable="true"
              onClick={() => setShowSecrets((s) => !s)}
              className="text-xs text-slate-400 hover:text-white flex items-center gap-1"
            >
              {showSecrets ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showSecrets ? 'Hide' : 'Show'}</span>
            </button>
          </div>
          <div className="flex gap-2">
            <input
              id="sm-password"
              type={showSecrets ? 'text' : 'password'}
              data-tv-focusable="true"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={isPreHashed ? '64-character lowercase SHA-256 hex' : 'Auto-hashed to SHA-256 on server'}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm focus:border-amber-400 focus:outline-none"
            />
            <button
              type="button"
              data-tv-focusable="true"
              aria-label="Open TV keyboard for Password"
              onClick={() =>
                onRequestTvKeyboard({
                  label: isPreHashed ? 'SHA-256 Password Digest' : 'SolarmanPV Password',
                  value: password,
                  isPassword: !showSecrets,
                  onChange: setPassword,
                })
              }
              className="px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 shrink-0"
            >
              <Keyboard className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            data-tv-focusable="true"
            onClick={() => setIsPreHashed((v) => !v)}
            className="text-xs text-slate-400 hover:text-amber-300 underline-offset-4 hover:underline"
          >
            {isPreHashed
              ? 'Using pre-hashed SHA-256 input (switch to plain password)'
              : 'Need to paste a pre-hashed SHA-256 digest instead?'}
          </button>
        </div>

        <button
          type="submit"
          data-tv-focusable="true"
          disabled={loading}
          className="w-full py-3.5 px-6 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-slate-950 font-bold text-base transition-colors"
        >
          {loading ? 'Connecting to SolarmanPV...' : 'Connect & Launch TV Dashboard'}
        </button>
      </form>
    </div>
  );
}
