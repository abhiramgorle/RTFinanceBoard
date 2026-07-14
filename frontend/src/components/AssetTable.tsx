import { useQuery, useSubscription } from '@apollo/client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { GET_ASSETS } from '../graphql/queries';
import { PRICE_UPDATES_SUBSCRIPTION } from '../graphql/subscriptions';
import type { Asset, AssetCategory, PriceUpdate } from '../types';

const CATEGORIES: AssetCategory[] = ['STOCK', 'ETF', 'CRYPTO', 'FOREX', 'COMMODITY'];
const PAGE_SIZE = 50;

interface FlashState {
  [symbol: string]: 'up' | 'down';
}

interface AssetTableProps {
  onSelect: (asset: Asset) => void;
  selectedSymbol?: string;
}

export function AssetTable({ onSelect, selectedSymbol }: AssetTableProps) {
  const [category, setCategory] = useState<AssetCategory | undefined>();
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('symbol');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [offset, setOffset] = useState(0);
  const [localAssets, setLocalAssets] = useState<Record<string, Asset>>({});
  const [flashes, setFlashes] = useState<FlashState>({});
  const flashTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const { data, loading } = useQuery<{ assets: Asset[]; assetCount: number }>(GET_ASSETS, {
    variables: { limit: PAGE_SIZE, offset, category, search: search || undefined, sortBy, sortDir },
    fetchPolicy: 'cache-and-network',
  });

  // Seed local state from query
  useEffect(() => {
    if (data?.assets) {
      setLocalAssets(prev => {
        const next = { ...prev };
        data.assets.forEach(a => { next[a.symbol] = a; });
        return next;
      });
    }
  }, [data?.assets]);

  // Subscribe to all updates (no symbol filter = get all)
  const { data: subData } = useSubscription<{ priceUpdates: PriceUpdate[] }>(PRICE_UPDATES_SUBSCRIPTION);

  useEffect(() => {
    if (!subData?.priceUpdates) return;
    const updates = subData.priceUpdates;

    setLocalAssets(prev => {
      const next = { ...prev };
      updates.forEach(u => {
        if (next[u.symbol]) {
          next[u.symbol] = {
            ...next[u.symbol],
            price: u.price,
            change: u.change,
            changePercent: u.changePercent,
            volume: u.volume,
            high24h: u.high,
            low24h: u.low,
            lastUpdated: u.timestamp,
          };
        }
      });
      return next;
    });

    // Flash updated cells
    const newFlashes: FlashState = {};
    updates.forEach(u => {
      if (localAssets[u.symbol]) {
        newFlashes[u.symbol] = u.change >= 0 ? 'up' : 'down';
        if (flashTimers.current[u.symbol]) clearTimeout(flashTimers.current[u.symbol]);
        flashTimers.current[u.symbol] = setTimeout(() => {
          setFlashes(prev => { const n = { ...prev }; delete n[u.symbol]; return n; });
        }, 600);
      }
    });
    if (Object.keys(newFlashes).length > 0) {
      setFlashes(prev => ({ ...prev, ...newFlashes }));
    }
  }, [subData]);

  const handleSort = useCallback((field: string) => {
    if (field === sortBy) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortBy(field); setSortDir('asc'); }
    setOffset(0);
  }, [sortBy]);

  const SortIcon = ({ field }: { field: string }) => (
    sortBy === field
      ? <span className="ml-1">{sortDir === 'asc' ? '↑' : '↓'}</span>
      : null
  );

  const displayedAssets = data?.assets.map(a => localAssets[a.symbol] ?? a) ?? [];
  const totalCount = data?.assetCount ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);
  const currentPage = Math.floor(offset / PAGE_SIZE) + 1;

  return (
    <div className="bg-slate-900/60 border border-slate-700 rounded-xl overflow-hidden">
      {/* Header + Filters */}
      <div className="flex flex-col gap-3 p-4 border-b border-slate-700">
        <div className="flex items-center justify-between">
          <h2 className="text-white font-semibold text-sm">
            Asset Watchlist
            <span className="ml-2 text-slate-400 text-xs font-normal">({totalCount.toLocaleString()} total)</span>
          </h2>
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-blue-400 animate-pulse" />
            <span className="text-blue-400 text-xs">Streaming</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            placeholder="Search symbol or name..."
            value={search}
            onChange={e => { setSearch(e.target.value); setOffset(0); }}
            className="bg-slate-800 border border-slate-600 rounded px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 w-48"
          />
          <div className="flex gap-1">
            <button
              onClick={() => { setCategory(undefined); setOffset(0); }}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${!category ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
            >
              All
            </button>
            {CATEGORIES.map(cat => (
              <button
                key={cat}
                onClick={() => { setCategory(cat); setOffset(0); }}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${category === cat ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-slate-500 uppercase tracking-wide border-b border-slate-800">
              {[
                { label: 'Symbol', field: 'symbol' },
                { label: 'Name', field: 'name' },
                { label: 'Price', field: 'price' },
                { label: 'Change', field: 'change' },
                { label: '% Change', field: 'changePercent' },
                { label: 'Volume', field: 'volume' },
                { label: '24H High', field: 'high24h' },
                { label: '24H Low', field: 'low24h' },
                { label: 'Category', field: 'category' },
              ].map(({ label, field }) => (
                <th
                  key={field}
                  className="px-3 py-2.5 text-left cursor-pointer hover:text-slate-300 select-none"
                  onClick={() => handleSort(field)}
                >
                  {label}<SortIcon field={field} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading && displayedAssets.length === 0
              ? [...Array(10)].map((_, i) => (
                <tr key={i} className="border-b border-slate-800 animate-pulse">
                  {[...Array(9)].map((__, j) => (
                    <td key={j} className="px-3 py-2.5">
                      <div className="h-3 bg-slate-700 rounded w-20" />
                    </td>
                  ))}
                </tr>
              ))
              : displayedAssets.map(asset => {
                const flash = flashes[asset.symbol];
                const isSelected = asset.symbol === selectedSymbol;
                const isUp = asset.change >= 0;

                return (
                  <tr
                    key={asset.symbol}
                    onClick={() => onSelect(asset)}
                    className={`border-b border-slate-800 cursor-pointer transition-colors duration-500
                      ${isSelected ? 'bg-blue-900/30 border-blue-800' : 'hover:bg-slate-800/40'}
                      ${flash === 'up' ? 'bg-green-900/20' : flash === 'down' ? 'bg-red-900/20' : ''}`}
                  >
                    <td className="px-3 py-2.5 font-mono font-bold text-white">{asset.symbol}</td>
                    <td className="px-3 py-2.5 text-slate-400 max-w-32 truncate">{asset.name}</td>
                    <td className="px-3 py-2.5 font-mono text-white">${asset.price.toFixed(4)}</td>
                    <td className={`px-3 py-2.5 font-mono ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                      {isUp ? '+' : ''}{asset.change.toFixed(4)}
                    </td>
                    <td className={`px-3 py-2.5 font-medium ${isUp ? 'text-green-400' : 'text-red-400'}`}>
                      <span className={`px-1.5 py-0.5 rounded text-xs ${isUp ? 'bg-green-900/40' : 'bg-red-900/40'}`}>
                        {isUp ? '+' : ''}{asset.changePercent.toFixed(4)}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-slate-400">{(asset.volume / 1_000).toFixed(0)}K</td>
                    <td className="px-3 py-2.5 text-slate-400">${asset.high24h.toFixed(4)}</td>
                    <td className="px-3 py-2.5 text-slate-400">${asset.low24h.toFixed(4)}</td>
                    <td className="px-3 py-2.5">
                      <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700 text-slate-300">
                        {asset.category}
                      </span>
                    </td>
                  </tr>
                );
              })
            }
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700">
          <span className="text-slate-500 text-xs">
            Page {currentPage} of {totalPages} ({totalCount.toLocaleString()} assets)
          </span>
          <div className="flex gap-2">
            <button
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
              className="px-3 py-1 text-xs bg-slate-800 text-slate-300 rounded disabled:opacity-40 hover:bg-slate-700"
            >
              Prev
            </button>
            <button
              disabled={offset + PAGE_SIZE >= totalCount}
              onClick={() => setOffset(offset + PAGE_SIZE)}
              className="px-3 py-1 text-xs bg-slate-800 text-slate-300 rounded disabled:opacity-40 hover:bg-slate-700"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
