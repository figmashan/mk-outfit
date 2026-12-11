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

export const CLOUDINARY_CLOUD_NAME =
  import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'ngb7srfk';
export const CLOUDINARY_UPLOAD_PRESET =
  import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'MKOUTFIT';

export async function uploadImageToCloudinary(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('সঠিক ছবির ফাইল নির্বাচন করুন (JPG, PNG, WebP)।');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('ছবির সাইজ ১০ MB-এর কম হতে হবে।');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = (await response.json().catch(() => ({}))) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!response.ok || !data.secure_url) {
    const rawMsg = data?.error?.message || '';
    if (/unsigned/i.test(rawMsg) || /preset/i.test(rawMsg)) {
      throw new Error(
        `Cloudinary আপলোড প্রিসেট "${CLOUDINARY_UPLOAD_PRESET}"-কে Unsigned হিসেবে সেট করা নেই।`
      );
    }
    throw new Error(rawMsg || 'Cloudinary-তে ছবি আপলোড করা যায়নি। আবার চেষ্টা করুন।');
  }

  const safeUrl = sanitizeImageUrl(data.secure_url);
  if (!safeUrl) {
    throw new Error('আপলোডকৃত ছবির লিংক সঠিক নয়।');
  }
  return safeUrl;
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
