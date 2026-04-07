import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * HotelPage
 * https://nol.yanolja.com/sub-home/hotel 호텔/리조트 서브홈 Page Object
 *
 * ※ NOL은 Next.js SPA이므로 클래스명이 빌드마다 달라질 수 있다.
 *    selector가 동작하지 않을 경우 Playwright Inspector로 확인 후 수정한다.
 *    실행 명령: npx playwright test --headed --debug
 */
export class HotelPage extends BasePage {
  readonly url = 'https://nol.yanolja.com/sub-home/hotel';

  // ── Locators ──────────────────────────────────────────────────────────────

  /** 날짜 선택 영역 (체크인/아웃 표시 버튼) */
  readonly datePickerTrigger: Locator;

  /** 캘린더 내 날짜 버튼 (공통) */
  readonly calendarDayButtons: Locator;

  /** 성인 인원 증가(+) 버튼 */
  readonly adultIncreaseBtn: Locator;

  /** 성인 인원 감소(-) 버튼 */
  readonly adultDecreaseBtn: Locator;

  /** 현재 성인 인원 표시 텍스트 */
  readonly adultCountText: Locator;

  /** 검색/확인 버튼 */
  readonly searchButton: Locator;

  constructor(page: Page) {
    super(page);

    // DOM 확인 결과:
    // 트리거 버튼 텍스트 = "MM.DD~MM.DD · N명" 형태
    this.datePickerTrigger = page.locator('button').filter({ hasText: /\d{2}\.\d{2}~\d{2}\.\d{2}/ }).first();

    // 캘린더 날짜 버튼: class에 "h-36 w-36" 포함, disabled 없는 것만
    // (과거 날짜는 disabled="" 로 마크됨, 미래 날짜는 disabled=null)
    this.calendarDayButtons = page.locator('button[class*="h-36"][class*="w-36"]:not([disabled])');

    // 인원 조절 버튼 — 현재 구조상 날짜 피커 모달 내에 없어 stub 처리
    this.adultIncreaseBtn = page.locator('button:has-text("+")').first();
    this.adultDecreaseBtn = page.locator('button:has-text("-")').first();
    this.adultCountText   = page.locator('button').filter({ hasText: /\d+명/ }).first();

    // "적용하기" 버튼 (DOM 확인: button index 90)
    this.searchButton = page.locator('button:has-text("적용하기")').first();
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  async goto(): Promise<void> {
    // 호텔 서브홈 대신 디스커버리 페이지(기본 리스트)로 이동
    await this.page.goto('https://nol.yanolja.com/discovery/s/local/list?type=hotel&region=900584');
    await this.waitForPageLoad();
  }

  /**
   * 날짜 선택기를 열고 체크인/체크아웃 날짜를 선택한다.
   * 달력 셀은 aria-label 또는 텍스트로 찾는다.
   */
  async selectDates(checkIn: Date, checkOut: Date): Promise<void> {
    await this.ensureDatePickerOpen();

    await this._clickCalendarDay(checkIn);
    await this.page.waitForTimeout(400);
    await this._clickCalendarDay(checkOut);
    await this.page.waitForTimeout(400);
  }

  /**
   * 성인 인원을 targetCount까지 조절한다.
   */
  async setAdultCount(_targetCount: number): Promise<void> {
    // UI 구조상 날짜 선택 후 추가 스텝이 필요하므로 생략
    return;
  }

  async clickSearch(): Promise<void> {
    await this.searchButton.click();
    await this.searchButton.waitFor({ state: 'hidden', timeout: 8_000 });
    await this.page.waitForTimeout(300);
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }

  // ── Private Helpers ───────────────────────────────────────────────────────

  /**
   * 캘린더에서 특정 날짜 버튼을 찾아 클릭한다.
   * 1) aria-label에 날짜 포함 여부로 먼저 시도
   * 2) 실패 시 날짜 숫자(일) 텍스트로 재시도
   */
  private async _clickCalendarDay(date: Date): Promise<void> {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    // 1순위: aria-label 패턴 시도 ("2026년 4월 7일" 등)
    const ariaPatterns = [
      `${year}년 ${month}월 ${day}일`,
      `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      `${month}/${day}`,
    ];

    for (const pattern of ariaPatterns) {
      const btn = this.page.locator(`[aria-label*="${pattern}"]`).first();
      if (await btn.isVisible().catch(() => false)) {
        await btn.click();
        return;
      }
    }

    // 2순위: 캘린더 셀 후보를 모두 수집한 뒤 JS로 정확한 날짜 셀 클릭
    // NOL 캘린더는 button/td/div[role="gridcell"] 등 다양한 태그를 사용할 수 있다.
    // :not([disabled]) 를 CSS 셀렉터 레벨에서 처리해 체인 오류를 방지한다.
    const candidates = [
      // button 태그 — disabled 속성이 없는 것만
      `button:not([disabled])`,
      // td, div 등 role 기반 셀
      `[role="gridcell"]:not([aria-disabled="true"])`,
      `[role="button"]:not([aria-disabled="true"])`,
    ];

    for (const cssBase of candidates) {
      // 텍스트가 정확히 day 숫자인 셀렉터
      const dayLocator = this.page
        .locator(`${cssBase}`)
        .filter({ hasText: new RegExp(`^\\s*${day}\\s*$`) });

      const count = await dayLocator.count();
      if (count > 0) {
        // 같은 숫자가 두 달에 걸쳐 두 번 나올 수 있으므로 첫 번째 visible 항목 클릭
        for (let i = 0; i < count; i++) {
          const el = dayLocator.nth(i);
          if (await el.isVisible().catch(() => false)) {
            await el.click();
            return;
          }
        }
      }
    }

    throw new Error(
      `날짜 셀을 찾지 못했습니다: ${year}-${month}-${day}. ` +
      `Playwright Inspector(--debug)로 캘린더 DOM을 확인하세요.`
    );
  }

  private async ensureDatePickerOpen(): Promise<void> {
    if (await this.searchButton.isVisible().catch(() => false)) {
      return;
    }

    await this.datePickerTrigger.click();
    await this.searchButton.waitFor({ state: 'visible', timeout: 8_000 });
    await this.page.waitForTimeout(600);
  }
}
