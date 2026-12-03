// @clarity-js/charts — types. The configuration follows Chart.js 4: the same names, the same shapes;
// the types and options Highcharts and ApexCharts add are written the same way.

export type ChartJsType = 'line' | 'bar' | 'radar' | 'pie' | 'doughnut' | 'polarArea' | 'bubble' | 'scatter';
/** The types beyond Chart.js's eight, under the names Highcharts and ApexCharts give them. */
export type MoreType =
  | 'areaRange' | 'arearange' | 'rangeArea' | 'areasplinerange' | 'boxplot' | 'boxPlot' | 'violin'
  | 'candlestick' | 'hollowcandlestick' | 'hollowCandlestick' | 'heikinashi' | 'ohlc' | 'hlc'
  | 'heatmap' | 'matrix' | 'treemap' | 'sunburst' | 'funnel' | 'pyramid' | 'waterfall' | 'timeline' | 'xrange' | 'rangeBar'
  | 'errorBar' | 'errorbar' | 'dumbbell' | 'lollipop' | 'bullet' | 'gauge' | 'solidgauge' | 'radialBar' | 'sankey' | 'wordcloud' | 'item' | 'parliament' | 'streamgraph'
  | 'sma' | 'ema' | 'wma' | 'momentum' | 'rsi' | 'bollinger' | 'bb' | 'macd'
  | 'map' | 'choropleth' | 'mapbubble' | 'mappoint'
  | 'column3d' | 'bar3d' | 'pie3d' | 'doughnut3d' | 'scatter3d' | 'surface'
  | 'network' | 'networkgraph' | 'organization' | 'treegraph' | 'venn' | 'parallel' | 'parallelCoordinates' | 'gantt';
export type ChartType = ChartJsType | MoreType;
export type Scriptable<T, C = ScriptableContext> = T | ((ctx: C) => T);
export type Indexable<T> = T | T[];
/** A gradient or a pattern, wherever a colour goes: the native form, Highcharts's, or a pattern's name. */
export type Paint =
  | { type?: 'linear'; angle?: number; from?: 'left' | 'right' | 'top' | 'bottom'; stops?: [number, string][]; colors?: string[] }
  | { type: 'radial'; cx?: number; cy?: number; r?: number; stops: [number, string][] }
  | { linearGradient: { x1: number; y1: number; x2: number; y2: number } | [number, number, number, number]; stops: [number, string][] }
  | { radialGradient: { cx: number; cy: number; r: number }; stops: [number, string][] }
  | { pattern: 'diagonal' | 'diagonalBack' | 'dots' | 'cross' | 'horizontal' | 'vertical' | 'grid' | 'zigzag' | { path: string; color?: string; width?: number; height?: number; backgroundColor?: string }; color?: string; background?: string; size?: number };
export type Color = string | Paint;

export interface ScriptableContext {
  chart: ChartInstance; type: 'data' | 'dataset'; dataset: ChartDataset; datasetIndex: number; dataIndex: number; index: number;
  raw: unknown; parsed?: { x: number; y: number; r?: number }; active: boolean; mode?: string;
}
export interface Point { x: number | string | Date; y: number | null; r?: number }
export type PointStyle = 'circle' | 'cross' | 'crossRot' | 'dash' | 'line' | 'rect' | 'rectRounded' | 'rectRot' | 'star' | 'triangle' | false;
export type FillTarget = boolean | number | string | { value: number } | 'origin' | 'start' | 'end' | 'stack';

export interface ChartDataset {
  type?: ChartType; label?: string;
  data: Array<number | null | [number, number] | Point | Record<string, unknown> | Array<string | number | null>>;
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
  // the types beyond Chart.js (each reads the options it knows; see the README)
  /** Indicators: the dataset (index, id or label) they read; and their periods. */
  linkedTo?: number | string; period?: number; params?: { period?: number; standardDeviation?: number; shortPeriod?: number; longPeriod?: number; signalPeriod?: number };
  /** Candles: colours up, down and unchanged; hollow candles; Heikin-Ashi. */
  upColor?: Color; downColor?: Color; unchangedColor?: Color; hollow?: boolean; heikinAshi?: boolean;
  /** Box plots: an array of five is a summary; whiskers at coef × IQR; the mean and outliers. */
  summary?: boolean; coef?: number; meanRadius?: number; outlierRadius?: number;
  /** Waterfall: colours for a rise, a fall and a sum; the dashed lines between. */
  sumColor?: Color; showConnector?: boolean; connector?: { color?: Color; width?: number; dash?: number[] };
  /** Bullet: a target for each value, and the ranges behind. */
  targets?: number[]; ranges?: Array<number | { from?: number; to: number; color?: Color }>;
  /** Gauges and radial bars. */
  min?: number; max?: number; startAngle?: number; endAngle?: number; bands?: { from?: number; to?: number; color?: Color; thickness?: string | number }[]; stops?: [number, string][]; unit?: string; 
  /** Treemap and sunburst rows: { id, parent, name, value, color }; labels inside. */
  labels?: { display?: boolean; color?: Color | 'auto'; font?: FontSpec; formatter?: (value: number, ctx: object) => string | string[]; value?: boolean } | Record<string, string>;
  /** Maps: the map (`@clarity-js/charts/maps/world`, `/maps/turkey`, or GeoJSON); the feature property values join by; regions with no value; the sea of a globe; a projection; where a globe faces; bubble sizes. */
  map?: import('./maps/index.js').MapData | { type: 'FeatureCollection'; features: unknown[] }; joinBy?: string; nullColor?: Color; oceanColor?: Color;
  projection?: 'equalEarth' | 'naturalEarth' | 'mercator' | 'equirectangular' | 'orthographic'; rotate?: [number, number]; minSize?: number; maxSize?: number;
  /** 3D: a surface's lines. */
  wireframe?: boolean;
  /** Networks and trees: nodes { id, name, title, color, radius, group }; how long the layout runs; node size; a tree across. */
  nodes?: { id: string; name?: string; title?: string; color?: Color; radius?: number; group?: string | number }[]; iterations?: number; nodeRadius?: number; nodeWidth?: number; nodeHeight?: number; inverted?: boolean;
  /** Gantt: the arrows' colour, or false for none. */
  dependencies?: boolean; dependencyColor?: Color;
  /** Drilldown: the id of each point's series in options.drilldown.series. */
  drilldown?: Array<string | null>;
  /** Data labels for this dataset only. */
  datalabels?: DataLabelsOptions;
  /** Data grouping for this dataset only. */
  dataGrouping?: { enabled?: boolean; groupPixelWidth?: number; approximation?: 'average' | 'sum' | 'open' | 'high' | 'low' | 'close' | 'ohlc'; forced?: boolean };
  /** Keep no more than this many points when addPoint() adds one. */
  maxPoints?: number;
  [option: string]: unknown;
}
export interface SegmentContext { type: 'segment'; p0: ChartElement; p1: ChartElement; p0DataIndex: number; p1DataIndex: number; datasetIndex: number; chart: ChartInstance }
export interface ChartData { labels?: Array<string | number | Date | string[]>; datasets: ChartDataset[] }

export interface FontSpec { family?: string; size?: number; style?: 'normal' | 'italic'; weight?: string | number; lineHeight?: number }
export interface TickOptions { display?: boolean; color?: Scriptable<Color>; font?: FontSpec; padding?: number; stepSize?: number; count?: number; maxTicksLimit?: number; precision?: number; autoSkip?: boolean; maxRotation?: number; format?: Intl.NumberFormatOptions; callback?: (this: Axis, value: number, index: number, ticks: { value: number }[]) => string | string[] | number | null | undefined; showLabelBackdrop?: boolean; backdropColor?: Color }
export interface ScaleOptions {
  type?: 'category' | 'linear' | 'logarithmic' | 'time' | 'timeseries' | 'radialLinear'; axis?: 'x' | 'y' | 'r'; position?: 'left' | 'right' | 'top' | 'bottom';
  display?: boolean | 'auto'; min?: number | string; max?: number | string; suggestedMin?: number; suggestedMax?: number; beginAtZero?: boolean; grace?: number | string; reverse?: boolean;
  stacked?: boolean | 'single' | 'percent' | '100%' | 'expand' | 'stream'; offset?: boolean; labels?: string[];
  /** Axes with the same stack share their side, each stackWeight of its height (prices above volume). */
  stack?: string; stackWeight?: number; stackGap?: number;
  /** Highcharts's plot bands and lines, on this axis. */
  plotBands?: { from: number | string; to: number | string; color?: Color; label?: { text: string; align?: 'left' | 'center' | 'right' } }[];
  plotLines?: { value: number | string; color?: Color; width?: number; dashStyle?: string; dash?: number[]; label?: { text: string; align?: 'left' | 'center' | 'right' } }[];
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

export interface Axis3D { min?: number; max?: number; title?: string }
export interface ChartOptions {
  renderer?: 'svg' | 'canvas'; maintainAspectRatio?: boolean; aspectRatio?: number; resizeDelay?: number; devicePixelRatio?: number; locale?: string;
  indexAxis?: 'x' | 'y'; color?: Color; font?: FontSpec; layout?: { padding?: number | { left?: number; right?: number; top?: number; bottom?: number }; autoPadding?: boolean };
  animation?: false | { duration?: number; easing?: keyof typeof easing | ((t: number) => number); delay?: number | ((ctx: ScriptableContext) => number); loop?: boolean; animateRotate?: boolean; animateScale?: boolean; onProgress?: (e: { chart: ChartInstance; currentStep: number; numSteps: number; initial: boolean }) => void; onComplete?: (e: { chart: ChartInstance; initial: boolean }) => void };
  interaction?: { mode?: InteractionMode; intersect?: boolean; axis?: 'x' | 'y' | 'xy' | 'r'; includeInvisible?: boolean }; hover?: { mode?: InteractionMode; intersect?: boolean; axis?: 'x' | 'y' | 'xy' };
  events?: Array<'mousemove' | 'mouseout' | 'click' | 'touchstart' | 'touchmove'>;
  onClick?: (event: ChartEvent, elements: ActiveElement[], chart: ChartInstance) => void; onHover?: (event: ChartEvent, elements: ActiveElement[], chart: ChartInstance) => void; onResize?: (chart: ChartInstance, size: { width: number; height: number }) => void;
  scales?: Record<string, ScaleOptions>;
  /** 'light' (the default), 'dark', 'auto', a theme registered with Chart.registerTheme, or the colours themselves. */
  theme?: string | ThemeSpec;
  /** The chart's background (a theme may set one). */
  background?: Color;
  chartArea?: { backgroundColor?: Color };
  /** The line alone: no axes, legend or title (ApexCharts's sparkline). */
  sparkline?: boolean | { enabled: boolean };
  /** 3D: the angles a chart is seen from, its depth and how far the eye is (a drag changes alpha and beta); a cube's axes. */
  chart3d?: { alpha?: number; beta?: number; depth?: number; viewDistance?: number; axes?: { x?: Axis3D; y?: Axis3D; z?: Axis3D } };
  /** Parallel coordinates: an axis's range or direction, by index or by label. */
  parallelAxes?: Array<{ min?: number; max?: number; reversed?: boolean }> | Record<string, { min?: number; max?: number; reversed?: boolean }>;
  /** Charts in the same group hover and zoom together. */
  group?: string;
  /** A name another chart's brush can target. */
  id?: string;
  /** Rules for other sizes: Highcharts's { rules } or ApexCharts's [{ breakpoint, options }]. */
  responsive?: boolean | { rules: { condition: { maxWidth?: number; minWidth?: number; maxHeight?: number; minHeight?: number; callback?: (size: { width: number; height: number }) => boolean }; chartOptions: ChartOptions }[] } | { breakpoint: number; options: ChartOptions }[];
  /** The series a point with a drilldown opens. */
  drilldown?: { series: { id: string; name?: string; type?: ChartType; data: Array<number | [string, number] | { name: string; y: number; drilldown?: string }>; labels?: string[]; datasets?: ChartDataset[] }[] };
  /** The colours of a heatmap (and a treemap coloured by value): stops, min and max colours, or classes. */
  colorAxis?: { min?: number; max?: number; stops?: [number, string][]; minColor?: string; maxColor?: string; dataClasses?: { from?: number; to?: number; color?: string; name?: string }[]; type?: 'linear' | 'logarithmic'; reversed?: boolean; nullColor?: string; legend?: { display?: boolean; position?: 'top' | 'bottom' | 'left' | 'right'; thickness?: number } };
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
    annotation?: { annotations: Record<string, Annotation> | Annotation[]; drawTime?: DrawTime };
    datalabels?: DataLabelsOptions;
    zoom?: { zoom?: { wheel?: { enabled?: boolean; speed?: number; modifierKey?: ModifierKey }; drag?: { enabled?: boolean; backgroundColor?: Color; borderColor?: Color; borderWidth?: number; threshold?: number; modifierKey?: ModifierKey }; pinch?: { enabled?: boolean }; mode?: 'x' | 'y' | 'xy'; onZoom?: (ctx: { chart: ChartInstance }) => void; onZoomComplete?: (ctx: { chart: ChartInstance }) => void }; pan?: { enabled?: boolean; mode?: 'x' | 'y' | 'xy'; modifierKey?: ModifierKey; threshold?: number; onPan?: (ctx: { chart: ChartInstance }) => void; onPanComplete?: (ctx: { chart: ChartInstance }) => void }; limits?: Record<string, { min?: number | 'original'; max?: number | 'original'; minRange?: number }>; sync?: boolean };
    measure?: { enabled?: boolean; modifierKey?: ModifierKey; color?: Color };
    crosshair?: { enabled?: boolean; mode?: 'x' | 'y' | 'xy'; snap?: boolean; color?: Color; width?: number; dash?: number[]; labels?: boolean; group?: string };
    navigator?: { enabled?: boolean; height?: number; margin?: number; datasetIndex?: number };
    rangeSelector?: { enabled?: boolean; buttons?: { type: 'millisecond' | 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'ytd' | 'year' | 'all'; count?: number; text: string }[]; selected?: number; position?: 'top' | 'bottom'; align?: 'left' | 'right' };
    brush?: { enabled?: boolean; target: string | ChartInstance; selection?: { min: number | string; max: number | string } };
    toolbar?: { display?: boolean; buttons?: Array<'zoomIn' | 'zoomOut' | 'pan' | 'reset' | 'download'>; download?: Array<'png' | 'jpeg' | 'svg' | 'csv'>; filename?: string };
    dataGrouping?: { enabled?: boolean; groupPixelWidth?: number; approximation?: 'average' | 'sum' | 'open' | 'high' | 'low' | 'close' | 'ohlc'; forced?: boolean };
    [plugin: string]: unknown;
  };
  [option: string]: unknown;
}
export type ModifierKey = 'shift' | 'alt' | 'ctrl' | 'meta' | null;
export type DrawTime = 'beforeDraw' | 'beforeDatasetsDraw' | 'afterDatasetsDraw' | 'afterDraw';
export interface AnnotationLabel { display?: boolean; content?: string | string[]; position?: 'start' | 'center' | 'end'; color?: Color; backgroundColor?: Color | null; font?: FontSpec; padding?: number; borderRadius?: number; xAdjust?: number; yAdjust?: number }
export interface Annotation {
  type: 'line' | 'box' | 'ellipse' | 'point' | 'label' | 'polygon'; drawTime?: DrawTime; display?: boolean | ((ctx: { chart: ChartInstance }) => boolean);
  scaleID?: string; value?: number | string; endValue?: number | string; xScaleID?: string; yScaleID?: string;
  xMin?: number | string; xMax?: number | string; yMin?: number | string; yMax?: number | string; xValue?: number | string; yValue?: number | string;
  borderColor?: Color; borderWidth?: number; borderDash?: number[]; backgroundColor?: Color; borderRadius?: number; radius?: number; sides?: number; rotation?: number;
  content?: string | string[]; color?: Color; font?: FontSpec; label?: AnnotationLabel; click?: (ctx: { chart: ChartInstance; element: Annotation }, event: ChartEvent) => void;
}
export interface DataLabelsContext { chart: ChartInstance; dataset: ChartDataset; datasetIndex: number; dataIndex: number; active: boolean; percent?: number; raw: unknown; parsed: unknown }
export interface DataLabelsOptions {
  display?: boolean | 'auto' | ((ctx: DataLabelsContext) => boolean | 'auto'); formatter?: (value: number, ctx: DataLabelsContext) => string | string[] | null;
  anchor?: 'start' | 'center' | 'end'; align?: 'start' | 'center' | 'end' | 'top' | 'bottom' | 'left' | 'right' | number; offset?: number; clamp?: boolean;
  color?: Color | 'auto'; backgroundColor?: Color | null; font?: FontSpec; padding?: number; borderRadius?: number; opacity?: number; percent?: boolean;
}
export interface ThemeSpec { mode?: 'light' | 'dark' | 'auto'; extends?: string; palette?: string | string[]; monochrome?: { enabled: boolean; color?: string }; text?: string; ink?: string; grid?: string; axis?: string; bg?: string; background?: string | null; tooltip?: { backgroundColor?: string; color?: string }; font?: FontSpec }
export interface TitleOptions { display?: boolean; text?: string | string[]; position?: 'top' | 'bottom' | 'left' | 'right'; align?: 'start' | 'center' | 'end'; color?: Color; font?: FontSpec; padding?: number | { top?: number; bottom?: number } }
export interface ChartConfiguration { type: ChartType; data: ChartData; options?: ChartOptions; plugins?: Plugin[] }

export interface ChartElement { kind: 'point' | 'bar' | 'arc' | 'box' | 'candle' | 'cell' | 'rect' | 'poly' | 'whisker' | 'flow' | 'node' | 'word' | 'item'; bounds?: { l: number; r: number; t: number; b: number }; center?: { x: number; y: number }; tip?: { x: number; y: number }; datasetIndex: number; index: number; x: number; y: number; base?: number; width?: number; horizontal?: boolean; radius?: number; startAngle?: number; endAngle?: number; innerRadius?: number; outerRadius?: number; cx?: number; cy?: number; skip: boolean; raw: unknown; parsed: { index: number; value: number; low?: number; r?: number }; options: Record<string, unknown> }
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
  // views: zoom, pan, navigator, range selector and brush
  setView(axisId: string, min: number | string | null, max: number | string | null, options?: { mode?: string; silent?: boolean }): this;
  getView(axisId: string): { min: number; max: number; dataMin: number; dataMax: number } | null;
  resetView(mode?: string): this; isZoomedOrPanned(): boolean;
  zoom(amount: number | Record<string, number | [unknown, unknown]>, mode?: 'x' | 'y' | 'xy'): this; pan(delta: number | { x?: number; y?: number }, mode?: 'x' | 'y' | 'xy'): this;
  resetZoom(mode?: string): this; zoomScale(axisId: string, range: { min?: unknown; max?: unknown }, mode?: string): this; getZoomLevel(): number;
  selectRange?(button: number | string): void;
  // data that keeps coming
  addPoint(datasetIndex: number, point: unknown, options?: { label?: unknown; shift?: boolean; maxPoints?: number; mode?: string }): this;
  appendData(list: Array<{ data: unknown[] } | unknown[]>, options?: { labels?: unknown[]; maxPoints?: number; mode?: string }): this;
  // views as tokens, the data as files and as sound
  saveView(): string; restoreView(token: string, mode?: string): this;
  toCSV(options?: { delimiter?: string; lineEnd?: string }): string; toSVG(): string; download(format?: 'png' | 'jpeg' | 'svg' | 'csv', filename?: string): Promise<string>;
  sonify(options?: { duration?: number; low?: number; high?: number; datasetIndex?: number; type?: OscillatorType; volume?: number; gap?: number; highlight?: boolean }): { notes: { time: number; duration: number; frequency: number; pan: number; value: number; datasetIndex: number; index: number }[]; stop(): void; done: Promise<unknown[]>; readonly playing: boolean };
  drillDown(datasetIndex: number, index: number): boolean; drillUp(): boolean;
  fillOf(meta: DatasetMeta, index: number): Color; strokeOf(meta: DatasetMeta, index: number): Color;
}

export interface ChartStatic {
  /** new Chart(el | canvas | id, config): a chart, as in Chart.js. */
  new (item: HTMLElement | HTMLCanvasElement | CanvasRenderingContext2D | string, config: ChartConfiguration): ChartInstance;
  /** <Chart type data options /> in markup. */
  (props: ChartProps): HTMLElement;
  defaults: ChartOptions & Record<string, any>; overrides: Record<string, ChartOptions>; instances: Record<string, ChartInstance>; version: string;
  themes: Record<string, ThemeSpec>; palettes: Record<string, string[]>; registerTheme(name: string, theme: ThemeSpec): ThemeSpec;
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

// ── beyond Chart.js ───────────────────────────────────────────────────────────────────────
export declare const MORE_TYPES: Record<MoreType, unknown>;
export declare const MORE_PLUGINS: Plugin[];
export declare const MAP_TYPES: Record<'map' | 'choropleth' | 'mapbubble' | 'mappoint', unknown>;
export declare const DEPTH_TYPES: Record<'column3d' | 'bar3d' | 'pie3d' | 'doughnut3d' | 'scatter3d' | 'surface', unknown>;
export declare const GRAPH_TYPES: Record<'network' | 'networkgraph' | 'organization' | 'treegraph' | 'venn' | 'parallel' | 'parallelCoordinates', unknown>;
/** Projections: [longitude, latitude] in degrees → [x, y], y up. */
export declare const PROJECTIONS: Record<'equalEarth' | 'naturalEarth' | 'mercator' | 'equirectangular', (lon: number, lat: number) => [number, number]>;
/** A globe facing [longitude, latitude]: [x, y, onTheFarSide]. */
export declare function orthographic(rotate?: [number, number]): (lon: number, lat: number) => [number, number, boolean];
/** A map's features with their rings as [lon, lat] points (these modules' maps, or GeoJSON). */
export declare function featuresOf(map: unknown): { id: string; name: string; rings: [number, number][][]; label: [number, number]; [key: string]: unknown }[];
/** Places for a network's nodes, laid out by forces: the same each time for the same graph. */
export declare function forceLayout(count: number, links: { s: number; t: number; weight?: number }[], options?: { w?: number; h?: number; iterations?: number; fixed?: Map<number, { x: number; y: number }> }): { x: number; y: number }[];
/** Places a tree's leaves one after another (each node gets u), a parent over the middle of its children. */
export declare function treeLayout(roots: object[]): { span: number };
/** Circles for sets ([{ sets: ['A'], value }, { sets: ['A', 'B'], value }…]): exact for two, close for more. */
export declare function vennLayout(rows: { sets: string[]; value: number }[]): Record<string, { x: number; y: number; r: number }>;
/** The area two circles share at a distance. */
export declare function circleOverlap(r1: number, r2: number, distance: number): number;
export declare const Annotation: Plugin, DataLabels: Plugin, Zoom: Plugin, Measure: Plugin, Crosshair: Plugin, Navigator: Plugin, RangeSelector: Plugin, Brush: Plugin, Toolbar: Plugin, Drilldown: Plugin, DataGrouping: Plugin, ColorAxisLegend: Plugin;
export declare function colorScaleOf(chart: ChartInstance, meta?: DatasetMeta): { min: number; max: number; colorOf(value: number): string; stops?: [number, string][]; classes?: { from?: number; to?: number; color: string; name?: string }[] };
export declare function measureBetween(chart: ChartInstance, x0: number, y0: number, x1: number, y1: number): { dx: number; dy: number; percent: number; text: string[] };
export declare function rangeOf(chart: ChartInstance, button: { type: string; count?: number }): [number, number] | null;
export declare const THEMES: Record<string, ThemeSpec>;
export declare const PALETTES: Record<'default' | 'vivid' | 'pastel' | 'colorblind' | 'mono' | 'warm' | 'cool' | 'night' | string, string[]>;
export declare function registerTheme(name: string, theme: ThemeSpec): ThemeSpec;
export declare function resolveTheme(spec?: string | ThemeSpec): ThemeSpec;
export declare function monochrome(color: string): string[];
export declare function isPaint(v: unknown): v is Paint;
export declare function normalizePaint(v: Paint): object;
export declare function cssPaint(v: Color): string;
export declare function mix(a: string, b: string, t: number): string;
export declare function shade(color: string, k: number): string;
export declare function withAlpha(color: string, alpha: number): string;
export declare function luminance(color: Color): number;
export declare function contrastOn(fill: Color): string;
export declare function parseColor(color: string): [number, number, number, number] | null;
// the arithmetic behind the types
export declare function quantile(sorted: number[], p: number): number;
export declare function boxStats(values: number[], options?: { coef?: number }): { min: number; q1: number; median: number; q3: number; max: number; mean: number; outliers: number[]; n: number; sorted: number[] } | null;
export declare function density(values: number[], options?: { points?: number; bandwidth?: number }): { coords: { v: number; d: number }[]; max: number; min: number; maxV: number };
export declare function heikinAshi<C extends { open: number; high: number; low: number; close: number }>(candles: C[]): C[];
export declare function sma(values: number[], period?: number): number[];
export declare function ema(values: number[], period?: number): number[];
export declare function wma(values: number[], period?: number): number[];
export declare function bollinger(values: number[], period?: number, k?: number): { mid: number; low: number; high: number }[];
export declare function macd(values: number[], short?: number, long?: number, signal?: number): { macd: number; signal: number; histogram: number }[];
export declare function rsi(values: number[], period?: number): number[];
export declare function momentum(values: number[], period?: number): number[];
export declare function squarify(values: number[], box?: { x?: number; y?: number; w?: number; h?: number }): { x: number; y: number; w: number; h: number; i: number }[];
export declare function treeOf(rows: object[], keys?: { id?: string; parent?: string; value?: string; name?: string }): { roots: any[]; nodes: any[] };
export declare function sankeyLayout(flows: { from: string; to: string; flow?: number; weight?: number }[], box?: { x?: number; y?: number; w?: number; h?: number; nodeWidth?: number; nodePadding?: number; order?: string[] }): { nodes: any[]; links: any[]; ky: number };
export declare function cloudLayout(words: { w: number; h: number }[], options?: { w?: number; h?: number; padding?: number; spiral?: 'archimedean' | 'rectangular' }): { x: number; y: number; w: number; h: number; placed: boolean }[];
export declare function parliamentSeats(n: number, options?: { rows?: number; startAngle?: number; endAngle?: number; inner?: number }): { seats: { x: number; y: number }[]; r: number };
export declare function groupPoints<P extends { index: number; value: number }>(points: P[], size: number, approximation?: 'average' | 'sum' | 'open' | 'high' | 'low' | 'close' | 'ohlc'): P[];
// their configuration, as they write it
/** Highcharts options → this package's configuration. */
export declare function fromHighcharts(options: Record<string, any>): ChartConfiguration;
/** ApexCharts options → this package's configuration. */
export declare function fromApex(options: Record<string, any>): ChartConfiguration;
export interface HighchartsSeriesHandle { name: string; index: number; readonly visible: boolean; readonly data: unknown[]; setData(data: unknown[], redraw?: boolean): void; addPoint(point: unknown, redraw?: boolean, shift?: boolean): void; setVisible(visible?: boolean): void; hide(): void; show(): void; update(options: object): void; remove(): void }
export interface HighchartsAxisHandle { setExtremes(min?: number | null, max?: number | null): void; getExtremes(): { min: number; max: number; dataMin: number; dataMax: number } | null }
export interface HighchartsChart {
  chart: ChartInstance; container: HTMLElement; options: Record<string, any>; readonly series: HighchartsSeriesHandle[]; readonly xAxis: HighchartsAxisHandle[]; readonly yAxis: HighchartsAxisHandle[];
  addSeries(series: object, redraw?: boolean): void; update(options: object, redraw?: boolean): void; setTitle(title?: object, subtitle?: object): void; redraw(): void; reflow(): void; setSize(width?: number, height?: number): void;
  getCSV(): string; getSVG(): string; exportChart(options?: { type?: string; filename?: string }): Promise<string>; sonify(options?: object): unknown; destroy(): void;
}
export declare const Highcharts: {
  chart(el: string | HTMLElement, options: Record<string, any>, callback?: (chart: HighchartsChart) => void): HighchartsChart;
  stockChart(el: string | HTMLElement, options: Record<string, any>, callback?: (chart: HighchartsChart) => void): HighchartsChart;
  mapChart(el: string | HTMLElement, options: Record<string, any>, callback?: (chart: HighchartsChart) => void): HighchartsChart;
  ganttChart(el: string | HTMLElement, options: Record<string, any>, callback?: (chart: HighchartsChart) => void): HighchartsChart;
  setOptions(options: Record<string, any>): Record<string, any>; getOptions(): Record<string, any>;
};
export declare class ApexCharts {
  static getChartByID(id: string): ApexCharts | null;
  static exec(id: string, method: string, ...args: unknown[]): unknown;
  constructor(el: string | HTMLElement, options: Record<string, any>);
  chart: ChartInstance | null;
  render(): Promise<this>; updateOptions(options: object, redraw?: boolean): Promise<this>; updateSeries(series: unknown[]): Promise<this>; appendSeries(series: object): Promise<this>; appendData(data: { data: unknown[] }[]): Promise<this>;
  toggleSeries(name: string): boolean | undefined; showSeries(name: string): void; hideSeries(name: string): void; resetSeries(): void; zoomX(min: number, max: number): void;
  addXaxisAnnotation(a: object): void; addYaxisAnnotation(a: object): void; addPointAnnotation(a: object): void; clearAnnotations(): void;
  dataURI(options?: { scale?: number }): Promise<{ imgURI: string }>; exportToCSV(options?: { filename?: string }): Promise<string>; destroy(): void;
}
