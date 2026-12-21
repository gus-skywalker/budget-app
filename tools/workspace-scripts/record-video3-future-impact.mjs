import { mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'

const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright'
const { chromium } = await import(playwrightModule)

const appBase = process.env.COBUDGET_APP_URL || 'http://127.0.0.1:5173'
const outputDir = process.env.COBUDGET_VIDEO_DIR || '/private/tmp/cobudget-videos'
const outputFile = path.join(outputDir, 'cobudget-video-3-impacto-futuro-pt.webm')
const failureShot = path.join(outputDir, 'cobudget-video-3-failure.png')
const viewport = {
  width: Number(process.env.COBUDGET_VIDEO_WIDTH || 1440),
  height: Number(process.env.COBUDGET_VIDEO_HEIGHT || 900),
}
const workspaceId = 'video-workspace-0001'
const budgetId = 'video-budget-2026-07'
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

const currency = (value) =>
  Number(value || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function simulationFromRequest(requestBody = {}) {
  const months = Number(requestBody.months || 6)
  const deltas = Array.isArray(requestBody.deltas) ? requestBody.deltas : []
  const monthlyExpense = deltas
    .filter((delta) => String(delta.type || '').includes('EXPENSE'))
    .filter((delta) => delta.temporalType !== 'SINGLE')
    .reduce((total, delta) => total + Number(delta.amount || 0), 0)
  const scenarioMonthlyImpact = -Math.abs(monthlyExpense || 0)
  const baselineMonthlyNet = 5000
  const scenarioMonthlyNet = baselineMonthlyNet + scenarioMonthlyImpact
  const projectedFinalBalance = scenarioMonthlyNet * months
  const decisionStatus =
    scenarioMonthlyNet < 0 ? 'ACTION_NEEDED' : scenarioMonthlyNet < 1500 ? 'WATCH' : 'STABLE'
  const firstRiskMonth = scenarioMonthlyNet < 0 ? '2026-08' : null

  const projection = Array.from({ length: months }, (_, index) => {
    const periodDate = new Date(2026, 7 + index, 1)
    const period = `${periodDate.getFullYear()}-${String(periodDate.getMonth() + 1).padStart(2, '0')}`
    return {
      period,
      baselineIncome: 5000,
      baselineExpense: 0,
      baselineBalance: baselineMonthlyNet * (index + 1),
      scenarioIncome: 5000,
      scenarioExpense: monthlyExpense,
      scenarioBalance: scenarioMonthlyNet * (index + 1),
      changeImpact: scenarioMonthlyImpact,
      sources: [index === 0 ? 'CONFIRMED' : 'PROJECTED'],
    }
  })

  return {
    scenarioName: requestBody.name || 'Aumentar gasto de marketing',
    sourceType: 'BUDGET_BASED',
    months,
    currentBalance: 0,
    baselineMonthlyNet,
    scenarioMonthlyImpact,
    projectedFinalBalance,
    decisionStatus,
    firstRiskMonth,
    availableForGoals: Math.max(0, scenarioMonthlyNet),
    impactedGoalsCount: decisionStatus === 'ACTION_NEEDED' ? 1 : decisionStatus === 'WATCH' ? 1 : 0,
    summary:
      decisionStatus === 'ACTION_NEEDED'
        ? `Este cenário pressiona o caixa: o líquido mensal cai para ${currency(scenarioMonthlyNet)}.`
        : decisionStatus === 'WATCH'
          ? `O caixa segue positivo, mas a folga mensal cai para ${currency(scenarioMonthlyNet)}.`
          : `Este cenário segue sustentável com ${currency(scenarioMonthlyNet)} por mês.`,
    impactedGoalNames: decisionStatus === 'STABLE' ? [] : ['Comprar carro'],
    forecast: projection.map((item) => ({
      month: item.period,
      baselineProjectedBalance: item.baselineBalance,
      scenarioProjectedBalance: item.scenarioBalance,
      deltaImpact: item.changeImpact,
      status: decisionStatus,
    })),
    projection,
  }
}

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
    if (pathName === '/scenarios/simulate' && method === 'POST') {
      return fulfillJson(route, simulationFromRequest(JSON.parse(route.request().postData() || '{}')))
    }
    if (pathName === '/scenarios' && method === 'GET') return fulfillJson(route, [])
    if (pathName === '/decisions' && method === 'GET') return fulfillJson(route, [])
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
  await page.goto(`${appBase}/planning/scenarios/new?template=increase_revenue`, {
    waitUntil: 'networkidle',
  })
  await installCursor(page)
  await page.waitForSelector('text=Ajustes simples', { timeout: 10_000 })
  await page.waitForTimeout(700)

  await moveCursor(page, viewport.width * 0.73, viewport.height * 0.38, 520)
  await page.waitForTimeout(550)
  await fillField(page, page.locator('input[type="number"]').nth(1), '5800')
  await page.waitForTimeout(650)
  await moveCursor(page, viewport.width * 0.58, viewport.height * 0.78, 520)
  await page.waitForTimeout(600)
  await clickCenter(page, page.getByRole('button', { name: 'Próximo' }), { name: 'Próximo' })
  await page.waitForTimeout(380)
  await clickCenter(page, page.getByRole('button', { name: 'Simular cenário' }), {
    name: 'Simular cenário',
  })

  await page.waitForURL('**/planning/scenarios/preview**', { timeout: 10_000 })
  await page.waitForSelector('text=Resultado do cenário', { timeout: 10_000 })
  await page.waitForTimeout(500)
  await moveCursor(page, viewport.width * 0.35, viewport.height * 0.27, 520)
  await page.waitForTimeout(700)
  await moveCursor(page, viewport.width * 0.61, viewport.height * 0.44, 520)
  await page.waitForTimeout(900)
  await clickCenter(page, page.getByText('Linhas da projeção'), { name: 'Linhas da projeção' })
  await page.waitForTimeout(1100)
  await moveCursor(page, viewport.width * 0.59, viewport.height * 0.72, 520)
  await page.waitForTimeout(1100)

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
