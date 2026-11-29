export const ASSETS = [
  'BTC',
  'ETH',
  'SOL',
  'ZEC',
  'XRP',
  'NEAR',
  'HYPE',
  'DOGE',
  'BNB',
] as const;

export type Asset = (typeof ASSETS)[number];

export const HUB_CARD_ORDER: Asset[] = [
  'BTC',
  'ETH',
  'SOL',
  'ZEC',
  'XRP',
  'NEAR',
  'HYPE',
  'DOGE',
  'BNB',
];

/** Coinbase Exchange product per pair (keyless public ticker). The server
 * samples the same products for settlement — see server/sol/coinbase.ts. */
export type PairConfig = {
  id: Asset;
  symbol: string;
  appName: string;
  coinbaseProduct: string;
  color: string;
  colorSoft: string;
  decimals: number;
  /** Offline mock seed only — not a live quote and not Kalshi data. */
  mockSeed: number;
};

export const PAIRS: Record<Asset, PairConfig> = {
  BTC: {
    id: 'BTC',
    symbol: 'BTC',
    appName: '15Pits',
    coinbaseProduct: 'BTC-USD',
        color: '#F5A023',
    colorSoft: 'rgba(245,160,35,0.35)',
    decimals: 2,
    mockSeed: 61500,
  },
  ETH: {
    id: 'ETH',
    symbol: 'ETH',
    appName: 'ETH Up or Down',
    coinbaseProduct: 'ETH-USD',
        color: '#8B8CFF',
    colorSoft: 'rgba(139,140,255,0.35)',
    decimals: 2,
    mockSeed: 1720,
  },
  SOL: {
    id: 'SOL',
    symbol: 'SOL',
    appName: 'SOL Up or Down',
    coinbaseProduct: 'SOL-USD',
        color: '#C14BFF',
    colorSoft: 'rgba(193,75,255,0.35)',
    decimals: 4,
    mockSeed: 72,
  },
  ZEC: {
    id: 'ZEC',
    symbol: 'ZEC',
    appName: 'ZEC Up or Down',
    coinbaseProduct: 'ZEC-USD',
        color: '#F4B728',
    colorSoft: 'rgba(244,183,40,0.35)',
    decimals: 4,
    mockSeed: 848,
  },
  XRP: {
    id: 'XRP',
    symbol: 'XRP',
    appName: 'XRP Up or Down',
    coinbaseProduct: 'XRP-USD',
        color: '#00C2F0',
    colorSoft: 'rgba(0,194,240,0.35)',
    decimals: 4,
    mockSeed: 0.96,
  },
  NEAR: {
    id: 'NEAR',
    symbol: 'NEAR',
    appName: 'NEAR Up or Down',
    coinbaseProduct: 'NEAR-USD',
        color: '#00E0A4',
    colorSoft: 'rgba(0,224,164,0.35)',
    decimals: 4,
    mockSeed: 3.02,
  },
  HYPE: {
    id: 'HYPE',
    symbol: 'HYPE',
    appName: 'HYPE Up or Down',
    coinbaseProduct: 'HYPE-USD',
        color: '#2EE6A6',
    colorSoft: 'rgba(46,230,166,0.35)',
    decimals: 4,
    mockSeed: 65,
  },
  DOGE: {
    id: 'DOGE',
    symbol: 'DOGE',
    appName: 'DOGE Up or Down',
    coinbaseProduct: 'DOGE-USD',
        color: '#C2A633',
    colorSoft: 'rgba(194,166,51,0.35)',
    decimals: 8,
    mockSeed: 0.057,
  },
  BNB: {
    id: 'BNB',
    symbol: 'BNB',
    appName: 'BNB Up or Down',
    coinbaseProduct: 'BNB-USD',
        color: '#F0B90B',
    colorSoft: 'rgba(240,185,11,0.35)',
    decimals: 2,
    mockSeed: 568,
  },
};

export function isAsset(value: string): value is Asset {
  return (ASSETS as readonly string[]).includes(value);
}

export function formatPrice(asset: Asset, price: number): string {
  const d = PAIRS[asset].decimals;
  return price.toLocaleString('en-US', {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
}

export function formatUsd(asset: Asset, price: number): string {
  return `$${formatPrice(asset, price)}`;
}
