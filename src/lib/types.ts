export interface ProductVariant {
  label: string;
  price_delta: number;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  unit: string;
  sale_by_piece: boolean;
  sale_by_weight: boolean;
  sale_by_budget: boolean;
  variants: ProductVariant[];
  image_url: string | null;
  is_active: boolean;
  created_at?: string;
}

export interface CartItem {
  key: string;
  product_id: string;
  name: string;
  image_url: string | null;
  variant_label: string | null;
  mode: 'piece' | 'weight' | 'budget';
  quantity_label: string;
  quantity_value: number;
  amount: number;
}

export interface OrderItemPayload {
  name: string;
  variant_label: string | null;
  mode: string;
  quantity_label: string;
  amount: number;
}

export interface Order {
  id: string;
  full_name: string;
  phone: string;
  city: string;
  neighborhood: string;
  address: string;
  delivery_time: string;
  items: OrderItemPayload[];
  subtotal: number;
  delivery_fee: number;
  total: number;
  status: string;
  created_at: string;
}

export interface AdminProduct extends Product {
  cost_price: number | null;
}

export interface CustomerOrder extends Order {
  cashback_credited: boolean;
  wallet_used: number;
  profit: number | null;
}

export interface AdminOrder extends Order {
  cashback_credited: boolean;
  wallet_used: number;
  profit: number | null;
}

