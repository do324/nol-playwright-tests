import { chromium } from '@playwright/test';

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 800 },
  locale: 'ko-KR',
});
const page = await context.newPage();

await page.goto(
  'https://nol.yanolja.com/discovery/s/local/list?type=hotel&region=900584',
  { waitUntil: 'load', timeout: 30000 }
);
await page.waitForTimeout(5000);

// 날짜/인원 버튼 클릭
await page.locator('button').filter({ hasText: /명/ }).first().click();
await page.waitForTimeout(1500);

// 전체 버튼 내용 + 클래스명 + 부모 확인
const allBtns = await page.locator('button').all();
console.log(`=== 모달 오픈 후 전체 버튼 ${allBtns.length}개 (클래스 포함) ===`);
for (let i = 0; i < allBtns.length; i++) {
  const txt  = (await allBtns[i].innerText().catch(() => '')).trim().substring(0, 50);
  const cls  = (await allBtns[i].getAttribute('class').catch(() => '')) ?? '';
  const disabled = await allBtns[i].getAttribute('disabled').catch(() => null);
  const ariaDisabled = await allBtns[i].getAttribute('aria-disabled').catch(() => null);
  const dataAttr = await allBtns[i].evaluate(el => {
    const attrs = {};
    for (const a of el.attributes) {
      if (a.name.startsWith('data-')) attrs[a.name] = a.value.substring(0, 30);
    }
    return JSON.stringify(attrs);
  }).catch(() => '{}');
  if (txt || cls) {
    console.log(i, JSON.stringify({ txt, cls: cls.substring(0, 80), disabled, ariaDisabled, data: dataAttr }));
  }
}

// 캘린더 컨테이너 탐색
console.log('\n=== 날짜 모달 컨테이너 구조 ===');
const modalCandidates = await page.locator('[class*="modal"],[class*="Modal"],[class*="bottom"],[class*="sheet"],[class*="drawer"],[role="dialog"]').all();
console.log(`modal 후보 ${modalCandidates.length}개`);
for (let i = 0; i < Math.min(modalCandidates.length, 5); i++) {
  const tag = await modalCandidates[i].evaluate(el => el.tagName);
  const cls = (await modalCandidates[i].getAttribute('class').catch(() => '')) ?? '';
  const txt = (await modalCandidates[i].innerText().catch(() => '')).trim().substring(0, 100);
  console.log(i, tag, cls.substring(0, 80), '|', txt.substring(0, 80));
}

// 날짜 6 클릭 (내일) → 7 클릭 (모레) → 적용하기 확인
console.log('\n=== 날짜 클릭 시도 (6일 → 7일) ===');
const dayBtns = page.locator('button').filter({ hasText: /^\s*6\s*$/ });
const cnt = await dayBtns.count();
console.log('"6" 버튼 수:', cnt);
if (cnt > 0) {
  await dayBtns.first().click();
  await page.waitForTimeout(500);
  const dayBtns7 = page.locator('button').filter({ hasText: /^\s*7\s*$/ });
  await dayBtns7.first().click();
  await page.waitForTimeout(500);

  // 적용하기 버튼 찾기
  const applyBtns = await page.locator('button').all();
  console.log('날짜 선택 후 버튼 목록:');
  for (let i = 0; i < applyBtns.length; i++) {
    const txt = (await applyBtns[i].innerText().catch(() => '')).trim();
    if (txt.includes('적용') || txt.includes('확인') || txt.includes('검색') || txt.includes('완료')) {
      console.log(i, JSON.stringify({ txt }));
    }
  }

  // 적용하기 클릭
  const applyBtn = page.locator('button').filter({ hasText: /적용/ }).first();
  const applyVisible = await applyBtn.isVisible().catch(() => false);
  console.log('"적용" 버튼 visible:', applyVisible);
  if (applyVisible) {
    const urlBefore = page.url();
    await applyBtn.click();
    await page.waitForTimeout(2000);
    const urlAfter = page.url();
    console.log('적용 전 URL:', urlBefore);
    console.log('적용 후 URL:', urlAfter);
    console.log('URL 변경됨:', urlBefore !== urlAfter);

    // 쿼리 파라미터 비교
    const before = new URL(urlBefore);
    const after = new URL(urlAfter);
    console.log('checkInDate before:', before.searchParams.get('checkInDate'));
    console.log('checkInDate after:', after.searchParams.get('checkInDate'));
  }
}

await browser.close();
