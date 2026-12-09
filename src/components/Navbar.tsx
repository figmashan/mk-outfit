import React from 'react';
import { ShoppingBag, MessageCircle } from 'lucide-react';
import { WHATSAPP_NUMBER } from '../data/products';
import { CategoryItem } from '../types';

interface NavbarProps {
  cartCount: number;
  categories: CategoryItem[];
  onOpenCart: () => void;
  onSelectCategory: (category: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  cartCount,
  categories,
  onOpenCart,
  onSelectCategory,
}) => {
  const navCategories = categories.slice(0, 4);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-6 sm:gap-8 h-16 sm:h-18">
          
          {/* Zone 1: Single text element wordmark */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory('all');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center gap-2.5 group whitespace-nowrap shrink-0"
          >
            <img
              src="/assets/aistudio/image_3b6c767e.png"
              alt="MKOutfit লোগো"
              className="w-10 h-10 rounded-lg object-cover bg-black border border-stone-800 shrink-0"
              referrerPolicy="no-referrer"
            />
            <span className="text-xl font-brand font-black tracking-tight text-stone-950">
              MKOutfit
            </span>
          </a>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-stone-700">
            <button
              onClick={() => onSelectCategory('all')}
              className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
            >
              সব পোশাক
            </button>
            {navCategories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className="hover:text-stone-950 transition-colors whitespace-nowrap shrink-0"
              >
                {cat.nameBn}
              </button>
            ))}
          </nav>

          {/* Zone 3: Primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('আসসালামু আলাইকুম MKOutfit! আমি সরাসরি হোয়াটসঅ্যাপে অর্ডার করতে চাই।')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors whitespace-nowrap shrink-0 border border-emerald-200"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>হোয়াটসঅ্যাপ অর্ডার</span>
            </a>

            <button
              onClick={onOpenCart}
              className="relative flex items-center gap-2 px-3.5 py-2 text-xs font-bold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors whitespace-nowrap shrink-0 shadow-xs"
              aria-label="শপিং ব্যাগ"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>ব্যাগ</span>
              {cartCount > 0 && (
                <span className="font-mono-num ml-0.5 px-1.5 py-0.2 bg-amber-400 text-stone-950 text-xs font-black rounded-full">
                  {cartCount}
                </span>
              )}
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
