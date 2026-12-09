import { CustomerOrder } from '../types';
import { WHATSAPP_NUMBER } from '../data/products';

export function generateWhatsAppOrderUrl(order: CustomerOrder): string {
  const deliveryText = order.deliveryZone === 'dhaka_inside' 
    ? 'ঢাকা শহরের ভিতরে (৳৭০)' 
    : 'ঢাকার বাইরে সারা বাংলাদেশ (৳১৩০)';

  const paymentText = order.paymentMethod === 'cod'
    ? 'ক্যাশ অন ডেলিভারি (Cash on Delivery)'
    : order.paymentMethod === 'bkash'
    ? 'বিকাশ (bKash)'
    : 'নগদ (Nagad)';

  let message = `🛒 *MKOutfit - নতুন অর্ডার*\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `📋 *অর্ডার নম্বর:* #${order.orderId}\n`;
  message += `👤 *নাম:* ${order.customerName}\n`;
  message += `📞 *মোবাইল:* ${order.customerPhone}\n`;
  message += `📍 *ডেলিভারি ঠিকানা:* ${order.address}\n`;
  message += `🚚 *ডেলিভারি এরিয়া:* ${deliveryText}\n`;
  message += `💳 *পেমেন্ট:* ${paymentText}\n`;
  if (order.notes && order.notes.trim()) {
    message += `📝 *নোট:* ${order.notes.trim()}\n`;
  }
  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `📦 *অর্ডারকৃত পণ্যসমূহ:*\n`;

  order.items.forEach((item, index) => {
    message += `\n${index + 1}. *${item.titleBn}*\n`;
    message += `   • সাইজ: ${item.selectedSize}\n`;
    message += `   • কালার: ${item.selectedColor.nameBn}\n`;
    message += `   • পরিমাণ: ${item.quantity} টি\n`;
    message += `   • মূল্য: ৳${item.unitPrice * item.quantity}\n`;
  });

  message += `\n━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `🧾 আইটেম মোট: ৳${order.subtotal}\n`;
  message += `🚚 ডেলিভারি চার্জ: ৳${order.deliveryCharge}\n`;
  message += `💵 *সর্বমোট প্রদেয় টাকা: ৳${order.totalAmount}*\n`;
  message += `━━━━━━━━━━━━━━━━━━━━━\n`;
  message += `দয়া করে আমার অর্ডারটি কনফার্ম করুন।`;

  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function generateQuickWhatsAppProductOrder(productTitle: string, size: string, color: string, price: number): string {
  let message = `আসসালামু আলাইকুম MKOutfit! আমি সরাসরি এই পণ্যটি অর্ডার করতে চাই:\n\n`;
  message += `• পণ্য: *${productTitle}*\n`;
  message += `• সাইজ: ${size}\n`;
  message += `• কালার: ${color}\n`;
  message += `• মূল্য: ৳${price}\n\n`;
  message += `আমি অর্ডারটি কনফার্ম করতে চাই। অনুগ্রহ করে ডেলিভারি সংক্রান্ত পরবর্তী তথ্য দিন।`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
