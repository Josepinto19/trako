import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { NotificationTemplate } from '../types';
import { Loader2, Save, Mail } from 'lucide-react';

const TAGS = [
  { tag: '{CustomerName}', desc: 'Customer full name' },
  { tag: '{DeviceModel}', desc: 'Device model being repaired' },
  { tag: '{TicketID}', desc: 'Unique ticket identifier' },
];

export default function NotificationsEditor() {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<NotificationTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [edited, setEdited] = useState<Record<string, { subject: string; body: string }>>({});

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('notification_templates')
      .select('*')
      .eq('user_id', user!.id);
    setTemplates(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchTemplates(); }, [fetchTemplates]);

  const getEdited = (t: NotificationTemplate) => edited[t.id] ?? { subject: t.subject, body: t.body };

  const handleSave = async (t: NotificationTemplate) => {
    setSaving(t.id);
    const vals = getEdited(t);
    await supabase
      .from('notification_templates')
      .update({ subject: vals.subject, body: vals.body, updated_at: new Date().toISOString() })
      .eq('id', t.id)
      .eq('user_id', user!.id);

    setEdited((prev) => {
      const next = { ...prev };
      delete next[t.id];
      return next;
    });
    await fetchTemplates();
    setSaving(null);
  };

  const typeLabel: Record<string, string> = {
    receipt_confirmation: 'Receipt Confirmation',
    device_ready: 'Device Ready',
  };

  const typeDesc: Record<string, string> = {
    receipt_confirmation: 'Sent when a new work order is created',
    device_ready: 'Sent when a work order status changes to Ready',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-brand-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h3 className="text-lg font-semibold text-white mb-1">Email Templates</h3>
        <p className="text-surface-400 text-sm">Customize automated notifications sent to your customers.</p>
      </div>

      {/* Tags reference */}
      <div className="bg-surface-900 border border-surface-800 rounded-xl p-4">
        <h4 className="text-xs font-medium text-surface-300 uppercase tracking-wider mb-3">Available Tags</h4>
        <div className="flex flex-wrap gap-3">
          {TAGS.map((t) => (
            <div key={t.tag} className="flex items-center gap-2 bg-surface-850 rounded-lg px-3 py-2">
              <code className="text-brand-400 text-xs font-mono">{t.tag}</code>
              <span className="text-surface-500 text-xs">{t.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {templates.length === 0 ? (
        <div className="text-center py-16">
          <Mail className="w-12 h-12 text-surface-700 mx-auto mb-3" />
          <p className="text-surface-500 text-sm">No templates yet. They will be created during onboarding.</p>
        </div>
      ) : (
        templates.map((t) => {
          const vals = getEdited(t);
          const isEdited = edited[t.id] !== undefined;

          return (
            <div key={t.id} className="bg-surface-900 border border-surface-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-white font-medium">{typeLabel[t.template_type]}</h4>
                  <p className="text-surface-500 text-xs mt-0.5">{typeDesc[t.template_type]}</p>
                </div>
                {isEdited && (
                  <button
                    onClick={() => handleSave(t)}
                    disabled={saving === t.id}
                    className="flex items-center gap-2 bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white font-medium rounded-lg px-4 py-2 text-xs transition-all"
                  >
                    {saving === t.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1.5 uppercase tracking-wider">Subject</label>
                <input
                  value={vals.subject}
                  onChange={(e) =>
                    setEdited((prev) => ({
                      ...prev,
                      [t.id]: { ...vals, subject: e.target.value },
                    }))
                  }
                  className="w-full bg-surface-850 border border-surface-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-surface-300 mb-1.5 uppercase tracking-wider">Body</label>
                <textarea
                  value={vals.body}
                  onChange={(e) =>
                    setEdited((prev) => ({
                      ...prev,
                      [t.id]: { ...vals, body: e.target.value },
                    }))
                  }
                  rows={6}
                  className="w-full bg-surface-850 border border-surface-700 rounded-lg px-3 py-2.5 text-sm text-white focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all resize-none"
                />
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}

