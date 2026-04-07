import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  fullyParallel: false,   // 순차 실행 (사이트 부하 방지)
  retries: 1,             // 실패 시 1회 재시도
  workers: 1,
  timeout: 40_000,        // 테스트당 최대 40초

  use: {
    baseURL: 'https://nol.yanolja.com',
    headless: false,       // 브라우저 화면 표시 (시연용)
    viewport: { width: 1280, height: 800 },
    actionTimeout: 15_000,
    navigationTimeout: 20_000,
    // 실패 시 자동 스크린샷 (afterEach에서 항상 찍는 것과 별개)
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'ko-KR',
  },

  reporter: [
    // HTML 리포트: npx playwright show-report test-results/html-report
    ['html', { outputFolder: 'test-results/html-report', open: 'never' }],
    // 터미널 출력 (pass/fail 한눈에)
    ['list'],
    // 결과 JSON (CI 연동 등 활용)
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  outputDir: 'test-results/artifacts',

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
