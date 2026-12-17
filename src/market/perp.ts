// Binance USDⓈ-M perpetual identity for a chart symbol, and the public futures REST
// calls (no API key; the responses allow browser CORS). Spot `BINANCE:BTCUSDT` and
// the perpetual `BINANCE:BTCUSDT.P` share one contract: BTCUSDT.
import { parseSymbol } from './feed';

export interface TimedValue {
    time: number;
    value: number;
}

/** Uppercase perpetual symbol (`BTCUSDT`), or null when the chart is not a Binance USDT pair. */
export function binancePerp(symbol: string): string | null {
    const parsed = parseSymbol(symbol);
    if (!parsed || (parsed.source !== 'binance' && parsed.source !== 'binance-futures')) return null;
    const pair = parsed.key.toUpperCase();
    return pair.endsWith('USDT') ? pair : null;
}

export async function binanceJson<T>(path: string): Promise<T> {
    const res = await fetch(`https://fapi.binance.com${path}`);
    if (!res.ok) throw new Error(`Binance respondió ${res.status}`);
    return (await res.json()) as T;
}
