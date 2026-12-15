import api from "../api/axios";
import { notificarMissoesConcluidas } from "./missionEvents";

export const RESULTADO_INDISPONIVEL = {
  sucesso: false,
  primeiraVez: false,
  xpGanho: { desafio: 0, nivelBonus: 0, conquistas: 0, missoes: 0, total: 0 },
  missoesConcluidas: [],
  coinsGanho: { desafio: 0, nivelBonus: 0, total: 0 },
  nivelCompleto: false,
  nivelMaximo: false,
  progressao: { nivel: 1, titulo: "Aprendiz", xpTotal: 0, xpAtualNivel: 0, xpProximoNivel: 80, nivelMaximo: false, progresso: 0 },
};

// Converte a progressão do backend em XP dentro do nível atual.
// No nível máximo devolve o XP total e xpProximoNivel null.
export const mapearProgressaoXp = (dados) => {
  const progressao = dados?.progressao || dados || {};
  const xpTotal = Number(progressao.xpTotal ?? 0);
  const xpBase = Number(progressao.xpAtualNivel ?? 0);
  const xpMax = progressao.xpProximoNivel;
  const noMaximo =
    progressao.nivelMaximo === true ||
    xpMax === null ||
    xpMax === undefined ||
    Number(xpMax) <= 0;

  return {
    xpTotal: noMaximo ? xpTotal : Math.max(0, xpTotal - xpBase),
    xpProximoNivel: noMaximo ? null : Math.max(0, Number(xpMax) - xpBase),
    nivel: progressao.nivel ?? 1,
    titulo: progressao.titulo ?? "Aprendiz",
  };
};

export const criarChaveIdempotencia = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

export const obterXPAluno = async () => {
  try {
    const { data } = await api.get("/desafios");
    return data;
  } catch (error) {
    console.error("Erro ao obter XP do aluno:", error);
    throw error;
  }
};

export const concluirDesafio = async (desafioId, payload, idempotencyKey) => {
  try {
    const headers = idempotencyKey ? { "Idempotency-Key": idempotencyKey } : undefined;
    const { data } = await api.post(`/desafios/concluir/${desafioId}`, payload, { headers });
    notificarMissoesConcluidas(data?.missoesConcluidas);
    return data;
  } catch (error) {
    console.error("Erro ao concluir desafio:", error);
    throw error;
  }
};
