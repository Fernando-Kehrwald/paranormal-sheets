# Paranormal Sheets

Fichas digitais e mesas compartilhadas para **Ordem Paranormal 2ª Edição (Alpha)**, feitas para apoiar sessões **presenciais** de RPG.

O jogador cria e edita os próprios personagens. O mestre cria uma mesa, convida os jogadores por código e acompanha os **PV** e **PD** de todos em tempo real. Não há rolador de dados, mapa, tabuleiro, tokens ou combate automatizado: os dados continuam na mesa física.

- Interface inteira em português do Brasil (`<html lang="pt-BR">`, datas e horários em pt-BR).
- React + TypeScript + Vite + Tailwind CSS, publicado como site estático no **GitHub Pages**.
- **Firebase Authentication** (e-mail e senha) e **Cloud Firestore** no plano gratuito **Spark**, sem faturamento e sem Cloud Storage.

---

## Sumário

1. [Regras do Alpha: leia antes](#1-regras-do-alpha-leia-antes)
2. [Funcionalidades](#2-funcionalidades)
3. [Configurar o Firebase (plano Spark)](#3-configurar-o-firebase-plano-spark)
4. [Executar localmente](#4-executar-localmente)
5. [Testes](#5-testes)
6. [Publicar no GitHub Pages](#6-publicar-no-github-pages)
7. [Modelo de dados e segurança](#7-modelo-de-dados-e-segurança)
8. [Estrutura do projeto](#8-estrutura-do-projeto)
9. [Limites do plano gratuito e solução de problemas](#9-limites-do-plano-gratuito-e-solução-de-problemas)

---

## 1. Regras do Alpha: leia antes

O site **não inventa mecânicas** e não usa regras da 1ª edição.

**Escala de dados (do material Alpha).** Cada atributo e cada perícia recebe um dado: **d4, d6, d8, d10 ou d12**. O site só registra o dado da ficha; as rolagens continuam físicas, na mesa. As escalas ficam em `src/regras/dados.ts`:

| Dado | Atributo | Perícia |
|---|---|---|
| d4 | Abaixo da média — uma criança, idoso ou enfermo. | Destreinado — leigo, inapto ou ignorante. |
| d6 | Média humana — um adulto típico. | Treinado — profissional iniciante. |
| d8 | Acima da média — uma pessoa talentosa ou treinada. | Especialista — profissional veterano. |
| d10 | Muito acima da média — um dos melhores de sua região. | Mestre — pode dar palestras e ganhar prêmios em seu campo de atuação. |
| d12 | Ápice humano — um dos melhores do mundo, como um atleta olímpico ou ganhador do Nobel. | Grão-mestre — renomado internacionalmente por seu conhecimento. |

O treinamento começa no **d6**: perícias com d6, d8, d10 ou d12 contam como treinadas e aparecem como, por exemplo, "d8 · Especialista · Treinada". Perícias novas começam em d4 (Destreinado); atributos novos começam sem dado, para o jogador escolher.

**Lista de atributos e perícias.** Quais atributos e perícias existem (e o atributo de cada perícia), além de perfis/classes, vocações e rótulos, vêm de um **modelo de regras** configurável. Essa lista **não acompanhou o projeto**. Por isso, o modelo publicado com o site (`src/regras/op2-alpha.json`) **começa vazio**, com o status "a confirmar". Há duas formas de preenchê-lo:

| Onde | Para quem vale | Como |
|---|---|---|
| **Tela "Modelos de regras"** (menu *Regras*) | Para a sua conta e as mesas que você mestrar | Copie o modelo padrão, preencha atributos, perícias (há inclusão em lote no formato `Nome;SIGLA`), perfis e vocações. Marque "Conferido com o material Alpha oficial". Também dá para importar e exportar JSON. |
| **Arquivo `src/regras/op2-alpha.json`** | Para todos os usuários do site | Preencha o JSON com os dados do material e publique de novo. O formato é o mesmo do JSON exportado pela tela de modelos. |

Ao criar uma ficha, o jogador escolhe o modelo: o padrão, um dos próprios ou o modelo da mesa, que o mestre define. Os atributos e as perícias do modelo são copiados para a ficha. Em **Configurações da ficha → Modelo de regras** dá para aplicar um modelo depois: o que falta é acrescentado e os dados já escolhidos ficam como estão.

**Fichas antigas** (de antes da escala de dados) são convertidas automaticamente quando o titular ou o mestre abre a ficha. Um valor só é convertido quando há correspondência confirmada com a escala: número 4, 6, 8, 10 ou 12, ou graduação chamada Destreinado, Treinado, Especialista, Mestre ou Grão-mestre. Nos demais casos (por exemplo, um atributo com valor 3, ou fontes que discordam), o valor anterior é preservado e o campo fica **sinalizado para revisão**: basta escolher o dado para concluir.

O **PV máximo** e o **PD máximo** são informados pelo jogador conforme o material, e o site nunca os recalcula sozinho. Para mudá-los, use a ação explícita "Alterar máximo" (clique no valor máximo). Se o PV ou o PD atual ficar acima do novo máximo, ele é reduzido e a mudança entra no histórico.

---

## 2. Funcionalidades

**Contas**
- Cadastro, acesso e recuperação de senha por e-mail, com mensagens em pt-BR.
- As fichas ficam na conta e abrem em qualquer dispositivo.

**Tela inicial**
- Atalhos: *Criar personagem*, *Minhas fichas*, *Entrar em uma mesa* e *Criar mesa*.
- Mesas em que você é mestre ou jogador.
- Cartão de perfil.

**Ficha do personagem**
- Identificação: nome, apelido, perfil/classe, vocação, nível, retrato, descrição e história.
- Atributos em cartões com seletor de dado (d4 a d12), mostrando a classificação e a descrição; a escala completa fica disponível para consulta.
- Perícias com o atributo relacionado, seletor de dado, graduação ("d8 · Especialista"), indicação automática de treinada (d6 ou mais), filtro "Somente treinadas", busca e ordenação.
- PV e PD com valores atual e máximo, barras de progresso e botões grandes de − e +. A quantidade por clique é ajustável (1, 5 ou 10, ou outro valor digitado), e o valor atual pode ser digitado diretamente.
- Habilidades em cartões expansíveis com nome, descrição, categoria e observações. Dá para adicionar, editar, remover e filtrar por categoria.
- Equipamentos separados em Armas, Proteções, Equipamentos e Itens, com nome, descrição, quantidade e ordenação, mais um campo de inventário e observações.
- Três estilos visuais: *Arquivo*, *Dossiê* e *Ritual*.
- Salvamento automático após uma breve pausa na digitação, com indicador ("Alterações pendentes", "Salvando…", "Salvo às …") e botão **Salvar** manual.
- Histórico de PV e PD: quem alterou, valor anterior, valor novo, diferença, data e hora.

**Mesas**
- Criar mesa com nome, descrição, capa, nome do mestre, máximo de jogadores e modelo de regras. Quem cria vira **MESTRE**.
- O código de convite é único, gerado automaticamente e pode ser substituído. O código antigo deixa de funcionar na hora. Também há um link de convite para copiar ou compartilhar.
- O jogador entra pelo código e escolhe uma ficha existente ou cria uma nova para a campanha. Cada jogador vincula uma ficha por mesa.
- **Painel do mestre**: cartões com retrato, personagem, jogador, nível, vocação e PV/PD com − e + (passo de 1, 5 ou 10). Além disso:
  - estatísticas do grupo;
  - consulta rápida de atributos e perícias;
  - acesso à ficha completa, que o mestre pode editar;
  - histórico da sessão em tempo real;
  - remoção de jogadores;
  - configuração e exclusão da mesa.
- **Visão do jogador**: a própria ficha com controles de PV e PD, o grupo em modo somente leitura e o botão para sair da mesa.

**Tempo real**
- Cada tela escuta apenas os documentos que exibe, e as escutas são encerradas ao sair dela.
- O feedback visual mostra o número pulsando em vermelho no dano e em verde na cura.
- Cada ajuste aparece primeiro como **Pendente** ou **Enviando…** e depois como **Confirmado** pelo servidor.

---

## 3. Configurar o Firebase (plano Spark)

Todo o projeto funciona no plano gratuito **Spark**. Não ative faturamento.

1. **Crie o projeto**: acesse <https://console.firebase.google.com>, clique em *Adicionar projeto* e mantenha o plano Spark. O Google Analytics é opcional.
2. **Ative a autenticação**: em *Build → Authentication → Primeiros passos → Sign-in method*, ative **E-mail/senha**.
   - Opcional: em *Authentication → Templates*, escolha o idioma **Português (Brasil)** para o e-mail de redefinição de senha.
3. **Crie o banco**: em *Build → Firestore Database → Criar banco de dados*, escolha uma região (por exemplo, `southamerica-east1`) e o **modo de produção**.
4. **Registre o app Web**: em *Configurações do projeto → Geral → Seus apps*, clique em *Adicionar app → Web* e copie os valores de `firebaseConfig`.
5. **Configure o site**: copie `.env.example` para `.env.local` e preencha:
   ```
   VITE_FIREBASE_API_KEY=...
   VITE_FIREBASE_AUTH_DOMAIN=seu-projeto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=seu-projeto
   VITE_FIREBASE_APP_ID=...
   ```
   Esses valores são a configuração **pública** do SDK Web e não são segredos. Quem protege os dados são as Regras de Segurança. Nenhuma chave privada ou conta de serviço é usada no frontend.
6. **Publique as regras e os índices** do banco, que estão neste repositório:
   ```bash
   cp .firebaserc.example .firebaserc
   ```
   ```bash
   npx firebase login
   ```
   ```bash
   npx firebase deploy --only firestore:rules,firestore:indexes
   ```
   Antes, edite `.firebaserc` com o ID do seu projeto. O arquivo `firestore.indexes.json` habilita o índice de grupo de coleções usado em "mesas em que participo".
7. **Autorize o domínio publicado**: em *Authentication → Settings → Domínios autorizados*, clique em *Adicionar domínio* e informe `SEU-USUARIO.github.io`, ou o seu domínio próprio. `localhost` já vem autorizado. Sem esse passo, o login no site publicado falha com "Este domínio não está autorizado".

Imagens de retrato e capa **não usam o Cloud Storage**. Elas são redimensionadas e comprimidas no navegador até **100 KiB** e gravadas em um documento separado do Firestore, carregado só quando a imagem aparece na tela. As regras também recusam imagens acima desse limite.

---

## 4. Executar localmente

Requisitos: Node.js 20 ou superior. Para os emuladores, também é preciso Java 11 ou superior.

```bash
npm install
```
```bash
npm run dev
```

O site abre em `http://localhost:5173/` e usa o projeto configurado no `.env.local`.

### Sem projeto real: emuladores locais

```bash
npm run emulators
```
Em outro terminal:
```bash
npm run dev:emu
```

`dev:emu` usa o arquivo `.env.emulator` e conecta o site aos emuladores de Authentication e Firestore, carregando as mesmas `firestore.rules`. Uma faixa amarela no topo indica o modo de desenvolvimento.

### Compilar

```bash
npm run build
```

O resultado fica em `dist/`. Para conferir: `npm run preview`.

---

## 5. Testes

| Comando | O que valida |
|---|---|
| `npm run typecheck` | Tipos do TypeScript. |
| `npm run test:unit` | Escala de dados, indicação de treinamento e conversão de fichas antigas (sem emulador). |
| `npm run test:rules` | 32 testes das Regras de Segurança no emulador, usando a **mesma camada de dados do site**. Cobrem convites, limite de vagas em entradas simultâneas, permissões de mestre e jogador, PV/PD sempre com histórico na mesma transação, ajustes simultâneos preservados, imagens até 100 KiB, remoção encerrando o acesso, dados aceitos só entre d4, d6, d8, d10 e d12 e conversão de fichas antigas. |
| `npm run test:e2e` | Fluxo completo no navegador (Playwright) com **três contas**. O mestre cria a mesa; o jogador entra pelo convite, cria e vincula a ficha, envia o retrato e edita com salvamento automático. Em seguida: dano do jogador e alteração de PD pelo mestre aparecendo nos dois navegadores, dano simultâneo, histórico, terceira conta sem vínculo com acesso negado, telas de celular e remoção do jogador. As capturas de tela ficam em `tests/e2e/screenshots/`. |

O `test:e2e` usa o Playwright, que não faz parte das dependências do projeto. Se ainda não estiver instalado, rode `npm i -D playwright` e depois `npx playwright install chromium`.

---

## 6. Publicar no GitHub Pages

O fluxo `.github/workflows/pages.yml` roda a cada push na branch `main`, ou manualmente em *Actions → Testar e publicar → Run workflow*. Ele faz três etapas:

1. checa os tipos e roda os testes das regras no emulador;
2. compila o site com o caminho base correto;
3. publica a pasta `dist` no GitHub Pages.

Para ativar:

1. No repositório, abra *Settings → Pages → Build and deployment → Source* e escolha **GitHub Actions**.
2. Em *Settings → Secrets and variables → Actions → aba **Variables***, crie as variáveis:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_APP_ID`
   - opcional: `VITE_BASE`, só para domínio próprio ou repositório `usuario.github.io` (use `/`).
3. Faça push na `main`. O endereço aparece no resumo do workflow, normalmente `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.
4. Autorize esse domínio no Firebase Authentication ([passo 7](#3-configurar-o-firebase-plano-spark)).

O caminho base do Vite é definido automaticamente como `/<nome-do-repositorio>/`. As rotas usam **hash** (`/#/mesas/...`), então links diretos para mesas e fichas continuam funcionando ao atualizar a página no GitHub Pages.

---

## 7. Modelo de dados e segurança

```
usuarios/{uid}                        perfil (somente o titular)
usuarios/{uid}/modelos/{id}           modelos de regras do usuário
personagens/{pid}                     ficha (donoId = titular, mesaId = mesa vinculada ou null,
                                      dadosAtributos / dadosPericias = id → "d4"…"d12")
personagens/{pid}/historico/{rid}     registros de PV/PD (somente criação; imutáveis)
personagens/{pid}/imagens/retrato     miniatura do retrato (<= 100 KiB, em base64)
mesas/{mesaId}                        mesa (mestreId, codigo, maxJogadores, totalJogadores, modelo)
mesas/{mesaId}/membros/{uid}          vínculo jogador ↔ mesa ↔ ficha
mesas/{mesaId}/imagens/capa           miniatura da capa (<= 100 KiB)
convites/{codigo}                     código → mesa (consulta direta; listagem proibida)
```

As permissões são verificadas nas **Regras de Segurança** (`firestore.rules`), não apenas na interface.

- **Mestre** vale só na mesa em que `mestreId` é o usuário. Ele lê e edita as fichas **vinculadas** à sua mesa, altera PV e PD, consulta o histórico, troca o código e remove jogadores. Nunca pode transferir a ficha de alguém: só desvinculá-la.
- **Jogador** edita apenas as próprias fichas. Os demais participantes da mesa podem ler a ficha (dados compartilhados da campanha), mas não alterá-la.
- **Contas sem vínculo** não leem mesas, fichas, membros, imagens nem histórico.
- **Entrada por convite**: o vínculo só é criado se o código for o atual da mesa e, no mesmo lote, o contador de vagas subir exatamente 1 sem passar de `maxJogadores`. A comparação é feita com o valor no servidor, então entradas simultâneas nunca ultrapassam o limite (há teste para isso).
- **PV/PD com histórico atômico**: o valor atual só muda junto com a criação de um registro de histórico na mesma transação. O registro precisa conferir com a mudança (anterior, novo, diferença, autor, papel). Ajustes simultâneos de mestre e jogador são reaplicados sobre o valor mais recente, preservando os dois.
- **Remoção**: o mestre apaga o vínculo, libera a vaga e desvincula a ficha. O acesso compartilhado termina na hora (a leitura exige o vínculo ativo) e a ficha continua com o titular.
- **Imagens**: tamanho e tipo validados nas regras.
- **Dados de atributos e perícias**: os mapas `dadosAtributos` e `dadosPericias` só aceitam `d4`, `d6`, `d8`, `d10` e `d12`. Cada escolha é gravada no seu próprio campo, então mestre e jogador podem mudar dados diferentes ao mesmo tempo sem sobrescrever um ao outro.

---

## 8. Estrutura do projeto

```
firestore.rules              Regras de Segurança
firestore.indexes.json       índice de grupo de coleções (membros.uid)
firebase.json                configuração do CLI e dos emuladores
.env.example                 exemplo de configuração pública do SDK Web
.firebaserc.example          exemplo de vínculo com o projeto
.github/workflows/pages.yml  testes + build + publicação no GitHub Pages
src/
  firebase.ts                inicialização (e conexão com emuladores)
  tipos.ts                   tipos de ficha, mesa, histórico
  regras/                    modelos de regras (op2-alpha.json = modelo publicado)
  dados/                     acesso ao Firestore (fichas, mesas, convites, imagens, erros)
  ganchos/                   sessão, escutas em tempo real, fila de PV/PD, rascunho com salvamento automático
  componentes/               UI base, layout, controles de PV/PD, ficha completa e seções
  paginas/                   telas (início, acesso, fichas, mesas, painel, modelos, perfil)
tests/
  rules/regras.test.ts       testes das Regras de Segurança (emulador)
  e2e/run.mjs                teste ponta a ponta com três contas (emuladores + Playwright)
```

---

## 9. Limites do plano gratuito e solução de problemas

O Spark oferece, por dia, 50 mil leituras, 20 mil gravações e 20 mil exclusões no Firestore, além de 1 GiB armazenado. Uma mesa típica de sessão presencial fica muito abaixo disso. As escutas são abertas só para a tela visível, e as imagens são carregadas sob demanda.

| Sintoma | Causa provável |
|---|---|
| Tela "O Firebase ainda não foi configurado" | O build foi feito sem as variáveis `VITE_FIREBASE_*`. |
| "Este domínio não está autorizado…" | Falta adicionar o domínio em *Authentication → Settings → Domínios autorizados*. |
| "O login por e-mail e senha não está ativado…" | Ative o provedor E-mail/senha. |
| "Você não tem permissão…" ao abrir mesas | As regras não foram publicadas (`npx firebase deploy --only firestore:rules,firestore:indexes`) ou o usuário foi removido da mesa. |
| Lista "mesas em que participo" vazia, com erro de índice | Publique `firestore.indexes.json` e aguarde alguns minutos até o índice ficar pronto. |
| Ajuste de PV/PD fica em "Não salvo" | PV e PD usam transações e precisam de conexão. Os textos da ficha são enviados quando a conexão volta. |
