import { useState, useEffect, useMemo } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

const ITEMS_PER_PAGE = 4;
const AUTO_ADVANCE_MS = 10000;

export default function Objectives({ items = [] }) {
  const [page, setPage] = useState(0);

  const totalPages = Math.max(1, Math.ceil(items.length / ITEMS_PER_PAGE));

  // Se a lista de objetivos encolher, recomeça na primeira página.
  const paginaAtual = page >= totalPages ? 0 : page;

  const currentItems = useMemo(() => {
    const start = paginaAtual * ITEMS_PER_PAGE;
    return items.slice(start, start + ITEMS_PER_PAGE);
  }, [items, paginaAtual]);

  useEffect(() => {
    if (totalPages <= 1) return;
    const interval = setInterval(() => {
      setPage((p) => (p + 1) % totalPages);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(interval);
  }, [totalPages]);

  const goPrev = () => setPage((p) => (p - 1 + totalPages) % totalPages);
  const goNext = () => setPage((p) => (p + 1) % totalPages);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-gray-800 bg-gray-900 px-3.5 py-3 shadow-lg shadow-black/30">
      <style>{`
        @keyframes cqObjectiveFade {
          from { opacity: 0; transform: translateY(2px); }
          to   { opacity: 1; transform: none; }
        }
      `}</style>

      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-800 pb-2">
        <p className="truncate font-mono text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Objetivos da fase
        </p>

        {totalPages > 1 && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={goPrev}
              className="text-gray-500 transition-colors hover:text-gray-300"
              aria-label="Página anterior"
            >
              <FiChevronLeft size={12} />
            </button>
            <span className="font-mono text-[10px] tabular-nums text-gray-500">
              {paginaAtual + 1}/{totalPages}
            </span>
            <button
              onClick={goNext}
              className="text-gray-500 transition-colors hover:text-gray-300"
              aria-label="Próxima página"
            >
              <FiChevronRight size={12} />
            </button>
          </div>
        )}
      </div>

      <div
        key={paginaAtual}
        className="mt-2 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {currentItems.map((item, i) => (
          <div
            key={i}
            className="flex min-w-0 items-center gap-2 animate-[cqObjectiveFade_0.35s_ease-out_forwards]"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            <span
              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${
                item.done
                  ? "border-green-600 bg-green-800/60 text-green-400"
                  : "border-gray-700 bg-gray-800 text-gray-600"
              }`}
            >
              {item.done ? "✓" : ""}
            </span>
            <span
              className={`min-w-0 break-words text-[11px] leading-snug font-mono ${
                item.done ? "text-gray-500 line-through" : "text-gray-300"
              }`}
            >
              {item.label}
            </span>
          </div>
        ))}

        {currentItems.length === 0 && (
          <p className="font-mono text-[11px] text-gray-600">Sem objetivos definidos.</p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-2 flex shrink-0 justify-center gap-1.5">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`h-1.5 w-1.5 rounded-full transition-colors ${i === paginaAtual ? "bg-gray-300" : "bg-gray-700"}`}
              aria-label={`Ir para página ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
