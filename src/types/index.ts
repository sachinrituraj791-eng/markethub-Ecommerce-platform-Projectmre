export type UserRole = 'buyer' | 'seller' | 'admin';

export type UserStatus = 'active' | 'suspended';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  avatar?: string;
  status: UserStatus;
  businessName?: string;
  businessBio?: string;
  createdAt: string;
}

export type ProductCategory = 
  | 'All' 
  | 'Electronics' 
  | 'Home' 
  | 'Fashion' 
  | 'Books' 
  | 'Sports' 
  | 'Beauty' 
  | 'Accessories';

export type ProductStatus = 'approved' | 'pending' | 'rejected';

export interface Product {
  id: string;
  sellerId: string;
  sellerName: string;
  brand?: string;
  name: string;
  description: string;
  category: ProductCategory;
  images: string[];
  price: number;
  originalPrice: number;
  discount: number; // percentage
  stock: number;
  rating: number;
  reviewsCount: number;
  status: ProductStatus;
  featured?: boolean;
  trending?: boolean;
  bestSeller?: boolean;
  flashDeal?: boolean;
  specifications?: Record<string, string>;
  createdAt: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  savedForLater?: boolean;
}

export type OrderStatus = 
  | 'placed' 
  | 'confirmed' 
  | 'packed' 
  | 'shipped' 
  | 'out_for_delivery' 
  | 'delivered' 
  | 'cancelled' 
  | 'returned';

export type PaymentMethod = 'card' | 'upi' | 'cod' | 'netbanking';

export interface Address {
  id: string;
  fullName: string;
  phone: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  isDefault?: boolean;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  originalPrice: number;
  quantity: number;
  image: string;
  sellerId: string;
  sellerName: string;
}

export interface StatusHistoryEntry {
  status: OrderStatus;
  timestamp: string;
  note?: string;
}

export interface Order {
  id: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  sellerIds: string[];
  items: OrderItem[];
  shippingAddress: Address;
  paymentMethod: PaymentMethod;
  subtotal: number;
  shipping: number;
  tax: number;
  discount: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  estimatedDelivery: string;
  deliverySlot?: string;
  carrierName?: string;
  trackingNumber?: string;
  deliveryGuaranteed?: boolean;
  deliveryException?: string;
  cancellationReason?: string;
  cancelledAt?: string;
  refundStatus?: 'pending' | 'processed' | 'credited' | 'na';
  statusHistory: StatusHistoryEntry[];
}

export interface Review {
  id: string;
  productId: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
  helpfulCount?: number;
  verified?: boolean;
}

export interface Notification {
  id: string;
  recipientId: string; // 'all' | 'admin' | sellerId | buyerId
  title: string;
  message: string;
  type: 'order' | 'stock' | 'system' | 'price_drop' | 'product_approval';
  read: boolean;
  createdAt: string;
  linkAction?: string;
}

export interface FilterState {
  searchQuery: string;
  category: ProductCategory;
  brand: string[];
  minPrice: number | '';
  maxPrice: number | '';
  sortBy: 'price_asc' | 'price_desc' | 'rating_desc' | 'popularity' | 'newest';
  ratingMin: number;
  inStockOnly: boolean;
  discountOnly: boolean;
}

export interface CompetitorStore {
  platform: string;
  price: number;
  originalPrice: number;
  inStock: boolean;
  deliveryText: string;
  rating: number;
  dealBadge?: string;
  url?: string;
  differenceAmount: number;
  differencePercent: number;
  isLowestPrice: boolean;
}

export interface PriceComparisonResponse {
  status: string;
  source: string;
  productId: string;
  productName: string;
  currentMarketHubPrice: number;
  lowestCompetitorPrice: number;
  maxSavings: number;
  isMarketHubLowest: boolean;
  dealVerdict: string;
  priceTrend: string;
  recommendation: string;
  stores: CompetitorStore[];
  lastChecked: string;
}
