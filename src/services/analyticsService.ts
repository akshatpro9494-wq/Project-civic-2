import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type { ProblemCategory, UrgencyState } from '@/types';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface CommunityCategoryAggregate {
  category: ProblemCategory;
  count: number;
}

export interface CommunityTimelinePoint {
  date: string;
  count: number;
}

export interface CommunityAnalyticsSnapshot {
  totalAnonymizedReports: number;
  byCategory: CommunityCategoryAggregate[];
  overTime: CommunityTimelinePoint[];
  availableStates: string[];
  updatedAtIso: string;
}

export interface AnalyticsService {
  getAvailability(): ServiceAvailability;
  getCommunitySnapshot(stateFilter?: string): Promise<CommunityAnalyticsSnapshot>;
}

export const stage1AnalyticsService: AnalyticsService = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Community analytics will be aggregated from Firestore in Stage 2+.',
    };
  },
  async getCommunitySnapshot() {
    throw new IntegrationUnavailableError('AnalyticsService');
  },
};

const ALL_CATEGORIES: ProblemCategory[] = [
  'civic_issues',
  'public_safety',
  'health_awareness',
  'education',
  'other',
];

export const firestoreAnalyticsService: AnalyticsService = {
  getAvailability() {
    return {
      configured: true,
      stageNote: 'Privacy-safe anonymized community aggregates stored in Firestore.',
    };
  },

  async getCommunitySnapshot(stateFilter?: string): Promise<CommunityAnalyticsSnapshot> {
    const path = 'community_reports';
    try {
      const q = query(
        collection(db, path),
        where('sourceType', '==', 'voluntary_citizen'),
        limit(500),
      );
      const snaps = await getDocs(q);
      const rawDocs = snaps.docs.map((s) => s.data());

      const stateSet = new Set<string>();
      for (const d of rawDocs) {
        if (typeof d.state === 'string' && d.state.trim()) {
          stateSet.add(d.state.trim());
        }
      }

      const filtered = stateFilter
        ? rawDocs.filter((d) => String(d.state ?? '').toLowerCase() === stateFilter.toLowerCase())
        : rawDocs;

      const categoryCounts = new Map<ProblemCategory, number>();
      for (const c of ALL_CATEGORIES) categoryCounts.set(c, 0);

      const dateCounts = new Map<string, number>();

      for (const d of filtered) {
        const cat = (d.category as ProblemCategory) ?? 'other';
        categoryCounts.set(cat, (categoryCounts.get(cat) ?? 0) + 1);
        const dateBucket = typeof d.dateBucket === 'string' ? d.dateBucket : '';
        if (dateBucket) {
          dateCounts.set(dateBucket, (dateCounts.get(dateBucket) ?? 0) + 1);
        }
      }

      const byCategory: CommunityCategoryAggregate[] = ALL_CATEGORIES.map((category) => ({
        category,
        count: categoryCounts.get(category) ?? 0,
      }));

      const overTime: CommunityTimelinePoint[] = Array.from(dateCounts.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count }));

      return {
        totalAnonymizedReports: filtered.length,
        byCategory,
        overTime,
        availableStates: Array.from(stateSet).sort(),
        updatedAtIso: new Date().toISOString(),
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  },
};

/**
 * Publishes ONLY privacy-safe aggregate fields (no name, no precise address, no description, no user ID).
 */
export async function publishAnonymizedCommunityEntry(entry: {
  entryId: string;
  category: ProblemCategory;
  urgency: UrgencyState;
  state: string;
  district?: string;
}): Promise<void> {
  const safeId = entry.entryId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  const path = `community_reports/${safeId}`;
  const dateBucket = new Date().toISOString().slice(0, 10);

  try {
    await setDoc(doc(db, 'community_reports', safeId), {
      id: safeId,
      category: entry.category,
      urgency: entry.urgency,
      state: (entry.state || 'Unspecified').trim().slice(0, 100),
      ...(entry.district?.trim() ? { district: entry.district.trim().slice(0, 100) } : {}),
      dateBucket,
      sourceType: 'voluntary_citizen',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
