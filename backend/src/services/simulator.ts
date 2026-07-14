import { v4 as uuidv4 } from 'uuid';
import { PubSub } from 'graphql-subscriptions';
import { generateAllAssets, Asset, AssetCategory } from '../data/assetGenerator';
import { publisher, subscriber, isRedisConnected } from './redis';

export interface PriceUpdate {
  symbol: string;
  price: number;
  open: number;
  change: number;
  changePercent: number;
  volume: number;
  high: number;
  low: number;
  timestamp: string;
}

export interface Transaction {
  id: string;
  assetId: string;
  symbol: string;
  type: 'BUY' | 'SELL';
  price: number;
  quantity: number;
  total: number;
  timestamp: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED';
}

export interface PricePoint {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface CategoryAllocation {
  category: string;
  value: number;
  percentage: number;
  assetCount: number;
}

export interface PortfolioSummary {
  totalValue: number;
  dailyPnL: number;
  dailyPnLPercent: number;
  totalAssets: number;
  topGainer: Asset | null;
  topLoser: Asset | null;
  byCategory: CategoryAllocation[];
}

// In-memory state
export const assetMap = new Map<string, Asset>();
const priceHistoryMap = new Map<string, PricePoint[]>();
const transactionHistory: Transaction[] = [];

export const pubsub = new PubSub();

const MAX_HISTORY_POINTS = 300; // 5 minutes at 1s intervals
const PRICE_UPDATE_INTERVAL_MS = 800; // ~1 second
const TRANSACTION_INTERVAL_MS = 3000;
const PORTFOLIO_INTERVAL_MS = 5000;
const ASSETS_PER_UPDATE = 80; // update 80 assets per tick
const CHANNELS = {
  PRICE_BATCH: 'PRICE_BATCH',
  NEW_TRANSACTION: 'NEW_TRANSACTION',
  PORTFOLIO_UPDATE: 'PORTFOLIO_UPDATE',
};

// Brownian motion price update
function nextPrice(asset: Asset): number {
  const vol = asset.baseVolatility;
  const drift = 0;
  const dt = PRICE_UPDATE_INTERVAL_MS / 86_400_000;
  const rand = (Math.random() - 0.5) * 2;
  const newPrice = asset.price * (1 + drift * dt + rand * vol * Math.sqrt(dt) * 4);
  return Math.max(0.0001, +newPrice.toFixed(6));
}

function addPricePoint(symbol: string, asset: Asset): void {
  const history = priceHistoryMap.get(symbol) ?? [];
  history.push({
    timestamp: new Date().toISOString(),
    open: asset.open,
    high: asset.high24h,
    low: asset.low24h,
    close: asset.price,
    volume: asset.volume,
  });
  if (history.length > MAX_HISTORY_POINTS) history.shift();
  priceHistoryMap.set(symbol, history);
}

export function getPriceHistory(symbol: string): PricePoint[] {
  return priceHistoryMap.get(symbol) ?? [];
}

export function getTransactionHistory(limit = 50): Transaction[] {
  return transactionHistory.slice(-limit).reverse();
}

export function getPortfolioSummary(): PortfolioSummary {
  const allAssets = Array.from(assetMap.values());
  const totalValue = allAssets.reduce((sum, a) => sum + a.price * (a.volume / 1000), 0);
  const dailyPnL = allAssets.reduce((sum, a) => sum + a.change * (a.volume / 1000), 0);

  const sorted = [...allAssets].sort((a, b) => b.changePercent - a.changePercent);
  const topGainer = sorted[0] ?? null;
  const topLoser = sorted[sorted.length - 1] ?? null;

  const categories: AssetCategory[] = ['STOCK', 'ETF', 'CRYPTO', 'FOREX', 'COMMODITY'];
  const byCategory: CategoryAllocation[] = categories.map((cat) => {
    const catAssets = allAssets.filter((a) => a.category === cat);
    const value = catAssets.reduce((s, a) => s + a.price * (a.volume / 1000), 0);
    return {
      category: cat,
      value: +value.toFixed(2),
      percentage: totalValue > 0 ? +((value / totalValue) * 100).toFixed(2) : 0,
      assetCount: catAssets.length,
    };
  });

  return {
    totalValue: +totalValue.toFixed(2),
    dailyPnL: +dailyPnL.toFixed(2),
    dailyPnLPercent: totalValue > 0 ? +((dailyPnL / totalValue) * 100).toFixed(4) : 0,
    totalAssets: allAssets.length,
    topGainer,
    topLoser,
    byCategory,
  };
}

async function publishEvent(channel: string, payload: unknown): Promise<void> {
  const data = JSON.stringify(payload);
  // Try Redis first, fall back to in-process PubSub
  if (publisher && isRedisConnected) {
    try {
      await publisher.publish(channel, data);
      return;
    } catch {
      // Fall through to in-process
    }
  }
  pubsub.publish(channel, payload);
}

export function startSimulator(): void {
  // Initialize all assets
  const assets = generateAllAssets();
  for (const asset of assets) {
    assetMap.set(asset.symbol, asset);
    // Seed initial history
    for (let i = 60; i >= 0; i--) {
      const ts = new Date(Date.now() - i * PRICE_UPDATE_INTERVAL_MS);
      const hist = priceHistoryMap.get(asset.symbol) ?? [];
      hist.push({
        timestamp: ts.toISOString(),
        open: asset.open,
        high: asset.high24h,
        low: asset.low24h,
        close: asset.price,
        volume: Math.floor(asset.volume * (0.8 + Math.random() * 0.4)),
      });
      priceHistoryMap.set(asset.symbol, hist);
    }
  }
  console.log(`[Simulator] Initialized ${assetMap.size} assets`);

  // Setup Redis bridge if connected
  if (subscriber) {
    subscriber.subscribe(CHANNELS.PRICE_BATCH, CHANNELS.NEW_TRANSACTION, CHANNELS.PORTFOLIO_UPDATE);
    subscriber.on('message', (channel: string, message: string) => {
      try {
        const payload = JSON.parse(message);
        pubsub.publish(channel, payload);
      } catch {
        // ignore parse errors
      }
    });
    console.log('[Simulator] Redis pub/sub bridge active');
  } else {
    console.log('[Simulator] Using in-process PubSub (no Redis)');
  }

  // Price update loop
  setInterval(async () => {
    const symbols = Array.from(assetMap.keys());
    // Pick ASSETS_PER_UPDATE random symbols
    const shuffled = symbols.sort(() => Math.random() - 0.5).slice(0, ASSETS_PER_UPDATE);
    const updates: PriceUpdate[] = [];

    for (const sym of shuffled) {
      const asset = assetMap.get(sym)!;
      const newPrice = nextPrice(asset);
      const newVol = Math.floor(asset.volume * (1 + (Math.random() - 0.48) * 0.01));
      const newHigh = Math.max(asset.high24h, newPrice);
      const newLow = Math.min(asset.low24h, newPrice);
      const updated: Asset = {
        ...asset,
        price: newPrice,
        change: +(newPrice - asset.open).toFixed(6),
        changePercent: asset.open !== 0 ? +((newPrice - asset.open) / asset.open * 100).toFixed(4) : 0,
        volume: newVol,
        high24h: +newHigh.toFixed(6),
        low24h: +newLow.toFixed(6),
        lastUpdated: new Date().toISOString(),
      };
      assetMap.set(sym, updated);
      addPricePoint(sym, updated);

      updates.push({
        symbol: sym,
        price: updated.price,
        open: updated.open,
        change: updated.change,
        changePercent: updated.changePercent,
        volume: updated.volume,
        high: updated.high24h,
        low: updated.low24h,
        timestamp: updated.lastUpdated,
      });
    }

    await publishEvent(CHANNELS.PRICE_BATCH, { [CHANNELS.PRICE_BATCH]: updates });
  }, PRICE_UPDATE_INTERVAL_MS);

  // Transaction simulation loop
  setInterval(async () => {
    const symbols = Array.from(assetMap.keys());
    const sym = symbols[Math.floor(Math.random() * symbols.length)];
    const asset = assetMap.get(sym)!;
    const type = Math.random() > 0.5 ? 'BUY' : 'SELL';
    const quantity = +(Math.random() * 500 + 1).toFixed(2);
    const slippage = 1 + (Math.random() - 0.5) * 0.002;
    const price = +(asset.price * slippage).toFixed(6);
    const total = +(price * quantity).toFixed(2);
    const rand = Math.random();
    const status: 'PENDING' | 'COMPLETED' | 'FAILED' =
      rand > 0.15 ? 'COMPLETED' : rand > 0.05 ? 'PENDING' : 'FAILED';

    const tx: Transaction = {
      id: uuidv4(),
      assetId: asset.id,
      symbol: sym,
      type,
      price,
      quantity,
      total,
      timestamp: new Date().toISOString(),
      status,
    };
    transactionHistory.push(tx);
    if (transactionHistory.length > 500) transactionHistory.shift();

    await publishEvent(CHANNELS.NEW_TRANSACTION, { [CHANNELS.NEW_TRANSACTION]: tx });
  }, TRANSACTION_INTERVAL_MS);

  // Portfolio update loop
  setInterval(async () => {
    const summary = getPortfolioSummary();
    await publishEvent(CHANNELS.PORTFOLIO_UPDATE, { [CHANNELS.PORTFOLIO_UPDATE]: summary });
  }, PORTFOLIO_INTERVAL_MS);

  console.log('[Simulator] Price updates started (interval: ' + PRICE_UPDATE_INTERVAL_MS + 'ms)');
}
