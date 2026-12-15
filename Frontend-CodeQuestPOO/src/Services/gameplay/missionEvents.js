export const EVENTO_MISSAO_CONCLUIDA = "cq:missao-concluida";

export function notificarMissoesConcluidas(missoes) {
    if (typeof window === "undefined") return;
    if (!Array.isArray(missoes) || missoes.length === 0) return;

    const vistas = new Set();
    const validas = missoes.filter((missao) => {
        if (!missao || typeof missao.descricao !== "string" || !missao.descricao.trim()) {
            return false;
        }

        const chave = missao.id ?? missao.descricao;
        if (vistas.has(chave)) return false;
        vistas.add(chave);
        return true;
    });

    if (validas.length === 0) return;

    window.dispatchEvent(
        new CustomEvent(EVENTO_MISSAO_CONCLUIDA, { detail: validas })
    );
}
