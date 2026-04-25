import { useEffect, useMemo, useState } from "react"
import { Activity, Battery, PlugZap, Sun, Zap } from "lucide-react"

type DispatchAction = "CHARGE" | "DISCHARGE" | "IDLE" | "PROTECT_LOAD"

type EnergyState = {
  tick: number
  solarKw: number
  loadKw: number
  batteryPct: number
  action: DispatchAction
}

function decideDispatch(
  solarKw: number,
  loadKw: number,
  batteryPct: number
): DispatchAction {
  if (batteryPct < 15 && solarKw > 10) return "CHARGE"
  if (loadKw > solarKw && batteryPct > 20) return "DISCHARGE"
  if (solarKw > loadKw && batteryPct < 95) return "CHARGE"
  if (batteryPct <= 10 && loadKw > solarKw) return "PROTECT_LOAD"
  return "IDLE"
}

function nextState(prev: EnergyState): EnergyState {
  const solarKw = Math.max(
    0,
    Math.min(100, prev.solarKw + (Math.random() - 0.45) * 14)
  )

  const loadKw = Math.max(
    10,
    Math.min(120, prev.loadKw + (Math.random() - 0.5) * 18)
  )

  const action = decideDispatch(solarKw, loadKw, prev.batteryPct)

  let batteryDelta = 0
  if (action === "CHARGE") batteryDelta = 2.2
  if (action === "DISCHARGE") batteryDelta = -2.8
  if (action === "PROTECT_LOAD") batteryDelta = -0.4
  if (action === "IDLE") batteryDelta = -0.2

  const batteryPct = Math.max(0, Math.min(100, prev.batteryPct + batteryDelta))

  return {
    tick: prev.tick + 1,
    solarKw: Number(solarKw.toFixed(1)),
    loadKw: Number(loadKw.toFixed(1)),
    batteryPct: Number(batteryPct.toFixed(1)),
    action,
  }
}

function getBatteryBarColor(batteryPct: number) {
  if (batteryPct < 20) return "bg-red-500"
  if (batteryPct < 50) return "bg-yellow-400"
  return "bg-emerald-500"
}

export default function App() {
  const [running, setRunning] = useState(true)
  const [history, setHistory] = useState<EnergyState[]>([
    {
      tick: 0,
      solarKw: 62,
      loadKw: 74,
      batteryPct: 58,
      action: "DISCHARGE",
    },
  ])

  const current = history[history.length - 1]

  useEffect(() => {
    if (!running) return

    const interval = window.setInterval(() => {
      setHistory((prev) => [...prev.slice(-34), nextState(prev[prev.length - 1])])
    }, 1000)

    return () => window.clearInterval(interval)
  }, [running])

  const netKw = useMemo(
    () => Number((current.solarKw - current.loadKw).toFixed(1)),
    [current]
  )

  const gridFlow = useMemo(() => {
    if (netKw > 0) return `Exporting ${Math.abs(netKw).toFixed(1)} kW`
    if (netKw < 0) return `Importing ${Math.abs(netKw).toFixed(1)} kW`
    return "Balanced"
  }, [netKw])

  const actionStyle = {
    CHARGE: "text-green-400 border-green-500/30 bg-green-500/10",
    DISCHARGE: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10",
    IDLE: "text-blue-400 border-blue-500/30 bg-blue-500/10",
    PROTECT_LOAD: "text-red-400 border-red-500/30 bg-red-500/10",
  }[current.action]

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-5">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-emerald-400">
              Energy Dispatch Simulator
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Battery + solar + load control logic prototype
            </p>
          </div>

          <button
            onClick={() => setRunning((value) => !value)}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold hover:bg-emerald-500"
          >
            {running ? "Pause Simulation" : "Resume Simulation"}
          </button>
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-5 p-6 lg:grid-cols-[1fr_360px]">
        <section className="space-y-5">
          <div className="grid gap-4 md:grid-cols-4">
            <Metric
              icon={<Sun />}
              label="Solar Generation"
              value={`${current.solarKw.toFixed(1)} kW`}
              sub="PV input"
            />
            <Metric
              icon={<Zap />}
              label="Site Load"
              value={`${current.loadKw.toFixed(1)} kW`}
              sub="Current demand"
            />
            <Metric
              icon={<Battery />}
              label="Battery State"
              value={`${current.batteryPct.toFixed(1)}%`}
              sub="Stored capacity"
            />
            <Metric
              icon={<PlugZap />}
              label="Grid Flow"
              value={gridFlow}
              sub="Import / export"
            />
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold">Dispatch Controller Output</h2>
                <p className="text-sm text-slate-400">
                  Rule-based controller evaluates solar, load, and battery state.
                </p>
              </div>

              <div
                className={`rounded-full border px-4 py-2 text-sm font-bold ${actionStyle}`}
              >
                {current.action}
              </div>
            </div>

            <div className="mt-5 grid gap-4 md:grid-cols-3">
              <Status label="Net Power" value={`${netKw} kW`} />
              <Status label="Simulation Tick" value={String(current.tick)} />
              <Status
                label="Grid Intent"
                value={
                  current.action === "CHARGE"
                    ? "Store surplus"
                    : current.action === "DISCHARGE"
                    ? "Support load"
                    : current.action === "PROTECT_LOAD"
                    ? "Preserve reserve"
                    : "Hold steady"
                }
              />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-bold">Battery Trend</h2>
            <p className="text-sm text-slate-400">
              Recent state-of-charge history from simulated dispatch cycles.
            </p>

            <div className="mt-6 flex h-48 items-end gap-1 rounded-xl border border-slate-800 bg-slate-950 p-3">
              {history.map((item) => (
                <div
                  key={item.tick}
                  title={`Tick ${item.tick}: ${item.batteryPct}%`}
                  className={`flex-1 rounded-t ${getBatteryBarColor(
                    item.batteryPct
                  )}`}
                  style={{ height: `${Math.max(4, item.batteryPct)}%` }}
                />
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <div className="flex items-center gap-2">
              <Activity className="text-emerald-400" />
              <h2 className="text-lg font-bold">Controller Rules</h2>
            </div>

            <ul className="mt-4 space-y-3 text-sm text-slate-300">
              <li>
                <strong className="text-white">Charge:</strong> solar exceeds load
                and battery has room.
              </li>
              <li>
                <strong className="text-white">Discharge:</strong> load exceeds
                solar and battery has reserve.
              </li>
              <li>
                <strong className="text-white">Protect Load:</strong> battery is
                low and demand exceeds generation.
              </li>
              <li>
                <strong className="text-white">Idle:</strong> system is balanced or
                battery is full.
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="text-lg font-bold">Why this matters</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Renewable energy systems need dispatch logic that can respond to
              changing solar generation, site load, and battery reserve. This demo
              models the decision layer behind a simplified energy dispatch engine.
            </p>
          </div>
        </aside>
      </main>
    </div>
  )
}

function Metric({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between text-emerald-400">
        <div className="h-6 w-6">{icon}</div>
      </div>
      <div className="mt-4 text-sm text-slate-400">{label}</div>
      <div className="mt-1 text-xl font-bold">{value}</div>
      <div className="mt-1 text-xs text-slate-500">{sub}</div>
    </div>
  )
}

function Status({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-950 p-4">
      <div className="text-xs uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-1 font-bold">{value}</div>
    </div>
  )
}