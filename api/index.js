import { criarAplicativo } from '../server/app.js';
import { obterOrigensPermitidas } from './_cors.js';

// Cria a aplicação Express com suporte a Serverless na Vercel com origens permitidas explícitas
const app = criarAplicativo({ origens: obterOrigensPermitidas().join(',') });

export default app;
