import { dataset } from '../server/dataset.js';
import { aplicarCabecalhosApi } from './_cors.js';

export default function handler(req, res) {
  aplicarCabecalhosApi(req, res);
  if (req?.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req?.method && req.method !== 'GET') {
    return res.status(405).json({ error: 'Método não permitido.' });
  }
  return res.status(200).json(dataset.clientes);
}
