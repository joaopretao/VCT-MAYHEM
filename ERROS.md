# Erros da IA e regras para não repetir

**Leia o tema da tarefa antes de começar.** Ao encontrar ou causar um erro, acrescente no topo do tema correspondente: data, o que aconteceu, a causa e a **regra concreta**.

Formato:
```
- **DD/MM/AAAA (assunto):** o que aconteceu.
  **Por quê:** a causa.
  **Regra:** o que fazer daqui para frente.
```

---

## 1. Placar e regras do jogo

- **01/12/2026 (placar — revisão de segurança):** validar apenas a fórmula matemática (`score == titles * 100 + ...`) em `firestore.rules` ainda permitia enviar `titles: 500, runsPlayed: 500` de uma só vez pelo console (`F12`).
  **Por quê:** faltava limitar o incremento máximo por partida (`+1`) e o intervalo mínimo entre subidas de pontuação.
  **Regra:** toda regra de ranking no cliente deve exigir `email_verified == true`, limitar a subida a `+1` título / `+1` run por atualização, validar `bestStreak <= titles <= runsPlayed` e impor cooldown de tempo quando houver aumento de estatísticas (mantendo edições apenas cosméticas de nick/equipe livres de espera longa).

## 2. Firebase e segurança

- **01/12/2026 (cadastro com senha fraca no celular):** ao testar senhas curtas/comuns (`123456`), o Google Password Manager do Chrome Android exibiu alerta de senha vazada na internet, assustando o usuário.
  **Por quê:** formulários de senha que aceitam `6` caracteres permitem senhas triviais presentes em listas públicas de vazamentos antigos.
  **Regra:** priorizar sempre **"Continuar com Google"** no topo do `AuthModal` (zero senha digitada) e exigir no mínimo 8 caracteres bloqueando senhas comuns (`123456`, `senha123`, `qwerty`, etc.) no cadastro por e-mail.

## 3. Tela (CSS, mobile e responsividade)

- **01/12/2026 (rodapé e modais):** o aviso legal no rodapé tinha opacidade muito baixa (`text-slate-400/35`) e `pointer-events-none`, impedindo links clicáveis de Termos e Privacidade.
  **Por quê:** foi tratado como texto decorativo em vez de rodapé funcional exigido pela Riot e pela LGPD.
  **Regra:** o aviso oficial *"Legal Jibber Jabber"* da Riot e os links de Termos/Privacidade precisam ter contraste legível e clique ativo tanto em `390 px` (celular) quanto em `1280 px` (desktop).

## 4. Deploy, rotas e build

- **01/12/2026 (rotas SPA na Vercel):** sem `rewrites` em `vercel.json`, abrir `/termos` ou `/privacidade` direto na barra de endereços retornava `404` na Vercel.
  **Por quê:** Vite gera uma SPA estática (`index.html`), e a Vercel tenta buscar um arquivo físico se não houver regra de rewrite preservando as pastas de `public/`.
  **Regra:** manter `rewrites` em `vercel.json` apontando rotas de navegação para `/index.html` sem interceptar `/assets/`, `/brand/`, `/flags/`, `/logos/`, `/maps/`, `/players/` ou arquivos estáticos da raiz (`favicon.png`, `og-cover.png`, `robots.txt`). Rodar sempre `npm run lint` e `npm run build` como últimos comandos antes de publicar.
