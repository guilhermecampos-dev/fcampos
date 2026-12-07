// Detector de assinaturas e cobranças recorrentes.
// Função pura: recebe linhas já classificadas (tabela `transacoes`) e devolve a lista.
//
// Regra: mesmo serviço cobrado em 2+ meses diferentes, em intervalo mensal (20–40 dias),
// com valor parecido (±25%). Compras parceladas ficam de fora (já têm o próprio controle).
// Também lista "possíveis novas": serviço digital cobrado uma vez nos últimos 40 dias.

const CATEGORIAS_DIGITAIS = new Set(['09000000']);

/** Chave do serviço: tira prefixos de adquirente (DL*, EC*, HTM*), números e pontuação. */
export function chaveServico(texto = '') {
  const limpo = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/^[a-z]{1,4}\s*\*\s*/, '') // "dl*google" -> "google"
    .replace(/\*/g, ' ')
    .replace(/[^a-z ]+/g, ' ')
    .replace(/\b(com|br|ltda|sa|subscr|subscription|assinatura|pagamento|pix)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return limpo.split(' ').slice(0, 2).join(' ');
}

function diasEntre(a, b) {
  return Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
}

function mediana(nums) {
  const s = [...nums].sort((x, y) => x - y);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

function somarDias(data, dias) {
  return new Date(Date.parse(data) + dias * 864e5).toISOString().slice(0, 10);
}

export function detectarAssinaturas(linhas, { hoje = new Date().toISOString().slice(0, 10) } = {}) {
  const candidatas = linhas.filter(
    (l) => l.natureza === 'gasto' && !l.parcela_total && l.data && l.data <= hoje,
  );

  const grupos = new Map();
  for (const l of candidatas) {
    const chave = chaveServico(l.descricao || l.contraparte);
    if (!chave) continue;
    if (!grupos.has(chave)) grupos.set(chave, []);
    grupos.get(chave).push(l);
  }

  const assinaturas = [];
  const novas = [];
  for (const [chave, lista] of grupos) {
    lista.sort((a, b) => (a.data < b.data ? -1 : 1));
    // Uma cobrança por mês: fica a última de cada mês.
    const porMes = new Map();
    for (const l of lista) porMes.set(l.data.slice(0, 7), l);
    const mensais = [...porMes.values()];
    const ultima = mensais[mensais.length - 1];
    const valorAtual = -ultima.valor_centavos;

    if (mensais.length >= 2) {
      const intervalos = mensais.slice(1).map((l, i) => diasEntre(mensais[i].data, l.data));
      const intervalo = mediana(intervalos);
      const valores = mensais.map((l) => -l.valor_centavos);
      const valorTipico = mediana(valores);
      const parecidos = valores.filter((v) => Math.abs(v - valorTipico) <= valorTipico * 0.25).length;
      // Muitas compras no mesmo mês (ex.: delivery) não são assinatura.
      const comprasPorMes = lista.length / mensais.length;
      if (intervalo >= 20 && intervalo <= 40 && parecidos >= 2 && comprasPorMes <= 1.5) {
        const anterior = mensais[mensais.length - 2];
        const valorAnterior = -anterior.valor_centavos;
        assinaturas.push({
          servico: chave,
          descricao: ultima.descricao,
          categoria: ultima.categoria,
          valor_centavos: valorAtual,
          valor_anterior_centavos: valorAnterior,
          mudou_valor: Math.abs(valorAtual - valorAnterior) > Math.max(100, valorAnterior * 0.02),
          meses: mensais.length,
          ultima_cobranca: ultima.data,
          proxima_prevista: somarDias(ultima.data, intervalo),
          conta_id: ultima.conta_id,
          cartao_final: ultima.cartao_final,
        });
        continue;
      }
    }

    if (
      mensais.length === 1 &&
      lista.length === 1 &&
      CATEGORIAS_DIGITAIS.has(ultima.categoria_pluggy_id) &&
      diasEntre(ultima.data, hoje) <= 40
    ) {
      novas.push({
        servico: chave,
        descricao: ultima.descricao,
        categoria: ultima.categoria,
        valor_centavos: valorAtual,
        ultima_cobranca: ultima.data,
        conta_id: ultima.conta_id,
        cartao_final: ultima.cartao_final,
      });
    }
  }

  assinaturas.sort((a, b) => b.valor_centavos - a.valor_centavos);
  const total_mensal_centavos = assinaturas.reduce((s, a) => s + a.valor_centavos, 0);
  return { assinaturas, possiveis_novas: novas, total_mensal_centavos };
}
