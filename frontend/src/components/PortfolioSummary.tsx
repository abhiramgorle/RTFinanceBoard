import { useQuery, useSubscription } from '@apollo/client';
import { useRef, useEffect, useState } from 'react';
import { GET_PORTFOLIO } from '../graphql/queries';
import { PORTFOLIO_UPDATE_SUBSCRIPTION } from '../graphql/subscriptions';
import { AllocationChart } from './charts/AllocationChart';
import type { PortfolioSummary as PS } from '../types';

function StatCard({ label, value, sub, up }: { label: string; value: string; sub?: string; up?: boolean }) {
  const prevRef = useRef(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);

  useEffect(() => {
    if (value !== prevRef.current) {
      const dir = parseFloat(value.replace(/[^0-9.-]/g, '')) >
        parseFloat(prevRef.current.replace(/[^0-9.-]/g, '')) ? 'up' : 'down';
      setFlash(dir);
      prevRef.current = value;
      const t = setTimeout(() => setFlash(null), 500);
      return () => clearTimeout(t);
    }
  }, [value]);

  const flashCls = flash === 'up' ? 'bg-green-900/30' : flash === 'down' ? 'bg-red-900/30' : '';

  return (
    <div className={`bg-slate-800/60 border border-slate-700 rounded-lg p-4 transition-colors duration-500 ${flashCls}`}>
      <p className="text-xs text-slate-400 uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-white mt-1">{value}</p>
      {sub !== undefined && (
        <p className={`text-sm mt-1 font-medium ${up === undefined ? 'text-slate-400' : up ? 'text-green-400' : 'text-red-400'}`}>
          {sub}
        </p>
      )}
    </div>
  );
}

export function PortfolioSummary() {
  const { data: initial } = useQuery<{ portfolio: PS }>(GET_PORTFOLIO);
  const { data: live } = useSubscription<{ portfolioUpdate: PS }>(PORTFOLIO_UPDATE_SUBSCRIPTION);

  const portfolio: PS | undefined = live?.portfolioUpdate ?? initial?.portfolio;

  if (!portfolio) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 animate-pulse">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="bg-slate-800/60 border border-slate-700 rounded-lg p-4 h-24" />
        ))}
      </div>
    );
  }

  const isUp = portfolio.dailyPnL >= 0;
  const pnlSign = isUp ? '+' : '';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          label="Portfolio Value"
          value={`$${portfolio.totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
        />
        <StatCard
          label="Daily P&L"
          value={`${pnlSign}$${Math.abs(portfolio.dailyPnL).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          sub={`${pnlSign}${portfolio.dailyPnLPercent.toFixed(4)}%`}
          up={isUp}
        />
        <StatCard
          label="Total Assets"
          value={portfolio.totalAssets.toLocaleString()}
          sub="Tracked Live"
        />
        <StatCard
          label="Update Latency"
          value="<1s"
          sub="WebSocket / Redis"
        />
      </div>

      {/* Top Gainer / Loser + Allocation */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {portfolio.topGainer && (
          <div className="bg-slate-800/60 border border-slate-700 rounded-lg p-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-2">Top Gainer</p>
            <p className="text-white font-bold text-lg">{portfolio.topGainer.symbol}</p>
            <p className="text-slate-400 text-sm truncate">{portfolio.topGainer.name}</p>
            <p className="text-white font-medium mt-1">${portfolio.topGainer.price.toFixed(4)}</p>
            <p className="text-green-400 text-sm font-medium">+{portfolio.topGainer.changePercent.toFixed(4)}%</p>
          </div>
        )}
        {portfolio.topLoser && (
          <div className="bg-slate-800/60 border border-slate-700 rounded-lg p-4">
            <p className="text-xs text-slate-400 uppercase tracking-wide mb-2">Top Loser</p>
            <p className="text-white font-bold text-lg">{portfolio.topLoser.symbol}</p>
            <p className="text-slate-400 text-sm truncate">{portfolio.topLoser.name}</p>
            <p className="text-white font-medium mt-1">${portfolio.topLoser.price.toFixed(4)}</p>
            <p className="text-red-400 text-sm font-medium">{portfolio.topLoser.changePercent.toFixed(4)}%</p>
          </div>
        )}
        <div className="bg-slate-800/60 border border-slate-700 rounded-lg p-4 flex justify-center">
          <AllocationChart data={portfolio.byCategory} width={220} height={220} />
        </div>
      </div>
    </div>
  );
}
