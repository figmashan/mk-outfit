import crewneckTshirtImg from '../assets/images/product_crewneck_tshirt_1793952578710.jpg';
import poloShirtImg from '../assets/images/product_polo_shirt_1793952576536.jpg';
import cottonGanjiImg from '../assets/images/product_cotton_ganji_1793952578036.jpg';
import heroApparelImg from '../assets/images/hero_apparel_collection_1793952576639.jpg';

export const BUILTIN_PRODUCT_IMAGES = [
  { id: 'tshirt', labelBn: 'কালো টি-শার্ট (স্টুডিও ছবি)', url: crewneckTshirtImg },
  { id: 'polo', labelBn: 'নেভি পোলো শার্ট (স্টুডিও ছবি)', url: poloShirtImg },
  { id: 'ganji', labelBn: 'সাদা গেঞ্জি (স্টুডিও ছবি)', url: cottonGanjiImg },
  { id: 'combo', labelBn: 'কম্বো কালেকশন ছবি', url: heroApparelImg },
];

export function compressImageFile(file: File, maxSize = 680): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবিটি পড়া সম্ভব হয়নি।'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('সঠিক ছবির ফাইল নির্বাচন করুন (JPG/PNG/WebP)।'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let { width, height } = img;

        if (width > maxSize || height > maxSize) {
          if (width >= height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('ব্রাউজার ইমেজ প্রসেসিং সাপোর্ট করছে না।'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let dataUrl = canvas.toDataURL('image/jpeg', 0.74);
        if (dataUrl.length > 220000) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.52);
        }
        if (dataUrl.length > 245000) {
          reject(new Error('ছবির সাইজ অনেক বড়। অনুগ্রহ করে ছোট ছবি আপলোড করুন অথবা ছবির লিংক ব্যবহার করুন।'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function isColorHexDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.substring(0, 2), 16);
  const g = parseInt(clean.substring(2, 4), 16);
  const b = parseInt(clean.substring(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

export function sanitizeImageUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/') ||
    /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}
