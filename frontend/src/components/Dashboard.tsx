import { useState, useEffect } from 'react';
import { useQuery, useSubscription } from '@apollo/client';
import { PortfolioSummary } from './PortfolioSummary';
import { AssetTable } from './AssetTable';
import { TransactionFeed } from './TransactionFeed';
import { PriceChart } from './charts/PriceChart';
import { VolumeChart } from './charts/VolumeChart';
import { HeatMap } from './charts/HeatMap';
import { GET_ASSETS, GET_ASSET_HISTORY } from '../graphql/queries';
import { PRICE_UPDATES_SUBSCRIPTION } from '../graphql/subscriptions';
import type { Asset, PricePoint, PriceUpdate } from '../types';

type Tab = 'overview' | 'heatmap' | 'transactions';

export function Dashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [selected, setSelected] = useState<Asset | null>(null);
  const [priceHistory, setPriceHistory] = useState<PricePoint[]>([]);
  const [allAssets, setAllAssets] = useState<Asset[]>([]);
  const [connectedTime] = useState(new Date());
  const [updateCount, setUpdateCount] = useState(0);

  // Fetch all assets for heat map
  const { data: allData } = useQuery<{ assets: Asset[] }>(GET_ASSETS, {
    variables: { limit: 1100, offset: 0 },
  });

  // Price history for selected asset
  const { data: historyData } = useQuery<{ assetHistory: PricePoint[] }>(GET_ASSET_HISTORY, {
    variables: { symbol: selected?.symbol, minutes: 5 },
    skip: !selected,
    fetchPolicy: 'network-only',
  });

  // Live subscription for all updates
  const { data: subData } = useSubscription<{ priceUpdates: PriceUpdate[] }>(PRICE_UPDATES_SUBSCRIPTION);

  useEffect(() => {
    if (allData?.assets) setAllAssets(allData.assets);
  }, [allData]);

  useEffect(() => {
    if (historyData?.assetHistory) {
      setPriceHistory(historyData.assetHistory);
    }
  }, [historyData]);

  // Update heat map assets and price chart from subscription
  useEffect(() => {
    if (!subData?.priceUpdates) return;
    const updates = subData.priceUpdates;
    setUpdateCount(c => c + updates.length);

    setAllAssets(prev => {
      const next = [...prev];
      const map = new Map(next.map((a, i) => [a.symbol, i]));
      updates.forEach(u => {
        const idx = map.get(u.symbol);
        if (idx !== undefined) {
          next[idx] = {
            ...next[idx],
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

    // Append to price history for selected asset
    if (selected) {
      const update = updates.find(u => u.symbol === selected.symbol);
      if (update) {
        setPriceHistory(prev => {
          const point: PricePoint = {
            timestamp: update.timestamp,
            open: update.open,
            high: update.high,
            low: update.low,
            close: update.price,
            volume: update.volume,
          };
          const next = [...prev, point];
          if (next.length > 300) next.shift();
          return next;
        });
        setSelected(prev => prev ? { ...prev, price: update.price, change: update.change, changePercent: update.changePercent } : null);
      }
    }
  }, [subData, selected?.symbol]);

  const uptime = Math.floor((Date.now() - connectedTime.getTime()) / 1000);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top Bar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center text-sm font-bold">
              RT
            </div>
            <div>
              <h1 className="text-white font-bold text-base leading-none">RTFinanceBoard</h1>
              <p className="text-slate-500 text-xs">Real-Time Financial Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs">
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-green-400 font-medium">WebSocket Connected</span>
            </div>
            <div className="text-slate-400">
              <span className="text-slate-200">{allAssets.length.toLocaleString()}</span> assets
            </div>
            <div className="text-slate-400">
              <span className="text-slate-200">{updateCount.toLocaleString()}</span> updates
            </div>
            <div className="text-slate-400">
              Uptime <span className="text-slate-200">{uptime}s</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">
        {/* Portfolio Summary */}
        <section>
          <PortfolioSummary />
        </section>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-slate-800">
          {(['overview', 'heatmap', 'transactions'] as Tab[]).map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                tab === t
                  ? 'border-blue-500 text-blue-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {t === 'heatmap' ? 'Heat Map' : t === 'transactions' ? 'Transactions' : 'Asset Watchlist'}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
            <div className="xl:col-span-2 space-y-4">
              {/* Selected asset chart */}
              {selected ? (
                <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-white font-bold text-lg">{selected.symbol}</h3>
                      <p className="text-slate-400 text-sm">{selected.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-white font-mono text-xl font-bold">${selected.price.toFixed(4)}</p>
                      <p className={`text-sm font-medium ${selected.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                        {selected.change >= 0 ? '+' : ''}{selected.change.toFixed(4)} ({selected.changePercent.toFixed(3)}%)
                      </p>
                    </div>
                  </div>
                  {priceHistory.length > 1 && (
                    <>
                      <PriceChart data={priceHistory} symbol={selected.symbol} height={220} />
                      <VolumeChart data={priceHistory} height={80} />
                    </>
                  )}
                </div>
              ) : (
                <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-8 text-center">
                  <p className="text-slate-400">Click any asset in the table to view its live price chart</p>
                </div>
              )}
              <AssetTable onSelect={setSelected} selectedSymbol={selected?.symbol} />
            </div>
            <div className="xl:col-span-1">
              <TransactionFeed />
            </div>
          </div>
        )}

        {tab === 'heatmap' && (
          <div className="space-y-4">
            <div className="bg-slate-900/60 border border-slate-700 rounded-xl p-4">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-white font-semibold">Market Heat Map</h2>
                  <p className="text-slate-400 text-sm mt-0.5">
                    {allAssets.length.toLocaleString()} assets · Canvas rendering · Updates every ~800ms
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs">
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-green-600 opacity-80" />
                    <span className="text-slate-400">Gaining</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-red-600 opacity-80" />
                    <span className="text-slate-400">Losing</span>
                  </div>
                </div>
              </div>
              <HeatMap assets={allAssets} onSelect={asset => { setSelected(asset); setTab('overview'); }} />
            </div>
          </div>
        )}

        {tab === 'transactions' && (
          <div className="max-w-4xl">
            <TransactionFeed />
          </div>
        )}
      </main>

      <footer className="border-t border-slate-800 mt-12 py-4 text-center text-slate-600 text-xs">
        RTFinanceBoard · React · TypeScript · GraphQL Subscriptions · Redis Pub/Sub · D3.js · WebSocket
      </footer>
    </div>
  );
}
