import api from "../api/axios";

export const getMissoesHoje = async () => {
    const { data } = await api.get("/missoes/hoje");
    return data;
};
