import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

function ChartTooltip({ active, payload, label, unit }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-white/[0.14] bg-[#070707] px-3 py-2 text-xs shadow-modal">
      <p className="mb-1 font-medium text-neutral-400">{label} UTC</p>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-neutral-300">
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: entry.color }}
            />
            {entry.name}
          </span>
          <span className="font-semibold text-white tabular-nums">
            {entry.value}
            {unit}
          </span>
        </div>
      ))}
    </div>
  );
}

export function MetricsCharts({ series = [] }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {/* CPU Utilization */}
      <div className="ops-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-white">CPU utilization</h3>
            <p className="text-[11px] text-neutral-500">Simulated cluster average (%)</p>
          </div>
          <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-neutral-400">
            Simulated
          </span>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="cpuFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#FFFFFF" stopOpacity={0.18} />
                  <stop offset="95%" stopColor="#FFFFFF" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip unit="%" />} />
              <Area
                type="monotone"
                dataKey="cpuPercent"
                name="CPU"
                stroke="#FFFFFF"
                strokeWidth={1.75}
                fill="url(#cpuFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Memory Utilization */}
      <div className="ops-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-white">Memory utilization</h3>
            <p className="text-[11px] text-neutral-500">Simulated allocated memory (%)</p>
          </div>
          <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-neutral-400">
            Simulated
          </span>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="memFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#A3A3A3" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#A3A3A3" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip unit="%" />} />
              <Area
                type="monotone"
                dataKey="memoryPercent"
                name="Memory"
                stroke="#D4D4D4"
                strokeWidth={1.75}
                fill="url(#memFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Response Time */}
      <div className="ops-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-white">Response time</h3>
            <p className="text-[11px] text-neutral-500">Simulated p95 latency (ms)</p>
          </div>
          <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-neutral-400">
            Simulated
          </span>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip unit=" ms" />} />
              <Line
                type="monotone"
                dataKey="responseTimeMs"
                name="p95 latency"
                stroke="#FFFFFF"
                strokeWidth={1.75}
                dot={false}
                activeDot={{ r: 3.5, fill: '#FFFFFF' }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Service Availability */}
      <div className="ops-card p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-white">Service availability</h3>
            <p className="text-[11px] text-neutral-500">Simulated uptime trend (%)</p>
          </div>
          <span className="rounded border border-white/10 bg-white/[0.03] px-2 py-0.5 text-[10px] font-medium text-neutral-400">
            Simulated
          </span>
        </div>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={series} margin={{ top: 6, right: 6, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="availFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22C55E" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#22C55E" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                minTickGap={24}
              />
              <YAxis
                domain={[97, 100]}
                tick={{ fill: '#737373', fontSize: 10 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<ChartTooltip unit="%" />} />
              <Area
                type="monotone"
                dataKey="availabilityPercent"
                name="Availability"
                stroke="#22C55E"
                strokeWidth={1.75}
                fill="url(#availFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
