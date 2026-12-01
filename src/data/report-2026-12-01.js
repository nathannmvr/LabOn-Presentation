import { Atom, Boxes, GitPullRequest, Rocket, ShieldCheck } from 'lucide-react'

const assets = '/screenshots/2026-12-01'
const labonCaption = 'LabOn 2.9.0 em execução local com API e dados de demonstração.'
const githubCaption = 'Capturas das páginas públicas do GitHub.'

const capture = (filename, label, alt) => ({
  src: `${assets}/${filename}.png`,
  label,
  alt,
})

export const report20261201 = {
  id: '2026-12-01',
  sequence: 12,
  period: '18/11 - 01/12/2026',
  selectorPeriod: '18/11 - 01/12/2026',
  title: 'Cadastro e estoque\nQualidade e releases',
  summary: 'O LabOn incorporou os pedidos do cliente e registrou as evidências da Unidade 2.',
  stats: [
    { label: 'PRDs integrados', value: '11 PRDs integrados', detail: 'Versão 2.8.0' },
    { label: 'Releases publicadas', value: '3 releases publicadas', detail: '2.8.0, 2.8.1 e 2.9.0' },
    { label: 'Cobertura crítica', value: '90%+ de cobertura crítica', detail: 'Frontend e backend' },
  ],
  documents: [`${assets}/README.md`],
  slides: [
    {
      id: 'quimicos-e-validade',
      index: '01',
      section: 'Pedidos do cliente',
      title: 'Cadastro de químicos',
      description: 'O formulário ganhou os campos de Marca e Peso Molecular e permite escolher os trechos da fórmula que levam subscrito.',
      points: [
        'Digite a data em dd/mm/aaaa ou selecione mês e ano pelo calendário.',
        'Ao informar validade passada, escolha entre cancelar e adicionar mesmo assim.',
      ],
      icon: Atom,
      accent: 'mint',
      gallery: [
        capture('labon-quimicos', 'Formulário', 'Cadastro de ácido cítrico com subscritos, marca, peso molecular e datas no formato brasileiro'),
        capture('labon-calendario', 'Calendário', 'Calendário com seletores de mês e ano da data de fabricação'),
        capture('labon-validade', 'Validade vencida', 'Diálogo de produto vencido com data informada, data atual e botões para cancelar ou confirmar'),
      ],
      caption: labonCaption,
    },
    {
      id: 'vidrarias-e-alertas',
      index: '02',
      section: 'Pedidos do cliente',
      title: 'Vidrarias, catálogo e alertas',
      description: 'A categoria substituiu o campo Formato e o formulário de vidrarias passou a dispensar a altura.',
      points: [
        'O catálogo mostra a capacidade no nome e conta o estoque em unidades, como no Béquer 250 mL.',
        'A aba Alertas reúne produtos vencidos ou com estoque abaixo do mínimo.',
      ],
      icon: Boxes,
      accent: 'mint',
      gallery: [
        capture('labon-vidrarias', 'Cadastro', 'Formulário de vidraria com categoria, capacidade em mililitros e quantidade em unidades'),
        capture('labon-catalogo', 'Catálogo', 'Catálogo com Béquer 250 ml em unidades e motivos de alerta por produto'),
        capture('labon-alertas', 'Alertas', 'Painel administrativo com contadores e produtos em alerta de estoque e validade'),
      ],
      caption: labonCaption,
    },
    {
      id: 'notificacoes-e-auditoria',
      index: '03',
      section: 'Rastreabilidade',
      title: 'Notificações e auditoria',
      description: 'Cada destinatário acompanha o próprio estado de leitura. Na auditoria, a administração pode filtrar e exportar os eventos.',
      points: [
        'O exemplo mostra um aviso de validade na caixa de notificações.',
        'O registro de emissão pode ser localizado pelo recurso e reclassificado com justificativa.',
        'O período também incluiu ajustes em empréstimos, devoluções, lotes, histórico, contas, sessões e API.',
      ],
      icon: GitPullRequest,
      accent: 'mint',
      gallery: [
        capture('labon-notificacoes', 'Aviso de validade', 'Caixa de notificações do destinatário com um aviso de validade não lido'),
        capture('labon-auditoria', 'Registro de auditoria', 'Evento de emissão de notificação com data, recurso, origem e resultado'),
      ],
      caption: labonCaption,
    },
    {
      id: 'releases-da-quinzena',
      index: '04',
      section: 'Publicação',
      title: 'Três releases publicadas',
      description: 'A integração dos 11 PRDs chegou à release 2.8.0 em 25/11.',
      points: [
        '30/11 · A 2.8.1 padronizou datas, corrigiu as notificações de validade e atingiu a meta de cobertura de branches.',
        '01/12 · A 2.9.0 consolidou os testes críticos e o trabalho de observabilidade e preparação de carga.',
      ],
      icon: Rocket,
      accent: 'mint',
      gallery: [
        capture('github-release-2.8.0', '2.8.0 · 25/11', 'Release 2.8.0 com integração dos PRDs do Lab-Solos'),
        capture('github-release-2.8.1', '2.8.1 · 30/11', 'Release 2.8.1 com alterações de datas e cobertura de testes'),
        capture('github-release-2.9.0', '2.9.0 · 01/12', 'Release 2.9.0 publicada no GitHub com o trabalho da Unidade 2'),
      ],
      caption: githubCaption,
    },
    {
      id: 'qualidade-e-aceites',
      index: '05',
      section: 'Unidade 2',
      title: 'Cobertura crítica acima de 90%',
      description: 'Na execução 46605575056, a cobertura crítica atingiu 90,40% no frontend e 90,50% no backend.',
      points: [
        'A cobertura total de branches chegou a 82,27% e 81,59%, acima da meta de 80% por módulo.',
        'A CI passou na segunda tentativa. A triagem dos alertas do scan passivo segue aberta.',
        'A instrumentação e os cenários k6 estão no repositório. A medição de carga e o ensaio na VM seguem pendentes.',
      ],
      icon: ShieldCheck,
      accent: 'mint',
      gallery: [
        capture('github-cobertura', 'Cobertura na PR #530', 'Evidências do PR #530 com os percentuais de cobertura crítica e total por módulo'),
        capture('github-ci', 'CI da Unidade 2', 'Execução 46605575056 do GitHub Actions concluída com sucesso'),
        capture('github-aceites', 'Issues abertas', 'Issues da Unidade 2 em aberto no GitHub, incluindo operação da VM, manual e carga'),
      ],
      caption: githubCaption,
    },
  ],
  closing: {
    title: 'Aceites pendentes',
    text: 'Validar as demos integradas dos seis fluxos, revisar acessibilidade e o manual com os perfis, publicar o aviso de privacidade e comprovar a operação na VM, as métricas e a carga.',
  },
}
