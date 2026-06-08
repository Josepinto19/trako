import { Lock, ArrowRight, Zap } from 'lucide-react';

export default function TrialGate() {
  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center animate-fade-in">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-surface-800 border border-surface-700 mb-8">
          <Lock className="w-10 h-10 text-surface-400" />
        </div>

        <h2 className="text-2xl font-bold text-white mb-3">Free Trial Expired</h2>
        <p className="text-surface-400 text-sm leading-relaxed mb-8">
          Your 15-day free trial has expired. Upgrade your account to keep managing your shop and access all features.
        </p>

        <button className="w-full bg-brand-500 hover:bg-brand-400 text-white font-semibold rounded-xl py-3.5 text-sm transition-all duration-200 flex items-center justify-center gap-2">
          <Zap className="w-4 h-4" />
          Upgrade to Premium
          <ArrowRight className="w-4 h-4" />
        </button>

        <p className="text-surface-600 text-xs mt-6">
          Contact support if you need more time to evaluate Tracko.
        </p>
      </div>
    </div>
  );
}
