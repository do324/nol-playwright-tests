import { test, expect } from '@playwright/test';
import { MainPage } from '../pages/MainPage';
import { SearchResultPage } from '../pages/SearchResultPage';

/**
 * TC01 - 통합 검색 기능 검증
 *
 * 시나리오: 메인 페이지 검색창에 키워드 입력 후 결과 페이지로 정상 이동하는지 확인
 *
 * 전제조건: 브라우저에서 nol.yanolja.com 접속 가능
 * 단계:
 *   1. 메인 페이지 접속
 *   2. 검색창에 "제주" 입력
 *   3. Enter 키로 검색 실행
 * 기대 결과:
 *   - URL이 /search 경로를 포함한다
 *   - 검색 결과 목록이 1개 이상 표시된다
 */

test.describe('TC01 - 통합 검색 기능 검증', () => {
  let mainPage: MainPage;
  let searchResultPage: SearchResultPage;

  test.beforeEach(async ({ page }) => {
    mainPage = new MainPage(page);
    searchResultPage = new SearchResultPage(page);
  });

  // 테스트 완료 후 항상 스크린샷 저장 (pass/fail 모두)
  test.afterEach(async ({ page }, testInfo) => {
    await searchResultPage.captureScreenshot(testInfo);
  });

  test('[TC01-001] "제주" 검색 시 결과 페이지로 이동하고 결과 목록이 표시된다', async () => {
    // Step 1: 메인 페이지 접속
    await mainPage.goto();
    await expect(mainPage.page).toHaveTitle(/.+/); // 페이지 타이틀 존재 확인

    // Step 2 & 3: 검색어 입력 및 검색 실행
    await mainPage.searchFor('제주');

    // 검증 1: URL이 /search를 포함하는지 확인
    await expect(mainPage.page).toHaveURL(/.*(search|results).*/);

    // 검증 2: 결과 목록 대기 및 카운트 확인
    await searchResultPage.waitForResults();
    const resultCount = await searchResultPage.getResultCount();

    expect(
      resultCount,
      `검색 결과가 1개 이상 있어야 하지만 ${resultCount}개가 반환되었습니다`
    ).toBeGreaterThan(0);
  });

  test('[TC01-002] 빈 검색어 입력 시 현재 페이지를 유지하거나 빈 결과를 반환한다', async () => {
    // Step 1: 메인 페이지 접속
    await mainPage.goto();

    // Step 2: 빈 값으로 검색
    await mainPage.searchInput.click();
    await mainPage.page.keyboard.press('Enter');
    await mainPage.waitForPageLoad();

    // 검증: 에러 페이지가 아닌 유효한 페이지 상태인지 확인
    const url = mainPage.page.url();
    expect(url).not.toContain('error');
    await expect(mainPage.page).not.toHaveTitle(/오류|error|Error/i);
  });
});
