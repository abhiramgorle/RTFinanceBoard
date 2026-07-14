import { v4 as uuidv4 } from 'uuid';

export type AssetCategory = 'STOCK' | 'ETF' | 'CRYPTO' | 'FOREX' | 'COMMODITY';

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
  baseVolatility: number;
}

const KNOWN_STOCKS: [string, string, number][] = [
  ['AAPL', 'Apple Inc.', 189.84], ['GOOGL', 'Alphabet Inc.', 175.12], ['MSFT', 'Microsoft Corp.', 421.55],
  ['AMZN', 'Amazon.com Inc.', 195.22], ['TSLA', 'Tesla Inc.', 177.48], ['NVDA', 'NVIDIA Corp.', 875.40],
  ['META', 'Meta Platforms', 497.67], ['NFLX', 'Netflix Inc.', 681.50], ['AMD', 'Advanced Micro Devices', 162.34],
  ['INTC', 'Intel Corp.', 30.22], ['CRM', 'Salesforce Inc.', 275.80], ['ORCL', 'Oracle Corp.', 128.44],
  ['ADBE', 'Adobe Inc.', 450.22], ['PYPL', 'PayPal Holdings', 62.88], ['SQ', 'Block Inc.', 71.50],
  ['SHOP', 'Shopify Inc.', 74.22], ['UBER', 'Uber Technologies', 70.88], ['LYFT', 'Lyft Inc.', 14.22],
  ['SNAP', 'Snap Inc.', 12.44], ['TWTR', 'Twitter/X Corp.', 53.70], ['SPOT', 'Spotify Technology', 312.55],
  ['ZOOM', 'Zoom Video Comm.', 65.33], ['DOCU', 'DocuSign Inc.', 58.22], ['ROKU', 'Roku Inc.', 61.55],
  ['PINS', 'Pinterest Inc.', 35.80], ['COIN', 'Coinbase Global', 225.60], ['HOOD', 'Robinhood Markets', 19.88],
  ['SOFI', 'SoFi Technologies', 8.44], ['AFRM', 'Affirm Holdings', 35.22], ['UPST', 'Upstart Holdings', 28.77],
  ['JPM', 'JPMorgan Chase', 204.50], ['BAC', 'Bank of America', 39.22], ['GS', 'Goldman Sachs', 465.88],
  ['MS', 'Morgan Stanley', 98.44], ['WFC', 'Wells Fargo', 59.33], ['C', 'Citigroup Inc.', 64.22],
  ['V', 'Visa Inc.', 278.50], ['MA', 'Mastercard Inc.', 466.22], ['AXP', 'American Express', 242.55],
  ['BRK.B', 'Berkshire Hathaway', 389.22], ['JNJ', 'Johnson & Johnson', 152.88], ['PFE', 'Pfizer Inc.', 27.44],
  ['MRK', 'Merck & Co.', 128.66], ['ABBV', 'AbbVie Inc.', 175.33], ['LLY', 'Eli Lilly', 793.55],
  ['UNH', 'UnitedHealth Group', 521.88], ['CVS', 'CVS Health Corp.', 58.22], ['WMT', 'Walmart Inc.', 66.44],
  ['TGT', 'Target Corp.', 151.22], ['COST', 'Costco Wholesale', 798.55], ['HD', 'Home Depot Inc.', 351.88],
  ['LOW', 'Lowe\'s Companies', 228.44], ['NKE', 'Nike Inc.', 92.33], ['SBUX', 'Starbucks Corp.', 72.88],
  ['MCD', 'McDonald\'s Corp.', 279.44], ['DIS', 'Walt Disney Co.', 99.22], ['CMCSA', 'Comcast Corp.', 41.55],
  ['T', 'AT&T Inc.', 17.88], ['VZ', 'Verizon Comm.', 40.33], ['TMUS', 'T-Mobile US', 168.44],
  ['XOM', 'Exxon Mobil Corp.', 119.55], ['CVX', 'Chevron Corp.', 155.22], ['COP', 'ConocoPhillips', 115.88],
  ['BA', 'Boeing Co.', 175.33], ['CAT', 'Caterpillar Inc.', 341.22], ['DE', 'Deere & Company', 385.55],
  ['GE', 'General Electric', 162.88], ['MMM', '3M Company', 97.44], ['HON', 'Honeywell Intl.', 208.33],
  ['LMT', 'Lockheed Martin', 468.22], ['RTX', 'Raytheon Technologies', 101.55], ['NOC', 'Northrop Grumman', 492.88],
  ['TSMC', 'Taiwan Semiconductor', 148.44], ['ASML', 'ASML Holding NV', 912.33], ['TXN', 'Texas Instruments', 172.55],
  ['QCOM', 'Qualcomm Inc.', 188.22], ['AVGO', 'Broadcom Inc.', 1485.88], ['MRVL', 'Marvell Technology', 72.44],
  ['MU', 'Micron Technology', 118.55], ['KLAC', 'KLA Corp.', 782.33], ['LRCX', 'Lam Research', 966.22],
  ['PANW', 'Palo Alto Networks', 327.55], ['CRWD', 'CrowdStrike Holdings', 375.88], ['ZS', 'Zscaler Inc.', 185.44],
  ['OKTA', 'Okta Inc.', 95.33], ['SNOW', 'Snowflake Inc.', 142.55], ['DDOG', 'Datadog Inc.', 118.88],
  ['PLTR', 'Palantir Technologies', 22.44], ['NET', 'Cloudflare Inc.', 91.33], ['TWLO', 'Twilio Inc.', 58.22],
  ['U', 'Unity Software', 22.88], ['RBLX', 'Roblox Corp.', 38.44], ['ABNB', 'Airbnb Inc.', 152.55],
  ['DASH', 'DoorDash Inc.', 115.88], ['RIVN', 'Rivian Automotive', 12.44], ['LCID', 'Lucid Group Inc.', 2.88],
];

const ETF_DATA: [string, string, number][] = [
  ['SPY', 'SPDR S&P 500 ETF', 521.44], ['QQQ', 'Invesco QQQ Trust', 449.88], ['IWM', 'iShares Russell 2000', 202.33],
  ['VTI', 'Vanguard Total Market', 243.55], ['VOO', 'Vanguard S&P 500', 480.22], ['VEA', 'Vanguard FTSE Dev Mkt', 49.44],
  ['VWO', 'Vanguard Emerging Mkt', 43.88], ['AGG', 'iShares Core US Agg Bond', 98.33], ['BND', 'Vanguard Total Bond', 75.55],
  ['GLD', 'SPDR Gold Shares', 222.44], ['SLV', 'iShares Silver Trust', 27.88], ['USO', 'US Oil Fund', 74.33],
  ['XLF', 'Financial Select SPDR', 44.55], ['XLK', 'Technology Select SPDR', 220.22], ['XLE', 'Energy Select SPDR', 91.88],
  ['XLV', 'Health Care SPDR', 142.44], ['XLI', 'Industrial Select SPDR', 123.33], ['XLY', 'Consumer Discr SPDR', 196.55],
  ['ARKK', 'ARK Innovation ETF', 48.22], ['SOXS', 'Direxion Semi Bear 3x', 12.88],
];

const CRYPTO_DATA: [string, string, number][] = [
  ['BTC', 'Bitcoin', 67450.00], ['ETH', 'Ethereum', 3580.00], ['SOL', 'Solana', 182.50],
  ['BNB', 'Binance Coin', 612.00], ['XRP', 'Ripple', 0.5822], ['ADA', 'Cardano', 0.4755],
  ['AVAX', 'Avalanche', 38.22], ['DOGE', 'Dogecoin', 0.1644], ['SHIB', 'Shiba Inu', 0.0000245],
  ['DOT', 'Polkadot', 7.88], ['MATIC', 'Polygon', 0.7244], ['LINK', 'Chainlink', 14.55],
  ['UNI', 'Uniswap', 8.22], ['ATOM', 'Cosmos', 8.88], ['LTC', 'Litecoin', 84.33],
  ['XLM', 'Stellar', 0.1055], ['ALGO', 'Algorand', 0.1788], ['VET', 'VeChain', 0.0388],
  ['FTM', 'Fantom', 0.7444], ['NEAR', 'NEAR Protocol', 7.22], ['APE', 'ApeCoin', 1.44],
  ['SAND', 'The Sandbox', 0.4222], ['MANA', 'Decentraland', 0.3855], ['CRO', 'Cronos', 0.0988],
  ['ICP', 'Internet Computer', 12.55], ['FIL', 'Filecoin', 5.88], ['HBAR', 'Hedera', 0.0855],
  ['EGLD', 'MultiversX', 42.33], ['THETA', 'Theta Network', 1.55], ['EOS', 'EOS', 0.7444],
];

const FOREX_PAIRS: [string, string, number][] = [
  ['EUR/USD', 'Euro/US Dollar', 1.0855], ['GBP/USD', 'British Pound/USD', 1.2688], ['USD/JPY', 'USD/Japanese Yen', 151.22],
  ['USD/CHF', 'USD/Swiss Franc', 0.9044], ['AUD/USD', 'Australian Dollar/USD', 0.6555], ['USD/CAD', 'USD/Canadian Dollar', 1.3644],
  ['NZD/USD', 'New Zealand Dollar/USD', 0.6088], ['EUR/GBP', 'Euro/British Pound', 0.8555], ['EUR/JPY', 'Euro/Japanese Yen', 164.33],
  ['GBP/JPY', 'British Pound/Yen', 192.44], ['EUR/CHF', 'Euro/Swiss Franc', 0.9822], ['AUD/JPY', 'Australian Dollar/Yen', 99.33],
  ['USD/SGD', 'USD/Singapore Dollar', 1.3444], ['USD/HKD', 'USD/Hong Kong Dollar', 7.8233], ['USD/CNY', 'USD/Chinese Yuan', 7.2388],
  ['USD/KRW', 'USD/South Korean Won', 1338.55], ['USD/INR', 'USD/Indian Rupee', 83.44], ['USD/MXN', 'USD/Mexican Peso', 17.0888],
  ['USD/BRL', 'USD/Brazilian Real', 5.0544], ['USD/RUB', 'USD/Russian Ruble', 88.55],
];

const COMMODITY_DATA: [string, string, number][] = [
  ['GOLD', 'Gold Futures', 2355.50], ['SILVER', 'Silver Futures', 28.44], ['OIL', 'Crude Oil (WTI)', 82.55],
  ['BRENT', 'Brent Crude Oil', 86.22], ['NG', 'Natural Gas', 2.388], ['WHEAT', 'Wheat Futures', 588.33],
  ['CORN', 'Corn Futures', 442.88], ['SOYBEAN', 'Soybean Futures', 1155.44], ['COFFEE', 'Coffee Futures', 198.22],
  ['SUGAR', 'Sugar Futures', 22.88], ['COTTON', 'Cotton Futures', 81.44], ['COPPER', 'Copper Futures', 4.4422],
  ['PLATINUM', 'Platinum Futures', 988.55], ['PALLADIUM', 'Palladium Futures', 1022.33], ['ALUMINUM', 'Aluminum Futures', 2512.88],
  ['ZINC', 'Zinc Futures', 2888.44], ['NICKEL', 'Nickel Futures', 18555.22], ['LUMBER', 'Lumber Futures', 488.33],
  ['CATTLE', 'Live Cattle Futures', 182.55], ['HOGS', 'Lean Hogs Futures', 92.88],
];

function generateVolatility(category: AssetCategory, basePrice: number): number {
  const base = {
    STOCK: 0.015,
    ETF: 0.008,
    CRYPTO: 0.04,
    FOREX: 0.002,
    COMMODITY: 0.012,
  }[category];
  // Higher volatility for lower-priced assets
  const priceAdj = basePrice < 1 ? 3 : basePrice < 10 ? 1.5 : 1;
  return base * priceAdj;
}

function buildAsset(
  symbol: string,
  name: string,
  basePrice: number,
  category: AssetCategory
): Asset {
  const vol = generateVolatility(category, basePrice);
  const openOffset = (Math.random() - 0.5) * 2 * vol * basePrice;
  const open = basePrice + openOffset;
  const change = (Math.random() - 0.5) * 2 * vol * basePrice;
  const price = Math.max(open + change, 0.0001);
  const highOffset = Math.abs(change) + Math.random() * vol * basePrice * 0.5;
  const lowOffset = Math.abs(change) + Math.random() * vol * basePrice * 0.5;
  const marketCapMultiplier = category === 'STOCK' ? price * (Math.random() * 9e9 + 1e9) :
    category === 'ETF' ? price * (Math.random() * 5e10 + 1e9) :
    category === 'CRYPTO' ? price * (Math.random() * 1e9 + 1e7) : 0;

  return {
    id: uuidv4(),
    symbol,
    name,
    price: +price.toFixed(4),
    open: +open.toFixed(4),
    change: +(price - open).toFixed(4),
    changePercent: open !== 0 ? +((price - open) / open * 100).toFixed(4) : 0,
    volume: Math.floor(Math.random() * 10_000_000 + 100_000),
    marketCap: Math.floor(marketCapMultiplier),
    high24h: +(Math.max(open, price) + highOffset).toFixed(4),
    low24h: +(Math.max(0.0001, Math.min(open, price) - lowOffset)).toFixed(4),
    category,
    lastUpdated: new Date().toISOString(),
    baseVolatility: vol,
  };
}

export function generateAllAssets(): Asset[] {
  const assets: Asset[] = [];

  // 100 known stocks
  for (const [sym, name, price] of KNOWN_STOCKS) {
    assets.push(buildAsset(sym, name, price, 'STOCK'));
  }

  // 400 synthetic stocks
  const sectors = ['TECH', 'HLTH', 'FINC', 'ENRG', 'CNSMR', 'INDS', 'MATL', 'UTIL'];
  for (let i = 1; i <= 400; i++) {
    const sector = sectors[i % sectors.length];
    const price = +(Math.random() * 490 + 10).toFixed(2);
    assets.push(buildAsset(
      `${sector}${String(i).padStart(3, '0')}`,
      `${sector} Holdings ${i} Corp.`,
      price,
      'STOCK'
    ));
  }

  // 20 known ETFs
  for (const [sym, name, price] of ETF_DATA) {
    assets.push(buildAsset(sym, name, price, 'ETF'));
  }

  // 80 synthetic ETFs
  for (let i = 1; i <= 80; i++) {
    const price = +(Math.random() * 450 + 20).toFixed(2);
    assets.push(buildAsset(`ETFX${String(i).padStart(3, '0')}`, `Synthetic Index ETF ${i}`, price, 'ETF'));
  }

  // 30 known crypto
  for (const [sym, name, price] of CRYPTO_DATA) {
    assets.push(buildAsset(sym, name, price, 'CRYPTO'));
  }

  // 70 synthetic crypto
  for (let i = 1; i <= 70; i++) {
    const price = +(Math.random() * 200 + 0.01).toFixed(4);
    assets.push(buildAsset(`CRY${String(i).padStart(3, '0')}`, `DeFi Token ${i}`, price, 'CRYPTO'));
  }

  // 20 known forex
  for (const [sym, name, price] of FOREX_PAIRS) {
    assets.push(buildAsset(sym, name, price, 'FOREX'));
  }

  // Synthetic forex — expanded currency list to exceed 1000 total assets
  const currencies = [
    'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD',
    'SEK', 'NOK', 'DKK', 'SGD', 'HKD', 'CNY', 'KRW', 'INR',
    'TRY', 'ZAR', 'BRL', 'MXN',
  ];
  let fxCount = 0;
  for (let i = 0; i < currencies.length && fxCount < 250; i++) {
    for (let j = 0; j < currencies.length && fxCount < 250; j++) {
      if (i === j) continue;
      const sym = `${currencies[i]}/${currencies[j]}`;
      const existing = FOREX_PAIRS.find(f => f[0] === sym);
      if (!existing) {
        const price = +(Math.random() * 140 + 0.5).toFixed(4);
        assets.push(buildAsset(sym, `${currencies[i]}/${currencies[j]} Pair`, price, 'FOREX'));
        fxCount++;
      }
    }
  }

  // 20 known commodities
  for (const [sym, name, price] of COMMODITY_DATA) {
    assets.push(buildAsset(sym, name, price, 'COMMODITY'));
  }

  // 80 synthetic commodities
  const commTypes = ['AGRI', 'METAL', 'ENRGY', 'SOFT'];
  for (let i = 1; i <= 80; i++) {
    const type = commTypes[i % commTypes.length];
    const price = +(Math.random() * 5000 + 10).toFixed(2);
    assets.push(buildAsset(`${type}${String(i).padStart(3, '0')}`, `${type} Futures Contract ${i}`, price, 'COMMODITY'));
  }

  return assets;
}
