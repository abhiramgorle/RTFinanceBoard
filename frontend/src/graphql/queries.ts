import { gql } from '@apollo/client';

export const ASSET_FIELDS = gql`
  fragment AssetFields on Asset {
    id
    symbol
    name
    price
    open
    change
    changePercent
    volume
    marketCap
    high24h
    low24h
    category
    lastUpdated
  }
`;

export const GET_ASSETS = gql`
  ${ASSET_FIELDS}
  query GetAssets(
    $limit: Int
    $offset: Int
    $category: AssetCategory
    $search: String
    $sortBy: String
    $sortDir: String
  ) {
    assets(
      limit: $limit
      offset: $offset
      category: $category
      search: $search
      sortBy: $sortBy
      sortDir: $sortDir
    ) {
      ...AssetFields
    }
    assetCount(category: $category)
  }
`;

export const GET_ASSET = gql`
  ${ASSET_FIELDS}
  query GetAsset($symbol: String!) {
    asset(symbol: $symbol) {
      ...AssetFields
    }
  }
`;

export const GET_PORTFOLIO = gql`
  ${ASSET_FIELDS}
  query GetPortfolio {
    portfolio {
      totalValue
      dailyPnL
      dailyPnLPercent
      totalAssets
      topGainer {
        ...AssetFields
      }
      topLoser {
        ...AssetFields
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

export const GET_TRANSACTIONS = gql`
  query GetTransactions($limit: Int) {
    transactions(limit: $limit) {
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

export const GET_ASSET_HISTORY = gql`
  query GetAssetHistory($symbol: String!, $minutes: Int) {
    assetHistory(symbol: $symbol, minutes: $minutes) {
      timestamp
      open
      high
      low
      close
      volume
    }
  }
`;
