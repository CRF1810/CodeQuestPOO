import api from "../api/axios";

export const getConquistas = async () => {
    const { data } = await api.get("/conquistas");
    return data;
};
