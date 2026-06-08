import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { supabase } from '../lib/supabase';
import { Mail, SkipForward, Loader2, CheckCircle2 } from 'lucide-react';

interface Props {
  onComplete: () => void;
}

export default function OnboardingWizard({ onComplete }: Props) {
  const { user } = useAuth();
  const [choice, setChoice] = useState<'none' | 'yes' | 'no'>('none');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleYes = async () => {
    if (!email.trim()) {
      setError('Please enter your business email.');
      return;
    }
    setLoading(true);
    setError(null);

    const { error: dbError } = await supabase.from('user_settings').upsert({
      user_id: user!.id,
      business_email: email.trim(),
      email_notifications_enabled: true,
      onboarding_completed: true,
    });

    if (dbError) {
      setError('Failed to save settings. Please try again.');
      setLoading(false);
      return;
    }

    await seedDefaultTemplates();
    setLoading(false);
    onComplete();
  };

  const handleNo = async () => {
    setLoading(true);
    setError(null);

    const { error: dbError } = await supabase.from('user_settings').upsert({
      user_id: user!.id,
      business_email: null,
      email_notifications_enabled: false,
      onboarding_completed: true,
    });

    if (dbError) {
      setError('Failed to save settings. Please try again.');
      setLoading(false);
      return;
    }

    setLoading(false);
    onComplete();
  };

  const seedDefaultTemplates = async () => {
    const templates = [
      {
        template_type: 'receipt_confirmation',
        subject: 'Repair Order Confirmed — {TicketID}',
        body: 'Hi {CustomerName},\n\nWe\'ve received your {DeviceModel} for repair. Your ticket ID is {TicketID}.\n\nWe\'ll keep you updated on the progress. Thank you for trusting us!\n\n— Tracko Repair Shop',
      },
      {
        template_type: 'device_ready',
        subject: 'Your {DeviceModel} is Ready for Pickup! — {TicketID}',
        body: 'Hi {CustomerName},\n\nGreat news! Your {DeviceModel} repair is complete and ready for pickup.\nTicket ID: {TicketID}\n\nPlease visit us at your earliest convenience.\n\n— Tracko Repair Shop',
      },
    ];

    for (const t of templates) {
      await supabase.from('notification_templates').upsert({
        user_id: user!.id,
        ...t,
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface-950 flex items-center justify-center p-4">
      <div className="w-full max-w-lg animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-brand-500/10 border border-brand-500/20 mb-4">
            <Mail className="w-7 h-7 text-brand-400" />
          </div>
          <h2 className="text-2xl font-bold text-white">Welcome to Tracko!</h2>
          <p className="text-surface-400 mt-2 text-sm">Let's set up your shop in seconds.</p>
        </div>

        <div className="bg-surface-900 border border-surface-800 rounded-2xl p-8 space-y-5">
          <p className="text-white text-sm font-medium text-center">
            Do you want to connect your Business Email to automate customer notifications?
          </p>

          {choice === 'none' && (
            <div className="flex gap-3">
              <button
                onClick={() => setChoice('yes')}
                className="flex-1 bg-brand-500/10 border border-brand-500/30 hover:bg-brand-500/20 text-brand-300 font-medium rounded-xl py-3 text-sm transition-all duration-200"
              >
                Yes, connect my email
              </button>
              <button
                onClick={() => setChoice('no')}
                className="flex-1 bg-surface-850 border border-surface-700 hover:bg-surface-800 text-surface-300 font-medium rounded-xl py-3 text-sm transition-all duration-200"
              >
                No, local system only
              </button>
            </div>
          )}

          {choice === 'yes' && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1.5 uppercase tracking-wider">Business Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(null); }}
                  placeholder="shop@yourbusiness.com"
                  className="w-full bg-surface-850 border border-surface-700 rounded-xl px-4 py-3 text-sm text-white placeholder-surface-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
                />
              </div>

              {error && (
                <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5 text-sm text-red-300">
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => { setChoice('none'); setError(null); }}
                  className="px-5 py-3 bg-surface-850 border border-surface-700 hover:bg-surface-800 text-surface-300 font-medium rounded-xl text-sm transition-all"
                >
                  Back
                </button>
                <button
                  onClick={handleYes}
                  disabled={loading}
                  className="flex-1 bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white font-medium rounded-xl py-3 text-sm transition-all flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><CheckCircle2 className="w-4 h-4" /> Connect & Continue</>}
                </button>
              </div>
            </div>
          )}

          {choice === 'no' && (
            <div className="space-y-4 animate-fade-in">
              <p className="text-surface-400 text-sm text-center">
                Email features will be hidden. You can enable them later in settings.
              </p>
              <button
                onClick={handleNo}
                disabled={loading}
                className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white font-medium rounded-xl py-3 text-sm transition-all flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <><SkipForward className="w-4 h-4" /> Go to Dashboard</>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
