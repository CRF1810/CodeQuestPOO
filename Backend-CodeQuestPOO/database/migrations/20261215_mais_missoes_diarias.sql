-- ============================================================
-- CodeQuestPOO — Mais missões diárias (16 no total)
-- Data: 2026-12-15
-- Projeto Supabase: gunhsyjupgjxakrkjtqc
-- ============================================================

-- 1. Cada missão passa a indicar a métrica usada pelo backend.
ALTER TABLE public.missoes_diarias
    ADD COLUMN IF NOT EXISTS metrica varchar(40);

-- 2. Atualizar as 4 missões existentes.
UPDATE public.missoes_diarias
   SET descricao = 'Complete 3 desafios sem usar dicas',
       objetivo = 3,
       recompensa_xp = 100,
       metrica = 'desafios_sem_dicas'
 WHERE id = 1;

UPDATE public.missoes_diarias
   SET descricao = 'Conclui 2 desafios de código hoje',
       objetivo = 2,
       recompensa_xp = 60,
       metrica = 'desafios_hoje'
 WHERE id = 2;

UPDATE public.missoes_diarias
   SET descricao = 'Estuda 15 minutos hoje',
       objetivo = 15,
       recompensa_xp = 60,
       metrica = 'minutos_hoje'
 WHERE id = 3;

UPDATE public.missoes_diarias
   SET descricao = 'Conclui 1 desafio com 100% de pontuação',
       objetivo = 1,
       recompensa_xp = 120,
       metrica = 'desafios_perfeitos'
 WHERE id = 4;

-- 3. Adicionar 12 novas missões diárias (ids 5 a 16).
INSERT INTO public.missoes_diarias (id, descricao, objetivo, recompensa_xp, metrica)
OVERRIDING SYSTEM VALUE VALUES
    (5,  'Conclui 1 desafio hoje',                            1, 50,  'desafios_hoje'),
    (6,  'Faz 5 tentativas hoje',                             5, 70,  'tentativas_hoje'),
    (7,  'Acerta 8 respostas hoje',                           8, 80,  'respostas_certas_hoje'),
    (8,  'Conclui 2 desafios com 80% ou mais',                2, 90,  'desafios_score_80'),
    (9,  'Conclui 2 desafios sem erros',                      2, 80,  'desafios_sem_erros'),
    (10, 'Conclui 1 desafio à primeira tentativa',            1, 70,  'desafios_primeira'),
    (11, 'Conclui 1 desafio em menos de 3 minutos',           1, 60,  'desafios_rapidos'),
    (12, 'Joga em 2 níveis diferentes hoje',                  2, 70,  'niveis_distintos_hoje'),
    (13, 'Conclui desafios em 2 mapas diferentes hoje',       2, 100, 'mapas_distintos_hoje'),
    (14, 'Faz 2 sessões de estudo hoje',                      2, 60,  'sessoes_hoje'),
    (15, 'Mantém uma sequência de 2 dias',                    2, 80,  'streak_dias'),
    (16, 'Conclui 2 desafios com pelo menos 50%',             2, 60,  'desafios_score_50')
ON CONFLICT (id) DO UPDATE SET
    descricao = EXCLUDED.descricao,
    objetivo = EXCLUDED.objetivo,
    recompensa_xp = EXCLUDED.recompensa_xp,
    metrica = EXCLUDED.metrica;

ALTER TABLE public.missoes_diarias
    ALTER COLUMN metrica SET NOT NULL;

-- 4. Sincronizar a sequência com o MAX(id).
SELECT setval(
    pg_get_serial_sequence('public.missoes_diarias', 'id'),
    GREATEST((SELECT MAX(id) FROM public.missoes_diarias), 1),
    true
);

-- Rollback:
-- DELETE FROM public.aluno_missao_diaria WHERE missao_id BETWEEN 5 AND 16;
-- DELETE FROM public.missoes_diarias WHERE id BETWEEN 5 AND 16;
-- ALTER TABLE public.missoes_diarias DROP COLUMN IF EXISTS metrica;
