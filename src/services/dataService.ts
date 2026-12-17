import {
  ref,
  onValue,
  set,
  update,
  runTransaction,
  get,
  off,
} from 'firebase/database';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
} from 'firebase/auth';
import {
  AppNotification,
  AppSettings,
  CampusLocation,
  DemoDatabaseState,
  QueueReport,
  QueueToken,
  ReportStatus,
  ServiceCounter,
  ServiceFeedback,
  TokenStatus,
  UserProfile,
} from '../models/types';
import { getFirebaseClient } from './firebaseConfig';
import { createInitialSeedData } from './seedData';
import { calculateWaitingTime } from '../utils/queueCalculations';

const STORAGE_KEY = 'queueless_campus_demo_db_v1';
const SESSION_KEY = 'queueless_campus_session_uid_v1';
const CHANNEL_NAME = 'queueless_campus_sync_v1';

type Listener = (db: DemoDatabaseState) => void;

class QueueLessDataService {
  private listeners = new Set<Listener>();
  private channel: BroadcastChannel | null = null;
  private firebaseUnsubscribe: (() => void) | null = null;
  private cachedState: DemoDatabaseState;

  constructor() {
    this.cachedState = this.loadLocalDb();
    if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = () => {
        this.cachedState = this.loadLocalDb();
        this.emit();
      };
    }
    this.initRealtimeIfConfigured();
  }

  private loadLocalDb(): DemoDatabaseState {
    if (typeof window === 'undefined') return createInitialSeedData();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = createInitialSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as DemoDatabaseState;
      if (!parsed.locations || !parsed.settings) {
        const seed = createInitialSeedData();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch {
      const seed = createInitialSeedData();
      return seed;
    }
  }

  private saveLocalDb(next: DemoDatabaseState): void {
    this.cachedState = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues gracefully
      }
    }
    this.channel?.postMessage({ updatedAt: Date.now() });
    this.emit();
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.cachedState));
  }

  private initRealtimeIfConfigured(): void {
    const { configured, database } = getFirebaseClient();
    if (!configured || !database) return;

    const rootRef = ref(database, '/');
    const handler = onValue(rootRef, async (snapshot) => {
      const val = snapshot.val();
      if (!val || !val.locations) {
        // Seed RTDB once if empty
        const seed = createInitialSeedData();
        await set(rootRef, seed);
        this.cachedState = seed;
        this.emit();
      } else {
        this.cachedState = {
          ...createInitialSeedData(),
          ...val,
        };
        this.emit();
      }
    });

    this.firebaseUnsubscribe = () => {
      off(rootRef, 'value', handler);
    };
  }

  public isFirebaseMode(): boolean {
    return getFirebaseClient().configured;
  }

  public getState(): DemoDatabaseState {
    return this.cachedState;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.cachedState);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public dispose(): void {
    this.firebaseUnsubscribe?.();
    this.channel?.close();
  }

  // ---------------- Session & Auth ----------------

  public getSavedSessionUid(): string | null {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(SESSION_KEY);
  }

  public setSavedSessionUid(uid: string | null): void {
    if (typeof window === 'undefined') return;
    if (uid) {
      window.localStorage.setItem(SESSION_KEY, uid);
    } else {
      window.localStorage.removeItem(SESSION_KEY);
    }
  }

  public async loginDemo(role: 'student' | 'admin'): Promise<UserProfile> {
    const uid = role === 'admin' ? 'demo-admin-1' : 'demo-student-1';
    let user = this.cachedState.users[uid];
    if (!user) {
      user = createInitialSeedData().users[uid];
      const next: DemoDatabaseState = {
        ...this.cachedState,
        users: { ...this.cachedState.users, [uid]: user },
      };
      if (this.isFirebaseMode()) {
        this.cachedState = next;
        this.emit();
      } else {
        this.saveLocalDb(next);
      }
    }
    this.setSavedSessionUid(uid);
    return user;
  }

  public async registerStudent(input: {
    fullName: string;
    email: string;
    studentId: string;
    password: string;
  }): Promise<UserProfile> {
    const { configured, auth, database } = getFirebaseClient();
    const normalizedEmail = input.email.trim().toLowerCase();

    if (configured && auth && database) {
      const cred = await createUserWithEmailAndPassword(auth, normalizedEmail, input.password);
      const profile: UserProfile = {
        uid: cred.user.uid,
        fullName: input.fullName.trim(),
        email: normalizedEmail,
        studentId: input.studentId.trim().toUpperCase(),
        role: 'student',
        isDemo: false,
        createdAt: Date.now(),
      };
      await set(ref(database, `users/${profile.uid}`), profile);
      this.setSavedSessionUid(profile.uid);
      return profile;
    }

    const existing = Object.values(this.cachedState.users).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (existing) {
      throw new Error('An account with this college email already exists.');
    }

    const uid = `stu-${Date.now()}`;
    const profile: UserProfile & { password?: string } = {
      uid,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      studentId: input.studentId.trim().toUpperCase(),
      role: 'student',
      isDemo: true,
      createdAt: Date.now(),
      password: input.password,
    };

    const next: DemoDatabaseState = {
      ...this.cachedState,
      users: { ...this.cachedState.users, [uid]: profile },
    };
    this.saveLocalDb(next);
    this.setSavedSessionUid(uid);
    return profile;
  }

  public async loginWithEmail(
    email: string,
    password: string,
    expectedRole?: 'student' | 'admin'
  ): Promise<UserProfile> {
    const { configured, auth, database } = getFirebaseClient();
    const normalizedEmail = email.trim().toLowerCase();

    if (configured && auth && database) {
      const cred = await signInWithEmailAndPassword(auth, normalizedEmail, password);
      const snap = await get(ref(database, `users/${cred.user.uid}`));
      const profile = snap.val() as UserProfile | null;
      if (!profile) {
        throw new Error('User profile record not found in Realtime Database.');
      }
      if (expectedRole && profile.role !== expectedRole) {
        throw new Error(`This account is not authorized as ${expectedRole}.`);
      }
      this.setSavedSessionUid(profile.uid);
      return profile;
    }

    const match = Object.values(this.cachedState.users).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (!match) {
      throw new Error('No account found for this email. Try Demo Login or register a student account.');
    }
    if (match.password && match.password !== password) {
      throw new Error('Incorrect password. Please try again or use Forgot Password.');
    }
    if (expectedRole && match.role !== expectedRole) {
      throw new Error(`This account belongs to the ${match.role} role.`);
    }
    this.setSavedSessionUid(match.uid);
    return match;
  }

  public async resetPassword(email: string): Promise<string> {
    const { configured, auth } = getFirebaseClient();
    const normalizedEmail = email.trim().toLowerCase();
    if (configured && auth) {
      await sendPasswordResetEmail(auth, normalizedEmail);
      return 'Password reset link sent to your college email.';
    }
    const match = Object.values(this.cachedState.users).find(
      (u) => u.email.toLowerCase() === normalizedEmail
    );
    if (!match) {
      throw new Error('No registered demo account matches that email address.');
    }
    return `Demo password reset verified for ${normalizedEmail}. You can now sign in.`;
  }

  public async updateProfile(uid: string, updates: Partial<UserProfile>): Promise<UserProfile> {
    const { configured, database } = getFirebaseClient();
    const current = this.cachedState.users[uid];
    if (!current) throw new Error('User profile not found.');

    const updated = { ...current, ...updates };
    if (configured && database) {
      await update(ref(database, `users/${uid}`), updates);
    } else {
      this.saveLocalDb({
        ...this.cachedState,
        users: { ...this.cachedState.users, [uid]: updated },
      });
    }
    return updated;
  }

  public async logout(): Promise<void> {
    const { configured, auth } = getFirebaseClient();
    if (configured && auth) {
      await signOut(auth);
    }
    this.setSavedSessionUid(null);
  }

  // ---------------- Locations & Counters ----------------

  public async upsertLocation(
    location: Omit<CampusLocation, 'lastUpdatedAt'> & { lastUpdatedAt?: number }
  ): Promise<void> {
    const payload: CampusLocation = {
      ...location,
      lastUpdatedAt: Date.now(),
    };
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `locations/${payload.id}`), payload);
      return;
    }

    const nextCounters = { ...this.cachedState.serviceCounters };
    const hasCounter = Object.values(nextCounters).some((c) => c.locationId === payload.id);
    if (!hasCounter) {
      const cid = `${payload.id}-cnt-1`;
      nextCounters[cid] = {
        id: cid,
        locationId: payload.id,
        name: 'Counter 1',
        staffName: 'Duty Staff',
        isActive: true,
        serviceSpeedMultiplier: 1.0,
        currentTokenId: null,
        currentTokenNumber: null,
        updatedAt: Date.now(),
      };
    }

    this.saveLocalDb({
      ...this.cachedState,
      locations: { ...this.cachedState.locations, [payload.id]: payload },
      serviceCounters: nextCounters,
    });
  }

  public async removeLocation(locationId: string): Promise<void> {
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `locations/${locationId}`), null);
      return;
    }
    const nextLocations = { ...this.cachedState.locations };
    delete nextLocations[locationId];
    const nextCounters = { ...this.cachedState.serviceCounters };
    Object.keys(nextCounters).forEach((cid) => {
      if (nextCounters[cid].locationId === locationId) {
        delete nextCounters[cid];
      }
    });
    this.saveLocalDb({
      ...this.cachedState,
      locations: nextLocations,
      serviceCounters: nextCounters,
    });
  }

  public async adjustLocationQueueCount(locationId: string, deltaOrExact: number, isExact = false): Promise<void> {
    const state = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const loc = state.locations[locationId];
    if (!loc) return;
    const now = Date.now();
    const nextCount = Math.max(0, isExact ? deltaOrExact : loc.queueCount + deltaOrExact);
    const updated: CampusLocation = {
      ...loc,
      queueCount: nextCount,
      lastUpdatedAt: now,
    };

    const nextLocations = { ...state.locations, [locationId]: updated };
    const nextQueueTokens = { ...state.queueTokens };
    this.recomputeWaitingTokensForLocation(
      locationId,
      nextQueueTokens,
      nextLocations,
      state.serviceCounters
    );

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await update(ref(database), {
        [`locations/${locationId}/queueCount`]: nextCount,
        [`locations/${locationId}/lastUpdatedAt`]: now,
        queueTokens: nextQueueTokens,
      });
      return;
    }
    this.saveLocalDb({
      ...state,
      locations: nextLocations,
      queueTokens: nextQueueTokens,
    });
  }

  public async toggleLocationOpen(locationId: string, isOpen: boolean): Promise<void> {
    const loc = this.cachedState.locations[locationId];
    if (!loc) return;
    const now = Date.now();
    const updated: CampusLocation = { ...loc, isOpen, lastUpdatedAt: now };
    const { configured, database } = getFirebaseClient();

    let closedNotif: AppNotification | null = null;
    if (!isOpen) {
      const nid = `notif-${now}`;
      closedNotif = {
        id: nid,
        targetUid: 'all_students',
        locationId,
        type: 'queue_closed',
        title: `${loc.name} Queue Closed`,
        message: `${loc.name} is temporarily closed by Campus Admin. Check Smart Recommendations for open alternatives.`,
        read: false,
        createdAt: now,
      };
    }

    if (configured && database) {
      const updates: Record<string, unknown> = {
        [`locations/${locationId}/isOpen`]: isOpen,
        [`locations/${locationId}/lastUpdatedAt`]: now,
      };
      if (closedNotif) {
        updates[`notifications/${closedNotif.id}`] = closedNotif;
      }
      await update(ref(database), updates);
    } else {
      const nextNotifs = { ...this.cachedState.notifications };
      if (closedNotif) {
        nextNotifs[closedNotif.id] = closedNotif;
      }
      this.saveLocalDb({
        ...this.cachedState,
        locations: { ...this.cachedState.locations, [locationId]: updated },
        notifications: nextNotifs,
      });
    }
  }

  public async upsertCounter(counter: ServiceCounter): Promise<void> {
    const payload = { ...counter, updatedAt: Date.now() };
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `serviceCounters/${payload.id}`), payload);
      return;
    }
    this.saveLocalDb({
      ...this.cachedState,
      serviceCounters: { ...this.cachedState.serviceCounters, [payload.id]: payload },
    });
  }

  // ---------------- Virtual Queue & Tokens ----------------

  public findTokenByIdentifier(rawInput: string): QueueToken | null {
    const trimmed = rawInput.trim();
    if (!trimmed) return null;

    // Always read latest persisted state in localStorage mode
    const state = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const tokens = Object.values(state.queueTokens || {});
    if (tokens.length === 0) return null;

    const candidates = new Set<string>();
    candidates.add(trimmed);

    // Support structured QR payloads (JSON or delimited formats)
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      try {
        const parsed = JSON.parse(trimmed) as Record<string, unknown>;
        ['tokenId', 'tokenNumber', 'verificationCode', 'id', 'code'].forEach((key) => {
          const val = parsed[key];
          if (typeof val === 'string' && val.trim()) {
            candidates.add(val.trim());
          }
        });
      } catch {
        // Not valid JSON; continue with plain string matching
      }
    }

    if (trimmed.includes('|')) {
      trimmed.split('|').forEach((part) => {
        if (part.trim()) candidates.add(part.trim());
      });
    }

    const normalize = (s: string) => s.toUpperCase().replace(/[\s-]+/g, '');

    for (const candidate of candidates) {
      const upper = candidate.toUpperCase();
      const compact = normalize(candidate);

      const exact = tokens.find(
        (t) =>
          t.id.toUpperCase() === upper ||
          t.tokenNumber.toUpperCase() === upper ||
          t.verificationCode.toUpperCase() === upper
      );
      if (exact) return exact;

      const normalizedMatch = tokens.find(
        (t) =>
          normalize(t.tokenNumber) === compact ||
          normalize(t.verificationCode) === compact
      );
      if (normalizedMatch) return normalizedMatch;
    }

    return null;
  }

  private recomputeWaitingTokensForLocation(
    locationId: string,
    nextQueueTokens: Record<string, QueueToken>,
    nextLocations: Record<string, CampusLocation>,
    nextCounters: Record<string, ServiceCounter>
  ): void {
    const locObj = nextLocations[locationId];
    if (!locObj) return;
    const locCounters = Object.values(nextCounters).filter((c) => c.locationId === locationId);

    const waitingAtLoc = Object.values(nextQueueTokens)
      .filter(
        (t) =>
          t.locationId === locationId &&
          (t.status === 'Waiting' || t.status === 'Approaching')
      )
      .sort((a, b) => a.createdAt - b.createdAt);

    const calledOrServingCount = Object.values(nextQueueTokens).filter(
      (t) =>
        t.locationId === locationId &&
        (t.status === 'Called' || t.status === 'Serving')
    ).length;

    const walkInAhead = Math.max(
      0,
      locObj.queueCount - waitingAtLoc.length - calledOrServingCount
    );

    waitingAtLoc.forEach((wt, idx) => {
      const pos = walkInAhead + idx + 1;
      const peopleAhead = Math.max(0, pos - 1);
      const pred = calculateWaitingTime(
        peopleAhead,
        locObj.avgServiceTimeMin || 2,
        locCounters,
        locObj.isOpen
      );
      nextQueueTokens[wt.id] = {
        ...wt,
        position: pos,
        estimatedWaitMin: pred.estimatedMinutes,
        status: pos <= 2 ? 'Approaching' : 'Waiting',
      };
    });
  }

  public async joinVirtualQueue(input: {
    locationId: string;
    student: UserProfile;
    notes?: string;
  }): Promise<QueueToken> {
    const initialState = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const initialLocation = initialState.locations[input.locationId];
    if (!initialLocation) throw new Error('Selected campus location was not found.');
    if (!initialLocation.isOpen) throw new Error(`${initialLocation.name} is currently closed.`);

    const initialLocCounters = Object.values(initialState.serviceCounters).filter(
      (c) => c.locationId === initialLocation.id
    );
    const activeCounters = initialLocCounters.filter((c) => c.isActive);
    if (activeCounters.length === 0) {
      throw new Error(`No active counters are open at ${initialLocation.name}.`);
    }

    // Prevent duplicate active tokens for same student + location
    const activeStatuses: TokenStatus[] = ['Waiting', 'Approaching', 'Called', 'Serving'];
    const existingActive = Object.values(initialState.queueTokens || {}).find(
      (t) =>
        t.studentUid === input.student.uid &&
        t.locationId === initialLocation.id &&
        activeStatuses.includes(t.status)
    );
    if (existingActive) {
      throw new Error(
        `You already have an active token (${existingActive.tokenNumber}) for ${initialLocation.name}.`
      );
    }

    const { configured, database } = getFirebaseClient();
    let sequenceNumber = (initialState.tokenCounters?.[initialLocation.id] || 100) + 1;

    if (configured && database) {
      const seqRef = ref(database, `tokenCounters/${initialLocation.id}`);
      const txResult = await runTransaction(seqRef, (curr) => (curr || 100) + 1);
      sequenceNumber = txResult.snapshot.val() || sequenceNumber;
    }

    // Guarantee unique tokenNumber across existing tokens
    const existingNumbers = new Set(
      Object.values(initialState.queueTokens || {}).map((t) => t.tokenNumber.toUpperCase())
    );
    while (existingNumbers.has(`${initialLocation.code}-${sequenceNumber}`.toUpperCase())) {
      sequenceNumber += 1;
    }

    let verificationCode = `QLC-${initialLocation.code}${sequenceNumber}-${Math.random()
      .toString(36)
      .substring(2, 6)
      .toUpperCase()}`;

    try {
      const res = await fetch('/api/tokens/allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locationCode: initialLocation.code,
          sequenceNumber,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.verificationCode) {
          verificationCode = data.verificationCode;
        }
      }
    } catch {
      // Safe fallback already generated locally
    }

    // Re-read latest state after async call
    const state = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const location = state.locations[input.locationId] || initialLocation;
    const locCounters = Object.values(state.serviceCounters || {}).filter(
      (c) => c.locationId === location.id
    );

    const peopleAhead = location.queueCount;
    const history = Object.values(state.predictionHistory || {}).filter(
      (h) => h.locationId === location.id
    );
    const pred = calculateWaitingTime(
      peopleAhead,
      location.avgServiceTimeMin,
      locCounters,
      location.isOpen,
      history
    );

    const now = Date.now();
    const tokenId = `tok-${now}-${Math.random().toString(36).slice(2, 6)}`;
    const tokenNumber = `${location.code}-${sequenceNumber}`;
    const position = peopleAhead + 1;

    const newToken: QueueToken = {
      id: tokenId,
      tokenNumber,
      verificationCode,
      locationId: location.id,
      locationName: location.name,
      studentUid: input.student.uid,
      studentName: input.student.fullName,
      studentId: input.student.studentId,
      counterId: null,
      counterName: null,
      position,
      initialQueueAhead: peopleAhead,
      estimatedWaitMin: pred.estimatedMinutes,
      status: position <= 2 ? 'Approaching' : 'Waiting',
      notes: input.notes?.trim() || '',
      createdAt: now,
      calledAt: null,
      completedAt: null,
    };

    const notifId = `notif-${now}`;
    const newNotif: AppNotification = {
      id: notifId,
      targetUid: input.student.uid,
      locationId: location.id,
      tokenId,
      type: 'token_created',
      title: `Token Issued: ${tokenNumber}`,
      message: `You are #${position} in queue at ${location.name}. Estimated wait: ${pred.estimatedMinutes} min.`,
      read: false,
      createdAt: now,
    };

    if (configured && database) {
      this.cachedState = {
        ...state,
        tokenCounters: { ...state.tokenCounters, [location.id]: sequenceNumber },
        queueTokens: { ...state.queueTokens, [tokenId]: newToken },
        locations: {
          ...state.locations,
          [location.id]: {
            ...location,
            queueCount: location.queueCount + 1,
            lastUpdatedAt: now,
          },
        },
        notifications: { ...state.notifications, [notifId]: newNotif },
      };
      await update(ref(database), {
        [`queueTokens/${tokenId}`]: newToken,
        [`locations/${location.id}/queueCount`]: location.queueCount + 1,
        [`locations/${location.id}/lastUpdatedAt`]: now,
        [`notifications/${notifId}`]: newNotif,
      });
    } else {
      this.saveLocalDb({
        ...state,
        tokenCounters: { ...state.tokenCounters, [location.id]: sequenceNumber },
        queueTokens: { ...state.queueTokens, [tokenId]: newToken },
        locations: {
          ...state.locations,
          [location.id]: {
            ...location,
            queueCount: location.queueCount + 1,
            lastUpdatedAt: now,
          },
        },
        notifications: { ...state.notifications, [notifId]: newNotif },
      });
    }

    return newToken;
  }

  public async updateTokenStatus(
    tokenId: string,
    status: TokenStatus,
    counterId?: string | null
  ): Promise<void> {
    const state = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const token = state.queueTokens[tokenId];
    if (!token) return;

    const now = Date.now();
    const loc = state.locations[token.locationId];
    const counter = counterId ? state.serviceCounters[counterId] : null;
    const wasActive = ['Waiting', 'Approaching', 'Called', 'Serving'].includes(token.status);
    const isNowTerminal = ['Completed', 'Cancelled', 'Missed'].includes(status);

    const nextQueueTokens = { ...state.queueTokens };
    const nextLocations = { ...state.locations };
    const nextCounters = { ...state.serviceCounters };
    const nextNotifs = { ...state.notifications };
    const nextPredHistory = { ...state.predictionHistory };

    // If assigning a counter that currently holds a previous Called/Serving token, complete that previous token cleanly
    if (
      counter &&
      !isNowTerminal &&
      counter.currentTokenId &&
      counter.currentTokenId !== token.id &&
      nextQueueTokens[counter.currentTokenId] &&
      ['Called', 'Serving'].includes(nextQueueTokens[counter.currentTokenId].status)
    ) {
      const prevTok = nextQueueTokens[counter.currentTokenId];
      nextQueueTokens[prevTok.id] = {
        ...prevTok,
        status: 'Completed',
        position: 0,
        completedAt: now,
        actualWaitMin: Math.max(1, Math.round((now - prevTok.createdAt) / 60000)),
      };
      if (loc) {
        nextLocations[loc.id] = {
          ...nextLocations[loc.id],
          queueCount: Math.max(0, nextLocations[loc.id].queueCount - 1),
          lastUpdatedAt: now,
        };
      }
    }

    const actualWaitMin =
      status === 'Completed' || status === 'Serving'
        ? Math.max(1, Math.round((now - token.createdAt) / 60000))
        : token.actualWaitMin ?? null;

    const updatedToken: QueueToken = {
      ...token,
      status,
      counterId: counter ? counter.id : token.counterId ?? null,
      counterName: counter ? counter.name : token.counterName ?? null,
      position: status === 'Called' || status === 'Serving' || isNowTerminal ? 0 : token.position,
      calledAt: status === 'Called' || status === 'Serving' ? token.calledAt || now : token.calledAt,
      completedAt: isNowTerminal ? now : token.completedAt,
      actualWaitMin,
    };

    nextQueueTokens[tokenId] = updatedToken;

    if (nextLocations[token.locationId] && wasActive && isNowTerminal) {
      nextLocations[token.locationId] = {
        ...nextLocations[token.locationId],
        queueCount: Math.max(0, nextLocations[token.locationId].queueCount - 1),
        lastUpdatedAt: now,
      };
    }

    if (counter) {
      nextCounters[counter.id] = {
        ...counter,
        currentTokenId: isNowTerminal ? null : token.id,
        currentTokenNumber: isNowTerminal ? null : token.tokenNumber,
        updatedAt: now,
      };
    } else if (token.counterId && isNowTerminal && nextCounters[token.counterId]) {
      nextCounters[token.counterId] = {
        ...nextCounters[token.counterId],
        currentTokenId: null,
        currentTokenNumber: null,
        updatedAt: now,
      };
    }

    // Record prediction accuracy entry when a token completes
    if (status === 'Completed' && actualWaitMin !== null) {
      const predId = `pred-${now}`;
      nextPredHistory[predId] = {
        id: predId,
        locationId: token.locationId,
        locationName: token.locationName,
        predictedWaitMin: token.estimatedWaitMin,
        actualWaitMin,
        queueAheadAtIssue: Math.max(1, token.initialQueueAhead),
        activeCounters: Object.values(nextCounters).filter(
          (c) => c.locationId === token.locationId && c.isActive
        ).length || 1,
        recordedAt: now,
        isDemoSample: false,
      };
    }

    // Notify student about status transitions
    if (
      status === 'Called' ||
      status === 'Serving' ||
      status === 'Approaching' ||
      status === 'Completed' ||
      status === 'Cancelled' ||
      status === 'Missed'
    ) {
      const nid = `notif-${now}-${Math.random().toString(36).slice(2, 5)}`;
      const titleMap: Record<string, string> = {
        Called: `Token Called: ${token.tokenNumber}`,
        Serving: `Now Serving: ${token.tokenNumber}`,
        Approaching: `Your Turn Is Approaching (${token.tokenNumber})`,
        Completed: `Service Completed: ${token.tokenNumber}`,
        Cancelled: `Token Cancelled: ${token.tokenNumber}`,
        Missed: `Token Marked Missed: ${token.tokenNumber}`,
      };
      const msgMap: Record<string, string> = {
        Called: `Please proceed to ${updatedToken.counterName || 'the assigned counter'} at ${token.locationName}.`,
        Serving: `Your token ${token.tokenNumber} is currently being served at ${token.locationName}.`,
        Approaching: `You are next in line at ${token.locationName}. Please head toward the counter area.`,
        Completed: `Thank you for using QueueLess Campus at ${token.locationName}. You can rate your experience in Profile.`,
        Cancelled: `Your virtual token at ${token.locationName} has been cancelled.`,
        Missed: `Your token ${token.tokenNumber} at ${token.locationName} was marked missed.`,
      };
      nextNotifs[nid] = {
        id: nid,
        targetUid: token.studentUid,
        locationId: token.locationId,
        tokenId: token.id,
        type:
          status === 'Called' || status === 'Serving'
            ? 'token_called'
            : status === 'Approaching'
            ? 'turn_approaching'
            : 'token_completed',
        title: titleMap[status],
        message: msgMap[status],
        read: false,
        createdAt: now,
      };
    }

    // Recompute remaining waiting tokens at this location
    this.recomputeWaitingTokensForLocation(
      token.locationId,
      nextQueueTokens,
      nextLocations,
      nextCounters
    );

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      this.cachedState = {
        ...state,
        queueTokens: nextQueueTokens,
        locations: nextLocations,
        serviceCounters: nextCounters,
        notifications: nextNotifs,
        predictionHistory: nextPredHistory,
      };
      await update(ref(database), {
        queueTokens: nextQueueTokens,
        locations: nextLocations,
        serviceCounters: nextCounters,
        notifications: nextNotifs,
        predictionHistory: nextPredHistory,
      });
    } else {
      this.saveLocalDb({
        ...state,
        queueTokens: nextQueueTokens,
        locations: nextLocations,
        serviceCounters: nextCounters,
        notifications: nextNotifs,
        predictionHistory: nextPredHistory,
      });
    }
  }

  public async callNextToken(locationId: string, counterId: string): Promise<QueueToken | null> {
    const state = this.isFirebaseMode() ? this.cachedState : this.loadLocalDb();
    const candidates = Object.values(state.queueTokens)
      .filter(
        (t) =>
          t.locationId === locationId &&
          (t.status === 'Waiting' || t.status === 'Approaching')
      )
      .sort((a, b) => a.createdAt - b.createdAt);

    if (candidates.length === 0) return null;
    const nextToken = candidates[0];
    await this.updateTokenStatus(nextToken.id, 'Called', counterId);
    return this.cachedState.queueTokens[nextToken.id] || nextToken;
  }

  // ---------------- Reports ----------------

  public async submitReport(input: {
    locationId: string;
    student: UserProfile;
    category: QueueReport['category'];
    description: string;
    imageDataUrl?: string | null;
  }): Promise<QueueReport> {
    const state = this.cachedState;
    const loc = state.locations[input.locationId];
    if (!loc) throw new Error('Location not found.');
    const now = Date.now();
    const id = `rep-${now}`;
    const report: QueueReport = {
      id,
      locationId: loc.id,
      locationName: loc.name,
      studentUid: input.student.uid,
      studentName: input.student.fullName,
      studentId: input.student.studentId,
      category: input.category,
      description: input.description.trim(),
      imageDataUrl: input.imageDataUrl || null,
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
    };

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `queueReports/${id}`), report);
    } else {
      this.saveLocalDb({
        ...state,
        queueReports: { ...state.queueReports, [id]: report },
      });
    }
    return report;
  }

  public async updateReportStatus(
    reportId: string,
    status: ReportStatus,
    adminNote?: string
  ): Promise<void> {
    const state = this.cachedState;
    const rep = state.queueReports[reportId];
    if (!rep) return;
    const now = Date.now();
    const updated: QueueReport = {
      ...rep,
      status,
      adminNote: adminNote?.trim() || rep.adminNote,
      updatedAt: now,
    };

    const nid = `notif-${now}`;
    const notif: AppNotification = {
      id: nid,
      targetUid: rep.studentUid,
      locationId: rep.locationId,
      type: 'report_updated',
      title: `Report ${status}: ${rep.locationName}`,
      message:
        adminNote?.trim() ||
        `Your "${rep.category}" report for ${rep.locationName} was marked as ${status}.`,
      read: false,
      createdAt: now,
    };

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await update(ref(database), {
        [`queueReports/${reportId}`]: updated,
        [`notifications/${nid}`]: notif,
      });
    } else {
      this.saveLocalDb({
        ...state,
        queueReports: { ...state.queueReports, [reportId]: updated },
        notifications: { ...state.notifications, [nid]: notif },
      });
    }
  }

  // ---------------- Notifications ----------------

  public async sendAnnouncement(input: {
    title: string;
    message: string;
    locationId?: string;
    targetUid?: string;
  }): Promise<AppNotification> {
    const now = Date.now();
    const id = `notif-${now}`;
    const notif: AppNotification = {
      id,
      targetUid: input.targetUid || 'all_students',
      locationId: input.locationId,
      type: 'admin_announcement',
      title: input.title.trim(),
      message: input.message.trim(),
      read: false,
      createdAt: now,
    };

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `notifications/${id}`), notif);
    } else {
      this.saveLocalDb({
        ...this.cachedState,
        notifications: { ...this.cachedState.notifications, [id]: notif },
      });
    }

    // Attempt server-side FCM broadcast scaffold (reports honest config status)
    try {
      await fetch('/api/notifications/fcm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: notif.title, message: notif.message }),
      });
    } catch {
      // In-app notification already persisted
    }

    return notif;
  }

  public async markNotificationRead(id: string): Promise<void> {
    const notif = this.cachedState.notifications[id];
    if (!notif || notif.read) return;
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await update(ref(database, `notifications/${id}`), { read: true });
    } else {
      this.saveLocalDb({
        ...this.cachedState,
        notifications: {
          ...this.cachedState.notifications,
          [id]: { ...notif, read: true },
        },
      });
    }
  }

  public async markAllNotificationsRead(uid: string): Promise<void> {
    const next = { ...this.cachedState.notifications };
    Object.values(next).forEach((n) => {
      if (n.targetUid === uid || n.targetUid === 'all_students') {
        next[n.id] = { ...n, read: true };
      }
    });
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, 'notifications'), next);
    } else {
      this.saveLocalDb({ ...this.cachedState, notifications: next });
    }
  }

  public async clearNotificationsForUser(uid: string): Promise<void> {
    const next = { ...this.cachedState.notifications };
    Object.values(next).forEach((n) => {
      if (n.targetUid === uid || n.targetUid === 'all_students') {
        delete next[n.id];
      }
    });
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, 'notifications'), next);
    } else {
      this.saveLocalDb({ ...this.cachedState, notifications: next });
    }
  }

  // ---------------- Feedback & Settings ----------------

  public async submitFeedback(input: {
    token: QueueToken;
    student: UserProfile;
    rating: number;
    comment: string;
    serviceQualityIssue?: string;
  }): Promise<ServiceFeedback> {
    const now = Date.now();
    const id = `fb-${now}`;
    const fb: ServiceFeedback = {
      id,
      tokenId: input.token.id,
      tokenNumber: input.token.tokenNumber,
      locationId: input.token.locationId,
      locationName: input.token.locationName,
      studentUid: input.student.uid,
      studentName: input.student.fullName,
      rating: input.rating,
      comment: input.comment.trim(),
      serviceQualityIssue: input.serviceQualityIssue?.trim() || undefined,
      createdAt: now,
    };

    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, `feedback/${id}`), fb);
    } else {
      this.saveLocalDb({
        ...this.cachedState,
        feedback: { ...this.cachedState.feedback, [id]: fb },
      });
    }
    return fb;
  }

  public async updateSettings(settings: AppSettings): Promise<void> {
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, 'settings'), settings);
    } else {
      this.saveLocalDb({ ...this.cachedState, settings });
    }
  }

  public async resetDemoData(): Promise<void> {
    const seed = createInitialSeedData();
    const { configured, database } = getFirebaseClient();
    if (configured && database) {
      await set(ref(database, '/'), seed);
    } else {
      this.saveLocalDb(seed);
    }
  }
}

export const dataService = new QueueLessDataService();
