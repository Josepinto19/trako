export interface WorkOrder {
  id: string;
  user_id: string;
  customer_name: string;
  customer_email: string;
  device_model: string;
  status: 'Pending' | 'In Progress' | 'Ready' | 'Picked Up';
  total_cost: number;
  created_at: string;
  updated_at: string;
}

export interface Part {
  id: string;
  user_id: string;
  name: string;
  category: string;
  quantity: number;
  price: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationTemplate {
  id: string;
  user_id: string;
  template_type: 'receipt_confirmation' | 'device_ready';
  subject: string;
  body: string;
  updated_at: string;
}

export interface UserSettings {
  id: string;
  user_id: string;
  business_email: string | null;
  email_notifications_enabled: boolean;
  onboarding_completed: boolean;
  created_at: string;
}
