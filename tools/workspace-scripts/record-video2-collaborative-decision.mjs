import { mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'

const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright'
const { chromium } = await import(playwrightModule)

const appBase = process.env.COBUDGET_APP_URL || 'http://127.0.0.1:5173'
const outputDir = process.env.COBUDGET_VIDEO_DIR || '/private/tmp/cobudget-videos'
const outputFile = path.join(outputDir, 'cobudget-video-2-decisao-colaborativa-pt.webm')
const failureShot = path.join(outputDir, 'cobudget-video-2-failure.png')
const viewport = {
  width: Number(process.env.COBUDGET_VIDEO_WIDTH || 1440),
  height: Number(process.env.COBUDGET_VIDEO_HEIGHT || 900),
}
const workspaceId = 'video-workspace-0001'
const budgetId = 'video-budget-2026-07'
const scenarioId = 'video-scenario-marketing'
const decisionId = 'video-decision-marketing'
const nowIso = new Date().toISOString()

const demoBudget = {
  id: budgetId,
  workspaceId,
  periodMonth: 7,
  periodYear: 2026,
  status: 'ACTIVE',
  totalIncome: 5000,
  totalExpense: 0,
  net: 5000,
  createdAt: nowIso,
  updatedAt: nowIso,
  lines: [
    { id: 'line-income-1', category: 'Baseline mensal', type: 'INCOME', plannedAmount: 5000 },
  ],
}

const savedScenario = {
  id: scenarioId,
  budgetId,
  name: 'Aumentar gasto de marketing',
  description: 'Campanha e ferramentas para acelerar aquisição.',
  scenarioType: 'STANDARD',
  sourceType: 'BUDGET_BASED',
  months: 6,
  decisionStatus: 'STABLE',
  summary: 'O cenário mantém o caixa positivo e deixa a decisão pronta para alinhamento do time.',
  projectedFinalBalance: 12000,
  scenarioMonthlyImpact: -3000,
  impactedGoalsCount: 0,
  impactedGoalNames: [],
  createdAt: nowIso,
  deltas: [
    {
      label: 'Campanha de marketing',
      type: 'MONTHLY_EXPENSE',
      temporalType: 'ONGOING',
      amount: 2650,
      startMonthOffset: 0,
    },
    {
      label: 'Ferramentas de crescimento',
      type: 'MONTHLY_EXPENSE',
      temporalType: 'ONGOING',
      amount: 350,
      startMonthOffset: 0,
    },
  ],
  lines: demoBudget.lines.map((line) => ({
    id: `scenario-${line.id}`,
    category: line.category,
    type: line.type,
    originalAmount: line.plannedAmount,
    adjustedAmount: line.plannedAmount,
    delta: 0,
  })),
}

const demoSimulation = {
  scenarioName: savedScenario.name,
  sourceType: 'BUDGET_BASED',
  months: 6,
  currentBalance: 0,
  baselineMonthlyNet: 5000,
  scenarioMonthlyImpact: -3000,
  projectedFinalBalance: 12000,
  decisionStatus: 'STABLE',
  firstRiskMonth: null,
  availableForGoals: 2000,
  impactedGoalsCount: 0,
  summary: 'Este cenário mantém o caixa positivo enquanto aumenta o investimento em marketing.',
  impactedGoalNames: [],
  forecast: [
    ['2026-08', 5000, 2000],
    ['2026-09', 10000, 4000],
    ['2026-10', 15000, 6000],
    ['2026-11', 20000, 8000],
    ['2026-12', 25000, 10000],
    ['2027-01', 30000, 12000],
  ].map(([month, baselineProjectedBalance, scenarioProjectedBalance]) => ({
    month,
    baselineProjectedBalance,
    scenarioProjectedBalance,
    deltaImpact: -3000,
    status: 'STABLE',
  })),
  projection: [],
}

const billing = {
  workspaceId,
  hasPremiumAccess: true,
  hasPlanAccess: true,
  subscriptionStatus: 'ACTIVE',
  currentPlanTier: 'TEAM',
  currentBillingCycle: 'MONTHLY',
  capabilities: {
    aiEnabled: true,
    connectedFinanceEnabled: true,
    collaborationEnabled: true,
    planningIntelligenceEnabled: true,
    advancedScenariosEnabled: true,
    advancedCashflowEnabled: true,
    advancedToolsEnabled: true,
  },
  checkedAt: nowIso,
}

let persistedDecision = null
let voteCounter = 0
let commentCounter = 0

const makeDecision = () => ({
  id: decisionId,
  scenarioId,
  title: savedScenario.name,
  summary: 'Decidir se o investimento de marketing entra no próximo ciclo.',
  status: 'OPEN',
  createdAt: nowIso,
  appliedAt: null,
  comments: [
    {
      id: 'comment-ana-1',
      decisionId,
      authorId: 'ana-growth',
      body: 'Podemos revisar CAC e caixa em 30 dias antes de escalar.',
      createdAt: nowIso,
    },
  ],
  approveVotes: 0,
  rejectVotes: 0,
  currentUserVote: null,
  currentUserVoteJustification: null,
  votes: [],
  currentUserOwner: true,
  canCurrentUserApply: false,
  applyBlockedReason: 'Ainda não há aprovações suficientes',
})

const fulfillJson = (route, data, status = 200) =>
  route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) })

async function installDemoApi(context) {
  await context.route(/https?:\/\/.*iubenda\..*/, (route) => route.abort())
  await context.route(/https?:\/\/cs\.iubenda\.com\/.*/, (route) => route.abort())
  await context.route('http://localhost:8080/api/**', async (route) => {
    const url = new URL(route.request().url())
    const pathName = url.pathname.replace(/^\/api/, '')
    const method = route.request().method().toUpperCase()

    if (pathName === '/budgets/current') return fulfillJson(route, demoBudget)
    if (pathName === '/budgets') return fulfillJson(route, [demoBudget])
    if (pathName === '/billing/access') return fulfillJson(route, billing)
    if (pathName === '/notifications') return fulfillJson(route, [])
    if (pathName === '/notifications/unread-count') return fulfillJson(route, { unreadCount: 0 })
    if (pathName === '/scenarios/simulate' && method === 'POST') return fulfillJson(route, demoSimulation)
    if (pathName === '/scenarios' && method === 'GET') return fulfillJson(route, [savedScenario])
    if (pathName === `/decisions/from-scenario/${scenarioId}` && method === 'POST') {
      persistedDecision = makeDecision()
      return fulfillJson(route, persistedDecision)
    }
    if (pathName === `/decisions/${decisionId}/vote` && method === 'POST') {
      voteCounter += 1
      const body = JSON.parse(route.request().postData() || '{}')
      const voteValue = body.vote === 'REJECT' ? 'REJECT' : 'APPROVE'
      const vote = {
        id: `vote-${voteCounter}`,
        decisionId,
        userId: 'gustavo-owner',
        voteValue,
        justification: body.justification || null,
        createdAt: new Date().toISOString(),
      }
      persistedDecision = {
        ...(persistedDecision || makeDecision()),
        approveVotes: voteValue === 'APPROVE' ? 1 : 0,
        rejectVotes: voteValue === 'REJECT' ? 1 : 0,
        currentUserVote: voteValue,
        currentUserVoteJustification: vote.justification,
        votes: [vote],
        canCurrentUserApply: voteValue === 'APPROVE',
        applyBlockedReason: null,
      }
      return fulfillJson(route, {
        totalApproves: persistedDecision.approveVotes,
        totalRejects: persistedDecision.rejectVotes,
        userVote: voteValue,
        userJustification: vote.justification,
      })
    }
    if (pathName === `/decisions/${decisionId}/comments` && method === 'POST') {
      commentCounter += 1
      const body = JSON.parse(route.request().postData() || '{}')
      const comment = {
        id: `comment-${commentCounter}`,
        decisionId,
        authorId: 'gustavo-owner',
        body: body.content || 'Alinhado. Vamos testar por 60 dias.',
        createdAt: new Date().toISOString(),
      }
      persistedDecision = {
        ...(persistedDecision || makeDecision()),
        comments: [...((persistedDecision || makeDecision()).comments || []), comment],
      }
      return fulfillJson(route, comment)
    }
    if (pathName === '/decisions' && method === 'GET') {
      return fulfillJson(route, persistedDecision ? [persistedDecision] : [])
    }
    if (pathName === '/workspaces') {
      return fulfillJson(route, [{ workspaceId, workspaceName: 'PRINCIPAL', role: 'ROLE_OWNER' }])
    }
    if (pathName.startsWith('/workspaces/')) {
      return fulfillJson(route, { workspaceId, workspaceName: 'PRINCIPAL', name: 'PRINCIPAL' })
    }

    return fulfillJson(route, method === 'GET' ? [] : { success: true })
  })
}

async function installSession(context) {
  await context.addInitScript(
    ({ workspaceId }) => {
      sessionStorage.setItem(
        'userStore',
        JSON.stringify({
          token: 'video-token',
          auth: true,
          user: {
            id: 'video-user',
            username: 'Gustavo',
            email: 'video@cobudget.app',
            language: 'PT',
            workspaces: [{ workspaceId, workspaceName: 'PRINCIPAL', role: 'ROLE_OWNER' }],
            userRoles: ['ROLE_USER'],
          },
          currentWorkspaceId: workspaceId,
          tenantRole: 'ROLE_OWNER',
          language: 'PT',
          preferredTheme: 'dark',
          appVoice: 'default',
        }),
      )
      localStorage.setItem(
        'userPreference',
        JSON.stringify({
          preferredMode: 'tenant',
          preferredWorkspaceId: workspaceId,
          preferredTheme: 'dark',
          appVoice: 'default',
        }),
      )
    },
    { workspaceId },
  )
}

async function installCursor(page) {
  await page.addStyleTag({
    content: `
      * { cursor: none !important; }
      #video-cursor {
        position: fixed;
        left: 0;
        top: 0;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        border: 2px solid rgba(255,255,255,.92);
        background: rgba(255, 111, 66, .88);
        box-shadow: 0 8px 24px rgba(0,0,0,.32);
        transform: translate(-40px, -40px);
        z-index: 2147483647;
        pointer-events: none;
        transition: transform 420ms cubic-bezier(.2,.8,.2,1), scale 160ms ease;
      }
      #video-cursor.is-clicking { scale: .72; }
    `,
  })
  await page.evaluate(() => {
    const cursor = document.createElement('div')
    cursor.id = 'video-cursor'
    document.body.appendChild(cursor)
  })
}

async function moveCursor(page, x, y, duration = 420) {
  await page.evaluate(
    ({ x, y }) => {
      document.getElementById('video-cursor').style.transform = `translate(${x}px, ${y}px)`
    },
    { x, y },
  )
  await page.mouse.move(x + 8, y + 8, { steps: Math.max(8, Math.round(duration / 28)) })
  await page.waitForTimeout(duration)
}

async function clickCenter(page, locator, options = {}) {
  await locator.scrollIntoViewIfNeeded()
  const box = await locator.boundingBox()
  if (!box) throw new Error(`Could not find locator box for ${options.name || 'target'}`)
  const x = box.x + box.width / 2 - 8
  const y = box.y + box.height / 2 - 8
  await moveCursor(page, x, y, options.moveMs || 430)
  await page.evaluate(() => document.getElementById('video-cursor').classList.add('is-clicking'))
  await page.mouse.click(x + 8, y + 8)
  await page.waitForTimeout(140)
  await page.evaluate(() => document.getElementById('video-cursor').classList.remove('is-clicking'))
}

async function fillField(page, locator, value) {
  await clickCenter(page, locator)
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.type(String(value), { delay: 16 })
}

let activePage = null

async function main() {
  await mkdir(outputDir, { recursive: true })

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    locale: 'pt-BR',
    recordVideo: { dir: outputDir, size: viewport },
  })

  await installSession(context)
  await installDemoApi(context)

  const page = await context.newPage()
  activePage = page
  await page.goto(`${appBase}/decisions?scenarios=${scenarioId}`, { waitUntil: 'networkidle' })
  await installCursor(page)
  await page.waitForTimeout(700)

  await clickCenter(page, page.getByRole('button', { name: 'Nova decisão a partir do cenário' }), {
    name: 'Nova decisão a partir do cenário',
  })
  await page.waitForTimeout(450)
  await clickCenter(page, page.getByText('Aumentar gasto de marketing', { exact: true }), {
    name: 'Selecionar cenário',
  })
  await page.waitForTimeout(260)
  await clickCenter(page, page.getByRole('button', { name: 'Criar decisão' }), {
    name: 'Criar decisão',
  })
  await page.waitForSelector('text=Decisão do time', { timeout: 10_000 })
  await page.waitForTimeout(650)

  await clickCenter(page, page.getByRole('button', { name: 'Votar a favor' }), {
    name: 'Votar a favor',
  })
  await page.waitForTimeout(350)
  await fillField(
    page,
    page.getByLabel('Opcional: explique seu raciocínio'),
    'Alinhado para testar com limite claro.',
  )
  await page.waitForTimeout(220)
  await clickCenter(page, page.getByRole('button', { name: 'Enviar voto' }), {
    name: 'Enviar voto',
  })
  await page.waitForSelector('text=1 aprovações', { timeout: 10_000 })
  await page.waitForTimeout(650)

  await clickCenter(page, page.getByText('Discussão do time'), { name: 'Discussão do time' })
  await page.waitForTimeout(450)
  await fillField(page, page.getByLabel('Adicionar comentário...'), 'Testar por 60 dias e revisar CAC.')
  await page.waitForTimeout(220)
  await clickCenter(page, page.locator('.cb-decision-card__discussion button').last(), {
    name: 'Adicionar comentário',
  })
  await page.waitForSelector('text=Testar por 60 dias', { timeout: 10_000 })
  await page.waitForTimeout(700)

  await moveCursor(page, viewport.width * 0.66, viewport.height * 0.32, 520)
  await page.waitForTimeout(900)
  await moveCursor(page, viewport.width * 0.42, viewport.height * 0.58, 520)
  await page.waitForTimeout(1200)

  const video = page.video()
  await context.close()
  await browser.close()

  const recordedPath = await video.path()
  await copyFile(recordedPath, outputFile)
  console.log(outputFile)
}

main().catch(async (error) => {
  if (activePage) {
    try {
      await activePage.screenshot({ path: failureShot, fullPage: false })
      console.error(`Failure screenshot: ${failureShot}`)
    } catch {
      // ignore screenshot errors while preserving the original failure
    }
  }
  console.error(error)
  process.exit(1)
})
