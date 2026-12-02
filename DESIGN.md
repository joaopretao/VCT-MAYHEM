# DESIGN.md: VCT Mayhem

Ler antes de criar ou alterar qualquer tela/componente. Novos tokens entram aqui primeiro, com data e motivo.

## Identidade Visual

- **Conceito:** transmissão editorial de um campeonato mundial de VALORANT — fundo escuro tático, cortes angulares sutis, vermelho de destaque para ação principal, dourado para títulos mundiais e tipografia condensada de placar.
- **Restrição de marca:** **não** parecer produto oficial da Riot Games — nunca usar o logotipo oficial da Riot nem do VALORANT.
- **Evitar:** degradês roxos genéricos, `backdrop-filter` exagerado em cards aninhados, emojis no lugar de ícones (`lucide-react`), animações infinitas ociosas fora de partida.

## Tokens Oficiais (`src/index.css` `@theme`)

### Cores
| Token / Papel | Valor | Uso no código |
|---|---|---|
| `--color-vct-bg` (Fundo principal) | `#0b0e14` | `bg-[#0b0e14]` |
| `--color-vct-surface` (Superfície de card) | `#11151d` | `bg-[#11151d]` / `bg-[#111621]` |
| `--color-vct-surface-2` (Sub-superfície) | `#0d1118` | `bg-[#0d1118]` |
| Borda sutil padrão | `rgba(255,255,255,0.08)` a `0.12` | `border-white/[0.08]`, `border-white/12` |
| Texto primário | `#f1f5f9` / `#e2e8f0` | `text-slate-100`, `text-white` |
| Texto secundário | `#94a3b8` / `#cbd5e1` | `text-slate-400`, `text-slate-300` |
| `--color-vct-red` (Ação principal / Marca) | `#ff4655` | `bg-[#ff4655]`, `text-[#ff4655]` |
| `--color-vct-gold` (Títulos / Campeão) | `#e2b714` / `amber-400` | `text-[#e2b714]`, `text-amber-400` |
| `--color-vct-green` (Sucesso / Online) | `#10b981` / `emerald-400` | `text-emerald-400` |
| Perigo / Exclusão destrutiva | `rose-500` / `rose-400` | Separado visualmente da ação primária, com borda `border-rose-500/35` |

### Cores de Função (Roles)
- Duelista: `#ff4655` · Controlador: `#38bdf8` · Iniciador: `#a855f7` · Sentinela: `#eab308` · Flex: `#10b981`.

### Tipografia
- **Display / Títulos (`--font-display`):** `Teko` (`600`, `700`), caixa alta (`uppercase`), `tracking-wide`.
- **Corpo (`--font-sans`):** `Rajdhani` (`500`, `600`, `700`).
- **Dados / Placar / Badges (`--font-mono` / `.font-mono-vct`):** `Chakra Petch` + `tabular-nums` obrigatório em colunas numéricas (OVR, Títulos, Sequência, Pontos).

### Escala de Espaçamento, Raio e Alvos de Toque
- **Espaço:** múltiplos de 4 (`4, 8, 12, 16, 24, 32, 48`).
- **Raio de borda:** cortes retos/táticos (`rounded-[2px]`, `rounded-[3px]`, `rounded-md`).
- **Botões e inputs:** altura confortável para toque no celular (`py-2` a `py-2.5`), um único botão primário sólido por contexto visual.

## Padrões de Componentes
- **Placar (`LeaderboardPanel`):** tabela/grade única alinhada (`#`, `Jogador / Equipe`, `Títulos`, `Melhor OVR`, `Seq.`, `Pontos`), nomes truncados em 1 linha (`truncate`) e números à direita com `tabular-nums`.
- **Modais (`AuthModal`, `LegalModal`, `RulesModal`):** cabeçalho fixo no topo, área central com `overflow-y-auto` (`max-h-[85vh]`) e respiro nas bordas para funcionar perfeitamente em telas de celular (`390 px`).

## Histórico de Decisões Visuais
- **01/12/2026:** Formalizados os tokens já ativos em `src/index.css` e separada a ação destrutiva (excluir conta em `rose-500/15` + confirmação textual) dos botões primários da marca (`#ff4655`).
