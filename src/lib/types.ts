export interface Category {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  sortOrder: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  categoryId: string | null;
  category: string; // category slug ("" when unassigned)
  categoryName: string;
  price: number; // KES, regular price
  discountPrice: number | null; // KES, sale price when set
  images: string[];
  image: string; // first image
  stock: number;
  lowStockThreshold: number;
  inStock: boolean;
  featured: boolean;
  isActive: boolean;
}

export interface SiteContent {
  hero_eyebrow: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string | null;
  announcement: string | null;
  offers_title: string;
  show_categories: boolean;
  show_featured: boolean;
  show_offers: boolean;
  store_name: string;
  whatsapp_number: string;
  contact_phone: string | null;
  contact_email: string | null;
  location: string;
}

export interface Banner {
  id: string;
  title: string;
  subtitle: string | null;
  image_url: string | null;
  link_url: string | null;
  is_active: boolean;
  sort_order: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderPayload {
  customer: { name: string; phone: string; location?: string };
  items: { product_id: string; quantity: number }[];
}
