import { Page, TestInfo } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';

/**
 * BasePage
 * 모든 Page Object가 공통으로 상속받는 기반 클래스.
 * 스크린샷 저장, 페이지 로드 대기 등 공통 유틸리티를 제공한다.
 */
export class BasePage {
  constructor(protected readonly page: Page) {}

  /** networkidle 대신 load + 짧은 대기를 사용 (SPA 특성상 networkidle은 느림) */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('load');
    await this.page.waitForTimeout(500);
  }

  /**
   * 테스트 결과(pass/fail)를 파일명에 포함한 스크린샷을 저장하고
   * Playwright HTML 리포트에도 첨부한다.
   *
   * @param testInfo - Playwright가 주입하는 TestInfo 객체
   */
  async captureScreenshot(testInfo: TestInfo): Promise<void> {
    const status = testInfo.status ?? 'unknown';
    const sanitizedTitle = testInfo.title.replace(/[^a-zA-Z0-9가-힣_\-]/g, '_');
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const fileName = `${sanitizedTitle}__${status}__${timestamp}.png`;
    const screenshotDir = path.join('test-results', 'screenshots');

    fs.mkdirSync(screenshotDir, { recursive: true });

    const screenshotPath = path.join(screenshotDir, fileName);
    const buffer = await this.page.screenshot({ fullPage: true });

    fs.writeFileSync(screenshotPath, buffer);

    // HTML 리포트에도 첨부
    await testInfo.attach(`screenshot_${status}`, {
      body: buffer,
      contentType: 'image/png',
    });
  }
}
