-- ============================================================
-- CodeQuestPOO — Reset dos dados dos alunos
-- Data: 2026-12-09
-- Projeto Supabase: gunhsyjupgjxakrkjtqc
-- ============================================================
-- Objetivo:
--   * Manter apenas as contas dos alunos com id 9, 11 e 12.
--   * Apagar todos os dados dos restantes alunos.
--   * Apagar as tabelas de backup de 2026-12-06, porque guardam
--     emails, passwords (hash) e dados dos alunos removidos.
--   * Reiniciar as sequências de ids, para que a criação de novos
--     alunos e de novos registos continue a funcionar.
--   * Manter o schema e os dados de referência
--     (mapas, niveis, desafios, tipos_erro, tipos_feedback,
--      mentores, avatares, trofeus, achievements, missoes_diarias).
--
-- As tabelas progresso_aluno, tempo_nivel e research_events não têm
-- ON DELETE CASCADE na FK de alunos. Por isso são limpas primeiro.
-- ============================================================

BEGIN;

-- 1. Filhos sem ON DELETE CASCADE
DELETE FROM public.research_events WHERE aluno_id NOT IN (9, 11, 12);
DELETE FROM public.progresso_aluno  WHERE aluno_id NOT IN (9, 11, 12);
DELETE FROM public.tempo_nivel      WHERE aluno_id NOT IN (9, 11, 12);

-- 2. Alunos (as restantes tabelas filhas fazem CASCADE)
DELETE FROM public.alunos WHERE id NOT IN (9, 11, 12);

-- 3. Backups com dados dos alunos removidos
DROP TABLE IF EXISTS public.backup_20261206_alunos;
DROP TABLE IF EXISTS public.backup_20261206_desempenho_desafio;
DROP TABLE IF EXISTS public.backup_20261206_erros_jogador;
DROP TABLE IF EXISTS public.backup_20261206_research_events;

-- 4. Reiniciar as sequências de ids
--    A lista é explícita porque duas sequências (erros_jogador e
--    atividade_semanal) não estão ligadas por OWNED BY à tabela.
DO $$
DECLARE
    t text;
    v_max bigint;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'achievements', 'aluno_achievements', 'aluno_missao_diaria', 'alunos',
        'amizades', 'atividade_semanal', 'avatares', 'desafios',
        'desempenho_desafio', 'erros_jogador', 'historico_tempo_semanal',
        'jogador_sessoes', 'mapas', 'missoes_diarias', 'niveis',
        'question_feedback', 'question_options', 'questions', 'research_events',
        'respostas_pergunta', 'tipos_erro', 'tipos_feedback', 'trofeus'
    ]
    LOOP
        EXECUTE format('SELECT COALESCE(MAX(id), 0) FROM public.%I', t) INTO v_max;
        PERFORM setval(format('public.%I_id_seq', t), GREATEST(v_max, 1), v_max > 0);
    END LOOP;

    PERFORM setval('public.herois_id_seq', 1, false);
END $$;

-- Próximo aluno criado recebe o id 13 (12 é o maior id que se mantém)
SELECT setval('public.alunos_id_seq', (SELECT MAX(id) FROM public.alunos), true);

COMMIT;
