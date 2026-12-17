import React from 'react';
import {
  ADMIN_SCREENS,
  STUDENT_SCREENS,
  QueueLessProvider,
  useQueueLess,
} from './hooks/useQueueLessStore';
import { ToastBanner } from './components/ToastBanner';

// Auth & Onboarding
import { SplashScreen } from './pages/SplashScreen';
import { WelcomeScreen } from './pages/WelcomeScreen';
import { LoginScreen } from './pages/LoginScreen';
import { RegisterScreen } from './pages/RegisterScreen';

// Student Screens
import { StudentHomePage } from './pages/StudentHomePage';
import { ExploreLocationsPage } from './pages/ExploreLocationsPage';
import { LocationDetailsPage } from './pages/LocationDetailsPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { WaitPredictionPage } from './pages/WaitPredictionPage';
import { SmartRecommendationsPage } from './pages/SmartRecommendationsPage';
import { JoinQueuePage } from './pages/JoinQueuePage';
import { DigitalTicketPage } from './pages/DigitalTicketPage';
import { MyTokensPage } from './pages/MyTokensPage';
import { QRVerificationPage } from './pages/QRVerificationPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ProfilePage } from './pages/ProfilePage';

// Admin Screens
import { AdminLoginPage } from './pages/AdminLoginPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLocationsPage } from './pages/AdminLocationsPage';
import { AdminQueuePage } from './pages/AdminQueuePage';
import { AdminVerifyTokenPage } from './pages/AdminVerifyTokenPage';
import { AdminReportsPage } from './pages/AdminReportsPage';
import { AdminNotificationsPage } from './pages/AdminNotificationsPage';
import { AdminAnalyticsPage } from './pages/AdminAnalyticsPage';
import { AdminFeedbackPage } from './pages/AdminFeedbackPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';

function ScreenRouter() {
  const { screen, currentUser } = useQueueLess();

  // Route protection fallback if unauthenticated on internal screen
  if (
    !currentUser &&
    !['splash', 'welcome', 'login', 'register', 'admin_login'].includes(screen)
  ) {
    return ADMIN_SCREENS.includes(screen) ? <AdminLoginPage /> : <WelcomeScreen />;
  }

  // Strict role guard: student accounts cannot render Admin screens
  if (currentUser && currentUser.role !== 'admin' && ADMIN_SCREENS.includes(screen)) {
    return <StudentHomePage />;
  }

  // Strict role guard: admin accounts remain in Admin Dashboard interface
  if (currentUser && currentUser.role === 'admin' && STUDENT_SCREENS.includes(screen)) {
    return <AdminDashboardPage />;
  }

  switch (screen) {
    case 'splash':
      return <SplashScreen />;
    case 'welcome':
      return <WelcomeScreen />;
    case 'login':
      return <LoginScreen />;
    case 'register':
      return <RegisterScreen />;
    case 'student_home':
      return <StudentHomePage />;
    case 'student_explore':
      return <ExploreLocationsPage />;
    case 'student_location_details':
      return <LocationDetailsPage />;
    case 'student_live_monitoring':
      return <LiveMonitoringPage />;
    case 'student_wait_prediction':
      return <WaitPredictionPage />;
    case 'student_recommendations':
      return <SmartRecommendationsPage />;
    case 'student_join_queue':
      return <JoinQueuePage />;
    case 'student_ticket':
      return <DigitalTicketPage />;
    case 'student_tokens':
      return <MyTokensPage />;
    case 'student_qr':
      return <QRVerificationPage />;
    case 'student_notifications':
      return <NotificationsPage />;
    case 'student_reports':
      return <ReportsPage />;
    case 'student_profile':
      return <ProfilePage />;
    case 'admin_login':
      return <AdminLoginPage />;
    case 'admin_dashboard':
      return <AdminDashboardPage />;
    case 'admin_locations':
      return <AdminLocationsPage />;
    case 'admin_queue':
      return <AdminQueuePage />;
    case 'admin_verify':
      return <AdminVerifyTokenPage />;
    case 'admin_reports':
      return <AdminReportsPage />;
    case 'admin_notifications':
      return <AdminNotificationsPage />;
    case 'admin_analytics':
      return <AdminAnalyticsPage />;
    case 'admin_feedback':
      return <AdminFeedbackPage />;
    case 'admin_settings':
      return <AdminSettingsPage />;
    default:
      return <WelcomeScreen />;
  }
}

export default function App() {
  return (
    <QueueLessProvider>
      <ToastBanner />
      <ScreenRouter />
    </QueueLessProvider>
  );
}
