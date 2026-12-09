import React from 'react';
import { ArrowDown, ShieldCheck, Truck, RefreshCw, PhoneCall } from 'lucide-react';
import { HOTLINE_NUMBER } from '../data/products';
import { CategoryItem } from '../types';
import heroApparelImg from '../assets/images/hero_apparel_collection_1793952576639.jpg';

interface HeroProps {
  categories: CategoryItem[];
  onScrollToCatalog: () => void;
  onSelectCategory: (category: string) => void;
}

export const Hero: React.FC<HeroProps> = ({
  categories,
  onScrollToCatalog,
  onSelectCategory,
}) => {
  return (
    <section className="bg-stone-900 text-stone-100 py-10 md:py-16 border-b border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          
          {/* Left Text & Direct Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-400 bg-amber-400/10 px-3 py-1 rounded-md border border-amber-400/20">
              <span>১০০% খাঁটি সুতি পোশাক</span>
              <span aria-hidden="true">·</span>
              <span>ক্যাশ অন ডেলিভারি</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-tight text-balance">
              প্রিমিয়াম গেঞ্জি, টি-শার্ট ও পোলো শার্টের অনলাইন শপ
            </h1>

            <p className="text-sm sm:text-base text-stone-300 max-w-xl leading-relaxed">
              সফট কম্বড সুতির নরম গেঞ্জি, ১৯০+ GSM হেভি কটন টি-শার্ট এবং নিখুঁত হ্যানিকম্ব ম্যাটি পোলো শার্ট। সাইজ ও পছন্দের রঙ বেছে নিয়ে নিশ্চিন্তে অর্ডার করুন।
            </p>

            {/* Quick Filter Jump Buttons */}
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-stone-400 font-semibold mr-1">দ্রুত দেখুন:</span>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => onSelectCategory(cat.id)}
                    className="px-3 py-1.5 bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 rounded-lg transition-colors border border-stone-700"
                  >
                    {cat.nameBn}
                  </button>
                ))}
              </div>
            )}

            {/* Main Action CTAs */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={onScrollToCatalog}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all shadow-md"
              >
                <span>পণ্য দেখুন ও অর্ডার করুন</span>
                <ArrowDown className="w-4 h-4" />
              </button>

              <a
                href={`tel:${HOTLINE_NUMBER.replace(/\D/g, '')}`}
                className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-stone-300 hover:text-white bg-stone-800/80 hover:bg-stone-800 rounded-xl border border-stone-700 transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-amber-400" />
                <span>ফোনে অর্ডার: {HOTLINE_NUMBER}</span>
              </a>
            </div>

            {/* Simple Trust Markers */}
            <div className="pt-6 grid grid-cols-3 gap-3 border-t border-stone-800 text-xs text-stone-300">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>পণ্য দেখে টাকা দিন</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>১০০% সুতি গ্যারান্টি</span>
              </div>
              <div className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-amber-400 shrink-0" />
                <span>সহজ সাইজ এক্সচেঞ্জ</span>
              </div>
            </div>

          </div>

          {/* Right Product Showcase Banner */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-stone-800 shadow-xl bg-stone-800">
              <img
                src={heroApparelImg}
                alt="MKOutfit টি-শার্ট ও পোলো শার্ট"
                className="w-full h-72 sm:h-84 md:h-96 object-cover object-center"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};
