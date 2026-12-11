import React, { useState, useEffect, useRef } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Upload,
  Image as ImageIcon,
  Link as LinkIcon,
  LogOut,
  Package,
  FolderOpen,
  UserPlus,
  Check,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  ArrowLeft,
  Search,
  Store,
  Lock,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { signInWithPopup, signOut, User } from 'firebase/auth';
import {
  auth,
  googleProvider,
  BOOTSTRAP_ADMIN_EMAIL,
  firebaseProjectId,
  isFirebaseConfigured,
} from '../lib/firebase';
import firestoreRulesText from '../../firestore.rules?raw';
import { AdminUserRecord, CategoryItem, Product, ProductColor } from '../types';
import { AVAILABLE_SIZES, COMMON_COLORS } from '../data/products';
import {
  BUILTIN_PRODUCT_IMAGES,
  isColorHexDark,
  sanitizeImageUrl,
  uploadImageToCloudinary,
} from '../utils/imageHelper';
import {
  subscribeAdminCatalog,
  seedStarterCatalog,
  saveCategory,
  deleteCategoryById,
  saveProduct,
  toggleProductVisibility,
  deleteProductById,
  addAdminEmail,
  removeAdminEmail,
} from '../services/catalogService';

interface AdminPageProps {
  user: User | null;
  isAdmin: boolean;
  authLoading: boolean;
  rejectedEmail: string | null;
  onClearRejectedEmail: () => void;
  onBackToStore: () => void;
}

type AdminTab = 'products' | 'categories' | 'admins';

export const AdminPage: React.FC<AdminPageProps> = ({
  user,
  isAdmin,
  authLoading,
  rejectedEmail,
  onClearRejectedEmail,
  onBackToStore,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('products');
  const [loadingData, setLoadingData] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [permissionError, setPermissionError] = useState(false);
  const [rulesCopied, setRulesCopied] = useState(false);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);
  const [domainCopied, setDomainCopied] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [admins, setAdmins] = useState<AdminUserRecord[]>([]);
  const [isSeeded, setIsSeeded] = useState(true);

  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Product Form State
  const [editingProduct, setEditingProduct] = useState<'new' | Product | null>(null);
  const [pCategory, setPCategory] = useState('tshirt');
  const [pNameBn, setPNameBn] = useState('');
  const [pTaglineBn, setPTaglineBn] = useState('');
  const [pDescriptionBn, setPDescriptionBn] = useState('');
  const [pFabricBn, setPFabricBn] = useState('১০০% কম্বড কটন');
  const [pGsm, setPGsm] = useState('190');
  const [pBasePrice, setPBasePrice] = useState('');
  const [pOriginalPrice, setPOriginalPrice] = useState('');
  const [pImage, setPImage] = useState(BUILTIN_PRODUCT_IMAGES[0].url);
  const [pImageMode, setPImageMode] = useState<'upload' | 'gallery' | 'url'>('upload');
  const [pSizes, setPSizes] = useState<string[]>(['M', 'L', 'XL', 'XXL']);
  const [customSizeInput, setCustomSizeInput] = useState('');
  const [pColors, setPColors] = useState<ProductColor[]>([
    COMMON_COLORS.black,
    COMMON_COLORS.white,
    COMMON_COLORS.navy,
  ]);
  const [newColorName, setNewColorName] = useState('');
  const [newColorHex, setNewColorHex] = useState('#dc2626');
  const [pFeaturesText, setPFeaturesText] = useState('');
  const [pIsActive, setPIsActive] = useState(true);
  const [imageUploading, setImageUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Category Form State
  const [editingCategory, setEditingCategory] = useState<'new' | CategoryItem | null>(null);
  const [cNameBn, setCNameBn] = useState('');
  const [cNameEn, setCNameEn] = useState('');
  const [cSortOrder, setCSortOrder] = useState('1');
  const [cIsActive, setCIsActive] = useState(true);
  const [confirmDeleteCatId, setConfirmDeleteCatId] = useState<string | null>(null);

  // Admin Gmail Form State
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [confirmRemoveAdminId, setConfirmRemoveAdminId] = useState<string | null>(null);

  const showMessage = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((curr) => (curr?.text === text ? null : curr));
    }, 4500);
  };

  useEffect(() => {
    if (!isAdmin || !user?.uid) {
      setCategories([]);
      setProducts([]);
      setAdmins([]);
      setEditingProduct(null);
      setEditingCategory(null);
      setPermissionError(false);
      setLoadingData(false);
      return;
    }

    setLoadingData(true);
    setPermissionError(false);
    const unsubscribe = subscribeAdminCatalog(
      (data) => {
        setCategories(data.categories);
        setProducts(data.products);
        setAdmins(data.admins);
        setIsSeeded(data.isSeeded);
        setPermissionError(false);
        setLoadingData(false);
      },
      (err) => {
        const msg = err?.message || '';
        if (
          msg.includes('Missing or insufficient permissions') ||
          msg.includes('permission-denied')
        ) {
          setPermissionError(true);
          showMessage(
            'error',
            'ডাটাবেজের Firestore Rules এখনো Publish করা হয়নি।'
          );
        } else {
          showMessage('error', 'ডাটা লোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
        }
        setLoadingData(false);
      }
    );

    return () => unsubscribe();
  }, [isAdmin, user?.uid]);

  const handleCopyRules = async () => {
    try {
      await navigator.clipboard.writeText(firestoreRulesText);
      setRulesCopied(true);
      showMessage('success', 'Firestore Rules কপি হয়েছে!');
      setTimeout(() => setRulesCopied(false), 3000);
    } catch {
      showMessage('error', 'কপি করা যায়নি। ম্যানুয়ালি কপি করুন।');
    }
  };

  const handleCopyDomain = async (domain: string) => {
    try {
      await navigator.clipboard.writeText(domain);
      setDomainCopied(true);
      showMessage('success', 'ডোমেইন কপি হয়েছে!');
      setTimeout(() => setDomainCopied(false), 3000);
    } catch {
      showMessage('error', 'কপি করা যায়নি। ম্যানুয়ালি কপি করুন।');
    }
  };

  const handleGoogleSignIn = async () => {
    setActionBusy(true);
    setFeedback(null);
    setUnauthorizedDomain(null);
    onClearRejectedEmail();
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: any) {
      if (err?.code === 'auth/popup-blocked') {
        showMessage('error', 'ব্রাউজার পপ-আপ ব্লক করেছে। পপ-আপ অনুমতি দিয়ে আবার চেষ্টা করুন।');
      } else if (err?.code === 'auth/unauthorized-domain') {
        const host = window.location.hostname;
        setUnauthorizedDomain(host);
        showMessage(
          'error',
          `ডোমেইনটি (${host}) Firebase Authorized domains-এ যুক্ত করুন।`
        );
      } else if (err?.code === 'auth/operation-not-allowed') {
        showMessage(
          'error',
          'Firebase Authentication-এ Google Sign-In চালু (Enable) করা নেই।'
        );
      } else if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') {
        console.warn('Sign in failed:', err?.code || err?.message);
        showMessage('error', 'লগইন করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleSignOut = async () => {
    setActionBusy(true);
    try {
      await signOut(auth);
      setEditingProduct(null);
      setEditingCategory(null);
      setCategories([]);
      setProducts([]);
      setAdmins([]);
      setConfirmDeleteId(null);
      setConfirmDeleteCatId(null);
      setConfirmRemoveAdminId(null);
      showMessage('success', 'সফলভাবে সাইন আউট হয়েছে।');
    } catch (err) {
      console.error('Sign out failed:', err);
      showMessage('error', 'সাইন আউট করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleSeedStarter = async () => {
    if (!user) return;
    setActionBusy(true);
    try {
      await seedStarterCatalog(user.uid);
      showMessage('success', 'প্রাথমিক ক্যাটালগ ও পণ্যসমূহ ডাটাবেজে যুক্ত হয়েছে।');
    } catch (err) {
      console.error(err);
      showMessage('error', 'ডাটাবেজে যোগ করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const openNewProductForm = () => {
    const defaultCat = categories[0]?.id || 'tshirt';
    setEditingProduct('new');
    setPCategory(defaultCat);
    setPNameBn('');
    setPTaglineBn('');
    setPDescriptionBn('');
    setPFabricBn('১০০% কম্বড কটন');
    setPGsm('190');
    setPBasePrice('');
    setPOriginalPrice('');
    setPImage(BUILTIN_PRODUCT_IMAGES[0].url);
    setPImageMode('upload');
    setPSizes(['M', 'L', 'XL', 'XXL']);
    setPColors([COMMON_COLORS.black, COMMON_COLORS.white, COMMON_COLORS.navy]);
    setPFeaturesText('');
    setPIsActive(true);
    setFeedback(null);
  };

  const openEditProductForm = (product: Product) => {
    setEditingProduct(product);
    setPCategory(product.category);
    setPNameBn(product.nameBn);
    setPTaglineBn(product.taglineBn);
    setPDescriptionBn(product.descriptionBn || '');
    setPFabricBn(product.fabricBn);
    setPGsm(String(product.gsm));
    setPBasePrice(String(product.basePrice));
    setPOriginalPrice(String(product.originalPrice));
    setPImage(product.image);
    setPImageMode('upload');
    setPSizes(product.sizes.length > 0 ? product.sizes : ['M', 'L', 'XL']);
    setPColors(product.colors.length > 0 ? product.colors : [COMMON_COLORS.black]);
    setPFeaturesText((product.featuresBn || []).join('\n'));
    setPIsActive(product.isActive !== false);
    setFeedback(null);
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageUploading(true);
    try {
      const uploadedUrl = await uploadImageToCloudinary(file);
      setPImage(uploadedUrl);
      showMessage('success', 'ছবি সফলভাবে আপলোড হয়েছে!');
    } catch (err: any) {
      showMessage('error', err?.message || 'ছবি আপলোড করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setImageUploading(false);
      e.target.value = '';
    }
  };

  const toggleSize = (sz: string) => {
    setPSizes((prev) =>
      prev.includes(sz)
        ? prev.length > 1
          ? prev.filter((s) => s !== sz)
          : prev
        : prev.length < 10
        ? [...prev, sz]
        : prev
    );
  };

  const handleAddCustomSize = () => {
    const clean = customSizeInput.trim().toUpperCase().slice(0, 12);
    if (!clean) return;
    if (!pSizes.includes(clean) && pSizes.length < 10) {
      setPSizes((prev) => [...prev, clean]);
    }
    setCustomSizeInput('');
  };

  const togglePresetColor = (color: ProductColor) => {
    setPColors((prev) => {
      const exists = prev.some(
        (c) => c.id === color.id || c.hex.toLowerCase() === color.hex.toLowerCase()
      );
      if (exists) {
        return prev.length > 1
          ? prev.filter(
              (c) => c.id !== color.id && c.hex.toLowerCase() !== color.hex.toLowerCase()
            )
          : prev;
      }
      if (prev.length >= 10) return prev;
      return [...prev, color];
    });
  };

  const handleAddCustomColor = () => {
    const name = newColorName.trim().slice(0, 40);
    if (!name) {
      showMessage('error', 'নতুন রঙের নাম লিখুন।');
      return;
    }
    if (pColors.length >= 10) {
      showMessage('error', 'একটি পণ্যে সর্বোচ্চ ১০টি রঙ যুক্ত করা যাবে।');
      return;
    }
    const newColor: ProductColor = {
      id: `clr_${Date.now().toString(36)}`,
      nameBn: name,
      nameEn: name,
      hex: /^#[0-9a-fA-F]{6}$/.test(newColorHex) ? newColorHex : '#dc2626',
      isDark: isColorHexDark(newColorHex),
    };
    setPColors((prev) => [...prev, newColor]);
    setNewColorName('');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    if (categories.length === 0) {
      showMessage('error', 'আগে কমপক্ষে একটি ক্যাটাগরি তৈরি করুন।');
      return;
    }
    if (!pNameBn.trim()) {
      showMessage('error', 'পণ্যের নাম লিখুন।');
      return;
    }
    if (!pBasePrice || Number(pBasePrice) < 1) {
      showMessage('error', 'সঠিক বিক্রয় মূল্য লিখুন।');
      return;
    }
    if (!sanitizeImageUrl(pImage)) {
      showMessage('error', 'সঠিক ছবির লিংক বা আপলোডকৃত ছবি দিন (https:// বা আপলোড)।');
      return;
    }

    setActionBusy(true);
    try {
      const baseNum = Math.max(1, Math.round(Number(pBasePrice)));
      const origNum = pOriginalPrice
        ? Math.max(baseNum, Math.round(Number(pOriginalPrice)))
        : baseNum;
      const gsmNum = Math.min(1000, Math.max(50, Math.round(Number(pGsm) || 180)));

      const featuresList = pFeaturesText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 10);

      await saveProduct(
        user.uid,
        {
          category: pCategory,
          nameBn: pNameBn.trim(),
          taglineBn: pTaglineBn.trim() || `${pFabricBn.trim()} · ${gsmNum} GSM`,
          descriptionBn: pDescriptionBn.trim(),
          basePrice: baseNum,
          originalPrice: origNum,
          gsm: gsmNum,
          fabricBn: pFabricBn.trim() || '১০০% সুতি',
          image: pImage.trim(),
          colors: pColors,
          sizes: pSizes,
          featuresBn: featuresList,
          isActive: pIsActive,
        },
        editingProduct === 'new' ? undefined : editingProduct?.id
      );

      if (editingProduct === 'new') {
        if (filterCategory !== 'all' && filterCategory !== pCategory) {
          setFilterCategory('all');
        }
        if (searchQuery) {
          setSearchQuery('');
        }
      }
      setEditingProduct(null);
      showMessage(
        'success',
        editingProduct === 'new' ? 'নতুন প্রোডাক্ট সফলভাবে যোগ হয়েছে!' : 'প্রোডাক্ট আপডেট হয়েছে!'
      );
    } catch (err) {
      console.error(err);
      showMessage('error', 'প্রোডাক্ট সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleProductVisibility = async (product: Product) => {
    setActionBusy(true);
    try {
      await toggleProductVisibility(product.id, product.isActive === false);
      showMessage(
        'success',
        product.isActive === false
          ? 'প্রোডাক্টটি ওয়েবসাইটে চালু করা হয়েছে'
          : 'প্রোডাক্টটি লুকানো হয়েছে'
      );
    } catch (err) {
      console.error(err);
      showMessage('error', 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    setActionBusy(true);
    try {
      await deleteProductById(productId);
      setConfirmDeleteId(null);
      showMessage('success', 'প্রোডাক্ট ডিলিট করা হয়েছে।');
    } catch (err) {
      console.error(err);
      showMessage('error', 'প্রোডাক্ট ডিলিট করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const openNewCategoryForm = () => {
    setEditingCategory('new');
    setCNameBn('');
    setCNameEn('');
    setCSortOrder(String(categories.length + 1));
    setCIsActive(true);
  };

  const openEditCategoryForm = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setCNameBn(cat.nameBn);
    setCNameEn(cat.nameEn || '');
    setCSortOrder(String(cat.sortOrder ?? 1));
    setCIsActive(cat.isActive);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !cNameBn.trim()) {
      showMessage('error', 'ক্যাটাগরির বাংলা নাম লিখুন।');
      return;
    }
    setActionBusy(true);
    try {
      await saveCategory(
        user.uid,
        {
          nameBn: cNameBn.trim(),
          nameEn: cNameEn.trim(),
          sortOrder: Number(cSortOrder) || 1,
          isActive: cIsActive,
        },
        editingCategory === 'new' ? undefined : editingCategory?.id
      );
      setEditingCategory(null);
      showMessage('success', 'ক্যাটাগরি সেভ হয়েছে!');
    } catch (err) {
      console.error(err);
      showMessage('error', 'ক্যাটাগরি সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    setActionBusy(true);
    try {
      await deleteCategoryById(categoryId);
      setConfirmDeleteCatId(null);
      showMessage('success', 'ক্যাটাগরি ডিলিট করা হয়েছে।');
    } catch (err) {
      console.error(err);
      showMessage('error', 'ক্যাটাগরি ডিলিট করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const email = newAdminEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showMessage('error', 'সঠিক Gmail ঠিকানা লিখুন।');
      return;
    }
    setActionBusy(true);
    try {
      await addAdminEmail(user.uid, email, newAdminName.trim());
      setNewAdminEmail('');
      setNewAdminName('');
      showMessage('success', `${email} এখন অ্যাডমিন হিসেবে যুক্ত হয়েছেন!`);
    } catch (err) {
      console.error(err);
      showMessage('error', 'অ্যাডমিন যোগ করতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRemoveAdmin = async (adminKey: string) => {
    setActionBusy(true);
    try {
      await removeAdminEmail(adminKey);
      setConfirmRemoveAdminId(null);
      showMessage('success', 'অ্যাডমিন সরানো হয়েছে।');
    } catch (err) {
      console.error(err);
      showMessage('error', 'অ্যাডমিন সরাতে সমস্যা হয়েছে।');
    } finally {
      setActionBusy(false);
    }
  };

  const filteredAdminProducts = products.filter((p) => {
    const matchesCat = filterCategory === 'all' || p.category === filterCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      p.nameBn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.taglineBn.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getCategoryName = (catId: string) =>
    categories.find((c) => c.id === catId)?.nameBn || catId;

  return (
    <div className="min-h-screen bg-stone-100 text-stone-900 flex flex-col">
      {/* Dedicated Top Bar for /admin */}
      <header className="bg-stone-900 text-white border-b border-stone-800 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/image_3b6c767e.png"
              alt="MKOutfit লোগো"
              className="w-10 h-10 rounded-xl object-cover bg-black border border-stone-700 shrink-0"
              referrerPolicy="no-referrer"
            />
            <div>
              <h1 className="text-sm sm:text-base font-bold leading-tight">
                MKOutfit অ্যাডমিন প্যানেল
              </h1>
              <p className="text-[11px] text-stone-400 truncate max-w-[200px] sm:max-w-none">
                {user ? user.email : 'অ্যাডমিন পোর্টাল'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onBackToStore}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 rounded-lg transition-colors whitespace-nowrap shrink-0 border border-stone-700"
            >
              <Store className="w-3.5 h-3.5 text-amber-400" />
              <span>স্টোরফ্রন্ট</span>
            </button>

            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={actionBusy}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>সাইন আউট</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border-b border-emerald-200'
              : 'bg-red-50 text-red-800 border-b border-red-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        {!isFirebaseConfigured ? (
          <div className="max-w-lg mx-auto mt-8 bg-white rounded-2xl border border-amber-200 shadow-sm p-6 sm:p-7 text-center space-y-4">
            <h2 className="text-lg font-black text-stone-900">Firebase কনফিগার করা হয়নি</h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              সিকিউরিটির জন্য আপনার Firebase Key গুলো GitHub-এ দেওয়া হয়নি। লাইভ সাইটে চালাতে হোস্টিং প্ল্যাটফর্মের (যেমন Cloudflare Pages) <strong>Environment Variables</strong>-এ নিচের ভেরিয়েবলগুলো সেট করে পুনরায় <strong>Redeploy</strong> করুন:
            </p>
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-left font-mono text-[11px] text-stone-800 space-y-1 overflow-x-auto">
              <div>VITE_FIREBASE_API_KEY</div>
              <div>VITE_FIREBASE_AUTH_DOMAIN</div>
              <div>VITE_FIREBASE_PROJECT_ID</div>
              <div>VITE_FIREBASE_STORAGE_BUCKET</div>
              <div>VITE_FIREBASE_MESSAGING_SENDER_ID</div>
              <div>VITE_FIREBASE_APP_ID</div>
              <div>VITE_FIREBASE_MEASUREMENT_ID</div>
            </div>
            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs font-semibold text-stone-600 hover:text-stone-900 underline underline-offset-2"
            >
              স্টোরফ্রন্টে ফিরে যান
            </button>
          </div>
        ) : authLoading ? (
          <div className="py-24 flex flex-col items-center justify-center text-stone-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-stone-800" />
            <p className="text-sm font-semibold">যাচাই করা হচ্ছে...</p>
          </div>
        ) : !user ? (
          /* Dedicated /admin Login Screen */
          <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-stone-200 shadow-sm p-7 sm:p-8 text-center space-y-5">
            <div className="w-14 h-14 rounded-2xl bg-stone-900 text-amber-400 flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-black text-stone-900">
                MKOutfit অ্যাডমিন লগইন
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                শুধুমাত্র অনুমোদিত অ্যাডমিন Gmail দিয়েই ড্যাশবোর্ডে প্রবেশ করা যাবে।
              </p>
            </div>

            {rejectedEmail && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3.5 text-left flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-800 leading-relaxed">
                  <p className="font-bold text-red-900">লগইন বাতিল করা হয়েছে</p>
                  <p className="mt-0.5">
                    <strong>{rejectedEmail}</strong> অনুমোদিত অ্যাডমিন নয়, তাই অটো সাইন আউট করা হয়েছে। অনুগ্রহ করে অ্যাডমিন Gmail দিয়ে চেষ্টা করুন।
                  </p>
                </div>
              </div>
            )}

            {unauthorizedDomain && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-left space-y-2.5">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 leading-relaxed">
                    <p className="font-bold">ডোমেইন অনুমোদন প্রয়োজন</p>
                    <p className="mt-0.5 text-amber-800">
                      এই ডোমেইনটি আপনার Firebase Authentication → <strong>Authorized domains</strong>-এ যোগ করুন:
                    </p>
                    <code className="mt-1.5 block font-mono text-[11px] bg-white border border-amber-200 px-2 py-1 rounded text-stone-900 break-all">
                      {unauthorizedDomain}
                    </code>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyDomain(unauthorizedDomain)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold rounded-lg"
                  >
                    {domainCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3 text-amber-400" />}
                    <span>{domainCopied ? 'কপি হয়েছে!' : 'ডোমেইন কপি করুন'}</span>
                  </button>
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseProjectId || 'mkoutfit'}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-[11px] font-bold rounded-lg"
                  >
                    <span>Firebase Settings খুলুন</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            )}

            <button
              onClick={handleGoogleSignIn}
              disabled={actionBusy}
              className="w-full py-3.5 px-5 bg-stone-900 hover:bg-stone-800 text-white font-bold text-sm rounded-xl shadow-md transition-all flex items-center justify-center gap-2.5 disabled:opacity-60"
            >
              {actionBusy ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span className="w-5 h-5 rounded-full bg-white text-stone-900 font-black text-xs flex items-center justify-center">
                  G
                </span>
              )}
              <span>Login with Admin Google</span>
            </button>
            <button
              onClick={onBackToStore}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 underline underline-offset-2"
            >
              স্টোরফ্রন্টে ফিরে যান
            </button>
          </div>
        ) : !isAdmin ? (
          /* Strictly Blocked for Non-Admin Accounts */
          <div className="max-w-md mx-auto mt-8 bg-white rounded-2xl border border-red-200 shadow-sm p-7 sm:p-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center mx-auto">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h2 className="text-lg font-black text-stone-900">
              অনুমোদন নেই
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              <strong className="text-stone-900">{user.email}</strong> অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়। অনুমোদিত অ্যাকাউন্ট দিয়ে সাইন ইন করুন।
            </p>
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={actionBusy}
                className="flex-1 py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors"
              >
                অন্য Gmail দিয়ে সাইন ইন করুন
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={actionBusy}
                className="py-2.5 px-4 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold rounded-xl transition-colors"
              >
                সাইন আউট
              </button>
            </div>
            <button
              type="button"
              onClick={onBackToStore}
              className="text-xs font-semibold text-stone-500 hover:text-stone-800 underline underline-offset-2"
            >
              স্টোরফ্রন্টে ফিরে যান
            </button>
          </div>
        ) : (
          /* Verified Admin Dashboard */
          <div className="space-y-5">
            {/* Navigation Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2.5 rounded-xl border border-stone-200 shadow-2xs">
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => {
                    setActiveTab('products');
                    setEditingProduct(null);
                  }}
                  className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'products'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <Package className="w-4 h-4" />
                  <span>পোশাক / প্রোডাক্ট ({products.length})</span>
                </button>

                <button
                  onClick={() => {
                    setActiveTab('categories');
                    setEditingCategory(null);
                  }}
                  className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'categories'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>ক্যাটাগরি ({categories.length})</span>
                </button>

                <button
                  onClick={() => setActiveTab('admins')}
                  className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-all flex items-center gap-1.5 ${
                    activeTab === 'admins'
                      ? 'bg-stone-900 text-white shadow-xs'
                      : 'text-stone-600 hover:bg-stone-100'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>অ্যাডমিন জিমেইল ({admins.length + 1})</span>
                </button>
              </div>

              {activeTab === 'products' && !editingProduct && (
                <button
                  onClick={openNewProductForm}
                  className="px-4 py-2 text-xs sm:text-sm font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন প্রোডাক্ট যোগ করুন</span>
                </button>
              )}

              {activeTab === 'categories' && !editingCategory && (
                <button
                  onClick={openNewCategoryForm}
                  className="px-4 py-2 text-xs sm:text-sm font-bold bg-amber-400 hover:bg-amber-300 text-stone-950 rounded-lg transition-colors flex items-center gap-1.5 shadow-2xs"
                >
                  <Plus className="w-4 h-4" />
                  <span>নতুন ক্যাটাগরি যোগ করুন</span>
                </button>
              )}
            </div>

            {permissionError ? (
              <div className="bg-white rounded-2xl border border-red-200 shadow-sm p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-stone-900">
                      Firebase Firestore Security Rules পাবলিশ করুন
                    </h3>
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                      আপনার <code className="font-mono bg-stone-100 px-1.5 py-0.5 rounded font-semibold">{firebaseProjectId || 'mkoutfit'}</code> Firebase প্রজেক্টের Firestore Rules এখনো ডিফল্ট লক অবস্থায় আছে। নিচের বাটনে ক্লিক করে Rules কপি করুন এবং Firebase Console → Firestore → Rules-এ পেস্ট করে <strong>Publish</strong> করুন।
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleCopyRules}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors"
                  >
                    {rulesCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>কপি হয়েছে!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4 text-amber-400" />
                        <span>Firestore Rules কপি করুন</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://console.firebase.google.com/project/${firebaseProjectId || 'mkoutfit'}/firestore/rules`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold rounded-xl transition-colors"
                  >
                    <span>Firebase Rules পেজ খুলুন</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : loadingData ? (
              <div className="py-16 flex flex-col items-center justify-center text-stone-500 gap-2">
                <Loader2 className="w-7 h-7 animate-spin" />
                <span className="text-xs font-medium">ডাটা লোড হচ্ছে...</span>
              </div>
            ) : (
              <>
                {/* ==================== TAB 1: PRODUCTS ==================== */}
                {activeTab === 'products' && (
                  <>
                    {!isSeeded && products.length === 0 && !editingProduct && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                        <div className="space-y-1 text-center sm:text-left">
                          <h3 className="text-sm font-bold text-amber-950 flex items-center justify-center sm:justify-start gap-1.5">
                            <Package className="w-4 h-4 text-amber-700" />
                            <span>প্রাথমিক ক্যাটালগ ইমপোর্ট</span>
                          </h3>
                          <p className="text-xs text-amber-800">
                            ডিফল্ট ৩টি ক্যাটাগরি ও ৬টি স্ট্যান্ডার্ড পোশাক ক্যাটালগে যুক্ত করুন।
                          </p>
                        </div>
                        <button
                          onClick={handleSeedStarter}
                          disabled={actionBusy}
                          className="px-4 py-2.5 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl transition-colors whitespace-nowrap shrink-0 flex items-center gap-2"
                        >
                          {actionBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                          <span>ক্যাটালগ ইমপোর্ট করুন</span>
                        </button>
                      </div>
                    )}

                    {editingProduct ? (
                      <form
                        onSubmit={handleSaveProduct}
                        className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-6"
                      >
                        <div className="flex items-center justify-between pb-4 border-b border-stone-200">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(null)}
                            className="inline-flex items-center gap-1.5 text-xs font-bold text-stone-600 hover:text-stone-900"
                          >
                            <ArrowLeft className="w-4 h-4" />
                            <span>তালিকায় ফিরে যান</span>
                          </button>
                          <h3 className="text-base sm:text-lg font-bold text-stone-900">
                            {editingProduct === 'new'
                              ? 'নতুন প্রোডাক্ট যোগ করুন'
                              : 'প্রোডাক্ট এডিট করুন'}
                          </h3>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                          {/* Left Column: Image */}
                          <div className="lg:col-span-5 space-y-3">
                            <label className="block text-xs font-bold text-stone-800">
                              পণ্যের ছবি <span className="text-red-500">*</span>
                            </label>

                            <div className="aspect-4/3 bg-stone-100 rounded-xl border border-stone-200 overflow-hidden relative flex items-center justify-center">
                              {pImage ? (
                                <img
                                  src={pImage}
                                  alt="Preview"
                                  className="w-full h-full object-cover"
                                  referrerPolicy="no-referrer"
                                />
                              ) : (
                                <span className="text-xs text-stone-400">কোনো ছবি নেই</span>
                              )}
                              {imageUploading && (
                                <div className="absolute inset-0 bg-white/85 flex flex-col items-center justify-center gap-2 text-xs font-bold text-stone-800">
                                  <Loader2 className="w-6 h-6 animate-spin" />
                                  <span>ছবি আপলোড হচ্ছে...</span>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-1.5 p-1 bg-stone-100 rounded-lg text-[11px] font-bold">
                              <button
                                type="button"
                                onClick={() => setPImageMode('upload')}
                                className={`py-1.5 px-2 rounded-md flex items-center justify-center gap-1 ${
                                  pImageMode === 'upload'
                                    ? 'bg-white text-stone-900 shadow-2xs'
                                    : 'text-stone-600'
                                }`}
                              >
                                <Upload className="w-3.5 h-3.5" />
                                <span>আপলোড</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPImageMode('gallery')}
                                className={`py-1.5 px-2 rounded-md flex items-center justify-center gap-1 ${
                                  pImageMode === 'gallery'
                                    ? 'bg-white text-stone-900 shadow-2xs'
                                    : 'text-stone-600'
                                }`}
                              >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>গ্যালারি</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setPImageMode('url')}
                                className={`py-1.5 px-2 rounded-md flex items-center justify-center gap-1 ${
                                  pImageMode === 'url'
                                    ? 'bg-white text-stone-900 shadow-2xs'
                                    : 'text-stone-600'
                                }`}
                              >
                                <LinkIcon className="w-3.5 h-3.5" />
                                <span>লিংক</span>
                              </button>
                            </div>

                            {pImageMode === 'upload' && (
                              <div>
                                <input
                                  ref={fileInputRef}
                                  type="file"
                                  accept="image/*"
                                  onChange={handleImageFileSelect}
                                  className="hidden"
                                />
                                <button
                                  type="button"
                                  disabled={imageUploading}
                                  onClick={() => fileInputRef.current?.click()}
                                  className="w-full py-3 px-4 border-2 border-dashed border-stone-300 hover:border-amber-500 rounded-xl bg-stone-50 text-xs font-bold text-stone-700 flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                                >
                                  <Upload className="w-4 h-4 text-amber-600" />
                                  <span>
                                    {imageUploading
                                      ? 'আপলোড হচ্ছে...'
                                      : 'ডিভাইস থেকে ছবি আপলোড করুন'}
                                  </span>
                                </button>
                              </div>
                            )}

                            {pImageMode === 'gallery' && (
                              <div className="grid grid-cols-2 gap-2">
                                {BUILTIN_PRODUCT_IMAGES.map((img) => (
                                  <button
                                    key={img.id}
                                    type="button"
                                    onClick={() => setPImage(img.url)}
                                    className={`p-1.5 rounded-lg border text-left transition-all ${
                                      pImage === img.url
                                        ? 'border-stone-900 bg-amber-50'
                                        : 'border-stone-200 hover:border-stone-300'
                                    }`}
                                  >
                                    <img
                                      src={img.url}
                                      alt={img.labelBn}
                                      className="w-full h-16 object-cover rounded"
                                    />
                                    <span className="text-[10px] font-semibold text-stone-700 block mt-1 truncate">
                                      {img.labelBn}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            )}

                            {pImageMode === 'url' && (
                              <input
                                type="url"
                                value={pImage}
                                onChange={(e) => setPImage(e.target.value)}
                                placeholder="https://example.com/shirt.jpg"
                                className="w-full text-xs bg-stone-50 border border-stone-300 rounded-lg px-3 py-2.5 text-stone-900"
                              />
                            )}
                          </div>

                          {/* Right Column: Fields */}
                          <div className="lg:col-span-7 space-y-4">
                            <div>
                              <div className="flex items-center justify-between mb-1">
                                <label className="text-xs font-bold text-stone-800">
                                  ক্যাটাগরি নির্বাচন করুন <span className="text-red-500">*</span>
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveTab('categories');
                                    openNewCategoryForm();
                                  }}
                                  className="text-[11px] font-bold text-amber-700 hover:underline"
                                >
                                  + নতুন ক্যাটাগরি
                                </button>
                              </div>
                              {categories.length === 0 ? (
                                <p className="text-xs text-red-600 bg-red-50 p-2 rounded-lg">
                                  প্রথমে একটি ক্যাটাগরি তৈরি করুন।
                                </p>
                              ) : (
                                <select
                                  value={pCategory}
                                  onChange={(e) => setPCategory(e.target.value)}
                                  className="w-full text-sm font-semibold bg-stone-50 border border-stone-300 rounded-lg px-3 py-2.5 text-stone-900"
                                >
                                  {categories.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.nameBn} {!c.isActive ? '(লুকানো)' : ''}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-stone-800 mb-1">
                                পণ্যের নাম <span className="text-red-500">*</span>
                              </label>
                              <input
                                type="text"
                                required
                                value={pNameBn}
                                onChange={(e) => setPNameBn(e.target.value)}
                                placeholder="প্রিমিয়াম ১০০% কটন টি-শার্ট"
                                className="w-full text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2.5 text-stone-900"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-stone-800 mb-1">
                                সংক্ষিপ্ত বিবরণ
                              </label>
                              <input
                                type="text"
                                value={pTaglineBn}
                                onChange={(e) => setPTaglineBn(e.target.value)}
                                placeholder="১৯০+ GSM সফট সুতি কাপড় ও আরামদায়ক ফিটিং"
                                className="w-full text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                              />
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                              <div>
                                <label className="block text-xs font-bold text-stone-800 mb-1">
                                  বিক্রয় মূল্য (৳) <span className="text-red-500">*</span>
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  required
                                  value={pBasePrice}
                                  onChange={(e) => setPBasePrice(e.target.value)}
                                  placeholder="380"
                                  className="w-full text-sm font-bold font-mono-num bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-stone-800 mb-1">
                                  পূর্বের দাম (৳)
                                </label>
                                <input
                                  type="number"
                                  min="1"
                                  value={pOriginalPrice}
                                  onChange={(e) => setPOriginalPrice(e.target.value)}
                                  placeholder="500"
                                  className="w-full text-sm font-mono-num bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-bold text-stone-800 mb-1">
                                  GSM (ঘনত্ব)
                                </label>
                                <input
                                  type="number"
                                  min="50"
                                  max="1000"
                                  value={pGsm}
                                  onChange={(e) => setPGsm(e.target.value)}
                                  placeholder="190"
                                  className="w-full text-sm font-mono-num bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                                />
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-stone-800 mb-1">
                                কাপড়ের ধরন (Fabric)
                              </label>
                              <input
                                type="text"
                                value={pFabricBn}
                                onChange={(e) => setPFabricBn(e.target.value)}
                                placeholder="১০০% কম্বড কটন"
                                className="w-full text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                              />
                            </div>

                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-stone-800">
                                উপলব্ধ সাইজ
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {Array.from(new Set([...AVAILABLE_SIZES, ...pSizes])).map((sz) => {
                                  const active = pSizes.includes(sz);
                                  return (
                                    <button
                                      key={sz}
                                      type="button"
                                      onClick={() => toggleSize(sz)}
                                      className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border font-mono-num transition-all ${
                                        active
                                          ? 'bg-stone-900 text-white border-stone-900'
                                          : 'bg-stone-50 text-stone-500 border-stone-300 hover:bg-stone-100'
                                      }`}
                                    >
                                      {sz}
                                    </button>
                                  );
                                })}
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <input
                                  type="text"
                                  value={customSizeInput}
                                  onChange={(e) => setCustomSizeInput(e.target.value)}
                                  placeholder="অন্যান্য সাইজ (4XL, 40)"
                                  className="text-xs bg-stone-50 border border-stone-300 rounded-lg px-2.5 py-1.5 w-48"
                                />
                                <button
                                  type="button"
                                  onClick={handleAddCustomSize}
                                  className="px-3 py-1.5 text-xs font-bold bg-stone-200 hover:bg-stone-300 text-stone-800 rounded-lg"
                                >
                                  + যোগ
                                </button>
                              </div>
                            </div>

                            <div className="space-y-2">
                              <label className="block text-xs font-bold text-stone-800">
                                উপলব্ধ রঙ ({pColors.length}টি নির্বাচিত)
                              </label>
                              <div className="flex flex-wrap gap-2">
                                {Object.values(COMMON_COLORS).map((clr) => {
                                  const active = pColors.some((c) => c.id === clr.id);
                                  return (
                                    <button
                                      key={clr.id}
                                      type="button"
                                      onClick={() => togglePresetColor(clr)}
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all ${
                                        active
                                          ? 'border-stone-900 bg-stone-900 text-white'
                                          : 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50'
                                      }`}
                                    >
                                      <span
                                        className="w-3.5 h-3.5 rounded-full border border-white/50"
                                        style={{ backgroundColor: clr.hex }}
                                      />
                                      <span>{clr.nameBn}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {pColors.filter(
                                (c) => !Object.values(COMMON_COLORS).some((cc) => cc.id === c.id)
                              ).length > 0 && (
                                <div className="flex flex-wrap gap-2 pt-1">
                                  {pColors
                                    .filter(
                                      (c) =>
                                        !Object.values(COMMON_COLORS).some((cc) => cc.id === c.id)
                                    )
                                    .map((c) => (
                                      <button
                                        key={c.id}
                                        type="button"
                                        onClick={() => togglePresetColor(c)}
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-stone-900 bg-stone-900 text-white text-xs font-semibold"
                                      >
                                        <span
                                          className="w-3.5 h-3.5 rounded-full border border-white/50"
                                          style={{ backgroundColor: c.hex }}
                                        />
                                        <span>{c.nameBn}</span>
                                        <XIcon />
                                      </button>
                                    ))}
                                </div>
                              )}

                              <div className="flex flex-wrap items-center gap-2 pt-1 bg-stone-50 p-2 rounded-lg border border-stone-200">
                                <input
                                  type="color"
                                  value={newColorHex}
                                  onChange={(e) => setNewColorHex(e.target.value)}
                                  className="w-8 h-8 rounded cursor-pointer border-0 bg-transparent p-0"
                                  title="রঙ নির্বাচন করুন"
                                />
                                <input
                                  type="text"
                                  value={newColorName}
                                  onChange={(e) => setNewColorName(e.target.value)}
                                  placeholder="রঙের নাম"
                                  className="text-xs bg-white border border-stone-300 rounded-lg px-2.5 py-1.5 flex-1 min-w-[140px]"
                                />
                                <button
                                  type="button"
                                  onClick={handleAddCustomColor}
                                  className="px-3 py-1.5 text-xs font-bold bg-stone-800 hover:bg-stone-700 text-white rounded-lg"
                                >
                                  + রঙ যোগ
                                </button>
                              </div>
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-stone-800 mb-1">
                                বিস্তারিত বিবরণ
                              </label>
                              <textarea
                                rows={2}
                                value={pDescriptionBn}
                                onChange={(e) => setPDescriptionBn(e.target.value)}
                                placeholder="কাপড়ের মান, সেলাই ও ওয়াশ কেয়ার সংক্রান্ত তথ্য"
                                className="w-full text-xs bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-bold text-stone-800 mb-1">
                                মূল বৈশিষ্ট্য (প্রতি লাইনে একটি)
                              </label>
                              <textarea
                                rows={2}
                                value={pFeaturesText}
                                onChange={(e) => setPFeaturesText(e.target.value)}
                                placeholder={'১০০% খাঁটি সুতি\nরং পাকা'}
                                className="w-full text-xs bg-stone-50 border border-stone-300 rounded-lg px-3 py-2 text-stone-900"
                              />
                            </div>

                            <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                              <input
                                type="checkbox"
                                checked={pIsActive}
                                onChange={(e) => setPIsActive(e.target.checked)}
                                className="w-4 h-4 accent-stone-900"
                              />
                              <span className="text-xs font-bold text-stone-800">
                                স্টোরফ্রন্টে প্রদর্শন করুন
                              </span>
                            </label>
                          </div>
                        </div>

                        <div className="pt-4 border-t border-stone-200 flex items-center justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => setEditingProduct(null)}
                            className="px-4 py-2.5 text-xs font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl"
                          >
                            বাতিল
                          </button>
                          <button
                            type="submit"
                            disabled={actionBusy || imageUploading || categories.length === 0}
                            className="px-6 py-2.5 text-xs sm:text-sm font-bold bg-stone-900 hover:bg-stone-800 text-white rounded-xl shadow-md flex items-center gap-2 disabled:opacity-60"
                          >
                            {actionBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                            <span>সেভ করুন</span>
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                            <button
                              onClick={() => setFilterCategory('all')}
                              className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap ${
                                filterCategory === 'all'
                                  ? 'bg-stone-900 text-white'
                                  : 'bg-white text-stone-600 border border-stone-200'
                              }`}
                            >
                              সব ({products.length})
                            </button>
                            {categories.map((c) => (
                              <button
                                key={c.id}
                                onClick={() => setFilterCategory(c.id)}
                                className={`px-3 py-1.5 text-xs font-bold rounded-lg whitespace-nowrap ${
                                  filterCategory === c.id
                                    ? 'bg-stone-900 text-white'
                                    : 'bg-white text-stone-600 border border-stone-200'
                                }`}
                              >
                                {c.nameBn}
                              </button>
                            ))}
                          </div>

                          <div className="relative w-full sm:w-64">
                            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              placeholder="নাম দিয়ে খুঁজুন..."
                              className="w-full text-xs bg-white border border-stone-200 rounded-lg pl-9 pr-3 py-2"
                            />
                          </div>
                        </div>

                        {filteredAdminProducts.length === 0 ? (
                          <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center space-y-3">
                            <p className="text-sm font-bold text-stone-700">
                              কোনো প্রোডাক্ট পাওয়া যায়নি
                            </p>
                            <button
                              onClick={openNewProductForm}
                              className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold rounded-lg"
                            >
                              <Plus className="w-4 h-4" />
                              <span>নতুন প্রোডাক্ট যোগ করুন</span>
                            </button>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredAdminProducts.map((prod) => (
                              <div
                                key={prod.id}
                                className={`bg-white rounded-xl border p-3.5 flex gap-3.5 items-start ${
                                  prod.isActive === false
                                    ? 'border-stone-300 opacity-75'
                                    : 'border-stone-200'
                                }`}
                              >
                                <img
                                  src={prod.image}
                                  alt={prod.nameBn}
                                  className="w-20 h-20 rounded-lg object-cover bg-stone-100 shrink-0 border border-stone-200"
                                  referrerPolicy="no-referrer"
                                />
                                <div className="flex-1 min-w-0 space-y-1.5">
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <span className="text-[10px] font-bold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded">
                                        {getCategoryName(prod.category)}
                                      </span>
                                      {prod.isActive === false && (
                                        <span className="ml-1.5 text-[10px] font-bold text-stone-600 bg-stone-200 px-1.5 py-0.5 rounded">
                                          লুকানো
                                        </span>
                                      )}
                                      <h4 className="text-sm font-bold text-stone-900 truncate mt-1">
                                        {prod.nameBn}
                                      </h4>
                                    </div>
                                    <span className="text-sm font-black font-mono-num text-stone-900 shrink-0">
                                      ৳{prod.basePrice}
                                    </span>
                                  </div>

                                  <p className="text-[11px] text-stone-500">
                                    সাইজ:{' '}
                                    <strong className="text-stone-700">
                                      {prod.sizes.join(', ')}
                                    </strong>{' '}
                                    · রঙ: {prod.colors.length}টি · {prod.gsm} GSM
                                  </p>

                                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                                    <button
                                      onClick={() => openEditProductForm(prod)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold rounded-md"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                      <span>এডিট</span>
                                    </button>

                                    <button
                                      onClick={() => handleToggleProductVisibility(prod)}
                                      disabled={actionBusy}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-stone-100 hover:bg-stone-200 text-stone-700 text-[11px] font-bold rounded-md"
                                    >
                                      {prod.isActive === false ? (
                                        <>
                                          <Eye className="w-3 h-3 text-emerald-600" />
                                          <span>দেখান</span>
                                        </>
                                      ) : (
                                        <>
                                          <EyeOff className="w-3 h-3 text-stone-500" />
                                          <span>লুকান</span>
                                        </>
                                      )}
                                    </button>

                                    {confirmDeleteId === prod.id ? (
                                      <div className="inline-flex items-center gap-1">
                                        <button
                                          onClick={() => handleDeleteProduct(prod.id)}
                                          disabled={actionBusy}
                                          className="px-2 py-1 bg-red-600 text-white text-[11px] font-bold rounded-md"
                                        >
                                          নিশ্চিত ডিলিট
                                        </button>
                                        <button
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="px-2 py-1 bg-stone-200 text-stone-700 text-[11px] font-bold rounded-md"
                                        >
                                          না
                                        </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => setConfirmDeleteId(prod.id)}
                                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold rounded-md"
                                      >
                                        <Trash2 className="w-3 h-3" />
                                        <span>ডিলিট</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {/* ==================== TAB 2: CATEGORIES ==================== */}
                {activeTab === 'categories' && (
                  <div className="space-y-4">
                    {editingCategory ? (
                      <form
                        onSubmit={handleSaveCategory}
                        className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 max-w-lg"
                      >
                        <h3 className="text-base font-bold text-stone-900">
                          {editingCategory === 'new'
                            ? 'নতুন ক্যাটাগরি যোগ করুন'
                            : 'ক্যাটাগরি এডিট করুন'}
                        </h3>
                        <div>
                          <label className="block text-xs font-bold text-stone-800 mb-1">
                            ক্যাটাগরির নাম (বাংলায়) <span className="text-red-500">*</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={cNameBn}
                            onChange={(e) => setCNameBn(e.target.value)}
                            placeholder="যেমন: টি-শার্ট, হুডি, পাঞ্জাবি"
                            className="w-full text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs font-bold text-stone-800 mb-1">
                              ইংরেজি নাম
                            </label>
                            <input
                              type="text"
                              value={cNameEn}
                              onChange={(e) => setCNameEn(e.target.value)}
                              placeholder="T-Shirt"
                              className="w-full text-xs bg-stone-50 border border-stone-300 rounded-lg px-3 py-2"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-stone-800 mb-1">
                              সিরিয়াল
                            </label>
                            <input
                              type="number"
                              min="0"
                              max="1000"
                              value={cSortOrder}
                              onChange={(e) => setCSortOrder(e.target.value)}
                              className="w-full text-xs font-mono-num bg-stone-50 border border-stone-300 rounded-lg px-3 py-2"
                            />
                          </div>
                        </div>

                        <label className="flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={cIsActive}
                            onChange={(e) => setCIsActive(e.target.checked)}
                            className="w-4 h-4 accent-stone-900"
                          />
                          <span className="text-xs font-bold text-stone-800">
                            স্টোরফ্রন্টে সক্রিয় রাখুন
                          </span>
                        </label>

                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="submit"
                            disabled={actionBusy}
                            className="px-5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl"
                          >
                            সেভ করুন
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingCategory(null)}
                            className="px-4 py-2 bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold rounded-xl"
                          >
                            বাতিল
                          </button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {categories.map((cat) => {
                          const prodCount = products.filter((p) => p.category === cat.id).length;
                          return (
                            <div
                              key={cat.id}
                              className="bg-white rounded-xl border border-stone-200 p-4 space-y-3"
                            >
                              <div className="flex items-start justify-between">
                                <div>
                                  <h4 className="text-base font-bold text-stone-900">
                                    {cat.nameBn}
                                  </h4>
                                  <p className="text-[11px] text-stone-500">
                                    পণ্য: {prodCount} টি · সিরিয়াল: {cat.sortOrder}
                                  </p>
                                </div>
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                                    cat.isActive
                                      ? 'bg-emerald-50 text-emerald-700'
                                      : 'bg-stone-200 text-stone-600'
                                  }`}
                                >
                                  {cat.isActive ? 'চালু' : 'লুকানো'}
                                </span>
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  onClick={() => openEditCategoryForm(cat)}
                                  className="px-3 py-1 bg-stone-100 hover:bg-stone-200 text-stone-800 text-[11px] font-bold rounded-md inline-flex items-center gap-1"
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>এডিট</span>
                                </button>

                                {confirmDeleteCatId === cat.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      onClick={() => handleDeleteCategory(cat.id)}
                                      disabled={actionBusy}
                                      className="px-2 py-1 bg-red-600 text-white text-[11px] font-bold rounded-md"
                                    >
                                      নিশ্চিত?
                                    </button>
                                    <button
                                      onClick={() => setConfirmDeleteCatId(null)}
                                      className="px-2 py-1 bg-stone-200 text-stone-700 text-[11px] font-bold rounded-md"
                                    >
                                      না
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setConfirmDeleteCatId(cat.id)}
                                    disabled={prodCount > 0}
                                    title={
                                      prodCount > 0
                                        ? 'এই ক্যাটাগরিতে পণ্য থাকায় ডিলিট করা যাবে না'
                                        : 'ডিলিট করুন'
                                    }
                                    className="px-3 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold rounded-md inline-flex items-center gap-1 disabled:opacity-40"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>ডিলিট</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ==================== TAB 3: ADMINS ==================== */}
                {activeTab === 'admins' && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    <form
                      onSubmit={handleAddAdmin}
                      className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4"
                    >
                      <div>
                        <h3 className="text-base font-bold text-stone-900">
                          নতুন অ্যাডমিন যুক্ত করুন
                        </h3>
                        <p className="text-xs text-stone-500 mt-1">
                          অনুমোদিত Gmail ঠিকানা যুক্ত করলে সংশ্লিষ্ট ব্যক্তি ড্যাশবোর্ডে প্রবেশাধিকার পাবেন।
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          নাম
                        </label>
                        <input
                          type="text"
                          value={newAdminName}
                          onChange={(e) => setNewAdminName(e.target.value)}
                          placeholder="পূর্ণ নাম"
                          className="w-full text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold text-stone-800 mb-1">
                          Gmail ঠিকানা <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="email"
                          required
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          placeholder="example@gmail.com"
                          className="w-full text-xs sm:text-sm bg-stone-50 border border-stone-300 rounded-lg px-3 py-2"
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={actionBusy}
                        className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2"
                      >
                        {actionBusy && <Loader2 className="w-4 h-4 animate-spin" />}
                        <UserPlus className="w-4 h-4 text-amber-400" />
                        <span>অ্যাডমিন যুক্ত করুন</span>
                      </button>
                    </form>

                    <div className="lg:col-span-7 space-y-4">
                      <div className="bg-white rounded-2xl border border-stone-200 p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold text-stone-500">
                            বর্তমান সাইন-ইন অ্যাকাউন্ট
                          </p>
                          <p className="text-sm font-bold text-stone-900 truncate">
                            {user.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={handleSignOut}
                          disabled={actionBusy}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-xl transition-colors whitespace-nowrap shrink-0"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>সাইন আউট করুন</span>
                        </button>
                      </div>

                      <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">
                        <h3 className="text-base font-bold text-stone-900">
                          অনুমোদিত অ্যাডমিন তালিকা
                        </h3>

                        <div className="divide-y divide-stone-100">
                        <div className="py-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-bold text-stone-900">
                              {BOOTSTRAP_ADMIN_EMAIL}
                            </p>
                            <p className="text-[11px] text-amber-700 font-semibold">
                              প্রধান অ্যাডমিন
                            </p>
                          </div>
                        </div>

                        {admins.map((adm) => (
                          <div
                            key={adm.id}
                            className="py-3 flex items-center justify-between gap-3"
                          >
                            <div>
                              <p className="text-sm font-bold text-stone-900">{adm.email}</p>
                              {adm.displayName && (
                                <p className="text-[11px] text-stone-500">{adm.displayName}</p>
                              )}
                            </div>

                            {confirmRemoveAdminId === adm.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  onClick={() => handleRemoveAdmin(adm.id)}
                                  disabled={actionBusy}
                                  className="px-2.5 py-1 bg-red-600 text-white text-[11px] font-bold rounded-md"
                                >
                                  নিশ্চিত সরান
                                </button>
                                <button
                                  onClick={() => setConfirmRemoveAdminId(null)}
                                  className="px-2.5 py-1 bg-stone-200 text-stone-700 text-[11px] font-bold rounded-md"
                                >
                                  না
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => setConfirmRemoveAdminId(adm.id)}
                                className="px-2.5 py-1 bg-red-50 hover:bg-red-100 text-red-700 text-[11px] font-bold rounded-md inline-flex items-center gap-1"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>বাদ দিন</span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

function XIcon() {
  return (
    <svg className="w-3 h-3 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}
