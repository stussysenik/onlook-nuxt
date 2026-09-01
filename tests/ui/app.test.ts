import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import puppeteer from 'puppeteer'
import type { Browser, Page } from 'puppeteer'

const BASE_URL = process.env.TEST_URL || 'http://localhost:3000'

let browser: Browser
let page: Page

async function init() {
  browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  })
  page = await browser.newPage()
  await page.setViewport({ width: 1440, height: 900 })
  await page.goto(BASE_URL, { waitUntil: 'networkidle0', timeout: 30000 })
}

async function destroy() {
  if (browser) await browser.close()
}

beforeAll(() => init())
afterAll(() => destroy())

describe('app shell', () => {
  it('renders the builder layout', async () => {
    await page.waitForSelector('.builder', { timeout: 10000 })
    expect(await page.$('.builder')).toBeTruthy()
  })

  it('renders the toolbar', async () => {
    expect(await page.$('.toolbar')).toBeTruthy()
  })

  it('renders left sidebar with tabs', async () => {
    const tabs = await page.$$('.tab')
    expect(tabs.length).toBeGreaterThanOrEqual(2)
  })

  it('renders the canvas area', async () => {
    expect(await page.$('.canvas-wrap')).toBeTruthy()
  })

  it('renders right sidebar', async () => {
    expect(await page.$('.sidebar--right')).toBeTruthy()
  })
})

describe('element palette', () => {
  it('shows elements tab by default', async () => {
    const activeTab = await page.$eval('.tab--active', (el) => el.textContent)
    expect(activeTab).toContain('Elements')
  })

  it('lists all 8 palette items', async () => {
    const items = await page.$$('.palette-item')
    expect(items.length).toBe(8)
  })

  it('clicking a palette item adds it to the canvas', async () => {
    const tabs = await page.$$('.tab')
    await tabs[0].click()
    await new Promise((r) => setTimeout(r, 200))

    const before = await page.$$eval('.cn[data-node-id]', (els) => els.length)
    const items = await page.$$('.palette-item')
    await items[0].click()
    await new Promise((r) => setTimeout(r, 300))

    const after = await page.$$eval('.cn[data-node-id]', (els) => els.length)
    expect(after).toBe(before + 1)
  })

  it('can switch to layers tab', async () => {
    const tabs = await page.$$('.tab')
    await tabs[1].click()
    await new Promise((r) => setTimeout(r, 200))
    const activeTab = await page.$eval('.tab--active', (el) => el.textContent)
    expect(activeTab).toContain('Layers')
  })
})

describe('canvas interactions', () => {
  it('has the frame element', async () => {
    expect(await page.$('.frame')).toBeTruthy()
  })

  it('clicking a canvas node selects it', async () => {
    const node = await page.$('.cn[data-node-id]')
    if (!node) throw new Error('No canvas node found')
    await node.click()
    await new Promise((r) => setTimeout(r, 200))
    const isSelected = await node.evaluate((el) => el.classList.contains('cn--selected'))
    expect(isSelected).toBe(true)
  })

  it('selecting a node shows it in the props panel header', async () => {
    const node = await page.$('.cn[data-node-id]')
    if (!node) throw new Error('No canvas node found')
    await node.click()
    await new Promise((r) => setTimeout(r, 200))
    expect(await page.$('.props__header')).toBeTruthy()
  })

  it('clicking canvas background is safe', async () => {
    const viewport = await page.$('.viewport')
    if (viewport) {
      await viewport.click({ x: 50, y: 50 })
      await new Promise((r) => setTimeout(r, 200))
    }
    expect(true).toBe(true)
  })
})

describe('toolbar', () => {
  it('shows undo/redo buttons', async () => {
    expect(await page.$('button[title*="Undo"]')).toBeTruthy()
    expect(await page.$('button[title*="Redo"]')).toBeTruthy()
  })

  it('shows zoom controls', async () => {
    expect(await page.$('button[title*="Zoom in"]')).toBeTruthy()
    expect(await page.$('button[title*="Zoom out"]')).toBeTruthy()
    expect(await page.$('button[title*="Reset"]')).toBeTruthy()
  })

  it('shows breakpoint buttons', async () => {
    expect(await page.$('button[title="Desktop"]')).toBeTruthy()
    expect(await page.$('button[title="Tablet"]')).toBeTruthy()
    expect(await page.$('button[title="Mobile"]')).toBeTruthy()
  })

  it('changing breakpoint updates the frame class', async () => {
    const mobile = await page.$('button[title="Mobile"]')
    if (mobile) await mobile.click()
    await new Promise((r) => setTimeout(r, 200))
    const hasMobileClass = await page.$eval('.frame', (el) => el.classList.contains('frame--mobile'))
    expect(hasMobileClass).toBe(true)
    const desktop = await page.$('button[title="Desktop"]')
    if (desktop) await desktop.click()
  })
})

describe('visual baseline', () => {
  it('captures full app screenshot', async () => {
    await page.screenshot({
      path: 'tests/ui/screenshots/full-app.png',
      fullPage: false,
    })
    expect(true).toBe(true)
  })
})
