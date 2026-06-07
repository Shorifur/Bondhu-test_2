'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Package, ClipboardList, Store, MessageCircle, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import { cn } from '@/lib/utils';
import { ShopIcon, SearchIcon, MapPinIcon } from '@/components/ui/CulturalIcons';

const CATEGORIES = ['সব', 'খাদ্য', 'পোশাক', 'ইলেকট্রনিক্স', 'হস্তশিল্প', 'কৃষি', 'বই', 'সেবা'];
const CATEGORIES_EN = ['All', 'Food', 'Clothing', 'Electronics', 'Handicrafts', 'Agriculture', 'Books', 'Services'];
const CONDITIONS = ['সব', 'নতুন', 'ব্যবহৃত'];

/* ── Product Card ── */
interface ShopProduct {
  id: string;
  title: string;
  price: number;
  originalPrice?: number | null;
  images?: string[];
  category?: string;
  condition?: string;
  isSold?: boolean;
  shop?: ShopSummary;
}

interface ShopSummary {
  handle: string;
  name: string;
  category?: string | null;
  coverUrl?: string | null;
  logoUrl?: string | null;
  followerCount?: number;
  isVerified?: boolean;
  district?: { nameBn?: string | null } | null;
  products?: ShopProduct[];
  _count?: { orders?: number };
}

interface ShopOrder {
  id: string;
  totalAmount: number;
  status: string;
  product?: ShopProduct | null;
  shop?: ShopSummary | null;
}

interface WishlistItem {
  id: string;
  productId?: string;
  product?: ShopProduct;
}

function ProductCard({ product, onToggleWishlist, isWishlisted }: { product: ShopProduct; onToggleWishlist?: () => void; isWishlisted?: boolean }) {
  const router = useRouter();
  const discount = product.originalPrice && product.originalPrice > product.price
    ? Math.round((1 - product.price / product.originalPrice) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-2xl overflow-hidden shadow-sm cursor-pointer relative"
      style={{ boxShadow: '0 2px 12px rgba(167,139,250,0.06)' }}
      onClick={() => router.push(`/shop/product/${product.id}`)}
    >
      {/* Image */}
      <div className="aspect-square bg-gradient-to-br from-[#F0EEF8] to-[#E8E4F5] relative">
        {product.images?.[0] ? (
          <img src={product.images[0]} alt={product.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Package className="w-8 h-8 text-[#D4CCE8]" />
          </div>
        )}
        {discount > 0 && (
          <span className="absolute top-2 left-2 bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">-{discount}% ছাড়</span>
        )}
        {product.isSold && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="bg-white/90 text-[#0F0A1E] text-xs font-extrabold px-3 py-1 rounded-full font-bangla">বিক্রি হয়ে গেছে</span>
          </div>
        )}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleWishlist?.(); }}
          className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white/90 flex items-center justify-center shadow-sm hover:scale-110 transition-transform"
        >
          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'text-red-500 fill-red-500' : 'text-[#C4B5E0]'}`} />
        </button>
      </div>

      {/* Info */}
      <div className="p-2.5 space-y-1">
        <p className="text-[11px] font-medium text-[#1a1a2e] leading-tight line-clamp-2 font-bangla">{product.title}</p>
        <div className="flex items-baseline gap-1.5">
          <span className="text-sm font-bold font-bangla" style={{ background: 'linear-gradient(135deg, #7C3AED, #A78BFA)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            ৳{Number(product.price).toLocaleString('bn-BD')}
          </span>
          {product.originalPrice != null && product.originalPrice > product.price && (
            <span className="text-[10px] text-[#9B8FC0] line-through">৳{Number(product.originalPrice).toLocaleString('bn-BD')}</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <span className="text-[10px] text-[#7C3AED] font-medium font-bangla">{product.shop?.name || 'দোকান'}</span>
          {product.shop?.isVerified && <span className="text-blue-500 text-[10px]">✓</span>}
        </div>
        <div className="flex items-center gap-1 text-[10px] text-[#9B8FC0]">
          <MapPinIcon size={10} />
          <span className="font-bangla">{product.shop?.district?.nameBn || ''}</span>
          <span>·</span>
          <span className={product.condition === 'NEW' ? 'text-green-600' : 'text-amber-600'}>{product.condition === 'NEW' ? 'নতুন' : 'ব্যবহৃত'}</span>
        </div>
        {/* Contact Button */}
        <button
          onClick={(e) => { e.stopPropagation(); /* TODO: open chat */ }}
          className="w-full py-1.5 mt-1 text-[10px] font-bold text-white rounded-lg bondhu-gradient font-bangla"
        >
          যোগাযোগ করুন
        </button>
      </div>
    </motion.div>
  );
}

/* ── Skeleton Loader ── */
function ShopSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-10 bg-[#F5F2FF] rounded-xl" />
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="bg-[#F5F2FF] rounded-2xl aspect-[3/4]" />
        ))}
      </div>
    </div>
  );
}

function ShopProfileSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="glass-card p-4">
        <div className="h-24 rounded-xl bg-[#F5F2FF] mb-3" />
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-[#F5F2FF] -mt-8 border-2 border-white" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-[#F5F2FF] rounded w-1/2" />
            <div className="h-3 bg-[#F5F2FF] rounded w-1/3" />
          </div>
          <div className="h-8 bg-[#F5F2FF] rounded-xl w-20" />
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#DDD6F3]/50">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="h-4 bg-[#F5F2FF] rounded mx-auto w-8" />
              <div className="h-3 bg-[#F5F2FF] rounded mx-auto w-12" />
            </div>
          ))}
        </div>
      </div>
      <div className="h-12 bg-[#F5F2FF] rounded-2xl" />
    </div>
  );
}

function OrderListSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3].map((i) => (
        <div key={i} className="glass-card p-4">
          <div className="flex items-center gap-3">
            <div className="w-14 h-14 rounded-xl bg-[#F5F2FF]" />
            <div className="flex-1 min-w-0 space-y-2">
              <div className="h-3.5 bg-[#F5F2FF] rounded w-2/3" />
              <div className="h-3 bg-[#F5F2FF] rounded w-1/3" />
              <div className="h-3 bg-[#F5F2FF] rounded w-20" />
            </div>
            <div className="h-6 bg-[#F5F2FF] rounded-full w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}

function ShopEmptyState({
  variant,
  title,
  description,
  cta,
  onAction,
}: {
  variant: 'products' | 'search' | 'myshop' | 'orders' | 'wishlist';
  title: string;
  description: string;
  cta?: string;
  onAction?: () => void;
}) {
  const Icon =
    variant === 'myshop' ? Store :
    variant === 'orders' ? ClipboardList :
    variant === 'wishlist' ? Heart :
    variant === 'search' ? Search :
    Package;

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-white border border-[#F0EBF8] rounded-2xl">
      <div className="w-14 h-14 rounded-2xl bg-[#F5F2FF] flex items-center justify-center mb-4">
        <Icon className="w-7 h-7 text-[#7C3AED]" />
      </div>
      <h3 className="font-extrabold text-[#0F0A1E] text-base">{title}</h3>
      <p className="text-sm text-[#6B5E8A] mt-1 max-w-xs">{description}</p>
      {cta && onAction && (
        <button
          onClick={onAction}
          className="mt-5 px-5 py-2.5 text-white text-sm font-bold rounded-2xl bondhu-gradient shadow-md"
        >
          {cta}
        </button>
      )}
    </div>
  );
}

export default function ShopPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<'all' | 'myshop' | 'orders' | 'wishlist'>('all');
  const [selectedCategory, setSelectedCategory] = useState('সব');
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const tabs = [
    { id: 'all' as const, label: 'সব পণ্য', icon: ShoppingBag },
    { id: 'myshop' as const, label: 'আমার দোকান', icon: Store },
    { id: 'orders' as const, label: 'অর্ডার', icon: ClipboardList },
    { id: 'wishlist' as const, label: 'ইচ্ছেতালিকা', icon: Heart },
  ];

  // Fetch real products
  const { data: productsData, isLoading: productsLoading } = useQuery<ShopProduct[]>({
    queryKey: ['shop-products', selectedCategory, searchQuery],
    queryFn: async () => {
      try {
        const params = new URLSearchParams();
        if (selectedCategory !== 'সব') params.set('category', selectedCategory);
        if (searchQuery) params.set('q', searchQuery);
        const res = await api.get<{ data?: ShopProduct[] }>(`marketplace/products?${params}`, { silent: true });
        return res.data?.data || [];
      } catch { return []; }
    },
  });

  // Check if user already has a shop
  const { data: myShop, isLoading: myShopLoading } = useQuery<ShopSummary | null>({
    queryKey: ['my-shop'],
    queryFn: async () => {
      try {
        const res = await api.get<ShopSummary | { data?: ShopSummary }>('shops/mine', { silent: true });
        const payload = res.data;
        if (!payload) return null;
        return 'handle' in payload ? payload : payload.data || null;
      }
      catch { return null; }
    },
    enabled: !!user?.id,
  });

  // Orders
  const { data: ordersData, isLoading: ordersLoading } = useQuery<ShopOrder[]>({
    queryKey: ['my-orders'],
    queryFn: async () => {
      try { const res = await api.get<{ data?: ShopOrder[] }>('orders/mine', { silent: true }); return res.data?.data || []; }
      catch { return []; }
    },
    enabled: activeTab === 'orders' && !!user?.id,
  });

  // Wishlist
  const { data: wishlistData, isLoading: wishlistLoading } = useQuery<WishlistItem[]>({
    queryKey: ['wishlist'],
    queryFn: async () => {
      try { const res = await api.get<{ data?: WishlistItem[] }>('marketplace/wishlist', { silent: true }); return res.data?.data || []; }
      catch { return []; }
    },
    enabled: activeTab === 'wishlist' && !!user?.id,
  });

  // Toggle wishlist
  const toggleWishlist = useMutation({
    mutationFn: async (productId: string) => {
      await api.post('marketplace/wishlist/toggle', { productId }, { silent: true });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wishlist'] }),
  });

  const products = productsData || [];
  const orders = ordersData || [];
  const wishlist = wishlistData || [];
  const isLoading = activeTab === 'all' && productsLoading;

  // Filter products client-side for now
  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'সব') {
      const idx = CATEGORIES.indexOf(selectedCategory);
      const enCat = idx >= 0 ? CATEGORIES_EN[idx] : selectedCategory;
      if (!p.category?.toLowerCase().includes(enCat.toLowerCase())) return false;
    }
    if (searchQuery && !p.title?.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen pb-20" style={{ backgroundColor: '#F8F7FF' }}>
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#F0EBF8]">
        <div className="flex items-center gap-3 px-4 h-14">
          <ShopIcon size={24} className="text-[#7C3AED]" />
          <div>
            <h1 className="font-bold text-[15px] font-bangla leading-tight" style={{ color: '#5B8C7F' }}>দোকান</h1>
            <p className="text-[10px] text-[#9B8FC0] -mt-0.5">Shop</p>
          </div>
          <div className="flex-1" />
          {/* Show different button based on whether user has a shop */}
          {myShop ? (
            <button onClick={() => router.push(`/shop/${myShop.handle}/manage`)}
              className="px-3 py-1.5 rounded-full text-white text-xs font-medium bondhu-gradient shadow-sm">
              ⚙️ পরিচালনা
            </button>
          ) : (
            <button onClick={() => router.push('/shop/create-shop')}
              className="px-3 py-1.5 rounded-full text-white text-xs font-medium bondhu-gradient shadow-sm font-bangla">
              + দোকান তৈরি
            </button>
          )}
        </div>

        {/* Search */}
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 bg-[#F5F3FF] rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-[#9B8FC0] shrink-0" />
            <input type="text" placeholder="পণ্য খুঁজুন..." value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent text-sm text-[#1a1a2e] placeholder:text-[#B8A9D9] outline-none w-full font-bangla" />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 px-2 pb-2 overflow-x-auto scrollbar-hide">
          {tabs.map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={cn('flex-shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap',
                activeTab === tab.id ? 'bondhu-gradient text-white' : 'bg-[#F5F2FF] text-[#6B5E8A] border border-[#DDD6F3]')}>
              <tab.icon className="w-3 h-3" />
              <span className="font-bangla">{tab.label}</span>
            </button>
          ))}
        </div>
      </header>

      {/* ═══════ ALL PRODUCTS TAB ═══════ */}
      {activeTab === 'all' && (
        <>
          {/* Category filter chips */}
          <div className="px-3 py-2 flex gap-1.5 overflow-x-auto scrollbar-hide">
            {CATEGORIES.map((c) => (
              <button key={c} onClick={() => setSelectedCategory(c)}
                className={cn('px-2.5 py-1 rounded-full text-[10px] font-bold transition-all whitespace-nowrap font-bangla',
                  selectedCategory === c ? 'bg-[#5B21B6] text-white' : 'bg-white text-[#6B5E8A] border border-[#DDD6F3]')}>
                {c}
              </button>
            ))}
          </div>

          {isLoading ? <ShopSkeleton /> : (
            <div className="grid grid-cols-2 gap-3 px-3 pt-1">
              {filteredProducts.length > 0 ? filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product}
                  isWishlisted={wishlist.some((w) => w.productId === product.id)}
                  onToggleWishlist={() => toggleWishlist.mutate(product.id)} />
              )) : (
                <div className="col-span-2">
                  <ShopEmptyState
                    variant={searchQuery ? 'search' : 'products'}
                    title={searchQuery ? 'No matching products' : 'No products found'}
                    description={searchQuery ? 'Try a different search or clear your search text.' : 'Products from local shops will appear here.'}
                    cta={searchQuery ? 'Clear Search' : undefined}
                    onAction={searchQuery ? () => setSearchQuery('') : undefined}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* ═══════ MY SHOP TAB ═══════ */}
      {activeTab === 'myshop' && (
        <div className="px-4 py-4">
          {myShopLoading ? (
            <ShopProfileSkeleton />
          ) : myShop ? (
            <div className="space-y-4">
              {/* Shop header card */}
              <div className="glass-card p-4">
                <div className="relative h-24 rounded-xl overflow-hidden mb-3" style={{ background: 'linear-gradient(135deg, #7C3AED, #0D9488)' }}>
                  {myShop.coverUrl && <img src={myShop.coverUrl} className="w-full h-full object-cover" />}
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-xl bg-[#F5F2FF] border-2 border-white shadow overflow-hidden flex items-center justify-center -mt-8 relative z-10">
                    {myShop.logoUrl ? <img src={myShop.logoUrl} className="w-full h-full object-cover" /> : <ShopIcon size={24} className="text-[#7C3AED]" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-extrabold text-sm text-[#0F0A1E] font-bangla truncate">{myShop.name}</h3>
                    <p className="text-xs text-[#6B5E8A]">@{myShop.handle} · <span className="font-bangla">{myShop.category}</span></p>
                  </div>
                  <button onClick={() => router.push(`/shop/${myShop.handle}/manage`)}
                    className="px-3 py-1.5 bg-[#F5F2FF] border border-[#DDD6F3] rounded-xl text-xs font-bold text-[#5B21B6] font-bangla">
                    পরিচালনা
                  </button>
                </div>
                {/* Stats */}
                <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-[#DDD6F3]/50">
                  {[
                    { label: 'পণ্য', value: myShop.products?.length || 0 },
                    { label: 'ফলোয়ার', value: myShop.followerCount || 0 },
                    { label: 'বিক্রয়', value: myShop._count?.orders || 0 },
                  ].map((stat) => (
                    <div key={stat.label} className="text-center">
                      <p className="font-extrabold text-base text-[#0F0A1E]">{stat.value}</p>
                      <p className="text-[10px] text-[#9B8FC0] font-bangla">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add product button */}
              <button onClick={() => router.push(`/shop/${myShop.handle}/manage`)}
                className="w-full py-3 border-2 border-dashed border-[#DDD6F3] rounded-2xl text-sm text-[#5B21B6] font-bold hover:bg-[#F5F2FF] transition-colors font-bangla">
                + নতুন পণ্য যোগ করুন
              </button>

              {/* My products grid */}
              {(myShop.products?.length ?? 0) > 0 ? (
                <div className="grid grid-cols-2 gap-3">
                  {(myShop.products ?? []).map((product) => (
                    <ProductCard key={product.id} product={{ ...product, shop: myShop }} />
                  ))}
                </div>
              ) : (
                <ShopEmptyState
                  variant="products"
                  title="No products in your shop"
                  description="Add your first product so buyers can find it."
                  cta="Add Product"
                  onAction={() => router.push(`/shop/${myShop.handle}/manage`)}
                />
              )}
            </div>
          ) : (
            <ShopEmptyState
              variant="myshop"
              title="No shop yet"
              description="Create a shop before listing products for sale."
              cta="Create Shop"
              onAction={() => router.push('/shop/create-shop')}
            />
          )}
        </div>
      )}

      {/* ═══════ ORDERS TAB ═══════ */}
      {activeTab === 'orders' && (
        <div className="px-4 py-4 space-y-3">
          {ordersLoading ? <OrderListSkeleton /> : orders.length > 0 ? orders.map((order) => (
            <div key={order.id} className="glass-card p-4">
              <div className="flex items-center gap-3">
                <div className="w-14 h-14 rounded-xl bg-[#F5F2FF] overflow-hidden flex items-center justify-center">
                  {order.product?.images?.[0] ? <img src={order.product.images[0]} className="w-full h-full object-cover" /> : <span className="text-2xl">📦</span>}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-[#0F0A1E] font-bangla line-clamp-1">{order.product?.title}</p>
                  <p className="text-xs text-[#6B5E8A] font-bangla">{order.shop?.name}</p>
                  <p className="text-sm font-extrabondhu text-[#5B21B6] font-bangla">৳ {Number(order.totalAmount).toLocaleString('bn-BD')}</p>
                </div>
                <span className={cn('text-[10px] font-bold px-2 py-1 rounded-full font-bangla shrink-0',
                  order.status === 'PENDING' ? 'bg-amber-100 text-amber-700' :
                  order.status === 'CONFIRMED' ? 'bg-blue-100 text-blue-700' :
                  order.status === 'DELIVERED' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700')}>
                  {order.status === 'PENDING' ? 'অপেক্ষমান' : order.status === 'CONFIRMED' ? 'নিশ্চিত' : order.status === 'DELIVERED' ? 'পৌঁছে গেছে' : 'বাতিল'}
                </span>
              </div>
            </div>
          )) : (
            <ShopEmptyState
              variant="orders"
              title="No orders yet"
              description="Orders you place or receive will appear here."
              cta="Browse Products"
              onAction={() => setActiveTab('all')}
            />
          )}
        </div>
      )}

      {/* ═══════ WISHLIST TAB ═══════ */}
      {activeTab === 'wishlist' && (
        <div className="px-3 pt-2">
          {wishlistLoading ? <ShopSkeleton /> : wishlist.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {wishlist.map((item) => (
                <ProductCard key={item.id} product={item.product || (item as unknown as ShopProduct)} isWishlisted={true}
                  onToggleWishlist={() => toggleWishlist.mutate(item.productId || item.id)} />
              ))}
            </div>
          ) : (
            <ShopEmptyState
              variant="wishlist"
              title="No saved products"
              description="Products you save will appear here for quick access."
              cta="Browse Products"
              onAction={() => setActiveTab('all')}
            />
          )}
        </div>
      )}
    </div>
  );
}
