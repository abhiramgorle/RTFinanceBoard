export type AssetCategory = 'STOCK' | 'ETF' | 'CRYPTO' | 'FOREX' | 'COMMODITY';
export type TransactionType = 'BUY' | 'SELL';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED';

export interface Asset {
  id: string;
  symbol: string;
  name: string;
  price: number;
  open: number;
  change: number;
  changePercent: number;
  volume: number;
  marketCap: number;
  high24h: number;
  low24h: number;
  category: AssetCategory;
  lastUpdated: string;
}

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

export interface PricePoint {
  timestamp: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Transaction {
  id: string;
  assetId: string;
  symbol: string;
  type: TransactionType;
  price: number;
  quantity: number;
  total: number;
  timestamp: string;
  status: TransactionStatus;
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
