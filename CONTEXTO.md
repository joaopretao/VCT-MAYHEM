# CONTEXTO: leia primeiro

> Ponto de partida de cada conversa nova. Atualizado ao final de toda sessão. A seção mais recente fica sempre no topo.

**Versão no ar:** `1.0.0` (`package.json`)
**Site:** https://vct-mayhem.vercel.app
**Repositório:** `joaopretao/VCT-MAYHEM` (`main`)
**Projeto Firebase:** `vct-mayhem` (Firestore `(default)` em `southamerica-east1` — São Paulo)

---

## ⭐ ONDE PARAMOS: 22/12/2026 (quem: Giba + IA)

**Feito hoje:**
- **Polimento visual fino de uniformidade entre colegas de equipe nas 395 cartas do Modo Mayhem (revisão por pranchas visuais dos 79 elencos):**
  - **DRX (2022–2025):** `2023 DRX` unificada em `5/5` modelo oficial de apresentação (`STUDIO_PNG`, igual à `2022 DRX`), eliminando a mistura de 3 poses de estúdio com 2 fotos de palco; `2024 DRX` unificada em `5/5` fotos reais de palco com headset (`BeYN` alinhado a `BuZz, MaKo, Foxy9, Flashback`).
  - **Fnatic (2022–2025):** `Derke` (2024) padronizado em foto de palco com headset; `Chronicle` (2024 e 2025) e `Leo` (2023) re-enquadrados na mesma escala de busto/ombros e paleta de iluminação da equipe (removendo o troféu verde de 2023 que destoava em 2024/2025).
  - **OpTic Gaming 2022, NRG (2023/2025/2026), KRÜ (2022/2023), Paper Rex (2023–2025) e demais times:** `Victor` e `yay` atualizados com fotos reais de palco na OpTic 2022; `s0m` com camisa preta da NRG 2023 e `skuba` em foto real de palco na NRG 2025/2026; `Klaus` em fotos reais da KRÜ 2022 e 2023; `Asuna` em foto de palco na 100T 2022; `Nivera` com camisa da Karmine Corp em 2025; `kiNgg` em foto escura de palco na Leviatán 2025; `Paper Rex` 2023 e 2024 convertidas em `5/5` recortes transparentes `STUDIO_PNG` sem fundo branco; removidos fundos brancos/claros isolados (`ardiis` FPX 2022, `XERXIA` 2022, `aspas` LOUD 2023) e reservadas as fotos da taça de 2024 exclusivamente para a `EDward Gaming 2024` campeã.

---

## ⭐ SESSÃO ANTERIOR: 18/12/2026 (quem: Giba + IA)

**Feito hoje:**
- **Refinamento visual completo, centralização facial (YuNet ONNX) e padronização por elenco das 395 cartas no Modo Mayhem:**
  - **Centralização facial e eliminação de cortes errados:** Integrado detector facial YuNet ONNX (`640×640`) ao pipeline `scripts/baixar-fotos-epocas.mjs` para centralizar rosto + camisa do time em `256×256`, eliminando fotos cortadas na borda (como `crashies` 2025 Fnatic, `skuba`, `trent`, `johnqt`, `erv`), fotos com cabeça cortada pelo troféu (`Leo` 2023 Fnatic, `nAts` 2025 Team Liquid), silhuetas sem rosto (`brawk` VLR) e photobombs em primeiro plano (`aspas` 2022 LOUD).
  - **Prioridade para os 5 elencos Campeões Mundiais no ano do título:** Priorizadas fotos do título/taça do Champions nos 5 elencos campeões (`LOUD 2022`, `Evil Geniuses 2023`, `EDward Gaming 2024` 5/5 com a taça, `NRG 2025` com `Ethan` e `brawk` segurando a taça + palco da final, e `LOUD 2026` incluindo o MVP `erde` erguendo a taça do Champions).
  - **Padronização 100% uniforme por time (zero mistura de modelos entre colegas):** Todos os **79 elencos (395/395 cartas)** agora usam o **mesmo modelo visual nos 5 integrantes** — **12 elencos** com `5/5` fotos oficiais de apresentação (`STUDIO_PNG` verificadas por timestamp mensal de vínculo no VLR.gg, como `2026 100 Thieves`, `2026 Team Vitality`, `2026 T1`, `2026 Paper Rex`, `2026 Nongshim RedForce`, `2026 Global Esports`, `2025 EDward Gaming`, `2024 Trace Esports`, `2024 KRÜ Esports`, `2024 FUT Esports` e `2022 DRX`) e **67 elencos** com `5/5` fotos `STAGE_WEBP` (convertendo eventuais recortes isolados com backdrop escuro VCT Arena para nunca misturar recorte transparente com foto de palco no mesmo time).

---

## ⭐ SESSÃO ANTERIOR: 17/12/2026 (quem: Giba + IA)

**Feito hoje:**
- Implementadas **fotos históricas por Ano + Time** no modo **Mayhem**:
  - Criado `scripts/baixar-fotos-epocas.mjs` consultando metadados estruturados `{{FileInfo}}` do Liquipedia Commons (`game=valorant`, filtro anti-foto em grupo/elenco, verificação de camisa/organização e ano do torneio) com recorte inteligente via `sharp` (`256×256` em `public/players/era/`, preservando `.png` para recortes transparentes de estúdio).
  - Gerado `src/data/playerEraPhotos.ts` cobrindo **377 das 395 cartas** com **306 retratos históricos únicos** (ex.: `aspas` LOUD 2022, LOUD 2023, Leviatán 2024 e MIBR 2025; `Sacy` LOUD 2022 e Sentinels 2024; `Derke` e `Chronicle` Fnatic → Vitality; `stax` DRX → T1; `Demon1`, `Ethan`, `jawgemo`, `C0M`, `ardiis`, `SUYGETSU`, etc.), com fallback para o mesmo time e, em último caso, para a foto padrão.
  - Atualizado `getPlayerPhotoUrl(ign, { year, team })` em `src/data/playerPhotos.ts` e `useEraPhoto` em `PlayerAvatar.tsx`, ativado **exclusivamente no modo Mayhem** (`ValorantDraftBoard`, `LineupBar`, `PlayerModal`, `TacticalPrepCard`, `StageQualifiedScreen`, `IntermissionShop`, `OpponentBansModal`, `TournamentSimulation` e `shareCard`), mantendo Grid Diário, Trivia e Sala de Troféus inalterados até aprovação do Giba.

---

## ⭐ SESSÃO ANTERIOR: 02/12/2026 (quem: Giba + IA)

**Feito hoje:**
- Auditoria e endurecimento de segurança: adicionada `Content-Security-Policy` + HSTS e `Cache-Control: no-store` em `vercel.json` e `api/admin/users.ts`; regex estrita de `teamColor`, `teamLogoKey` e `targetUserId` em `firestore.rules` e `leaderboard.ts`; exclusão LGPD completa incluindo chamados de `/suporte` e reautenticação Google automática em `AuthContext.tsx`.
- Removida a duplicação do aviso da Riot no rodapé (mantido apenas o texto oficial em inglês no rodapé + versão completa EN/PT dentro do `LegalModal`).
- Criado sistema de **Suporte & Bugs** (`src/components/SupportModal.tsx`) acessível pelo botão **`Suporte & Bugs`** no rodapé: usuários logados e verificados podem enviar relatos de bugs e sugestões diretamente para a coleção `/suporte` no Firestore.
- Adicionada a aba **`Suporte`** no Painel de Admin (`src/components/AdminPanel.tsx`) com filtro (Abertos/Todos), leitura de mensagens, resolução/arquivamento e exclusão auditada em `registroAdmin`.
- Atualizados `firestore.rules` e `firestore.indexes.json` para proteger `/suporte/{ticketId}` e indexar por `status + createdAt`.

---

## ⭐ SESSÃO ANTERIOR: 01/12/2026 (quem: Giba + IA)

**Feito nesta sessão:**
- Implementado **Placar de Líderes Online** integrado diretamente na `HomeScreen` e na aba *Ranking* da Sala de Troféus (`TrophyRoomModal`).
- Criado **HUD de Login Opcional** no canto superior direito (`Navbar` + `AuthModal`) conectado ao **Google Firebase** (`Auth` com Google 1-clique + E-mail/Senha forte, e `Firestore` em São Paulo).
- Adicionado na tela de **Perfil do Jogador** (`AuthModal`), no HUD e no Placar o **escudo/foto e o nome da Equipe do Draft** (`TeamCrest` + `UserTeamIdentity`), com persistência local e sincronização no Firebase.
- Criado **Painel de Administração** em `/admin` (`src/components/AdminPanel.tsx`, carregado via `React.lazy` apenas quando acessado), protegido no servidor por Custom Claim `admin: true` (`firestore.rules` + `/api/admin/users` via `firebase-admin`) e script `scripts/tornar-admin.mjs`.
- Adicionadas 4 abas administrativas paginadas (`limit(50)`): **Placar** (moderação de nick/time, zerar pontos, remover), **Denúncias** (fila alimentada pelo botão discreto de denúncia no `LeaderboardPanel`), **Usuários** (e-mails mascarados com revelação auditada, banir/desbanir via Vercel serverless) e **Registro** (`registroAdmin` imutável).
- Aplicado o **Pacote Essencial do Kit de Estrutura**:
  1. Criados `GEMINI.md`, `CONTEXTO.md`, `ERROS.md` e `DESIGN.md` na raiz.
  2. Endurecidas as regras anti-cheat em `firestore.rules` (exigência de `email_verified == true`, trava de subida máxima `+1` título / `+1` partida por gravação, `titles <= runsPlayed`, `bestStreak <= titles`, cooldown de 45s para subida de stats e permissão `admin` via custom claim) + filtro de palavras ofensivas (`src/utils/moderation.ts`).
  3. Completado o ciclo de conta e LGPD: **"Esqueci minha senha"**, **verificação de e-mail** com botão de reenvio/checagem, aceite de Termos/Privacidade no cadastro e **"Excluir minha conta e dados"** (`deleteDoc` + `deleteUser`).
  4. Atualizado o rodapé com o aviso oficial *"Legal Jibber Jabber"* da Riot Games (inglês + português), páginas/modais de **Termos de Uso** (`/termos`) e **Política de Privacidade — LGPD** (`/privacidade`), além de `rewrites` SPA em `vercel.json` e `robots.txt`.

**Próximo passo sugerido:**
1. Gerar a chave de Conta de Serviço no Firebase Console (`Configurações do projeto → Contas de serviço`) e rodar `node scripts/tornar-admin.mjs seu@email.com --key caminho/chave.json` para ativar seu acesso de admin (e opcionalmente salvar o JSON na variável `FIREBASE_SERVICE_ACCOUNT` na Vercel para habilitar a aba *Usuários*).
2. No Firebase Console (`Authentication → Settings → Authorized domains`), garantir que `vct-mayhem.vercel.app` esteja autorizado para o popup de Login com Google.
3. Restringir a `apiKey` pública no Google Cloud Console por *HTTP Referrer* e ativar **Firebase App Check**.

**Pendências / decisões em aberto (Giba e João):**
- [ ] Ter placar semanal/mensal que reseta além do placar geral histórico?
- [ ] Criar ranking próprio para o modo Grid Diário e/ou Trivia?
- [ ] Registrar domínio próprio (ex.: `.com.br`) para usar Resend nos e-mails transacionais?
- [ ] Ativar anúncios passivos (AdSense) no futuro (exige banner de consentimento de cookies)?

---

## Decisões tomadas (mais recente em cima)

- **01/12/2026:** Adotado **Firebase** (`Auth` + `Firestore` em São Paulo) como backend oficial do login opcional e placar, com botão *"Continuar com Google"* em destaque para evitar digitação de senhas fracas e alertas do gerenciador de senhas do Chrome.
- **01/12/2026:** Login permanece **100% opcional** para jogar qualquer modo; apenas participar do Placar de Líderes exige conta autenticada e com e-mail verificado (`email_verified == true`).
- **01/12/2026:** Subida de estatísticas no `leaderboard/{uid}` limitada a `+1` título e `+1` campanha por partida com cooldown de 45s nas regras do Firestore para impedir saltos instantâneos via console (`F12`), sem bloquear edições rápidas apenas de nick ou escudo da equipe.
