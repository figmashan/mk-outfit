import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  limit,
  writeBatch,
  serverTimestamp,
  onSnapshot,
  Unsubscribe,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import {
  db,
  isFirebaseConfigured,
  BOOTSTRAP_ADMIN_EMAIL,
  emailToAdminKey,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { AdminUserRecord, CategoryItem, Product, ProductColor } from '../types';
import { DEFAULT_CATEGORIES, PRODUCTS } from '../data/products';
import { sanitizeImageUrl } from '../utils/imageHelper';

export interface PublicCatalogResult {
  categories: CategoryItem[];
  products: Product[];
  isSeeded: boolean;
}

export function generateSafeId(prefix: string, hint?: string): string {
  const asciiPart = (hint || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 20);
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  return asciiPart ? `${prefix}-${asciiPart}-${ts}` : `${prefix}-${ts}-${rand}`;
}

function sanitizeColor(c: ProductColor, idx: number): ProductColor {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(c.hex) ? c.hex : '#18181b';
  return {
    id: (c.id || `clr_${idx}`).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || `clr_${idx}`,
    nameBn: c.nameBn.trim().slice(0, 50) || 'রঙ',
    nameEn: (c.nameEn || '').trim().slice(0, 50),
    hex: safeHex,
    isDark: Boolean(c.isDark),
  };
}

function toMillis(ts: unknown): number {
  if (!ts) return Date.now();
  if (typeof ts === 'number') return ts;
  if (typeof (ts as { toMillis?: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  const sec = (ts as { seconds?: number }).seconds;
  return typeof sec === 'number' ? sec * 1000 : 0;
}

const STARTER_INDEX = new Map(PRODUCTS.map((p, idx) => [p.id, idx]));

function sortProductDocsNewestFirst(
  docs: Array<{ id: string; data: () => Record<string, any> }>
): Product[] {
  return docs
    .map((d) => {
      const raw = d.data();
      return {
        product: {
          id: d.id,
          ...(raw as Omit<Product, 'id'>),
        } as Product,
        createdAtMs: toMillis(raw.createdAt),
      };
    })
    .sort((a, b) => {
      if (b.createdAtMs !== a.createdAtMs) {
        return b.createdAtMs - a.createdAtMs;
      }
      const idxA = STARTER_INDEX.get(a.product.id) ?? 9999;
      const idxB = STARTER_INDEX.get(b.product.id) ?? 9999;
      return idxA - idxB;
    })
    .map((entry) => entry.product);
}

async function checkAdminDocExists(docId: string): Promise<boolean> {
  const path = `admins/${docId}`;
  try {
    const snap = await getDocFromServer(doc(db, 'admins', docId));
    return snap.exists();
  } catch (error: any) {
    if (error?.code === 'unavailable') {
      try {
        const cachedSnap = await getDoc(doc(db, 'admins', docId));
        return cachedSnap.exists();
      } catch (cacheErr) {
        handleFirestoreError(cacheErr, OperationType.GET, path);
      }
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.email || !user.emailVerified) return false;
  const emailLower = user.email.trim().toLowerCase();
  if (emailLower === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }

  const adminKey = emailToAdminKey(emailLower);
  const candidateIds = adminKey === emailLower ? [adminKey] : [adminKey, emailLower];

  for (const docId of candidateIds) {
    const exists = await checkAdminDocExists(docId);
    if (exists) return true;
  }
  return false;
}

function reportSnapshotError(
  error: unknown,
  opType: OperationType,
  path: string,
  onError?: (err: Error) => void
): void {
  try {
    handleFirestoreError(error, opType, path);
  } catch (wrapped) {
    onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
  }
}

export function subscribePublicCatalog(
  onData: (result: PublicCatalogResult) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!isFirebaseConfigured) {
    onData({
      categories: DEFAULT_CATEGORIES,
      products: PRODUCTS,
      isSeeded: false,
    });
    return () => {};
  }

  let isSeeded = false;
  let categories: CategoryItem[] = [];
  let products: Product[] = [];
  let hasSettings = false;
  let hasCategories = false;
  let hasProducts = false;

  const emitIfReady = () => {
    if (!hasSettings || !hasCategories || !hasProducts) return;
    if (!isSeeded && products.length === 0) {
      onData({
        categories: DEFAULT_CATEGORIES,
        products: PRODUCTS,
        isSeeded: false,
      });
      return;
    }
    onData({
      categories,
      products,
      isSeeded,
    });
  };

  const unsubSettings = onSnapshot(
    doc(db, 'settings', 'catalog'),
    (snap) => {
      isSeeded = snap.exists() && snap.data()?.seeded === true;
      hasSettings = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.GET, 'settings/catalog', onError)
  );

  const unsubCategories = onSnapshot(
    query(collection(db, 'categories'), where('isActive', '==', true), limit(50)),
    (snap) => {
      categories = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CategoryItem, 'id'>),
        }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      hasCategories = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.LIST, 'categories', onError)
  );

  const unsubProducts = onSnapshot(
    query(collection(db, 'products'), where('isActive', '==', true), limit(200)),
    (snap) => {
      products = sortProductDocsNewestFirst(snap.docs);
      hasProducts = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.LIST, 'products', onError)
  );

  return () => {
    unsubSettings();
    unsubCategories();
    unsubProducts();
  };
}

export interface AdminCatalogResult {
  categories: CategoryItem[];
  products: Product[];
  admins: AdminUserRecord[];
  isSeeded: boolean;
}

export function subscribeAdminCatalog(
  onData: (result: AdminCatalogResult) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  let isSeeded = false;
  let categories: CategoryItem[] = [];
  let products: Product[] = [];
  let admins: AdminUserRecord[] = [];
  let hasSettings = false;
  let hasCategories = false;
  let hasProducts = false;
  let hasAdmins = false;

  const emitIfReady = () => {
    if (!hasSettings || !hasCategories || !hasProducts || !hasAdmins) return;
    onData({
      categories,
      products,
      admins,
      isSeeded,
    });
  };

  const unsubSettings = onSnapshot(
    doc(db, 'settings', 'catalog'),
    (snap) => {
      isSeeded = snap.exists() && snap.data()?.seeded === true;
      hasSettings = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.GET, 'settings/catalog', onError)
  );

  const unsubCategories = onSnapshot(
    query(collection(db, 'categories'), limit(50)),
    (snap) => {
      categories = snap.docs
        .map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CategoryItem, 'id'>),
        }))
        .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
      hasCategories = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.LIST, 'categories', onError)
  );

  const unsubProducts = onSnapshot(
    query(collection(db, 'products'), limit(200)),
    (snap) => {
      products = sortProductDocsNewestFirst(snap.docs);
      hasProducts = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.LIST, 'products', onError)
  );

  const unsubAdmins = onSnapshot(
    query(collection(db, 'admins'), limit(50)),
    (snap) => {
      admins = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AdminUserRecord, 'id'>),
      }));
      hasAdmins = true;
      emitIfReady();
    },
    (error) => reportSnapshotError(error, OperationType.LIST, 'admins', onError)
  );

  return () => {
    unsubSettings();
    unsubCategories();
    unsubProducts();
    unsubAdmins();
  };
}

export async function fetchPublicCatalog(): Promise<PublicCatalogResult> {
  if (!isFirebaseConfigured) {
    return {
      categories: DEFAULT_CATEGORIES,
      products: PRODUCTS,
      isSeeded: false,
    };
  }
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'catalog'));
    const isSeeded = settingsSnap.exists() && settingsSnap.data()?.seeded === true;

    const catSnap = await getDocs(
      query(collection(db, 'categories'), where('isActive', '==', true), limit(50))
    );
    const prodSnap = await getDocs(
      query(collection(db, 'products'), where('isActive', '==', true), limit(200))
    );

    const categories: CategoryItem[] = catSnap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CategoryItem, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));

    const products: Product[] = sortProductDocsNewestFirst(prodSnap.docs);

    if (!isSeeded && products.length === 0) {
      return {
        categories: DEFAULT_CATEGORIES,
        products: PRODUCTS,
        isSeeded: false,
      };
    }

    return {
      categories,
      products,
      isSeeded,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }
}

export async function fetchAdminCatalog(): Promise<{
  categories: CategoryItem[];
  products: Product[];
  admins: AdminUserRecord[];
  isSeeded: boolean;
}> {
  let isSeeded = false;
  try {
    const settingsSnap = await getDoc(doc(db, 'settings', 'catalog'));
    isSeeded = settingsSnap.exists() && settingsSnap.data()?.seeded === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'settings/catalog');
  }

  let categories: CategoryItem[] = [];
  try {
    const catSnap = await getDocs(query(collection(db, 'categories'), limit(50)));
    categories = catSnap.docs
      .map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CategoryItem, 'id'>),
      }))
      .sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'categories');
  }

  let products: Product[] = [];
  try {
    const prodSnap = await getDocs(query(collection(db, 'products'), limit(200)));
    products = sortProductDocsNewestFirst(prodSnap.docs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'products');
  }

  let admins: AdminUserRecord[] = [];
  try {
    const adminSnap = await getDocs(query(collection(db, 'admins'), limit(50)));
    admins = adminSnap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<AdminUserRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'admins');
  }

  return { categories, products, admins, isSeeded };
}

export async function seedStarterCatalog(uid: string): Promise<void> {
  // Commit categories first so product exists(/categories/...) rule passes cleanly
  try {
    const catBatch = writeBatch(db);
    for (const cat of DEFAULT_CATEGORIES) {
      catBatch.set(doc(db, 'categories', cat.id), {
        nameBn: cat.nameBn.slice(0, 60),
        nameEn: (cat.nameEn || '').slice(0, 60),
        sortOrder: cat.sortOrder,
        isActive: cat.isActive,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await catBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'categories');
  }

  try {
    const prodBatch = writeBatch(db);
    for (const p of PRODUCTS) {
      prodBatch.set(doc(db, 'products', p.id), {
        category: p.category,
        nameBn: p.nameBn.slice(0, 150),
        nameEn: (p.nameEn || '').slice(0, 150),
        taglineBn: p.taglineBn.slice(0, 250),
        descriptionBn: (p.descriptionBn || '').slice(0, 1000),
        basePrice: p.basePrice,
        originalPrice: p.originalPrice,
        gsm: p.gsm,
        fabricBn: p.fabricBn.slice(0, 150),
        image: p.image.slice(0, 250000),
        colors: p.colors.slice(0, 10).map(sanitizeColor),
        sizes: p.sizes.slice(0, 10),
        featuresBn: (p.featuresBn || []).slice(0, 10),
        isActive: p.isActive !== false,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    prodBatch.set(doc(db, 'settings', 'catalog'), {
      seeded: true,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
    await prodBatch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export async function saveCategory(
  uid: string,
  data: { nameBn: string; nameEn?: string; sortOrder: number; isActive: boolean },
  existingId?: string
): Promise<string> {
  const categoryId = existingId || generateSafeId('cat', data.nameEn || data.nameBn);
  const safeSort = Math.min(1000, Math.max(0, Math.round(Number(data.sortOrder) || 1)));
  const nameBn = data.nameBn.trim().slice(0, 60);
  const nameEn = (data.nameEn || '').trim().slice(0, 60);

  if (existingId) {
    try {
      await updateDoc(doc(db, 'categories', existingId), {
        nameBn,
        nameEn,
        sortOrder: safeSort,
        isActive: Boolean(data.isActive),
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `categories/${existingId}`);
    }
  } else {
    try {
      await setDoc(doc(db, 'categories', categoryId), {
        nameBn,
        nameEn,
        sortOrder: safeSort,
        isActive: Boolean(data.isActive),
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return categoryId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `categories/${categoryId}`);
    }
  }
}

export async function deleteCategoryById(categoryId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `categories/${categoryId}`);
  }
}

export async function saveProduct(
  uid: string,
  data: Omit<Product, 'id'>,
  existingId?: string
): Promise<string> {
  const productId = existingId || generateSafeId('prod', data.nameEn || data.nameBn);

  const safeBasePrice = Math.min(1000000, Math.max(1, Math.round(Number(data.basePrice) || 100)));
  const safeOriginalPrice = Math.min(
    1000000,
    Math.max(safeBasePrice, Math.round(Number(data.originalPrice) || safeBasePrice))
  );
  const safeGsm = Math.min(1000, Math.max(50, Math.round(Number(data.gsm) || 180)));

  const safeColors = data.colors.slice(0, 10).map(sanitizeColor);
  const safeSizes = data.sizes
    .map((s) => s.trim().slice(0, 15))
    .filter(Boolean)
    .slice(0, 10);
  const safeFeatures = (data.featuresBn || [])
    .map((f) => f.trim().slice(0, 150))
    .filter(Boolean)
    .slice(0, 10);

  const payload = {
    category: data.category.trim().slice(0, 50),
    nameBn: data.nameBn.trim().slice(0, 150),
    nameEn: (data.nameEn || '').trim().slice(0, 150),
    taglineBn: data.taglineBn.trim().slice(0, 250),
    descriptionBn: (data.descriptionBn || '').trim().slice(0, 1000),
    basePrice: safeBasePrice,
    originalPrice: safeOriginalPrice,
    gsm: safeGsm,
    fabricBn: data.fabricBn.trim().slice(0, 150) || '১০০% সুতি',
    image: sanitizeImageUrl(data.image).slice(0, 250000),
    colors: safeColors,
    sizes: safeSizes.length > 0 ? safeSizes : ['M', 'L', 'XL'],
    featuresBn: safeFeatures,
    isActive: data.isActive !== false,
  };

  if (existingId) {
    try {
      await updateDoc(doc(db, 'products', existingId), {
        ...payload,
        updatedAt: serverTimestamp(),
      });
      return existingId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${existingId}`);
    }
  } else {
    try {
      await setDoc(doc(db, 'products', productId), {
        ...payload,
        createdBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      // Mark catalog as seeded so deleted starter items stay deleted
      await setDoc(
        doc(db, 'settings', 'catalog'),
        {
          seeded: true,
          updatedBy: uid,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return productId;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `products/${productId}`);
    }
  }
}

export async function toggleProductVisibility(productId: string, isActive: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'products', productId), {
      isActive,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `products/${productId}`);
  }
}

export async function deleteProductById(productId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function addAdminEmail(
  uid: string,
  email: string,
  displayName?: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase().slice(0, 120);
  const adminKey = emailToAdminKey(cleanEmail);
  try {
    await setDoc(doc(db, 'admins', adminKey), {
      email: cleanEmail,
      displayName: (displayName || '').trim().slice(0, 80),
      addedBy: uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `admins/${adminKey}`);
  }
}

export async function removeAdminEmail(adminKey: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'admins', adminKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `admins/${adminKey}`);
  }
}
