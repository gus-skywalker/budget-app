import { mkdir, copyFile } from 'node:fs/promises'
import path from 'node:path'

const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'playwright'
const { chromium } = await import(playwrightModule)

const appBase = process.env.COBUDGET_APP_URL || 'http://127.0.0.1:5174'
const outputDir = process.env.COBUDGET_VIDEO_DIR || '/private/tmp/cobudget-videos'
const outputFile = path.join(outputDir, 'cobudget-openfinance-guia-pt.webm')
const failureShot = path.join(outputDir, 'cobudget-openfinance-guia-failure.png')
const viewport = {
  width: Number(process.env.COBUDGET_VIDEO_WIDTH || 1440),
  height: Number(process.env.COBUDGET_VIDEO_HEIGHT || 900),
}

const workspaceId = 'video-workspace-openfinance'
const today = new Date('2026-07-31T12:00:00-03:00')
const nowIso = today.toISOString()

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

const openFinanceConnection = {
  id: 'of-conn-itau-demo',
  provider: 'DEV_MOCK',
  holderId: 'holder-demo',
  institutionKey: 'itau',
  institutionName: 'Itaú',
  bankCode: '341',
  status: 'CONNECTED',
  accessScope: 'ACCOUNTS_TRANSACTIONS',
  sharingPolicy: 'WORKSPACE_AGGREGATES',
  planningSharingLevel: 'AGGREGATES',
  consentStatus: 'AUTHORIZED_READY',
  payerDocumentType: 'CNPJ',
  payerName: 'CoBudget Demo LTDA',
  payerDocumentMasked: '********0001',
  accountNumberMasked: '****4321',
  displayName: 'Conta PJ principal',
  connectedByUserId: 'video-user',
  connectedByRole: 'ROLE_OWNER',
  authorizationLink: null,
  authorizationLinkExpiresAt: null,
  lastProviderStatus: 'AUTHORIZED',
  lastProviderStatusCheckedAt: nowIso,
  openfinanceId: 'of-provider-demo',
  openfinanceLink: null,
  statementType: 'BANK_ACCOUNT',
  cardNumber: null,
  linkedAccountsCount: 1,
  lastErrorSummary: null,
  connectedAt: nowIso,
  readyForSyncAt: nowIso,
  lastSyncedAt: nowIso,
  lastSyncFrom: '2026-07-01',
  lastSyncTo: '2026-07-31',
}

const accounts = [
  {
    id: 'account-openfinance-itau',
    name: 'Conta PJ principal',
    provider: 'OPEN_FINANCE',
    type: 'CHECKING',
    institutionName: 'Itaú',
    accountNumberMasked: '****4321',
    balance: 17840,
    currency: 'BRL',
    visibilityScope: 'WORKSPACE',
  },
]

const transactions = [
  {
    id: 'tx-of-1',
    direction: 'OUTFLOW',
    description: 'Google Ads',
    amount: 1200,
    date: '2026-07-29',
    periodMonth: 7,
    periodYear: 2026,
    category: 'Marketing',
    categoryId: 3,
    accountId: 'account-openfinance-itau',
    accountName: 'Conta PJ principal',
    provider: 'OPEN_FINANCE',
    source: 'OPEN_FINANCE',
    visibilityScope: 'WORKSPACE',
    paymentMethod: null,
    excludedFromPlanning: false,
    importedAt: nowIso,
    openFinanceConnectionId: openFinanceConnection.id,
  },
  {
    id: 'tx-of-2',
    direction: 'OUTFLOW',
    description: 'AWS Brasil',
    amount: 430,
    date: '2026-07-27',
    periodMonth: 7,
    periodYear: 2026,
    category: 'Infraestrutura',
    categoryId: 4,
    accountId: 'account-openfinance-itau',
    accountName: 'Conta PJ principal',
    provider: 'OPEN_FINANCE',
    source: 'OPEN_FINANCE',
    visibilityScope: 'WORKSPACE',
    paymentMethod: null,
    excludedFromPlanning: false,
    importedAt: nowIso,
    openFinanceConnectionId: openFinanceConnection.id,
  },
  {
    id: 'tx-of-3',
    direction: 'OUTFLOW',
    description: 'Assinatura CRM',
    amount: 289,
    date: '2026-07-24',
    periodMonth: 7,
    periodYear: 2026,
    category: null,
    categoryId: null,
    accountId: 'account-openfinance-itau',
    accountName: 'Conta PJ principal',
    provider: 'OPEN_FINANCE',
    source: 'OPEN_FINANCE',
    visibilityScope: 'WORKSPACE',
    paymentMethod: null,
    excludedFromPlanning: false,
    importedAt: nowIso,
    openFinanceConnectionId: openFinanceConnection.id,
  },
]

const fulfillJson = (route, data, status = 200) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(data),
  })

async function installSession(context) {
  await context.addInitScript(({ workspaceId }) => {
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
  }, { workspaceId })
}

async function installDemoApi(context) {
  await context.route(/https?:\/\/.*iubenda\..*/, (route) => route.abort())
  await context.route('http://localhost:8080/api/**', async (route) => {
    const url = new URL(route.request().url())
    const pathName = url.pathname.replace(/^\/api/, '')
    const method = route.request().method().toUpperCase()

    if (pathName === '/billing/access') return fulfillJson(route, billing)
    if (pathName === '/workspaces') {
      return fulfillJson(route, [{ workspaceId, workspaceName: 'PRINCIPAL', role: 'ROLE_OWNER' }])
    }
    if (pathName.startsWith('/workspaces/')) {
      return fulfillJson(route, { workspaceId, workspaceName: 'PRINCIPAL', name: 'PRINCIPAL' })
    }
    if (pathName === '/notifications') return fulfillJson(route, [])
    if (pathName === '/notifications/unread-count') return fulfillJson(route, { unreadCount: 0 })
    if (pathName === '/open-finance/connections' && method === 'GET') {
      return fulfillJson(route, [openFinanceConnection])
    }
    if (pathName === '/open-finance/connections' && method === 'POST') {
      return fulfillJson(route, {
        ...openFinanceConnection,
        consentStatus: 'PENDING_AUTHORIZATION',
        authorizationLink: 'https://bank.example/authorize',
      })
    }
    if (pathName === '/open-finance/holders' && method === 'GET') return fulfillJson(route, [])
    if (pathName === '/open-finance/holders/lookup' && method === 'POST') {
      return fulfillJson(route, { holder: null })
    }
    if (pathName === '/open-finance/holders' && method === 'POST') {
      return fulfillJson(route, {
        id: 'holder-demo',
        name: 'CoBudget Demo LTDA',
        documentType: 'CNPJ',
        documentMasked: '********0001',
        email: 'financeiro@cobudget.app',
      })
    }
    if (pathName === '/open-finance/sync-history') {
      return fulfillJson(route, [
        {
          id: 'sync-1',
          connectionId: openFinanceConnection.id,
          institutionName: 'Itaú',
          syncFrom: '2026-07-01',
          syncTo: '2026-07-31',
          fetchedCount: 24,
          accountsCreated: 1,
          accountsUpdated: 1,
          transactionsCreated: 18,
          transactionsUpdated: 2,
          limitsUpserted: 0,
          metadataUpserted: 1,
          accountsSkippedDueToRateLimit: 0,
          reconciliationConflicts: 0,
          trigger: 'AUTOMATIC',
          status: 'SUCCESS',
          errorSummary: null,
          providerProtocolId: 'of-protocol-demo',
          createdAt: nowIso,
        },
      ])
    }
    if (pathName === '/open-finance/conflicts') return fulfillJson(route, [])
    if (pathName === '/open-finance/summary') {
      return fulfillJson(route, {
        connectionCount: 1,
        openConflicts: 0,
        importedTransactions: 18,
        lastSyncAt: nowIso,
      })
    }
    if (pathName === '/open-finance/bank-categories') return fulfillJson(route, [])
    if (pathName === '/open-finance/category-mappings') return fulfillJson(route, [])
    if (pathName === '/accounts') return fulfillJson(route, accounts)
    if (pathName === '/transactions') {
      return fulfillJson(route, {
        items: transactions,
        total: transactions.length,
        limit: 200,
        offset: 0,
      })
    }
    if (pathName === '/transactions/daily-summary') {
      return fulfillJson(route, {
        days: [
          { date: '2026-07-24', total: 289, count: 1 },
          { date: '2026-07-27', total: 430, count: 1 },
          { date: '2026-07-29', total: 1200, count: 1 },
        ],
      })
    }
    if (pathName === '/transactions/summary') {
      return fulfillJson(route, {
        totalIncome: 0,
        totalExpense: 1919,
        net: -1919,
        transactionCount: transactions.length,
      })
    }
    if (pathName === '/categories') {
      return fulfillJson(route, [
        { id: 3, name: 'Marketing', type: 'EXPENSE' },
        { id: 4, name: 'Infraestrutura', type: 'EXPENSE' },
      ])
    }

    return fulfillJson(route, method === 'GET' ? [] : { success: true })
  })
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
      #of-video-caption {
        position: fixed;
        left: 56px;
        bottom: 44px;
        max-width: 680px;
        padding: 18px 22px;
        border-radius: 18px;
        background: rgba(8, 13, 24, .82);
        border: 1px solid rgba(255,255,255,.12);
        color: #f8fafc;
        box-shadow: 0 20px 56px rgba(0,0,0,.34);
        z-index: 2147483646;
        font: 700 30px Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #of-video-caption::before {
        content: '';
        display: inline-block;
        width: 5px;
        height: 32px;
        margin-right: 14px;
        border-radius: 999px;
        vertical-align: -7px;
        background: #2ed3b7;
      }
    `,
  })
  await page.evaluate(() => {
    const cursor = document.createElement('div')
    cursor.id = 'video-cursor'
    document.body.appendChild(cursor)
    const caption = document.createElement('div')
    caption.id = 'of-video-caption'
    caption.textContent = 'Conecte o Open Finance'
    document.body.appendChild(caption)
  })
}

async function setCaption(page, text) {
  await page.evaluate((value) => {
    document.getElementById('of-video-caption').textContent = value
  }, text)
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
  await page.waitForTimeout(180)
  await page.evaluate(() => document.getElementById('video-cursor').classList.remove('is-clicking'))
}

async function fillField(page, locator, value) {
  await clickCenter(page, locator)
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+A' : 'Control+A')
  await page.keyboard.type(String(value), { delay: 14 })
}

async function main() {
  await mkdir(outputDir, { recursive: true })

  const browser = await chromium.launch({
    headless: true,
    args: ['--autoplay-policy=no-user-gesture-required'],
  })
  const context = await browser.newContext({
    viewport,
    recordVideo: { dir: outputDir, size: viewport },
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
  })
  await installSession(context)
  await installDemoApi(context)

  const page = await context.newPage()
  try {
    await page.goto(`${appBase}/settings?tab=connections`, { waitUntil: 'networkidle' })
    await installCursor(page)
    await page.waitForTimeout(900)

    await setCaption(page, 'Abra Configurações e vá em Conexões')
    await clickCenter(page, page.getByRole('tab', { name: /Conexões/i }).first())
    await page.waitForTimeout(900)

    await setCaption(page, 'Clique em adicionar conexão')
    await clickCenter(page, page.getByRole('button', { name: /Adicionar conexão|Nova conexão|Conectar/i }).first())
    await page.waitForTimeout(700)

    await setCaption(page, 'Informe se a conexão é CPF ou CNPJ')
    await clickCenter(page, page.getByText(/Conta vinculada a um CNPJ/i).first())
    await clickCenter(page, page.getByRole('button', { name: /Continuar/i }).first())
    await page.waitForTimeout(650)

    await setCaption(page, 'Informe o documento do titular')
    await fillField(page, page.getByLabel('CNPJ').first(), '11222333000181')
    await clickCenter(page, page.getByRole('button', { name: /Continuar/i }).first())
    await page.waitForTimeout(450)

    await setCaption(page, 'Preencha os dados do titular')
    await fillField(page, page.getByLabel(/Razão social|Nome da empresa/i).first(), 'CoBudget Demo LTDA')
    await fillField(page, page.getByLabel(/E-mail/i).first(), 'financeiro@cobudget.app')
    await fillField(page, page.getByLabel(/CEP/i).first(), '01310930')
    await fillField(page, page.getByLabel(/Endereço/i).first(), 'Avenida Paulista')
    await fillField(page, page.getByLabel(/Número/i).first(), '1000')
    await fillField(page, page.getByLabel(/Bairro/i).first(), 'Bela Vista')
    await fillField(page, page.getByLabel(/Cidade/i).first(), 'São Paulo')
    await fillField(page, page.getByLabel(/Estado/i).first(), 'SP')
    await clickCenter(page, page.getByRole('button', { name: /Continuar/i }).first())
    await page.waitForTimeout(650)

    await setCaption(page, 'Escolha o banco')
    await fillField(page, page.getByLabel(/Buscar banco|Pesquisar banco|Banco/i).first(), 'Itaú')
    await page.waitForTimeout(500)
    await clickCenter(page, page.locator('.of-bank-option').first())
    await clickCenter(page, page.getByRole('button', { name: /Continuar/i }).first())
    await page.waitForTimeout(650)

    await setCaption(page, 'Confirme agência, conta e tipo de extrato')
    await fillField(page, page.getByLabel(/Agência/i).first(), '1234')
    await fillField(page, page.getByLabel(/^Conta$/i).first(), '98765432')
    await fillField(page, page.getByLabel(/Dígito da conta/i).first(), '1')
    await fillField(
      page,
      page.getByLabel(/Nome de exibição|Nome para exibição/i).first(),
      'Conta PJ principal'
    )
    await clickCenter(page, page.getByRole('button', { name: /Continuar/i }).first())
    await page.waitForTimeout(800)

    await setCaption(page, 'Revise permissões e continue para o banco')
    await clickCenter(page, page.getByRole('button', { name: /Continuar para o banco/i }).first())
    await page.waitForTimeout(950)

    await setCaption(page, 'Depois da autorização, confira o status')
    await page.keyboard.press('Escape')
    await page.goto(`${appBase}/settings?tab=connections`, { waitUntil: 'networkidle' })
    await installCursor(page)
    await page.waitForTimeout(1100)

    await setCaption(page, 'Verifique histórico e transações importadas')
    await clickCenter(page, page.getByRole('button', { name: /Ver transações importadas/i }).first())
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(900)

    await setCaption(page, 'Filtre por Open Finance em Transações')
    await clickCenter(page, page.getByRole('button', { name: /Open Finance/i }).first())
    await page.waitForTimeout(1800)

    await setCaption(page, 'Revise categoria, origem e impacto no planejamento')
    await moveCursor(page, 770, 470, 520)
    await page.waitForTimeout(1700)
  } catch (error) {
    await page.screenshot({ path: failureShot, fullPage: true })
    throw error
  } finally {
    await context.close()
    await browser.close()
  }

  const recorded = await page.video().path()
  await copyFile(recorded, outputFile)
  console.log(outputFile)
}

main()
