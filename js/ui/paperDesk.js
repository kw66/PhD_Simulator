// Short-lived presentation data only. No timers or receipts are serialized with a run.
const paperDesk = (() => {
    const actions = {
        idea: ['想idea', 'lightbulb', 'idea'],
        experiment: ['做实验', 'vial', 'exp'],
        write: ['写论文', 'pen-fancy', 'write'],
        read: ['看论文', 'book-open'],
        work: ['打工', 'briefcase']
    };
    const scores = ['idea', '实验', '写作'];
    const deltas = new WeakMap();
    let readTimer;
    let flashingRead = null;

    const sign = value => value > 0 ? '+' + value : String(value);
    const actionStamp = () => ({ run: gameState, month: gameState.totalMonths, used: gameState.actionCount });
    const current = event => event && event.run === gameState && event.month === gameState.totalMonths
        && event.used === gameState.actionCount;
    const say = text => { document.getElementById('action-announcement').textContent = text; };

    // The number on the receiving button is the pending flat modifier. Permanent
    // bonuses, multipliers, exhaustion and help skills have separate rules.
    function pendingBonus(type) {
        return gameState.buffs.temporary.reduce((n, buff) =>
            buff.type === type + '_bonus' && !buff.multiply ? n + buff.value : n, 0);
    }
    function renderButton(key, cost, exhausted) {
        const button = document.getElementById('btn-' + key);
        const [name, icon, type] = actions[key];
        const gain = type ? pendingBonus(type) : 0;
        const reason = type ? getResearchActionReason(key, undefined, true, -cost.san)
            : exhausted ? '行动用完' : gameState.san < -cost.san ? '需' + (-cost.san) + ' SAN' : '';
        const justRead = key === 'read' && current(flashingRead);
        const extra = gain ? '下次' + sign(gain) + '分' : '';
        button.disabled = Boolean(reason);
        button.classList.toggle('has-prerequisite', Boolean(type && reason && !exhausted));
        button.classList.toggle('has-next-gain', Boolean(gain));
        button.classList.toggle('read-confirmed', Boolean(justRead));
        const limit = gameState.actionLimit || 1;
        const remaining = limit > 1 ? Math.max(0, limit - gameState.actionCount) + '/' + limit : '';
        button.setAttribute('aria-label', [name, extra, remaining && '剩余行动' + remaining, reason || '消耗' + Math.abs(cost.san) + ' SAN',
            cost.gold ? '金币' + sign(cost.gold) : ''].filter(Boolean).join('，'));
        const glyph = gain ? `<b class="next-score${gain < 0 ? ' is-loss' : ''}">${sign(gain)}<span>分</span></b>`
            : `<svg class="control-icon" aria-hidden="true"><use href="#icon-${icon}"/></svg>`;
        const subline = justRead ? '第 ' + gameState.readCount + ' 次' : reason || formatCost(cost) || '免 SAN';
        button.innerHTML = `<div class="action-top">${justRead ? '<span>✓ 已读</span>' : glyph + '<span>' + name + (remaining ? ' <small class="remaining-actions">(' + remaining + ')</small>' : '') + '</span>'}</div>
            <span class="action-cost">${subline}</span>`;
    }
    function render() {
        const exhausted = (gameState.actionCount || 0) >= (gameState.actionLimit || 1);
        const costs = getActionCosts();
        for (const key of Object.keys(actions)) renderButton(key, costs[key], exhausted);
    }
    function created(slot) {
        const paper = gameState.papers[slot];
        say('槽' + (slot + 1) + '已新建 ' + paper.title + '，未消耗行动');
    }
    function read(gain, growth) {
        flashingRead = actionStamp();
        clearTimeout(readTimer);
        readTimer = setTimeout(() => {
            const restore = current(flashingRead);
            flashingRead = null;
            if (restore) renderButton('read', getActionCosts().read, gameState.actionCount >= gameState.actionLimit);
        }, 1100);
        say(['第' + gameState.readCount + '次看论文', '获得想idea加成' + sign(gain), growth].filter(Boolean).join('，'));
    }
    function score(slot, index, oldScore, steps) {
        flashingRead = null;
        const paper = gameState.papers[slot];
        const label = scores[index];
        const trace = [oldScore, ...steps.map(step => step.result)];
        const change = trace[trace.length - 1] - oldScore;
        const count = steps.filter(step => step.wasGuaranteed).length;
        const caption = `槽 ${slot + 1} · ${label} ${oldScore} → ${trace[trace.length - 1]}`;
        const changes = [0, 0, 0];
        changes[index] = change;
        deltas.set(paper, { month:gameState.totalMonths, changes, reason:'本次' });
        say(caption + '，变化' + sign(change) + '分，保底' + count + '次');
        if (steps.length === 1) return '，' + label + '分 ' + trace.join(' → ') + (count ? '（保底）' : '');
        return `，${label}分 ${trace.join(' → ')}（实际${sign(change)}分${count ? '，保底 ' + count + ' 次' : ''}）`;
    }
    function afterDecay(paper, previousIdea, previousExp) {
        const changes = [paper.ideaScore - previousIdea, paper.expScore - previousExp, 0];
        if (changes.some(Boolean)) deltas.set(paper, { month:gameState.totalMonths, changes, reason:'跨月衰减' });
    }
    function decorate(container) {
        for (const card of container.querySelectorAll('[data-desk-slot]')) {
            const paper = gameState.papers[Number(card.dataset.deskSlot)];
            const delta = deltas.get(paper);
            if (!delta || delta.month !== gameState.totalMonths) continue;
            const labels = card.querySelectorAll('.step-label');
            delta.changes.forEach((diff, i) => {
                if (!diff) return;
                const badge = document.createElement('span');
                badge.className = 'score-shift' + (diff < 0 ? ' is-loss' : '');
                badge.textContent = sign(diff);
                badge.setAttribute('aria-label', delta.reason + sign(diff));
                labels[i].append(badge);
                if (!delta.seen) labels[i].classList.add('score-flash');
            });
            if (!delta.seen && delta.changes.some(Boolean)) labels[3].classList.add('score-flash');
            delta.seen = true;
        }
    }
    return { render, created, read, score, afterDecay, decorate };
})();
