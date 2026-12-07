import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type {
  AssistantStructuredResponse,
  CitizenReport,
  GrievanceDraft,
  GrievanceStatus,
  LanguageCode,
} from '@/types';
import type { AssistantMessage } from './aiProvider';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface SavedConversationRecord {
  id: string;
  ownerId: string;
  title: string;
  language: LanguageCode;
  messages: AssistantMessage[];
  latestAnalysis?: AssistantStructuredResponse['analysis'];
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ReportRepository {
  getAvailability(): ServiceAvailability;
  listUserDrafts(uid: string): Promise<GrievanceDraft[]>;
  saveDraft(uid: string, draft: GrievanceDraft): Promise<void>;
  updateStatus(uid: string, draftId: string, status: GrievanceStatus): Promise<void>;
}

export const stage1ReportRepository: ReportRepository = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Firestore report persistence is disabled in Stage 1.',
    };
  },
  async listUserDrafts() {
    throw new IntegrationUnavailableError('ReportRepository');
  },
  async saveDraft() {
    throw new IntegrationUnavailableError('ReportRepository');
  },
  async updateStatus() {
    throw new IntegrationUnavailableError('ReportRepository');
  },
};

function toIsoString(val: unknown): string {
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as Timestamp).toDate === 'function') {
    return (val as Timestamp).toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `rep_${Date.now()}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        out[k] = stripUndefined(v as Record<string, unknown>);
      } else {
        out[k] = v;
      }
    }
  }
  return out as T;
}

export const firestoreReportRepository = {
  getAvailability(): ServiceAvailability {
    return {
      configured: true,
      stageNote: 'Connected to Cloud Firestore private user report storage.',
    };
  },

  async listReports(uid: string): Promise<CitizenReport[]> {
    const path = `users/${uid}/reports`;
    try {
      const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(50));
      const snaps = await getDocs(q);
      return snaps.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          ownerId: String(d.ownerId ?? uid),
          title: String(d.title ?? 'Untitled report'),
          category: d.category ?? 'other',
          secondaryCategories: Array.isArray(d.secondaryCategories) ? d.secondaryCategories : [],
          urgency: d.urgency ?? 'routine',
          problemSummary: String(d.problemSummary ?? ''),
          description: String(d.description ?? ''),
          actionSteps: Array.isArray(d.actionSteps) ? d.actionSteps : [],
          verifiedResourceIds: Array.isArray(d.verifiedResourceIds) ? d.verifiedResourceIds : [],
          grievanceDraft: d.grievanceDraft ?? undefined,
          status: d.status ?? 'local_draft',
          officialReferenceNumber: d.officialReferenceNumber ?? undefined,
          sharedAnonymouslyToCommunity: Boolean(d.sharedAnonymouslyToCommunity),
          createdAtIso: toIsoString(d.createdAt),
          updatedAtIso: toIsoString(d.updatedAt),
        } as CitizenReport;
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getReport(uid: string, reportId: string): Promise<CitizenReport | null> {
    const safeId = sanitizeId(reportId);
    const path = `users/${uid}/reports/${safeId}`;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'reports', safeId));
      if (!snap.exists()) return null;
      const d = snap.data();
      return {
        id: snap.id,
        ownerId: String(d.ownerId ?? uid),
        title: String(d.title ?? 'Untitled report'),
        category: d.category ?? 'other',
        secondaryCategories: Array.isArray(d.secondaryCategories) ? d.secondaryCategories : [],
        urgency: d.urgency ?? 'routine',
        problemSummary: String(d.problemSummary ?? ''),
        description: String(d.description ?? ''),
        actionSteps: Array.isArray(d.actionSteps) ? d.actionSteps : [],
        verifiedResourceIds: Array.isArray(d.verifiedResourceIds) ? d.verifiedResourceIds : [],
        grievanceDraft: d.grievanceDraft ?? undefined,
        status: d.status ?? 'local_draft',
        officialReferenceNumber: d.officialReferenceNumber ?? undefined,
        sharedAnonymouslyToCommunity: Boolean(d.sharedAnonymouslyToCommunity),
        createdAtIso: toIsoString(d.createdAt),
        updatedAtIso: toIsoString(d.updatedAt),
      } as CitizenReport;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async saveReport(
    uid: string,
    report: Omit<CitizenReport, 'ownerId' | 'createdAtIso' | 'updatedAtIso'>,
  ): Promise<string> {
    const safeId = sanitizeId(report.id);
    const path = `users/${uid}/reports/${safeId}`;
    const ref = doc(db, 'users', uid, 'reports', safeId);

    try {
      const existing = await getDoc(ref);
      const basePayload = stripUndefined({
        id: safeId,
        ownerId: uid,
        title: report.title.slice(0, 240),
        category: report.category,
        secondaryCategories: (report.secondaryCategories ?? []).slice(0, 4),
        urgency: report.urgency,
        problemSummary: report.problemSummary.slice(0, 4000),
        description: report.description.slice(0, 5000),
        actionSteps: (report.actionSteps ?? []).slice(0, 3),
        verifiedResourceIds: (report.verifiedResourceIds ?? []).slice(0, 10),
        grievanceDraft: report.grievanceDraft,
        status: report.status,
        officialReferenceNumber: report.officialReferenceNumber?.slice(0, 120) || undefined,
        sharedAnonymouslyToCommunity: Boolean(report.sharedAnonymouslyToCommunity),
      });

      if (!existing.exists()) {
        await setDoc(ref, {
          ...basePayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const updatePayload = { ...basePayload };
        delete (updatePayload as { id?: string }).id;
        delete (updatePayload as { ownerId?: string }).ownerId;
        await updateDoc(ref, {
          ...updatePayload,
          updatedAt: serverTimestamp(),
        });
      }
      return safeId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async updateReportStatus(
    uid: string,
    reportId: string,
    status: GrievanceStatus,
    officialReferenceNumber?: string,
  ): Promise<void> {
    const safeId = sanitizeId(reportId);
    const path = `users/${uid}/reports/${safeId}`;
    try {
      const ref = doc(db, 'users', uid, 'reports', safeId);
      const payload: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (officialReferenceNumber !== undefined) {
        payload.officialReferenceNumber = officialReferenceNumber.slice(0, 120);
      }
      await updateDoc(ref, payload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteReport(uid: string, reportId: string): Promise<void> {
    const safeId = sanitizeId(reportId);
    const path = `users/${uid}/reports/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'reports', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async listSavedConversations(uid: string): Promise<SavedConversationRecord[]> {
    const path = `users/${uid}/conversations`;
    try {
      const q = query(collection(db, path), orderBy('updatedAt', 'desc'), limit(25));
      const snaps = await getDocs(q);
      return snaps.docs.map((snap) => {
        const d = snap.data();
        return {
          id: snap.id,
          ownerId: String(d.ownerId ?? uid),
          title: String(d.title ?? 'Saved conversation'),
          language: d.language ?? 'en',
          messages: Array.isArray(d.messages) ? d.messages : [],
          latestAnalysis: d.latestAnalysis ?? undefined,
          createdAtIso: toIsoString(d.createdAt),
          updatedAtIso: toIsoString(d.updatedAt),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async saveConversation(
    uid: string,
    conv: {
      id: string;
      title: string;
      language: LanguageCode;
      messages: AssistantMessage[];
      latestAnalysis?: AssistantStructuredResponse['analysis'];
    },
  ): Promise<string> {
    const safeId = sanitizeId(conv.id);
    const path = `users/${uid}/conversations/${safeId}`;
    const ref = doc(db, 'users', uid, 'conversations', safeId);
    try {
      const existing = await getDoc(ref);
      const base = stripUndefined({
        id: safeId,
        ownerId: uid,
        title: conv.title.slice(0, 200),
        language: conv.language,
        messages: conv.messages.slice(-50),
        latestAnalysis: conv.latestAnalysis,
      });
      if (!existing.exists()) {
        await setDoc(ref, {
          ...base,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          title: base.title,
          language: base.language,
          messages: base.messages,
          ...(base.latestAnalysis ? { latestAnalysis: base.latestAnalysis } : {}),
          updatedAt: serverTimestamp(),
        });
      }
      return safeId;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },

  async deleteConversation(uid: string, convId: string): Promise<void> {
    const safeId = sanitizeId(convId);
    const path = `users/${uid}/conversations/${safeId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'conversations', safeId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },
};
