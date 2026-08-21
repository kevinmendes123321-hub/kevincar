INSERT INTO public.plan_features (plano, feature, descricao)
SELECT 'basico'::plan_tier, 'leitura_placa', 'Leitura de placa'
WHERE NOT EXISTS (
  SELECT 1 FROM public.plan_features WHERE plano = 'basico' AND feature = 'leitura_placa'
);
UPDATE public.plan_features SET habilitado = true WHERE feature = 'leitura_placa';