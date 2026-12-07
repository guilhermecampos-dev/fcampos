// FCampos: telas. JavaScript puro, sem build.
// Rotas por hash: #/resumo, #/lancamentos, #/assinaturas, #/parcelas, #/ajustes

// ---------- Utilitários ----------

const $ = (sel, raiz = document) => raiz.querySelector(sel);
const tela = $('#tela');

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const reais = (centavos) => moeda.format((centavos || 0) / 100);
const reaisSemSinal = (centavos) => reais(Math.abs(centavos || 0));

// Só a primeira letra maiúscula ("dezembro de 2026" -> "Dezembro de 2026").
const inicialMaiuscula = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const dataCurta = (iso) => (iso ? new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '') : '—');
const dataLonga = (iso) =>
  inicialMaiuscula(new Date(iso + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }));
const dataHora = (iso) => (iso ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—');
const nomeMes = (mes) =>
  inicialMaiuscula(new Date(mes + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }));
const mesCurto = (mes) => new Date(mes + '-15T12:00:00').toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }).replace('.', '');

const hojeLocal = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });

function somarMes(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** "DL*GOOGLE GOOGLE" -> "Google Google"; "OPENAI *CHATGPT SUBSCR" -> "Openai Chatgpt Subscr". */
function nomeBonito(s) {
  let t = String(s || '').replace(/^[A-Z]{1,4}\s*\*\s*/, '').replace(/\*/g, ' ').replace(/\s+/g, ' ').trim();
  if (t && t === t.toUpperCase()) t = t.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());
  return t || s || '—';
}

const iniciais = (s) => (nomeBonito(s).match(/\p{L}/gu) || ['?']).slice(0, 2).join('').toUpperCase();

// Preferências do aparelho (mês e visão). Se o armazenamento falhar, segue sem.
const prefs = {
  ler(chave, padrao) {
    try { return localStorage.getItem('fcampos.' + chave) ?? padrao; } catch { return padrao; }
  },
  gravar(chave, valor) {
    try { localStorage.setItem('fcampos.' + chave, valor); } catch { /* sem armazenamento */ }
  },
};

const estado = {
  mes: hojeLocal().slice(0, 7),
  visao: prefs.ler('visao', ''),
};

function avisar(texto) {
  const el = $('#aviso');
  el.textContent = texto;
  el.classList.add('visivel');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => el.classList.remove('visivel'), 2600);
}

// ---------- API ----------

async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const headers = { 'content-type': 'application/json' };
  const token = prefs.ler('token', '');
  if (token) headers.authorization = `Bearer ${token}`;
  const resp = await fetch('/api' + caminho, { method: metodo, headers, body: corpo ? JSON.stringify(corpo) : undefined });
  if (resp.status === 401) {
    const novo = prompt('Esta instalação do FCampos pede uma senha de acesso (API_TOKEN):');
    if (novo) {
      prefs.gravar('token', novo);
      return api(caminho, { metodo, corpo });
    }
  }
  const dados = await resp.json().catch(() => ({}));
  if (!resp.ok) throw new Error(dados.erro || `Erro ${resp.status}`);
  return dados;
}

const comVisao = (params = {}) => {
  const p = new URLSearchParams(params);
  if (estado.visao) p.set('visao', estado.visao);
  return p.toString();
};

// ---------- Peças de interface ----------

function itemTransacao(t) {
  const interno = t.natureza === 'pagamento_fatura' || t.natureza === 'transferencia_interna';
  const classeValor = interno ? 'interno' : t.valor_centavos > 0 ? 'entrada' : '';
  const detalhes = [
    esc(t.categoria),
    esc(t.conta) + (t.cartao_final ? ` •${esc(t.cartao_final)}` : ''),
    t.pessoa ? esc(t.pessoa) : null,
  ].filter(Boolean).join(' · ');
  const selos = [
    t.parcela_total ? `<span class="selo">${t.parcela_numero}/${t.parcela_total}</span>` : '',
    t.status === 'PENDING' ? '<span class="selo laranja">pendente</span>' : '',
    t.natureza === 'pagamento_fatura' ? '<span class="selo">fatura</span>' : '',
    t.natureza === 'transferencia_interna' ? '<span class="selo">entre contas</span>' : '',
    t.natureza === 'estorno' ? '<span class="selo verde">estorno</span>' : '',
  ].join(' ');
  return `
    <button class="item" data-transacao="${esc(t.id)}">
      <span class="bolinha ${esc(t.natureza)}">${esc(iniciais(t.contraparte || t.descricao))}</span>
      <span style="min-width:0">
        <div class="titulo">${esc(nomeBonito(t.contraparte || t.descricao))} ${selos}</div>
        <div class="detalhe">${detalhes}${t.observacao ? ' · ' + esc(t.observacao) : ''}</div>
      </span>
      <span class="direita num ${classeValor}">${t.valor_centavos > 0 ? '+' : ''}${reais(t.valor_centavos)}</span>
    </button>`;
}

function barras(linhas, { total, classe = '' } = {}) {
  if (!linhas.length) return '<div class="vazio">Nada por aqui neste mês.</div>';
  const max = Math.max(...linhas.map((l) => l.valor), 1);
  return `<div class="barras">${linhas
    .map(
      (l) => `
      <div class="barra-linha ${classe}">
        <span>${esc(l.rotulo)}${l.qtd ? `<span class="q">${l.qtd}×</span>` : ''}</span>
        <span class="num">${reais(l.valor)}${total ? ` <span class="q">${Math.round((100 * l.valor) / total)}%</span>` : ''}</span>
        <span class="trilho"><span class="cheio" style="width:${Math.max(2, (100 * l.valor) / max)}%"></span></span>
      </div>`,
    )
    .join('')}</div>`;
}

const carregando = () => (tela.innerHTML = '<div class="carregando">Carregando…</div>');
const falhou = (e) => (tela.innerHTML = `<div class="erro">Não consegui carregar: ${esc(e.message)}</div>`);

// ---------- Telas ----------

async function telaResumo() {
  const [r, ass, ult] = await Promise.all([
    api('/resumo?' + comVisao({ mes: estado.mes })),
    api('/assinaturas?' + comVisao()),
    api('/transacoes?' + comVisao({ mes: estado.mes, limite: 8 })),
  ]);

  const dif = r.gastos_mes_anterior_centavos ? (r.gastos_centavos - r.gastos_mes_anterior_centavos) / r.gastos_mes_anterior_centavos : null;
  const comparacao =
    dif === null
      ? 'sem dados do mês anterior'
      : `<span class="${dif > 0 ? 'laranja' : 'verde'}">${dif > 0 ? '▲' : '▼'} ${Math.abs(Math.round(dif * 100))}%</span> vs ${mesCurto(r.mes_anterior)}`;

  // Top 7 categorias + "Outras"
  const cats = r.por_categoria.map((c) => ({ rotulo: c.categoria, valor: c.total, qtd: c.qtd }));
  const topo = cats.slice(0, 7);
  const resto = cats.slice(7).reduce((s, c) => s + c.valor, 0);
  if (resto > 0) topo.push({ rotulo: 'Outras', valor: resto });

  const proximas = [...ass.assinaturas].sort((a, b) => (a.proxima_prevista < b.proxima_prevista ? -1 : 1)).slice(0, 4);

  tela.innerHTML = `
    <h1>Resumo</h1>
    <p class="sub">${esc(nomeMes(r.mes))}${estado.visao ? ` · visão ${esc(estado.visao)}` : ''}</p>

    <section class="grade kpis">
      <div class="cartao kpi destaque">
        <div class="rotulo">Gastos do mês</div>
        <div class="valor num">${reais(r.gastos_centavos)}</div>
        <div class="nota">${comparacao}</div>
      </div>
      <div class="cartao kpi">
        <div class="rotulo">Entradas</div>
        <div class="valor num verde">${reais(r.entradas_centavos)}</div>
        <div class="nota">sem contar transferências suas</div>
      </div>
      <div class="cartao kpi">
        <div class="rotulo">Saldo do mês</div>
        <div class="valor num ${r.saldo_do_mes_centavos < 0 ? 'laranja' : 'verde'}">${reais(r.saldo_do_mes_centavos)}</div>
        <div class="nota">${r.qtd_gastos} gastos${r.qtd_pendentes ? ` · ${r.qtd_pendentes} pendentes` : ''}</div>
      </div>
      <div class="cartao kpi">
        <div class="rotulo">Rendimentos</div>
        <div class="valor num">${reais(r.rendimentos_centavos)}</div>
        <div class="nota">dinheiro parado rendendo</div>
      </div>
    </section>

    <section class="grade duas">
      <div class="grade">
        <div class="cartao">
          <div class="cartao-cab"><h2>Para onde foi o dinheiro</h2></div>
          ${barras(topo, { total: r.gastos_centavos })}
        </div>
        <div class="cartao">
          <div class="cartao-cab"><h2>Últimos lançamentos</h2><a href="#/lancamentos">Ver todos</a></div>
          <div class="lista">${ult.length ? ult.map(itemTransacao).join('') : '<div class="vazio">Sem lançamentos neste mês.</div>'}</div>
        </div>
      </div>
      <div class="grade">
        <div class="cartao">
          <div class="cartao-cab"><h2>Assinaturas</h2><a href="#/assinaturas">Ver todas</a></div>
          <div class="kpi"><div class="valor num">${reais(ass.total_mensal_centavos)}<span class="suave" style="font-size:14px;font-weight:500"> /mês</span></div></div>
          <div class="lista" style="margin-top:8px">
            ${proximas
              .map(
                (a) => `<div class="item">
                  <span class="bolinha">${esc(iniciais(a.descricao))}</span>
                  <span style="min-width:0"><div class="titulo">${esc(nomeBonito(a.descricao))}</div>
                  <div class="detalhe">próxima ~${dataCurta(a.proxima_prevista)}</div></span>
                  <span class="direita num">${reais(a.valor_centavos)}</span></div>`,
              )
              .join('')}
          </div>
          ${ass.possiveis_novas.length ? `<p class="detalhe" style="margin:10px 0 0"><span class="selo laranja">${ass.possiveis_novas.length} nova(s)?</span> cobrança digital que apareceu agora</p>` : ''}
        </div>
        <div class="cartao">
          <div class="cartao-cab"><h2>Por pessoa</h2><a href="#/ajustes">Definir cartões</a></div>
          ${barras(r.por_pessoa.map((p) => ({ rotulo: p.pessoa, valor: p.total, qtd: p.qtd })), { classe: 'laranja-barra' })}
        </div>
        <div class="cartao">
          <div class="cartao-cab"><h2>Por conta</h2></div>
          ${barras(r.por_conta.map((c) => ({ rotulo: `${c.conta}${c.tipo === 'CREDIT' ? ' (cartão)' : ''}`, valor: c.total, qtd: c.qtd })))}
        </div>
      </div>
    </section>`;
}

const FILTROS = [
  { id: 'gasto', rotulo: 'Gastos' },
  { id: 'receita', rotulo: 'Entradas' },
  { id: '', rotulo: 'Tudo' },
  { id: 'pagamento_fatura', rotulo: 'Faturas' },
  { id: 'transferencia_interna', rotulo: 'Entre contas' },
  { id: 'rendimento', rotulo: 'Rendimentos' },
];
let filtroNatureza = 'gasto';
let textoBusca = '';

async function telaLancamentos() {
  const params = { mes: estado.mes, limite: 1000 };
  if (filtroNatureza) params.natureza = filtroNatureza;
  const lista = await api('/transacoes?' + comVisao(params));

  const desenhar = () => {
    const termo = textoBusca.trim().toLowerCase();
    const filtrada = termo
      ? lista.filter((t) => [t.descricao, t.contraparte, t.categoria, t.pessoa, t.observacao].join(' ').toLowerCase().includes(termo))
      : lista;
    const total = filtrada.reduce((s, t) => s + t.valor_centavos, 0);

    const porDia = new Map();
    for (const t of filtrada) {
      if (!porDia.has(t.data)) porDia.set(t.data, []);
      porDia.get(t.data).push(t);
    }
    $('#lista-lanc').innerHTML = filtrada.length
      ? `<p class="sub" style="margin:0 0 4px">${filtrada.length} lançamentos · total <strong class="num">${reais(total)}</strong></p>` +
        [...porDia]
          .map(
            ([dia, ts]) => `
          <div class="dia"><span>${esc(dataLonga(dia))}</span><span class="num">${reais(ts.reduce((s, t) => s + t.valor_centavos, 0))}</span></div>
          <div class="cartao" style="padding:4px 12px"><div class="lista">${ts.map(itemTransacao).join('')}</div></div>`,
          )
          .join('')
      : '<div class="cartao vazio">Nenhum lançamento com esse filtro.</div>';
  };

  tela.innerHTML = `
    <h1>Lançamentos</h1>
    <p class="sub">${esc(nomeMes(estado.mes))} · toque num lançamento para dizer de quem é ou mudar a categoria</p>
    <div class="filtros">
      ${FILTROS.map((f) => `<button class="chip ${f.id === filtroNatureza ? 'ativo' : ''}" data-filtro="${f.id}">${f.rotulo}</button>`).join('')}
      <input class="busca" id="busca" type="search" placeholder="Buscar (ifood, farmácia…)" value="${esc(textoBusca)}">
    </div>
    <div id="lista-lanc"></div>`;

  tela.querySelectorAll('[data-filtro]').forEach((b) =>
    b.addEventListener('click', () => {
      filtroNatureza = b.dataset.filtro;
      render();
    }),
  );
  $('#busca').addEventListener('input', (e) => {
    textoBusca = e.target.value;
    desenhar();
  });
  desenhar();
}

async function telaAssinaturas() {
  const r = await api('/assinaturas?' + comVisao());
  const card = (a, nova = false) => `
    <div class="item">
      <span class="bolinha">${esc(iniciais(a.descricao))}</span>
      <span style="min-width:0">
        <div class="titulo">${esc(nomeBonito(a.descricao))}
          ${nova ? '<span class="selo laranja">nova?</span>' : ''}
          ${a.mudou_valor ? `<span class="selo laranja">era ${reais(a.valor_anterior_centavos)}</span>` : ''}</div>
        <div class="detalhe">${esc(a.categoria)}${a.cartao_final ? ` · cartão •${esc(a.cartao_final)}` : ''} ·
          ${nova ? `cobrada em ${dataCurta(a.ultima_cobranca)}` : `${a.meses} meses · próxima ~${dataCurta(a.proxima_prevista)}`}
          · <button class="link" data-ignorar="${esc(a.servico)}">não é assinatura</button></div>
      </span>
      <span class="direita num">${reais(a.valor_centavos)}${nova ? '' : '<small>/mês</small>'}</span>
    </div>`;

  tela.innerHTML = `
    <div class="heroi">
      <div>
        <h1>Assinaturas</h1>
        <p class="sub" style="margin:0">Cobranças que se repetem todo mês, achadas automaticamente nos últimos 6 meses.</p>
      </div>
      <div style="text-align:right"><div class="suave">Total por mês</div><div class="valor num verde">${reais(r.total_mensal_centavos)}</div>
      <div class="suave">≈ ${reais(r.total_mensal_centavos * 12)} por ano</div></div>
    </div>
    ${r.possiveis_novas.length ? `<div class="cartao" style="margin-bottom:16px;border-color:#5a3410"><div class="cartao-cab"><h2 class="laranja">Apareceu agora</h2></div><div class="lista">${r.possiveis_novas.map((a) => card(a, true)).join('')}</div></div>` : ''}
    <div class="cartao">
      <div class="lista">${r.assinaturas.length ? r.assinaturas.map((a) => card(a)).join('') : '<div class="vazio">Nenhuma assinatura recorrente encontrada.</div>'}</div>
    </div>
    ${r.ignoradas.length ? `<p class="sub" style="margin-top:16px">Ignoradas: ${r.ignoradas.map((s) => `${esc(s)} <button class="link" data-restaurar="${esc(s)}">restaurar</button>`).join(' · ')}</p>` : ''}`;

  tela.querySelectorAll('[data-ignorar]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api('/assinaturas/ignorar', { metodo: 'POST', corpo: { servico: b.dataset.ignorar } });
      avisar('Ok, não conta mais como assinatura.');
      render();
    }),
  );
  tela.querySelectorAll('[data-restaurar]').forEach((b) =>
    b.addEventListener('click', async () => {
      await api('/assinaturas/restaurar', { metodo: 'POST', corpo: { servico: b.dataset.restaurar } });
      render();
    }),
  );
}

async function telaParcelas() {
  const r = await api('/parcelas?' + comVisao());
  const total = r.compras.reduce((s, c) => s + c.total_restante, 0);
  tela.innerHTML = `
    <div class="heroi">
      <div><h1>Parcelas</h1><p class="sub" style="margin:0">O que já está comprometido nas próximas faturas.</p></div>
      <div style="text-align:right"><div class="suave">Falta pagar</div><div class="valor num laranja">${reais(total)}</div></div>
    </div>
    <section class="grade duas">
      <div class="cartao">
        <div class="cartao-cab"><h2>Por fatura</h2></div>
        ${barras(r.por_fatura.map((f) => ({ rotulo: f.fatura_mes ? nomeMes(f.fatura_mes) : 'sem data', valor: f.total, qtd: f.qtd })), { classe: 'laranja-barra' })}
      </div>
      <div class="cartao">
        <div class="cartao-cab"><h2>Compras parceladas</h2></div>
        <div class="lista">${
          r.compras.length
            ? r.compras
                .map(
                  (c) => `<div class="item">
              <span class="bolinha">${esc(iniciais(c.descricao))}</span>
              <span style="min-width:0"><div class="titulo">${esc(nomeBonito(c.descricao))}</div>
              <div class="detalhe">próxima ${c.proxima_parcela}/${c.parcela_total} · ${reais(c.valor_parcela)} · termina ${c.ultima_fatura ? esc(mesCurto(c.ultima_fatura)) : '—'}${c.cartao_final ? ` · •${esc(c.cartao_final)}` : ''}</div></span>
              <span class="direita num">${reais(c.total_restante)}<small>${c.restantes} restantes</small></span></div>`,
                )
                .join('')
            : '<div class="vazio">Nenhuma parcela em aberto.</div>'
        }</div>
      </div>
    </section>`;
}

async function telaAjustes() {
  const [st, contas, cartoes] = await Promise.all([api('/status'), api('/contas'), api('/cartoes')]);
  const pessoas = [...new Set(cartoes.map((c) => c.pessoa).filter(Boolean))];
  const ult = st.ultima_sincronizacao;

  tela.innerHTML = `
    <h1>Ajustes</h1>
    <p class="sub">Conexões, contas e de quem é cada cartão.</p>
    <datalist id="pessoas">${pessoas.map((p) => `<option value="${esc(p)}">`).join('')}</datalist>

    <section class="grade">
      <div class="cartao">
        <div class="cartao-cab"><h2>Conexão com os bancos</h2><button class="botao pequeno" id="sincronizar">Sincronizar agora</button></div>
        <div class="lista">
          ${st.itens
            .map(
              (i) => `<div class="item">
              <span class="bolinha ${i.status === 'UPDATED' ? 'receita' : 'gasto'}">${i.status === 'UPDATED' ? '✓' : '!'}</span>
              <span style="min-width:0"><div class="titulo">${esc(i.conector || 'Conexão')} <span class="selo ${i.status === 'UPDATED' ? 'verde' : 'laranja'}">${esc(i.status)}</span></div>
              <div class="detalhe">banco lido em ${dataHora(i.atualizado_banco)} · autorização até ${i.consentimento_ate ? new Date(i.consentimento_ate).toLocaleDateString('pt-BR') : '—'}</div></span>
              <span></span></div>`,
            )
            .join('') || '<div class="vazio">Nenhuma conexão ainda. Rode uma sincronização.</div>'}
        </div>
        <p class="detalhe" style="margin:10px 0 0">${ult ? `Última sincronização: ${dataHora(ult.inicio)} · ${ult.ok ? '<span class="verde">ok</span>' : `<span class="laranja">falhou: ${esc(ult.erro || '')}</span>`}` : 'Ainda não sincronizou.'} A sincronização automática roda às 6h e às 18h.</p>
      </div>

      <div class="cartao">
        <div class="cartao-cab"><h2>Contas</h2></div>
        <p class="detalhe" style="margin-top:-6px">Marque a conta compartilhada do casal como <strong>Casa</strong> para ela aparecer na visão Casa.</p>
        ${contas
          .map(
            (c) => `<div class="linha-form" data-conta="${esc(c.id)}">
            <div><div class="titulo">${esc(c.nome)} ${c.tipo === 'CREDIT' ? '<span class="selo">cartão</span>' : '<span class="selo">conta</span>'}</div>
              <div class="detalhe">${c.tipo === 'CREDIT' ? `fatura ${reais(c.saldo_centavos)} · limite livre ${reais(c.limite_disponivel_centavos)}` : `saldo ${reais(c.saldo_centavos)}`}</div></div>
            <input name="apelido" placeholder="Apelido" value="${esc(c.apelido || '')}" aria-label="Apelido">
            <select name="visao" aria-label="Visão">
              <option value="pessoal" ${c.visao === 'pessoal' ? 'selected' : ''}>Pessoal</option>
              <option value="casa" ${c.visao === 'casa' ? 'selected' : ''}>Casa</option>
            </select>
            <button class="botao secundario pequeno">Salvar</button>
          </div>`,
          )
          .join('')}
      </div>

      <div class="cartao">
        <div class="cartao-cab"><h2>Cartões</h2></div>
        <p class="detalhe" style="margin-top:-6px">Cada cartão (físico ou virtual) tem um final. Diga de quem é para o app separar os gastos por pessoa.</p>
        ${cartoes
          .map(
            (c) => `<div class="linha-form" data-cartao="${esc(c.final)}">
            <div><div class="titulo">•••• ${esc(c.final)}</div><div class="detalhe">${c.qtd} compras · última ${dataCurta(c.ultima_compra)}</div></div>
            <input name="pessoa" list="pessoas" placeholder="De quem é?" value="${esc(c.pessoa || '')}" aria-label="Pessoa">
            <input name="apelido" placeholder="Apelido (ex.: virtual)" value="${esc(c.apelido || '')}" aria-label="Apelido">
            <button class="botao secundario pequeno">Salvar</button>
          </div>`,
          )
          .join('') || '<div class="vazio">Nenhum cartão encontrado.</div>'}
      </div>
    </section>`;

  $('#sincronizar').addEventListener('click', sincronizar);
  tela.querySelectorAll('[data-conta]').forEach((linha) =>
    $('button', linha).addEventListener('click', async () => {
      await api('/contas/' + encodeURIComponent(linha.dataset.conta), {
        metodo: 'PATCH',
        corpo: { apelido: $('[name=apelido]', linha).value.trim(), visao: $('[name=visao]', linha).value },
      });
      avisar('Conta salva.');
    }),
  );
  tela.querySelectorAll('[data-cartao]').forEach((linha) =>
    $('button', linha).addEventListener('click', async () => {
      await api('/cartoes/' + linha.dataset.cartao, {
        metodo: 'PUT',
        corpo: { pessoa: $('[name=pessoa]', linha).value.trim(), apelido: $('[name=apelido]', linha).value.trim() },
      });
      avisar('Cartão salvo.');
    }),
  );
}

// ---------- Editar lançamento ----------

let cacheCategorias = null;

async function abrirTransacao(id) {
  const lista = await api('/transacoes?' + new URLSearchParams({ mes: estado.mes, limite: 1000, futuras: '1', incluir_rendimentos: '1' }));
  const t = lista.find((x) => x.id === id);
  if (!t) return;
  cacheCategorias ??= await api('/categorias');
  const dlg = $('#dialogo');
  dlg.innerHTML = `
    <form method="dialog" id="form-transacao">
      <h2>${esc(nomeBonito(t.contraparte || t.descricao))}</h2>
      <p class="detalhe" style="margin:0 0 16px">${esc(t.descricao)}<br>${esc(dataLonga(t.data))} · <strong class="num">${reais(t.valor_centavos)}</strong> · ${esc(t.conta)}${t.cartao_final ? ' •' + esc(t.cartao_final) : ''}</p>
      <div class="campo"><label for="f-pessoa">De quem é</label>
        <input id="f-pessoa" name="pessoa" list="f-pessoas" value="${esc(t.pessoa || '')}" placeholder="Ex.: Guilherme, Esposa, Casa"></div>
      <datalist id="f-pessoas"><option value="Casa"></datalist>
      <div class="campo"><label for="f-categoria">Categoria</label>
        <input id="f-categoria" name="categoria" list="f-categorias" value="${esc(t.categoria || '')}"></div>
      <datalist id="f-categorias">${cacheCategorias.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      <div class="campo"><label for="f-obs">Observação</label>
        <input id="f-obs" name="observacao" value="${esc(t.observacao || '')}" placeholder="Opcional"></div>
      <div class="acoes">
        <button class="botao secundario" value="cancelar">Cancelar</button>
        <button class="botao" value="salvar">Salvar</button>
      </div>
    </form>`;
  dlg.showModal();
  dlg.addEventListener(
    'close',
    async () => {
      if (dlg.returnValue !== 'salvar') return;
      const f = $('#form-transacao');
      const categoria = f.categoria.value.trim();
      await api('/transacoes/' + encodeURIComponent(id), {
        metodo: 'PATCH',
        corpo: {
          pessoa: f.pessoa.value.trim(),
          // Só grava categoria manual se mudou.
          categoria_manual: categoria && categoria !== t.categoria ? categoria : null,
          observacao: f.observacao.value.trim(),
        },
      });
      if (categoria && !cacheCategorias.includes(categoria)) cacheCategorias.push(categoria);
      avisar('Lançamento atualizado.');
      render();
    },
    { once: true },
  );
}

tela.addEventListener('click', (e) => {
  const b = e.target.closest('[data-transacao]');
  if (b) abrirTransacao(b.dataset.transacao).catch((err) => avisar(err.message));
});

// ---------- Sincronização e status ----------

async function sincronizar() {
  const b = $('#sincronizar');
  if (b) { b.disabled = true; b.textContent = 'Sincronizando…'; }
  try {
    const r = await api('/sincronizar', { metodo: 'POST' });
    avisar(r.ok ? `Sincronizado: ${r.transacoes} lançamentos lidos.` : `Falhou: ${r.erro}`);
  } catch (e) {
    avisar('Falhou: ' + e.message);
  }
  atualizarStatus();
  render();
}

async function atualizarStatus() {
  try {
    const st = await api('/status');
    const u = st.ultima_sincronizacao;
    $('#sync-status').innerHTML = u
      ? `${u.ok ? '<span class="verde">●</span>' : '<span class="laranja">●</span>'} Atualizado ${dataHora(u.inicio)}`
      : 'Ainda não sincronizado';
  } catch { /* mostra nada */ }
}

// ---------- Roteamento ----------

const TELAS = {
  resumo: telaResumo,
  lancamentos: telaLancamentos,
  assinaturas: telaAssinaturas,
  parcelas: telaParcelas,
  ajustes: telaAjustes,
};
const USA_MES = new Set(['resumo', 'lancamentos']);
const USA_VISAO = new Set(['resumo', 'lancamentos', 'assinaturas', 'parcelas']);

let renderAtual = 0;
async function render() {
  const rota = location.hash.replace('#/', '') || 'resumo';
  const fn = TELAS[rota] || telaResumo;
  document.querySelectorAll('#nav a').forEach((a) => a.classList.toggle('ativo', a.dataset.rota === rota));
  $('#seletor-mes').style.visibility = USA_MES.has(rota) ? 'visible' : 'hidden';
  $('#seletor-visao').style.visibility = USA_VISAO.has(rota) ? 'visible' : 'hidden';
  $('.topo').classList.toggle('escondido', !USA_MES.has(rota) && !USA_VISAO.has(rota));
  $('#mes-rotulo').textContent = nomeMes(estado.mes);
  document.querySelectorAll('#seletor-visao button').forEach((b) => b.classList.toggle('ativo', b.dataset.visao === estado.visao));

  const id = ++renderAtual;
  if (!tela.children.length || tela.dataset.rota !== rota) carregando();
  tela.dataset.rota = rota;
  try {
    await fn();
  } catch (e) {
    if (id === renderAtual) falhou(e);
  }
}

document.querySelectorAll('[data-mes]').forEach((b) =>
  b.addEventListener('click', () => {
    estado.mes = somarMes(estado.mes, Number(b.dataset.mes));
    render();
  }),
);
document.querySelectorAll('[data-visao]').forEach((b) =>
  b.addEventListener('click', () => {
    estado.visao = b.dataset.visao;
    prefs.gravar('visao', estado.visao);
    render();
  }),
);
window.addEventListener('hashchange', render);

render();
atualizarStatus();
