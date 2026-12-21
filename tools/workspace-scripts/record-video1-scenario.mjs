import { mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'

const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright'
const { chromium } = await import(playwrightModule)
const appBase = process.env.COBUDGET_APP_URL || 'http://127.0.0.1:5173'
const outputDir = process.env.COBUDGET_VIDEO_DIR || '/private/tmp/cobudget-videos'
const locale = process.env.COBUDGET_VIDEO_LOCALE || 'pt'
const isPortuguese = locale.toLowerCase().startsWith('pt')
const outputFile = path.join(
  outputDir,
  isPortuguese
    ? 'cobudget-video-1-criar-cenario-pt.webm'
    : 'cobudget-video-1-create-scenario.webm',
)
const failureShot = path.join(outputDir, 'cobudget-video-1-failure.png')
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
    { id: 'line-income-1', category: 'Baseline monthly net', type: 'INCOME', plannedAmount: 5000 },
  ],
}

const demoSimulation = {
  scenarioName: isPortuguese ? 'Aumentar gasto de marketing' : 'Increase marketing spend',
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
  summary: isPortuguese
    ? 'Este cenário mantém o caixa positivo enquanto aumenta o investimento em marketing.'
    : 'This scenario keeps cashflow positive while increasing marketing spend.',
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
  projection: [
    ['2026-08', 5000, 2000, 'CONFIRMED'],
    ['2026-09', 10000, 4000, 'PROJECTED'],
    ['2026-10', 15000, 6000, 'PROJECTED'],
    ['2026-11', 20000, 8000, 'PROJECTED'],
    ['2026-12', 25000, 10000, 'PROJECTED'],
    ['2027-01', 30000, 12000, 'PROJECTED'],
  ].map(([period, baselineBalance, scenarioBalance, source]) => ({
    period,
    baselineIncome: 5000,
    baselineExpense: 0,
    baselineBalance,
    scenarioIncome: 5000,
    scenarioExpense: 3000,
    scenarioBalance,
    changeImpact: -3000,
    sources: [source],
  })),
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

const fulfillJson = (route, data, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(data),
  })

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
    ({ workspaceId, locale }) => {
      const language = String(locale || 'pt').toUpperCase().startsWith('PT') ? 'PT' : 'EN'
      sessionStorage.setItem(
        'userStore',
        JSON.stringify({
          token: 'video-token',
          auth: true,
          user: {
            id: 'video-user',
            username: 'Gustavo',
            email: 'video@cobudget.app',
            language,
            workspaces: [{ workspaceId, workspaceName: 'PRINCIPAL', role: 'ROLE_OWNER' }],
            userRoles: ['ROLE_USER'],
          },
          currentWorkspaceId: workspaceId,
          tenantRole: 'ROLE_OWNER',
          language,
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
    { workspaceId, locale },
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
  await page.keyboard.type(String(value), { delay: 18 })
}

let activePage = null

const labels = isPortuguese
  ? {
      newScenario: 'Novo cenário',
      next: 'Próximo',
      marketingTemplate: 'Aumentar gasto de marketing',
      simulate: 'Simular cenário',
      result: 'Resultado do cenário',
    }
  : {
      newScenario: 'New scenario',
      next: 'Next',
      marketingTemplate: 'Increase marketing spend',
      simulate: 'Simulate scenario',
      result: 'Scenario results',
    }

async function main() {
  await mkdir(outputDir, { recursive: true })

  const browser = await chromium.launch({ headless: true })
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    colorScheme: 'dark',
    locale: isPortuguese ? 'pt-BR' : 'en-US',
    recordVideo: { dir: outputDir, size: viewport },
  })

  await installSession(context)
  await installDemoApi(context)

  const page = await context.newPage()
  activePage = page
  await page.goto(`${appBase}/planning/scenarios`, { waitUntil: 'networkidle' })
  await installCursor(page)
  await page.waitForTimeout(650)

  await clickCenter(page, page.getByRole('button', { name: labels.newScenario }).first(), {
    name: labels.newScenario,
  })
  await page.waitForTimeout(420)

  await clickCenter(page, page.getByRole('button', { name: labels.next }), { name: labels.next })
  await page.waitForTimeout(320)

  await clickCenter(page, page.getByText(labels.marketingTemplate, { exact: true }), {
    name: labels.marketingTemplate,
  })
  await page.waitForTimeout(350)
  await clickCenter(page, page.getByRole('button', { name: labels.next }), { name: 'Next to adjustments' })
  await page.waitForTimeout(420)

  await fillField(page, page.locator('input[type="number"]').nth(1), '2650')
  await page.waitForTimeout(360)

  await clickCenter(page, page.getByRole('button', { name: labels.next }), { name: 'Next to review' })
  await page.waitForTimeout(380)
  await clickCenter(page, page.getByRole('button', { name: labels.simulate }), {
    name: labels.simulate,
  })

  await page.waitForURL('**/planning/scenarios/preview**', { timeout: 10_000 })
  await page.waitForSelector(`text=${labels.result}`, { timeout: 10_000 })
  await moveCursor(page, viewport.width * 0.28, viewport.height * 0.28, 520)
  await page.waitForTimeout(900)
  await moveCursor(page, viewport.width * 0.58, viewport.height * 0.42, 520)
  await page.waitForTimeout(1250)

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
