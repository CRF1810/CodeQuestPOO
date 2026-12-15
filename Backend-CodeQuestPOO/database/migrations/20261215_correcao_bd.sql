-- ============================================================
-- CodeQuestPOO — Correção da base de dados
-- Data: 2026-12-15
-- Projeto Supabase: gunhsyjupgjxakrkjtqc
-- Backup completo anterior: schema backup_20261215 (34 tabelas)
-- ============================================================

BEGIN;

-- 1. Tabelas de legado (quiz antigo), sem modelos nem uso no código
DROP TABLE IF EXISTS public.respostas_pergunta;
DROP TABLE IF EXISTS public.question_feedback;
DROP TABLE IF EXISTS public.question_options;
DROP TABLE IF EXISTS public.questions;

-- 2. Tabelas sem uso (modelos removidos do backend)
DROP TABLE IF EXISTS public.aluno_missao_diaria;
DROP TABLE IF EXISTS public.atividade_semanal;

-- 3. Cópias de seed antigas (os dados ficam em backup_20261215)
DROP TABLE IF EXISTS public.backup_20261206_seed_desempenho;
DROP TABLE IF EXISTS public.backup_20261206_seed_historico;
DROP TABLE IF EXISTS public.backup_20261206_seed_jogador_tempo;
DROP TABLE IF EXISTS public.backup_20261206_seed_progresso;
DROP TABLE IF EXISTS public.backup_20261206_seed_tempo_nivel;
DROP TABLE IF EXISTS public.backup_20261206_tipos_erro;

-- 4. alunos.email tinha dois índices únicos iguais.
--    Fica um só, sem distinguir maiúsculas de minúsculas.
ALTER TABLE public.alunos DROP CONSTRAINT IF EXISTS unique_email;
ALTER TABLE public.alunos DROP CONSTRAINT IF EXISTS alunos_email_key;
CREATE UNIQUE INDEX IF NOT EXISTS alunos_email_lower_key
    ON public.alunos (lower(email));

-- 5. Foreign key em falta: alunos.avatar_id -> avatares.id
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
         WHERE conname = 'alunos_avatar_id_fkey'
           AND conrelid = 'public.alunos'::regclass
    ) THEN
        ALTER TABLE public.alunos
            ADD CONSTRAINT alunos_avatar_id_fkey
            FOREIGN KEY (avatar_id) REFERENCES public.avatares(id)
            ON DELETE SET NULL;
    END IF;
END $$;

-- 6. Colunas que os modelos já declaram como obrigatórias
ALTER TABLE public.erros_jogador ALTER COLUMN aluno_id SET NOT NULL;
ALTER TABLE public.erros_jogador ALTER COLUMN tipo_erro_id SET NOT NULL;
ALTER TABLE public.erros_jogador ALTER COLUMN quantidade SET NOT NULL;

ALTER TABLE public.aluno_achievements ALTER COLUMN aluno_id SET NOT NULL;
ALTER TABLE public.aluno_achievements ALTER COLUMN achievement_id SET NOT NULL;

ALTER TABLE public.desempenho_desafio ALTER COLUMN aluno_id SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN desafio_id SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN respostas_certas SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN respostas_erradas SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN tentativas SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN ajudas_usadas SET NOT NULL;
ALTER TABLE public.desempenho_desafio ALTER COLUMN data_execucao SET NOT NULL;

-- 7. (As tabelas achievements, aluno_achievements, erros_jogador, missoes_diarias
--    e trofeus usam GENERATED ALWAYS AS IDENTITY; o DEFAULT é automático.)

-- 8. Sincronizar todas as sequências com o MAX(id) real.
--    A sequência de mentores (herois_id_seq) estava em 1 com ids até 6:
--    o próximo mentor criado rebentava com chave duplicada.
DO $$
DECLARE
    r record;
    v_max bigint;
    v_seq text;
BEGIN
    FOR r IN
        SELECT t.tablename
          FROM pg_tables t
         WHERE t.schemaname = 'public'
           AND EXISTS (
               SELECT 1 FROM information_schema.columns col
                WHERE col.table_schema = 'public'
                  AND col.table_name = t.tablename
                  AND col.column_name = 'id'
           )
    LOOP
        v_seq := pg_get_serial_sequence(format('public.%I', r.tablename), 'id');
        IF v_seq IS NOT NULL THEN
            EXECUTE format('SELECT COALESCE(MAX(id), 0) FROM public.%I', r.tablename) INTO v_max;
            PERFORM setval(v_seq, GREATEST(v_max, 1), v_max > 0);
        END IF;
    END LOOP;
END $$;

-- 9. Sessões: separar login de investigação e fechar as que ficaram abertas
ALTER TABLE public.jogador_sessoes
    ADD COLUMN IF NOT EXISTS origem varchar(20) NOT NULL DEFAULT 'login';

ALTER TABLE public.jogador_sessoes DROP CONSTRAINT IF EXISTS jogador_sessoes_origem_check;
ALTER TABLE public.jogador_sessoes
    ADD CONSTRAINT jogador_sessoes_origem_check
    CHECK (origem IN ('login', 'investigacao'));

UPDATE public.jogador_sessoes AS s
   SET origem = 'investigacao'
 WHERE EXISTS (
       SELECT 1 FROM public.research_events r WHERE r.sessao_id = s.id
 );

-- 76 sessões estavam com fim IS NULL (o login abria uma nova sem fechar a anterior).
UPDATE public.jogador_sessoes
   SET fim = GREATEST(inicio, COALESCE(updated_at, inicio)),
       duracao = 0
 WHERE fim IS NULL;

CREATE INDEX IF NOT EXISTS jogador_sessoes_aluno_abertas_idx
    ON public.jogador_sessoes (aluno_id)
    WHERE fim IS NULL;

-- 10. Chaves de idempotência (substitui o Redis pedido)
CREATE TABLE IF NOT EXISTS public.idempotencia_requisicoes (
    chave uuid PRIMARY KEY,
    aluno_id integer NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
    rota varchar(120) NOT NULL,
    resposta jsonb,
    criada_em timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idempotencia_requisicoes_aluno_idx
    ON public.idempotencia_requisicoes (aluno_id, criada_em);

COMMIT;

-- ------------------------------------------------------------
-- Rollback (as tabelas apagadas estavam vazias ou eram cópias)
-- ------------------------------------------------------------
-- BEGIN;
-- DROP TABLE IF EXISTS public.idempotencia_requisicoes;
-- DROP INDEX IF EXISTS public.alunos_email_lower_key;
-- ALTER TABLE public.alunos DROP CONSTRAINT IF EXISTS alunos_avatar_id_fkey;
-- ALTER TABLE public.jogador_sessoes DROP COLUMN IF EXISTS origem;
-- COMMIT;
