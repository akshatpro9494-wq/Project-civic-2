import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { VERIFIED_RESOURCES_SEED } from '@/data/verifiedResourcesSeed';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase';
import type { ProblemCategory, VerifiedResource } from '@/types';
import { IntegrationUnavailableError, type ServiceAvailability } from './errors';

export interface ResourceQuery {
  category?: ProblemCategory;
  jurisdiction?: string;
  searchText?: string;
  includeInactive?: boolean;
}

export interface ResourceRepository {
  getAvailability(): ServiceAvailability;
  searchResources(query: ResourceQuery): Promise<VerifiedResource[]>;
}

export const stage1ResourceRepository: ResourceRepository = {
  getAvailability() {
    return {
      configured: false,
      stageNote: 'Verified public resource registry will be populated in Stage 2+.',
    };
  },
  async searchResources() {
    throw new IntegrationUnavailableError('ResourceRepository');
  },
};

function normalizeDocToResource(id: string, d: Record<string, unknown>): VerifiedResource {
  return {
    id,
    name: String(d.name ?? ''),
    category: (d.category as ProblemCategory) ?? 'other',
    purpose: String(d.purpose ?? ''),
    jurisdiction: String(d.jurisdiction ?? 'All India'),
    officialUrl: String(d.officialUrl ?? 'https://112.gov.in/'),
    registrationUrl: typeof d.registrationUrl === 'string' && d.registrationUrl ? d.registrationUrl : undefined,
    helplineNumber: typeof d.helplineNumber === 'string' && d.helplineNumber ? d.helplineNumber : undefined,
    sourceUrl: String(d.sourceUrl ?? d.officialUrl ?? 'https://112.gov.in/'),
    verificationDate: String(d.verificationDate ?? '2026-12-06'),
    descriptionEn: String(d.descriptionEn ?? d.description ?? ''),
    descriptionHi: String(d.descriptionHi ?? d.description ?? ''),
    active: d.active !== false,
    description: String(d.descriptionEn ?? d.description ?? ''),
  };
}

function filterResources(items: VerifiedResource[], q: ResourceQuery): VerifiedResource[] {
  const search = q.searchText?.trim().toLowerCase() ?? '';
  const jur = q.jurisdiction?.trim().toLowerCase() ?? '';

  return items.filter((item) => {
    if (!q.includeInactive && !item.active) return false;
    if (q.category && item.category !== q.category) return false;
    if (jur && !item.jurisdiction.toLowerCase().includes(jur)) return false;
    if (search) {
      const haystack = [
        item.name,
        item.purpose,
        item.jurisdiction,
        item.descriptionEn,
        item.descriptionHi,
        item.helplineNumber ?? '',
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(search)) return false;
    }
    return true;
  });
}

export const firestoreResourceRepository = {
  getAvailability(): ServiceAvailability {
    return {
      configured: true,
      stageNote: 'Verified official resources backed by Firestore with curated fallback.',
    };
  },

  async listAllResources(includeInactive = false): Promise<{
    items: VerifiedResource[];
    source: 'firestore' | 'seed_fallback';
  }> {
    const path = 'verified_resources';
    try {
      const colRef = collection(db, path);
      const q = includeInactive
        ? query(colRef, limit(100))
        : query(colRef, where('active', '==', true), limit(100));
      const snaps = await getDocs(q);
      if (snaps.empty) {
        return {
          items: includeInactive
            ? VERIFIED_RESOURCES_SEED
            : VERIFIED_RESOURCES_SEED.filter((r) => r.active),
          source: 'seed_fallback',
        };
      }
      const items = snaps.docs.map((snap) => normalizeDocToResource(snap.id, snap.data()));
      return { items, source: 'firestore' };
    } catch {
      // Keep verified emergency & public resources accessible even if offline or rules reject unseeded read
      return {
        items: includeInactive
          ? VERIFIED_RESOURCES_SEED
          : VERIFIED_RESOURCES_SEED.filter((r) => r.active),
        source: 'seed_fallback',
      };
    }
  },

  async searchResources(q: ResourceQuery): Promise<VerifiedResource[]> {
    const { items } = await this.listAllResources(Boolean(q.includeInactive));
    return filterResources(items, q);
  },

  async resolveResourcesByIds(ids: string[]): Promise<VerifiedResource[]> {
    if (ids.length === 0) return [];
    const { items } = await this.listAllResources(false);
    const byId = new Map(items.map((r) => [r.id, r]));
    // Fall back to curated seed if Firestore hasn't been seeded by admin yet
    for (const seed of VERIFIED_RESOURCES_SEED) {
      if (!byId.has(seed.id)) byId.set(seed.id, seed);
    }
    return ids.map((id) => byId.get(id)).filter((r): r is VerifiedResource => Boolean(r && r.active));
  },

  async seedDefaultResources(adminUid: string): Promise<number> {
    let seededCount = 0;
    for (const resource of VERIFIED_RESOURCES_SEED) {
      const path = `verified_resources/${resource.id}`;
      try {
        const ref = doc(db, 'verified_resources', resource.id);
        const existing = await getDoc(ref);
        if (!existing.exists()) {
          await setDoc(ref, {
            id: resource.id,
            name: resource.name,
            category: resource.category,
            purpose: resource.purpose,
            jurisdiction: resource.jurisdiction,
            officialUrl: resource.officialUrl,
            ...(resource.registrationUrl ? { registrationUrl: resource.registrationUrl } : {}),
            ...(resource.helplineNumber ? { helplineNumber: resource.helplineNumber } : {}),
            sourceUrl: resource.sourceUrl,
            verificationDate: resource.verificationDate,
            descriptionEn: resource.descriptionEn,
            descriptionHi: resource.descriptionHi,
            active: resource.active,
            updatedByUid: adminUid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          seededCount++;
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }
    return seededCount;
  },

  async upsertResource(
    adminUid: string,
    resource: Omit<VerifiedResource, 'description' | 'verifiedAtIso'>,
  ): Promise<void> {
    const safeId = resource.id.replace(/[^a-zA-Z0-9_-]/g, '-').toLowerCase().slice(0, 128);
    const path = `verified_resources/${safeId}`;
    const ref = doc(db, 'verified_resources', safeId);

    const payload: Record<string, unknown> = {
      name: resource.name.trim().slice(0, 200),
      category: resource.category,
      purpose: resource.purpose.trim().slice(0, 600),
      jurisdiction: resource.jurisdiction.trim().slice(0, 200),
      officialUrl: resource.officialUrl.trim().slice(0, 500),
      sourceUrl: resource.sourceUrl.trim().slice(0, 500),
      verificationDate: resource.verificationDate.trim().slice(0, 40),
      descriptionEn: resource.descriptionEn.trim().slice(0, 1000),
      descriptionHi: resource.descriptionHi.trim().slice(0, 1000),
      active: Boolean(resource.active),
      updatedByUid: adminUid,
    };
    if (resource.registrationUrl?.trim()) {
      payload.registrationUrl = resource.registrationUrl.trim().slice(0, 500);
    }
    if (resource.helplineNumber?.trim()) {
      payload.helplineNumber = resource.helplineNumber.trim().slice(0, 60);
    }

    try {
      const existing = await getDoc(ref);
      if (!existing.exists()) {
        await setDoc(ref, {
          id: safeId,
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  },
};
