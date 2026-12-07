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
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import {
  BrandKit,
  ContentHistoryRecord,
  PhotoAsset,
  PlannerItem,
  StudioProject,
} from '../types/studio';
import { StudioTemplate } from '../systems/templatePresets';

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export const studioRepo = {
  async ensureUserProfile(uid: string, email: string, displayName?: string | null): Promise<void> {
    const path = `users/${uid}`;
    const userRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          uid,
          email: email.slice(0, 254),
          displayName: (displayName || email.split('@')[0] || 'Dampingcare Team').slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async listProjects(uid: string): Promise<StudioProject[]> {
    const path = `users/${uid}/projects`;
    try {
      const q = query(
        collection(db, 'users', uid, 'projects'),
        where('ownerId', '==', uid),
        orderBy('updatedAt', 'desc'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as StudioProject),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveProject(uid: string, project: StudioProject): Promise<StudioProject> {
    const path = `users/${uid}/projects/${project.id}`;
    const docRef = doc(db, 'users', uid, 'projects', project.id);
    const sanitizedSlides = project.slides.slice(0, 15).map((s) => ({
      id: s.id,
      name: s.name,
      width: s.width,
      height: s.height,
      backgroundColor: s.backgroundColor || '#FFFFFF',
      fabricJson: stripUndefined(s.fabricJson || { version: '7.4.0', objects: [] }),
    }));

    try {
      const existing = await getDoc(docRef);
      if (!existing.exists()) {
        await setDoc(docRef, {
          id: project.id,
          ownerId: uid,
          title: project.title.trim().slice(0, 180) || 'Proyek Dampingcare',
          platform: project.platform,
          category: project.category.slice(0, 80),
          region: project.region,
          slides: sanitizedSlides,
          caption: (project.caption || '').slice(0, 5000),
          hashtags: (project.hashtags || []).slice(0, 30),
          favorite: Boolean(project.favorite),
          status: project.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(docRef, {
          title: project.title.trim().slice(0, 180) || 'Proyek Dampingcare',
          platform: project.platform,
          category: project.category.slice(0, 80),
          region: project.region,
          slides: sanitizedSlides,
          caption: (project.caption || '').slice(0, 5000),
          hashtags: (project.hashtags || []).slice(0, 30),
          favorite: Boolean(project.favorite),
          status: project.status,
          updatedAt: serverTimestamp(),
        });
      }
      return {
        ...project,
        ownerId: uid,
        slides: sanitizedSlides,
        updatedAt: new Date().toISOString(),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deleteProject(uid: string, projectId: string): Promise<void> {
    const path = `users/${uid}/projects/${projectId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async listCustomTemplates(uid: string): Promise<StudioTemplate[]> {
    const path = `users/${uid}/templates`;
    try {
      const q = query(
        collection(db, 'users', uid, 'templates'),
        where('ownerId', '==', uid),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => d.data() as StudioTemplate);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveCustomTemplate(uid: string, tpl: StudioTemplate): Promise<void> {
    const path = `users/${uid}/templates/${tpl.id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'templates', tpl.id), {
        id: tpl.id,
        ownerId: uid,
        name: tpl.name.slice(0, 140),
        category: tpl.category.slice(0, 80),
        platform: tpl.platform,
        style: tpl.style.slice(0, 80),
        width: Math.round(tpl.width),
        height: Math.round(tpl.height),
        backgroundColor: tpl.backgroundColor.slice(0, 40),
        previewAccent: tpl.previewAccent.slice(0, 40),
        objects: stripUndefined(tpl.objects.slice(0, 80)),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async deleteCustomTemplate(uid: string, templateId: string): Promise<void> {
    const path = `users/${uid}/templates/${templateId}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'templates', templateId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async getBrandKit(uid: string): Promise<BrandKit | null> {
    const path = `users/${uid}/settings/brandKit`;
    try {
      const snap = await getDoc(doc(db, 'users', uid, 'settings', 'brandKit'));
      if (!snap.exists()) return null;
      const data = snap.data();
      return {
        ...(data as BrandKit),
        updatedAt: toIsoString(data.updatedAt),
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, path);
    }
  },

  async saveBrandKit(uid: string, kit: BrandKit): Promise<BrandKit> {
    const path = `users/${uid}/settings/brandKit`;
    const docRef = doc(db, 'users', uid, 'settings', 'brandKit');
    const payload = stripUndefined({
      ownerId: uid,
      brandName: kit.brandName.slice(0, 100),
      tagline: kit.tagline.slice(0, 140),
      website: kit.website.slice(0, 200),
      whatsapp: kit.whatsapp.slice(0, 40),
      defaultCta: kit.defaultCta.slice(0, 300),
      primaryColors: kit.primaryColors.slice(0, 12),
      secondaryColors: kit.secondaryColors.slice(0, 12),
      headingFont: kit.headingFont.slice(0, 160),
      bodyFont: kit.bodyFont.slice(0, 160),
      mainLogoUrl: kit.mainLogoUrl ? kit.mainLogoUrl.slice(0, 2000) : undefined,
      regionalLogos: kit.regionalLogos || {},
      captionTemplates: (kit.captionTemplates || []).slice(0, 20),
      regionalHashtags: kit.regionalHashtags || {},
      updatedAt: serverTimestamp(),
    });
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        await setDoc(docRef, payload);
      } else {
        await updateDoc(docRef, payload);
      }
      return { ...kit, ownerId: uid, updatedAt: new Date().toISOString() };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async listPlanner(uid: string): Promise<PlannerItem[]> {
    const path = `users/${uid}/planner`;
    try {
      const q = query(
        collection(db, 'users', uid, 'planner'),
        where('ownerId', '==', uid),
        limit(100)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as PlannerItem),
          createdAt: toIsoString(data.createdAt),
          updatedAt: toIsoString(data.updatedAt),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async savePlannerItem(uid: string, item: PlannerItem): Promise<PlannerItem> {
    const path = `users/${uid}/planner/${item.id}`;
    const docRef = doc(db, 'users', uid, 'planner', item.id);
    try {
      const snap = await getDoc(docRef);
      if (!snap.exists()) {
        await setDoc(
          docRef,
          stripUndefined({
            id: item.id,
            ownerId: uid,
            title: item.title.trim().slice(0, 180),
            date: item.date,
            time: item.time,
            platform: item.platform,
            region: item.region,
            category: item.category.slice(0, 80),
            status: item.status,
            notes: (item.notes || '').slice(0, 2000),
            projectId: item.projectId ? item.projectId.slice(0, 128) : undefined,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          })
        );
      } else {
        await updateDoc(
          docRef,
          stripUndefined({
            title: item.title.trim().slice(0, 180),
            date: item.date,
            time: item.time,
            platform: item.platform,
            region: item.region,
            category: item.category.slice(0, 80),
            status: item.status,
            notes: (item.notes || '').slice(0, 2000),
            projectId: item.projectId ? item.projectId.slice(0, 128) : undefined,
            updatedAt: serverTimestamp(),
          })
        );
      }
      return { ...item, ownerId: uid, updatedAt: new Date().toISOString() };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  },

  async deletePlannerItem(uid: string, id: string): Promise<void> {
    const path = `users/${uid}/planner/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'planner', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },

  async listHistory(uid: string): Promise<ContentHistoryRecord[]> {
    const path = `users/${uid}/history`;
    try {
      const q = query(
        collection(db, 'users', uid, 'history'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(80)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as ContentHistoryRecord),
          createdAt: toIsoString(data.createdAt),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async saveHistory(uid: string, rec: ContentHistoryRecord): Promise<ContentHistoryRecord> {
    const path = `users/${uid}/history/${rec.id}`;
    try {
      await setDoc(
        doc(db, 'users', uid, 'history', rec.id),
        stripUndefined({
          id: rec.id,
          ownerId: uid,
          promptSummary: rec.promptSummary.slice(0, 400),
          platform: rec.platform.slice(0, 40),
          category: rec.category.slice(0, 80),
          region: rec.region,
          caption: (rec.caption || '').slice(0, 5000),
          hashtags: (rec.hashtags || []).slice(0, 30),
          output: stripUndefined(rec.output || {}),
          projectId: rec.projectId ? rec.projectId.slice(0, 128) : undefined,
          createdAt: serverTimestamp(),
        })
      );
      return { ...rec, ownerId: uid, createdAt: new Date().toISOString() };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  },

  async listPhotos(uid: string): Promise<PhotoAsset[]> {
    const path = `users/${uid}/photos`;
    try {
      const q = query(
        collection(db, 'users', uid, 'photos'),
        where('ownerId', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(80)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as PhotoAsset),
          createdAt: toIsoString(data.createdAt),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, path);
    }
  },

  async uploadPhoto(
    uid: string,
    file: Blob,
    name: string,
    source: PhotoAsset['source']
  ): Promise<PhotoAsset> {
    const id = `photo_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const safeName = name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120) || 'photo.jpg';
    const storagePath = `users/${uid}/photos/${id}_${safeName}`;
    const storageRef = ref(storage, storagePath);

    await uploadBytes(storageRef, file, {
      contentType: file.type || 'image/jpeg',
    });
    const url = await getDownloadURL(storageRef);

    const path = `users/${uid}/photos/${id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'photos', id), {
        id,
        ownerId: uid,
        name: name.slice(0, 160),
        url,
        storagePath,
        source,
        favorite: false,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }

    return {
      id,
      ownerId: uid,
      name: name.slice(0, 160),
      url,
      storagePath,
      source,
      favorite: false,
      createdAt: new Date().toISOString(),
    };
  },

  async updatePhotoMeta(uid: string, photo: PhotoAsset): Promise<void> {
    const path = `users/${uid}/photos/${photo.id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'photos', photo.id), {
        name: photo.name.slice(0, 160),
        favorite: Boolean(photo.favorite),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  },

  async deletePhoto(uid: string, photo: PhotoAsset): Promise<void> {
    if (photo.storagePath && !photo.storagePath.startsWith('builtin:')) {
      await deleteObject(ref(storage, photo.storagePath)).catch(() => undefined);
    }
    const path = `users/${uid}/photos/${photo.id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'photos', photo.id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  },
};
