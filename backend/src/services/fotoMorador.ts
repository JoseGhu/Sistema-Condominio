import { PoolConnection } from 'mysql2/promise';
import { z } from 'zod';

const maxBytes = 1024 * 1024;
export const fotoMorador = z.string().max(Math.ceil(maxBytes / 3) * 4)
  .regex(/^[A-Za-z0-9+/]+={0,2}$/)
  .transform(value => Buffer.from(value, 'base64'))
  .refine(value => value.length > 4 && value.length <= maxBytes &&
    value[0] === 0xff && value[1] === 0xd8 && value[2] === 0xff &&
    value.at(-2) === 0xff && value.at(-1) === 0xd9,
  'Envie uma foto JPEG de até 1 MB.')
  .nullish();

export async function salvarFoto(db: PoolConnection, id: number | string, foto: Buffer | null | undefined) {
  if (foto === undefined) return;
  if (foto === null) {
    await db.execute('DELETE FROM morador_fotos WHERE morador_id = ?', [id]);
    return;
  }
  await db.execute(
    'INSERT INTO morador_fotos (morador_id, imagem) VALUES (?, ?) ON DUPLICATE KEY UPDATE imagem = ?',
    [id, foto, foto]
  );
}
