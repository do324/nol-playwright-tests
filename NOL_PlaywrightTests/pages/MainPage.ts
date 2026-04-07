import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * MainPage
 * https://nol.yanolja.com/ 메인 페이지 Page Object
 */
export class MainPage extends BasePage {
  readonly url = 'https://nol.yanolja.com/';

  // ── Locators ──────────────────────────────────────────────────────────────
  readonly searchInput: Locator;
  readonly hotelCategoryLink: Locator;
  readonly leisureCategoryLink: Locator;
  readonly entertainmentCategoryLink: Locator;
  readonly globalCategoryLink: Locator;
  readonly motelCategoryLink: Locator;
  readonly transportCategoryLink: Locator;

  constructor(page: Page) {
    super(page);
    this.searchInput          = page.getByPlaceholder('검색어를 입력하세요').first();
    this.hotelCategoryLink    = page.locator('a[href*="/sub-home/hotel"]').first();
    this.leisureCategoryLink  = page.locator('a[href*="/sub-home/leisure"]').first();
    this.entertainmentCategoryLink = page.locator('a[href*="/sub-home/entertainment"]').first();
    this.globalCategoryLink   = page.locator('a[href*="/sub-home/global"]').first();
    this.motelCategoryLink    = page.locator('a[href*="/sub-home/motel"]').first();
    this.transportCategoryLink = page.locator('a[href*="/sub-home/transportation"]').first();
  }

  // ── Actions ───────────────────────────────────────────────────────────────

  async goto(): Promise<void> {
    await this.page.goto(this.url);
    await this.waitForPageLoad();
  }

  async searchFor(keyword: string): Promise<void> {
    await this.searchInput.click();
    await this.searchInput.pressSequentially(keyword, { delay: 100 });
    await this.page.waitForTimeout(500);
    await this.searchInput.press('Enter');
    
    // 만약 엔터로 넘어가지 않을 경우를 대비해 검색 버튼 클릭 시도
    const searchBtn = this.page.locator('button[aria-label*="검색"], form button').first();
    if (await searchBtn.isVisible().catch(() => false)) {
      await searchBtn.click();
    }
    
    await this.waitForPageLoad();
  }

  async clickHotelCategory(): Promise<void> {
    await this.hotelCategoryLink.click();
    await this.waitForPageLoad();
  }

  async clickLeisureCategory(): Promise<void> {
    await this.leisureCategoryLink.click();
    await this.waitForPageLoad();
  }

  async clickEntertainmentCategory(): Promise<void> {
    await this.entertainmentCategoryLink.click();
    await this.waitForPageLoad();
  }

  async clickGlobalCategory(): Promise<void> {
    await this.globalCategoryLink.click();
    await this.waitForPageLoad();
  }

  async getPageTitle(): Promise<string> {
    return this.page.title();
  }
}
