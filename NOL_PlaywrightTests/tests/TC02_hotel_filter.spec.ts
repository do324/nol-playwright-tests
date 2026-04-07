import { test, expect } from '@playwright/test';
import { MainPage } from '../pages/MainPage';
import { HotelPage } from '../pages/HotelPage';

/**
 * TC02 - 호텔/리조트 날짜 필터 적용 검증
 *
 * 시나리오: 메인 메뉴에서 호텔/리조트 카테고리 진입 후
 *           날짜를 변경하고 적용한다
 *
 * 전제조건: 브라우저에서 nol.yanolja.com 접속 가능, 로그인 불필요
 * 단계:
 *   1. 메인 페이지 접속
  *   2. 상단 "호텔/리조트" 카테고리 클릭
  *   3. 체크인: 내일, 체크아웃: 모레 선택
 *   4. "적용하기" 버튼 클릭
 * 기대 결과:
 *   - 날짜 변경 후 캘린더가 정상적으로 반응한다
 *   - 적용 후 트리거 버튼 텍스트가 선택 날짜로 업데이트된다
 */

/** 오늘로부터 n일 후 날짜 반환 */
function addDays(base: Date, n: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + n);
  return d;
}

test.describe('TC02 - 호텔/리조트 날짜 필터 검증', () => {
  let mainPage: MainPage;
  let hotelPage: HotelPage;

  const today = new Date();
  const checkIn = addDays(today, 1); // 내일
  const checkOut = addDays(today, 2); // 모레

  test.beforeEach(async ({ page }) => {
    mainPage = new MainPage(page);
    hotelPage = new HotelPage(page);
  });

  test.afterEach(async ({}, testInfo) => {
    await hotelPage.captureScreenshot(testInfo);
  });

  test('[TC02-001] 호텔/리조트 카테고리 페이지로 정상 진입한다', async ({ page }) => {
    // Step 1: 메인 페이지 접속
    await mainPage.goto();

    // Step 2: 호텔 카테고리 클릭
    await mainPage.clickHotelCategory();

    // 검증: URL이 /sub-home/hotel을 포함하는지 확인
    await expect(page).toHaveURL(/.*sub-home\/hotel.*/);

    // 검증: 페이지 타이틀이 존재하는지 확인
    const title = await hotelPage.getPageTitle();
    expect(title.length).toBeGreaterThan(0);
  });

  test('[TC02-002] 날짜 선택기가 열리고 날짜 셀이 렌더링된다', async ({ page }) => {
    // Step 1: 호텔 리스트 페이지 이동
    await hotelPage.goto();

    // Step 2: 트리거 버튼("MM.DD~MM.DD · N명") 클릭
    await hotelPage.datePickerTrigger.click();

    // "적용하기" 버튼 등장까지 대기 (모달 완전 렌더링 기준)
    const applyBtn = page.locator('button:has-text("적용하기")').first();
    await applyBtn.waitFor({ state: 'visible', timeout: 8_000 });
    await expect(applyBtn).toBeVisible();

    // 캘린더 날짜 셀 검증
    // DOM 확인 결과: button[class*="h-36"][class*="w-36"]:not([disabled]) 가 실제 날짜 셀
    const dateCells = page.locator('button[class*="h-36"][class*="w-36"]:not([disabled])');
    const cellCount = await dateCells.count();
    expect(cellCount, '선택 가능한 날짜 셀이 최소 28개 이상 있어야 합니다').toBeGreaterThanOrEqual(28);
  });

  test('[TC02-003] 날짜 선택 후 적용하면 트리거 버튼 텍스트가 선택 날짜로 바뀐다', async ({ page }) => {
    // Step 1: 호텔 리스트 페이지 접속
    await hotelPage.goto();

    // 적용 전 트리거 버튼 텍스트 저장 (예: "04.05~04.06 · 2명")
    const triggerBefore = (await hotelPage.datePickerTrigger.innerText()).trim();

    // Step 2: 날짜 피커 열기
    await hotelPage.datePickerTrigger.click();
    await page.locator('button:has-text("적용하기")').first()
      .waitFor({ state: 'visible', timeout: 8_000 });

    // Step 3: 체크인 → 체크아웃 날짜 클릭
    await hotelPage.selectDates(checkIn, checkOut);

    // Step 4: 적용하기 클릭
    await hotelPage.clickSearch();

    // 검증: 트리거 버튼 텍스트가 선택한 날짜로 업데이트됐는지 확인
    // DOM 확인 결과: NOL은 checkInDate를 URL 파라미터가 아닌 버튼 텍스트로만 표시함
    const mm = (d: Date) => String(d.getMonth() + 1).padStart(2, '0');
    const dd = (d: Date) => String(d.getDate()).padStart(2, '0');
    const expectedText = `${mm(checkIn)}.${dd(checkIn)}~${mm(checkOut)}.${dd(checkOut)}`;

    await expect(
      hotelPage.datePickerTrigger,
      `적용 후 트리거 버튼이 "${expectedText}"를 포함해야 합니다.\n` +
      `before: "${triggerBefore}"`
    ).toContainText(expectedText);
  });
});
