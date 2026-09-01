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
  await page.waitForSelector('.builder', { timeout: 10000 })
}

async function destroy() {
  if (browser) await browser.close()
}

beforeAll(() => init())
afterAll(() => destroy())

async function clickPaletteItem(titleSubstring: string) {
  const items = await page.$$('.palette-item')
  for (const item of items) {
    const title = await item.evaluate((el) => el.getAttribute('title'))
    if (title?.includes(titleSubstring)) {
      await item.click()
      return true
    }
  }
  return false
}

async function getSelectedNodeStyle() {
  return page.$eval('.cn--selected', (el) => {
    const s = (el as HTMLElement).style
    return {
      fontSize: s.fontSize,
      fontWeight: s.fontWeight,
      color: s.color,
      backgroundColor: s.backgroundColor,
      padding: s.padding,
      borderStyle: s.borderStyle,
      borderRadius: s.borderRadius,
    }
  })
}

describe('element creation', () => {
  it('adds a heading with exact default styles', async () => {
    const tabs = await page.$$('.tab')
    await tabs[0].click()
    await new Promise((r) => setTimeout(r, 200))

    const clicked = await clickPaletteItem('Heading')
    expect(clicked).toBe(true)
    await new Promise((r) => setTimeout(r, 300))

    const styles = await getSelectedNodeStyle()
    expect(styles.fontSize).toBe('28px')
    expect(styles.fontWeight).toBe('700')
    expect(styles.color).toBe('rgb(26, 26, 26)')
  })

  it('adds a button with exact default styles', async () => {
    const clicked = await clickPaletteItem('Button')
    expect(clicked).toBe(true)
    await new Promise((r) => setTimeout(r, 300))

    const styles = await getSelectedNodeStyle()
    expect(styles.padding).toBe('12px 24px')
    expect(styles.fontSize).toBe('15px')
    expect(styles.fontWeight).toBe('600')
    expect(styles.color).toBe('rgb(255, 255, 255)')
    expect(styles.backgroundColor).toBe('rgb(79, 70, 229)')
    expect(styles.borderRadius).toBe('8px')
    expect(styles.borderStyle).toBe('none')
  })

  it('adds a section with flex layout defaults', async () => {
    const clicked = await clickPaletteItem('Section')
    expect(clicked).toBe(true)
    await new Promise((r) => setTimeout(r, 300))

    const styles = await getSelectedNodeStyle()
    expect(styles.padding).toBe('32px')
  })

  it('canvas node count increases with each addition', async () => {
    const count = await page.$$eval('.cn[data-node-id]', (els) => els.length)
    expect(count).toBeGreaterThanOrEqual(3)
  })
})

describe('selection & props sync', () => {
  it('selecting a node highlights it with accent outline', async () => {
    const node = await page.$('.cn[data-node-id]')
    if (!node) throw new Error('No canvas node')

    await node.click()
    await new Promise((r) => setTimeout(r, 200))

    const hasSelected = await node.evaluate((el) => el.classList.contains('cn--selected'))
    expect(hasSelected).toBe(true)

    const outlineColor = await node.evaluate((el) =>
      getComputedStyle(el).outlineColor
    )
    expect(outlineColor).toBe('rgb(79, 70, 229)')
  })

  it('selected node shows its tag in props panel', async () => {
    const tag = await page.$eval('.props__node-tag', (el) => el.textContent)
    expect(tag).toBeTruthy()
    expect(['h2', 'p', 'button', 'section', 'div', 'img', 'a', 'hr']).toContain(tag)
  })
})

describe('breakpoint switching', () => {
  it('mobile breakpoint sets frame width to 390px', async () => {
    const mobile = await page.$('button[title="Mobile"]')
    if (!mobile) throw new Error('Mobile button not found')
    await mobile.click()
    await new Promise((r) => setTimeout(r, 300))

    const width = await page.$eval('.frame', (el) =>
      getComputedStyle(el).width
    )
    expect(width).toBe('390px')
  })

  it('tablet breakpoint sets frame width to 768px', async () => {
    const tablet = await page.$('button[title="Tablet"]')
    if (!tablet) throw new Error('Tablet button not found')
    await tablet.click()
    await new Promise((r) => setTimeout(r, 300))

    const width = await page.$eval('.frame', (el) =>
      getComputedStyle(el).width
    )
    expect(width).toBe('768px')
  })

  it('desktop breakpoint uses full width', async () => {
    const desktop = await page.$('button[title="Desktop"]')
    if (!desktop) throw new Error('Desktop button not found')
    await desktop.click()
    await new Promise((r) => setTimeout(r, 300))

    const width = await page.$eval('.frame', (el) =>
      getComputedStyle(el).width
    )
    expect(parseInt(width)).toBeGreaterThan(768)
  })
})

describe('zoom', () => {
  it('zoom in changes the transform from identity', async () => {
    const reset = await page.$('button[title*="Reset"]')
    if (reset) await reset.click()
    await new Promise((r) => setTimeout(r, 100))

    const zoomIn = await page.$('button[title*="Zoom in"]')
    if (!zoomIn) throw new Error('Zoom in button not found')
    await zoomIn.click()
    await new Promise((r) => setTimeout(r, 100))

    const transform = await page.$eval('.frame', (el) =>
      getComputedStyle(el).transform
    )
    expect(transform).not.toBe('matrix(1, 0, 0, 1, 0, 0)')
    expect(transform).not.toBe('none')
  })

  it('zoom display shows correct percentage', async () => {
    const text = await page.$eval('.zoom-level', (el) => (el.textContent || '').trim())
    expect(text).toMatch(/^\d+%$/)
  })
})
