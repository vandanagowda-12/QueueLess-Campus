export type UserRole = 'student' | 'admin';

export type CongestionLevel = 'Low' | 'Moderate' | 'High' | 'Critical';

export type TokenStatus =
  | 'Waiting'
  | 'Approaching'
  | 'Called'
  | 'Serving'
  | 'Completed'
  | 'Cancelled'
  | 'Missed';

export type ReportCategory =
  | 'Incorrect queue count'
  | 'Long waiting time'
  | 'Closed service'
  | 'Service delay'
  | 'Other queue-related problem';

export type ReportStatus = 'Pending' | 'Approved' | 'Rejected' | 'Resolved';

export type NotificationType =
  | 'token_created'
  | 'position_changed'
  | 'turn_approaching'
  | 'token_called'
  | 'queue_delay'
  | 'queue_closed'
  | 'token_completed'
  | 'report_updated'
  | 'admin_announcement';

export type AnalyticsPeriod = 'today' | 'week' | 'month';

export type ScreenId =
  | 'splash'
  | 'welcome'
  | 'login'
  | 'register'
  | 'student_home'
  | 'student_explore'
  | 'student_location_details'
  | 'student_live_monitoring'
  | 'student_wait_prediction'
  | 'student_recommendations'
  | 'student_join_queue'
  | 'student_ticket'
  | 'student_tokens'
  | 'student_qr'
  | 'student_notifications'
  | 'student_reports'
  | 'student_profile'
  | 'admin_login'
  | 'admin_dashboard'
  | 'admin_locations'
  | 'admin_queue'
  | 'admin_verify'
  | 'admin_reports'
  | 'admin_notifications'
  | 'admin_analytics'
  | 'admin_feedback'
  | 'admin_settings';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  role: UserRole;
  department?: string;
  isDemo: boolean;
  createdAt: number;
}

export interface CampusLocation {
  id: string;
  name: string;
  code: string;
  category: 'Dining' | 'Printing' | 'Administration' | 'Academic' | 'Finance' | 'Campus Service';
  building: string;
  description: string;
  operatingHours: string;
  queueCount: number;
  avgServiceTimeMin: number;
  isOpen: boolean;
  imageUrl?: string;
  lastUpdatedAt: number;
  dataSourceMode: 'manual-admin' | 'future-sensor-ready';
  sensorIntegrationNote?: string;
}

export interface ServiceCounter {
  id: string;
  locationId: string;
  name: string;
  staffName: string;
  isActive: boolean;
  serviceSpeedMultiplier: number; // 1.0 = standard speed
  currentTokenId?: string | null;
  currentTokenNumber?: string | null;
  updatedAt: number;
}

export interface QueueToken {
  id: string;
  tokenNumber: string;
  verificationCode: string; // Secure identifier for QR code, no sensitive student info
  locationId: string;
  locationName: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  counterId?: string | null;
  counterName?: string | null;
  position: number;
  initialQueueAhead: number;
  estimatedWaitMin: number;
  status: TokenStatus;
  notes?: string;
  createdAt: number;
  calledAt?: number | null;
  completedAt?: number | null;
  actualWaitMin?: number | null;
}

export interface QueueReport {
  id: string;
  locationId: string;
  locationName: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  category: ReportCategory;
  description: string;
  imageDataUrl?: string | null;
  status: ReportStatus;
  adminNote?: string;
  createdAt: number;
  updatedAt: number;
}

export interface QueueHistoryEntry {
  id: string;
  locationId: string;
  locationName: string;
  periodBucket: 'today' | 'week' | 'month';
  label: string;
  avgQueueCount: number;
  avgWaitMin: number;
  completedTokens: number;
  cancelledTokens: number;
  peakHour: string;
  recordedAt: number;
  isDemoSample: boolean;
}

export interface PredictionHistoryEntry {
  id: string;
  locationId: string;
  locationName: string;
  predictedWaitMin: number;
  actualWaitMin: number;
  queueAheadAtIssue: number;
  activeCounters: number;
  recordedAt: number;
  isDemoSample: boolean;
}

export interface AppNotification {
  id: string;
  targetUid: string; // specific uid or 'all_students'
  locationId?: string;
  tokenId?: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: number;
}

export interface ServiceFeedback {
  id: string;
  tokenId: string;
  tokenNumber: string;
  locationId: string;
  locationName: string;
  studentUid: string;
  studentName: string;
  rating: number; // 1 to 5
  comment: string;
  serviceQualityIssue?: string;
  createdAt: number;
}

export interface CongestionThresholds {
  lowMax: number; // <= lowMax -> Low
  moderateMax: number; // <= moderateMax -> Moderate
  highMax: number; // <= highMax -> High, > highMax -> Critical
}

export interface AppSettings {
  thresholds: CongestionThresholds;
  sensorApiEndpointConfigured: boolean;
  lastDemoResetAt: number;
}

export interface DemoDatabaseState {
  users: Record<string, UserProfile & { password?: string }>;
  locations: Record<string, CampusLocation>;
  serviceCounters: Record<string, ServiceCounter>;
  queueTokens: Record<string, QueueToken>;
  queueReports: Record<string, QueueReport>;
  queueHistory: Record<string, QueueHistoryEntry>;
  predictionHistory: Record<string, PredictionHistoryEntry>;
  notifications: Record<string, AppNotification>;
  feedback: Record<string, ServiceFeedback>;
  settings: AppSettings;
  tokenCounters: Record<string, number>;
}
