export const typeDefs = `#graphql
  enum AssetCategory {
    STOCK
    ETF
    CRYPTO
    FOREX
    COMMODITY
  }

  enum TransactionType {
    BUY
    SELL
  }

  enum TransactionStatus {
    PENDING
    COMPLETED
    FAILED
  }

  type Asset {
    id: ID!
    symbol: String!
    name: String!
    price: Float!
    open: Float!
    change: Float!
    changePercent: Float!
    volume: Int!
    marketCap: Float!
    high24h: Float!
    low24h: Float!
    category: AssetCategory!
    lastUpdated: String!
  }

  type PriceUpdate {
    symbol: String!
    price: Float!
    open: Float!
    change: Float!
    changePercent: Float!
    volume: Int!
    high: Float!
    low: Float!
    timestamp: String!
  }

  type PricePoint {
    timestamp: String!
    open: Float!
    high: Float!
    low: Float!
    close: Float!
    volume: Int!
  }

  type Transaction {
    id: ID!
    assetId: String!
    symbol: String!
    type: TransactionType!
    price: Float!
    quantity: Float!
    total: Float!
    timestamp: String!
    status: TransactionStatus!
  }

  type CategoryAllocation {
    category: String!
    value: Float!
    percentage: Float!
    assetCount: Int!
  }

  type PortfolioSummary {
    totalValue: Float!
    dailyPnL: Float!
    dailyPnLPercent: Float!
    totalAssets: Int!
    topGainer: Asset
    topLoser: Asset
    byCategory: [CategoryAllocation!]!
  }

  type Query {
    assets(
      limit: Int
      offset: Int
      category: AssetCategory
      search: String
      sortBy: String
      sortDir: String
    ): [Asset!]!
    assetCount(category: AssetCategory): Int!
    asset(symbol: String!): Asset
    portfolio: PortfolioSummary!
    transactions(limit: Int): [Transaction!]!
    assetHistory(symbol: String!, minutes: Int): [PricePoint!]!
  }

  type Subscription {
    priceUpdates(symbols: [String!]): [PriceUpdate!]!
    newTransaction: Transaction!
    portfolioUpdate: PortfolioSummary!
  }
`;
