import React from 'react';

const ASSET_COLORS: Record<string, { bg: string; fg: string; glyph: string }> = {
  BTC: { bg: '#F7931A', fg: '#FFFFFF', glyph: '₿' },
  ETH: { bg: '#627EEA', fg: '#FFFFFF', glyph: 'Ξ' },
  BNB: { bg: '#EAB308', fg: '#090D16', glyph: 'B' },
  SOL: { bg: '#10B981', fg: '#090D16', glyph: 'S' },
  XRP: { bg: '#1E293B', fg: '#FFFFFF', glyph: 'X' },
  USDT: { bg: '#26A17B', fg: '#FFFFFF', glyph: '₮' },
  USDC: { bg: '#2775CA', fg: '#FFFFFF', glyph: '$' },
  DOGE: { bg: '#C2A633', fg: '#FFFFFF', glyph: 'Ð' },
  ADA: { bg: '#0033AD', fg: '#FFFFFF', glyph: 'A' },
  AVAX: { bg: '#E84142', fg: '#FFFFFF', glyph: 'A' },
  LINK: { bg: '#2A5ADA', fg: '#FFFFFF', glyph: 'L' },
  UNI: { bg: '#FF007A', fg: '#FFFFFF', glyph: 'U' },
  DOT: { bg: '#E6007A', fg: '#FFFFFF', glyph: 'D' },
  ARB: { bg: '#28A0F0', fg: '#FFFFFF', glyph: 'A' },
  OP: { bg: '#FF0420', fg: '#FFFFFF', glyph: 'O' },
  LTC: { bg: '#345D9D', fg: '#FFFFFF', glyph: 'Ł' },
  SUI: { bg: '#38BDF8', fg: '#090D16', glyph: 'S' },
  PEPE: { bg: '#3F9142', fg: '#FFFFFF', glyph: 'P' },
  TON: { bg: '#0098EA', fg: '#FFFFFF', glyph: 'T' },
  NEAR: { bg: '#00C08B', fg: '#090D16', glyph: 'N' },
  APT: { bg: '#0F172A', fg: '#FFFFFF', glyph: 'A' },
  TRX: { bg: '#EF0027', fg: '#FFFFFF', glyph: 'T' },
  SHIB: { bg: '#F59E0B', fg: '#090D16', glyph: 'S' },
  AAVE: { bg: '#B6509E', fg: '#FFFFFF', glyph: 'Æ' },
};

export const CoinIcon: React.FC<{ asset: string; size?: number }> = ({ asset, size = 24 }) => {
  const clean = asset.toUpperCase();
  const style = ASSET_COLORS[clean] || {
    bg: '#334155',
    fg: '#E2E8F0',
    glyph: clean.slice(0, 1) || '?',
  };

  return (
    <span
      style={{
        width: size,
        height: size,
        backgroundColor: style.bg,
        color: style.fg,
        fontSize: Math.max(10, Math.round(size * 0.48)),
      }}
      className="inline-flex items-center justify-center rounded-full font-bold shrink-0 select-none"
      aria-hidden="true"
    >
      {style.glyph}
    </span>
  );
};

export const CryptoXLogo: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="28" height="28" rx="7" fill="#0F172A" stroke="#38BDF8" strokeWidth="1.5" />
    <path d="M9.5 9.5L16 16M16 16L22.5 9.5M16 16L9.5 22.5M16 16L22.5 22.5" stroke="#22D3EE" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="16" cy="16" r="2.75" fill="#0284C7" stroke="#E0F2FE" strokeWidth="1.2" />
  </svg>
);
