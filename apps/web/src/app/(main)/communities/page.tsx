'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Users, MapPin, Plus, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useUIStore } from '@/stores/uiStore';
import { cn } from '@/lib/utils';
import type { Community } from '@bondhu/shared-types';
import { ErrorState } from '@/components/ui/ErrorState';

const categories = [
  'ALL',
  'Education',
  'Business',
  'Sports',
  'Entertainment',
  'Technology',
  'Religion',
  'Health',
  'Food',
  'Travel',
  'Gaming',
  'Art',
  'Music',
  'Other',
];

function CommunitiesSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="w-full flex items-start gap-3 p-4 bg-card border rounded-2xl">
          <div className="w-14 h-14 rounded-xl bg-[#F5F2FF] shrink-0" />
          <div className="flex-1 min-w-0 space-y-2 pt-1">
            <div className="h-4 bg-[#F5F2FF] rounded w-1/2" />
            <div className="h-3 bg-[#F5F2FF] rounded w-4/5" />
            <div className="flex items-center gap-3 pt-1">
              <div className="h-3 bg-[#F5F2FF] rounded w-20" />
              <div className="h-3 bg-[#F5F2FF] rounded w-24" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function CommunitiesEmptyState({
  mode,
  search,
  category,
  onCreate,
  onClearSearch,
}: {
  mode: 'search' | 'category' | 'all';
  search: string;
  category: string;
  onCreate: () => void;
  onClearSearch: () => void;
}) {
  const title =
    mode === 'search'
      ? 'No matching communities'
      : mode === 'category'
        ? `No ${category} communities yet`
        : 'No communities yet';
  const description =
    mode === 'search'
      ? `Nothing matched "${search.trim()}". Try a different search or clear it.`
      : 'Start a community for your area, interest, or group.';

  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center bg-card border rounded-2xl">
      <div className="w-14 h-14 rounded-2xl bg-bondhu-green/10 flex items-center justify-center mb-4">
        {mode === 'search' ? (
          <Search className="w-7 h-7 text-bondhu-green" />
        ) : (
          <Users className="w-7 h-7 text-bondhu-green" />
        )}
      </div>
      <h2 className="text-base font-bold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground mt-1 max-w-xs">{description}</p>
      <div className="flex items-center gap-2 mt-5">
        {mode === 'search' && (
          <button
            onClick={onClearSearch}
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-muted text-muted-foreground hover:bg-muted/80 transition-colors"
          >
            Clear Search
          </button>
        )}
        <button
          onClick={onCreate}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-bondhu-green text-white hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" />
          Create Community
        </button>
      </div>
    </div>
  );
}

export default function CommunitiesPage() {
  const router = useRouter();
  const { openSheet } = useUIStore();
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const { data: communities, isLoading, isError, refetch } = useQuery({
    queryKey: ['communities', activeCategory],
    queryFn: async () => {
      const params = activeCategory !== 'ALL' ? `?category=${activeCategory}` : '';
      const res = await api.get<{ data: Community[] }>(`communities${params}`);
      return res.data?.data || [];
    },
  });

  const filtered = communities?.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(search.toLowerCase())
  ) || [];
  const hasSearch = search.trim().length > 0;
  const emptyMode = hasSearch ? 'search' : activeCategory === 'ALL' ? 'all' : 'category';

  return (
    <div className="py-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Communities</h1>
        <button
          onClick={() => openSheet('createCommunity')}
          className="p-2 bg-bondhu-green text-white rounded-xl"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search communities..."
          className="w-full pl-10 pr-4 py-2.5 bg-card border rounded-xl text-sm focus:outline-none focus:border-bondhu-green"
        />
      </div>

      {/* Categories */}
      <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              'px-4 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-colors',
              activeCategory === cat ? 'bg-bondhu-green text-white' : 'bg-muted text-muted-foreground',
            )}
          >
            {cat === 'ALL' ? 'All' : cat}
          </button>
        ))}
      </div>

      {/* Loading */}
      {isLoading && (
        <CommunitiesSkeleton />
      )}

      {/* Error */}
      {isError && !isLoading && <ErrorState onRetry={refetch} />}

      {/* List */}
      {!isLoading && !isError && (
        <>
          <div className="space-y-3">
            {filtered.map((community, i) => (
              <motion.button
                key={community.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => router.push(`/communities/${community.slug}`)}
                className="w-full flex items-start gap-3 p-4 bg-card border rounded-2xl hover:bg-muted/50 transition-colors text-left"
              >
                <div className="w-14 h-14 rounded-xl bg-bondhu-green/10 flex items-center justify-center shrink-0 overflow-hidden">
                  {community.avatarUrl ? (
                    <img src={community.avatarUrl} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Users className="w-7 h-7 text-bondhu-green" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold truncate">{community.name}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-1">{community.description}</p>
                  <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-3 h-3" />
                      {community.memberCount} members
                    </span>
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {community.category}
                    </span>
                  </div>
                </div>
              </motion.button>
            ))}
          </div>

          {filtered.length === 0 && (
            <CommunitiesEmptyState
              mode={emptyMode}
              search={search}
              category={activeCategory}
              onCreate={() => openSheet('createCommunity')}
              onClearSearch={() => setSearch('')}
            />
          )}
        </>
      )}
    </div>
  );
}
