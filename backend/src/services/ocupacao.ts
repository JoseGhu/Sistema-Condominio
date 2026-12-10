// A reforma tem precedência. Um cadastro ativo torna a unidade ocupada mesmo
// quando sua situação cadastrada é livre.
export const statusApartamento = `CASE
  WHEN a.status = 'em_reforma' THEN 'em_reforma'
  WHEN a.status = 'ocupado' OR EXISTS (
    SELECT 1 FROM moradores ocupante
    WHERE ocupante.apartamento_id = a.id AND ocupante.status = 'ativo'
  ) THEN 'ocupado'
  ELSE 'livre'
END`;
