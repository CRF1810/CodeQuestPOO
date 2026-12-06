import api from "../api/axios";

export const getTipoDeErrosUsers = async () => {
    try {
        const { data } = await api.get("/erros")
        return data;
    } catch (err) {
        throw new Error("Erro ao buscar erros do jogador.", err)
    }
}

export const getResumoErros = async () => {
    try {
        const { data } = await api.get("/erros/resumo")
        return data;
    } catch (err) {
        throw new Error("Erro ao buscar o resumo de erros do jogador.", err)
    }
}
