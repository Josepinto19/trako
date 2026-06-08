import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import type { WorkOrder } from '../types';
import { Plus, Search, Edit2, Trash2, X, Check, Loader2, ChevronDown, ClipboardList, CheckCircle2, AlertCircle } from 'lucide-react';
console.log("URL:", import.meta.env.VITE_SUPABASE_URL);
console.log("KEY:", import.meta.env.VITE_SUPABASE_ANON_KEY);

const STATUSES: WorkOrder['status'][] = ['Pending', 'In Progress', 'Ready', 'Picked Up'];

const statusColor: Record<string, string> = {
  'Pending': 'bg-yellow-500/10 text-yellow-300 border-yellow-500/20',
  'In Progress': 'bg-blue-500/10 text-blue-300 border-blue-500/20',
  'Ready': 'bg-brand-500/10 text-brand-300 border-brand-500/20',
  'Picked Up': 'bg-surface-500/10 text-surface-300 border-surface-500/20',
};

interface Toast {
  id: string;
  type: 'loading' | 'success' | 'error';
  message: string;
}

export default function WorkOrders() {
  const { user, profile } = useAuth();
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    device_model: '',
    status: 'Pending' as WorkOrder['status'],
    total_cost: '',
  });

  const addToast = (type: Toast['type'], message: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, type, message }]);
    if (type !== 'loading') {
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 5000);
    }
    return id;
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('work_orders')
      .select('*')
      .eq('user_id', user!.id)
      .order('created_at', { ascending: false });
    setOrders(data ?? []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const resetForm = () => {
    setForm({ customer_name: '', customer_email: '', device_model: '', status: 'Pending', total_cost: '' });
    setShowForm(false);
    setEditingId(null);
  };

  const startEdit = (o: WorkOrder) => {
    setForm({
      customer_name: o.customer_name,
      customer_email: o.customer_email,
      device_model: o.device_model,
      status: o.status,
      total_cost: String(o.total_cost),
    });
    setEditingId(o.id);
    setShowForm(true);
  };

  const sendResendEmail = async (type: string, orderData: { customer_name: string; customer_email: string; device_model: string; id: string }) => {
    const toastId = addToast('loading', 'Sending email notification via Resend...');

    try {
      const { data: template } = await supabase
        .from('notification_templates')
        .select('*')
        .eq('user_id', user!.id)
        .eq('template_type', type)
        .single();

      if (!template) {
        removeToast(toastId);
        addToast('error', 'No email template found. Please set up templates in Notifications.');
        return;
      }

      const replaceTags = (text: string) =>
        text
          .replace(/\{CustomerName\}/g, orderData.customer_name)
          .replace(/\{DeviceModel\}/g, orderData.device_model)
          .replace(/\{TicketID\}/g, orderData.id.slice(0, 8).toUpperCase());

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_RESEND_API_KEY}`,
        },
        body: JSON.stringify({
          from: 'notificaciones@send.tuplataforma.click',
          to: [orderData.customer_email],
          subject: replaceTags(template.subject),
          html: replaceTags(template.body), // Cambia 'text' por 'html'
        }),
      });

      const result = await response.json();

      removeToast(toastId);

      if (!response.ok) {
        addToast('error', `Email failed: ${result.message || response.statusText}`);
        return;
      }

      addToast('success', `Notification email sent successfully to ${orderData.customer_email}!`);
    } catch (err: any) {
      removeToast(toastId);
      addToast('error', `Email failed: ${err.message || 'Unknown error'}`);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    const cost = parseFloat(form.total_cost) || 0;

    if (editingId) {
      const previousStatus = orders.find((o) => o.id === editingId)?.status;

      const { error } = await supabase
        .from('work_orders')
        .update({
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          device_model: form.device_model,
          status: form.status,
          total_cost: cost,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingId)
        .eq('user_id', user!.id);

      if (!error && form.status === 'Ready' && previousStatus !== 'Ready') {
        sendResendEmail('device_ready', {
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          device_model: form.device_model,
          id: editingId,
        });
      }
    } else {
      const { data, error } = await supabase
        .from('work_orders')
        .insert({
          user_id: user!.id,
          customer_name: form.customer_name,
          customer_email: form.customer_email,
          device_model: form.device_model,
          status: form.status,
          total_cost: cost,
        });

      if (error) {
        // ESTO TE DIRÁ EXACTAMENTE QUÉ PASA
        console.error("Detalle del error de Supabase:", error);
      } else {
        console.log("Insertado con éxito:", data);
      }

      if (!error && data && data.status === 'Ready') {
        sendResendEmail('device_ready', {
          customer_name: data.customer_name,
          customer_email: data.customer_email,
          device_model: data.device_model,
          id: data.id,
        });
      }
    }

    resetForm();
    await fetchOrders();
    setSaving(false);
  };

  const handleStatusChange = async (orderId: string, newStatus: WorkOrder['status']) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status === newStatus) return;

    // 1. Actualizamos en la base de datos de Supabase
    const { error } = await supabase
      .from('work_orders')
      .update({ status: newStatus, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .eq('user_id', user!.id);

    if (!error) {
      // 2. Si el nuevo estado es "Ready", disparamos el correo con el bypass de CORS
      if (newStatus === 'Ready' && order.status !== 'Ready') {
        console.log('Iniciando envío de correo para:', order.customer_email);
        
        // Alertas visuales nativas en consola para hacerle seguimiento técnico
        const apiKey = "re_8o8YS1TU_7ANTRT3U1pRyAqNdFf2tuzd5";
        const proxyUrl = "http://localhost:8080/";
        const targetUrl = "https://api.resend.com/emails";
        if (!order?.customer_email) {
          console.error("Error: El correo del cliente no existe o es inválido");
          return;
        }
        fetch(targetUrl, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
              from: 'notificaciones@tuplataforma.click',
              to: [order.customer_email], // <--- ¡AQUÍ ESTÁ EL CAMBIO! Debe ser un arreglo []
              subject: `¡Tu dispositivo ${order.device_model} está listo!`,
              html: `<p>Hola <strong>${order.customer_name}</strong>,</p>
                    <p>Te informamos que el servicio técnico para tu <strong>${order.device_model}</strong> (Orden #${order.id.slice(0, 8)}) ha finalizado con éxito.</p>
                    <p>Ya puedes pasar por nuestro laboratorio a recogerlo.</p>
                    <p>¡Muchas gracias por confiar en nosotros!</p>`
          })
        })
        .then(response => {
          if (!response.ok) throw new Error('Error en la respuesta del servidor Resend');
          return response.json();
        })
        .then(data => {
          console.log('¡Correo enviado con éxito mediante Proxy!', data);
          alert(`📧 ¡Notificación enviada con éxito a ${order.customer_email}!`);
        })
        .catch(err => {
          console.error('Error crítico al enviar correo:', err);
          alert('Error de conexión al enviar el correo. Revisa la consola (F12).');
        });
      }
      
      // 3. Refrescamos la tabla de órdenes en pantalla
      await fetchOrders();
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('work_orders').delete().eq('id', id).eq('user_id', user!.id);
    await fetchOrders();
  };

  const filtered = orders.filter((o) => {
    const q = search.toLowerCase();
    return o.customer_name.toLowerCase().includes(q) || o.device_model.toLowerCase().includes(q) || o.id.slice(0, 8).toLowerCase().includes(q);
  });

  const inputClass = 'w-full bg-surface-850 border border-surface-700 rounded-lg px-3 py-2.5 text-sm text-white placeholder-surface-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all';

  return (
    <div className="space-y-4">
      {/* Toast notifications */}
      <div className="fixed top-4 right-4 z-[60] space-y-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm animate-fade-in ${
              t.type === 'loading'
                ? 'bg-blue-500/10 border-blue-500/20 text-blue-300'
                : t.type === 'success'
                ? 'bg-brand-500/10 border-brand-500/20 text-brand-300'
                : 'bg-red-500/10 border-red-500/20 text-red-300'
            }`}
          >
            {t.type === 'loading' && <Loader2 className="w-4 h-4 animate-spin flex-shrink-0" />}
            {t.type === 'success' && <CheckCircle2 className="w-4 h-4 flex-shrink-0" />}
            {t.type === 'error' && <AlertCircle className="w-4 h-4 flex-shrink-0" />}
            <span>{t.message}</span>
            {t.type !== 'loading' && (
              <button onClick={() => removeToast(t.id)} className="ml-auto flex-shrink-0 opacity-60 hover:opacity-100 transition-opacity">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Top bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="relative flex-1 w-full sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search orders..."
            className="w-full bg-surface-850 border border-surface-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-white placeholder-surface-500 focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
          />
        </div>
        
        <div className="flex gap-2 w-full sm:w-auto">
          {/* Botón de Suscripción Manual (Validación Comercial) */}
          <button
            onClick={() => window.open('https://wa.me/573173173185?text=Hola!%20Quiero%20suscribirme%20al%20plan%20Pro%20de%20la%20aplicación.', '_blank')}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all"
          >
            Suscribirse
          </button>

          {/* Botón de Nueva Orden */}
          <button
            onClick={() => { resetForm(); setShowForm(true); }}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-brand-500 hover:bg-brand-400 text-white font-medium rounded-lg px-4 py-2.5 text-sm transition-all"
          >
            <Plus className="w-4 h-4" />
            New Order
          </button>
        </div>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={resetForm}>
          <div className="bg-surface-900 border border-surface-800 rounded-2xl p-6 w-full max-w-lg animate-fade-in" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold text-white">{editingId ? 'Edit Order' : 'New Work Order'}</h3>
              <button onClick={resetForm} className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <input value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} placeholder="Customer Name" className={inputClass} required />
              <input value={form.customer_email} onChange={(e) => setForm({ ...form, customer_email: e.target.value })} placeholder="Customer Email" type="email" className={inputClass} required />
              <input value={form.device_model} onChange={(e) => setForm({ ...form, device_model: e.target.value })} placeholder="Device Model (e.g., iPhone 15 Pro)" className={inputClass} required />
              <div className="relative">
                <select
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value as WorkOrder['status'] })}
                  className="w-full bg-surface-850 border border-surface-700 rounded-lg px-3 py-2.5 text-sm text-white appearance-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all"
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-500 pointer-events-none" />
              </div>
              <input value={form.total_cost} onChange={(e) => setForm({ ...form, total_cost: e.target.value })} placeholder="Total Cost ($)" type="number" step="0.01" min="0" className={inputClass} />

              <button
                onClick={handleSave}
                disabled={saving}
                className="w-full bg-brand-500 hover:bg-brand-400 disabled:opacity-50 text-white font-medium rounded-lg py-2.5 text-sm transition-all flex items-center justify-center gap-2"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                {saving ? 'Saving...' : editingId ? 'Update Order' : 'Create Order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-brand-400 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <ClipboardList className="w-12 h-12 text-surface-700 mx-auto mb-3" />
          <p className="text-surface-500 text-sm">No work orders yet. Create your first one!</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-surface-800">
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Ticket</th>
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Customer</th>
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider hidden sm:table-cell">Device</th>
                <th className="text-left py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Status</th>
                <th className="text-right py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider hidden sm:table-cell">Cost</th>
                <th className="text-right py-3 px-4 text-surface-400 font-medium text-xs uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((o) => (
                <tr key={o.id} className="border-b border-surface-800/50 hover:bg-surface-900/50 transition-colors">
                  <td className="py-3 px-4 text-surface-300 font-mono text-xs">{o.id.slice(0, 8).toUpperCase()}</td>
                  <td className="py-3 px-4">
                    <div className="text-white font-medium">{o.customer_name}</div>
                    <div className="text-surface-500 text-xs">{o.customer_email}</div>
                  </td>
                  <td className="py-3 px-4 text-surface-300 hidden sm:table-cell">{o.device_model}</td>
                  <td className="py-3 px-4">
                    <select
                      value={o.status}
                      onChange={(e) => handleStatusChange(o.id, e.target.value as WorkOrder['status'])}
                      className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-medium border appearance-none cursor-pointer focus:ring-1 focus:ring-brand-500/20 transition-all ${statusColor[o.status]}`}
                    >
                      {STATUSES.map((s) => <option key={s} value={s} className="bg-surface-900 text-white">{s}</option>)}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-right text-white hidden sm:table-cell">${o.total_cost.toFixed(2)}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => startEdit(o)} className="p-1.5 rounded-lg text-surface-400 hover:text-white hover:bg-surface-800 transition-all">
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(o.id)} className="p-1.5 rounded-lg text-surface-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
    

  );
  
}
