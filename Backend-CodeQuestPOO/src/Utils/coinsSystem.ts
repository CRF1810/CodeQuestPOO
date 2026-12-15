// Espelha o xpSystem: a primeira conclusão paga o valor completo e as
// repetições pagam 20%. Antes estava ao contrário (primeira vez 20%,
// repetição 100%).
export function calcularCoinsGanho(
    baseCoins: number,
    primeiraVez: boolean,
): number {
    const base = Number.isFinite(Number(baseCoins))
        ? Math.max(0, Number(baseCoins))
        : 0;

    if (primeiraVez) {
        return base;
    }

    return Math.floor(base * 0.2);
}
