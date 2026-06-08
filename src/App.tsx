import { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { supabase } from './lib/supabase';
import AuthScreen from './components/AuthScreen';
import OnboardingWizard from './components/OnboardingWizard';
import TrialGate from './components/TrialGate';
import Layout from './components/Layout';
import WorkOrders from './components/WorkOrders';
import PartsInventory from './components/PartsInventory';
import NotificationsEditor from './components/NotificationsEditor';

function AppInner() {
  const { user, loading: authLoading } = useAuth();
  const [onboardingCompleted, setOnboardingCompleted] = useState(false);
  const [emailEnabled, setEmailEnabled] = useState(false);
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [activeTab, setActiveTab] = useState('work-orders');

  useEffect(() => {
    if (!user) {
      setCheckingOnboarding(false);
      return;
    }

    supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.onboarding_completed) {
          setOnboardingCompleted(true);
          setEmailEnabled(data.email_notifications_enabled);
        }
        setCheckingOnboarding(false);
      });
  }, [user]);

  if (authLoading || checkingOnboarding) {
    return (
      <div className="min-h-screen bg-surface-950 flex items-center justify-center">
        <div className="w-6 h-6 border-2 border-brand-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <AuthScreen />;
  if (!onboardingCompleted) {
    return <OnboardingWizard onComplete={() => { setOnboardingCompleted(true); }} />;
  }

  const createdAt = new Date(user.created_at);
  const now = new Date();
  const diffMs = now.getTime() - createdAt.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const trialDaysLeft = Math.max(0, 15 - diffDays);
  const trialExpired = diffDays >= 16;

  if (trialExpired) return <TrialGate />;

  return (
    <Layout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      trialDaysLeft={trialDaysLeft}
      emailEnabled={emailEnabled}
    >
      {activeTab === 'work-orders' && <WorkOrders />}
      {activeTab === 'parts' && <PartsInventory />}
      {activeTab === 'notifications' && <NotificationsEditor />}
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
