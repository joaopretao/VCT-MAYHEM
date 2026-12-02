export const LEGAL_VERSION = '2026-12-01';

export const RIOT_JIBBER_JABBER_EN =
  'VALORANT Champions Mayhem was created under Riot Games\' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project.';

export const RIOT_JIBBER_JABBER_PT =
  'O VALORANT Champions Mayhem foi criado sob a política "Legal Jibber Jabber" da Riot Games, usando recursos pertencentes à Riot Games. A Riot Games não endossa nem patrocina este projeto.';

export type LegalDocTab = 'terms' | 'privacy';

export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export const TERMS_SECTIONS: LegalSection[] = [
  {
    title: '1. Sobre o Projeto',
    paragraphs: [
      'O VALORANT Champions Mayhem é um jogo tático gratuito feito por fãs da comunidade competitiva de VALORANT, sem afiliação oficial, patrocínio ou endosso da Riot Games ou das organizações de esports representadas.',
      'Todos os modos de jogo (Draft & Torneio, Grid Diário, Trivia e Sala de Troféus) funcionam gratuitamente e sem obrigatoriedade de cadastro. A criação de conta é opcional e serve exclusivamente para participar do Placar de Líderes online.',
    ],
  },
  {
    title: '2. Idade Mínima e Conta',
    paragraphs: [
      'Ao criar uma conta opcional para o ranking, você declara ter pelo menos 13 (treze) anos de idade. Caso tenha entre 13 e 18 anos, recomenda-se a ciência dos pais ou responsáveis.',
      'Você é responsável por manter a segurança do seu acesso (conta Google ou senha cadastrada). Contas por e-mail e senha precisam confirmar o endereço de e-mail para aparecer no placar público.',
    ],
  },
  {
    title: '3. Regras de Conduta e Jogo Limpo',
    paragraphs: [
      'Não é permitido utilizar nicks ou nomes de equipe contendo ofensas, discurso de ódio, assédio, dados pessoais de terceiros ou falsidade ideológica passando-se por atletas profissionais ou criadores.',
      'É proibido manipular artificialmente pontuações, explorar falhas via console do navegador (F12), automações ou scripts. Contas com pontuações adulteradas ou nomes ofensivos poderão ter o placar zerado, ocultado ou a conta suspensa.',
    ],
  },
  {
    title: '4. Propriedade Intelectual e Pedidos de Remoção',
    paragraphs: [
      'VALORANT e elementos relacionados pertencem à Riot Games, Inc., utilizados sob a política "Legal Jibber Jabber". Nomes e escudos de organizações competitivas e imagens de atletas pertencem aos seus respectivos titulares.',
      'Titulares de direitos que desejarem a remoção ou retificação de qualquer escudo, foto ou referência são atendidos prontamente mediante contato.',
    ],
  },
  {
    title: '5. Disponibilidade e Disposições Gerais',
    paragraphs: [
      'Por se tratar de um projeto gratuito de comunidade, o serviço é fornecido no estado em que se encontra ("as is"), podendo passar por manutenções, ajustes de balanceamento, reinício de temporadas do placar ou interrupções.',
      'Estes Termos são regidos pelas leis da República Federativa do Brasil.',
    ],
  },
];

export const PRIVACY_SECTIONS: LegalSection[] = [
  {
    title: '1. Compromisso com a Privacidade (LGPD)',
    paragraphs: [
      'Esta Política explica de forma simples e transparente, em conformidade com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD), quais dados são tratados no VALORANT Champions Mayhem, para que servem e como você pode apagá-los a qualquer momento.',
      'Se você jogar sem criar conta, nenhum dado de cadastro pessoal é enviado ao nosso banco de dados.',
    ],
  },
  {
    title: '2. O que Guardamos',
    paragraphs: [
      'No seu próprio aparelho (localStorage do navegador): histórico local de campanhas, recordes, preferência de áudio, progresso da run ativa, nick local e identidade visual da equipe do Draft.',
      'Na nuvem (apenas se você criar conta opcional): endereço de e-mail, identificador único da conta (UID), status de verificação de e-mail e dados de exibição do ranking (nick, nome/escudo da equipe do Draft, títulos, melhor OVR, maior sequência, número de runs e pontuação). Nós nunca armazenamos sua senha em texto: o hash criptográfico é gerenciado exclusivamente pelo Google Firebase Authentication.',
      'Métricas técnicas e de audiência: registros técnicos padrão de segurança (IP e data/hora de conexão mantidos pela Vercel e pelo Google Firebase) e contagem agregada de visualizações de página via Vercel Analytics.',
    ],
  },
  {
    title: '3. O que Fica Público no Placar',
    paragraphs: [
      'No Placar de Líderes aparecem exclusivamente: o seu nick escolhido, o nome e escudo da sua equipe do Draft e suas estatísticas do jogo (títulos, melhor OVR, sequência e pontos). O seu endereço de e-mail nunca é exibido publicamente.',
    ],
  },
  {
    title: '4. Operadores e Transferência Internacional',
    paragraphs: [
      'Para operar o jogo utilizamos: Google Firebase (autenticação e banco Cloud Firestore na região de São Paulo — southamerica-east1) e Vercel (hospedagem da aplicação e métricas agregadas de acesso). Parte da infraestrutura global desses provedores pode processar dados técnicos fora do Brasil sob cláusulas padrão de segurança.',
      'Não vendemos, alugamos nem compartilhamos seus dados pessoais com anunciantes ou corretores de dados.',
    ],
  },
  {
    title: '5. Seus Direitos e Exclusão Imediata da Conta (Art. 18 da LGPD)',
    paragraphs: [
      'Você pode visualizar e alterar seu nick e sua equipe diretamente no botão de Perfil (canto superior direito).',
      'Você pode excluir permanentemente sua conta e todos os seus dados do placar a qualquer momento clicando no seu Perfil → "Excluir conta e dados", confirmando com a palavra EXCLUIR. O registro no Firestore e a conta de autenticação são removidos imediatamente.',
    ],
  },
  {
    title: '6. Atualizações desta Política',
    paragraphs: [
      `Versão vigente: ${LEGAL_VERSION}. Sempre que houver mudança relevante nos dados tratados ou nos serviços utilizados, esta página e o número da versão serão atualizados.`,
    ],
  },
];
