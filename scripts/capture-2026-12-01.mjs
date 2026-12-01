import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'

const require = createRequire(path.resolve(process.env.LAB_SOLOS_ROOT ?? '../lab-solos', 'frontend/package.json'))
const { chromium, expect } = require('@playwright/test')
const labon = 'http://127.0.0.1:4173'
const github = 'https://github.com/ifpebj-ti/lab-solos'
const output = path.resolve('public/screenshots/2026-12-01')
const captures = []
const browser = await chromium.launch()
await mkdir(output, { recursive: true })

const date = '2026-12-01'
const user = {
  id: 4242, nomeCompleto: 'Equipe de demonstração', email: 'labon@example.invalid',
  nivelUsuario: 'Administrador', tipoUsuario: 'Administrador', status: 'Habilitado',
  dataIngresso: '2026-09-01', telefone: null, responsavel: null,
}
const common = { status: 'Disponível', ultimaModificacao: date, localizacaoProduto: 'Armário A', lote: null }
const products = [
  { ...common, id: 901, nomeProduto: 'Béquer', tipoProduto: 'Vidraria', unidadeMedida: 'Unidade', quantidade: 4, quantidadeMinima: 10, capacidadeMl: 250, motivosAlerta: ['estoque_abaixo_minimo'] },
  { ...common, id: 902, nomeProduto: 'Ácido cítrico', tipoProduto: 'Químico', unidadeMedida: 'Grama', quantidade: 15, quantidadeMinima: 5, dataValidade: '2026-11-28', status: 'Vencido', motivosAlerta: ['validade'] },
]
const event = {
  id: 812, codigoEvento: 'EmissaoNotificacao', acao: 'emissao_notificacao',
  recurso: 'notificacao:812', dataHoraUtc: '2026-12-01T10:15:00Z', origem: 'UsuarioAutenticado',
  resultado: 'Sucesso', suspeita: false, categoriaDeteccao: 'AtividadeNormal',
  codigoRegraDeteccao: null, versaoRegraDeteccao: null, quantidadeObservadaDeteccao: null,
  revisaoClassificacao: 0, historicoClassificacao: [],
}

function paginated(itens) {
  return { itens, pagina: 1, tamanhoPagina: 100, totalItens: itens.length, totalPaginas: 1 }
}

async function save(page, file, subject, target = page, options = {}) {
  const destination = path.join(output, file + '.png')
  await page.evaluate(() => document.fonts.ready)
  await target.screenshot({ path: destination, animations: 'disabled', ...options })
  captures.push({
    arquivo: path.basename(destination),
    assunto: subject,
    pagina: page.url(),
    sha256: createHash('sha256').update(await readFile(destination)).digest('hex'),
  })
}

async function captureLabon() {
  const page = await browser.newPage({
    viewport: { width: 1240, height: 850 }, locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo', colorScheme: 'light', reducedMotion: 'reduce',
  })
  const pageErrors = []
  page.on('pageerror', error => pageErrors.push(error.message))
  await page.clock.setFixedTime(new Date(date + 'T12:00:00Z'))
  await page.addInitScript(() => {
    localStorage.setItem('labon.theme.v1', 'light')
    sessionStorage.setItem('auth:session-context', JSON.stringify({
      userId: '4242', role: 'Administrador', requiresPasswordChange: false,
    }))
    sessionStorage.setItem('auth:csrf-token', 'demo-csrf')
  })
  await page.route('**/env.js', route => route.fulfill({
    contentType: 'text/javascript', body: "window.env = { VITE_API_URL: '/api/' }",
  }))
  const fixtures = {
    'Auth/session': { userId: user.id, role: user.nivelUsuario, requiresPasswordChange: false, csrfToken: 'demo-csrf' },
    'Usuarios/4242': user,
    'System/quantities': { produtos: { Vidraria: 1, Quimico: 1, Outro: 0, Total: 2 } },
    'Produtos/catalogo-administrativo': paginated(products),
    'Produtos': paginated(products),
    'Produtos/emAlerta': products,
    'Notificacoes/minhas': [{
      id: 812, titulo: 'Atenção à validade no estoque',
      mensagem: 'Confira os produtos vencidos na tela de alertas.',
      tipo: 'Sistema', tipoTexto: 'Sistema', lida: false, dataCriacao: '2026-12-01T10:15:00Z',
    }],
    'Notificacoes/count-nao-lidas': { count: 1 },
    'Auditoria/logs': paginated([event]),
    'Auditoria/relatorio': { totalLogs: 1, logsSuspeitos: 0, logsCriticos: 0, logsPorTipo: {}, logsPorDia: {}, ultimosLogsSuspeitos: [] },
  }
  const unhandled = new Set()
  await page.route('**/api/**', route => {
    const request = route.request()
    const endpoint = new URL(request.url()).pathname.slice('/api/'.length)
    if (endpoint.toLowerCase() === 'produtos' && request.method() === 'POST') {
      assert.equal(request.postDataJSON().dataValidade, '2026-11-28')
      return route.fulfill({ status: 409, json: {
        status: 409, code: 'product_expiration_confirmation_required',
        title: 'Confirme o cadastro do químico vencido.', correlationId: 'demo-validade',
        dataValidade: '2026-11-28', diaCivil: date,
      } })
    }
    if (!Object.hasOwn(fixtures, endpoint)) unhandled.add(endpoint)
    return route.fulfill({ json: fixtures[endpoint] ?? [] })
  })

  await page.goto(labon + '/admin/insert')
  await expect(page.getByRole('heading', { name: 'Adicionar Bens' })).toBeVisible()
  await expect(page.locator('script[src*="/assets/index-"]')).toHaveCount(1)
  await page.locator('#nome').fill('Ácido cítrico')
  const formula = page.locator('#formula')
  await formula.fill('C6H8O7')
  await formula.press('Control+a')
  await page.getByRole('button', { name: 'Aplicar subscrito' }).click()
  await expect(formula).toHaveValue('C₆H₈O₇')
  await page.getByLabel('Marca').fill('Marca demonstrativa')
  await page.getByLabel('Peso Molecular (g/mol)').fill('192,124')
  await page.locator('#quantidade').fill('15')
  await page.locator('#minimo').fill('5')
  await page.getByRole('combobox', { name: 'Grupo' }).click()
  await page.getByRole('option', { name: 'Outros', exact: true }).click()
  await page.getByRole('combobox', { name: 'Selecione a unidade de medida' }).click()
  await page.getByRole('option', { name: 'Grama', exact: true }).click()
  await page.getByRole('textbox', { name: 'Data de Fabricação' }).fill('28/11/2025')
  await page.getByRole('textbox', { name: 'Data de Validade' }).fill('28/11/2026')
  await page.getByRole('heading', { name: 'Adicionar Bens' }).click()
  await save(page, 'labon-quimicos', 'Cadastro de químicos e data no formato brasileiro', page, { clip: { x: 268, y: 116, width: 944, height: 641 } })

  await page.getByRole('button', { name: 'Abrir calendário: Data de Fabricação' }).click()
  const calendar = page.getByRole('grid', { name: /2025/ })
  await expect(calendar).toBeVisible()
  await save(page, 'labon-calendario', 'Calendário com seleção de mês e ano', page.getByRole('dialog', { name: 'Abrir calendário: Data de Fabricação' }))
  await page.keyboard.press('Escape')

  await page.getByRole('button', { name: 'Adicionar', exact: true }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Produto vencido' })
  await expect(dialog.getByRole('button', { name: 'Adicionar mesmo assim' })).toBeVisible()
  await save(page, 'labon-validade', 'Confirmação de validade vencida', page, { clip: { x: 345, y: 270, width: 550, height: 310 } })
  await dialog.getByRole('button', { name: 'Cancelar' }).click()

  await page.getByRole('tab', { name: 'Vidrarias' }).click()
  await page.getByText('Categoria', { exact: true }).first().waitFor()
  await page.getByRole('textbox', { name: /^Nome/ }).fill('Béquer')
  await page.getByRole('spinbutton', { name: 'Quantidade (Un)', exact: false }).fill('4')
  await page.getByRole('spinbutton', { name: 'Quantidade Mínima (Un)', exact: false }).fill('10')
  await page.getByRole('spinbutton', { name: /Capacidade/ }).fill('250')
  await page.getByRole('combobox', { name: 'Categoria' }).click()
  await page.getByRole('option', { name: 'Cilíndrica', exact: true }).click()
  await page.getByRole('combobox', { name: 'Material' }).click()
  await page.getByRole('option', { name: 'Vidro Borossilicato', exact: true }).click()
  await page.getByRole('heading', { name: 'Adicionar Bens' }).click()
  await save(page, 'labon-vidrarias', 'Cadastro de vidrarias com categoria e capacidade', page, { clip: { x: 268, y: 116, width: 944, height: 512 } })

  await page.goto(labon + '/admin/search-material')
  await expect(page.getByText(/Béquer.*250/).first()).toBeVisible()
  const catalog = page.getByRole('img', { name: 'Alertas de produtos' }).locator('..')
  await save(page, 'labon-catalogo', 'Catálogo com capacidade, unidade e indicador de alerta', catalog)

  await page.goto(labon + '/admin/follow-up')
  const alerts = page.getByRole('list', { name: 'Produtos em alerta' })
  await expect(alerts.getByText(/Ácido cítrico/)).toBeVisible()
  await save(page, 'labon-alertas', 'Painel de alertas de estoque e validade', page, { clip: { x: 258, y: 160, width: 972, height: 665 } })

  await page.setViewportSize({ width: 1580, height: 870 })
  await page.goto(labon + '/admin/auditoria')
  await page.getByLabel('Recurso').fill('notificacao:812')
  await Promise.all([
    page.waitForResponse(response => {
      const url = new URL(response.url())
      return url.pathname.endsWith('/Auditoria/logs') && url.searchParams.get('recurso') === 'notificacao:812'
    }),
    page.getByRole('button', { name: 'Aplicar filtros' }).click(),
  ])
  const log = page.getByRole('row').filter({ hasText: 'notificacao:812' })
  await expect(log).toBeVisible()
  await save(page, 'labon-auditoria', 'Evento de exemplo na tela de auditoria', page.getByRole('region', { name: 'Logs de auditoria' }))
  await page.getByRole('button', { name: /Notificações/ }).first().click()
  const notification = page.getByText('Atenção à validade no estoque', { exact: true })
  await expect(notification).toBeVisible()
  const inbox = page.getByRole('dialog').filter({ has: notification })
  await save(page, 'labon-notificacoes', 'Aviso de validade na caixa do destinatário', inbox)
  assert.deepEqual(pageErrors, [])
  assert.deepEqual([...unhandled], [])
  await page.close()
}

async function captureGithub() {
  const page = await browser.newPage({ viewport: { width: 1260, height: 850 }, colorScheme: 'light' })
  for (const tag of ['2.8.0', '2.8.1', '2.9.0']) {
    await page.goto(github + '/releases/tag/' + tag, { waitUntil: 'domcontentloaded' })
    const heading = page.getByRole('heading', { name: tag, exact: true })
    await expect(heading).toBeVisible()
    const release = heading.locator('xpath=ancestor::*[.//h2[normalize-space()="What\'s Changed"]][1]')
    await save(page, 'github-release-' + tag, 'Publicação da release ' + tag, release)
  }

  await page.goto(github + '/actions/runs/46605575056', { waitUntil: 'domcontentloaded' })
  const success = page.getByText('Success', { exact: true }).first()
  await expect(success).toBeVisible()
  await save(page, 'github-ci', 'Execução de CI da Unidade 2 concluída com sucesso', page, { clip: { x: 0, y: 205, width: 1260, height: 540 } })

  await page.goto(github + '/pull/530', { waitUntil: 'domcontentloaded' })
  const metric = page.getByText(/Cobertura crítica: frontend 584/)
  await expect(metric).toBeVisible()
  const evidence = metric.locator('xpath=ancestor::ul[1]')
  await save(page, 'github-cobertura', 'Métricas de cobertura registradas na PR #530', evidence)

  await page.goto(github + '/issues?q=is%3Aissue+is%3Aopen+%22Unidade+2%22+in%3Atitle', { waitUntil: 'domcontentloaded' })
  await expect(page.getByText(/Comprovar a operação da VM/).first()).toBeVisible()
  const list = page.getByRole('main')
  await save(page, 'github-aceites', 'Issues abertas da Unidade 2', list, { timeout: 15000 })
  await page.close()
}

try {
  const results = await Promise.allSettled([captureLabon(), captureGithub()])
  for (const result of results) if (result.status === 'rejected') console.error(result.reason)
  assert.ok(results.every(result => result.status === 'fulfilled'), 'A captura das duas fontes deve terminar com sucesso')
  await writeFile(path.join(output, 'capturas.json'), JSON.stringify({
    periodo: '18/11 - 01/12/2026',
    interface: 'lab-solos tag 2.9.0 (f3a43fea63020cad5b1a272a6430bde46fca7d37), build local com API e dados sintéticos',
    github: 'Páginas públicas, consultadas sem autenticação',
    capturas: captures.sort((a, b) => a.arquivo.localeCompare(b.arquivo)),
  }, null, 2) + '\n')
  console.log(`${captures.length} capturas`)
} finally {
  await browser.close()
}
