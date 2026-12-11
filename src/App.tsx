import React, { useState, useEffect } from 'react';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { ProductSection } from './components/ProductSection';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutModal } from './components/CheckoutModal';
import { OrderSuccessModal } from './components/OrderSuccessModal';
import { FloatingWhatsAppButton } from './components/FloatingWhatsAppButton';
import { Footer } from './components/Footer';
import { AdminPage } from './components/AdminPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DEFAULT_CATEGORIES, PRODUCTS, WHATSAPP_NUMBER, HOTLINE_NUMBER } from './data/products';
import { CategoryItem, Product, ProductCategory, ProductColor, CartItem, CustomerOrder } from './types';
import { auth } from './lib/firebase';
import { checkIsAdmin, subscribePublicCatalog } from './services/catalogService';
import { MessageCircle, ShieldCheck, Truck, RefreshCw } from 'lucide-react';

function isAdminPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '/admin';
}

function MainApp() {
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);
  const [activeCategory, setActiveCategory] = useState<ProductCategory>('all');
  const [categories, setCategories] = useState<CategoryItem[]>(DEFAULT_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(PRODUCTS);
  const [catalogLoading, setCatalogLoading] = useState(true);

  // Firebase Auth & Admin state
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [rejectedEmail, setRejectedEmail] = useState<string | null>(null);

  // Cart state persisted to localStorage
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('mkoutfit_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals state
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [lastPlacedOrder, setLastPlacedOrder] = useState<CustomerOrder | null>(null);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
      setCurrentPath(path);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    setCatalogLoading(true);
    const unsubscribe = subscribePublicCatalog(
      (res) => {
        setCategories(res.categories);
        setProducts(res.products);
        setCatalogLoading(false);
      },
      () => {
        setCatalogLoading(false);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let latestCheckId = 0;
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      const checkId = ++latestCheckId;
      if (currentUser) {
        setAuthLoading(true);
        try {
          const adminStatus = await checkIsAdmin(currentUser);
          if (checkId !== latestCheckId) return;
          if (adminStatus) {
            setRejectedEmail(null);
            setUser(currentUser);
            setIsAdmin(true);
          } else {
            const deniedEmail = currentUser.email || 'অজানা অ্যাকাউন্ট';
            setRejectedEmail(deniedEmail);
            setUser(null);
            setIsAdmin(false);
            await signOut(auth).catch((err) => console.error('Auto sign-out failed:', err));
          }
        } catch {
          if (checkId !== latestCheckId) return;
          const deniedEmail = currentUser.email || 'অজানা অ্যাকাউন্ট';
          setRejectedEmail(deniedEmail);
          setUser(null);
          setIsAdmin(false);
          await signOut(auth).catch((err) => console.error('Auto sign-out failed:', err));
        } finally {
          if (checkId === latestCheckId) {
            setAuthLoading(false);
          }
        }
      } else {
        setUser(null);
        setIsAdmin(false);
        setAuthLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem('mkoutfit_cart', JSON.stringify(cart));
    } catch (e) {
      console.error('Failed to save cart to localStorage', e);
    }
  }, [cart]);

  // Dedicated /admin route view
  if (isAdminPath(currentPath)) {
    return (
      <AdminPage
        user={user}
        isAdmin={isAdmin}
        authLoading={authLoading}
        rejectedEmail={rejectedEmail}
        onClearRejectedEmail={() => setRejectedEmail(null)}
        onBackToStore={() => navigateTo('/')}
      />
    );
  }

  // Handlers
  const handleAddToCart = (
    product: Product,
    size: string,
    color: ProductColor,
    quantity: number
  ) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          item.productId === product.id &&
          item.selectedSize === size &&
          item.selectedColor.id === color.id
      );

      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: next[existingIdx].quantity + quantity,
        };
        return next;
      }

      const newItem: CartItem = {
        id: `${product.id}-${size}-${color.id}-${Date.now()}`,
        productId: product.id,
        titleBn: product.nameBn,
        category: product.category,
        selectedSize: size,
        selectedColor: color,
        unitPrice: product.basePrice,
        quantity,
        image: product.image,
      };
      return [newItem, ...prev];
    });
  };

  const handleBuyNow = (
    product: Product,
    size: string,
    color: ProductColor,
    quantity: number
  ) => {
    handleAddToCart(product, size, color, quantity);
    setIsCheckoutOpen(true);
  };

  const handleUpdateQuantity = (id: string, newQty: number) => {
    if (newQty <= 0) {
      handleRemoveItem(id);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, quantity: newQty } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSelectCategory = (category: ProductCategory) => {
    setActiveCategory(category);
    const el = document.getElementById('products-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleScrollToCatalog = () => {
    const el = document.getElementById('products-catalog');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleProceedToCheckout = () => {
    setIsCartOpen(false);
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = (order: CustomerOrder) => {
    setLastPlacedOrder(order);
    setIsCheckoutOpen(false);
    setCart([]);
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-stone-900 selection:bg-amber-200">
      
      {/* Top Banner */}
      <div className="bg-stone-950 text-stone-300 py-1.5 px-4 text-xs font-medium border-b border-stone-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold">MKOutfit</span>
            <span aria-hidden="true">·</span>
            <span>১০০% খাঁটি সুতি পোশাকের অনলাইন শপ</span>
          </div>

          <div className="flex items-center gap-3 text-[11px]">
            <span className="hidden sm:inline">সারা দেশে ক্যাশ অন ডেলিভারি</span>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-bold"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp: {HOTLINE_NUMBER}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Top Navigation (Zero Admin Links) */}
      <Navbar
        cartCount={totalCartCount}
        categories={categories}
        onOpenCart={() => setIsCartOpen(true)}
        onSelectCategory={handleSelectCategory}
      />

      <main className="flex-1">
        <Hero
          categories={categories}
          onScrollToCatalog={handleScrollToCatalog}
          onSelectCategory={handleSelectCategory}
        />

        <ProductSection
          products={products}
          categories={categories}
          loading={catalogLoading}
          activeCategory={activeCategory}
          onSelectCategory={setActiveCategory}
          onAddToCart={handleAddToCart}
          onBuyNow={handleBuyNow}
        />

        <section className="py-12 bg-white border-t border-stone-200">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-4">
            <h3 className="text-xl sm:text-2xl font-bold text-stone-900">
              নিশ্চিন্তে ক্যাশ অন ডেলিভারিতে অর্ডার করুন
            </h3>
            <p className="text-xs sm:text-sm text-stone-600 max-w-xl mx-auto leading-relaxed">
              ডেলিভারি ম্যানের কাছ থেকে পার্সেল দেখে তারপর টাকা দিন। সাইজ নিয়ে কোনো সমস্যা হলে ৭ দিনের মধ্যে সহজে এক্সচেঞ্জ করতে পারবেন।
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-4 text-xs font-semibold text-stone-800">
              <span className="flex items-center gap-1.5 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                <Truck className="w-4 h-4 text-amber-600" />
                ঢাকা ৳৭০ / ঢাকার বাইরে ৳১৩০
              </span>
              <span className="flex items-center gap-1.5 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                ১০০% কম্বড সুতির গ্যারান্টি
              </span>
              <span className="flex items-center gap-1.5 bg-stone-100 px-3 py-1.5 rounded-lg border border-stone-200">
                <RefreshCw className="w-4 h-4 text-blue-600" />
                ৭ দিনের সহজ এক্সচেঞ্জ
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer (Zero Admin Links) */}
      <Footer
        categories={categories}
        onSelectCategory={handleSelectCategory}
      />

      <FloatingWhatsAppButton />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveItem}
        onProceedToCheckout={handleProceedToCheckout}
        onExploreProducts={handleScrollToCatalog}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        items={cart}
        onOrderSuccess={handleOrderSuccess}
      />

      <OrderSuccessModal
        order={lastPlacedOrder}
        onClose={() => setLastPlacedOrder(null)}
      />

    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
