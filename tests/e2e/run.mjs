/**
 * Teste ponta a ponta com três contas reais (emuladores do Firebase):
 *   1. o mestre cria a mesa;
 *   2. o jogador entra pelo convite, cria e vincula a ficha;
 *   3. PV/PD e histórico aparecem nos dois navegadores em tempo real;
 *   4. uma terceira conta sem vínculo tem o acesso negado;
 *   5. ao remover o jogador, o acesso compartilhado termina e a ficha fica com o titular.
 *
 * Uso: npm run test:e2e   (sobe os emuladores e o Vite automaticamente)
 */
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
let playwright;
try {
  playwright = require('playwright');
} catch {
  playwright = require('@playwright/test');
}
const { chromium, devices } = playwright;

const PORTA = 5199;
const BASE = `http://127.0.0.1:${PORTA}/`;
const PASTA = 'tests/e2e/screenshots';
mkdirSync(PASTA, { recursive: true });

const vite = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--mode', 'emulator', '--port', String(PORTA), '--strictPort', '--host', '127.0.0.1'], {
  stdio: ['ignore', 'pipe', 'pipe'],
});
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('Vite não iniciou')), 60000);
  vite.stdout.on('data', (d) => {
    if (String(d).includes('Local')) {
      clearTimeout(t);
      resolve();
    }
  });
  vite.on('exit', (c) => reject(new Error(`Vite saiu com código ${c}`)));
});

const passos = [];
const passo = async (nome, fn) => {
  const inicio = Date.now();
  try {
    await fn();
    passos.push(`✔ ${nome} (${Date.now() - inicio} ms)`);
    console.log(`✔ ${nome}`);
  } catch (e) {
    console.log(`✘ ${nome}`);
    throw e;
  }
};

const navegador = await chromium.launch();
let codigoSaida = 1;
const sufixo = Date.now().toString(36);
const contas = {
  mestre: { nome: 'Mestra Helena', email: `mestre-${sufixo}@teste.dev`, senha: 'segredo123' },
  jogador: { nome: 'Ana Ribeiro', email: `jogador-${sufixo}@teste.dev`, senha: 'segredo123' },
  intruso: { nome: 'Intruso', email: `intruso-${sufixo}@teste.dev`, senha: 'segredo123' },
};

async function novaPagina(opcoes = { viewport: { width: 1440, height: 900 } }) {
  const ctx = await navegador.newContext({ ...opcoes, locale: 'pt-BR' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('  [erro na página]', e.message));
  return page;
}

async function cadastrar(page, conta) {
  await page.goto(`${BASE}#/entrar`);
  await page.getByRole('tab', { name: 'Criar conta' }).click();
  await page.getByLabel('Seu nome').fill(conta.nome);
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: true }).fill(conta.senha);
  await page.getByLabel('Confirme a senha').fill(conta.senha);
  await page.getByRole('button', { name: 'Criar conta' }).last().click();
  await page.getByRole('heading', { name: 'Paranormal Sheets' }).waitFor();
}

const valorRecurso = (escopo, recurso) => escopo.locator(`[data-recurso="${recurso}"] [data-valor-atual]`).first();

try {
  const pm = await novaPagina();
  const pj = await novaPagina();
  const px = await novaPagina();

  await passo('tela de acesso em pt-BR e idioma da página', async () => {
    await pm.goto(`${BASE}#/entrar`);
    assert.equal(await pm.locator('html').getAttribute('lang'), 'pt-BR');
    await pm.getByText('Acessar os arquivos').waitFor();
    await pm.screenshot({ path: `${PASTA}/01-entrar.png` });
    await pm.getByLabel('E-mail').fill('ninguem@teste.dev');
    await pm.getByLabel('Senha', { exact: true }).fill('errada1');
    await pm.getByRole('button', { name: 'Entrar' }).last().click();
    await pm.getByText('E-mail ou senha incorretos.').waitFor();
  });

  await passo('cadastro das três contas', async () => {
    await cadastrar(pm, contas.mestre);
    await cadastrar(pj, contas.jogador);
    await cadastrar(px, contas.intruso);
    await pm.getByText(`Olá, ${contas.mestre.nome}.`, { exact: false }).waitFor();
    await pm.screenshot({ path: `${PASTA}/02-inicio.png` });
  });

  await passo('jogador cria um modelo de regras de teste (JSON)', async () => {
    // Dados genéricos de TESTE — não são regras do Alpha.
    const modelo = {
      nome: 'Modelo de teste E2E (não oficial)',
      fonte: 'Gerado pelo teste automatizado',
      atributos: [1, 2, 3, 4, 5].map((n) => ({ id: `a${n}`, nome: `Atributo de teste ${n}`, sigla: `AT${n}` })),
      pericias: [1, 2, 3, 4, 5, 6].map((n) => ({ id: `p${n}`, nome: `Perícia de teste ${n}`, atributoId: `a${((n - 1) % 5) + 1}` })),
      vocacoes: ['Vocação de teste'],
      perfis: ['Perfil de teste'],
    };
    await pj.goto(`${BASE}#/modelos`);
    await pj.getByRole('button', { name: 'Importar JSON' }).click();
    await pj.locator('textarea').fill(JSON.stringify(modelo));
    await pj.getByRole('button', { name: 'Importar', exact: true }).click();
    await pj.getByText('Modelo salvo.').waitFor();
    await pj.getByRole('button', { name: /Modelo de teste E2E/ }).click();
    await pj.getByRole('heading', { name: 'Modelo de teste E2E (não oficial)' }).waitFor();
    await pj.screenshot({ path: `${PASTA}/03-modelos.png`, fullPage: false });
  });

  let codigo = '';
  let mesaId = '';
  await passo('mestre cria a mesa (vira MESTRE) e recebe o código', async () => {
    await pm.goto(`${BASE}#/mesas/nova`);
    await pm.getByLabel('Nome da campanha').fill('Arquivo Sombrio');
    await pm.getByLabel('Descrição').fill('Investigações na zona portuária. Sessões às sextas, 20h.');
    await pm.getByLabel('Máximo de jogadores').fill('4');
    await pm.getByRole('button', { name: 'Criar mesa' }).click();
    await pm.locator('[data-codigo-convite]').waitFor();
    codigo = (await pm.locator('[data-codigo-convite]').innerText()).trim();
    mesaId = pm.url().split('/mesas/')[1];
    assert.match(codigo, /^[A-Z0-9]{8}$/);
    await pm.getByText('Painel da mesa — você é o mestre').waitFor();
  });

  await passo('intruso não acessa a mesa sem convite', async () => {
    await px.goto(`${BASE}#/mesas/${mesaId}`);
    await px.getByText('Mesa indisponível').waitFor();
  });

  let pid = '';
  await passo('jogador entra por convite e cria a ficha vinculada', async () => {
    await pj.goto(`${BASE}#/mesas/entrar?codigo=${codigo}`);
    await pj.getByRole('button', { name: 'Procurar mesa' }).click();
    await pj.getByText('Arquivo Sombrio').waitFor();
    await pj.getByRole('button', { name: 'Entrar na mesa' }).click();
    await pj.getByText('Sua ficha nesta mesa').waitFor();
    await pj.getByRole('link', { name: 'Criar nova ficha para esta campanha' }).click();
    await pj.getByLabel('Nome do personagem').fill('Ronan Vasconcelos');
    await pj.getByLabel('Modelo de regras').selectOption({ label: 'Modelo de teste E2E (não oficial)' });
    await pj.getByLabel('PV máximo').fill('30');
    await pj.getByLabel('PD máximo').fill('15');
    await pj.getByRole('button', { name: 'Criar ficha' }).click();
    await pj.locator('[data-nome-personagem]').waitFor();
    pid = pj.url().split('/fichas/')[1];
    assert.ok(pid);
    assert.equal(await valorRecurso(pj, 'pv').innerText(), '30');
  });

  await passo('jogador envia retrato (comprimido ≤ 100 KiB) e edita a ficha com salvamento automático', async () => {
    const imagem = await pm.screenshot({ type: 'png' }); // imagem grande qualquer
    await pj.locator('[data-entrada-imagem]').first().setInputFiles({ name: 'retrato.png', mimeType: 'image/png', buffer: imagem });
    await pj.getByText(/Imagem salva \(\d+ KiB\)/).waitFor();
    await pj.locator('img[alt="Retrato de Ronan Vasconcelos"]').first().waitFor();
    await pj.getByLabel('Apelido (opcional)').fill('Corvo');
    await pj.getByLabel('Vocação').fill('Vocação de teste');
    // Atributo: seletor de cinco dados, com a classificação ao lado.
    const grupoA1 = pj.getByRole('radiogroup', { name: 'Dado de Atributo de teste 1' });
    assert.equal(await grupoA1.getByRole('radio').count(), 5);
    assert.deepEqual(await grupoA1.getByRole('radio').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label'))), [
      'd4 — Abaixo da média',
      'd6 — Média humana',
      'd8 — Acima da média',
      'd10 — Muito acima da média',
      'd12 — Ápice humano',
    ]);
    await grupoA1.getByRole('radio', { name: 'd8 — Acima da média' }).click();
    await pj.locator('[data-atributo="a1"]').getByText('Uma pessoa talentosa ou treinada.').waitFor();
    // Perícia: começa em d4 (Destreinado); d8 = Especialista e conta como treinada.
    const grupoP1 = pj.getByRole('radiogroup', { name: 'Dado de Perícia de teste 1' });
    assert.equal(await grupoP1.getByRole('radio', { name: 'd4 — Destreinado' }).getAttribute('aria-checked'), 'true');
    assert.equal(await pj.locator('[data-pericia="p1"] [data-treinada]').count(), 0);
    await grupoP1.getByRole('radio', { name: 'd8 — Especialista' }).click();
    await pj.locator('[data-pericia="p1"]').getByText('d8 · Especialista').waitFor();
    await pj.locator('[data-pericia="p1"] [data-treinada]').waitFor();
    await pj.locator('[data-contagem-treinadas="1"]').waitFor();
    await pj.locator('[data-estado-salvamento="salvo"]').waitFor({ timeout: 10000 });
    await pj.getByRole('tab', { name: 'Habilidades' }).click();
    await pj.getByRole('button', { name: 'Adicionar habilidade' }).click();
    await pj.getByLabel('Nome da habilidade').fill('Faro investigativo');
    await pj.getByLabel('Descrição', { exact: true }).fill('Habilidade cadastrada pelo teste.');
    await pj.getByRole('tab', { name: 'Equipamentos' }).click();
    await pj.locator('[data-categoria="arma"]').getByRole('button', { name: 'Adicionar' }).click();
    await pj.getByLabel('Nome do item').fill('Revólver de teste');
    await pj.getByRole('tab', { name: 'História e notas' }).click();
    await pj.getByLabel('Descrição e história do personagem').fill('Ex-arquivista que encontrou o que não devia.');
    await pj.getByRole('button', { name: 'Salvar' }).click();
    await pj.locator('[data-estado-salvamento="salvo"]').waitFor({ timeout: 10000 });
    await pj.reload();
    await pj.getByRole('tab', { name: 'História e notas' }).click();
    assert.equal(await pj.getByLabel('Descrição e história do personagem').inputValue(), 'Ex-arquivista que encontrou o que não devia.');
    await pj.getByRole('tab', { name: 'Habilidades' }).click();
    await pj.getByText('Faro investigativo').waitFor();
    await pj.getByRole('tab', { name: 'Visão geral' }).click();
    assert.equal(
      await pj.getByRole('radiogroup', { name: 'Dado de Atributo de teste 1' }).getByRole('radio', { name: 'd8 — Acima da média' }).getAttribute('aria-checked'),
      'true',
    );
    await pj.locator('[data-pericia="p1"]').getByText('d8 · Especialista').waitFor();
  });

  await passo('jogador sofre 5 de dano: pendente → confirmado, e o mestre vê na hora', async () => {
    const menos = pj.getByRole('button', { name: 'Diminuir 1 PV' });
    for (let i = 0; i < 5; i++) await menos.click();
    assert.equal(await valorRecurso(pj, 'pv').innerText(), '25');
    await pj.locator('[data-recurso="pv"] [data-estado-envio="aguardando"], [data-recurso="pv"] [data-estado-envio="enviando"]').first().waitFor();
    await pj.locator('[data-recurso="pv"] [data-estado-envio="confirmado"]').waitFor({ timeout: 10000 });
    const cartao = pm.locator(`[data-cartao-personagem="${pid}"]`);
    await cartao.waitFor();
    await assertEventually(async () => (await valorRecurso(cartao, 'pv').innerText()) === '25', 'mestre não viu PV 25');
  });

  await passo('mestre altera PD e o jogador vê na hora', async () => {
    const cartao = pm.locator(`[data-cartao-personagem="${pid}"]`);
    const menos = cartao.getByRole('button', { name: /Diminuir 1 PD/ });
    for (let i = 0; i < 3; i++) await menos.click();
    await cartao.locator('[data-recurso="pd"] [data-estado-envio="confirmado"]').waitFor({ timeout: 10000 });
    await assertEventually(async () => (await valorRecurso(pj, 'pd').innerText()) === '12', 'jogador não viu PD 12');
    await pm.screenshot({ path: `${PASTA}/04-painel-mestre.png` });
  });

  await passo('dano simultâneo de mestre e jogador preserva os dois ajustes', async () => {
    const cartao = pm.locator(`[data-cartao-personagem="${pid}"]`);
    await Promise.all([
      (async () => {
        for (let i = 0; i < 4; i++) await pj.getByRole('button', { name: 'Diminuir 1 PV' }).click();
      })(),
      (async () => {
        for (let i = 0; i < 3; i++) await cartao.getByRole('button', { name: /Diminuir 1 PV/ }).click();
      })(),
    ]);
    await assertEventually(
      async () => (await valorRecurso(pj, 'pv').innerText()) === '18' && (await valorRecurso(cartao, 'pv').innerText()) === '18',
      'valores divergentes após dano simultâneo',
      15000,
    );
  });

  await passo('histórico registra autor, valores e horário nos dois lados', async () => {
    const hist = pm.locator('[data-historico-mesa]');
    await assertEventually(async () => (await hist.locator('[data-registro]').count()) >= 4, 'histórico da mesa incompleto', 10000);
    await hist.getByText('por Mestra Helena (mestre)').first().waitFor();
    await hist.getByText('por Ana Ribeiro (jogador)').first().waitFor();
    await pj.getByRole('tab', { name: 'Histórico' }).click();
    await pj.getByText('por Mestra Helena (mestre)').first().waitFor();
    await pj.getByText(/PV\s+30\s+25/).first().waitFor();
    await pj.getByRole('tab', { name: 'Visão geral' }).click();
  });

  await passo('mestre abre a ficha completa e consulta atributos e perícias', async () => {
    const cartao = pm.locator(`[data-cartao-personagem="${pid}"]`);
    await cartao.locator('[data-dados-cartao]').getByText('1 perícia treinada').waitFor();
    await cartao.getByRole('button', { name: 'Atributos e perícias' }).click();
    const consulta = pm.getByRole('dialog');
    await consulta.locator('[data-consulta-pericia="p1"]').getByText('d8 · Especialista').waitFor();
    await consulta.locator('[data-consulta-atributo="a1"]').getByText('d8 · Acima da média').waitFor();
    await pm.waitForTimeout(400); // fim da animação do modal
    await pm.screenshot({ path: `${PASTA}/10-consulta-mestre.png` });
    await pm.keyboard.press('Escape');
    await cartao.getByRole('link', { name: 'Abrir ficha' }).click();
    await pm.getByText('Controles do mestre').waitFor();
    // O mestre muda o dado de uma perícia e o jogador vê na hora.
    await pm.getByRole('radiogroup', { name: 'Dado de Perícia de teste 2' }).getByRole('radio', { name: 'd6 — Treinado' }).click();
    await pj.locator('[data-pericia="p2"]').getByText('d6 · Treinado').waitFor();
    await pj.locator('[data-pericia="p2"] [data-treinada]').waitFor();
    await pj.locator('[data-contagem-treinadas="2"]').waitFor();
    await pm.getByText('Jogador: Ana Ribeiro').first().waitFor();
    await pm.screenshot({ path: `${PASTA}/05-ficha-pelo-mestre.png` });
    await pm.goBack();
  });

  await passo('intruso não lê a ficha nem o histórico', async () => {
    await px.goto(`${BASE}#/mesas/${mesaId}/fichas/${pid}`);
    await px.getByText('Acesso negado').waitFor();
    await px.goto(`${BASE}#/fichas/${pid}`);
    await px.getByText('Acesso negado').waitFor();
  });

  await passo('intruso com o convite entra, vê o grupo, mas não altera a ficha alheia', async () => {
    await px.goto(`${BASE}#/mesas/entrar?codigo=${codigo}`);
    await px.getByRole('button', { name: 'Procurar mesa' }).click();
    await px.getByRole('button', { name: 'Entrar na mesa' }).click();
    const cartao = px.locator(`[data-cartao-personagem="${pid}"]`);
    await cartao.waitFor();
    assert.equal(await cartao.getByRole('button', { name: /Diminuir/ }).count(), 0);
    await px.goto(`${BASE}#/mesas/${mesaId}/fichas/${pid}`);
    await px.getByText('Somente leitura').waitFor();
    assert.equal(await px.getByRole('button', { name: 'Diminuir 1 PV' }).count(), 0);
  });

  await passo('visão do jogador na mesa: sua ficha + grupo somente leitura', async () => {
    await pj.goto(`${BASE}#/mesas/${mesaId}`);
    await pj.locator(`[data-minha-ficha="${pid}"]`).waitFor();
    await pj.locator('[data-jogador]').filter({ hasText: 'Aguardando ficha' }).waitFor();
    await pj.screenshot({ path: `${PASTA}/09-visao-jogador.png` });
  });

  await passo('telas no celular: lista de personagens e ficha em uma coluna', async () => {
    const ctx = await navegador.newContext({ ...devices['iPhone 13'], locale: 'pt-BR' });
    const cel = await ctx.newPage();
    await cel.goto(`${BASE}#/entrar`);
    await cel.getByLabel('E-mail').fill(contas.jogador.email);
    await cel.getByLabel('Senha', { exact: true }).fill(contas.jogador.senha);
    await cel.getByRole('button', { name: 'Entrar' }).last().click();
    await cel.getByRole('heading', { name: 'Paranormal Sheets' }).waitFor();
    await cel.screenshot({ path: `${PASTA}/06-celular-inicio.png` });
    await cel.goto(`${BASE}#/fichas`);
    await cel.locator(`[data-item-ficha="${pid}"]`).click();
    await cel.locator('[data-nome-personagem]').waitFor();
    await cel.screenshot({ path: `${PASTA}/07-celular-ficha.png` });
    const largura = await cel.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(largura <= 1, `rolagem horizontal no celular: ${largura}px`);
    await ctx.close();
  });

  await passo('mestre remove o jogador: acesso encerrado e ficha preservada', async () => {
    await pm.goto(`${BASE}#/mesas/${mesaId}`);
    await pm.getByRole('button', { name: 'Remover Ana Ribeiro da mesa' }).click();
    await pm.getByRole('dialog').getByRole('button', { name: 'Remover' }).click();
    await pm.getByText('Ana Ribeiro foi removido da mesa.').waitFor();
    await pj.goto(`${BASE}#/mesas/${mesaId}`);
    await pj.getByText('Mesa indisponível').waitFor();
    await pj.goto(`${BASE}#/fichas/${pid}`);
    await pj.locator('[data-nome-personagem]').waitFor();
    assert.equal(await valorRecurso(pj, 'pv').innerText(), '18');
    await pm.goto(`${BASE}#/mesas/${mesaId}/fichas/${pid}`);
    await pm.getByText('Acesso negado').waitFor();
    await pj.screenshot({ path: `${PASTA}/08-ficha-jogador.png`, fullPage: true });
  });

  console.log('\nTodos os passos passaram:\n' + passos.join('\n'));
  codigoSaida = 0;
} catch (e) {
  console.error(e);
} finally {
  await navegador.close();
  vite.kill('SIGTERM');
  process.exit(codigoSaida);
}

async function assertEventually(cond, msg, timeout = 8000) {
  const fim = Date.now() + timeout;
  while (Date.now() < fim) {
    if (await cond().catch(() => false)) return;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(msg);
}
