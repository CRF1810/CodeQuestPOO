import api from "../api/axios";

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
    return data;
  } catch (error) {
    console.error("Erro ao concluir desafio:", error);
    throw error;
  }
};
