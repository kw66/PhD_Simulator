const {test,after} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

let browser;
const errors = [];
async function start(t) {
    browser ??= await chromium.launch({headless: true});
    const page = await browser.newPage({viewport: {width: 390, height: 844}});
    t.after(() => page.close());
    const url = process.env.V1_TEST_URL || 'http://127.0.0.1:4320/';
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', r => r.request().url().startsWith(url) ? r.continue() : r.abort());
    await page.goto(url);
    await page.locator('[onclick*="selectCharacterFromRune(\'normal\', false)"]').click();
    await page.locator('#start-btn').click();
    await page.locator('.advisor-option').first().click();
    await page.evaluate(() => {
        // Three distinct save paths. Return detached objects, like a full reload.
        window.testSaves = () => {
            saveGame(0);
            closeModal();
            autoSave();
            const history = getAutoSaves().find(s => s.saveKey === gameState.year + '-' + gameState.month);
            if (!history) throw Error('Historical save missing');
            return [getSaves()[0], getLatestSave(), history];
        };
        window.testChoice = (show, n) => {
            show();
            document.querySelectorAll('#modal-buttons button')[n].click();
        };
    });
    return page;
}
after(async () => { await browser?.close(); assert.deepEqual(errors, []); });

test('degree-specific monthly penalties survive all save paths and recover from old curse levels', async t => {
    const page = await start(t);
    const runs = await page.evaluate(() => {
        const initial = structuredClone(gameState);
        const runs = [];
        for (const levels of [1, 3]) {
            gameState = structuredClone(initial);
            Object.assign(gameState, {san: 12, gold: 15, month: 7, totalMonths: 6});
            difficultySettings = {selectedCurses: {spending_trap: levels, mental_drain: levels}, totalPoints: 3, selectedBlessings: {}};
            applyDifficultyEffects();
            const saves = testSaves();
            const old = structuredClone(saves[0]);
            for (const field of ['monthlySanDrainMaster','monthlySanDrainPhd','monthlyExpenseMaster','monthlyExpensePhd']) delete old[field];
            old.monthlySanDrain = old.monthlyExpenseBonus = 0;
            // Home settings must never determine rates on a resumed run.
            difficultySettings = {selectedCurses: {mental_drain: 2}, totalPoints: 4, selectedBlessings: {}};
            for (const [i, s] of [...saves, old].entries()) {
                loadGameFromSave(s, i === 0 ? 0 : null);
                const before = [gameState.san, gameState.gold, gameState.difficultyPoints];
                applyMonthlyCurseEffects();
                const master = [gameState.san, gameState.gold];
                gameState.degree = 'phd';
                loadGameFromSave(JSON.parse(JSON.stringify(createSaveData())));
                applyMonthlyCurseEffects();
                runs.push({levels, i, before, master, phd: [gameState.san, gameState.gold]});
            }
        }
        const plain = { ...testSaves()[0], activeCurses: {} };
        for (const k of Object.keys(plain)) if (k.startsWith('monthlySanDrain') || k.startsWith('monthlyExpense')) delete plain[k];
        loadGameFromSave(plain);
        const start = [gameState.san, gameState.gold];
        applyMonthlyCurseEffects();
        return {runs, start, end: [gameState.san, gameState.gold]};
    });
    assert.deepEqual(runs.start, runs.end);
    for (const {levels:n, i, before, master, phd} of runs.runs) {
        assert.deepEqual(before, [12, 15, 3]);
        assert.deepEqual(master, [12-n, 15-n*.5], 'master save '+i);
        assert.deepEqual(phd, [12-3*n, 15-2.5*n], 'phd save '+i);
    }
});

test('11 multi-event achievements retain partial progress across manual, latest and history saves', async t => {
    const page = await start(t);
    const checks = await page.evaluate(() => {
        const base = structuredClone(gameState);
        const cases = [
            ['sickly',showRandomEvent3,2], ['loveLife',showRandomEvent3,2],
            ['projectKing',showRandomEvent4,0], ['pokerGod',showRandomEvent7,1],
            ['ktvKing',showRandomEvent7,2], ['terraria300',showRandomEvent15,0],
            ['magicTowerMaster',showRandomEvent15,1], ['thankYouPlaying',showRandomEvent15,2],
            ['topStudent',triggerScholarshipEvent,0], ['loveMyTeacher',triggerTeachersDayEvent,2],
            ['learnToSayNo']
        ];
        return cases.map(([key, show, n]) => {
            gameState = structuredClone(base);
            const run = i => {
                Object.assign(gameState, {year:i+2, month:7, degree:'phd', maxYears:5, totalMonths:(i+1)*12+6,
                    san:18, gold:24, favor:10, totalScore:10});
                const rng = Math.random;
                try {
                    if (key === 'pokerGod') Math.random = () => .77;
                    if (key === 'learnToSayNo') testChoice([showRandomEvent1,showRandomEvent2,showRandomEvent4][i], i === 2 ? 2 : 0);
                    else testChoice(show,n);
                } finally { Math.random = rng; }
            };
            const earned = () => !!gameState.achievementConditions?.[key];
            run(0); run(1);
            const saves = testSaves(), states = [earned()];
            run(2); states.push(earned());
            const completed = JSON.parse(JSON.stringify(createSaveData()));
            saves.forEach((s,i) => {
                loadGameFromSave(s,i === 0 ? 0 : null);
                states.push(earned());
                run(2); states.push(earned());
            });
            loadGameFromSave(completed);
            states.push(earned());
            return [key, states];
        });
    });
    for (const [name, states] of checks) {
        // Two events / three events, then before and after each resume, then a completed save.
        assert.deepEqual(states, [false,true, false,true, false,true, false,true, true], name);
    }
});

test('awakened teacher child resumes the next bonus, and a stolen idea is counted only on the low social branch', async t => {
    const page = await start(t);
    const stats = await page.evaluate(() => {
        Object.assign(gameState, {character:'teacher-child', isReversed:true, reversedAwakened:true, favor:1,
            research:5, social:5, degree:'phd', maxYears:5, year:4, month:7, totalMonths:42});
        testChoice(showRandomEvent10, 0);
        changeFavor(-1);
        testChoice(showRandomEvent10, 0);
        const read = () => [gameState.research,gameState.social,gameState.rebelCycleCount,gameState.ideaStolenCount];
        const first = read(), saves = testSaves();
        return [first, ...saves.map(s => {
            loadGameFromSave(s);
            changeStats({favor:-4});
            return [...read(), generateSlide4_Lowlights().includes('idea被偷 1次')];
        })];
    });
    assert.deepEqual(stats[0], [5,6,1,1]);
    for (const row of stats.slice(1)) assert.deepEqual(row, [6,6,2,1,true]);
});

test('citation milestones keep their first month, survive legacy spelling and appear once after reload', async t => {
    const page = await start(t);
    const summary = await page.evaluate(() => {
        Object.assign(gameState, {year:2, month:5, totalMonths:16, totalCitations:99,
            publishedPapers:[{title:'A',grade:'A',score:75,effectiveScore:75,citations:99,
                monthsSincePublish:2,citationMultiplier:5,pendingCitationFraction:0,promotions:{}}]});
        updateCitations();
        Object.assign(gameState,{month:6,totalMonths:17,totalCitations:999});
        updateCitations();
        const now = JSON.parse(JSON.stringify(createSaveData()));
        const old = structuredClone(now);
        delete old.citation100Month;
        delete old.citation1000Month;
        old.careerMilestones.push({...old.careerMilestones[0], type:'citations_100', month:18});
        old.careerMilestones[1].type = 'citations_1000';
        return [now,old].map(save => {
            loadGameFromSave(save);
            gameState.month++; gameState.totalMonths++;
            updateCitations();
            const list = getHighlightMilestones().map(m => [m.type,m.month]);
            return [gameState.citation100Month,gameState.citation1000Month,list,gameState.careerMilestones.length];
        });
    });
    for (const value of summary) assert.deepEqual(value,[16,17,[['citation_100',16],['citation_1000',17]],2]);
});

test('active SAN explanations show spring savings and summer costs with the same signs as spending', async t => {
    const page = await start(t);
    const cases = await page.evaluate(() => [[7,false,false],[10,false,false],[10,true,false],[7,false,true]].map(([month,hasParasol,isReversed]) => {
        Object.assign(gameState,{san:10,month,hasParasol,isReversed,character:'normal',reversedAwakened:false});
        const {actualCost,explanation}=getSanCostExplanation(3);
        changeSan(-3);
        return [actualCost,10-gameState.san,explanation];
    }));
    assert.deepEqual(cases.map(x=>x.slice(0,2)),[[2,2],[4,4],[3,3],[5,5]]);
    assert.match(cases[0][2], /-1.*春季/);
    assert.match(cases[1][2], /\+1.*夏季/);
    assert.doesNotMatch(cases[2][2], /夏/);
    assert.match(cases[3][2], /×2.*-1.*春季/);
});
