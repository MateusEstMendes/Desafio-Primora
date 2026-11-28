import { THEME_TOKENS } from '../src/utils/themeTokens.js';
import { percentual } from './dados.js';

export function perfilTemporal(modo, tema) {
  const cores = THEME_TOKENS[tema];
  const score = modo === 'score';
  const compacto = modo === 'regional';
  const tendencia = modo === 'tendencia';
  const series = [{
    chave: score ? 'score' : 'engajamento',
    nome: score ? 'Score' : 'Engajamento',
    cor: cores.brandPrimary
  }];
  if (tendencia) series.push({ chave: 'conversao', nome: 'Conversão', cor: cores.brandCyan, tracejada: true });

  return {
    cores,
    series,
    tendencia,
    compacto,
    altura: compacto ? 116 : 246,
    formato: score ? (valor) => `${valor} pts` : percentual,
    marcas: score ? [0, 40, 70, 100] : compacto ? [0, 50, 100] : [0, 25, 50, 75, 100],
    limites: score ? [40, 70] : [],
    faixas: score ? [
      { min: 0, max: 40, cor: cores.statusCriticalSoft },
      { min: 40, max: 70, cor: cores.statusWarningSoft },
      { min: 70, max: 100, cor: cores.statusSuccessSoft }
    ] : []
  };
}
