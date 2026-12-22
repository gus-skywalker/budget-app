import type { BlogTemplateEntry } from './blogTemplates'

// Reviewed adaptations; untouched originals remain in the transition backup.
export const migratedBlogArticles: BlogTemplateEntry[] = [
  {
    slug: 'melhor-app-para-controle-de-gastos',
    kind: 'article',
    category: 'Organização financeira',
    title: 'Controle de gastos em conjunto: cinco formatos para comparar',
    excerpt:
      'Planilha, formulário, lista, quadro ou documento: cada formato resolve uma parte da rotina. Compare o registro, os cálculos e a revisão antes de escolher.',
    readTime: '4 min',
    stage: 'Guia de escolha',
    audience: 'Pessoas, casais e equipes',
    ctaLabel: 'Conhecer o CoBudget',
    ctaPath: '/para-casa',
    heroPrompt:
      'Escolha uma ferramenta a partir da sua rotina: o que precisa registrar, quem participa e como as informações ajudam a decidir.',
    summaryPrompt:
      'Planilha, formulário, lista, quadro ou documento: cada formato resolve uma parte da rotina. Compare o registro, os cálculos e a revisão antes de escolher.',
    takeaways: [
      'Registrar e calcular são necessidades diferentes.',
      'Uma base compartilhada reduz a circulação de versões.',
      'Permissões e histórico precisam ser conferidos na ferramenta escolhida.'
    ],
    publishedAt: '2026-12-12T12:00:00.000Z',
    updatedAt: '2026-12-21',
    sections: [
      {
        title: 'Comece pela sua rotina',
        prompt:
          'Uma ferramenta é útil quando você consegue manter os dados e voltar a eles para tomar decisões. Antes de comparar telas, defina o problema que quer resolver.',
        media: [
          {
            src: '/blog-assets/editorial/99b8716c18b5bb6b8e09.webp',
            alt: 'Notebook e celular exibindo tabelas, campos e cartões'
          }
        ]
      },
      {
        title: '1. Planilha compartilhada',
        prompt:
          'Linhas e colunas ajudam a reunir data, descrição, categoria, responsável e valor. Fórmulas podem calcular totais, desde que estejam corretas e protegidas contra alterações acidentais.',
        bullets: [
          'Defina campos mínimos para cada lançamento.',
          'Combine quem revisa os registros.',
          'Confira se o ambiente escolhido permite edição simultânea.'
        ]
      },
      {
        title: '2. Formulário ligado à planilha',
        prompt:
          'Um formulário facilita o preenchimento recorrente pelo celular e padroniza as perguntas. A tabela continua sendo a base de consulta; confira como corrigir uma resposta enviada.'
      },
      {
        title: '3. Lista com campos personalizados',
        prompt:
          'Listas ajudam a localizar registros curtos e seus detalhes. Cálculos, relatórios e exportação dependem da implementação; verifique essas funções antes de transferir seu histórico.'
      },
      {
        title: '4. Quadro de cartões',
        prompt:
          'Colunas como recebido, em revisão e revisado tornam o andamento visível. O quadro organiza tarefas, mas uma coluna com o nome aprovado não substitui um histórico de quem aprovou.'
      },
      {
        title: '5. Documento com tabela',
        prompt:
          'Para poucos registros, um documento pode reunir valores, comentários e o contexto de uma decisão. Conforme o volume cresce, revise se ainda é fácil filtrar, conferir e calcular.'
      },
      {
        title: 'Como experimentar sem perder o histórico',
        prompt:
          'Escolha um período curto e use registros de exemplo. Compare tempo para lançar, facilidade para corrigir e clareza da revisão. Guarde uma cópia do histórico antes de migrar definitivamente.',
        bullets: [
          'Teste no celular e no computador.',
          'Verifique acesso individual e permissões.',
          'Confira exportação e cópia de segurança.'
        ]
      }
    ]
  },
  {
    slug: 'software-de-planejamento-financeiro',
    kind: 'article',
    category: 'Planejamento financeiro',
    title: 'Como escolher um software de planejamento financeiro',
    excerpt:
      'Compare entrada de dados, colaboração e visão dos próximos meses. Um painel de gastos passados e uma ferramenta de planejamento atendem a perguntas diferentes.',
    readTime: '4 min',
    stage: 'Guia de escolha',
    audience: 'Pessoas, casais e equipes',
    ctaLabel: 'Conhecer o CoBudget',
    ctaPath: '/para-casa',
    heroPrompt:
      'Escolha uma ferramenta a partir da sua rotina: o que precisa registrar, quem participa e como as informações ajudam a decidir.',
    summaryPrompt:
      'Compare entrada de dados, colaboração e visão dos próximos meses. Um painel de gastos passados e uma ferramenta de planejamento atendem a perguntas diferentes.',
    takeaways: [
      'Separe registro do passado e projeção do futuro.',
      'Integração de dados e colaboração são capacidades diferentes.',
      'Compare uma decisão real antes de migrar toda a rotina.'
    ],
    publishedAt: '2026-12-11T12:00:00.000Z',
    updatedAt: '2026-12-21',
    sections: [
      {
        title: 'Comece pela sua rotina',
        prompt:
          'Uma ferramenta é útil quando você consegue manter os dados e voltar a eles para tomar decisões. Antes de comparar telas, defina o problema que quer resolver.',
        media: [
          {
            src: '/blog-assets/editorial/2f615797224218a8dad8.webp',
            alt: 'Notebook, computador e tablet com planilhas e painéis abstratos sobre uma mesa'
          }
        ]
      },
      {
        title: '1. Defina a pergunta que precisa responder',
        prompt:
          'Organizar lançamentos ajuda a entender o que aconteceu. Planejar exige também representar compromissos futuros e avaliar o que muda quando uma escolha altera os próximos meses.'
      },
      {
        title: '2. Entenda como os dados entram',
        prompt:
          'Planilhas podem ser preenchidas manualmente; outros sistemas recebem arquivos ou oferecem integrações. Confira formatos aceitos, frequência de atualização e tratamento de registros repetidos. Não presuma atualização instantânea.',
        bullets: [
          'Conferir origem e data dos dados.',
          'Entender como corrigir ou substituir uma importação.',
          'Verificar a possibilidade de exportar o histórico.'
        ]
      },
      {
        title: '3. Confira o trabalho em conjunto',
        prompt:
          'Enviar uma cópia do arquivo, compartilhar uma visualização e editar a mesma base são experiências diferentes. Teste contas individuais, permissões e rastreabilidade de alterações conforme a necessidade do grupo.'
      },
      {
        title: '4. Compare cenários',
        prompt:
          'Use uma despesa real como exemplo: pagar agora ou parcelar, antecipar uma compra ou adiar. Registre premissas, custo total e impacto mês a mês. Uma projeção depende dessas premissas e não garante o resultado futuro.'
      },
      {
        title: '5. Avalie o custo de manter a rotina',
        prompt:
          'Além do preço, considere o tempo de preenchimento, a necessidade de revisão, a continuidade do acesso e a facilidade de sair com seus dados. Recursos e limites devem ser conferidos no plano atual de cada fornecedor.'
      },
      {
        title: 'Um teste pequeno para decidir',
        prompt:
          'Antes de mover tudo, registre um mês de exemplo, inclua um compromisso futuro e compare duas alternativas. A ferramenta escolhida deve tornar essa comparação compreensível para quem participa.'
      }
    ]
  },
  {
    slug: 'melhor-app-de-financas-pessoais',
    kind: 'article',
    category: 'Organização financeira',
    title: 'Como escolher um app de finanças pessoais para sua rotina',
    excerpt:
      'O melhor formato depende de como você registra, revisa e decide. Compare uma ferramenta individual com uma base compartilhada usando situações que você vive de verdade.',
    readTime: '4 min',
    stage: 'Guia de escolha',
    audience: 'Pessoas, casais e equipes',
    ctaLabel: 'Conhecer o CoBudget',
    ctaPath: '/para-casa',
    heroPrompt:
      'Escolha uma ferramenta a partir da sua rotina: o que precisa registrar, quem participa e como as informações ajudam a decidir.',
    summaryPrompt:
      'O melhor formato depende de como você registra, revisa e decide. Compare uma ferramenta individual com uma base compartilhada usando situações que você vive de verdade.',
    takeaways: [
      'Escolha pelo uso, não pela quantidade de telas.',
      'Dados organizados precisam de uma rotina de revisão.',
      'Colaboração exige mais do que compartilhar uma senha.'
    ],
    publishedAt: '2026-12-18T12:00:00.000Z',
    updatedAt: '2026-12-21',
    sections: [
      {
        title: 'Comece pela sua rotina',
        prompt:
          'Uma ferramenta é útil quando você consegue manter os dados e voltar a eles para tomar decisões. Antes de comparar telas, defina o problema que quer resolver.',
        media: [
          {
            src: '/blog-assets/editorial/63051d9ac4e4f9464b4d.webp',
            alt: 'Notebook com tabela aberta ao lado de um celular e um caderno sem inscrições'
          }
        ]
      },
      {
        title: 'Comece com três perguntas',
        prompt:
          'O que você esquece de registrar? Que decisão hoje toma sem informação? Quem mais precisa participar? As respostas ajudam a distinguir uma necessidade de registro, de acompanhamento ou de planejamento.'
      },
      {
        title: 'Para registrar sozinho',
        prompt:
          'Uma lista estruturada, planilha ou aplicativo individual pode ajudar a acompanhar receitas e despesas. Teste a facilidade de lançamento, busca e correção com exemplos do seu dia a dia.'
      },
      {
        title: 'Para organizar em casal ou equipe',
        prompt:
          'Compare uma base compartilhada com o envio de cópias separadas. Confira o que cada pessoa pode ver e alterar; não use o compartilhamento de senha como substituto de permissões individuais.'
      },
      {
        title: 'Para olhar os próximos meses',
        prompt:
          'Confira se consegue representar despesas recorrentes e compromissos futuros, além do histórico. Uma visão de futuro deve deixar claras as premissas usadas, sem apresentar estimativas como dinheiro garantido.'
      },
      {
        title: 'Antes de mudar de ferramenta',
        prompt:
          'Guarde uma cópia dos registros atuais e experimente uma pequena parte da rotina. Se a opção não servir, você precisa conseguir sair sem perder o histórico.',
        bullets: [
          'Confira os limites do plano.',
          'Teste a exportação dos seus dados.',
          'Entenda o que acontece ao cancelar.'
        ]
      }
    ]
  },
  {
    slug: 'melhor-app-para-controle-de-gastos-gratuito',
    kind: 'article',
    category: 'Organização financeira',
    title: 'Ferramenta gratuita de gastos: o que conferir antes de escolher',
    excerpt:
      'Compare o que permanece disponível sem pagar, quais limites afetam sua rotina e como levar seus registros para outro lugar. Gratuidade e período de teste são condições diferentes.',
    readTime: '4 min',
    stage: 'Guia de escolha',
    audience: 'Pessoas, casais e equipes',
    ctaLabel: 'Conhecer o CoBudget',
    ctaPath: '/para-casa',
    heroPrompt:
      'Escolha uma ferramenta a partir da sua rotina: o que precisa registrar, quem participa e como as informações ajudam a decidir.',
    summaryPrompt:
      'Compare o que permanece disponível sem pagar, quais limites afetam sua rotina e como levar seus registros para outro lugar. Gratuidade e período de teste são condições diferentes.',
    takeaways: [
      'Teste gratuito e plano gratuito têm condições distintas.',
      'Confira limites de participantes, histórico e exportação.',
      'O formato deve facilitar uma rotina que você consegue manter.'
    ],
    publishedAt: '2026-12-09T00:41:06.596Z',
    updatedAt: '2026-12-21',
    sections: [
      {
        title: 'Comece pela sua rotina',
        prompt:
          'Uma ferramenta é útil quando você consegue manter os dados e voltar a eles para tomar decisões. Antes de comparar telas, defina o problema que quer resolver.',
        media: [
          {
            src: '/blog-assets/editorial/73bcd96f1e37977c4683.webp',
            alt: 'Celular e notebook lado a lado com interfaces de registro e organização'
          }
        ]
      },
      {
        title: 'Plano gratuito ou período de teste?',
        prompt:
          'Um teste oferece acesso por um período definido. Um plano gratuito pode manter funções sem mensalidade, mas ter limites de uso. Confira prazo, exigência de cartão, renovação e como cancelar nas condições atuais do fornecedor.'
      },
      {
        title: 'O registro que sua rotina exige',
        prompt:
          'Para lançamentos simples, listas e planilhas podem atender. Um formulário pode ajudar a padronizar o preenchimento. Se precisar de totais, filtros ou relatórios, confira essas funções no plano disponível.'
      },
      {
        title: 'Quando outras pessoas participam',
        prompt:
          'Verifique quantidade de participantes e permissões. Compartilhar um documento não garante as mesmas funções de um aplicativo com contas individuais; teste o acesso antes de concentrar o histórico.'
      },
      {
        title: 'Integrações e continuidade',
        prompt:
          'Importação de arquivos, conexões bancárias e sincronização podem ter condições próprias. Não presuma que todos os recursos fazem parte da modalidade gratuita.',
        bullets: [
          'Entenda como atualizar e corrigir os dados.',
          'Confira exportação e retenção do histórico.',
          'Guarde uma cópia antes de mudar de ferramenta.'
        ]
      },
      {
        title: 'Como comparar sem compromisso',
        prompt:
          'Use registros de exemplo e confira se consegue lançar, corrigir, consultar e exportar. Escolha a opção que atende à sua necessidade atual com condições claras, sem depender de uma promessa de economia.'
      }
    ]
  }
]
