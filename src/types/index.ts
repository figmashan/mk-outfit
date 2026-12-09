export type ProductCategory = string;

export interface ProductColor {
  id: string;
  nameBn: string;
  nameEn?: string;
  hex: string;
  isDark?: boolean;
}

export interface CategoryItem {
  id: string;
  nameBn: string;
  nameEn?: string;
  sortOrder: number;
  isActive: boolean;
}

export interface Product {
  id: string;
  category: string;
  nameBn: string;
  nameEn?: string;
  taglineBn: string;
  descriptionBn?: string;
  basePrice: number;
  originalPrice: number;
  gsm: number;
  fabricBn: string;
  image: string;
  colors: ProductColor[];
  sizes: string[];
  featuresBn?: string[];
  isActive?: boolean;
}

export interface AdminUserRecord {
  id: string;
  email: string;
  displayName?: string;
  addedBy: string;
}

export interface CartItem {
  id: string;
  productId: string;
  titleBn: string;
  category: string;
  selectedSize: string;
  selectedColor: ProductColor;
  unitPrice: number;
  quantity: number;
  image: string;
}

export interface CustomerOrder {
  orderId: string;
  customerName: string;
  customerPhone: string;
  address: string;
  deliveryZone: 'dhaka_inside' | 'dhaka_outside';
  paymentMethod: 'cod' | 'bkash' | 'nagad';
  notes: string;
  items: CartItem[];
  subtotal: number;
  deliveryCharge: number;
  totalAmount: number;
  createdAt: string;
}
