# VCT Mayhem: como trabalhar aqui

**Antes de qualquer coisa, leia [CONTEXTO.md](CONTEXTO.md)** (onde o trabalho parou) e, no tema da tarefa,
[ERROS.md](ERROS.md) (os erros que a IA já cometeu, cada um com a regra). Mexendo em tela, leia [DESIGN.md](DESIGN.md).

**Ao fim de cada sessão, atualize o CONTEXTO.md** (o que foi feito, o que foi decidido, o próximo passo), sem precisar
pedir. Errou e um de nós reclamou, ou você achou depois? Acrescente no ERROS.md.

## O projeto

- Jogo tático de fã de VALORANT: Draft roguelike (2022–2026), Grid 3×3 diário, Trivia dos Pros, simulação de torneio e sala de troféus.
- Vite + React 19 + TypeScript + Tailwind v4 + Motion (`motion/react`), hospedado na Vercel (`https://vct-mayhem.vercel.app`).
- Firebase (`vct-mayhem`, Firestore em `southamerica-east1`): Auth opcional (Google 1-clique + E-mail/Senha) e Firestore (`leaderboard`).
- Donos: Giba (`GiovanniGurski`) e João (`joaopretao`). Fale sempre em português.

## O que nunca se quebra

- **Pontuação, ranking, permissão e limite são validados no servidor** (`firestore.rules` e/ou funções em `/api`). O navegador é só aparência, porque qualquer pessoa edita o navegador (`F12`, `localStorage`).
- **Login é sempre opcional para jogar:** todos os modos funcionam sem conta; o login só é necessário para participar do Placar de Líderes global (com `email_verified == true`).
- **Nenhum segredo no código nem no Git.** Em Vite, `VITE_` vai para o navegador: lá entra apenas a configuração pública do Web SDK do Firebase. Contas de serviço ou chaves privadas (ex.: `FIREBASE_SERVICE_ACCOUNT`, `RESEND_API_KEY`) ficam somente nas variáveis de ambiente da Vercel sem `VITE_`.
- **As regras do Firestore negam por padrão** (`allow read, write: if false`) e moram versionadas em `firestore.rules`.
- **Admin é o marcador `admin` no token** (`request.auth.token.admin == true`), nunca um campo gravável pelo usuário nem um simples `if` visual.
- **Texto do usuário nunca vira HTML** (sem `dangerouslySetInnerHTML` com nicks/nomes de equipe).
- **Mudou algo que os Termos ou a Política de Privacidade descrevem** (dado guardado, serviço externo, anúncio, limite)? O texto em `src/legal/legalDocs.ts` e a constante `LEGAL_VERSION` mudam na mesma entrega.
- **O aviso oficial da Riot** (*"Legal Jibber Jabber"*, em inglês + tradução em português) fica visível no rodapé, sem usar logos oficiais da Riot ou do VALORANT.
- **Não invente número, preço, regra de jogo nem estatística de pro.**
- Toda consulta de coleção tem `limit()` e índice correspondente em `firestore.indexes.json`.

## Fluxo de entrega

1. Fazer a mudança seguindo os padrões do código e tokens de [DESIGN.md](DESIGN.md).
2. Rodar `npm run lint` (`tsc --noEmit`) e `npm run build` **depois** da última edição.
3. Atualizar `CONTEXTO.md` (e `ERROS.md`, se aplicável).
4. Se mudou `firestore.rules` ou `firestore.indexes.json`, publicar no Firebase (`npx -y firebase-tools@latest deploy --only firestore:rules --project vct-mayhem --non-interactive`).
5. Commit claro e `git push` para `main` (disparando o deploy na Vercel), salvo quando Giba ou João pedirem para testar apenas localmente antes.

## O que é "pronto"

- `npm run lint` e `npm run build` passam sem erros após a última linha editada.
- Comportamento conferido tanto para mobile (`390 px`) quanto desktop (`1280 px`), incluindo estados vazio, carregando, erro e nomes compridos (até 20 caracteres no nick).
- Modais mantêm cabeçalho/ações visíveis e rolagem limpa no conteúdo interno quando necessário.
