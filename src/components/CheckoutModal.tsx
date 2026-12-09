import React, { useState } from 'react';
import { X, Phone, MessageCircle, CheckCircle } from 'lucide-react';
import { CartItem, CustomerOrder } from '../types';
import { generateWhatsAppOrderUrl } from '../utils/whatsapp';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  onOrderSuccess: (order: CustomerOrder) => void;
}

export const CheckoutModal: React.FC<CheckoutModalProps> = ({
  isOpen,
  onClose,
  items,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka_inside' | 'dhaka_outside'>('dhaka_inside');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; address?: string }>({});

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryCharge = deliveryZone === 'dhaka_inside' ? 70 : 130;
  const grandTotal = subtotal + deliveryCharge;

  const validate = () => {
    const errs: { name?: string; phone?: string; address?: string } = {};
    if (!customerName.trim()) {
      errs.name = 'অনুগ্রহ করে আপনার পুরো নাম লিখুন';
    }
    
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (!customerPhone.trim()) {
      errs.phone = 'অনুগ্রহ করে সচল মোবাইল নম্বর দিন';
    } else if (cleanPhone.length < 11 || (!cleanPhone.startsWith('01') && !cleanPhone.startsWith('8801'))) {
      errs.phone = 'সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)';
    }

    if (!address.trim() || address.trim().length < 6) {
      errs.address = 'অনুগ্রহ করে সম্পূর্ণ ঠিকানা লিখুন (যেমন: বাসা নং, রোড, থানা, জেলা)';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const createOrderObject = (): CustomerOrder => {
    const orderId = `MK-${Math.floor(10000 + Math.random() * 90000)}`;
    return {
      orderId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      address: address.trim(),
      deliveryZone,
      paymentMethod: 'cod',
      notes: '',
      items: [...items],
      subtotal,
      deliveryCharge,
      totalAmount: grandTotal,
      createdAt: new Date().toISOString(),
    };
  };

  const handleConfirmWebsiteOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const order = createOrderObject();
    onOrderSuccess(order);
  };

  const handleSendViaWhatsApp = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const order = createOrderObject();
    const waUrl = generateWhatsAppOrderUrl(order);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
    onOrderSuccess(order);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
      <div
        className="relative bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-4"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50 flex items-center justify-between">
          <div>
            <h3 className="text-lg sm:text-xl font-bold text-stone-900">
              অর্ডার সম্পন্ন করুন
            </h3>
            <p className="text-xs text-stone-500 mt-0.5">
              ক্যাশ অন ডেলিভারিতে নিশ্চিন্তে কেনাকাটা করুন
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-700 rounded-lg hover:bg-stone-200/60 transition-colors"
            aria-label="বন্ধ করুন"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleConfirmWebsiteOrder} className="p-4 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          
          {/* Order Summary Strip */}
          <div className="bg-stone-50 rounded-xl p-3.5 border border-stone-200 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-stone-800 border-b border-stone-200 pb-1.5">
              <span>অর্ডারকৃত পণ্যসমূহ ({items.length} টি)</span>
              <span className="font-mono-num text-stone-900">সাবটোটাল: ৳{subtotal}</span>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
              {items.map((item) => (
                <div key={item.id} className="flex items-center justify-between text-xs text-stone-700">
                  <span className="truncate max-w-[70%]">
                    {item.titleBn} ({item.selectedSize}, {item.selectedColor.nameBn}) × {item.quantity}
                  </span>
                  <span className="font-mono-num font-semibold">
                    ৳{item.unitPrice * item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Inputs */}
          <div className="space-y-3.5">
            {/* Customer Name */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                আপনার নাম <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="আপনার পুরো নাম লিখুন"
                className={`w-full text-xs sm:text-sm bg-stone-50 border rounded-lg px-3.5 py-2.5 text-stone-900 focus:outline-none focus:ring-2 ${
                  errors.name ? 'border-red-400 focus:ring-red-300' : 'border-stone-300 focus:ring-stone-900'
                }`}
              />
              {errors.name && <p className="text-[11px] text-red-600 mt-1">{errors.name}</p>}
            </div>

            {/* Mobile Number */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                মোবাইল নম্বর <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-400">
                  <Phone className="w-4 h-4" />
                </div>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => {
                    setCustomerPhone(e.target.value);
                    if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="01XXXXXXXXX"
                  className={`w-full text-xs sm:text-sm bg-stone-50 border rounded-lg pl-9 pr-3.5 py-2.5 text-stone-900 font-mono-num focus:outline-none focus:ring-2 ${
                    errors.phone ? 'border-red-400 focus:ring-red-300' : 'border-stone-300 focus:ring-stone-900'
                  }`}
                />
              </div>
              {errors.phone && <p className="text-[11px] text-red-600 mt-1">{errors.phone}</p>}
            </div>

            {/* Delivery Location */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1.5">
                ডেলিভারি এরিয়া <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeliveryZone('dhaka_inside')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    deliveryZone === 'dhaka_inside'
                      ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">ঢাকা সিটির ভিতরে</span>
                    <span className="text-xs font-mono-num font-bold text-amber-400">৳৭০</span>
                  </div>
                  <span className="text-[11px] opacity-75 block mt-0.5">২৪ - ৪৮ ঘণ্টার মধ্যে</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeliveryZone('dhaka_outside')}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    deliveryZone === 'dhaka_outside'
                      ? 'border-stone-900 bg-stone-900 text-white shadow-xs'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">ঢাকার বাইরে সারা দেশে</span>
                    <span className="text-xs font-mono-num font-bold text-amber-400">৳১৩০</span>
                  </div>
                  <span className="text-[11px] opacity-75 block mt-0.5">২ - ৩ কার্যদিবসের মধ্যে</span>
                </button>
              </div>
            </div>

            {/* Full Delivery Address */}
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-1">
                সম্পূর্ণ ডেলিভারি ঠিকানা <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => {
                  setAddress(e.target.value);
                  if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                }}
                placeholder="বাসা নং, রোড বা এরিয়া, থানা/উপজেলা, জেলা"
                className={`w-full text-xs sm:text-sm bg-stone-50 border rounded-lg px-3 py-2 text-stone-900 focus:outline-none focus:ring-2 ${
                  errors.address ? 'border-red-400 focus:ring-red-300' : 'border-stone-300 focus:ring-stone-900'
                }`}
              />
              {errors.address && <p className="text-[11px] text-red-600 mt-0.5">{errors.address}</p>}
            </div>

            {/* Payment Method */}
            <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 text-xs text-stone-700 space-y-1">
              <span className="font-bold text-stone-900 block">পেমেন্ট মেথড:</span>
              <p className="text-emerald-700 font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে মূল্য পরিশোধ করবেন)
              </p>
            </div>
          </div>

          {/* Pricing Totals */}
          <div className="pt-2 border-t border-stone-200 space-y-1.5 text-xs">
            <div className="flex justify-between text-stone-600">
              <span>পণ্য মোট:</span>
              <span className="font-mono-num font-semibold text-stone-900">৳{subtotal}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>ডেলিভারি চার্জ:</span>
              <span className="font-mono-num font-semibold text-stone-900">৳{deliveryCharge}</span>
            </div>
            <div className="flex justify-between text-sm sm:text-base font-bold text-stone-900 pt-2 border-t border-stone-200">
              <span>সর্বমোট প্রদেয় টাকা:</span>
              <span className="text-xl font-black font-mono-num text-amber-700">৳{grandTotal}</span>
            </div>
          </div>

          {/* Two Direct Action Buttons */}
          <div className="space-y-2.5 pt-2">
            <button
              type="submit"
              className="w-full py-3.5 px-4 text-xs sm:text-sm font-bold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition-all shadow-md flex items-center justify-center gap-2"
            >
              <CheckCircle className="w-4 h-4 text-amber-400" />
              <span>অর্ডার কনফার্ম করুন (ক্যাশ অন ডেলিভারি)</span>
            </button>

            <button
              type="button"
              onClick={handleSendViaWhatsApp}
              className="w-full py-3 px-4 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4 fill-white" />
              <span>হোয়াটসঅ্যাপে সরাসরি অর্ডার পাঠান</span>
            </button>
          </div>

        </form>
      </div>
    </div>
  );
};
