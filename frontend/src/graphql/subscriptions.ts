import { gql } from '@apollo/client';

export const PRICE_UPDATES_SUBSCRIPTION = gql`
  subscription PriceUpdates($symbols: [String!]) {
    priceUpdates(symbols: $symbols) {
      symbol
      price
      open
      change
      changePercent
      volume
      high
      low
      timestamp
    }
  }
`;

export const NEW_TRANSACTION_SUBSCRIPTION = gql`
  subscription NewTransaction {
    newTransaction {
      id
      assetId
      symbol
      type
      price
      quantity
      total
      timestamp
      status
    }
  }
`;

export const PORTFOLIO_UPDATE_SUBSCRIPTION = gql`
  subscription PortfolioUpdate {
    portfolioUpdate {
      totalValue
      dailyPnL
      dailyPnLPercent
      totalAssets
      topGainer {
        id
        symbol
        name
        price
        change
        changePercent
        category
        lastUpdated
        open
        volume
        marketCap
        high24h
        low24h
      }
      topLoser {
        id
        symbol
        name
        price
        change
        changePercent
        category
        lastUpdated
        open
        volume
        marketCap
        high24h
        low24h
      }
      byCategory {
        category
        value
        percentage
        assetCount
      }
    }
  }
`;
