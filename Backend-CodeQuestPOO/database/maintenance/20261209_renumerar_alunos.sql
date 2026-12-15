-- ============================================================
-- CodeQuestPOO — Renumerar as contas mantidas
-- Data: 2026-12-09
-- Projeto Supabase: gunhsyjupgjxakrkjtqc
-- ============================================================
-- Antes: alunos 9, 11, 12.
-- Depois: 9 -> 1, 11 -> 2, 12 -> 3.
--
-- As FKs de alunos não têm ON UPDATE CASCADE. Por isso o script
-- retira as 15 FKs, muda os ids na tabela alunos e em todas as
-- tabelas filhas, e volta a criar as mesmas FKs.
-- A sequência fica em 3, logo o próximo aluno criado recebe o id 4.
-- ============================================================

BEGIN;

DO $$
DECLARE
    r record;
    defs text[] := '{}';
    t text;
BEGIN
    -- 1. Guardar e remover as FKs que apontam para alunos
    FOR r IN
        SELECT conrelid::regclass::text AS rel,
               conname,
               pg_get_constraintdef(oid) AS def
        FROM pg_constraint
        WHERE confrelid = 'public.alunos'::regclass
    LOOP
        defs := defs || format('ALTER TABLE %s ADD CONSTRAINT %I %s', r.rel, r.conname, r.def);
        EXECUTE format('ALTER TABLE %s DROP CONSTRAINT %I', r.rel, r.conname);
    END LOOP;

    -- 2. Novos ids nas contas
    UPDATE public.alunos
    SET id = CASE id WHEN 9 THEN 1 WHEN 11 THEN 2 WHEN 12 THEN 3 END
    WHERE id IN (9, 11, 12);

    -- 3. Novos ids nas tabelas filhas
    FOREACH t IN ARRAY ARRAY[
        'aluno_achievements', 'aluno_missao_diaria', 'aluno_trofeus',
        'atividade_semanal', 'desempenho_desafio', 'erros_jogador',
        'historico_tempo_semanal', 'jogador_sessoes', 'jogador_tempo',
        'progresso_aluno', 'research_events', 'respostas_pergunta',
        'tempo_nivel'
    ]
    LOOP
        EXECUTE format(
            'UPDATE public.%I SET aluno_id = CASE aluno_id WHEN 9 THEN 1 WHEN 11 THEN 2 WHEN 12 THEN 3 END WHERE aluno_id IN (9, 11, 12)',
            t
        );
    END LOOP;

    UPDATE public.amizades
    SET aluno_id = CASE aluno_id WHEN 9 THEN 1 WHEN 11 THEN 2 WHEN 12 THEN 3 END
    WHERE aluno_id IN (9, 11, 12);

    UPDATE public.amizades
    SET amigo_id = CASE amigo_id WHEN 9 THEN 1 WHEN 11 THEN 2 WHEN 12 THEN 3 END
    WHERE amigo_id IN (9, 11, 12);

    -- 4. Voltar a criar as FKs
    FOREACH t IN ARRAY defs
    LOOP
        EXECUTE t;
    END LOOP;

    -- 5. Próximo aluno criado recebe o id 4
    PERFORM setval('public.alunos_id_seq', (SELECT MAX(id) FROM public.alunos), true);
END $$;

COMMIT;
