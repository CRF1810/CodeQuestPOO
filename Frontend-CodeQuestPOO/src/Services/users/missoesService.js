import api from "../api/axios";
import { notificarMissoesConcluidas } from "../gameplay/missionEvents";

export const getMissoesHoje = async () => {
    const { data } = await api.get("/missoes/hoje");
    notificarMissoesConcluidas(data?.missoesConcluidasAgora);
    return data;
};
