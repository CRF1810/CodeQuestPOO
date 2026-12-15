import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, X } from "lucide-react";
import { EVENTO_MISSAO_CONCLUIDA } from "../Services/gameplay/missionEvents";

export default function MissaoConcluidaToast() {
    const [fila, setFila] = useState([]);
    const [atual, setAtual] = useState(null);
    const timerRef = useRef(null);

    useEffect(() => {
        function aoReceber(evento) {
            const recebidas = Array.isArray(evento.detail) ? evento.detail : [];
            if (recebidas.length === 0) return;
            setFila((anterior) => [...anterior, recebidas]);
        }

        window.addEventListener(EVENTO_MISSAO_CONCLUIDA, aoReceber);
        return () => window.removeEventListener(EVENTO_MISSAO_CONCLUIDA, aoReceber);
    }, []);

    useEffect(() => {
        if (atual || fila.length === 0) return;

        const [proximoGrupo, ...resto] = fila;
        setAtual(proximoGrupo);
        setFila(resto);
    }, [atual, fila]);

    useEffect(() => {
        if (!atual) return undefined;

        const duracao = atual.length > 1 ? 6500 : 4200;
        timerRef.current = window.setTimeout(() => setAtual(null), duracao);

        return () => window.clearTimeout(timerRef.current);
    }, [atual]);

    if (!atual || atual.length === 0) return null;

    const varias = atual.length > 1;
    const visiveis = varias ? atual.slice(0, 4) : atual;
    const restantes = atual.length - visiveis.length;
    const totalXp = atual.reduce(
        (total, missao) => total + (Number(missao.recompensa_xp) || 0),
        0
    );

    return createPortal(
        <div
            className="pointer-events-none fixed inset-x-3 bottom-4 z-[120] flex justify-center sm:inset-x-auto sm:right-4 sm:justify-end"
            role="status"
            aria-live="polite"
        >
            <div className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-emerald-500/40 bg-[#101a14] p-3.5 text-white shadow-2xl">
                <CheckCircle2
                    size={22}
                    className="mt-0.5 shrink-0 text-emerald-400"
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-400">
                        {varias ? "Missões concluídas!" : "Missão concluída!"}
                    </p>

                    {visiveis.map((missao) => (
                        <p
                            key={missao.id ?? missao.descricao}
                            className="mt-1 text-sm font-medium leading-snug text-gray-100"
                        >
                            {missao.descricao}
                        </p>
                    ))}

                    {restantes > 0 && (
                        <p className="mt-1 text-xs text-gray-400">
                            e mais {restantes} {restantes === 1 ? "missão" : "missões"}
                        </p>
                    )}

                    {!varias && Number(atual[0].recompensa_xp) > 0 && (
                        <p className="mt-1 text-[11px] font-semibold text-yellow-400">
                            +{atual[0].recompensa_xp} XP
                        </p>
                    )}

                    {varias && totalXp > 0 && (
                        <p className="mt-1.5 text-[11px] font-semibold text-yellow-400">
                            Total: +{totalXp} XP
                        </p>
                    )}
                </div>
                <button
                    type="button"
                    onClick={() => setAtual(null)}
                    aria-label="Fechar aviso de missão concluída"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white/10 hover:text-white"
                >
                    <X size={15} aria-hidden="true" />
                </button>
            </div>
        </div>,
        document.body
    );
}
