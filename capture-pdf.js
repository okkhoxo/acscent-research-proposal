const puppeteer = require('puppeteer');
const { PDFDocument } = require('pdf-lib');
const fs = require('fs');
const path = require('path');

const TOTAL_SLIDES = 19;
const URL = 'file://' + path.join(__dirname, 'presentation', 'index.html');

async function captureSlidesToPDF() {
    console.log('브라우저 시작...');
    const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080 });

    console.log('프레젠테이션 로딩...');
    await page.goto(URL, { waitUntil: 'networkidle0' });

    // Wait for fonts to load
    await page.evaluateHandle('document.fonts.ready');
    await new Promise(r => setTimeout(r, 1500));

    const screenshots = [];

    for (let i = 1; i <= TOTAL_SLIDES; i++) {
        console.log(`슬라이드 ${i}/${TOTAL_SLIDES} 캡처 중...`);

        // Wait for animations to complete
        await new Promise(r => setTimeout(r, 600));

        // Capture screenshot
        const screenshot = await page.screenshot({
            type: 'png',
            fullPage: false
        });
        screenshots.push(screenshot);

        // Press ArrowRight to go to next slide (except for last slide)
        if (i < TOTAL_SLIDES) {
            await page.keyboard.press('ArrowRight');
            await new Promise(r => setTimeout(r, 400));
        }
    }

    await browser.close();

    console.log('PDF 생성 중...');

    // Create PDF from screenshots
    const pdfDoc = await PDFDocument.create();

    for (let i = 0; i < screenshots.length; i++) {
        const pngImage = await pdfDoc.embedPng(screenshots[i]);
        const pdfPage = pdfDoc.addPage([1920, 1080]);
        pdfPage.drawImage(pngImage, {
            x: 0,
            y: 0,
            width: 1920,
            height: 1080
        });
    }

    const pdfBytes = await pdfDoc.save();
    const outputPath = path.join(__dirname, 'ACSCENT_연구제안서.pdf');
    fs.writeFileSync(outputPath, pdfBytes);

    console.log(`\n✅ PDF 생성 완료: ${outputPath}`);
}

captureSlidesToPDF().catch(console.error);
