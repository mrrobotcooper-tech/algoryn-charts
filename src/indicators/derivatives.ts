// Optional Binance perpetual studies. None of them is added on startup: each one is a
// normal indicator (picker, legend, eye, settings, remove) and leaves with the chart
// when the user deletes it.
//
// Liquidations are the public force-order stream. Binance publishes no history for
// USD-M liquidations, so the heatmap only shows orders that arrive while it is on the
// chart. Open interest and funding do have public history.
import type { InputSchema, NativeIndicator, NativeIndicatorContext, OHLCV, SeriesPoint } from '@luxalgo/vela';
import { registerNativeIndicator } from '@luxalgo/vela/plugin';
import { defineHeatmap, timeframeToMs, type HeatmapColumn } from '@luxalgo/vela/plugin';
import { binanceJson, binancePerp, type TimedValue } from '../market/perp';

const LIQ = 'algoryn.liquidations';
const OI = 'algoryn.open-interest';
const FUNDING = 'algoryn.funding';

type Side = 'long' | 'short';

interface Print {
    time: number;
    price: number;
    notional: number;
    side: Side;
}

const OI_PERIOD: Record<string, string> = {
    '1': '5m', '3': '5m', '5': '5m', '15': '15m', '30': '30m', '60': '1h', '120': '2h', '240': '4h',
    '360': '6h', '480': '6h', '720': '12h', D: '1d', '1D': '1d', '3D': '1d', W: '1d', '1W': '1d', M: '1d',
};

function niceStep(price: number, pct: number): number {
    const raw = Math.abs(price) * (pct / 100);
    if (!Number.isFinite(raw) || raw <= 0) return 1;
    const pow = 10 ** Math.floor(Math.log10(raw));
    const n = raw / pow;
    const nice = n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10;
    return nice * pow;
}

function held(bars: readonly OHLCV[], samples: readonly TimedValue[]): SeriesPoint[] {
    let i = 0;
    let last: number | null = null;
    return bars.map((bar) => {
        while (i < samples.length && samples[i]!.time <= bar.time) last = samples[i++]!.value;
        return { time: bar.time, value: last };
    });
}

function readPoints(batch: Record<string, string>[], read: (row: Record<string, string>) => TimedValue | null): TimedValue[] {
    return batch.map(read).filter((p): p is TimedValue => p !== null && Number.isFinite(p.time) && Number.isFinite(p.value));
}

function mergeSamples(base: readonly TimedValue[], extra: readonly TimedValue[]): TimedValue[] {
    const byTime = new Map<number, number>();
    for (const p of base) byTime.set(p.time, p.value);
    for (const p of extra) byTime.set(p.time, p.value);
    return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));
}

/** Walk a paged Binance history back to `from`. Later refreshes only ask for rows since the newest sample. */
async function history(path: string, from: number, have: readonly TimedValue[], read: (row: Record<string, string>) => TimedValue | null): Promise<TimedValue[]> {
    if (have.length) {
        const since = have[have.length - 1]!.time;
        const batch = await binanceJson<Record<string, string>[]>(`${path}&startTime=${since}&limit=30`);
        return mergeSamples(have, readPoints(batch, read));
    }
    const out: TimedValue[] = [];
    let end = Date.now();
    for (let n = 0; n < 8 && end > from; n++) {
        const batch = await binanceJson<Record<string, string>[]>(`${path}&endTime=${end}&limit=500`);
        const points = readPoints(batch, read);
        if (!points.length) break;
        out.push(...points);
        const oldest = Math.min(...points.map((p) => p.time));
        if (oldest >= end) break;
        end = oldest - 1;
        if (oldest <= from) break;
    }
    return mergeSamples([], out);
}

function seriesStudy(options: {
    type: string;
    title: string;
    shortTitle: string;
    color: string;
    kind: 'line' | 'histogram';
    load(perp: string, timeframe: string, from: number, have: readonly TimedValue[]): Promise<TimedValue[]>;
    paint(value: number): string;
}): void {
    registerNativeIndicator({
        type: options.type,
        title: options.title,
        shortTitle: options.shortTitle,
        paneHint: 'new',
        overlay: false,
        isSupported: (symbol) => binancePerp(symbol) !== null,
        inputsSchema: () => [],
        defaultInputs: () => ({}),
        create(): NativeIndicator {
            let ctx: NativeIndicatorContext | null = null;
            let samples: TimedValue[] = [];
            let timer = 0;
            let dead = false;

            const draw = (): void => {
                if (!ctx) return;
                const bars = ctx.bars();
                ctx.emit({
                    series: [
                        {
                            id: options.type,
                            title: options.shortTitle,
                            paneId: ctx.id,
                            kind: options.kind,
                            points: held(bars, samples).map((p) => (p.value === null ? p : { ...p, color: options.paint(p.value) })),
                            style: { color: options.color, width: 2, lineStyle: 'solid', base: 0 },
                        },
                    ],
                });
            };

            const pull = async (): Promise<void> => {
                if (!ctx || dead) return;
                const perp = binancePerp(ctx.symbol);
                const bars = ctx.bars();
                if (!perp || !bars.length) return;
                ctx.setStatus('loading');
                try {
                    samples = await options.load(perp, ctx.timeframe, bars[0]!.time, samples);
                    if (dead) return;
                    ctx.setStatus(ctx.live ? 'live' : 'idle');
                    draw();
                } catch (err) {
                    if (dead) return;
                    ctx.setStatus('idle');
                    ctx.emit({ title: `${options.shortTitle} · sin datos`, series: [] });
                    console.warn(`[Algoryn] ${options.shortTitle}:`, err);
                }
            };

            return {
                start(next) {
                    ctx = next;
                    dead = false;
                    void pull();
                    if (next.live) timer = window.setInterval(() => void pull(), 60_000);
                },
                onBars: draw,
                onViewport() {},
                setInputs() {},
                suspend() {
                    window.clearInterval(timer);
                    timer = 0;
                },
                resume() {
                    void pull();
                    if (ctx?.live) timer = window.setInterval(() => void pull(), 60_000);
                },
                stop() {
                    dead = true;
                    window.clearInterval(timer);
                    ctx = null;
                    samples = [];
                },
            };
        },
    });
}

function registerLiquidations(): () => void {
    return defineHeatmap({
        type: LIQ,
        title: 'Liquidaciones del perpetuo',
        shortTitle: 'Liquidaciones',
        pane: 'price',
        placement: 'behind',
        catalog: true,
        isSupported: (symbol) => binancePerp(symbol) !== null,
        inputs: [
            {
                key: 'side',
                title: 'Qué mostrar',
                type: 'string',
                defval: 'Ambos',
                options: ['Ambos', 'Longs liquidados', 'Shorts liquidados'],
                tooltip: 'Una venta forzada liquida un long; una compra forzada liquida un short. Solo llegan órdenes mientras este indicador está en el gráfico: Binance no publica el historial.',
            },
            {
                key: 'rowPct',
                title: 'Altura de cada fila (% del precio)',
                type: 'float',
                defval: 0.15,
                min: 0.05,
                max: 1,
                step: 0.05,
                tooltip: 'Filas más altas agrupan más liquidaciones y dejan el gráfico más limpio.',
            },
        ] satisfies InputSchema[],
        grid: { bucket: 'sum', aggregate: 'max', maxColumns: 2000 },
        view: {
            mark: 'dots',
            opacity: 0.9,
            scale: { palette: 'fire', transform: 'sqrt' },
            hover: 'readout',
            colorbar: { position: 'bottom-right', title: 'USD' },
            format: (value) => new Intl.NumberFormat('es', { notation: 'compact', maximumFractionDigits: 1 }).format(value),
        },
        source(ctx) {
            const perp = binancePerp(ctx.symbol);
            const prints: Print[] = [];
            let ws: WebSocket | null = null;
            let closed = false;
            let retry = 0;
            let step = 0;
            let queued = false;

            const wanted = (): Side | null => {
                const side = String(ctx.inputs.side ?? 'Ambos');
                if (side.startsWith('Long')) return 'long';
                if (side.startsWith('Short')) return 'short';
                return null;
            };

            const paint = (): void => {
                queued = false;
                if (closed) return;
                const bars = ctx.bars();
                const price = bars[bars.length - 1]?.close;
                if (!price) return;
                const pct = Number(ctx.inputs.rowPct ?? 0.15);
                const next = niceStep(price, pct);
                if (next !== step) {
                    step = next;
                    ctx.grid.setRows({ step, origin: 0 });
                }
                const tf = timeframeToMs(ctx.timeframe) || 60_000;
                const side = wanted();
                const cols: HeatmapColumn[] = [];
                for (let i = 0; i < bars.length; i++) {
                    const start = bars[i]!.time;
                    const end = bars[i + 1]?.time ?? start + tf;
                    const bucket = new Map<number, number>();
                    for (const print of prints) {
                        if (print.time < start || print.time >= end) continue;
                        if (side && print.side !== side) continue;
                        const row = Math.floor(print.price / step) * step;
                        bucket.set(row, (bucket.get(row) ?? 0) + print.notional);
                    }
                    if (!bucket.size) continue;
                    cols.push({ time: start, end, prices: [...bucket.keys()], sizes: [...bucket.values()] });
                }
                ctx.grid.set(cols);
            };

            const schedule = (): void => {
                if (queued || closed) return;
                queued = true;
                requestAnimationFrame(paint);
            };

            const listen = (): void => {
                if (closed || !perp) return;
                const sock = new WebSocket(`wss://fstream.binance.com/market/ws/${perp.toLowerCase()}@forceOrder`);
                ws = sock;
                sock.onopen = () => ctx.setStatus('live');
                sock.onmessage = (ev) => {
                    if (closed || ws !== sock) return;
                    let frame: { o?: { S?: string; ap?: string; p?: string; z?: string; q?: string; T?: number } };
                    try {
                        frame = JSON.parse(String(ev.data)) as typeof frame;
                    } catch {
                        return;
                    }
                    const order = frame.o;
                    if (!order) return;
                    const qty = Number(order.z ?? order.q);
                    const px = Number(order.ap ?? order.p);
                    if (!Number.isFinite(qty) || !Number.isFinite(px) || qty <= 0 || px <= 0) return;
                    prints.push({ time: Number(order.T) || Date.now(), price: px, notional: qty * px, side: order.S === 'SELL' ? 'long' : 'short' });
                    if (prints.length > 8000) prints.splice(0, prints.length - 8000);
                    schedule();
                };
                sock.onclose = () => {
                    if (closed || ws !== sock) return;
                    ws = null;
                    ctx.setStatus('loading');
                    retry = window.setTimeout(listen, 2000);
                };
                sock.onerror = () => sock.close();
            };

            if (!perp) {
                ctx.setStatus('idle');
            } else {
                ctx.setStatus('loading');
                listen();
            }
            schedule();
            return {
                onBars: schedule,
                onInputs: schedule,
                suspend() {
                    window.clearTimeout(retry);
                    ws?.close();
                    ws = null;
                },
                resume() {
                    if (!ws && !closed) listen();
                },
                stop() {
                    closed = true;
                    window.clearTimeout(retry);
                    ws?.close();
                    ws = null;
                    prints.length = 0;
                    ctx.grid.clear();
                },
            };
        },
    });
}

let registered = false;

/** Register the three studies. Safe to call once, before the workspace is built. */
export function registerDerivativeStudies(): void {
    if (registered) return;
    registered = true;
    registerLiquidations();
    seriesStudy({
        type: OI,
        title: 'Interés abierto del perpetuo (millones USD)',
        shortTitle: 'Interés abierto (M USD)',
        color: '#14D6E4',
        kind: 'line',
        paint: () => '#14D6E4',
        load: (perp, timeframe, from, have) =>
            history(`/futures/data/openInterestHist?symbol=${perp}&period=${OI_PERIOD[timeframe] ?? '1h'}`, from, have, (row) => ({
                time: Number(row.timestamp),
                value: Number(row.sumOpenInterestValue) / 1e6,
            })),
    });
    seriesStudy({
        type: FUNDING,
        title: 'Tasa de financiación del perpetuo (puntos básicos)',
        shortTitle: 'Financiación (pb)',
        color: '#F5C16C',
        kind: 'histogram',
        paint: (value) => (value >= 0 ? '#FF5C73' : '#1ED4A4'),
        load: (perp, _timeframe, from, have) =>
            history(`/fapi/v1/fundingRate?symbol=${perp}`, from, have, (row) => ({
                time: Number(row.fundingTime),
                value: Number(row.fundingRate) * 10_000,
            })),
    });
}
