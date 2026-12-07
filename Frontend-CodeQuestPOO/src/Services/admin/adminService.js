import api from "/src/Services/api/axios.js";

export async function getAdminDashboard(turma) {
  const params = turma && turma !== "todas" ? { turma } : {};
  const response = await api.get("/admin/dashboard", { params });
  return response.data;
}

export async function getAdminAlunos({ turma, pesquisa } = {}) {
  const params = {};

  if (turma && turma !== "todas") {
    params.turma = turma;
  }

  if (pesquisa) {
    params.pesquisa = pesquisa;
  }

  const response = await api.get("/admin/alunos", { params });
  return response.data;
}

export async function getAdminAlunoDetalhes(id) {
  const response = await api.get(`/admin/alunos/${id}`);
  return response.data;
}

export async function getAdminAlunoEstatisticas(id) {
  const response = await api.get(`/admin/alunos/${id}/estatisticas`);
  return response.data;
}

export async function updateAdminAlunoAtivo(id, ativo) {
  const response = await api.patch(`/admin/alunos/${id}/ativo`, { ativo });
  return response.data;
}
