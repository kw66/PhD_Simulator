const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

let browser;
const errors = [];
const url = process.env.V1_TEST_URL || 'http://127.0.0.1:4320/';
async function start(t, width = 390) {
    browser ??= await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
    t.after(() => page.close());
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort());
    await page.goto(url);
    await page.locator('.normal-rune[data-char=normal]').tap();
    await page.locator('#start-btn').tap();
    await page.locator('.advisor-option').first().tap();
    await page.evaluate(() => {
        Object.assign(gameState, { actionLimit: 4, actionCount: 0, research: 2, researchMax: 20,
            paperSlots: 1, paperSlotsUnlocked: 1, san: 20, month: 1 });
        updateAllUI(); renderPaperSlots();
    });
    return page;
}
after(async () => { await browser?.close(); assert.deepEqual(errors, []); });

test('free creation, stacked next-idea bonuses and fast repeated actions stay anchored', async t => {
    const page = await start(t);
    const positions = () => page.locator('.action-grid button').evaluateAll(list => list.map(b => {
        const r = b.getBoundingClientRect();
        const origin = innerWidth <= 768 ? -scrollY : document.getElementById('action-panel').getBoundingClientRect().top;
        return [r.left, r.top - origin, r.width, r.height].map(Math.round);
    }));
    const state = () => page.evaluate(() => [gameState.actionCount, gameState.san, gameState.readCount]);
    for (const width of [320, 390, 769, 1024, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        await page.evaluate(() => {
            Object.assign(gameState, { actionCount: 0, actionUsed: false, san: 20, readCount: 9,
                research: 2, papers: [null, null, null, null], buffs: { permanent: [], temporary: [] } });
            renderPaperSlots(); updateAllUI();
        });
        const baseline = await positions();
        assert.equal(await page.locator('#btn-idea').isEnabled(), false);
        assert.match(await page.locator('#btn-idea').innerText(), /先建论文/);
        assert.equal(await page.locator('.paper-dock, #paper-shortcut').count(), 0);
        const order = await page.evaluate(() => {
            const ids = innerWidth <= 768 ? ['attributes-panel', 'action-panel', 'research-panel']
                : ['log-panel', 'buff-panel', 'action-panel'];
            return ids.map(id => document.getElementById(id).getBoundingClientRect().top);
        });
        assert.ok(order.every((y, i) => i === 0 || y > order[i - 1]), String(width));
        const colors = await page.locator('#action-panel .has-prerequisite .control-icon')
            .evaluateAll(icons => icons.map(icon => getComputedStyle(icon).color));
        assert.equal(new Set(colors).size, 3);
        await page.locator('#paper-slots .new-paper-btn').tap();
        assert.deepEqual(await state(), [0, 20, 9]);
        assert.deepEqual(await positions(), baseline);
        await page.locator('#btn-read').tap();
        await page.locator('#btn-read').tap();
        assert.deepEqual(await state(), [2, 16, 11]);
        assert.match(await page.locator('#btn-read').innerText(), /已读/);
        assert.equal(await page.evaluate(() => gameState.research), 3);
        assert.match(await page.locator('#btn-idea').getAttribute('aria-label'), /下次\+3分/);
        assert.deepEqual(await positions(), baseline);
        await page.locator('#btn-idea').tap();
        assert.doesNotMatch(await page.locator('#log-content .log-entry').first().innerText(), /实际/);
        assert.match(await page.locator('#log-content .log-entry').first().innerText(), /idea分 0 → /);
        assert.equal(await page.locator('#btn-idea .next-score').count(), 0);
        assert.equal(await page.locator('#btn-experiment').isEnabled(), true);
        assert.deepEqual(await positions(), baseline);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    }
});

test('read cap is reported honestly, full review slots never create or overwrite a paper', async t => {
    const page = await start(t);
    await page.evaluate(() => { gameState.research = gameState.researchMax; gameState.readCount = 10; });
    await page.locator('#btn-read').tap();
    await page.evaluate(() => closeModal());
    assert.match(await page.locator('#log-content').innerText(), /科研已达上限/);
    await page.evaluate(() => {
        Object.assign(gameState, { paperSlots: 1, paperSlotsUnlocked: 1 });
        createNewPaper(0);
        Object.assign(gameState.papers[0], { ideaScore: 19, expScore: 19, writeScore: 19 });
        submitPaper(0, 'B');
        const paper = gameState.papers[0];
        paper.ideaScore = paper.expScore = 18;
        paperDesk.afterDecay(paper, 19, 19);
        renderPaperSlots();
    });
    assert.match(await page.locator('#btn-idea').innerText(), /全在审稿/);
    assert.match(await page.locator('.desk-snapshot').innerText(), /送审稿 57 分[\s\S]*当前稿 55 分/);
    assert.deepEqual(await page.locator('.score-shift').allTextContents(), ['-1', '-1']);
    assert.equal(await page.locator('#paper-slots .new-paper-btn').count(), 0);
    assert.equal(await page.evaluate(() => gameState.papers[0].submittedScore), 57);
    await page.evaluate(() => { gameState.paperSlots = 2; renderPaperSlots(); });
    assert.equal(await page.locator('#paper-slots .new-paper-btn').count(), 1);
    await page.locator('#paper-slots .new-paper-btn').tap();
    assert.deepEqual(await page.evaluate(() => [gameState.papers[0].reviewing, gameState.papers[1].ideaScore]), [true, 0]);
});

test('dropping a second draft frees its slot without losing the first title', async t => {
    const page = await start(t);
    await page.evaluate(() => {
        Object.assign(gameState, { paperSlots: 2, paperSlotsUnlocked: 2 });
        createNewPaper(0);
        gameState.papers[0].title = 'First draft';
        createNewPaper(1);
    });
    const titles = page.locator('#paper-slots .paper-title');
    assert.equal(await titles.count(), 2);
    assert.match(await titles.first().innerText(), /First draft/);
    await page.locator('[data-desk-slot="1"] .abandon').tap();
    await page.locator('#modal-buttons .btn-danger').tap();
    assert.equal(await titles.count(), 1);
    assert.match(await titles.innerText(), /First draft/);
    assert.equal(await page.locator('#paper-slots .new-paper-btn').count(), 1);
    assert.equal(await page.evaluate(() => gameState.papers[1]), null);
});

test('two guaranteed rolls show the real point gain in the log and card, without a separate bar', async t => {
    const page = await start(t);
    await page.evaluate(() => {
        createNewPaper(0);
        Object.assign(gameState.papers[0], { ideaScore: 19, expScore: 20, writeScore: 19 });
        Object.assign(gameState, { furnitureBought: { chair: true, keyboard: true, monitor: true },
            gpuServersBought: 1, hasCoffeeMachine: true });
        gameState.buffs.permanent = [{ type: 'exp_bonus', value: 10, permanent: true }];
        gameState.buffs.temporary = [{ type: 'exp_times', value: 1 }];
        renderPaperSlots(); updateAllUI(); scrollTo(0, 148);
    });
    await page.locator('#btn-experiment').tap();
    const before = await page.evaluate(() => scrollY);
    assert.equal(await page.locator('#paper-shortcut, .paper-dock').count(), 0);
    assert.equal(await page.locator('#paper-slots .score-shift').innerText(), '+6');
    assert.match(await page.locator('#log-content').innerText(), /20 → 23 → 26（实际\+6分，保底 2 次）/);
    await page.evaluate(() => showRandomEvent1());
    await page.evaluate(() => closeModal());
    assert.equal(await page.evaluate(() => scrollY), before);
    const snapshot = await page.evaluate(() => [gameState.actionCount, gameState.san, gameState.papers[0].expScore]);
    assert.deepEqual(snapshot, [1, 17, 26]);
    await page.evaluate(() => { loadGameFromSave(JSON.parse(JSON.stringify(createSaveData()))); closeModal(); });
    assert.equal(await page.locator('.score-shift').count(), 0);
    assert.equal(await page.locator('#paper-slots .paper-title').count(), 1);
    assert.equal(await page.evaluate(() => gameState.papers[0].expScore), 26);
});

test('ordinary event choices use the text width and retain their consequences and callbacks', async t => {
    const page = await start(t);
    for (const [width, height] of [[320, 568], [390, 844], [740, 390], [1440, 900]]) {
        await page.setViewportSize({ width, height });
        const issues = await page.evaluate(() => {
            const problems = [];
            gameState.research = gameState.social = 7;
            for (let i = 1; i <= 16; i++) {
                closeModal();
                window['showRandomEvent' + i]();
                const buttons = [...document.querySelectorAll('#modal.event-choices #modal-buttons > .btn')];
                if (!buttons.length || buttons.length !== modalCallbacks.length) problems.push([i, 'count']);
                for (const btn of buttons) {
                    const verb = btn.querySelector('.choice-verb');
                    const detail = btn.querySelector('.choice-detail');
                    if (!verb || !detail || !btn.getAttribute('aria-label')) problems.push([i, 'text']);
                    if ([btn, verb, detail].some(el => el && el.scrollWidth > el.clientWidth + 1)) problems.push([i, 'overflow']);
                }
                if (i === 1 && buttons[0].offsetWidth > document.querySelector('#modal-buttons').offsetWidth * .6)
                    problems.push([i, 'wide']);
            }
            closeModal();
            return problems;
        });
        assert.deepEqual(issues, [], String(width));
    }
    const favor = await page.evaluate(() => {
        gameState.year = 1;
        showRandomEvent1();
        return gameState.favor;
    });
    await page.locator('#modal-buttons .choice-detail').first().click();
    assert.equal(await page.evaluate(() => gameState.favor), favor - 1);
});

test('a second physical tap cannot activate a replacement dialog at the same point', async t => {
    const page = await start(t);
    await page.evaluate(() => {
        window.handled = 0;
        showModal('下一页', '示例', [{ text: '查看', action() {
            showModal('后续页', '示例', [{ text: '执行', action() { window.handled++; } }]);
        } }]);
    });
    const b = await page.locator('#modal-buttons button').boundingBox();
    const x = Math.round(b.x + b.width / 2), y = Math.round(b.y + b.height / 2);
    await page.touchscreen.tap(x, y);
    await page.touchscreen.tap(x, y);
    assert.equal(await page.evaluate(() => window.handled), 0);
    await page.locator('#modal-buttons button').press('Enter');
    assert.equal(await page.evaluate(() => window.handled), 1);
});
