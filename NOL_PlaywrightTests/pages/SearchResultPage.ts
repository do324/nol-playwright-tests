import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * SearchResultPage
 * https://nol.yanolja.com/search?tab=place 검색 결과 페이지 Page Object
 */
export class SearchResultPage extends BasePage {
  // 검색 결과 카드/아이템 — Next.js 빌드 후 클래스명이 해시화될 수 있어
  // 여러 패턴을 OR 조합으로 선택한다.
  readonly resultItems: Locator;
  readonly searchInput: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    super(page);

    // 실제 검색 결과 카드는 a 태그 기반으로 렌더링되어 이 패턴이 가장 안정적이다.
    this.resultItems = page.locator('a[class*="min-w-"], a[class*="w-full"]');

    this.searchInput = page.getByPlaceholder('검색어를 입력하세요').first();

    this.emptyMessage = page.locator(
      '[class*="empty"], [class*="no-result"], [class*="EmptyState"]'
    );
  }

  // ── Queries ───────────────────────────────────────────────────────────────

  getCurrentUrl(): string {
    return this.page.url();
  }

  async getResultCount(): Promise<number> {
    await this.page.waitForTimeout(1500); // 결과 렌더링 대기
    return this.resultItems.count();
  }

  async hasResults(): Promise<boolean> {
    const count = await this.getResultCount();
    return count > 0;
  }

  /** 결과가 로드될 때까지 대기 (최대 10초) */
  async waitForResults(): Promise<void> {
    await this.page.waitForTimeout(2000);
    await this.resultItems.first().waitFor({ state: 'attached', timeout: 10_000 }).catch(() => {});
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }
}
