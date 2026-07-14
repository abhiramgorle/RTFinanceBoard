import { pubsub, assetMap, getPriceHistory, getTransactionHistory, getPortfolioSummary } from '../services/simulator';
import type { Asset } from '../data/assetGenerator';

interface AssetsArgs {
  limit?: number;
  offset?: number;
  category?: string;
  search?: string;
  sortBy?: string;
  sortDir?: string;
}

type SortableAsset = Asset & Record<string, unknown>;

export const resolvers = {
  Query: {
    assets: (_: unknown, { limit = 100, offset = 0, category, search, sortBy = 'symbol', sortDir = 'asc' }: AssetsArgs) => {
      let result = Array.from(assetMap.values());

      if (category) result = result.filter(a => a.category === category);
      if (search) {
        const s = search.toLowerCase();
        result = result.filter(a =>
          a.symbol.toLowerCase().includes(s) || a.name.toLowerCase().includes(s)
        );
      }

      result.sort((a, b) => {
        const aVal = (a as unknown as SortableAsset)[sortBy];
        const bVal = (b as unknown as SortableAsset)[sortBy];
        const dir = sortDir === 'desc' ? -1 : 1;
        if (typeof aVal === 'number' && typeof bVal === 'number') return dir * (aVal - bVal);
        return dir * String(aVal).localeCompare(String(bVal));
      });

      return result.slice(offset, offset + limit);
    },

    assetCount: (_: unknown, { category }: { category?: string }) => {
      if (!category) return assetMap.size;
      return Array.from(assetMap.values()).filter(a => a.category === category).length;
    },

    asset: (_: unknown, { symbol }: { symbol: string }) => {
      return assetMap.get(symbol) ?? null;
    },

    portfolio: () => getPortfolioSummary(),

    transactions: (_: unknown, { limit = 50 }: { limit?: number }) => {
      return getTransactionHistory(limit);
    },

    assetHistory: (_: unknown, { symbol, minutes = 5 }: { symbol: string; minutes?: number }) => {
      const history = getPriceHistory(symbol);
      const pointsNeeded = minutes * 60;
      return history.slice(-pointsNeeded);
    },
  },

  Subscription: {
    priceUpdates: {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      subscribe: (_: unknown, _args: { symbols?: string[] }) => {
        return pubsub.asyncIterator(['PRICE_BATCH']);
      },
      resolve: (payload: { PRICE_BATCH: unknown[] }, { symbols }: { symbols?: string[] }) => {
        const updates = payload.PRICE_BATCH as Array<{ symbol: string }>;
        if (symbols && symbols.length > 0) {
          return updates.filter(u => symbols.includes(u.symbol));
        }
        return updates;
      },
    },

    newTransaction: {
      subscribe: () => pubsub.asyncIterator(['NEW_TRANSACTION']),
      resolve: (payload: { NEW_TRANSACTION: unknown }) => payload.NEW_TRANSACTION,
    },

    portfolioUpdate: {
      subscribe: () => pubsub.asyncIterator(['PORTFOLIO_UPDATE']),
      resolve: (payload: { PORTFOLIO_UPDATE: unknown }) => payload.PORTFOLIO_UPDATE,
    },
  },
};
