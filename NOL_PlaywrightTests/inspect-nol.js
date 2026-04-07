const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch({ headless: false }); 
  const page = await browser.newPage();
  
  await page.goto('https://nol.yanolja.com/discovery/s/local/list?type=hotel&region=900584', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(4000); 
  
  console.log("Clicking DatePicker button...");
  const btn = page.locator('button:has-text("명")').first();
  await btn.click();
  await page.waitForTimeout(2000); // Wait for modal
  
  const modalButtons = await page.$$eval('button', elements => {
      return elements.map(e => {
        let text = e.innerText || e.textContent || '';
        text = text.replace(/\s+/g, ' ').trim();
        return { tag: e.tagName, text: text.substring(0, 50), class: e.className };
      }).filter(e => e.text.length > 0);
  });
  
  console.log("== 발견된 모달 내 버튼들 ==");
  console.dir(modalButtons, { maxArrayLength: null });
  
  await browser.close();
})();
