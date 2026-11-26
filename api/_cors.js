const ORIGENS_PADRAO = [
  'https://desafio-primora.vercel.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173'
];

export function obterOrigensPermitidas() {
  const bruto = process.env.CORS_ORIGINS;
  if (!bruto) return ORIGENS_PADRAO;
  const lista = bruto.split(',').map((o) => o.trim()).filter(Boolean);
  return lista.length > 0 ? lista : ORIGENS_PADRAO;
}

export function aplicarCabecalhosApi(req, res) {
  const origens = obterOrigensPermitidas();
  const origin = req?.headers?.origin;
  if (origin && origens.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET');
  res.setHeader('Content-Type', 'application/json');
}
