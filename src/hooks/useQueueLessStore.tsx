import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppNotification,
  DemoDatabaseState,
  ScreenId,
  UserProfile,
} from '../models/types';
import { dataService } from '../services/dataService';

export const STUDENT_SCREENS: ScreenId[] = [
  'student_home',
  'student_explore',
  'student_location_details',
  'student_live_monitoring',
  'student_wait_prediction',
  'student_recommendations',
  'student_join_queue',
  'student_ticket',
  'student_tokens',
  'student_qr',
  'student_notifications',
  'student_reports',
  'student_profile',
];

export const ADMIN_SCREENS: ScreenId[] = [
  'admin_dashboard',
  'admin_locations',
  'admin_queue',
  'admin_verify',
  'admin_reports',
  'admin_notifications',
  'admin_analytics',
  'admin_feedback',
  'admin_settings',
];

interface ToastMessage {
  id: string;
  title: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface NavigateOptions {
  locationId?: string;
  tokenId?: string;
  adminLocTab?: 'locations' | 'counters';
  adminQueueTab?: 'queues' | 'tokens';
  studentProfileSection?: 'profile' | 'feedback';
}

interface QueueLessContextValue {
  db: DemoDatabaseState;
  currentUser: UserProfile | null;
  screen: ScreenId;
  selectedLocationId: string;
  selectedTokenId: string | null;
  adminLocTab: 'locations' | 'counters';
  setAdminLocTab: (tab: 'locations' | 'counters') => void;
  adminQueueTab: 'queues' | 'tokens';
  setAdminQueueTab: (tab: 'queues' | 'tokens') => void;
  studentProfileSection: 'profile' | 'feedback';
  setStudentProfileSection: (section: 'profile' | 'feedback') => void;
  isFirebaseMode: boolean;
  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (title: string, message: string, tone?: ToastMessage['tone']) => void;
  navigate: (screen: ScreenId, options?: NavigateOptions) => void;
  setSelectedLocationId: (id: string) => void;
  setSelectedTokenId: (id: string | null) => void;
  loginDemo: (role: 'student' | 'admin') => Promise<void>;
  loginWithEmail: (email: string, password: string, expectedRole?: 'student' | 'admin') => Promise<void>;
  registerStudent: (input: {
    fullName: string;
    email: string;
    studentId: string;
    password: string;
  }) => Promise<void>;
  resetPassword: (email: string) => Promise<string>;
  updateCurrentProfile: (updates: Partial<UserProfile>) => Promise<void>;
  logout: () => Promise<void>;
  resetDemoData: () => Promise<void>;
  userNotifications: AppNotification[];
  unreadCount: number;
  browserNotificationPermission: NotificationPermission | 'unsupported';
  requestBrowserNotificationPermission: () => Promise<void>;
}

const QueueLessContext = createContext<QueueLessContextValue | null>(null);

export const QueueLessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DemoDatabaseState>(() => dataService.getState());
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const uid = dataService.getSavedSessionUid();
    if (!uid) return null;
    return dataService.getState().users[uid] || null;
  });
  const [screen, setScreen] = useState<ScreenId>('splash');
  const [selectedLocationId, setSelectedLocationId] = useState<string>('canteen');
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [adminLocTab, setAdminLocTab] = useState<'locations' | 'counters'>('locations');
  const [adminQueueTab, setAdminQueueTab] = useState<'queues' | 'tokens'>('queues');
  const [studentProfileSection, setStudentProfileSection] = useState<'profile' | 'feedback'>('profile');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [browserPerm, setBrowserPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const seenNotificationIdsRef = useRef<Set<string>>(
    new Set(Object.keys(dataService.getState().notifications || {}))
  );

  const showToast = useCallback(
    (title: string, message: string, tone: ToastMessage['tone'] = 'info') => {
      const id = `toast-${Date.now()}`;
      setToast({ id, title, message, tone });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  // Splash screen auto-navigation preserving active role session
  useEffect(() => {
    if (screen !== 'splash') return;
    const timer = window.setTimeout(() => {
      if (currentUser) {
        setScreen(currentUser.role === 'admin' ? 'admin_dashboard' : 'student_home');
      } else {
        setScreen('welcome');
      }
    }, 950);
    return () => window.clearTimeout(timer);
  }, [screen, currentUser]);

  // Enforce strict role separation whenever session or screen changes
  useEffect(() => {
    if (screen === 'splash') return;
    if (!currentUser) {
      if (ADMIN_SCREENS.includes(screen)) {
        setScreen('admin_login');
      } else if (STUDENT_SCREENS.includes(screen)) {
        setScreen('welcome');
      }
      return;
    }
    if (currentUser.role === 'student' && ADMIN_SCREENS.includes(screen)) {
      setScreen('student_home');
    } else if (currentUser.role === 'admin' && STUDENT_SCREENS.includes(screen)) {
      setScreen('admin_dashboard');
    }
  }, [currentUser, screen]);

  // Subscribe to real-time data changes
  useEffect(() => {
    const unsub = dataService.subscribe((nextDb) => {
      setDb(nextDb);

      // Sync currentUser from DB
      const savedUid = dataService.getSavedSessionUid();
      if (savedUid && nextDb.users[savedUid]) {
        setCurrentUser(nextDb.users[savedUid]);
      } else if (!savedUid) {
        setCurrentUser(null);
      }

      // Surface newly arrived unread notifications as non-blocking alerts
      if (savedUid) {
        const incoming = Object.values(nextDb.notifications || {})
          .filter(
            (n) =>
              !n.read &&
              (n.targetUid === savedUid || n.targetUid === 'all_students') &&
              !seenNotificationIdsRef.current.has(n.id)
          )
          .sort((a, b) => b.createdAt - a.createdAt);

        if (incoming.length > 0) {
          incoming.forEach((n) => seenNotificationIdsRef.current.add(n.id));
          const latest = incoming[0];
          const tone =
            latest.type === 'token_called' || latest.type === 'turn_approaching'
              ? 'warning'
              : latest.type === 'queue_closed'
              ? 'error'
              : 'success';
          showToast(latest.title, latest.message, tone);

          if (
            typeof window !== 'undefined' &&
            'Notification' in window &&
            window.Notification.permission === 'granted'
          ) {
            try {
              new window.Notification(latest.title, { body: latest.message });
            } catch {
              // Ignore browser notification restrictions inside iframes
            }
          }
        }
      }
    });
    return unsub;
  }, [showToast]);

  const navigate = useCallback(
    (nextScreen: ScreenId, options?: NavigateOptions) => {
      // Role-based access check before changing route
      if (!currentUser) {
        if (ADMIN_SCREENS.includes(nextScreen)) {
          showToast(
            'Admin Login Required',
            'Please sign in with an administrator account to access Admin Control Centre.',
            'warning'
          );
          setScreen('admin_login');
          return;
        }
        if (STUDENT_SCREENS.includes(nextScreen)) {
          showToast(
            'Student Login Required',
            'Please sign in with a student account to view student queues.',
            'warning'
          );
          setScreen('login');
          return;
        }
      } else if (currentUser.role === 'student' && ADMIN_SCREENS.includes(nextScreen)) {
        showToast(
          'Access Restricted',
          'Student accounts cannot open Admin Control Centre or management tools.',
          'error'
        );
        setScreen('student_home');
        return;
      } else if (currentUser.role === 'admin' && STUDENT_SCREENS.includes(nextScreen)) {
        showToast(
          'Admin Session Active',
          'Sign out to switch to a Student account.',
          'info'
        );
        setScreen('admin_dashboard');
        return;
      }

      if (options?.locationId) setSelectedLocationId(options.locationId);
      if (options?.tokenId !== undefined) setSelectedTokenId(options.tokenId);
      if (options?.adminLocTab) setAdminLocTab(options.adminLocTab);
      if (options?.adminQueueTab) setAdminQueueTab(options.adminQueueTab);
      if (options?.studentProfileSection) {
        setStudentProfileSection(options.studentProfileSection);
      } else if (nextScreen === 'student_profile') {
        setStudentProfileSection('profile');
      }

      setScreen(nextScreen);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [currentUser, showToast]
  );

  const loginDemo = useCallback(
    async (role: 'student' | 'admin') => {
      const user = await dataService.loginDemo(role);
      setCurrentUser(user);
      setScreen(user.role === 'admin' ? 'admin_dashboard' : 'student_home');
      showToast(
        user.role === 'admin' ? 'Admin Demo Session Active' : 'Student Demo Session Active',
        `Signed in as ${user.fullName} (Demonstration Mode).`,
        'info'
      );
    },
    [showToast]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string, expectedRole?: 'student' | 'admin') => {
      const user = await dataService.loginWithEmail(email, password, expectedRole);
      setCurrentUser(user);
      setScreen(user.role === 'admin' ? 'admin_dashboard' : 'student_home');
      showToast('Welcome Back', `Signed in as ${user.fullName}.`, 'success');
    },
    [showToast]
  );

  const registerStudent = useCallback(
    async (input: { fullName: string; email: string; studentId: string; password: string }) => {
      const user = await dataService.registerStudent(input);
      setCurrentUser(user);
      setScreen('student_home');
      showToast('Registration Complete', `Welcome to QueueLess Campus, ${user.fullName}!`, 'success');
    },
    [showToast]
  );

  const resetPassword = useCallback(async (email: string) => {
    return dataService.resetPassword(email);
  }, []);

  const updateCurrentProfile = useCallback(
    async (updates: Partial<UserProfile>) => {
      if (!currentUser) return;
      const updated = await dataService.updateProfile(currentUser.uid, updates);
      setCurrentUser(updated);
      showToast('Profile Updated', 'Your student profile details were saved.', 'success');
    },
    [currentUser, showToast]
  );

  const logout = useCallback(async () => {
    await dataService.logout();
    setCurrentUser(null);
    setSelectedTokenId(null);
    setScreen('welcome');
  }, []);

  const resetDemoData = useCallback(async () => {
    await dataService.resetDemoData();
    setSelectedTokenId(null);
    seenNotificationIdsRef.current = new Set(
      Object.keys(dataService.getState().notifications || {})
    );
    showToast(
      'Demo Data Reset',
      'All queues, tokens, reports, and analytics have been restored to initial demonstration values.',
      'info'
    );
  }, [showToast]);

  const requestBrowserNotificationPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setBrowserPerm('unsupported');
      return;
    }
    const perm = await window.Notification.requestPermission();
    setBrowserPerm(perm);
    if (perm === 'granted') {
      showToast('Browser Alerts Enabled', 'You will receive browser alerts when your token updates.', 'success');
    }
  }, [showToast]);

  const userNotifications = useMemo(() => {
    if (!currentUser) return [];
    return Object.values(db.notifications || {})
      .filter(
        (n) => n.targetUid === currentUser.uid || n.targetUid === 'all_students'
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  }, [db.notifications, currentUser]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const value: QueueLessContextValue = {
    db,
    currentUser,
    screen,
    selectedLocationId,
    selectedTokenId,
    adminLocTab,
    setAdminLocTab,
    adminQueueTab,
    setAdminQueueTab,
    studentProfileSection,
    setStudentProfileSection,
    isFirebaseMode: dataService.isFirebaseMode(),
    toast,
    dismissToast,
    showToast,
    navigate,
    setSelectedLocationId,
    setSelectedTokenId,
    loginDemo,
    loginWithEmail,
    registerStudent,
    resetPassword,
    updateCurrentProfile,
    logout,
    resetDemoData,
    userNotifications,
    unreadCount,
    browserNotificationPermission: browserPerm,
    requestBrowserNotificationPermission,
  };

  return <QueueLessContext.Provider value={value}>{children}</QueueLessContext.Provider>;
};

export function useQueueLess(): QueueLessContextValue {
  const ctx = useContext(QueueLessContext);
  if (!ctx) throw new Error('useQueueLess must be used within QueueLessProvider');
  return ctx;
}
