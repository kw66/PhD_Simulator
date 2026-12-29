// V1 的界面回归只使用本地资源和临时浏览器上下文，不接入线上统计或存档。
const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');

let browser;
after(async () => { await browser?.close(); });

async function startPage(t, width = 390, height = 844) {
    browser ??= await chromium.launch({ headless: true });
    const page = await browser.newPage({
        viewport: { width, height }, offline: true, serviceWorkers: 'block',
        isMobile: width <= 768, hasTouch: width <= 768, reducedMotion: 'reduce'
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    t.after(async () => {
        await page.close();
        assert.deepEqual(errors, []);
    });
    page.setDefaultTimeout(5000);
    await page.route('**/*', route => {
        const { origin, pathname } = new URL(route.request().url());
        const file = pathname.slice(1) || 'index.html';
        if (origin !== 'https://v1.test' || !/^(index\.html|assets\/campus-header\.svg|(css|js)\/[\w/-]+\.(css|js))$/.test(file)) return route.abort();
        return route.fulfill({ path: path.resolve(__dirname, '..', file) });
    });
    await page.goto('https://v1.test/');
    await page.evaluate(() => {
        window.supabaseClient = null;
        window.recordEnding = window.recordAchievements = window.batchRecordSubmissions = () => {};
    });
    return page;
}

async function inGame(t, width, height) {
    const page = await startPage(t, width, height);
    await page.locator('.normal-rune[data-char=normal]').click();
    await page.locator('#start-btn').click();
    await page.locator('.advisor-option').first().click();
    return page;
}

test('start page shows local achievements offline and preserves an earned item when opening details', async t => {
    const page = await startPage(t, 320, 568);
    await page.evaluate(() => {
        localStorage.setItem('graduateSimulator_playerRecords', JSON.stringify({
            endings: { normal: ['master'], reversed: ['poor'] },
            achievements: { normal: ['💰 家财万贯'], reversed: ['💰 家财万贯', '☕ 绝世咖啡'] }
        }));
    });
    await page.locator('[aria-controls=stats-body]').tap();
    await page.locator('#stats-loading button').waitFor();
    const endings = page.locator('#normal-ending-stats');
    const achievements = page.locator('#normal-achievement-stats');
    assert.equal(await endings.locator('button').count(), 19);
    assert.equal(await achievements.locator('button').count(), 70);
    assert.equal(await achievements.locator('.completed button').count(), 2);
    assert.equal(await achievements.locator('button strong').count(), 0);
    await achievements.getByText('☕ 绝世咖啡').tap();
    assert.match(await page.locator('#modal-content').innerText(), /已达成[\s\S]*45杯/);
    await page.locator('#modal-buttons button').tap();
    await endings.getByText('🌈 真·感受生活').tap();
    assert.match(await page.locator('#modal-content').innerText(), /尚未达成[\s\S]*12项成就/);
    assert.ok(await page.evaluate(() =>
        ALL_ACHIEVEMENTS.every(name => ACHIEVEMENT_REQUIREMENTS[name]) &&
        Object.keys(ENDING_NAMES).every(key => ENDING_REQUIREMENTS[key])
    ));
});

test('every guide chapter can be reached from the footer at 320px without clipping numeric cells', async t => {
    const page = await startPage(t, 320, 568);
    await page.locator('[aria-controls=guide-body]').tap();
    const guides = page.locator('#guide-body .guide-btn');
    assert.equal(await guides.count(), 11);
    for (const guide of await guides.all()) {
        await guide.click();
        const jump = page.locator('#modal-buttons select');
        const titles = page.locator('.guide-reading section h4');
        const count = await titles.count();
        assert.ok(count > 1);
        assert.equal(await jump.locator('option').count(), count + 1);
        assert.ok(await page.locator('#modal').evaluate(modal =>
            [...modal.querySelectorAll('#modal-content,#modal-buttons,table,th,td')].every(el => el.scrollWidth <= el.clientWidth + 1)
        ), await guide.innerText());
        for (let index = count - 1; index >= 0; index--) {
            await jump.selectOption(String(index));
            assert.ok(await titles.nth(index).evaluate(el => {
                const title = el.getBoundingClientRect();
                const area = document.getElementById('modal-content').getBoundingClientRect();
                return title.top >= area.top - 1 && title.bottom <= area.bottom + 1;
            }), await titles.nth(index).innerText());
        }
        await page.locator('#modal-buttons button').click();
    }
    await page.evaluate(() => showGuide('shop'));
    assert.match(await page.locator('.guide-reading').innerText(), /1 → 2 → 4 → 7 → 11 → 16 → 22/);
    await page.locator('#modal-buttons button').click();
    await page.locator('.normal-rune[data-char=normal]').click();
    await page.locator('#start-btn').click();
    await page.locator('.advisor-option').first().click();
    assert.deepEqual(await page.evaluate(() => {
        gameState.achievementCoins = 99;
        return Array.from({ length: 7 }, () => {
            const before = gameState.achievementCoins;
            purchaseAchievementPointShopItem('research');
            return before - gameState.achievementCoins;
        });
    }), [1, 2, 4, 7, 11, 16, 22]);
});

test('feedback retains drafts on errors, quoted reply targets are literal text and replies stay on their page', async t => {
    const page = await startPage(t, 320, 640);
    for (const prefix of ['feedback', 'midterm']) {
        await page.evaluate(prefix => {
            localStorage.setItem('graduateSimulator_nickname', '小"王');
            if (prefix === 'feedback') triggerFeedbackEvent();
            else triggerMidtermMessageEvent();
        }, prefix);
        const name = page.locator('#' + prefix + '-nickname');
        const text = page.locator('#' + prefix + '-content');
        const send = page.locator('#modal-buttons .btn-primary');
        assert.equal(await name.inputValue(), '小"王');
        await text.fill('写好的内容');
        await name.fill('');
        await send.tap();
        assert.equal(await name.getAttribute('aria-invalid'), 'true');
        assert.equal(await text.inputValue(), '写好的内容');
        await name.fill('小王');
        await send.tap();
        assert.match(await page.locator('.game-message [role=status]').innerText(), /暂不可用/);
        assert.equal(await text.inputValue(), '写好的内容');
        await page.locator('#modal-buttons button').first().tap();
    }
    await page.locator('[aria-controls=message-body]').tap();
    await page.evaluate(() => {
        currentMessagePage = 6;
        totalMessagePages = 19;
        const msg = { id: 19, nickname: "O'杨", content: '他说 "写完了"\n<下一篇>', created_at: new Date().toISOString() };
        messagesCache = { mainMessages: [msg], replies: [1, 2].map(id => ({ ...msg, id, parent_id: 19 })) };
        renderMessagesFromCache(document.getElementById('message-list'), document.getElementById('message-pagination'));
        window.calls = [];
        window.supabaseClient = { from: () => ({ insert: async row => {
            calls.push(row);
            return new Promise(resolve => { window.sent = () => resolve({ error: null }); });
        } }) };
        window.loadMessages = async (page, force) => calls.push([page, force]);
    });
    await page.locator('.expand-replies-btn').tap();
    assert.equal(await page.locator('.expand-replies-btn').getAttribute('aria-expanded'), 'true');
    await page.locator('.message-actions button').tap();
    assert.equal(await page.locator('#reply-to-name').textContent(), "O'杨");
    assert.match(await page.locator('#reply-preview').textContent(), /<下一篇>/);
    await page.locator('#msg-nickname').fill('来访同学');
    await page.locator('#msg-content').fill('回复');
    await page.locator('#msg-send').tap();
    assert.ok(await page.locator('#msg-send').isDisabled());
    await page.evaluate(() => { postMessage(); sent(); });
    await page.waitForFunction(() => calls.length === 2);
    const [row, reload] = await page.evaluate(() => calls);
    assert.equal(String(row.parent_id), '19');
    assert.equal(row.content, '回复');
    assert.deepEqual(reload, [6, true]);
});

test('all promotion buttons apply to the selected paper after filtering and the four columns fit', async t => {
    const page = await inGame(t, 1024, 768);
    await page.evaluate(() => {
        gameState.publishedPapers = ['C', 'A', 'S'].map((grade, i) => ({
            grade, title: 'Paper ' + (i + 1), score: 105, citations: 33, promotions: {}, acceptType: 'Oral', citationMultiplier: 1
        }));
        Object.assign(gameState, { gold: 12, san: 20, paperC: 1, paperA: 1, paperNatureSub: 1, totalCitations: 99 });
        resetAttributeTracking();
        updateAllUI();
    });
    for (const width of [769, 820, 960, 1024]) {
        await page.setViewportSize({ width, height: 768 });
        assert.ok(await page.evaluate(() =>
            document.documentElement.scrollWidth <= innerWidth &&
            document.getElementById('relationship-panel').getBoundingClientRect().right <= innerWidth
        ), String(width));
    }
    await page.locator('[data-grade="C"]').first().click();
    await page.locator('[data-grade="S"]').first().click();
    assert.deepEqual(await page.locator('.paper-item .title').allInnerTexts(), ['Paper 2']);
    const buttons = page.locator('.paper-item .paper-promotions button');
    assert.equal(await buttons.count(), 4);
    for (const button of await buttons.all()) {
        await button.click();
        assert.ok(await button.isDisabled());
    }
    assert.deepEqual(await page.evaluate(() => [
        gameState.publishedPapers.map(p => Object.keys(p.promotions)),
        gameState.publishedPapers[1].effectiveScore, gameState.san, gameState.gold
    ]), [[[], ['arxiv', 'github', 'xiaohongshu', 'quantumbit'], []], 131, 8, 2]);
});

test('a narrow shop stays on the purchased item and category changes return to the top', async t => {
    const page = await inGame(t, 320, 568);
    await page.evaluate(() => { gameState.gold = 50; openShop(2); });
    const body = page.locator('#modal-content');
    const scroll = await body.evaluate(el => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
    assert.ok(scroll > 0);
    await body.locator('.shop-product .btn').last().tap();
    assert.equal(await page.evaluate(() => gameState.gold), 42);
    assert.ok(await body.evaluate(el => el.scrollTop > 0 && el.scrollTop + el.clientHeight >= el.scrollHeight - 3));
    await page.evaluate(() => openShop(1));
    assert.equal(await body.evaluate(el => el.scrollTop), 0);
    assert.equal(await body.locator('[aria-pressed=true]').first().innerText(), '消耗品');
});

test('event preview, internship and hidden awakening use the actual V1 values', async t => {
    const page = await inGame(t, 390, 844);
    const info = await page.evaluate(() => {
        const g = gameState;
        Object.assign(g, { year: 2, month: 6, totalMonths: 17, san: 15, gold: 20, research: 13, social: 13, favor: 13 });
        g.papers[0] = { reviewing: true, reviewMonths: 1 };
        const july = getUpcomingEvents().map(e => e.name);
        const extension = [1, 5, 11].flatMap(m => getCalendarEvents(6, m).map(e => e.name));
        g.papers[0] = null;
        g.relationships[0].advisorType = 'level1';
        g.publishedPapers = ['A', 'A', 'B'].map(grade => ({ grade, score: 75, citations: 0, promotions: {} }));
        Object.assign(g, { totalCitations: 999, incomeDoubled: true });
        const internship = getInternshipBenefits();
        showAILabInternshipModal();
        return { july, extension, internship };
    });
    assert.deepEqual(info.july, ['审稿结果', '合作事件', '随机事件']);
    assert.deepEqual(info.extension, ['全力科研', '全力科研', '全力科研']);
    assert.deepEqual(info.internship, { aPaperCount: 2, totalCitations: 999, income: 5, sanCost: 2 });
    const content = page.locator('#modal-content');
    assert.match(await content.innerText(), /每月金钱 \+5[\s\S]*SAN -2/);
    await page.locator('#modal-buttons .btn-primary').click();
    await page.evaluate(() => showTalentTree('relationship1'));
    assert.match(await content.innerText(), /当前月薪5.0金/);
    await page.evaluate(() => { closeModal(); showAllInChoiceModal(); });
    assert.equal(await content.locator('button').count(), 3);
    for (const text of await content.locator('button').allInnerTexts()) assert.match(text, /→ 20/);
    await content.locator('button').first().tap();
    assert.deepEqual(await page.evaluate(() => [gameState.research, gameState.social, gameState.favor]), [20, 1, 1]);
    assert.match(await content.innerText(), /博士毕业要求：科研分 ≥ 15/);
});

test('the reached outcome and its actions survive career, rewind and achievement round trips', async t => {
    const page = await inGame(t, 320, 640);
    await page.evaluate(() => {
        autoSave();
        const save = savePlayerRecord;
        window.recordCalls = 0;
        window.savePlayerRecord = (...args) => { window.recordCalls++; return save(...args); };
        Object.assign(gameState, {
            degree: 'phd', year: 5, month: 12, totalMonths: 60, maxYears: 5, character: 'true-normal',
            characterName: '真·大多数', isTrueNormal: true, paperNature: 2, paperNatureSub: 1,
            totalScore: 60, totalCitations: 1999, ailabInternship: true
        });
        triggerEnding('phd');
    });
    const actions = page.locator('#modal-overlay.active .ending-actions');
    assert.equal(await actions.locator('button').count(), 3);
    await page.locator('.ending-achievement').first().tap();
    await page.locator('#modal-buttons').getByText('返回结局').tap();
    await actions.getByText('生涯回顾').tap();
    const career = page.locator('#career-summary-container.visible');
    await career.waitFor();
    assert.equal(await career.locator('.indicator').count(), 9);
    assert.equal(await career.locator('.slide-title').count(), 9);
    assert.equal(await career.locator('.floating-elements:visible, .skull-particles:visible, .sparkle-container:visible').count(), 0);
    assert.ok(await career.locator('.slide-1 .slide-title').evaluate(title =>
        getComputedStyle(title).backgroundImage.includes('campus-header.svg')));
    assert.ok(await career.locator('.slide-inner').evaluateAll(pages =>
        pages.every(el => el.scrollWidth <= el.clientWidth + 1)));
    assert.ok(await career.locator('.poster-header').evaluate(header =>
        getComputedStyle(header).backgroundImage.includes('campus-header.svg')));
    await page.keyboard.press('ArrowRight');
    assert.equal(await career.locator('.slide:not([inert])').getAttribute('data-index'), '1');
    await page.keyboard.press('ArrowLeft');
    assert.equal(await career.locator('.slide:not([inert])').getAttribute('data-index'), '0');
    assert.ok(await career.locator('.summary-ring').evaluate(ring => {
        const percentage = ring.querySelector('.ring-text').textContent / ALL_ACHIEVEMENTS.length * 100;
        return Number(ring.style.getPropertyValue('--percent')) === percentage &&
            getComputedStyle(ring).backgroundImage.includes('conic-gradient');
    }));
    await career.getByRole('button', { name: '第9页' }).tap();
    assert.equal(await career.locator('.slide:not([inert])').getAttribute('data-index'), '8');
    assert.equal(await career.locator('#share-poster .p-checkbox.checked').getByText('实习').count(), 1);
    assert.ok(await career.locator('.slide-9 .slide-inner').evaluate(el => {
        el.scrollTop = el.scrollHeight;
        return el.scrollTop > 0 && el.scrollWidth <= el.clientWidth + 1;
    }));
    await career.locator('.return-btn').tap();
    await actions.getByText('我要回溯').tap();
    await page.locator('#modal-buttons').getByText('返回结局').tap();
    assert.deepEqual(await page.evaluate(() => [
        currentEndingData.endingType, gameState.gameEnded, recordCalls, !!document.getElementById('career-summary-container')
    ]), ['true_nobel_start', true, 1, false]);
    await actions.getByText('我要重开').tap();
    assert.ok(await page.locator('#start-screen').isVisible());
    assert.equal(await page.evaluate(() => currentEndingData), null);
});

test('all five advisors use independent, additive 50% tiers and round up only after stacking', async t => {
    const page = await inGame(t);
    const results = await page.evaluate(() => {
        const rows = [];
        for (const advisorType of Object.keys(ADVISOR_TYPES)) {
            for (let phd = 0; phd <= 3; phd++) {
                for (let grad = 0; grad <= 3; grad++) {
                    gameState.activeCurses = { high_phd_bar: phd, graduation_hell: grad };
                    rows.push([advisorType, phd, grad, getAdvisorRequirements({ advisorType })]);
                }
            }
        }
        return rows;
    });
    const baseLines = {
        level1: [4, 6, 3, 15], level2: [3, 5, 3, 13], level3: [3, 4, 2, 11],
        level4: [2, 3, 2, 9], level5: [2, 3, 1, 7]
    };
    assert.equal(results.length, 80);
    for (const [type, phd, grad, actual] of results) {
        const [second, third, master, doctor] = baseLines[type];
        const line = (base, count) => base + Math.ceil(base * count / 2);
        assert.deepEqual(actual, {
            phdYear2: line(second, phd), phdYear3: line(third, phd),
            masterGrad: line(master, grad), phdGrad: line(doctor, grad)
        }, type + ' at ' + phd + '/' + grad);
    }
});

test('difficulty UI, December transfer, both graduations and the extra Nature year use identical thresholds', async t => {
    const page = await startPage(t, 320, 640);
    await page.locator('.normal-rune[data-char=normal]').tap();
    await page.locator('.difficulty-btn').tap();
    for (const id of ['high_phd_bar', 'graduation_hell']) {
        const item = page.locator('[data-curse-id=' + id + ']');
        assert.match(await item.innerText(), /50%/);
        await item.locator('.skull-icon').first().tap();
        assert.equal(await item.locator('[aria-pressed=true]').count(), 1);
    }
    await page.locator('#modal-buttons .btn-primary').tap();
    await page.locator('#start-btn').tap();
    const advisor = page.locator('.advisor-option').first();
    await advisor.waitFor();
    assert.deepEqual(await advisor.locator('.advisor-terms b').allTextContents().then(v => v.slice(1)), ['2 / 11', '3 / 5']);
    await advisor.tap();
    await page.locator('.person-summary').first().tap();
    assert.match(await page.locator('#modal-content').innerText(), /硕士毕业要求: 2分.*博士毕业要求: 11分/);
    const values = await page.evaluate(() => {
        closeModal();
        const snap = structuredClone(gameState);
        function reset(fields) {
            closeModal();
            currentEndingData = null;
            gameState = Object.assign(structuredClone(snap), fields);
        }
        const decisions = [];
        for (const [year, score] of [[2, 2], [2, 3], [3, 4], [3, 5]]) {
            reset({ year, month: 12, totalMonths: year * 12 - 1, totalScore: score });
            triggerMonthlyEvents();
            decisions.push(document.querySelector('#modal-overlay.active #modal-title')?.textContent);
        }
        for (const [degree, score] of [['master', 1], ['master', 2], ['phd', 10], ['phd', 11]]) {
            const maxYears = degree === 'master' ? 3 : 5;
            reset({ degree, maxYears, totalScore: score, year: maxYears + 1, month: 1, totalMonths: maxYears * 12 });
            checkGraduation();
            decisions.push(currentEndingData?.endingType);
        }
        for (const score of [10, 11]) {
            reset({ degree: 'phd', year: 5, month: 12, totalMonths: 59, maxYears: 5, totalScore: score, paperNatureSub: 1 });
            checkGraduation();
            decisions.push(!!gameState.pendingNatureExtension);
        }
        return decisions;
    });
    assert.deepEqual(values.slice(0, 4).map(s => s.replace(/^\S+\s+/, '')), ['转博未达标', '转博选择', '转博未达标', '转博选择']);
    assert.deepEqual(values.slice(4), ['delay', 'master', 'delay', 'phd', false, true]);
});

test('requirement tiers round-trip through manual, latest and historical saves, including old V1 fields', async t => {
    const page = await inGame(t);
    const results = await page.evaluate(() => {
        Object.assign(gameState, {
            month: 4, totalMonths: 3, activeCurses: { high_phd_bar: 2, graduation_hell: 3 },
            phdRequirementPercent: 100, graduationRequirementPercent: 150
        });
        saveGame(0);
        closeModal();
        autoSave();
        const saves = [getSaves()[0], getLatestSave(), getAutoSaves()[0]];
        const legacy = structuredClone(saves[0]);
        delete legacy.phdRequirementPercent;
        delete legacy.graduationRequirementPercent;
        const flat = { ...legacy, activeCurses: {}, phdRequirementBonus: 1, graduationRequirementBonus: 2 };
        const ordinary = { ...legacy, activeCurses: {} };
        difficultySettings.selectedCurses = { high_phd_bar: 1, graduation_hell: 1 };
        return [...saves, legacy, flat, ordinary].map(save => {
            loadGameFromSave(save);
            closeModal();
            const { phdYear2, phdYear3, masterGrad, phdGrad } = getAdvisorRequirements();
            const after = createSaveData();
            return [phdYear2, phdYear3, masterGrad, phdGrad, after.phdRequirementPercent, after.graduationRequirementPercent];
        });
    });
    const adjusted = [4, 6, 3, 18, 100, 150];
    assert.deepEqual(results, [adjusted, adjusted, adjusted, adjusted, [3, 4, 3, 9, 0, 0], [2, 3, 1, 7, 0, 0]]);
});

test('幸运儿 requires three improving experts on one paper and grants the normal reward only once, including after reload', async t => {
    const page = await inGame(t);
    const before = await page.evaluate(() => {
        const g = gameState;
        const expert = { reviewer: { type: 'expert' }, improvement: 8 };
        for (const rows of [
            [], [expert, expert], [expert, expert, { ...expert, improvement: 0 }],
            [expert, expert, { reviewer: { type: 'normal' }, improvement: 3 }]
        ]) checkReviewAchievements(rows, { total: 20 }, {});
        const name = '🍀 幸运儿';
        const coins = g.achievementCoins;
        const reward = getAchievementRarityReward(name);
        const initial = [g.achievementConditions.unanimousImprovement, getCurrentGameAchievements().includes(name)];
        const draft = {
            title: 'Test Paper', ideaScore: 1, expScore: 1, writeScore: 1, reviewing: true,
            reviewMonths: 0, submittedMonth: 1, submittedGrade: 'A', submittedScore: 3,
            conferenceInfo: getConferenceInfo(1, 'A', 1), conferenceLocation: CONFERENCE_LOCATIONS[0]
        };
        g.papers = [draft, null, null, null];
        const original = generateReviewer;
        try {
            window.generateReviewer = () => ({ type: 'expert', name: '资深大牛' });
            processPaperResult(0);
        } finally {
            window.generateReviewer = original;
        }
        return { initial, reward, coins: g.achievementCoins - coins, accepted: currentReviewData.accepted };
    });
    assert.deepEqual(before.initial, [false, false]);
    assert.equal(before.accepted, false);
    assert.ok(before.reward > 0);
    assert.equal(before.coins, before.reward);
    await page.locator('#modal-buttons').getByText('关闭', { exact: true }).click();
    const earned = await page.evaluate(() => {
        const name = '🍀 幸运儿';
        const coins = gameState.achievementCoins;
        const allExperts = Array.from({ length: 3 }, () => ({ reviewer: { type: 'expert' }, improvement: 8 }));
        checkReviewAchievements(allExperts, { total: 24 }, {});
        checkInGameAchievements();
        const data = JSON.parse(JSON.stringify(createSaveData()));
        loadGameFromSave(data);
        closeModal();
        checkReviewAchievements(allExperts, { total: 24 }, {});
        checkInGameAchievements();
        return [gameState.achievementCoins - coins, getCurrentGameAchievements().filter(a => a === name).length,
            collectAchievements('master').includes(name), gameState.achievementConditions.unanimousImprovement];
    });
    assert.deepEqual(earned, [0, 1, true, true]);
});

test('rapid side changes and asynchronous records keep the chosen rune, current intro and keyboard focus', async t => {
    const page = await startPage(t, 1024, 700);
    const intro = page.locator('#game-intro');
    const normalText = await intro.innerText();
    assert.match(normalText, /0点还能撑住/);
    await page.evaluate(() => {
        const all = Object.fromEntries(characters.map(c => [c.id, true]));
        localStorage.setItem(PHD_UNLOCK_KEY, JSON.stringify({ normal: all, reversed: all }));
        renderCharacterGrid();
    });
    const selected = page.locator('.constellation-grid-4x4 [aria-pressed=true]');
    await page.locator('.reversed-rune[data-char=rich]').press('Enter');
    assert.match(await intro.innerText(), /逆位模式已开启/);
    assert.match(await intro.innerText(), /从入学起共5年/);
    assert.equal(await selected.getAttribute('data-char'), 'rich');
    await page.locator('.center-core-overlay').press('Enter');
    await page.evaluate(() => renderCharacterGrid());
    assert.equal(await selected.count(), 1);
    assert.equal(await selected.getAttribute('aria-label'), '真·大多数');
    assert.equal(await selected.evaluate(el => document.activeElement === el), true);
    assert.match(await page.locator('.preview-name').innerText(), /真·大多数/);
    assert.equal(await page.locator('#start-btn').isEnabled(), true);
    assert.equal(await intro.innerText(), normalText);
    await page.evaluate(() => {
        selectCharacterFromRune('rich', true);
        selectCharacterFromRune('social', true);
        renderCharacterGrid();
    });
    assert.equal(await selected.getAttribute('data-char'), 'social');
    await page.locator('.normal-rune[data-char=normal]').press('Space');
    await page.evaluate(() => renderCharacterGrid());
    assert.equal(await selected.getAttribute('data-char'), 'normal');
    assert.equal(await selected.getAttribute('data-reversed'), 'false');
    assert.equal(await page.locator('.preview-name').innerText(), '大多数');
    assert.equal(await intro.innerText(), normalText);
    await page.locator('#start-btn').click();
    await page.locator('.advisor-option').first().click();
    assert.deepEqual(await page.evaluate(() => [gameState.character, gameState.isReversed, gameState.isTrueNormal]),
        ['normal', false, false]);
});

test('a wheel at the top of a guide never scrolls the page behind the modal', async t => {
    const page = await startPage(t, 1366, 680);
    await page.locator('[aria-controls=guide-body]').click();
    await page.locator('#guide-body .guide-btn').first().click();
    const result = await page.evaluate(() => {
        const body = document.querySelector('#modal-content');
        const original = window.scrollBy;
        let moves = 0;
        try {
            window.scrollBy = () => { moves++; };
            body.scrollTop = 0;
            body.dispatchEvent(new WheelEvent('wheel', { bubbles: true, deltaY: -200 }));
        } finally {
            window.scrollBy = original;
        }
        return [moves, getComputedStyle(document.documentElement).overflowY];
    });
    assert.deepEqual(result, [0, 'hidden']);
    await page.locator('#modal-buttons').getByText('关闭', { exact: true }).click();
    assert.equal(await page.locator('#guide-body .guide-btn').first().evaluate(el => document.activeElement === el), true);
});

test('folded panels skip their controls and achievement details return to the same scroll position', async t => {
    const page = await inGame(t, 320, 640);
    for (const name of ['log', 'workstation', 'research', 'relationship', 'buff']) {
        const fold = page.locator('#' + name + '-panel .panel-fold');
        const body = page.locator('#' + name + '-panel-content');
        await fold.press('Enter');
        assert.equal(await fold.getAttribute('aria-expanded'), 'false');
        assert.equal(await body.evaluate(el => el.inert), true);
        await fold.press('Space');
        assert.equal(await fold.getAttribute('aria-expanded'), 'true');
        assert.equal(await body.evaluate(el => el.inert), false);
    }
    await page.locator('#achievement-currency-item').tap();
    await page.locator('#modal-buttons .btn-primary').tap();
    const body = page.locator('#modal-content');
    await body.evaluate(el => { el.scrollTop = el.scrollHeight; });
    const before = await body.evaluate(el => el.scrollTop);
    assert.ok(before > 0);
    await body.locator('.locked-achievement-tag').last().tap();
    await page.locator('#modal-buttons .btn-primary').tap();
    await page.waitForFunction(pos => Math.abs(document.querySelector('#modal-content').scrollTop - pos) < 2, before);
});

test('the V1 header keeps four distinct links and fits wide counters in both modes', async t => {
    const page = await startPage(t, 390, 844);
    const links = page.locator('.campus-header nav a');
    assert.equal(await links.count(), 4);
    const hrefs = await links.evaluateAll(items => items.map(a => a.href));
    assert.ok(hrefs.some(href => href.startsWith('https://xhslink.com/m/')));
    assert.equal(await page.locator('.game-note').getAttribute('href'),
        'https://kw66.github.io/games/xhs/#v1');
    assert.ok(hrefs.includes('https://github.com/kw66/PhD_Simulator'));
    assert.ok(hrefs.includes('https://kw66.github.io/games/'));
    assert.equal(await links.evaluateAll(items => items.every(a =>
        a.target === '_blank' && a.relList.contains('noopener'))), true);
    const linkStyle = link => link.evaluate(el => {
        const { color, backgroundColor, boxShadow, border, padding, fontWeight } = getComputedStyle(el);
        return { color, backgroundColor, boxShadow, border, padding, fontWeight };
    });
    await page.evaluate(async () => {
        await document.fonts.ready;
        localStorage.setItem('graduateSimulator_gamesPlayed', '1000');
        document.querySelectorAll('#visitor-stats > div > span > span').forEach(el => {
            el.textContent = '1258367';
        });
    });
    for (const width of [320, 360, 390, 701, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        assert.deepEqual(await linkStyle(page.locator('.game-note')),
            await linkStyle(links.filter({ hasText: 'GitHub' })), String(width));
        const measured = await page.evaluate(() => [false, true].map(mode => {
            switchMode(mode);
            const first = document.querySelector('#character-section');
            const selectors = '.campus-header, .game-author, #visitor-stats > div > span, #player-stats-start .ps-row';
            return {
                top: first.getBoundingClientRect().top,
                fits: [...document.querySelectorAll(selectors)].every(el => el.scrollWidth <= el.clientWidth + 1),
                rows: new Set([...document.querySelectorAll('.game-author a')].map(a => a.offsetTop)).size,
                progress: document.querySelector('#player-stats-start .ps-row').offsetHeight,
            };
        }));
        assert.equal(measured[0].top, measured[1].top, String(width));
        assert.ok(measured.every(view => view.fits && view.rows === 1 && view.progress < 30), JSON.stringify({ width, measured }));
    }
});

test('missing counters stay distinct from a measured zero, and graduation types do not imply a win rate', async t => {
    const page = await startPage(t, 320, 640);
    const counters = page.locator('#visitor-stats span[id$="-value"], #visitor-stats [id^=busuanzi_value]');
    assert.deepEqual(await counters.allTextContents(), Array(8).fill('—'));
    await page.evaluate(async () => {
        window.getVisitStats = async () => ({ pv: 0, uv: 0 });
        window.getTotalGamesCount = async () => { throw new Error('unavailable'); };
        window.getAllStats = async () => ({ maxOnline: 3, online: 0, todayGames: 2, todayUv: 2, todayPv: 4 });
        await Promise.all([updateAllStatsDisplay(), updateHeaderTotalStats()]);
        localStorage.setItem('graduateSimulator_gamesPlayed', '25');
        localStorage.setItem('graduateSimulator_playerRecords', JSON.stringify({
            endings: { normal: ['master', 'master', 'phd', 'quit'], reversed: ['master'] },
            achievements: { normal: [], reversed: [] }
        }));
        renderCharacterGrid();
    });
    assert.deepEqual(await counters.allTextContents(), ['3', '0', '0', '—', '0', '4', '2', '2']);
    assert.match((await page.locator('#player-stats-start').innerText()).replace(/\s/g, ''), /25局·毕业3种/);
});

test('PhD ending thresholds distinguish strict citation limits, joint training and true-normal priorities', async t => {
    const page = await inGame(t);
    const endings = await page.evaluate(() => {
        const g = gameState;
        Object.assign(g, { degree: 'phd', year: 5, month: 12, totalMonths: 60, totalScore: 30,
            paperA: 4, paperNatureSub: 1, paperNature: 0, bigBullCooperation: true,
            publishedPapers: Array.from({ length: 5 }, () => ({ grade: 'A', citations: 100 })) });
        const getEnding = changes => {
            Object.assign(g, changes);
            return getPhDEndingType().type;
        };
        return [
            ...[500, 501, 1000, 1001, 2000, 2001].map(totalCitations => getEnding({ totalCitations })),
            getEnding({ bigBullCooperation: false }), getEnding({ paperNature: 1 }),
            getEnding({ isTrueNormal: true }), getEnding({ paperNature: 0, totalCitations: 1000 }),
            getEnding({ totalCitations: 999 })
        ];
    });
    assert.deepEqual(endings, ['excellent_phd', 'green_pepper', 'green_pepper', 'academic_star', 'academic_star',
        'future_academician', 'become_advisor', 'nobel_start', 'true_nobel_start', 'true_devotion', 'true_phd']);
});

test('three expert improvements also unlock 幸运儿 on acceptance and each review banner has readable contrast', async t => {
    const page = await inGame(t, 320, 640);
    const result = await page.evaluate(() => {
        const g = gameState;
        const original = generateReviewer;
        const name = '🍀 幸运儿';
        const coins = g.achievementCoins;
        g.papers = [{ title: 'Test Paper', ideaScore: 40, expScore: 40, writeScore: 40, reviewing: true,
            submittedScore: 120, submittedMonth: 1, submittedGrade: 'A', reviewMonths: 0,
            conferenceInfo: getConferenceInfo(1, 'A', 1), conferenceLocation: CONFERENCE_LOCATIONS[0]
        }, null, null, null];
        try {
            window.generateReviewer = () => ({ type: 'expert', name: '资深大牛' });
            processPaperResult(0);
        } finally {
            window.generateReviewer = original;
        }
        return [currentReviewData.accepted, getCurrentGameAchievements().includes(name),
            g.achievementCoins - coins === getAchievementRarityReward(name)];
    });
    assert.deepEqual(result, [true, true, true]);
    const ratios = await page.evaluate(() => {
        const luminance = color => color.match(/\d+/g).slice(0, 3).reduce((sum, n, i) => {
            const c = Number(n) / 255;
            return sum + [0.2126, 0.7152, 0.0722][i] * (c < 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        }, 0);
        const box = document.createElement('div');
        document.querySelector('#modal-content').append(box);
        const contrast = ['Poster', 'Oral', 'Best Paper', null].map(type => {
            box.innerHTML = renderFinalResult(!!type, type, { name: 'ICLR', year: 2030 });
            const style = getComputedStyle(box.firstElementChild);
            return (luminance(style.backgroundColor) + 0.05) / (luminance(style.color) + 0.05);
        });
        box.remove();
        return contrast;
    });
    assert.ok(ratios.every(value => value >= 4.5), ratios.join(', '));
});

test('the two hidden help buttons keep their chosen action and original bonus through a save', async t => {
    const page = await inGame(t, 320, 640);
    for (const [character, source, stat] of [['social', 'senior', 'social'], ['teacher-child', 'teacher', 'favor']]) {
        await page.evaluate(({ character, source, stat }) => {
            Object.assign(gameState, { character, research: 8, social: 4, favor: 4, actionCount: 0,
                actionUsed: false, san: 20, actionLimit: 2, hasSeniorHelpSkill: false, hasTeacherHelpSkill: false });
            applyHiddenAwaken(characters.find(c => c.id === character));
            closeModal();
            gameState[source + 'HelpUses'] = 0;
            gameState[stat] = 1;
            gameState.papers = [null, null, null, null];
            createNewPaper(0);
            updateAllUI();
        }, { character, source, stat });
        const skill = page.locator('.skill-' + source);
        await skill.tap();
        await page.locator('#modal-buttons').getByText(/用于做实验/).tap();
        const info = await page.evaluate(stat => {
            const data = JSON.parse(JSON.stringify(createSaveData()));
            loadGameFromSave(data);
            closeModal();
            return [gameState[stat], gameState.nextActionBonusType, gameState.nextActionBonus];
        }, stat);
        assert.deepEqual(info, [0, 'exp', 1]);
        await skill.tap();
        assert.match(await page.locator('#modal-title').innerText(), /技能待生效/);
        assert.match(await page.locator('#modal-content').innerText(), /做实验[\s\S]*科研\+1/);
        await page.locator('#modal-buttons button').tap();
        await page.locator('#btn-idea').tap();
        assert.equal(await page.evaluate(() => gameState.nextActionBonus), 1);
        await page.locator('#btn-experiment').tap();
        assert.deepEqual(await page.evaluate(() => [gameState.nextActionBonus, gameState.papers[0].usedHelpSkill]), [0, true]);
    }
});

test('home keeps the original order and the paired sky opens details without shifting admission', async t => {
    const page = await startPage(t, 390, 844);
    const board = page.locator('.constellation-grid-4x4');
    const more = page.locator('#role-more');
    assert.equal(await board.evaluate(el => getComputedStyle(el).borderRadius), '25px');
    assert.equal(await page.locator('#start-btn').isEnabled(), false);
    assert.equal(await more.isEnabled(), false);
    await page.locator('.center-core-overlay').tap();
    assert.match(await page.locator('#star-guide[open]').innerText(), /0\/12[\s\S]*诅咒或祝福/);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#start-btn').isEnabled(), false);

    for (const [width, height] of [[320, 568], [360, 740], [390, 844]]) {
        await page.setViewportSize({ width, height });
        const first = await page.evaluate(() => {
            switchMode(false);
            difficultySettings.totalPoints = 25;
            updateDifficultyButton();
            const section = document.getElementById("character-section");
            window.scrollTo({ top: section.getBoundingClientRect().top + scrollY - 8, behavior: "instant" });
            return document.querySelector("#start-btn").getBoundingClientRect().bottom;
        });
        assert.ok(first <= height, String(width));
        const starts = await page.evaluate(() => ["visitor-stats", "game-intro", "player-stats-start", "character-section"]
            .map(id => document.getElementById(id).getBoundingClientRect().y));
        assert.ok(starts.every((y, i) => !i || starts[i - 1] < y), "stats, intro, record and selection");
        const all = await board.evaluate(el => {
            const initialScroll = window.scrollY;
            const btn = document.querySelector('#start-btn');
            const difficulty = document.querySelector('.difficulty-btn');
            return [...el.querySelectorAll('.gem-rune')].map(rune => {
                rune.click();
                renderCharacterGrid();
                const other = el.querySelector('.counterpart');
                const col = item => Number(item.dataset.position) % 4;
                const row = item => Math.floor(Number(item.dataset.position) / 4);
                return rune === el.querySelector('.selected[aria-pressed=true]') &&
                    el.querySelectorAll('[aria-pressed=true]').length === 1 &&
                    el.querySelectorAll('.counterpart').length === 1 && other.dataset.char === rune.dataset.char &&
                    other.dataset.reversed !== rune.dataset.reversed && col(other) + col(rune) === 3 && row(other) === row(rune) &&
                    rune.querySelector('.rune-check').offsetWidth > 0 && other.querySelector('.rune-pair').offsetWidth > 0 &&
                    difficulty.scrollWidth <= difficulty.clientWidth + 1 && window.scrollY === initialScroll &&
                    btn.getBoundingClientRect().bottom;
            });
        });
        assert.deepEqual(all, Array(12).fill(first), String(width));
    }
    assert.equal(await page.locator('#role-details').isVisible(), true);
    await page.locator('.normal-rune[data-char=social]').tap();
    const origin = await page.evaluate(() => window.scrollY);
    await page.evaluate(() => renderCharacterGrid());
    assert.equal(await more.getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.hidden-awaken').isVisible(), true);
    assert.equal(await page.locator('.meta-records').isVisible(), true);
    await page.locator('#role-close').tap();
    assert.equal(await page.evaluate(() => window.scrollY), origin);
    await page.evaluate(() => renderCharacterGrid());
    assert.equal(await page.locator('#role-more:focus').count(), 1);
    assert.equal(await page.locator('#role-details').isVisible(), false);
    await page.locator('.center-core-overlay').tap();
    await page.locator('#star-guide button').tap();
    assert.equal(await board.locator('.selected').getAttribute('data-char'), 'social');
    await page.locator('.reversed-rune[data-char=normal]').tap();
    assert.equal(await more.getAttribute('aria-expanded'), 'true');
    await more.tap();
    assert.equal(await more.getAttribute('aria-expanded'), 'false');
    await more.tap();
    assert.equal(await more.getAttribute('aria-expanded'), 'true');
});

test('PhD stars use existing records and the last eligible graduation reveals the center once on return', async t => {
    const page = await startPage(t);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
        const all = Object.fromEntries(characters.map(c => [c.id, true]));
        localStorage.setItem(PHD_UNLOCK_KEY, JSON.stringify({ normal: all, reversed: { ...all, chosen: false } }));
        renderCharacterGrid();
    });
    const stars = page.locator('.rune-star:visible');
    assert.equal(await stars.count(), 11);
    await page.locator('.reversed-rune[data-char=chosen]').tap();
    assert.equal(await page.locator('.selected .rune-star').isVisible(), false);
    assert.equal(await page.locator('.counterpart .rune-star').isVisible(), true);
    await page.locator('#start-btn').tap();
    await page.locator('.advisor-option').first().tap();
    const pending = () => page.evaluate(() => [getTrueNormalUnlockProgress().unlocked,
        localStorage.getItem(PENDING_STAR_REVEAL_KEY), !!document.querySelector('.unveiling')]);
    for (const key of ['activeCurses', 'activeBlessings']) {
        await page.evaluate(key => {
            gameState[key] = { example: 1 };
            recordCharacterPhdUnlock(gameState.character, gameState.isReversed);
            gameState[key] = {};
        }, key);
        assert.deepEqual(await pending(), [11, null, false]);
    }
    await page.evaluate(() => {
        triggerEnding('phd');
        renderCharacterGrid();
    });
    assert.deepEqual(await pending(), [12, '1', false]);
    const animations = await page.evaluate(() => {
        restartGame();
        return document.getAnimations().map(animation => animation.animationName);
    });
    assert.ok(animations.includes('star-sun') && animations.includes('star-moon'));
    assert.deepEqual(await pending(), [12, null, true]);
    assert.equal(await stars.count(), 12);
    assert.equal(await page.locator('#celebration-particles').evaluate(el => getComputedStyle(el).visibility), 'hidden');
    await page.locator('.unveiling').waitFor({ state: 'detached' });
    await page.evaluate(() => {
        recordCharacterPhdUnlock('chosen', true);
        renderCharacterGrid();
    });
    assert.deepEqual(await pending(), [12, null, false]);
    await page.reload();
    assert.deepEqual(await pending(), [12, null, false]);
    await page.locator('.center-core-overlay').press('Enter');
    assert.equal(await page.locator('.counterpart').count(), 0);
    await page.locator('#start-btn').tap();
    await page.locator('.advisor-option').first().tap();
    assert.deepEqual(await page.evaluate(() => [gameState.character, gameState.isTrueNormal]), ['true-normal', true]);
});

test('reduced motion still grants the final star after a reload without queuing a later replay', async t => {
    const page = await startPage(t);
    await page.evaluate(() => {
        const all = Object.fromEntries(characters.map(c => [c.id, true]));
        localStorage.setItem(PHD_UNLOCK_KEY, JSON.stringify({ normal: all, reversed: all }));
        localStorage.setItem(PENDING_STAR_REVEAL_KEY, '1');
    });
    await page.reload();
    assert.equal(await page.locator('.center-core.unlocked').isVisible(), true);
    assert.equal(await page.locator('.rune-star:visible').count(), 12);
    assert.equal(await page.locator('.unveiling').count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem(PENDING_STAR_REVEAL_KEY)), null);
});

test('the 13 character faces share one size at each width and keep the controls anchored', async t => {
    const page = await startPage(t, 1440, 900);
    await page.evaluate(() => {
        const unlocks = Object.fromEntries(characters.map(c => [c.id, true]));
        localStorage.setItem(PHD_UNLOCK_KEY, JSON.stringify({ normal: unlocks, reversed: unlocks }));
        const sample = { maxScore: 635, maxCitations: 376218, maxAchievements: 64, maxDifficulty: 25 };
        globalCharacterRecords = { normal: {}, reversed: {} };
        for (const mode of ['normal', 'reversed']) {
            for (const id of [...Object.keys(unlocks), 'true-normal']) {
                globalCharacterRecords[mode][id] = { today: sample, history: sample };
                characterDifficultyData[id + '_' + mode] = { stars: 7, rate: .3181, total: 384512 };
            }
        }
        renderCharacterGrid();
    });
    for (const width of [1440, 701, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        if (width <= 700 && await page.locator('#role-more').getAttribute('aria-expanded') === 'false') {
            await page.locator('.normal-rune[data-char=normal]').click();
            assert.equal(await page.locator('#role-more').getAttribute('aria-expanded'), 'true');
        }
        const faces = await page.evaluate(() => {
            const q = selector => document.querySelector(selector);
            const selectors = [...document.querySelectorAll('.constellation-rune[data-char]')].map(rune =>
                '.' + (rune.dataset.reversed === 'true' ? 'reversed' : 'normal') + '-rune[data-char="' + rune.dataset.char + '"]');
            return [...selectors, '.center-core-overlay'].map(selector => {
                q(selector).click();
                const face = q('#selected-char-preview .preview-card');
                const stars = face.querySelector('.rating-stars');
                const left = q('.constellation-select-panel');
                const right = q('.constellation-preview-panel');
                const shape = [face.offsetWidth, face.offsetHeight, left.offsetHeight, right.offsetHeight,
                    q('#game-intro').offsetHeight, q('.difficulty-container').offsetTop, q('.meta-records').offsetTop];
                const gap = left.getBoundingClientRect().bottom - left.querySelector('.difficulty-btn').getBoundingClientRect().bottom;
                return { selector, shape, gap, back: q('#selected-char-preview .card-back').offsetHeight,
                    fits: stars.getBoundingClientRect().width > 0 && stars.querySelector('svg').getAttribute('width') ===
                        (selector === '.center-core-overlay' ? '144' : '84') &&
                        face.scrollHeight <= face.clientHeight + 1 && face.scrollWidth <= face.clientWidth + 1 &&
                        q('.meta-records').scrollWidth <= q('.meta-records').clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth };
            });
        });
        assert.equal(faces.length, 13);
        for (const face of faces) {
            const label = width + ' ' + face.selector;
            assert.ok(face.fits, label);
            assert.deepEqual(face.shape, faces[0].shape, label);
            assert.equal(face.back, face.shape[1], label);
            assert.ok(face.gap >= 6 && face.gap <= 18, label + ' bottom gap ' + face.gap);
            if (width > 700) assert.equal(face.shape[2], face.shape[3], label);
        }
    }
});

test('rare ending tags show the percentage only and keep their detail action', async t => {
    const page = await startPage(t, 390, 844);
    await page.evaluate(() => {
        statsLoaded = true;
        document.getElementById('stats-content').style.display = 'block';
        document.getElementById('stats-loading').style.display = 'none';
        localStorage.setItem('graduateSimulator_playerRecords', JSON.stringify({
            endings: { normal: ['true_nobel_start'], reversed: [] }, achievements: { normal: [], reversed: [] }
        }));
        toggleStartSection('stats');
        renderModeStats('merged', { totalGames: 80000, endings: { true_nobel_start: 5, true_life: 2, excellent_master: 650 } },
            document.getElementById('normal-ending-stats'), document.getElementById('normal-achievement-stats'), 12000);
    });
    const list = page.locator('#normal-ending-stats');
    assert.equal(await list.locator('.ending-tag').count(), 19);
    assert.equal(await page.locator('#normal-achievement-stats .stats-tag').count(), 70);
    assert.equal(await list.locator('.completed button strong').innerText(), '<0.1%');
    assert.equal(await list.locator('button').filter({ hasText: '优秀硕士' }).locator('strong').innerText(), '0.8%');
    assert.equal(await list.locator('button').filter({ hasText: '局' }).count(), 0);
    for (const width of [320, 390, 1440]) {
        await page.setViewportSize({ width, height: 844 });
        const clipped = await page.locator('.record-list .stats-tag').evaluateAll(tags =>
            tags.filter(el => el.scrollWidth > el.clientWidth + 1 || el.querySelector('.record-name').offsetHeight > 25)
                .map(el => el.textContent));
        assert.deepEqual(clipped, [], String(width));
    }
    await list.locator('button').filter({ hasText: '真·感受生活' }).click();
    assert.match(await page.locator('#modal-content').innerText(), /12项成就/);
});

test('monthly actions stay in workflow order with four utility dividers and a single season icon', async t => {
    const page = await inGame(t, 1440, 900);
    const seasons = await page.evaluate(() => {
        Object.assign(gameState, { actionLimit: 2, workCount: 17, hasSeniorHelpSkill: true, seniorHelpUses: 3 });
        gameState.buffs.permanent = [{ type: 'idea_bonus', value: 2, permanent: true }];
        gameState.buffs.temporary = [{ type: 'exp_overheat' }, { type: 'write_times', value: 1 }];
        return [1, 4, 7, 10].map(month => {
            gameState.month = month;
            updateBuffs();
            updateActionButtons();
            const tags = document.querySelectorAll('#buff-list .buff-tag');
            const tag = document.querySelector('#buff-list .season-buff');
            const season = getCurrentSeason();
            return [tag.dataset.season, tag.querySelector('.buff-icon').textContent, tag.querySelectorAll('i').length,
                tag.textContent.split(season.icon).length - 1,
                tags.length >= 5 && [...tags].every(item => item.querySelectorAll('.buff-icon').length === 1)];
        });
    });
    assert.deepEqual(seasons, [
        ['autumn', '🍂', 0, 1, true], ['winter', '❄️', 0, 1, true],
        ['spring', '🌸', 0, 1, true], ['summer', '☀️', 0, 1, true]
    ]);
    for (const width of [1440, 1024, 769, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const result = await page.evaluate(() => {
            const actions = [...document.querySelectorAll('.action-grid button')];
            const utility = [...document.querySelectorAll('.utility-buttons .utility-btn')];
            const fits = el => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1;
            return {
                ids: actions.map(el => el.id),
                rows: actions.map(el => el.offsetTop === actions[0].offsetTop ? 1 : 2),
                threeBelow: actions.slice(3).every(el => el.offsetTop === actions[3].offsetTop && el.offsetTop > actions[0].offsetTop),
                separators: utility.filter(el => getComputedStyle(el, '::before').width === '1px').length,
                clipped: [...actions, ...utility, ...document.querySelectorAll('.action-cost,.action-top,.buff-tag')].filter(el => !fits(el)).map(el => el.innerText),
                inset: getComputedStyle(document.querySelector('#attributes-panel .progress-fill')).boxShadow.includes('inset')
            };
        });
        assert.deepEqual(result, {
            ids: ['btn-idea', 'btn-experiment', 'btn-write', 'btn-read', 'btn-work', 'btn-next'],
            rows: [1, 1, 1, 2, 2, 2], threeBelow: true, separators: 4, clipped: [], inset: true
        }, String(width));
    }
});

test('papers and relationships use the same flat rows without sweep, hover lift or flying numbers', async t => {
    const page = await inGame(t, 1440, 900);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.evaluate(() => {
        Object.assign(gameState, { paperSlots: 2, research: 7, relationshipSlotsUnlocked: 2 });
        createNewPaper(0);
        createNewPaper(1);
        Object.assign(gameState.papers[0], { ideaScore: 2, expScore: 10, writeScore: 8 });
        gameState.relationships.push(createRelationshipPerson('junior'));
        renderPaperSlots();
        renderRelationshipPanel();
    });
    for (const width of [1440, 1121, 1024, 951, 769, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const pair = await page.evaluate(() => ['#workstation-panel', '#relationship-panel'].map((id, i) => {
            const panel = document.querySelector(id);
            const rows = panel.querySelectorAll(i ? '.relationship-slot.filled' : '.paper-slot.active');
            const css = getComputedStyle(rows[1]);
            const title = getComputedStyle(panel.querySelector(i ? '.person-summary > span' : '.paper-title'));
            const style = getComputedStyle(panel);
            return {
                panel: [style.paddingInlineStart, style.borderRadius, style.backgroundColor, panel.querySelector('.panel-title').offsetHeight],
                title: [title.fontSize, title.color, title.fontWeight],
                row: [css.paddingInlineStart, css.paddingInlineEnd, css.borderLeftWidth, css.borderTopWidth, css.borderRadius],
                fits: [...rows].every(el => el.scrollWidth <= el.clientWidth + 1)
            };
        }));
        assert.deepEqual(pair[0], pair[1], String(width));
        assert.deepEqual(pair[0].row, ['0px', '0px', '0px', '1px', '0px']);
        assert.ok(pair[0].fits);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    for (const selector of ['.paper-slot.active', '.relationship-slot.filled']) {
        const row = page.locator(selector).first();
        await row.hover();
        assert.deepEqual(await row.evaluate(el => {
            const css = getComputedStyle(el);
            return [css.transform, css.animationName, getComputedStyle(el, '::before').animationName,
                getComputedStyle(el, '::after').animationName];
        }), ['none', 'none', 'none', 'none']);
    }
    assert.deepEqual(await page.evaluate(() => {
        const id = gameState.relationships[0].id;
        animateTaskProgress(id, 5);
        animateRelationProgress(id, -2);
        const task = document.getElementById('task-value-' + id);
        const relation = document.getElementById('relation-value-' + id);
        const button = document.querySelector('.person-summary');
        UIEffects.createRipple({ currentTarget: button, clientX: 0, clientY: 0 });
        return [task.dataset.change, relation.dataset.change,
            getComputedStyle(task).animationName, getComputedStyle(relation).animationName,
            document.querySelectorAll('.relationship-slot .ripple-effect,.relation-floating-change').length];
    }), ['gain', 'loss', 'none', 'none', 0]);
    await page.locator('.relationship-slot [data-change]').first().waitFor({ state: 'detached' });
});

test('advisor bonuses, mixed logs and cooperation choices keep signed costs and gains distinct', async t => {
    const page = await startPage(t, 390, 844);
    await page.evaluate(() => {
        window.generateAdvisorOptions = () => ['level5', 'level4', 'level3', 'level2', 'level1'].map(type => ({
            ...generateAdvisorOfType(type), university: { ...UNIVERSITY_TYPES.science, type: 'science' }
        }));
    });
    await page.locator('.normal-rune[data-char=genius]').tap();
    await page.locator('#start-btn').tap();
    const cards = page.locator('.advisor-option');
    await cards.first().waitFor();
    assert.equal(await cards.evaluateAll(els => new Set(els.map(el =>
        getComputedStyle(el.querySelector('.advisor-rank')).color)).size), 5);
    assert.deepEqual(await cards.first().locator('.log-gain').allTextContents(), ['科研能力+1', '科研上限+1']);
    assert.equal(await cards.first().locator('.log-cost').innerText(), '社交能力-1');
    await cards.first().tap();
    const log = page.locator('#log-content .log-entry').filter({ hasText: '选择导师' });
    assert.equal(await log.locator('.log-cost').innerText(), '社交能力-1');
    assert.deepEqual(await log.locator('.log-gain').allTextContents(), ['科研能力+1', '科研上限+1']);
    await page.evaluate(() => {
        gameState.social = 5;
        gameState.san = 15;
        showRandomEvent10();
    });
    const choices = page.locator('#modal.choice-list #modal-buttons button');
    assert.equal(await choices.evaluateAll(els => new Set(els.map(el => getComputedStyle(el).color)).size), 4);
    const cooperate = choices.last();
    assert.equal(await cooperate.locator('.log-cost').innerText(), 'SAN-2');
    assert.deepEqual(await cooperate.locator('.log-gain').allTextContents(), ['想+1', '写+1']);
    await cooperate.tap();
    assert.deepEqual(await page.evaluate(() => [gameState.san, ...gameState.buffs.temporary.slice(-2).map(b => b.type)]),
        [13, 'idea_times', 'write_times']);
    await page.evaluate(() => { gameState.social = 6; showRandomEvent10(); });
    assert.match(await cooperate.innerText(), /社交≥6/);
    assert.equal(await cooperate.locator('.log-cost').count(), 0);
});
