// @clarity-js/charts — types. The configuration follows Chart.js 4: the same names, the same shapes.

export type ChartType = 'line' | 'bar' | 'radar' | 'pie' | 'doughnut' | 'polarArea' | 'bubble' | 'scatter';
export type Scriptable<T, C = ScriptableContext> = T | ((ctx: C) => T);
export type Indexable<T> = T | T[];
export type Color = string;

export interface ScriptableContext {
  chart: ChartInstance; type: 'data' | 'dataset'; dataset: ChartDataset; datasetIndex: number; dataIndex: number; index: number;
  raw: unknown; parsed?: { x: number; y: number; r?: number }; active: boolean; mode?: string;
}
export interface Point { x: number | string | Date; y: number | null; r?: number }
export type PointStyle = 'circle' | 'cross' | 'crossRot' | 'dash' | 'line' | 'rect' | 'rectRounded' | 'rectRot' | 'star' | 'triangle' | false;
export type FillTarget = boolean | number | string | { value: number } | 'origin' | 'start' | 'end' | 'stack';

export interface ChartDataset {
  type?: ChartType; label?: string;
  data: Array<number | null | [number, number] | Point | Record<string, unknown>>;
  hidden?: boolean; order?: number; stack?: string; xAxisID?: string; yAxisID?: string; indexAxis?: 'x' | 'y';
  parsing?: false | { xAxisKey?: string; yAxisKey?: string; key?: string };
  backgroundColor?: Scriptable<Indexable<Color>>; borderColor?: Scriptable<Indexable<Color>>; borderWidth?: Scriptable<Indexable<number>>;
  hoverBackgroundColor?: Scriptable<Indexable<Color>>; hoverBorderColor?: Scriptable<Indexable<Color>>; hoverBorderWidth?: Scriptable<Indexable<number>>;
  // line, radar
  fill?: FillTarget | { target: FillTarget; above?: Color; below?: Color }; tension?: number; stepped?: boolean | 'before' | 'after' | 'middle';
  cubicInterpolationMode?: 'default' | 'monotone'; spanGaps?: boolean | number; showLine?: boolean; borderDash?: number[]; borderDashOffset?: number;
  borderCapStyle?: 'butt' | 'round' | 'square'; borderJoinStyle?: 'bevel' | 'round' | 'miter';
  segment?: { borderColor?: (ctx: SegmentContext) => Color | undefined; borderDash?: (ctx: SegmentContext) => number[] | undefined; borderWidth?: (ctx: SegmentContext) => number | undefined };
  pointRadius?: Scriptable<Indexable<number>>; pointHoverRadius?: Scriptable<Indexable<number>>; pointHitRadius?: Scriptable<Indexable<number>>; pointStyle?: Scriptable<Indexable<PointStyle>>;
  pointBackgroundColor?: Scriptable<Indexable<Color>>; pointBorderColor?: Scriptable<Indexable<Color>>; pointBorderWidth?: Scriptable<Indexable<number>>; pointRotation?: Scriptable<Indexable<number>>;
  pointHoverBackgroundColor?: Scriptable<Indexable<Color>>; pointHoverBorderColor?: Scriptable<Indexable<Color>>; pointHoverBorderWidth?: Scriptable<Indexable<number>>;
  // bar
  barPercentage?: number; categoryPercentage?: number; barThickness?: number | 'flex'; maxBarThickness?: number; minBarLength?: number; base?: number; grouped?: boolean;
  borderRadius?: Scriptable<Indexable<number | { topLeft?: number; topRight?: number; bottomLeft?: number; bottomRight?: number }>>; borderSkipped?: 'start' | 'end' | 'left' | 'right' | 'top' | 'bottom' | 'middle' | boolean;
  // pie, doughnut, polarArea
  cutout?: number | string; radius?: number | string; rotation?: number; circumference?: number; offset?: Scriptable<Indexable<number>>; hoverOffset?: number; spacing?: number; weight?: number;
  // bubble
  radiusScale?: never;
  [option: string]: unknown;
}
export interface SegmentContext { type: 'segment'; p0: ChartElement; p1: ChartElement; p0DataIndex: number; p1DataIndex: number; datasetIndex: number; chart: ChartInstance }
export interface ChartData { labels?: Array<string | number | Date | string[]>; datasets: ChartDataset[] }

export interface FontSpec { family?: string; size?: number; style?: 'normal' | 'italic'; weight?: string | number; lineHeight?: number }
export interface TickOptions { display?: boolean; color?: Scriptable<Color>; font?: FontSpec; padding?: number; stepSize?: number; count?: number; maxTicksLimit?: number; precision?: number; autoSkip?: boolean; maxRotation?: number; format?: Intl.NumberFormatOptions; callback?: (this: Axis, value: number, index: number, ticks: { value: number }[]) => string | string[] | number | null | undefined; showLabelBackdrop?: boolean; backdropColor?: Color }
export interface ScaleOptions {
  type?: 'category' | 'linear' | 'logarithmic' | 'time' | 'timeseries' | 'radialLinear'; axis?: 'x' | 'y' | 'r'; position?: 'left' | 'right' | 'top' | 'bottom';
  display?: boolean | 'auto'; min?: number | string; max?: number | string; suggestedMin?: number; suggestedMax?: number; beginAtZero?: boolean; grace?: number | string; reverse?: boolean;
  stacked?: boolean | 'single'; offset?: boolean; labels?: string[];
  grid?: { display?: boolean; color?: Scriptable<Color>; lineWidth?: Scriptable<number>; drawOnChartArea?: boolean; drawTicks?: boolean; tickLength?: number; offset?: boolean; circular?: boolean };
  border?: { display?: boolean; color?: Color; width?: number; dash?: number[] };
  ticks?: TickOptions; title?: { display?: boolean; text?: string; color?: Color; font?: FontSpec };
  time?: { unit?: 'millisecond' | 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'quarter' | 'year'; stepSize?: number; displayFormats?: Record<string, string>; tooltipFormat?: string };
  angleLines?: { display?: boolean; color?: Color; lineWidth?: number }; pointLabels?: { display?: boolean; color?: Color; font?: FontSpec }; startAngle?: number;
}
export interface TooltipItem { chart: ChartInstance; dataset: ChartDataset; datasetIndex: number; dataIndex: number; element: ChartElement; raw: unknown; parsed: { x: number; y: number; r?: number }; label: string; formattedValue: string }
export interface TooltipModel { opacity: number; x: number; y: number; title: string[]; body: { before: string[]; lines: string[]; after: string[] }[]; footer: string[]; labelColors: { backgroundColor: Color; borderColor: Color }[]; dataPoints: TooltipItem[] }
export interface LegendItem { text: string; fillStyle: Color; strokeStyle: Color; lineWidth: number; lineDash?: number[]; hidden: boolean; datasetIndex?: number; index?: number; pointStyle?: PointStyle }
export interface ChartEvent { type: 'mousemove' | 'mouseout' | 'click' | 'touchstart' | 'touchmove' | 'keyboard'; x: number; y: number; native: Event | null; chart: ChartInstance }
export interface ActiveElement { datasetIndex: number; index: number; element: ChartElement }
export type InteractionMode = 'point' | 'nearest' | 'index' | 'dataset' | 'x' | 'y';

export interface ChartOptions {
  renderer?: 'svg' | 'canvas'; responsive?: boolean; maintainAspectRatio?: boolean; aspectRatio?: number; resizeDelay?: number; devicePixelRatio?: number; locale?: string;
  indexAxis?: 'x' | 'y'; color?: Color; font?: FontSpec; layout?: { padding?: number | { left?: number; right?: number; top?: number; bottom?: number }; autoPadding?: boolean };
  animation?: false | { duration?: number; easing?: keyof typeof easing | ((t: number) => number); delay?: number | ((ctx: ScriptableContext) => number); loop?: boolean; animateRotate?: boolean; animateScale?: boolean; onProgress?: (e: { chart: ChartInstance; currentStep: number; numSteps: number; initial: boolean }) => void; onComplete?: (e: { chart: ChartInstance; initial: boolean }) => void };
  interaction?: { mode?: InteractionMode; intersect?: boolean; axis?: 'x' | 'y' | 'xy' | 'r'; includeInvisible?: boolean }; hover?: { mode?: InteractionMode; intersect?: boolean; axis?: 'x' | 'y' | 'xy' };
  events?: Array<'mousemove' | 'mouseout' | 'click' | 'touchstart' | 'touchmove'>;
  onClick?: (event: ChartEvent, elements: ActiveElement[], chart: ChartInstance) => void; onHover?: (event: ChartEvent, elements: ActiveElement[], chart: ChartInstance) => void; onResize?: (chart: ChartInstance, size: { width: number; height: number }) => void;
  scales?: Record<string, ScaleOptions>;
  elements?: { point?: Record<string, unknown>; line?: Record<string, unknown>; bar?: Record<string, unknown>; arc?: Record<string, unknown> };
  datasets?: Partial<Record<ChartType, Partial<ChartDataset>>>;
  parsing?: ChartDataset['parsing']; spanGaps?: boolean | number; clip?: false;
  plugins?: {
    title?: TitleOptions;
    subtitle?: TitleOptions;
    legend?: { display?: boolean; position?: 'top' | 'bottom' | 'left' | 'right'; align?: 'start' | 'center' | 'end'; reverse?: boolean; onClick?: (e: ChartEvent, item: LegendItem, legend: unknown) => void; onHover?: (e: ChartEvent, item: LegendItem, legend: unknown) => void; onLeave?: (e: ChartEvent, item: LegendItem, legend: unknown) => void; labels?: { boxWidth?: number; boxHeight?: number; padding?: number; usePointStyle?: boolean; pointStyle?: PointStyle; color?: Color; font?: FontSpec; filter?: (item: LegendItem, data: ChartData) => boolean; sort?: (a: LegendItem, b: LegendItem, data: ChartData) => number; generateLabels?: (chart: ChartInstance) => LegendItem[] }; title?: { display?: boolean; text?: string; color?: Color; font?: FontSpec; padding?: number } } | false;
    tooltip?: { enabled?: boolean; mode?: InteractionMode; intersect?: boolean; position?: 'average' | 'nearest'; external?: (ctx: { chart: ChartInstance; tooltip: TooltipModel }) => void; backgroundColor?: Color; titleColor?: Color; bodyColor?: Color; footerColor?: Color; displayColors?: boolean; padding?: number; cornerRadius?: number; boxWidth?: number; boxHeight?: number; usePointStyle?: boolean; filter?: (item: TooltipItem) => boolean; itemSort?: (a: TooltipItem, b: TooltipItem) => number; callbacks?: Partial<Record<'beforeTitle' | 'title' | 'afterTitle' | 'beforeBody' | 'afterBody' | 'beforeFooter' | 'footer' | 'afterFooter', (items: TooltipItem[]) => string | string[] | void> & Record<'beforeLabel' | 'label' | 'afterLabel', (item: TooltipItem) => string | string[] | void> & { labelColor: (item: TooltipItem) => { backgroundColor: Color; borderColor: Color } }> } | false;
    decimation?: { enabled?: boolean; algorithm?: 'lttb' | 'min-max'; samples?: number; threshold?: number };
    filler?: { propagate?: boolean };
    colors?: { enabled?: boolean; forceOverride?: boolean; palette?: Color[] };
    [plugin: string]: unknown;
  };
  [option: string]: unknown;
}
export interface TitleOptions { display?: boolean; text?: string | string[]; position?: 'top' | 'bottom' | 'left' | 'right'; align?: 'start' | 'center' | 'end'; color?: Color; font?: FontSpec; padding?: number | { top?: number; bottom?: number } }
export interface ChartConfiguration { type: ChartType; data: ChartData; options?: ChartOptions; plugins?: Plugin[] }

export interface ChartElement { kind: 'point' | 'bar' | 'arc'; datasetIndex: number; index: number; x: number; y: number; base?: number; width?: number; horizontal?: boolean; radius?: number; startAngle?: number; endAngle?: number; innerRadius?: number; outerRadius?: number; cx?: number; cy?: number; skip: boolean; raw: unknown; parsed: { index: number; value: number; low?: number; r?: number }; options: Record<string, unknown> }
export interface DatasetMeta { index: number; type: ChartType; dataset: ChartDataset; label: string; order: number; data: ChartElement[]; elements: ChartElement[]; hidden: boolean | null; iAxisID: string | null; vAxisID: string | null; indexAxis: 'x' | 'y' }
export interface ChartArea { left: number; top: number; right: number; bottom: number; width: number; height: number }

export interface Plugin {
  id: string; defaults?: Record<string, unknown>;
  install?(chart: ChartInstance, args: object, options: any): void; beforeInit?(chart: ChartInstance, args: object, options: any): void; afterInit?(chart: ChartInstance, args: object, options: any): void;
  beforeUpdate?(chart: ChartInstance, args: { mode?: string; cancelable: true }, options: any): boolean | void; afterUpdate?(chart: ChartInstance, args: { mode?: string }, options: any): void;
  beforeLayout?(chart: ChartInstance, args: object, options: any): void; afterLayout?(chart: ChartInstance, args: object, options: any): void;
  beforeDatasetsUpdate?(chart: ChartInstance, args: { mode?: string }, options: any): void; afterDatasetsUpdate?(chart: ChartInstance, args: { mode?: string }, options: any): void;
  beforeDatasetUpdate?(chart: ChartInstance, args: { meta: DatasetMeta; index: number; mode?: string }, options: any): void; afterDatasetUpdate?(chart: ChartInstance, args: { meta: DatasetMeta; index: number; mode?: string }, options: any): void;
  beforeDraw?(chart: ChartInstance, args: { cancelable: true }, options: any): boolean | void; afterDraw?(chart: ChartInstance, args: object, options: any): void;
  beforeDatasetsDraw?(chart: ChartInstance, args: { cancelable: true }, options: any): boolean | void; afterDatasetsDraw?(chart: ChartInstance, args: object, options: any): void;
  beforeDatasetDraw?(chart: ChartInstance, args: { meta: DatasetMeta; index: number; cancelable: true }, options: any): boolean | void; afterDatasetDraw?(chart: ChartInstance, args: { meta: DatasetMeta; index: number }, options: any): void;
  beforeEvent?(chart: ChartInstance, args: { event: ChartEvent; inChartArea: boolean; cancelable: true }, options: any): boolean | void; afterEvent?(chart: ChartInstance, args: { event: ChartEvent; changed?: boolean }, options: any): void;
  resize?(chart: ChartInstance, args: { size: { width: number; height: number } }, options: any): void;
  beforeDestroy?(chart: ChartInstance, args: object, options: any): void; afterDestroy?(chart: ChartInstance, args: object, options: any): void; uninstall?(chart: ChartInstance, args: object, options: any): void;
  [hook: string]: unknown;
}

/** What a drawing surface offers a plugin: the same calls on SVG, canvas and a string. */
export interface Painter {
  kind: 'svg' | 'canvas' | 'string'; ctx?: CanvasRenderingContext2D;
  layer(name: string): unknown; path(d: string, style?: PaintStyle): unknown; rect(x: number, y: number, w: number, h: number, style?: PaintStyle): unknown; circle(cx: number, cy: number, r: number, style?: PaintStyle): unknown;
  line(x1: number, y1: number, x2: number, y2: number, style?: PaintStyle): unknown; text(text: string, x: number, y: number, style?: PaintStyle & { font?: FontSpec; align?: 'left' | 'center' | 'right'; baseline?: 'top' | 'middle' | 'bottom' | 'alphabetic'; rotate?: number }): unknown;
  clipRect(x: number, y: number, w: number, h: number): string; clipPath(d: string): string; measure(text: string, font?: FontSpec): number;
}
export interface PaintStyle { fill?: Color | null; stroke?: Color | null; width?: number; dash?: number[]; opacity?: number; cap?: string; join?: string; radius?: number; clip?: string | null }

export declare class Axis {
  id: string; type: string; axis: 'x' | 'y' | 'r'; position: string; min: number; max: number; ticks: { value: number; label: string }[]; options: ScaleOptions;
  left: number; top: number; right: number; bottom: number; width: number; height: number; labels: unknown[];
  isHorizontal(): boolean; getPixelForValue(value: unknown, index?: number): number; getValueForPixel(pixel: number): number; getBasePixel(): number; getBaseValue(): number;
}
export declare class RadialAxis extends Axis { cx: number; cy: number; radius: number; getDistanceFromCenterForValue(v: number): number; getPointPosition(index: number, distance: number): { x: number; y: number; angle: number }; getPointPositionForValue(index: number, value: number): { x: number; y: number; angle: number } }

export interface ChartInstance {
  id: string; config: ChartConfiguration; data: ChartData; options: ChartOptions; resolved: ChartOptions; type: ChartType;
  canvas?: HTMLCanvasElement; svg?: SVGSVGElement; ctx: CanvasRenderingContext2D | null; container: HTMLElement; painter: Painter;
  width: number; height: number; chartArea: ChartArea; scales: Record<string, Axis>;
  tooltip?: { model?: TooltipModel; getActiveElements(): ActiveElement[]; setActiveElements(list: { datasetIndex: number; index: number }[], at?: { x: number; y: number }): void };
  legend?: { items: LegendItem[]; legendItems: LegendItem[] };
  update(mode?: 'none' | 'active' | 'resize' | 'reset' | 'show' | 'hide'): void; render(): void; draw(): void; stop(): this; reset(): void; resize(width?: number, height?: number): void; clear(): this; destroy(): void;
  toBase64Image(type?: string, quality?: number): string; toImage(type?: string, quality?: number, scale?: number): Promise<string>;
  getElementsAtEventForMode(e: Event | { x: number; y: number }, mode: InteractionMode, options?: { intersect?: boolean; axis?: 'x' | 'y' | 'xy'; includeInvisible?: boolean }, useFinal?: boolean): ActiveElement[];
  getActiveElements(): ActiveElement[]; setActiveElements(list: { datasetIndex: number; index: number }[]): void; isPointInArea(p: { x: number; y: number }): boolean;
  getDatasetMeta(index: number): DatasetMeta; getSortedVisibleDatasetMetas(): DatasetMeta[]; getVisibleDatasetCount(): number; isDatasetVisible(index: number): boolean; setDatasetVisibility(index: number, visible: boolean): void;
  toggleDataVisibility(index: number): void; getDataVisibility(index: number): boolean; hide(datasetIndex: number, dataIndex?: number): void; show(datasetIndex: number, dataIndex?: number): void;
  notify(hook: string, args?: object): boolean;
}

export interface ChartStatic {
  /** new Chart(el | canvas | id, config): a chart, as in Chart.js. */
  new (item: HTMLElement | HTMLCanvasElement | CanvasRenderingContext2D | string, config: ChartConfiguration): ChartInstance;
  /** <Chart type data options /> in markup. */
  (props: ChartProps): HTMLElement;
  defaults: ChartOptions & Record<string, any>; overrides: Record<string, ChartOptions>; instances: Record<string, ChartInstance>; version: string;
  register(...items: Array<Plugin | { id: string; controller: unknown } | { id: string; axis: typeof Axis }>): void; unregister(...items: unknown[]): void; getChart(key: HTMLElement | HTMLCanvasElement | string): ChartInstance | null;
}
type State<T> = T | (() => T);
export interface ChartProps { type?: State<ChartType>; data: State<ChartData>; options?: State<ChartOptions>; plugins?: State<Plugin[]>; height?: State<number | string>; width?: State<number | string>; renderer?: State<'svg' | 'canvas'>; updateMode?: State<'none' | 'active'>; onCreated?: (chart: ChartInstance) => void; ref?: unknown; class?: State<string> }
export declare const Chart: ChartStatic;
export declare function ChartView(props: ChartProps): HTMLElement;

interface ShortProps<Row = Record<string, unknown>> { data: State<Row[]>; title?: State<string>; height?: State<number | string>; colors?: State<Color[]>; labels?: State<Record<string, string>>; yFormat?: (v: number) => string; xFormat?: (v: unknown, i: number) => string; onSelect?: (row: Row, index: number) => void; options?: State<ChartOptions>; renderer?: State<'svg' | 'canvas'> }
export declare function LineChart<Row>(props: ShortProps<Row> & { x: string | ((row: Row) => unknown); y: State<string | string[]>; curve?: State<'linear' | 'smooth' | 'monotone' | 'step'>; area?: State<boolean>; stacked?: State<boolean>; dots?: State<boolean>; zero?: State<boolean> }): HTMLElement;
export declare function AreaChart<Row>(props: Parameters<typeof LineChart<Row>>[0]): HTMLElement;
export declare function BarChart<Row>(props: ShortProps<Row> & { x: string | ((row: Row) => unknown); y: State<string | string[]>; stacked?: State<boolean>; horizontal?: State<boolean> }): HTMLElement;
export declare function ScatterChart<Row>(props: ShortProps<Row> & { x: string; y: State<string | string[]>; size?: State<string> }): HTMLElement;
export declare function PieChart<Row>(props: ShortProps<Row> & { label: string; value: string; donut?: State<number>; half?: State<boolean> }): HTMLElement;
export declare function Histogram(props: { values: State<number[]>; bins?: State<number>; label?: State<string>; title?: State<string>; height?: State<number | string>; options?: State<ChartOptions> }): HTMLElement;
export declare function Sparkline(props: { values: State<number[]>; width?: State<number>; height?: State<number>; color?: State<Color>; options?: State<ChartOptions> }): HTMLElement;

export declare const defaults: ChartOptions & Record<string, any>;
export declare const easing: Record<'linear' | 'easeInQuad' | 'easeOutQuad' | 'easeInOutQuad' | 'easeInCubic' | 'easeOutCubic' | 'easeInOutCubic' | 'easeInQuart' | 'easeOutQuart' | 'easeInOutQuart' | 'easeInQuint' | 'easeOutQuint' | 'easeInOutQuint' | 'easeInSine' | 'easeOutSine' | 'easeInOutSine' | 'easeInExpo' | 'easeOutExpo' | 'easeInOutExpo' | 'easeInCirc' | 'easeOutCirc' | 'easeInOutCirc' | 'easeInBack' | 'easeOutBack' | 'easeInOutBack' | 'easeInElastic' | 'easeOutElastic' | 'easeInOutElastic' | 'easeInBounce' | 'easeOutBounce' | 'easeInOutBounce', (t: number) => number>;
export declare const VERSION: string;
export declare const registerables: never[];
export declare function merge<T extends object>(...objects: Partial<T>[]): T;
/** A chart drawn as an SVG string with no page (a server, an e-mail, a file). */
export declare function renderToSVG(config: ChartConfiguration, size?: { width?: number; height?: number }): string;
/** The sentence a screen reader is given for a chart. */
export declare function describe(chart: ChartInstance, title?: string): string;
export declare const BUILT_IN_PLUGINS: Plugin[];
export declare const Title: Plugin, SubTitle: Plugin, Legend: Plugin, Tooltip: Plugin, Filler: Plugin, Decimation: Plugin, Colors: Plugin;
export declare const PALETTE: Color[];
export declare function generateLabels(chart: ChartInstance): LegendItem[];
export declare function lttb<P extends { index: number; value: number }>(points: P[], samples: number): P[];
export declare function minMax<P extends { index: number; value: number }>(points: P[], width: number, x0: number, x1: number): P[];
export declare function svgPainter(svg: SVGSVGElement): Painter;
export declare function canvasPainter(canvas: HTMLCanvasElement, options?: { pixelRatio?: number }): Painter;
export declare function stringPainter(): Painter & { toString(label?: string): string };
export declare function measureText(text: string, font?: FontSpec): number;
export declare function formatTime(ms: number, pattern?: string): string;
export declare function formatNumber(v: number, options?: { compact?: boolean; decimals?: number; step?: number; locale?: string; prefix?: string; suffix?: string }): string;
export declare function formatDate(ms: number, unit?: string): string;
export declare function formatFull(ms: number): string;
export declare const CONTROLLERS: Record<string, unknown>;
export declare function pathThrough(points: { x: number; y: number }[], options?: { tension?: number; stepped?: boolean | string; cubicInterpolationMode?: string; closed?: boolean }): string;
export declare function pointShape(style: PointStyle | string, x: number, y: number, r: number, rotation?: number): string;
export declare function barPath(x: number, y: number, w: number, h: number, radius?: number | Record<string, number>): string;
export declare function linear(domain?: [number, number], range?: [number, number]): ((v: number) => number) & { ticks(count?: number): number[]; nice(count?: number): any; invert(p: number): number };
export declare function log(domain?: [number, number], range?: [number, number]): ((v: number) => number) & { ticks(): number[]; invert(p: number): number };
export declare function band(domain?: unknown[], range?: [number, number], options?: { padding?: number; outer?: number }): ((v: unknown) => number) & { bandwidth: number; step: number; center(v: unknown): number };
export declare function time(domain?: [unknown, unknown], range?: [number, number]): ((v: unknown) => number) & { ticks(count?: number): number[]; unit?: string };
export declare function niceStep(span: number, count?: number): number;
export declare function linePath(points: [number, number][], curve?: 'linear' | 'monotone' | 'step'): string;
export declare function areaPath(points: [number, number][], base: number | number[], curve?: 'linear' | 'monotone' | 'step'): string;
export declare function arcPath(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string;
export declare function stack(rows: Record<string, unknown>[], keys: string[], value?: (row: any, key: string) => number): [number, number][][];
export declare function extent(values: number[]): [number, number];
export declare function bins(values: number[], count?: number): { x0: number; x1: number; count: number }[];
export declare function decimate(points: [number, number][], width: number, x0?: number, x1?: number): [number, number][];
