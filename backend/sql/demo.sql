-- Execute apenas em um banco de testes com schema.sql já aplicado.
-- CPFs sintéticos com dígitos repetidos no início e e-mails no domínio .test.
-- Registros existentes são preservados. A carga pode ser reaplicada.
START TRANSACTION;

INSERT INTO blocos (nome, descricao, total_andares)
SELECT 'Bloco Demonstração', 'Bloco com dados fictícios para testes', 3
WHERE NOT EXISTS (SELECT 1 FROM blocos WHERE nome = 'Bloco Demonstração');

INSERT INTO apartamentos (numero, bloco_id, tipo, status)
SELECT unidades.numero, b.id, '2_quartos', 'livre'
FROM blocos b
CROSS JOIN (
    SELECT '201' AS numero UNION ALL SELECT '202' UNION ALL SELECT '301'
    UNION ALL SELECT '302' UNION ALL SELECT '401' UNION ALL SELECT '402'
) unidades
WHERE b.nome = 'Bloco Demonstração'
  AND NOT EXISTS (
      SELECT 1 FROM apartamentos a WHERE a.bloco_id = b.id AND a.numero = unidades.numero
  );

INSERT INTO moradores (nome, cpf, email, apartamento_id, status, data_entrada, data_saida)
SELECT dados.nome, dados.cpf, dados.email, a.id,
       IF(dados.saiu, 'inativo', 'ativo'),
       CURRENT_DATE - INTERVAL 90 DAY,
       IF(dados.saiu, CURRENT_DATE - INTERVAL 10 DAY, NULL)
FROM (
    SELECT 'Morador de Demonstração' AS nome, '00000000000' AS cpf,
           'morador00@example.test' AS email, '201' AS unidade, 0 AS saiu
    UNION ALL SELECT 'Alice Martins (Demo)', '00000000001', 'morador01@example.test', '201', 0
    UNION ALL SELECT 'Bruno Vieira (Demo)', '00000000002', 'morador02@example.test', '202', 0
    UNION ALL SELECT 'Camila Nogueira (Demo)', '00000000003', 'morador03@example.test', '301', 0
    UNION ALL SELECT 'Daniel Campos (Demo)', '00000000004', 'morador04@example.test', '302', 0
    UNION ALL SELECT 'Elisa Duarte (Demo)', '00000000005', 'morador05@example.test', '401', 0
    UNION ALL SELECT 'Felipe Rocha (Demo)', '00000000006', 'morador06@example.test', '402', 0
    UNION ALL SELECT 'Gabriela Lima (Demo)', '00000000007', 'morador07@example.test', '201', 0
    UNION ALL SELECT 'Henrique Costa (Demo)', '00000000008', 'morador08@example.test', '202', 0
    UNION ALL SELECT 'Isabela Torres (Demo)', '00000000009', 'morador09@example.test', '301', 0
    UNION ALL SELECT 'João Ribeiro (Demo)', '00000000010', 'morador10@example.test', '302', 0
    UNION ALL SELECT 'Lara Ferreira (Demo)', '00000000011', 'morador11@example.test', '401', 0
    UNION ALL SELECT 'Mateus Alves (Demo)', '00000000012', 'morador12@example.test', '402', 0
    UNION ALL SELECT 'Nina Barros (Demo)', '00000000013', 'morador13@example.test', '201', 0
    UNION ALL SELECT 'Otávio Mendes (Demo)', '00000000014', 'morador14@example.test', '202', 0
    UNION ALL SELECT 'Paula Teixeira (Demo)', '00000000015', 'morador15@example.test', '301', 0
    UNION ALL SELECT 'Rafael Gomes (Demo)', '00000000016', 'morador16@example.test', '302', 0
    UNION ALL SELECT 'Sofia Cardoso (Demo)', '00000000017', 'morador17@example.test', '401', 1
    UNION ALL SELECT 'Tiago Lopes (Demo)', '00000000018', 'morador18@example.test', '402', 1
    UNION ALL SELECT 'Vitória Azevedo (Demo)', '00000000019', 'morador19@example.test', '201', 1
) dados
JOIN blocos b ON b.nome = 'Bloco Demonstração'
JOIN apartamentos a ON a.bloco_id = b.id AND a.numero = dados.unidade
WHERE NOT EXISTS (
    SELECT 1 FROM moradores m WHERE m.cpf = dados.cpf OR m.email = dados.email
);

COMMIT;
