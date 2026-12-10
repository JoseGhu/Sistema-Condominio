import { RequestHandler } from 'express';
import { z } from 'zod';
import { fotoMorador } from '../services/fotoMorador';

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullish()
  .transform(value => value || null);
const integer = (min: number, max: number) => z.preprocess(
  value => typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value,
  z.number().int().min(min).max(max)
);
const id = integer(1, 4294967295);
const email = z.email().max(254).transform(value => value.toLowerCase());
const optionalEmail = z.preprocess(
  value => typeof value === 'string' ? value.trim() || null : value,
  email.nullish().transform(value => value ?? null)
);
const optionalDate = z.preprocess(
  value => value === '' ? null : value,
  z.iso.date().nullish()
);
const status = z.enum(['ativo', 'inativo']);
const statusApartamento = z.enum(['livre', 'ocupado', 'em_reforma']);
const tipo = z.enum(['1_quarto', '2_quartos', '3_quartos', 'cobertura', 'studio']);
const papel = z.enum(['administrador', 'sindico', 'porteiro']);
const papelCadastro = z.enum(['administrador', 'sindico', 'porteiro', 'morador']);
const senha = z.string().min(12, 'A senha deve ter pelo menos 12 caracteres')
  .refine(value => Buffer.byteLength(value) <= 72, 'A senha deve ter até 72 bytes');

export const bloco = z.object({
  nome: text(100),
  descricao: optionalText(500),
  total_andares: integer(0, 65535).default(0),
});
export const apartamento = z.object({
  numero: text(30),
  bloco_id: id,
  tipo,
  status: statusApartamento.default('livre'),
  area_m2: z.preprocess(
    value => value === '' ? null :
      typeof value === 'string' && /^\d+(\.\d+)?$/.test(value) ? Number(value) : value,
    z.number().positive().max(99999999.99).nullish().transform(value => value ?? null)
  ),
});
export const morador = z.object({
  foto: fotoMorador,
  nome: text(150),
  cpf: z.string().trim().regex(/^(\d{11}|\d{3}\.\d{3}\.\d{3}-\d{2})$/)
    .transform(value => value.replace(/\D/g, '')),
  telefone: optionalText(30),
  email: optionalEmail,
  apartamento_id: z.preprocess(value => value === '' ? null : value,
    id.nullish().transform(value => value ?? null)),
  status: status.default('ativo'),
  data_entrada: optionalDate,
  data_saida: optionalDate,
}).refine(value => !value.data_entrada || !value.data_saida || value.data_saida >= value.data_entrada, {
  path: ['data_saida'], message: 'A saída deve ocorrer na data de entrada ou depois.',
});
export const usuario = z.object({
  nome: text(150),
  email: z.string().trim().pipe(email),
  senha,
  papel,
  status: status.default('ativo'),
});
export const editarUsuario = usuario.extend({ senha: senha.optional(), papel: papelCadastro });
export const trocarSenha = z.object({ senhaAtual: z.string().min(1).max(1024), novaSenha: senha });

export const validateBody = (schema: z.ZodType): RequestHandler => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    const campo = issue.path.join('.');
    const message = issue.code === 'custom' || campo === 'senha' || campo === 'novaSenha'
      ? issue.message : campo ? `Revise o campo ${campo}.` : 'Informe os dados do cadastro.';
    res.status(400).json({ error: message });
    return;
  }
  req.body = result.data;
  next();
};

const pagination = z.object({
  page: integer(1, 1000000).optional(),
  limit: integer(1, 100).optional(),
  status: z.string().max(20).optional(),
  busca: z.string().max(254).optional(),
  bloco_id: id.optional(),
  tipo: tipo.optional(),
  papel: papelCadastro.optional(),
});
export const validatePagination: RequestHandler = (req, res, next) => {
  if (!pagination.safeParse(req.query).success) {
    res.status(400).json({ error: 'Parâmetros de listagem inválidos.' });
    return;
  }
  next();
};

export const validateId: RequestHandler = (req, res, next) => {
  if (!id.safeParse(req.params.id).success) {
    res.status(400).json({ error: 'Identificador inválido.' });
    return;
  }
  next();
};
