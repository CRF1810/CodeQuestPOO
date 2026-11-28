import { useEffect, useRef } from "react"

export default function ConsoleBox({ logs = [], loading }) {
  const scrollRef = useRef(null)

  useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [logs, loading])

  const getColor = (type) => {
    switch (type) {
      case "success":
        return "text-green-400"
      case "error":
        return "text-red-400"
      case "warn":
        return "text-yellow-400"
      default:
        return "text-gray-300"
    }
  }

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-4xl border border-gray-800 bg-[#08090c] font-mono text-xs shadow-lg shadow-black/40">

      <div className="flex items-center gap-3 border-b border-gray-800/80 bg-gray-900/70 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-red-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-green-500/80" />
        </div>

        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
          Console
        </p>

        <span className="ml-auto rounded-full border border-gray-700/70 bg-gray-800/60 px-2 py-0.5 text-[10px] font-semibold text-gray-500">
          python
        </span>
      </div>

      <div
        ref={scrollRef}
        className="h-60 w-full overflow-y-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {logs.length === 0 && !loading && (
          <div className="flex h-full min-h-[9rem] flex-col items-center justify-center gap-1 text-center text-gray-600">
            <span className="text-base opacity-70">🖥</span>
            <p>Aguardando execução...</p>
            <p className="text-[10px] text-gray-700">
              O output do teu código aparece aqui
            </p>
          </div>
        )}

        {loading && (
          <p className="animate-pulse text-yellow-400">
            🐍 Inicializando Python...
          </p>
        )}

        {logs.map((log, i) => (
          <div
            key={i}
            className={`flex gap-2 rounded-md px-1 py-0.5 hover:bg-white/[0.03] ${getColor(log.type)}`}
          >
            <span className="shrink-0 select-none text-gray-600">
              {log.time}
            </span>
            <span className="min-w-0 whitespace-pre-wrap break-words">
              {log.message}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}