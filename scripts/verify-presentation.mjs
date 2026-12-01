import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { reports } from '../src/data/reports.js'

const require = createRequire(path.resolve(process.env.LAB_SOLOS_ROOT ?? '../lab-solos', 'frontend/package.json'))
const { chromium, expect } = require('@playwright/test')
const browser = await chromium.launch({ headless: true })
const baseURL = process.env.PRESENTATION_URL ?? 'http://127.0.0.1:5174'
const output = path.resolve('.impeccable/review')
await mkdir(output, { recursive: true })
const failures = []
const latest = reports.at(-1)
const screenshotReport = reports.findLast(report => report.slides.some(slide => slide.image || slide.images?.length))
const gallerySlides = latest.slides.flatMap((slide, index) => slide.gallery ? [{ images: slide.gallery, slide: index + 1 }] : [])
try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 375, height: 812 }]) {
    const page = await browser.newPage({ viewport, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(baseURL)
    await expect(page.getByRole('combobox')).toHaveValue(latest.id)
    for (const report of reports) {
      await page.getByRole('combobox').selectOption(report.id)
      for (let slide = 0; slide < report.slides.length + 2; slide++) {
        if (slide) await page.getByRole('button', { name: 'Próximo slide', exact: true }).click()
        const active = page.locator('.slide-page[aria-hidden="false"]')
        await expect(active).toHaveCount(1)
        await expect(active.locator('h1, h2').first()).toBeVisible()
        await expect(page).toHaveURL(new RegExp(`week=${report.id}&slide=${slide}$`))
        for (const img of await active.locator('img').all()) {
          await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true)
        }
        assert.equal(await active.locator('.screenshot-placeholder').count(), 0)
        if (report.id === latest.id) {
          const bounds = await page.evaluate(() => {
            const activeSlide = document.querySelector('.slide-page[aria-hidden="false"]')
            const controls = document.querySelector('.controls').getBoundingClientRect()
            return { viewport: innerHeight, controlsBottom: controls.bottom, documentWidth: document.documentElement.scrollWidth, viewportWidth: innerWidth, contentHeight: activeSlide.scrollHeight, frameHeight: activeSlide.clientHeight }
          })
          if (bounds.documentWidth > viewport.width + 1 || bounds.controlsBottom > viewport.height + 1) failures.push({ slide, width: viewport.width, ...bounds })
          if (viewport.width > 640 && (report.slides[slide - 1]?.flow || report.slides[slide - 1]?.table)) {
            const visualBounds = await active.locator('.slide-visual').evaluate(el => ({
              top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom,
              contentHeight: el.scrollHeight, height: el.clientHeight,
            }))
            if (visualBounds.top < 80 || visualBounds.bottom > viewport.height - 65 || visualBounds.contentHeight > visualBounds.height + 2) failures.push({ slide, width: viewport.width, visualBounds })
          }
          await page.screenshot({ path: path.join(output, `${viewport.width === 1440 ? 'desktop' : 'mobile'}-${slide}.png`), fullPage: true, animations: 'disabled' })
          if (viewport.width <= 640) {
            const article = active.locator('article')
            const scrollable = await article.evaluate(el => el.scrollHeight > el.clientHeight + 2)
            if (scrollable) {
              await article.evaluate(el => { el.scrollTop = el.scrollHeight })
              await page.screenshot({ path: path.join(output, `mobile-${slide}-bottom.png`), animations: 'disabled' })
            }
          }
        }
      }
    }
    assert.deepEqual(errors, [])
    await page.goto(`${baseURL}/?week=${latest.id}&slide=1`)
    await expect(page.locator('.slide-page[aria-hidden="false"] h2')).toHaveText(latest.slides[0].title)
    if (screenshotReport) {
      const screenshotIndex = screenshotReport.slides.findIndex(slide => slide.image || slide.images?.length)
      const screenshotSlide = screenshotReport.slides[screenshotIndex]
      await page.goto(`${baseURL}/?week=${screenshotReport.id}&slide=${screenshotIndex + 1}`)
      const popupPromise = page.waitForEvent('popup')
      await page.locator('.slide-page[aria-hidden="false"] .screenshot-link').first().click()
      const popup = await popupPromise
      await popup.waitForLoadState('domcontentloaded')
      assert.ok(popup.url().endsWith((screenshotSlide.image ?? screenshotSlide.images[0]).src))
      await popup.close()
      for (const asset of ['README.md', 'capturas.json']) {
        const response = await page.request.get(`${baseURL}/screenshots/${screenshotReport.assetFolder ?? screenshotReport.id}/${asset}`)
        assert.equal(response.status(), 200)
        assert.ok(!(await response.text()).includes('<!doctype html>'), `Missing screenshot provenance: ${asset}`)
      }
    }
    await page.goto(`${baseURL}/?week=${latest.id}&slide=1`)
    await expect(page.locator('.slide-page[aria-hidden="false"] h2')).toHaveText(latest.slides[0].title)
    await page.keyboard.press('Home')
    await expect(page).toHaveURL(/slide=0$/)
    await page.keyboard.press('ArrowRight')
    await expect(page).toHaveURL(/slide=1$/)
    await page.keyboard.press('End')
    await expect(page).toHaveURL(new RegExp(`slide=${latest.slides.length + 1}$`))
    for (const document of latest.documents ?? []) {
      const response = await page.request.get(new URL(document, baseURL).href)
      assert.equal(response.status(), 200)
      assert.ok((await response.text()).startsWith('# '), `Missing evidence document: ${document}`)
    }
    for (const { images, slide } of gallerySlides) {
      await page.goto(`${baseURL}/?week=${latest.id}&slide=${slide}`)
      const active = page.locator('.slide-page[aria-hidden="false"]')
      if (viewport.width > 640 && slide === gallerySlides[0].slide) {
        await page.getByRole('button', { name: 'Alternar tela cheia' }).click()
        await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true)
      }
      const url = page.url()
      const tabs = active.getByRole('group', { name: 'Capturas deste slide' })
      await tabs.getByRole('button', { name: images.at(-1).label, exact: true }).click()
      const opener = active.getByRole('button', { name: /^Ampliar:/ })
      await expect(opener.locator('img')).toHaveAttribute('src', images.at(-1).src)
      await opener.focus()
      await page.keyboard.press('Enter')
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      await expect(dialog).toHaveAccessibleName(images.at(-1).label)
      for (const image of images) {
        await page.keyboard.press('ArrowRight')
        await expect(dialog).toHaveAccessibleName(image.label)
        await expect(dialog.locator('img')).toHaveAttribute('src', image.src)
        await expect.poll(() => dialog.locator('img').evaluate(img => img.complete && img.naturalWidth > 0)).toBe(true)
        await expect(page).toHaveURL(url)
      }
      await dialog.getByRole('button', { name: 'Captura anterior' }).click()
      await expect(dialog).toHaveAccessibleName(images.at(-2).label)
      await dialog.getByRole('button', { name: 'Próxima captura' }).click()
      await expect(dialog).toHaveAccessibleName(images.at(-1).label)
      await page.keyboard.press('Escape')
      await expect(dialog).not.toBeVisible()
      await expect(opener).toBeFocused()
      await expect(page).toHaveURL(url)
      await expect(tabs.getByRole('button', { name: images.at(-1).label, exact: true })).toHaveAttribute('aria-pressed', 'true')
    }
    if (gallerySlides.length) {
      const response = await page.request.get(`${baseURL}/screenshots/${latest.id}/capturas.json`)
      assert.ok(response.ok())
      const manifest = await response.json()
      assert.equal(manifest.capturas.length, gallerySlides.flatMap(({ images }) => images).length)
    }
    const animatedIndexes = latest.slides.flatMap((slide, index) => slide.image?.animated ? [index] : [])
    for (const animatedIndex of animatedIndexes) {
      const animatedImage = latest.slides[animatedIndex].image
      await page.goto(`${baseURL}/?week=${latest.id}&slide=${animatedIndex + 1}`)
      const active = page.locator('.slide-page[aria-hidden="false"]')
      await expect(active.locator('img')).toHaveAttribute('src', animatedImage.poster)
      await active.getByRole('button', { name: 'Reproduzir GIF', exact: true }).focus()
      await page.keyboard.press('Space')
      await expect(active.getByRole('button', { name: 'Parar GIF', exact: true })).toHaveAttribute('aria-pressed', 'true')
      await expect(active.locator('img')).toHaveAttribute('src', animatedImage.src)
      await active.getByRole('button', { name: 'Parar GIF', exact: true }).click()
      await expect(active.locator('img')).toHaveAttribute('src', animatedImage.poster)
      await page.keyboard.press('ArrowRight')
      await expect(page).toHaveURL(new RegExp(`slide=${animatedIndex + 2}$`))
    }
    await page.close()
  }
  console.log(JSON.stringify({ reports: reports.length, slidesPerViewport: reports.reduce((count, report) => count + report.slides.length + 2, 0), viewports: 2, layoutFindings: failures }, null, 2))
  assert.deepEqual(failures, [], 'The presentation must fit its viewport')
} finally {
  await browser.close()
}
