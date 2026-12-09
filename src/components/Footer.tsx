import React from 'react';
import { Phone, MessageCircle, MapPin, ShieldCheck, RefreshCw, Truck } from 'lucide-react';
import { WHATSAPP_NUMBER, HOTLINE_NUMBER } from '../data/products';
import { CategoryItem } from '../types';

interface FooterProps {
  categories: CategoryItem[];
  onSelectCategory: (category: string) => void;
}

export const Footer: React.FC<FooterProps> = ({
  categories,
  onSelectCategory,
}) => {
  return (
    <footer className="bg-stone-950 text-stone-300 border-t border-stone-800">
      {/* 3 Value Pillars */}
      <div className="border-b border-stone-800/80 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-amber-400 shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">ক্যাশ অন ডেলিভারি</h4>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  পণ্য হাতে পেয়ে দেখে টাকা দিন। ঢাকা ৳৭০, ঢাকার বাইরে ৳১৩০।
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-amber-400 shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">১০০% সুতি কটন ফেব্রিক</h4>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  রঙ ও সুতার স্থায়ী গ্যারান্টি, প্রি-শ্রিঙ্ক ও এনজাইম ওয়াশড।
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-stone-900 border border-stone-800 flex items-center justify-center text-amber-400 shrink-0">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white">৭ দিনের সহজ এক্সচেঞ্জ</h4>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  সাইজ নিয়ে কোনো সমস্যা হলে দ্রুত সাইজ পরিবর্তনের সুবিধা।
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Footer Links */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          
          {/* Brand Info */}
          <div className="md:col-span-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/assets/aistudio/image_3b6c767e.png"
                alt="MKOutfit লোগো"
                className="w-10 h-10 rounded-lg object-cover bg-black border border-stone-800 shrink-0"
                referrerPolicy="no-referrer"
              />
              <span className="text-lg font-brand font-black tracking-tight text-white">
                MKOutfit
              </span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed max-w-sm">
              প্রিমিয়াম কোয়ালিটির ১০০% কটন গেঞ্জি, টি-শার্ট ও পোলো শার্টের নির্ভরযোগ্য অনলাইন শপ। পছন্দের সাইজ ও রঙ বেছে নিয়ে নিশ্চিন্তে হোম ডেলিভারিতে অর্ডার করুন।
            </p>
            <div className="text-xs text-stone-400 space-y-1 pt-1">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0" />
                <span>ঢাকা, বাংলাদেশ</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-mono-num">হটলাইন: {HOTLINE_NUMBER}</span>
              </p>
              <p className="flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-mono-num">WhatsApp: +{WHATSAPP_NUMBER}</span>
              </p>
            </div>
          </div>

          {/* Categories */}
          <div className="md:col-span-3 space-y-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              ক্যাটাগরি
            </h4>
            <ul className="space-y-1.5 text-xs text-stone-400">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    onClick={() => onSelectCategory(cat.id)}
                    className="hover:text-amber-400 transition-colors text-left"
                  >
                    {cat.nameBn}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Help */}
          <div className="md:col-span-3 space-y-2">
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">
              অর্ডার ও ডেলিভারি
            </h4>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li>সারা দেশে ক্যাশ অন ডেলিভারি</li>
              <li>ঢাকা সিটি: ৳৭০ (২৪-৪৮ ঘণ্টা)</li>
              <li>ঢাকার বাইরে: ৳১৩০ (২-৩ দিন)</li>
              <li>
                <a
                  href={`https://wa.me/${WHATSAPP_NUMBER}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-400 hover:underline flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>হোয়াটসঅ্যাপ সাপোর্ট</span>
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar */}
        <div className="mt-8 pt-5 border-t border-stone-800/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <p>© {new Date().getFullYear()} MKOutfit. সর্বস্বত্ব সংরক্ষিত।</p>
          <p>মেইড ইন বাংলাদেশ</p>
        </div>

      </div>
    </footer>
  );
};
