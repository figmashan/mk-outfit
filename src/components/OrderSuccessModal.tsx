import React, { useState } from 'react';
import { CheckCircle2, MessageCircle, Copy, Check, ShoppingBag } from 'lucide-react';
import { CustomerOrder } from '../types';
import { generateWhatsAppOrderUrl } from '../utils/whatsapp';

interface OrderSuccessModalProps {
  order: CustomerOrder | null;
  onClose: () => void;
}

export const OrderSuccessModal: React.FC<OrderSuccessModalProps> = ({
  order,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);

  if (!order) return null;

  const handleCopyReceipt = () => {
    const text = `MKOutfit Order Receipt\nOrder ID: #${order.orderId}\nName: ${order.customerName}\nPhone: ${order.customerPhone}\nAddress: ${order.address}\nTotal: ৳${order.totalAmount} (COD)`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleWhatsAppRedirect = () => {
    const waUrl = generateWhatsAppOrderUrl(order);
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        className="relative bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-stone-200 overflow-hidden my-6 text-stone-900"
        role="dialog"
        aria-modal="true"
      >
        {/* Success Banner */}
        <div className="bg-emerald-600 text-white p-6 text-center space-y-2">
          <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-2">
            <CheckCircle2 className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-xl font-bold">অভিনন্দন! আপনার অর্ডারটি গৃহীত হয়েছে</h3>
          <p className="text-xs text-emerald-100">
            অর্ডার আইডি: <strong className="font-mono-num text-amber-300">#{order.orderId}</strong>
          </p>
        </div>

        {/* Order Details Body */}
        <div className="p-6 space-y-5 max-h-[65vh] overflow-y-auto text-xs">
          
          <div className="bg-stone-50 border border-stone-200 rounded-xl p-4 space-y-2.5">
            <div className="flex justify-between items-center text-stone-600">
              <span>গ্রাহকের নাম:</span>
              <strong className="text-stone-900">{order.customerName}</strong>
            </div>
            <div className="flex justify-between items-center text-stone-600">
              <span>মোবাইল নম্বর:</span>
              <strong className="text-stone-900 font-mono-num">{order.customerPhone}</strong>
            </div>
            <div className="flex justify-between items-start text-stone-600">
              <span>ঠিকানা:</span>
              <span className="text-right text-stone-900 font-medium max-w-[65%]">{order.address}</span>
            </div>
            <div className="flex justify-between items-center text-stone-600">
              <span>পেমেন্ট মেথড:</span>
              <span className="text-amber-800 font-bold">
                {order.paymentMethod === 'cod' ? 'ক্যাশ অন ডেলিভারি (পণ্য পেয়ে টাকা দিন)' : order.paymentMethod.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Purchased Items */}
          <div className="space-y-2">
            <h4 className="font-bold text-stone-800 uppercase tracking-wider text-[11px]">
              অর্ডারকৃত পোশাকসমূহ:
            </h4>
            <div className="divide-y divide-stone-100 border border-stone-200 rounded-xl overflow-hidden bg-stone-50/50">
              {order.items.map((item, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3">
                  <div className="truncate">
                    <p className="font-bold text-stone-900 truncate">{item.titleBn}</p>
                    <p className="text-[11px] text-stone-500">
                      সাইজ: {item.selectedSize} · কালার: {item.selectedColor.nameBn} · {item.quantity} টি
                    </p>
                  </div>
                  <span className="font-mono-num font-bold text-stone-900 whitespace-nowrap">
                    ৳{item.unitPrice * item.quantity}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Totals */}
          <div className="space-y-1.5 pt-2 border-t border-stone-200">
            <div className="flex justify-between text-stone-600">
              <span>সাবটোটাল:</span>
              <span className="font-mono-num font-semibold">৳{order.subtotal}</span>
            </div>
            <div className="flex justify-between text-stone-600">
              <span>ডেলিভারি চার্জ:</span>
              <span className="font-mono-num font-semibold">৳{order.deliveryCharge}</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-stone-900 pt-2 border-t border-stone-200">
              <span>সর্বমোট প্রদেয়:</span>
              <span className="text-lg font-black font-mono-num text-amber-700">৳{order.totalAmount}</span>
            </div>
          </div>

          {/* Delivery Note */}
          <div className="p-3 bg-amber-50 rounded-lg border border-amber-200 text-amber-900">
            <p className="font-bold">পরবর্তী ধাপ:</p>
            <p className="mt-0.5 text-[11px]">
              আমাদের প্রতিনিধি শীঘ্রই আপনার নম্বরে যোগাযোগ করে অর্ডারটি নিশ্চিত করবেন এবং ডেলিভারি প্রক্রিয়া শুরু করবেন।
            </p>
          </div>

        </div>

        {/* Action Buttons */}
        <div className="p-5 border-t border-stone-200 bg-stone-50 space-y-2.5">
          <button
            onClick={handleWhatsAppRedirect}
            className="w-full py-3 px-4 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-500 rounded-xl transition-all shadow-sm flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 fill-white" />
            <span>হোয়াটসঅ্যাপে অর্ডার আপডেট পান</span>
          </button>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleCopyReceipt}
              className="py-2.5 px-3 text-xs font-semibold text-stone-700 bg-white border border-stone-300 hover:bg-stone-100 rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'কপি হয়েছে' : 'রসিদ কপি'}</span>
            </button>

            <button
              onClick={onClose}
              className="py-2.5 px-3 text-xs font-semibold text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors flex items-center justify-center gap-1.5"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>নতুন শপিং করুন</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
