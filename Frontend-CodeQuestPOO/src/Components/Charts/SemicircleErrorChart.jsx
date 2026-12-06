import { useEffect, useState } from "react";

const CORES = {
    sintaxe: "#ef4444",
    logica: "#f59e0b",
    compreensao: "#8b5cf6",
};

const CORES_FALLBACK = ["#ef4444", "#f59e0b", "#8b5cf6"];
const CX = 110;
const CY = 110;
const RAIO = 86;
const ESPESSURA = 20;
const INTERVALO = 2.6;

function ponto(angulo) {
    const rad = (angulo * Math.PI) / 180;
    return {
        x: CX + RAIO * Math.cos(rad),
        y: CY + RAIO * Math.sin(rad),
    };
}

function arco(inicio, fim) {
    const a = ponto(inicio);
    const b = ponto(fim);
    const grande = fim - inicio > 180 ? 1 : 0;
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${RAIO} ${RAIO} 0 ${grande} 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

export default function SemicircleErrorChart({ categorias = [], total = 0, semClassificacao = 0 }) {
    const [cresceu, setCresceu] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => setCresceu(true), 150);
        return () => clearTimeout(timer);
    }, []);

    const totalSeguro = Number.isFinite(total) && total > 0 ? total : 0;
    let cursor = 180;

    const segmentos = categorias.map((categoria, indice) => {
        const quantidade = Number(categoria.quantidade) || 0;
        const fracao = totalSeguro > 0 ? quantidade / totalSeguro : 0;
        const angulo = fracao * 180;

        const inicio = cursor;
        const fim = cursor + angulo;
        cursor = fim;

        const cor = CORES[categoria.codigo] ?? CORES_FALLBACK[indice % CORES_FALLBACK.length];
        const comIntervalo = angulo > INTERVALO * 2;

        return {
            ...categoria,
            quantidade,
            cor,
            d: angulo > 0.01
                ? arco(
                    comIntervalo ? inicio + INTERVALO / 2 : inicio,
                    comIntervalo ? fim - INTERVALO / 2 : fim,
                )
                : null,
        };
    });

    return (
        <div className="flex flex-col gap-4">
            <div className="relative mx-auto w-full max-w-[260px]">
                <svg
                    viewBox="0 0 220 122"
                    className="w-full h-auto"
                    role="img"
                    aria-label="Distribuição dos erros por categoria"
                >
                    <path
                        d={arco(180, 360)}
                        fill="none"
                        stroke="#1f1f1f"
                        strokeWidth={ESPESSURA}
                        strokeLinecap="round"
                    />

                    {segmentos.map((segmento, indice) => (
                        segmento.d ? (
                            <path
                                key={segmento.id ?? indice}
                                d={segmento.d}
                                fill="none"
                                stroke={segmento.cor}
                                strokeWidth={ESPESSURA}
                                strokeLinecap="butt"
                                pathLength={1}
                                strokeDasharray={1}
                                strokeDashoffset={cresceu ? 0 : 1}
                                style={{
                                    transition: `stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1) ${indice * 140}ms`,
                                    filter: `drop-shadow(0 0 6px ${segmento.cor}44)`,
                                }}
                            />
                        ) : null
                    ))}

                    <text
                        x={CX}
                        y={94}
                        textAnchor="middle"
                        fontSize="30"
                        fontWeight="800"
                        fill="#ffffff"
                    >
                        {totalSeguro}
                    </text>
                    <text
                        x={CX}
                        y={112}
                        textAnchor="middle"
                        fontSize="10"
                        letterSpacing="1.6"
                        fill="#737373"
                    >
                        ERROS
                    </text>
                </svg>
            </div>

            <div className="flex flex-col gap-2">
                {segmentos.map((segmento, indice) => (
                    <div key={segmento.id ?? indice} className="flex items-center gap-2">
                        <span
                            className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                            style={{ backgroundColor: segmento.cor }}
                        />
                        <span className="text-xs text-gray-300 flex-1 truncate">
                            {segmento.nome}
                        </span>
                        <span className="text-[10px] text-gray-500 tabular-nums">
                            {segmento.percentagem ?? 0}%
                        </span>
                        <span
                            className="text-xs font-bold tabular-nums w-8 text-right"
                            style={{ color: segmento.quantidade > 0 ? segmento.cor : "#4b4b4b" }}
                        >
                            {segmento.quantidade}×
                        </span>
                    </div>
                ))}
            </div>

            {totalSeguro === 0 && (
                <p className="text-center text-[11px] leading-relaxed text-gray-500">
                    Ainda não há erros classificados. Termina um desafio para começares a ver a distribuição.
                </p>
            )}

            {semClassificacao > 0 && (
                <p className="text-center text-[10px] text-gray-600">
                    {semClassificacao} {semClassificacao === 1 ? "falha ainda sem classificação" : "falhas ainda sem classificação"}
                </p>
            )}
        </div>
    );
}
