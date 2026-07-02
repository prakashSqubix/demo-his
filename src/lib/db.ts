import type { ServiceItem } from '@/api/modules/emr';

export const DB_NAME = 'HIS_DB';
export const DB_VERSION = 2;
export const DEPARTMENT_STORE = 'departments';
export const RECOMMENDED_MEDS_STORE = 'recommended_medications';

export interface RecommendedMedication {
  /** Medicine name — also the IndexedDB keyPath */
  name: string;
  /** Number of times this doctor has prescribed this medicine */
  count: number;
  /** ISO timestamp of latest prescription */
  lastPrescribed: string;
  /**
   * Full ServiceItem snapshot captured at the time of last prescription.
   * Used to auto-fill dosage / unit / doseForm when re-selecting.
   */
  serviceItem?: ServiceItem;
}

export const openDB = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(DEPARTMENT_STORE)) {
        db.createObjectStore(DEPARTMENT_STORE);
      }
      if (!db.objectStoreNames.contains(RECOMMENDED_MEDS_STORE)) {
        db.createObjectStore(RECOMMENDED_MEDS_STORE, { keyPath: 'name' });
      }
    };
  });
};

export const getCachedDepartments = async (): Promise<any | null> => {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
        const tx = db.transaction(DEPARTMENT_STORE, 'readonly');
        const store = tx.objectStore(DEPARTMENT_STORE);
        const request = store.get('all');

        request.onsuccess = () => resolve(request.result ? request.result : null);
        request.onerror = () => resolve(null);
    });
  } catch (e) {
    console.error('Error reading from DB', e);
    return null;
  }
};

export const setCachedDepartments = async (data: any) => {
  try {
    const db = await openDB();
    const tx = db.transaction(DEPARTMENT_STORE, 'readwrite');
    const store = tx.objectStore(DEPARTMENT_STORE);
    store.put(data, 'all');
  } catch (e) {
    console.error('Error writing to DB', e);
  }
};

export const clearCachedDepartments = async () => {
   try {
    const db = await openDB();
    const tx = db.transaction(DEPARTMENT_STORE, 'readwrite');
    const store = tx.objectStore(DEPARTMENT_STORE);
    store.delete('all');
  } catch (e) {
    console.error('Error clearing DB', e);
  }
};

// ─── Recommended Medications ────────────────────────────────────────────────

/**
 * Record a medicine prescription.
 * Stores the full ServiceItem so dosage details can be restored on re-selection.
 * Call every time a doctor selects / saves a medication in a prescription.
 */
export const incrementMedPrescriptionCount = async (item: ServiceItem): Promise<void> => {
  const name = item?.serviceName?.trim();
  if (!name) return;
  try {
    const db = await openDB();
    const tx = db.transaction(RECOMMENDED_MEDS_STORE, 'readwrite');
    const store = tx.objectStore(RECOMMENDED_MEDS_STORE);

    return new Promise((resolve, reject) => {
      const getReq = store.get(name);
      getReq.onsuccess = () => {
        const existing: RecommendedMedication | undefined = getReq.result;
        const updated: RecommendedMedication = {
          name,
          count: (existing?.count ?? 0) + 1,
          lastPrescribed: new Date().toISOString(),
          serviceItem: item,   // always overwrite with the latest snapshot
        };
        const putReq = store.put(updated);
        putReq.onsuccess = () => resolve();
        putReq.onerror = () => reject(putReq.error);
      };
      getReq.onerror = () => reject(getReq.error);
    });
  } catch (e) {
    console.error('Error incrementing med count', e);
  }
};

/**
 * Returns all previously prescribed medications sorted by count descending.
 * Includes medicines prescribed even once (count >= 1).
 */
export const getGenerallyRecommendedMeds = async (): Promise<RecommendedMedication[]> => {
  try {
    const db = await openDB();
    const tx = db.transaction(RECOMMENDED_MEDS_STORE, 'readonly');
    const store = tx.objectStore(RECOMMENDED_MEDS_STORE);

    return new Promise((resolve, reject) => {
      const request = store.getAll();
      request.onsuccess = () => {
        const all: RecommendedMedication[] = request.result ?? [];
        resolve(all.sort((a, b) => b.count - a.count));
      };
      request.onerror = () => reject(request.error);
    });
  } catch (e) {
    console.error('Error reading recommended meds', e);
    return [];
  }
};
