-- ============================================================
-- CodeQuestPOO — Conquistas, troféus e missões diárias reais
-- Data: 2026-12-15
-- Projeto Supabase: gunhsyjupgjxakrkjtqc
-- Backup completo anterior: schema backup_20261215
-- ============================================================

-- 1. Avatares: não existe seleção funcional e todos os avatar_id estão NULL.
--    A tabela e a coluna saem; o backup guarda as duas.
ALTER TABLE public.alunos DROP CONSTRAINT IF EXISTS alunos_avatar_id_fkey;
ALTER TABLE public.alunos DROP COLUMN IF EXISTS avatar_id;
DROP TABLE IF EXISTS public.avatares;

-- 2. Uma linha por aluno e conquista
DELETE FROM public.aluno_achievements a
 USING public.aluno_achievements b
 WHERE a.aluno_id = b.aluno_id
   AND a.achievement_id = b.achievement_id
   AND a.id > b.id;

CREATE UNIQUE INDEX IF NOT EXISTS aluno_achievements_aluno_achievement_key
    ON public.aluno_achievements (aluno_id, achievement_id);

-- 3. Definições das 14 conquistas do mapa de conquistas.
--    categoria = regra usada pelo backend para calcular o progresso.
INSERT INTO public.achievements
    (id, titulo, descricao, icone, xp_recompensa, categoria, cor)
OVERRIDING SYSTEM VALUE VALUES
    (1,  'Primeira Vitória',        'Conclui o teu primeiro desafio',              'trophy', 100,  'desafios',            '#c8b795'),
    (2,  'Início Dedicado',         'Conclui 10 desafios',                         'target', 400,  'desafios',            '#b2acbb'),
    (3,  'Lenda Viva',              'Conclui 3 desafios de nível 3',               'crown',  600,  'niveis_3',            '#c8b795'),
    (4,  'Fora da Zona',            'Conclui 15 desafios',                         'star',   500,  'desafios',            '#9db4c8'),
    (5,  'Mestre dos Desafios',     'Conclui os 23 desafios do jogo',              'medal',  200,  'desafios',            '#9db4c8'),
    (6,  'Sequência de 3 dias',     'Pratica 3 dias seguidos',                     'flame',  150,  'streak_dias',         '#c0a586'),
    (7,  'Perfeccionista',          'Conclui 10 desafios com 100% de pontuação',   'shield', 300,  'desafios_perfeitos',  '#bfa9ad'),
    (8,  'Código Impecável',        'Conclui 10 desafios sem erros de sintaxe',    'gem',    250,  'sem_sintaxe',         '#b2acbb'),
    (9,  'Sequência de 7 dias',     'Pratica 7 dias seguidos',                     'flame',  200,  'streak_dias',         '#c0a586'),
    (10, 'Maratonista',             'Conclui 10 sessões de estudo',                'zap',    300,  'sessoes',             '#9db4c8'),
    (11, 'Sequência de 30 dias',    'Pratica 30 dias seguidos',                    'flame',  500,  'streak_dias',         '#c0a586'),
    (12, 'Programador Persistente', 'Conclui 20 desafios',                         'code',   400,  'desafios',            '#c4a878'),
    (13, 'Boss Hunter',             'Derrota os 6 chefes do jogo',                 'swords', 450,  'niveis_3',            '#bfa9ad'),
    (14, 'Mestre da Floresta',      'Conclui os 8 desafios do mapa Floresta',      'leaf',   1000, 'mapa_1',              '#a9bba7')
ON CONFLICT (id) DO UPDATE SET
    titulo = EXCLUDED.titulo,
    descricao = EXCLUDED.descricao,
    icone = EXCLUDED.icone,
    xp_recompensa = EXCLUDED.xp_recompensa,
    categoria = EXCLUDED.categoria,
    cor = EXCLUDED.cor;

-- 4. Troféus por mapa
INSERT INTO public.trofeus (id, nome, icone)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'Troféu da Floresta', 'floresta'),
    (2, 'Troféu da Vila',     'vila'),
    (3, 'Troféu do Castelo',  'castelo'),
    (4, 'Lenda do Código',    'lenda')
ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    icone = EXCLUDED.icone;

-- 5. Missões diárias (definições). O progresso de cada aluno fica em
--    aluno_missao_diaria, que é recriada já com chaves e unicidade.
INSERT INTO public.missoes_diarias (id, descricao, objetivo, recompensa_xp)
OVERRIDING SYSTEM VALUE VALUES
    (1, 'Complete 3 desafios sem usar dicas',            3,  100),
    (2, 'Conclui 2 desafios de código hoje',             2,  60),
    (3, 'Estuda 15 minutos hoje',                        15, 60),
    (4, 'Conclui 1 desafio com 100% de pontuação',       1,  120)
ON CONFLICT (id) DO UPDATE SET
    descricao = EXCLUDED.descricao,
    objetivo = EXCLUDED.objetivo,
    recompensa_xp = EXCLUDED.recompensa_xp;

CREATE TABLE IF NOT EXISTS public.aluno_missao_diaria (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    aluno_id integer NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
    missao_id integer NOT NULL REFERENCES public.missoes_diarias(id) ON DELETE CASCADE,
    progresso integer NOT NULL DEFAULT 0,
    concluida boolean NOT NULL DEFAULT false,
    streak_ativa boolean NOT NULL DEFAULT false,
    dias_restantes integer,
    data date NOT NULL DEFAULT CURRENT_DATE,
    CONSTRAINT aluno_missao_diaria_unica UNIQUE (aluno_id, missao_id, data)
);

-- 6. Sincronizar as sequências (IDENTITY ALWAYS) com o MAX(id)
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
           AND t.tablename IN ('achievements', 'trofeus', 'missoes_diarias', 'aluno_missao_diaria')
    LOOP
        v_seq := pg_get_serial_sequence(format('public.%I', r.tablename), 'id');
        IF v_seq IS NOT NULL THEN
            EXECUTE format('SELECT COALESCE(MAX(id), 0) FROM public.%I', r.tablename) INTO v_max;
            PERFORM setval(v_seq, GREATEST(v_max, 1), v_max > 0);
        END IF;
    END LOOP;
END $$;

-- Rollback:
-- DROP TABLE IF EXISTS public.aluno_missao_diaria;
-- DELETE FROM public.achievements; DELETE FROM public.trofeus; DELETE FROM public.missoes_diarias;
-- DROP INDEX IF EXISTS public.aluno_achievements_aluno_achievement_key;
-- (avatares: restaurar de backup_20261215.avatares e alunos.avatar_id)
