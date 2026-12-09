import React, { useState, useEffect } from 'react';
import { ShoppingBag, Zap, Check, MessageCircle, Loader2 } from 'lucide-react';
import { CategoryItem, Product, ProductColor, ProductCategory } from '../types';
import { generateQuickWhatsAppProductOrder } from '../utils/whatsapp';
import { sanitizeImageUrl } from '../utils/imageHelper';

interface ProductSectionProps {
  products: Product[];
  categories: CategoryItem[];
  loading?: boolean;
  activeCategory: ProductCategory;
  onSelectCategory: (category: ProductCategory) => void;
  onAddToCart: (product: Product, size: string, color: ProductColor, quantity: number) => void;
  onBuyNow: (product: Product, size: string, color: ProductColor, quantity: number) => void;
}

export const ProductSection: React.FC<ProductSectionProps> = ({
  products,
  categories,
  loading = false,
  activeCategory,
  onSelectCategory,
  onAddToCart,
  onBuyNow,
}) => {
  const [selectedVariants, setSelectedVariants] = useState<
    Record<string, { size: string; color: ProductColor; quantity: number }>
  >({});

  useEffect(() => {
    setSelectedVariants((prev) => {
      const next = { ...prev };
      products.forEach((p) => {
        if (!next[p.id]) {
          next[p.id] = {
            size: p.sizes.includes('L') ? 'L' : p.sizes[0] || 'L',
            color: p.colors[0],
            quantity: 1,
          };
        } else {
          // Sync if admin updated available sizes/colors
          const validSize = p.sizes.includes(next[p.id].size)
            ? next[p.id].size
            : p.sizes[0] || 'L';
          const validColor =
            p.colors.find((c) => c.id === next[p.id].color?.id) || p.colors[0];
          next[p.id] = {
            ...next[p.id],
            size: validSize,
            color: validColor,
          };
        }
      });
      return next;
    });
  }, [products]);

  const [addedToast, setAddedToast] = useState<string | null>(null);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const handleVariantChange = (
    productId: string,
    updates: Partial<{ size: string; color: ProductColor; quantity: number }>
  ) => {
    setSelectedVariants((prev) => ({
      ...prev,
      [productId]: {
        ...prev[productId],
        ...updates,
      },
    }));
  };

  const getCurrentVariant = (product: Product) =>
    selectedVariants[product.id] || {
      size: product.sizes[0] || 'L',
      color: product.colors[0],
      quantity: 1,
    };

  const handleAdd = (product: Product) => {
    const variant = getCurrentVariant(product);
    onAddToCart(product, variant.size, variant.color, variant.quantity);
    setAddedToast(product.id);
    setTimeout(() => setAddedToast(null), 1500);
  };

  const handleDirectBuy = (product: Product) => {
    const variant = getCurrentVariant(product);
    onBuyNow(product, variant.size, variant.color, variant.quantity);
  };

  const handleQuickWhatsApp = (product: Product) => {
    const variant = getCurrentVariant(product);
    const waUrl = generateQuickWhatsAppProductOrder(
      product.nameBn,
      variant.size,
      variant.color.nameBn,
      product.basePrice * variant.quantity
    );
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const filteredProducts =
    activeCategory === 'all'
      ? products
      : products.filter((p) => p.category === activeCategory);

  const getCategoryLabel = (catId: string) =>
    categories.find((c) => c.id === catId)?.nameBn || catId;

  return (
    <section id="products-catalog" className="py-12 md:py-18 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Simple & Clean Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
          <div>
            <h2 className="text-2xl sm:text-3xl font-black text-stone-900">
              আমাদের পোশাকসমূহ
            </h2>
            <p className="text-xs sm:text-sm text-stone-600 mt-1">
              পছন্দের রঙ ও সাইজ সিলেক্ট করে সহজেই অর্ডার সম্পন্ন করুন
            </p>
          </div>

          {/* Dynamic Category Tab Buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-stone-200 rounded-xl overflow-x-auto shrink-0">
            <button
              onClick={() => onSelectCategory('all')}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap ${
                activeCategory === 'all'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              সব পোশাক
            </button>
            {categories.map((tab) => (
              <button
                key={tab.id}
                onClick={() => onSelectCategory(tab.id)}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-bold rounded-lg transition-all whitespace-nowrap ${
                  activeCategory === tab.id
                    ? 'bg-white text-stone-900 shadow-xs'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {tab.nameBn}
              </button>
            ))}
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center text-stone-500 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-stone-700" />
            <p className="text-sm font-medium">পোশাক লোড হচ্ছে...</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-16 text-center bg-white rounded-2xl border border-stone-200 mt-8 p-8 space-y-3">
            <p className="text-base font-bold text-stone-800">
              এই ক্যাটাগরিতে বর্তমানে কোনো পোশাক নেই
            </p>
            <p className="text-xs text-stone-500">
              অন্যান্য ক্যাটাগরি ঘুরে দেখুন অথবা সম্পূর্ণ কালেকশন ব্রাউজ করুন।
            </p>
            {activeCategory !== 'all' && (
              <button
                type="button"
                onClick={() => onSelectCategory('all')}
                className="inline-flex items-center px-4 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors"
              >
                সব পোশাক দেখুন
              </button>
            )}
          </div>
        ) : (
          /* Product Grid */
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filteredProducts.map((product) => {
              const currentVariant = getCurrentVariant(product);
              const isJustAdded = addedToast === product.id;
              const discount = Math.max(0, product.originalPrice - product.basePrice);

              return (
                <div
                  key={product.id}
                  className="bg-white rounded-2xl border border-stone-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                >
                  {/* Product Image */}
                  <div className="relative bg-stone-100 aspect-4/3 overflow-hidden">
                    {sanitizeImageUrl(product.image) && !brokenImages[product.id] ? (
                      <img
                        src={sanitizeImageUrl(product.image)}
                        alt={product.nameBn}
                        className="w-full h-full object-cover object-center"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [product.id]: true }))
                        }
                      />
                    ) : (
                      <div className="w-full h-full bg-linear-to-br from-stone-200 via-stone-100 to-stone-200 flex flex-col items-center justify-center p-4 text-center text-stone-500 gap-2">
                        <ShoppingBag className="w-8 h-8 text-stone-400" />
                        <span className="text-xs font-semibold text-stone-600 line-clamp-2">
                          {product.nameBn}
                        </span>
                      </div>
                    )}
                    
                    {/* Discount tag */}
                    {discount > 0 && (
                      <div className="absolute top-3 left-3 bg-red-600 text-white text-xs font-bold px-2 py-0.5 rounded shadow-xs">
                        ৳{discount} ছাড়
                      </div>
                    )}

                    {/* Fabric badge */}
                    <div className="absolute top-3 right-3 bg-stone-900/80 text-white text-[11px] font-medium px-2 py-0.5 rounded backdrop-blur-xs">
                      {product.gsm} GSM
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500 mb-1">
                        <span className="font-semibold text-amber-800">
                          {getCategoryLabel(product.category)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{product.fabricBn}</span>
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-stone-900 leading-snug">
                        {product.nameBn}
                      </h3>
                      <p className="text-xs text-stone-500 mt-1 line-clamp-2">
                        {product.taglineBn}
                      </p>

                      {/* Price */}
                      <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-black text-stone-900 font-mono-num">
                          ৳{product.basePrice}
                        </span>
                        {product.originalPrice > product.basePrice && (
                          <span className="text-sm text-stone-400 line-through font-mono-num">
                            ৳{product.originalPrice}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* 1. Color Selector */}
                    {product.colors.length > 0 && (
                      <div className="pt-2 border-t border-stone-100 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-stone-500 font-medium">রঙ নির্বাচন করুন:</span>
                          <span className="font-bold text-stone-800">
                            {currentVariant.color?.nameBn}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2 flex-wrap">
                          {product.colors.map((color) => {
                            const isSelected = currentVariant.color?.id === color.id;
                            return (
                              <button
                                key={color.id}
                                type="button"
                                onClick={() => handleVariantChange(product.id, { color })}
                                className={`w-7 h-7 rounded-full border transition-all flex items-center justify-center relative ${
                                  isSelected
                                    ? 'ring-2 ring-stone-900 ring-offset-2 scale-110 border-stone-400'
                                    : 'border-stone-300 hover:scale-105'
                                }`}
                                style={{ backgroundColor: color.hex }}
                                title={color.nameBn}
                                aria-label={color.nameBn}
                              >
                                {isSelected && (
                                  <Check
                                    className={`w-3.5 h-3.5 ${
                                      color.isDark ? 'text-white' : 'text-stone-900'
                                    }`}
                                  />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. Size Selector */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-stone-500 font-medium">সাইজ নির্বাচন করুন:</span>
                        <span className="font-bold font-mono-num text-stone-800">
                          {currentVariant.size}
                        </span>
                      </div>

                      <div className="grid grid-cols-4 gap-2">
                        {product.sizes.map((size) => {
                          const isSelected = currentVariant.size === size;
                          return (
                            <button
                              key={size}
                              type="button"
                              onClick={() => handleVariantChange(product.id, { size })}
                              className={`py-2 text-xs font-bold rounded-lg transition-all font-mono-num ${
                                isSelected
                                  ? 'bg-stone-900 text-white shadow-xs'
                                  : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                              }`}
                            >
                              {size}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Quantity */}
                    <div className="flex items-center justify-between text-xs pt-1">
                      <span className="text-stone-500 font-medium">পরিমাণ:</span>
                      <div className="flex items-center border border-stone-300 rounded-lg overflow-hidden bg-stone-50">
                        <button
                          type="button"
                          onClick={() =>
                            handleVariantChange(product.id, {
                              quantity: Math.max(1, currentVariant.quantity - 1),
                            })
                          }
                          className="px-3 py-1 text-stone-700 hover:bg-stone-200 font-bold"
                          aria-label="কমান"
                        >
                          -
                        </button>
                        <span className="px-3 font-bold font-mono-num text-stone-900">
                          {currentVariant.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleVariantChange(product.id, {
                              quantity: currentVariant.quantity + 1,
                            })
                          }
                          className="px-3 py-1 text-stone-700 hover:bg-stone-200 font-bold"
                          aria-label="বাড়ান"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    {/* Main Action Buttons */}
                    <div className="space-y-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleDirectBuy(product)}
                        className="w-full py-3 px-4 text-xs sm:text-sm font-bold rounded-xl bg-stone-900 hover:bg-stone-800 text-white shadow-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span>অর্ডার করুন (ক্যাশ অন ডেলিভারি)</span>
                      </button>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleAdd(product)}
                          className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all flex items-center justify-center gap-1 ${
                            isJustAdded
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-stone-300 text-stone-800 hover:bg-stone-100'
                          }`}
                        >
                          {isJustAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>যোগ হয়েছে</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5 text-stone-500" />
                              <span>কার্টে নিন</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleQuickWhatsApp(product)}
                          className="py-2 px-3 text-xs font-semibold rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200 transition-colors flex items-center justify-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                          <span>হোয়াটসঅ্যাপ</span>
                        </button>
                      </div>
                    </div>

                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
};
