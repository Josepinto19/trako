import { useState } from 'react';
import { supabase } from '../lib/supabaseClient'; // Asegúrate de tener tu cliente configurado

export default function CreateOrderForm({ userId, onOrderCreated }) {
  const [title, setTitle] = useState('');

  const handleCreate = async () => {
    const { data, error } = await supabase
      .from('work_orders')
      .insert([{ title, user_id: userId }]);

    if (error) {
      alert("Error al crear: " + error.message);
    } else {
      onOrderCreated(); // Refresca la lista
      setTitle('');
    }
  };

  return (
    <div className="p-4 bg-white rounded shadow">
      <input 
        value={title} 
        onChange={(e) => setTitle(e.target.value)} 
        placeholder="Título de la orden"
        className="border p-2 w-full mb-2"
      />
      <button onClick={handleCreate} className="bg-blue-600 text-white p-2 rounded">
        Crear Orden
      </button>
    </div>
  );
}