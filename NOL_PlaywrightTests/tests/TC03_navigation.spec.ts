import { test, expect } from '@playwright/test';
import { MainPage } from '../pages/MainPage';

/**
 * TC03 - 카테고리 네비게이션 이동 검증
 *
 * 시나리오: 메인 페이지 상단 카테고리 링크 클릭 시 올바른 페이지로 이동하는지 확인
 *
 * 전제조건: 브라우저에서 nol.yanolja.com 접속 가능
 * 단계:
 *   1. 메인 페이지 접속
 *   2. 각 카테고리 링크 클릭 → URL 확인 → 뒤로가기 반복
 * 기대 결과:
 *   - 각 카테고리 클릭 시 해당 sub-home 경로로 이동한다
 *   - 뒤로가기 후 메인 페이지로 복귀한다
 */

/** 검증할 카테고리 목록 (데이터 드리븐 방식) */
const CATEGORIES = [
  { name: 'NOL 티켓', urlPattern: /sub-home\/entertainment/ },
  { name: '호텔/리조트', urlPattern: /sub-home\/hotel/ },
  { name: '국내레저', urlPattern: /sub-home\/leisure/ },
  { name: '해외숙소', urlPattern: /sub-home\/global/ },
] as const;

test.describe('TC03 - 카테고리 네비게이션 이동 검증', () => {
  let mainPage: MainPage;

  test.beforeEach(async ({ page }) => {
    mainPage = new MainPage(page);
    await mainPage.goto();
  });

  test.afterEach(async ({ page }, testInfo) => {
    await mainPage.captureScreenshot(testInfo);
  });

  // 카테고리별로 독립 테스트 생성 (데이터 드리븐)
  for (const category of CATEGORIES) {
    test(`[TC03] "${category.name}" 클릭 시 올바른 URL로 이동한다`, async ({ page }) => {
      // 해당 카테고리 링크를 URL 패턴으로 찾아 클릭
      const link = page.locator(`a[href*="${category.urlPattern.source.replace('\\/', '/')}"]`).first();
      await link.click();
      await mainPage.waitForPageLoad();

      // 검증: URL이 기대 패턴과 일치하는지 확인
      await expect(page).toHaveURL(category.urlPattern, {
        timeout: 10_000,
      });

      // 검증: 페이지가 정상 로드 (타이틀 존재)
      const title = await page.title();
      expect(title.length, `"${category.name}" 페이지 타이틀이 비어있습니다`).toBeGreaterThan(0);
    });
  }

  test('[TC03-BACK] 카테고리 이동 후 뒤로가기로 메인 페이지 복귀한다', async ({ page }) => {
    // 호텔 카테고리로 이동
    await mainPage.clickHotelCategory();
    await expect(page).toHaveURL(/sub-home\/hotel/);

    // 뒤로가기
    await page.goBack();
    await mainPage.waitForPageLoad();

    // 검증: 메인 페이지(nol.yanolja.com)로 복귀
    await expect(page).toHaveURL(/nol\.yanolja\.com\/?(?:\?.*)?$/);
  });
});
