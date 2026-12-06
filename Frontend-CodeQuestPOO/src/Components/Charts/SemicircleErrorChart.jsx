import { useEffect, useId, useMemo, useState } from "react";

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

function clarear(hex, quantidade) {
    const valor = hex.replace("#", "");
    const canais = [0, 2, 4].map(inicio => parseInt(valor.slice(inicio, inicio + 2), 16));
    const mistos = canais.map(canal => Math.round(canal + (255 - canal) * quantidade));
    return `rgb(${mistos[0]}, ${mistos[1]}, ${mistos[2]})`;
}

function prefereMenosMovimento() {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export default function SemicircleErrorChart({ categorias = [], total = 0, semClassificacao = 0 }) {
    const idBase = useId().replace(/[^a-zA-Z0-9]/g, "");
    const [cresceu, setCresceu] = useState(false);
    const [ativo, setAtivo] = useState(null);
    const [totalAnimado, setTotalAnimado] = useState(0);
    const menosMovimento = useMemo(prefereMenosMovimento, []);

    const totalSeguro = Number.isFinite(total) && total > 0 ? total : 0;

    useEffect(() => {
        if (menosMovimento) {
            setCresceu(true);
            return;
        }

        const timer = setTimeout(() => setCresceu(true), 140);
        return () => clearTimeout(timer);
    }, [menosMovimento]);

    useEffect(() => {
        if (menosMovimento) {
            setTotalAnimado(totalSeguro);
            return;
        }

        let frame;
        const inicio = performance.now();
        const duracao = 900;

        const passo = (agora) => {
            const progresso = Math.min((agora - inicio) / duracao, 1);
            const suavizado = 1 - Math.pow(1 - progresso, 3);
            setTotalAnimado(Math.round(totalSeguro * suavizado));
            if (progresso < 1) frame = requestAnimationFrame(passo);
        };

        frame = requestAnimationFrame(passo);
        return () => cancelAnimationFrame(frame);
    }, [totalSeguro, menosMovimento]);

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
            indice,
            quantidade,
            percentagem: categoria.percentagem ?? 0,
            cor,
            corClara: clarear(cor, 0.35),
            d: angulo > 0.01
                ? arco(
                    comIntervalo ? inicio + INTERVALO / 2 : inicio,
                    comIntervalo ? fim - INTERVALO / 2 : fim,
                )
                : null,
        };
    });

    const emFoco = ativo !== null ? segmentos[ativo] : null;
    const descricao = segmentos
        .map(segmento => `${segmento.nome}: ${segmento.quantidade} (${segmento.percentagem}%)`)
        .join(", ");

    return (
        <div className="flex flex-col gap-4">
            <div className="relative mx-auto w-full max-w-[268px]">
                <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                        background: "radial-gradient(circle at 50% 92%, rgba(255,255,255,0.07), transparent 62%)",
                    }}
                />

                <svg
                    viewBox="0 0 220 122"
                    className="relative h-auto w-full"
                    role="img"
                    aria-label={`Distribuição dos erros. ${descricao || "Sem erros classificados."}`}
                >
                    <defs>
                        {segmentos.map(segmento => (
                            <linearGradient
                                key={`grad-${segmento.id ?? segmento.indice}`}
                                id={`${idBase}-g${segmento.indice}`}
                                gradientUnits="userSpaceOnUse"
                                x1={CX}
                                y1={CY - RAIO}
                                x2={CX}
                                y2={CY}
                            >
                                <stop offset="0%" stopColor={segmento.corClara} />
                                <stop offset="100%" stopColor={segmento.cor} />
                            </linearGradient>
                        ))}
                    </defs>

                    <path
                        d={arco(180, 360)}
                        fill="none"
                        stroke="#191919"
                        strokeWidth={ESPESSURA}
                        strokeLinecap="butt"
                    />

                    {totalSeguro === 0 && (
                        <path
                            d={arco(180, 360)}
                            fill="none"
                            stroke="#2c2c2c"
                            strokeWidth={5}
                            strokeLinecap="round"
                            strokeDasharray="5 9"
                            className="animate-pulse"
                        />
                    )}

                    {segmentos.map(segmento => (
                        segmento.d ? (
                            <path
                                key={segmento.id ?? segmento.indice}
                                d={segmento.d}
                                fill="none"
                                stroke={`url(#${idBase}-g${segmento.indice})`}
                                strokeWidth={ativo === segmento.indice ? ESPESSURA + 5 : ESPESSURA}
                                strokeLinecap="butt"
                                pathLength={1}
                                strokeDasharray={1}
                                strokeDashoffset={cresceu ? 0 : 1}
                                onMouseEnter={() => setAtivo(segmento.indice)}
                                onMouseLeave={() => setAtivo(null)}
                                style={{
                                    opacity: ativo === null || ativo === segmento.indice ? 1 : 0.3,
                                    transition: menosMovimento
                                        ? "none"
                                        : `stroke-dashoffset 750ms cubic-bezier(0.22, 1, 0.36, 1) ${segmento.indice * 130}ms, stroke-width 220ms ease, opacity 220ms ease`,
                                    filter: `drop-shadow(0 0 ${ativo === segmento.indice ? 12 : 6}px ${segmento.cor}${ativo === segmento.indice ? "99" : "44"})`,
                                }}
                            />
                        ) : null
                    ))}

                    <text
                        x={CX}
                        y={emFoco ? 92 : 96}
                        textAnchor="middle"
                        fontSize={emFoco ? 26 : 32}
                        fontWeight="800"
                        fill={emFoco ? emFoco.cor : "#ffffff"}
                        style={{ transition: menosMovimento ? "none" : "fill 200ms ease" }}
                    >
                        {emFoco ? `${emFoco.percentagem}%` : totalAnimado}
                    </text>
                    <text
                        x={CX}
                        y={emFoco ? 110 : 114}
                        textAnchor="middle"
                        fontSize="9.5"
                        fontWeight="600"
                        letterSpacing="1.6"
                        fill={emFoco ? "#a3a3a3" : "#737373"}
                    >
                        {emFoco ? (emFoco.nome ?? "").toUpperCase() : "ERROS"}
                    </text>
                </svg>
            </div>

            <div className="flex flex-col gap-1">
                {segmentos.map(segmento => {
                    const selecionado = ativo === segmento.indice;

                    return (
                        <div
                            key={segmento.id ?? segmento.indice}
                            onMouseEnter={() => setAtivo(segmento.indice)}
                            onMouseLeave={() => setAtivo(null)}
                            className="rounded-xl px-2 py-1.5 transition-colors duration-200"
                            style={{ backgroundColor: selecionado ? `${segmento.cor}14` : "transparent" }}
                        >
                            <div className="flex items-center gap-2">
                                <span
                                    className="h-2.5 w-2.5 flex-shrink-0 rounded-full"
                                    style={{
                                        backgroundColor: segmento.cor,
                                        boxShadow: `0 0 ${selecionado ? 10 : 6}px ${segmento.cor}${selecionado ? "cc" : "77"}`,
                                    }}
                                />
                                <span
                                    className="flex-1 truncate text-xs transition-colors duration-200"
                                    style={{ color: selecionado ? "#ffffff" : "#d4d4d4" }}
                                >
                                    {segmento.nome}
                                </span>
                                <span className="text-[10px] tabular-nums" style={{ color: segmento.cor }}>
                                    {segmento.percentagem}%
                                </span>
                                <span
                                    className="w-8 text-right text-xs font-bold tabular-nums"
                                    style={{ color: segmento.quantidade > 0 ? segmento.cor : "#525252" }}
                                >
                                    {segmento.quantidade}×
                                </span>
                            </div>

                            <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-neutral-900">
                                <div
                                    className="h-full rounded-full"
                                    style={{
                                        width: cresceu ? `${segmento.percentagem}%` : "0%",
                                        backgroundColor: segmento.cor,
                                        boxShadow: `0 0 6px ${segmento.cor}66`,
                                        transition: menosMovimento
                                            ? "none"
                                            : `width 850ms cubic-bezier(0.22, 1, 0.36, 1) ${320 + segmento.indice * 120}ms`,
                                    }}
                                />
                            </div>
                        </div>
                    );
                })}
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
