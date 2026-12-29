        // ==================== 模式切换 ====================
		function switchMode(reversed) {
			isReversedMode = reversed;
			isTrueNormalMode = false;
			selectedCharacter = null;
			renderCharacterGrid();
		}

		function init() {
			// 初始化折叠状态
			initCollapseStates();
			initStartSectionStates();
			initConstellation();
			if (typeof initWheelScrollFix === 'function') {
				initWheelScrollFix();
			}

			renderCharacterGrid();

			initStats();

			// ★★★ 新增：独立加载角色数据（与全球统计区解耦）★★★
			// 并行加载：角色全球记录 + 全球统计（用于难度计算）
			const loadCharacterRecords = typeof getGlobalCharacterRecords === 'function'
				? getGlobalCharacterRecords()
				: Promise.resolve(null);

			const loadGlobalStatsForDifficulty = typeof getGlobalStats === 'function'
				? getGlobalStats()
				: Promise.resolve(null);

			Promise.all([loadCharacterRecords, loadGlobalStatsForDifficulty])
				.then(([records, stats]) => {
					let needRerender = false;

					if (records) {
						console.log('✅ 角色全球记录已加载');
						needRerender = true;
					}

					if (stats && typeof calculateCharacterDifficulty === 'function') {
						characterDifficultyData = calculateCharacterDifficulty(stats);
						console.log('✅ 角色难度数据已计算');
						needRerender = true;
					}

					if (needRerender) {
						renderCharacterGrid();
					}
				})
				.catch(e => {
					console.warn('加载角色数据失败:', e);
				});

			// 启动在线追踪（在 online.js 加载后调用）
			if (typeof startOnlineTracking === 'function') {
				startOnlineTracking();
			}

			// 加载今日统计和在线人数
			if (typeof updateAllStatsDisplay === 'function') {
				updateAllStatsDisplay();
			}

			// ★★★ 新增：加载首页顶部总数统计（不等待懒加载）★★★
			if (typeof updateHeaderTotalStats === 'function') {
				updateHeaderTotalStats();
			}

			setTimeout(() => {
				const messageSection = document.getElementById('message-section');
				if (messageSection) {
					messageSection.style.display = 'block';
					if (typeof initMessageBoard === 'function') {
						initMessageBoard();
					}
				}
			}, 500);

			// 应用保存的开始页面折叠状态
			applyStartSectionStates();
		}

		const STAR_PAIRS = [
			// 正位位置、角色、正位简称、逆位简称。逆位在同一行的镜像位置。
			[0, 'normal', '大多数', '怠惰'],
			[1, 'genius', '院士', '愚钝'],
			[4, 'social', '社交', '嫉妒'],
			[8, 'rich', '富豪', '贪求'],
			[12, 'teacher-child', '子女', '玩世'],
			[13, 'chosen', '天选', '空想']
		];

		function initConstellation() {
			const board = document.querySelector('.constellation-grid-4x4');
			const slots = [];
			for (const [left, id, front, back] of STAR_PAIRS) {
				const role = characters.find(c => c.id === id);
				const right = left + 3 - 2 * (left % 4);
				slots[left] = { id, icon: role.icon, name: front, reversed: false };
				slots[right] = { id, icon: role.reversed.icon, name: back, reversed: true };
			}

			// 按屏幕顺序建立按钮，中心占用中间四格，之后只更新状态。
			const core = board.querySelector('.center-core-overlay');
			slots.forEach(({ id, icon, name, reversed }, position) => {
				const button = document.createElement('button');
				button.type = 'button';
				button.className = 'constellation-rune gem-rune ' + (reversed ? 'reversed-rune' : 'normal-rune');
				button.dataset.char = id;
				button.dataset.reversed = String(reversed);
				button.dataset.position = String(position);
				button.style.gridArea = `${Math.floor(position / 4) + 1} / ${position % 4 + 1}`;
				button.innerHTML = `
					<span class="rune-icon" aria-hidden="true">${icon}</span>
					<span class="rune-label">${name}</span>
					<span class="rune-pair" aria-hidden="true"></span>
					<span class="rune-check" aria-hidden="true">✓</span>
					<span class="rune-star" aria-hidden="true">✦</span>`;
				button.addEventListener('click', () => selectCharacterFromRune(id, reversed));
				board.insertBefore(button, core);
			});
			core.addEventListener('click', toggleTrueNormalMode);
			document.getElementById('start-btn').addEventListener('click', startGame);
			document.getElementById('role-more').addEventListener('click', () => {
				setRoleDetails(!document.getElementById('role-details').classList.contains('expanded'), true);
			});
			document.getElementById('role-close').addEventListener('click', () => setRoleDetails(false, true));
			document.addEventListener('visibilitychange', playPendingUnlock);
			function finishReveal(event) {
				if (event.animationName === 'star-unveil') board.classList.remove('unveiling');
			}
			board.addEventListener('animationend', finishReveal);
			board.addEventListener('animationcancel', finishReveal);
		}

		let roleScrollTop = 0;
		function setRoleDetails(open, scroll = false) {
			const button = document.getElementById('role-more');
			const details = document.getElementById('role-details');
			if (open) roleScrollTop = window.scrollY;
			button.setAttribute('aria-expanded', String(open));
			details.classList.toggle('expanded', open);
			if (!scroll) {
				// 在短页面底部，详情变高时也保留星盘在视口内的位置。
				if (open && window.scrollY !== roleScrollTop) window.scrollTo({ top: roleScrollTop, behavior: "instant" });
				return;
			}
			// 仅显式要求查看详情时滚动。选角、异步读回战绩不改变滚动位置。
			const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
			if (open) {
				details.scrollIntoView({ block: 'nearest', behavior });
			} else {
				button.focus({ preventScroll: true });
				window.scrollTo({ top: roleScrollTop, behavior });
			}
		}

		function updateRoleSide(reversed) {
			isReversedMode = reversed;
			document.querySelectorAll('#game-intro [data-intro]').forEach(paragraph => {
				paragraph.hidden = paragraph.dataset.intro !== (reversed ? 'reversed' : 'normal');
			});
		}

		function selectCharacterFromRune(charId, isReversedSide) {
			updateRoleSide(isReversedSide);
			selectCharacter(charId);
		}

		function updateRuneSelection() {
			const center = document.querySelector('.center-core-overlay');
			if (!center.hasAttribute('aria-haspopup')) center.setAttribute('aria-pressed', String(isTrueNormalMode));
			center.querySelector('.center-core').classList.toggle('active', isTrueNormalMode);
			document.querySelectorAll('.constellation-rune').forEach(rune => {
				const sameRole = !isTrueNormalMode && rune.dataset.char === selectedCharacter?.id;
				const selected = sameRole && rune.dataset.reversed === String(isReversedMode);
				rune.classList.toggle('selected', selected);
				rune.classList.toggle('counterpart', sameRole && !selected);
				rune.setAttribute('aria-pressed', String(selected));
			});
			document.getElementById('start-btn').disabled = !selectedCharacter;
			document.getElementById('role-more').disabled = !selectedCharacter;
		}

		function updateStarProgress() {
			const progress = getTrueNormalUnlockProgress();
			document.querySelectorAll('.constellation-rune').forEach(button => {
				const side = button.dataset.reversed === 'true';
				const record = progress.details.find(item => item.id === button.dataset.char);
				const cleared = side ? record.reversedUnlocked : record.normalUnlocked;
				button.classList.toggle('unlocked', cleared);
				button.setAttribute('aria-label', (side ? '逆位' : '正位') + button.querySelector('.rune-label').textContent +
					(cleared ? '，已博士毕业' : ''));
			});
			const center = document.querySelector('.center-core-overlay');
			const core = center.querySelector('.center-core');
			const count = `${progress.unlocked}/${progress.total}`;
			core.classList.toggle('locked', !progress.isComplete);
			core.classList.toggle('unlocked', progress.isComplete);
			center.querySelector('.center-icon').innerHTML = progress.isComplete ? '<span class="gold-icon">👤</span>' : '🔒';
			center.querySelector('.center-text').textContent = progress.isComplete ? '真·大多数' : count;
			center.querySelector('.center-caption').hidden = progress.isComplete;
			center.setAttribute('aria-label', progress.isComplete ? '真·大多数' : `星盘中心，博士毕业 ${count}，查看解锁条件`);
			if (progress.isComplete) {
				center.removeAttribute('aria-haspopup');
			} else {
				center.setAttribute('aria-haspopup', 'dialog');
				center.removeAttribute('aria-pressed');
			}

			const hint = progress.isComplete ? '真·大多数已解锁' :
				progress.unlocked ? `✦ 博士毕业 ${count}` : '外圈 12 个位置均可选';
			const note = document.getElementById('constellation-note');
			if (note.textContent !== hint) note.textContent = hint;
			document.getElementById('star-guide-count').textContent = `博士毕业　${count}`;
			if (progress.isComplete) playPendingUnlock();
			else isTrueNormalMode = false;
		}

		// 结局页与选角页分开。只有刚达成 12/12 的玩家，回到可见星盘后才播放一次。
		function playPendingUnlock() {
			const board = document.querySelector('.constellation-grid-4x4');
			if (document.hidden || !board?.getClientRects().length || !board.querySelector('.center-core.unlocked')) return;
			try {
				if (!localStorage.getItem(PENDING_STAR_REVEAL_KEY)) return;
				localStorage.removeItem(PENDING_STAR_REVEAL_KEY);
			} catch {
				return;
			}
			if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
			board.classList.add('unveiling');
		}

		// 更新右侧角色预览面板
		function updateCharacterPreview(charId, isReversedSide, animate = true) {
			const previewContainer = document.getElementById('selected-char-preview');
			const char = characters.find(c => c.id === charId);
			if (!char) return;

			const trueNormalUnlocked = isTrueNormalUnlocked();
			const isTrueNormalAvailable = charId === 'normal' && !isReversedSide && trueNormalUnlocked && isTrueNormalMode;

			let displayIcon, displayName, displayDesc, displayBonus, displayAwaken;
			let statsCharId = charId;
			let statsIsReversed = isReversedSide;

			if (isTrueNormalAvailable) {
				displayIcon = '<span class="gold-icon">👤</span>';
				displayName = '真·大多数';
				displayDesc = '经历过所有角色的洗礼，回归本真';
				displayBonus = '无特殊能力，一切靠自己';
				displayAwaken = { icon: '✨', name: '往昔荣光', desc: '成就币翻倍' };
				statsCharId = 'true-normal';
				statsIsReversed = false;
			} else if (isReversedSide && char.reversed) {
				displayIcon = char.reversed.icon;
				displayName = char.reversed.name;
				displayDesc = char.reversed.desc;
				displayBonus = char.reversed.bonus;
				displayAwaken = {
					icon: char.reversed.awakenIcon,
					name: char.reversed.awakenName,
					desc: char.reversed.awakenDesc
				};
			} else {
				displayIcon = char.icon;
				displayName = char.name;
				displayDesc = char.desc;
				displayBonus = char.bonus;
				displayAwaken = {
					icon: char.awakenIcon,
					name: char.awakenName,
					desc: char.awakenDesc
				};
			}

			// 获取难度数据
			const diffKey = `${statsCharId}_${statsIsReversed ? 'reversed' : 'normal'}`;
			const diffData = characterDifficultyData[diffKey] || { stars: null, rate: null, total: 0 };

			// 获取本地最高记录
			const localRecord = getCharacterLocalRecord(statsCharId, statsIsReversed);
			const hasLocalRecord = localRecord.maxScore > 0;

			// 获取全球记录
			const mode = statsIsReversed ? 'reversed' : 'normal';
			const globalRecord = globalCharacterRecords?.[mode]?.[statsCharId] || {
				today: { maxScore: 0, maxCitations: 0, maxAchievements: 0, maxDifficulty: 0 },
				history: { maxScore: 0, maxCitations: 0, maxAchievements: 0, maxDifficulty: 0 }
			};
			const hasGlobalRecord = globalRecord.history.maxScore > 0;

			// 难度显示
			const stars = isTrueNormalAvailable ? 12 : diffData.stars;
			const starsHtml = renderDifficultyStars(stars);
			const badgeHtml = stars == null ? '' : getDifficultyBadge(stars);
			const rateText = diffData.rate != null ? `${(diffData.rate * 100).toFixed(1)}%` : '—';
			const totalGames = diffData.total || 0;

			const modeTag = isReversedSide
				? '<span class="mode-tag reversed">🌑 逆位</span>'
				: '<span class="mode-tag normal">☀️ 正位</span>';

			setRoleGlance(displayName, modeTag, displayDesc, displayBonus,
				isTrueNormalAvailable ? 'gold' : isReversedSide ? 'reversed' : 'normal');

			const bonusClass = isReversedSide ? 'reversed-bonus' : 'normal-bonus';
			const awakenClass = isReversedSide ? 'reversed-awaken' : 'normal-awaken';


			// 判断卡牌类型，添加对应的class
			let cardClass = 'preview-card';

			// 如果是真大多数，添加金色卡牌class
			if (isTrueNormalAvailable) {
				cardClass += ' gold-card';
			}
			// 如果是逆位角色（非真大多数），添加逆位卡牌class
			else if (isReversedSide) {
				cardClass += ' reversed-card';
			}

			// ★★★ 生成隐藏觉醒HTML（仅正位角色且非真大多数时显示）★★★
			let hiddenAwakenHtml = '';
			if (!isReversedSide && !isTrueNormalAvailable && char.hiddenAwakenName) {
				hiddenAwakenHtml = `
					<div class="hidden-awaken">
						<div class="awaken-title">
							<span>⚙️ 隐藏觉醒:</span><span>${char.hiddenAwakenIcon} ${char.hiddenAwakenName}</span>
						</div>
						<div class="awaken-desc">${char.hiddenAwakenDesc}</div>
					</div>
				`;
			}

			// ★★★ 根据卡牌类型选择背面符号和样式 ★★★
			let backSymbol = '🎴';
			let backText = 'DESTINY';
			let backClass = 'card-back normal-back';
			let particleClass = 'normal-particle';
			if (isTrueNormalAvailable) {
				backSymbol = '👑';
				backText = 'LEGEND';
				backClass = 'card-back gold-back';
				particleClass = 'gold-particle';
			} else if (isReversedSide) {
				backSymbol = '🌑';
				backText = 'REVERSED';
				backClass = 'card-back reversed-back';
				particleClass = 'reversed-particle';
			} else {
				backSymbol = '☀️';
				backText = 'UPRIGHT';
				backClass = 'card-back normal-back';
				particleClass = 'normal-particle';
			}

			// ★★★ 生成带翻转动画的卡牌HTML ★★★
			previewContainer.innerHTML = `
				<div class="card-flip-container">
					<!-- 粒子容器 -->
					<div class="card-particles-container" id="card-particles"></div>
					<div class="card-flip-inner${animate ? ' flipping' : ''}">
						<!-- 卡牌背面 -->
						<div class="${backClass}" aria-hidden="true">
							<div class="card-back-pattern"></div>
							<div class="card-back-stars">
								<div class="card-back-star"></div>
								<div class="card-back-star"></div>
								<div class="card-back-star"></div>
								<div class="card-back-star"></div>
								<div class="card-back-star"></div>
								<div class="card-back-star"></div>
							</div>
							<div class="card-back-corner top-left"></div>
							<div class="card-back-corner top-right"></div>
							<div class="card-back-corner bottom-left"></div>
							<div class="card-back-corner bottom-right"></div>
							<div class="card-back-center">
								<div class="card-back-symbol">${backSymbol}</div>
								<div class="card-back-text">${backText}</div>
							</div>
							<div class="card-back-shine"></div>
						</div>
						<!-- 卡牌正面 -->
						<div class="${cardClass}">
							<!-- 1. 角落装饰 -->
							<div class="corner-decoration top-left"></div>
							<div class="corner-decoration top-right"></div>
							<div class="corner-decoration bottom-left"></div>
							<div class="corner-decoration bottom-right"></div>

							<!-- 头部 -->
							<div class="preview-header">
								<span class="preview-icon">${displayIcon}</span>
								<div class="preview-title-row">
									<span class="preview-name">${displayName}</span>
									${modeTag}
								</div>
							<div class="preview-desc">${displayDesc}</div>
						</div>

							<!-- 加成 -->
							<div class="preview-bonus ${bonusClass}">${displayBonus}</div>

							<!-- 觉醒 -->
							<div class="preview-awaken ${awakenClass}">
								<div class="awaken-title">
									<span>⚡ 转博觉醒:</span>
									<span>${displayAwaken.icon} ${displayAwaken.name}</span>
								</div>
								<div class="awaken-desc">${displayAwaken.desc}</div>
							</div>

							<!-- ★★★ 隐藏觉醒 ★★★ -->
							${hiddenAwakenHtml}

							<!-- 记录统计 -->
						<div class="meta-records">
							<table>
									<thead>
										<tr>
											<th></th>
											<th>科研分</th>
											<th>引用</th>
											<th>成就</th>
											<th>难度</th>
										</tr>
									</thead>
									<tbody>
										<tr>
											<td>我的最佳</td>
											<td>${hasLocalRecord ? localRecord.maxScore : '-'}</td>
											<td>${hasLocalRecord ? localRecord.maxCitations : '-'}</td>
											<td>${hasLocalRecord ? localRecord.maxAchievements : '-'}</td>
											<td>${hasLocalRecord && localRecord.maxDifficulty ? localRecord.maxDifficulty : '-'}</td>
										</tr>
										<tr>
											<td>今日全球</td>
											<td>${globalRecord.today.maxScore > 0 ? globalRecord.today.maxScore : '-'}</td>
											<td>${globalRecord.today.maxCitations > 0 ? globalRecord.today.maxCitations : '-'}</td>
											<td>${globalRecord.today.maxAchievements > 0 ? globalRecord.today.maxAchievements : '-'}</td>
											<td>${globalRecord.today.maxDifficulty > 0 ? globalRecord.today.maxDifficulty : '-'}</td>
										</tr>
										<tr>
											<td>历史全球</td>
											<td>${hasGlobalRecord ? globalRecord.history.maxScore : '-'}</td>
											<td>${hasGlobalRecord ? globalRecord.history.maxCitations : '-'}</td>
											<td>${hasGlobalRecord ? globalRecord.history.maxAchievements : '-'}</td>
											<td>${hasGlobalRecord && globalRecord.history.maxDifficulty ? globalRecord.history.maxDifficulty : '-'}</td>
										</tr>
									</tbody>
								</table>
							</div>

							<!-- 难度 -->
						<div class="difficulty-container">
							<div class="difficulty-summary">
								<span class="difficulty-label">${isTrueNormalAvailable ? '固定最高难度' : '难度'}</span>
								${badgeHtml}
								<div class="difficulty-stars">${starsHtml}</div>
							</div>
							<div class="difficulty-rate">
								博士率 <b>${rateText}</b>
								${totalGames > 0 ? `<small>共 ${totalGames} 局</small>` : ''}
							</div>
						</div>
						</div>
					</div>
				</div>
			`;

			if (animate && previewContainer.getClientRects().length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
				const particles = previewContainer.querySelector('#card-particles');
				setTimeout(() => {
					if (particles.isConnected) createCardParticles(particleClass);
				}, 300);
			}
		}

		// ★★★ 生成卡牌粒子效果 ★★★
		function createCardParticles(particleClass) {
			const container = document.getElementById('card-particles');
			if (!container) return;

			const particleCount = 20; // 粒子数量
			const sizes = ['size-small', 'size-medium', 'size-large'];
			const symbols = ['✦', '✧', '◆', '★', '✴'];

			for (let i = 0; i < particleCount; i++) {
				const particle = document.createElement('div');

				// 随机决定是圆形粒子还是星形粒子
				const isStar = Math.random() > 0.6;

				if (isStar) {
					particle.className = `card-particle star-particle ${particleClass} sparkle`;
					particle.textContent = symbols[Math.floor(Math.random() * symbols.length)];
				} else {
					const size = sizes[Math.floor(Math.random() * sizes.length)];
					particle.className = `card-particle ${size} ${particleClass}`;
				}

				// 随机方向和距离
				const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.5;
				const distance = 80 + Math.random() * 100; // 80-180px
				const tx = Math.cos(angle) * distance;
				const ty = Math.sin(angle) * distance;

				particle.style.setProperty('--tx', `${tx}px`);
				particle.style.setProperty('--ty', `${ty}px`);

				// 随机延迟
				particle.style.animationDelay = `${Math.random() * 0.2}s`;

				container.appendChild(particle);
			}

			// 1.5秒后清理粒子
			setTimeout(() => {
				if (container) {
					container.innerHTML = '';
				}
			}, 1500);
		}

		function showEmptyRole() {
			const intro = `<strong>点选角色，查看能力和觉醒</strong>
				<p>选中一面，虚线会标出同一角色的另一面。</p>`;
			document.querySelector('.role-glance').innerHTML = intro +
				'<p>硕士 3 年，转博后从入学起共 5 年。</p>';
			document.getElementById('selected-char-preview').innerHTML = `
				<div class="preview-card-placeholder">
					<div class="first-pair" aria-hidden="true"><span>👤</span> ⇄ <span>😴</span></div>
					${intro}
					<div class="entry-tips">
						<p><b>🎓 毕业</b>　硕士 3 年，转博后从入学起共 5 年。选导师时可以看到毕业要求。</p>
						<p><b>💡 开局</b>　先专注自己的论文，再完成关系网的任务。</p>
						<p><b>⚠️ 注意</b>　SAN、社交、导师好感和金币别掉到负数，0 点还能撑住！</p>
					</div>
				</div>`;
			document.querySelector('.role-glance').removeAttribute('data-tone');
			setRoleDetails(false);
		}

		function renderCharacterGrid() {
			updateRoleSide(isReversedMode);
			migrateGamesPlayedCount();
			document.getElementById('player-stats-start').innerHTML = renderPlayerStatsHTML('default');
			updateStarProgress();
			updateDifficultyButton();
			updateRuneSelection();
			if (!selectedCharacter) {
				showEmptyRole();
			} else {
				// 统计异步到达时保留当前选角、已展开的内容和焦点，不再翻牌。
				updateCharacterPreview(selectedCharacter.id, isReversedMode, false);
			}
		}

		function setRoleGlance(name, side, description, bonus, tone) {
			const glance = document.querySelector('.role-glance');
			if (glance.dataset.tone === tone && glance.querySelector('strong')?.textContent === name) return;
			glance.dataset.tone = tone;
			glance.innerHTML = `
				<div><strong>${name}</strong>${side}</div>
				<p>${description}</p><b>${bonus}</b>`;
		}

		function toggleTrueNormalMode() {
			if (!isTrueNormalUnlocked()) {
				document.getElementById('star-guide').showModal();
				return;
			}
			updateRoleSide(false);
			selectCharacter('normal', true);
		}

		function selectCharacter(id, trueNormal = false) {
			const role = characters.find(c => c.id === id);
			if (!role) return;
			selectedCharacter = role;
			isTrueNormalMode = trueNormal && id === 'normal' && !isReversedMode && isTrueNormalUnlocked();
			updateRuneSelection();
			updateCharacterPreview(id, isReversedMode);
			// 只在主动选角时展开详情。切换角色时不移动星盘，手动收起后不因统计刷新而重开。
			setRoleDetails(true);
		}

		async function startGame() {
			if (!selectedCharacter) return;

			// ★★★ 增加游戏局数计数 ★★★
			incrementGamesPlayed();
			recordGameStart();

			// ★★★ 清空自动存档（开始新游戏时）★★★
			clearAutoSaves();

			gameState = getInitialState();

			resetAchievementShop();
			const achievementCount = getPlayerAchievementCount();
			gameState.achievementCoins = achievementCount;

			if (achievementCount > 0) {
				addLog('成就系统', '获得成就币', `基于历史${achievementCount}个成就，获得${achievementCount}成就币`);
			}
			// ★★★ 修复：真·大多数使用独立的角色ID ★★★
			gameState.isTrueNormal = (selectedCharacter.id === 'normal' && !isReversedMode && isTrueNormalMode);
			gameState.character = gameState.isTrueNormal ? 'true-normal' : selectedCharacter.id;
			gameState.isReversed = isReversedMode;

			// 真·大多数没有初始加成
			if (!gameState.isTrueNormal) {
				const charData = isReversedMode && selectedCharacter.reversed
					? selectedCharacter.reversed
					: selectedCharacter;

				gameState.characterName = charData.name;

				if (charData.stats.research) gameState.research += charData.stats.research;
				if (charData.stats.social) gameState.social += charData.stats.social;
				if (charData.stats.favor) gameState.favor += charData.stats.favor;
				if (charData.stats.gold) {
					gameState.gold += charData.stats.gold;
					clampGold();  // ★★★ 赤贫学子诅咒 ★★★
				}

				if (isReversedMode) {
					initReversedCharacter();
				}
			} else {
				gameState.characterName = '真·大多数';
			}

			shopItems.forEach(item => {
				if (item.once) item.bought = false;
				if (item.monthlyOnce) item.boughtThisMonth = false;
			});

			resetRandomEventPool();

			// ★★★ 应用难度诅咒效果 ★★★
			if (typeof applyDifficultyEffects === 'function') {
				applyDifficultyEffects();
			}
			// ★★★ 应用祝福效果 ★★★
			if (typeof applyBlessingEffects === 'function') {
				applyBlessingEffects();
			}

			if(gameState.publishedPapers.length === 0) {
				gameState.availableRandomEvents = gameState.availableRandomEvents.filter(e => e !== 14);
			}

			// ★★★ 修改：先使用默认值，立即显示游戏界面 ★★★
			gameState.submissionStats = getDefaultSubmissionStats();

			// ★★★ 修复：根据模式设置/清除 reversed-theme class ★★★
			if (isReversedMode) {
				document.body.classList.add('reversed-theme');
			} else {
				document.body.classList.remove('reversed-theme');
			}

			// ★★★ 修改：直接进入游戏，导师选择作为第一个月的固定事件 ★★★
			continueGameStart();
		}

		// ★★★ 修改：进入游戏后触发导师选择事件 ★★★
		function continueGameStart() {
			// ★★★ 先切换界面，不要等待数据加载 ★★★
			document.getElementById('start-screen').classList.add('hidden');
			document.getElementById('game-screen').style.display = 'block';
			document.getElementById('mobile-quick-bar').classList.add('game-active');
			// 不把选角页的滚动位置带进新游戏。
			window.scrollTo({ top: 0, left: 0, behavior: 'instant' });

			// ★★★ 停止开始页面粒子效果，启动游戏季节效果 ★★★
			if (typeof SeasonEffects !== 'undefined') {
				SeasonEffects.stopStartPageParticles();
				SeasonEffects.updateTheme(gameState.month);
			}

			document.getElementById('log-content').innerHTML = '';
			// ★★★ 重置属性追踪状态（避免进度条从0开始动画） ★★★
			if (typeof resetAttributeTracking === 'function') {
				resetAttributeTracking();
			}
			// ★★★ 修改：游戏开始时检查初始解锁状态（科研和社交）★★★
			checkResearchUnlock(true);
			checkSocialUnlock(true);
			// ★★★ 修复：游戏开始时为第一个月生成会议地点，避免地点随机变化 ★★★
			generateMonthlyConferenceLocations();
			updateAllUI();
			renderPaperSlots();
			renderRelationshipPanel();  // ★★★ 新增：渲染人际关系面板 ★★★

			// ★★★ 修改：合并游戏开始日志和难度诅咒/祝福日志 ★★★
			let startLogDetail = `欢迎来到研究生模拟器！你选择了【${gameState.characterName}】`;
			if (gameState.isReversed) {
				startLogDetail += ' 🌑逆位模式';
			}

			// 收集诅咒和祝福名称
			const curseNames = [];
			const blessingNames = [];
			if (typeof CURSES !== 'undefined' && gameState.activeCurses) {
				Object.keys(gameState.activeCurses).forEach(curseId => {
					const count = gameState.activeCurses[curseId];
					if (count > 0 && CURSES[curseId]) {
						const curse = CURSES[curseId];
						curseNames.push(count > 1 ? `${curse.icon}${curse.name}×${count}` : `${curse.icon}${curse.name}`);
					}
				});
			}
			if (typeof BLESSINGS !== 'undefined' && gameState.activeBlessings) {
				Object.keys(gameState.activeBlessings).forEach(blessingId => {
					const count = gameState.activeBlessings[blessingId];
					if (count > 0 && BLESSINGS[blessingId]) {
						const blessing = BLESSINGS[blessingId];
						blessingNames.push(count > 1 ? `${blessing.icon}${blessing.name}×${count}` : `${blessing.icon}${blessing.name}`);
					}
				});
			}

			// 根据难度分显示
			const diffPoints = gameState.difficultyPoints || 0;
			if (diffPoints !== 0 || curseNames.length > 0 || blessingNames.length > 0) {
				if (diffPoints > 0) {
					startLogDetail += ` 💀难度+${diffPoints}`;
				} else if (diffPoints < 0) {
					startLogDetail += ` ⭐难度${diffPoints}`;
				}

				let detailParts = [];
				if (curseNames.length > 0) {
					detailParts.push(`诅咒: ${curseNames.join(' ')}`);
				}
				if (blessingNames.length > 0) {
					detailParts.push(`祝福: ${blessingNames.join(' ')}`);
				}

				addLog('游戏开始', startLogDetail, detailParts.join(' | '));
			} else {
				addLog('游戏开始', startLogDetail);
			}

			setTimeout(() => {
				applyCollapseStates();
			}, 100);

			// ★★★ 修改：后台异步加载投稿统计，带超时机制 ★★★
			loadSubmissionStatsAsync();

			// ★★★ 第一年第一月固定事件：选择导师 ★★★
			setTimeout(() => {
				showAdvisorSelectionModal((selectedAdvisor) => {
					// 选择导师后显示毕业目标
					const requirements = getAdvisorRequirements();
					// ★★★ 修改：添加转博分数要求信息 ★★★
					addLog('游戏目标', `硕士≥${requirements.masterGrad}分，博士≥${requirements.phdGrad}分`, `转博：Y2≥${requirements.phdYear2}分，Y3≥${requirements.phdYear3}分`);
					addLog('游戏提示', '先专注自己论文，再完成关系任务。属性≥6解锁更多选项。发表A类后论文槽可升级投Nature系列');
					renderRelationshipPanel();
					updateAllUI();
				});
			}, 500);
		}

		// ==================== 简化后的异步加载 ====================
		async function loadSubmissionStatsAsync(retryCount = 0) {
			const maxRetries = 2;
			const timeout = 5000;
			
			try {
				const timeoutPromise = new Promise((_, reject) => {
					setTimeout(() => reject(new Error('加载超时')), timeout);
				});
				
				const loadPromise = loadSubmissionStats();
				const stats = await Promise.race([loadPromise, timeoutPromise]);
				
				if (stats && Object.keys(stats).length > 0) {
					gameState.submissionStats = stats;
					console.log('✅ 投稿统计已加载');
					renderPaperSlots();
					updateResearchResults();
				} else {
					throw new Error('返回数据为空');
				}
			} catch (e) {
				console.warn(`加载投稿统计失败(第${retryCount + 1}次):`, e.message);
				
				if (retryCount < maxRetries) {
					setTimeout(() => loadSubmissionStatsAsync(retryCount + 1), 2000);
				} else {
					console.warn('使用默认投稿统计');
					if (!gameState.submissionStats) {
						gameState.submissionStats = getDefaultSubmissionStats();
					}
					renderPaperSlots();
				}
			}
		}

        // ★★★ 关键修改：逆位角色初始化 ★★★
        function initReversedCharacter() {
            switch (gameState.character) {
                case 'genius':
                    gameState.research = 0;
                    gameState.paperSlots = 4;
                    addLog('逆位效果', '愚钝之《院士转世》', '科研能力固定为0，全部论文槽已解锁');
                    break;
                    
				case 'rich':
					// ★★★ 修改：重置为1 ★★★
					gameState.san = 1;
					gameState.research = 1;
					gameState.social = 1;
					gameState.favor = 1;
					gameState.goldSpentTotal = 0;
					gameState.lastResetMonth = 0;
					addLog('逆位效果', '贪求之《富可敌国》',
						 '除了钱一无所有，每月属性重置为1，金钱+3');
					break;
                    
				case 'teacher-child':
					// ★★★ 新能力：好感不会低于0，归零时重置 ★★★
					// 初始好感度已在角色stats中设置为9（+基础1=10）
					addLog('逆位效果', '玩世之《导师子女》',
						 '好感度不会低于0，归零时重置为6并获得奖励');
					break;
                    
                case 'social':
                    // 保持原有效果
                    break;
                    
                case 'chosen':
                    // 保持原有效果
                    break;
                    
                case 'normal':
                    // 保持原有效果
                    break;
            }
        }

        function resetRandomEventPool() {
            gameState.availableRandomEvents = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 15, 16];  // 新增16号事件：数据丢失
            if(gameState.publishedPapers.length > 0) {
                gameState.availableRandomEvents.push(14);
            }
            gameState.usedRandomEvents = [];
        }

		// ★★★ 新增：每年重置随机事件池（在年初调用）★★★
		function yearlyResetRandomEventPool() {
			resetRandomEventPool();
			addLog('事件轮换', '新的一年开始', '随机事件池已重置');
		}

		// ==================== 新版入口 ====================
		function openV2Preview() {
			window.open('https://kw66.github.io/PhD_Simulator_V2/', '_blank', 'noopener,noreferrer');
		}

		// ==================== 全局函数暴露（供onclick调用）====================
		window.selectCharacterFromRune = selectCharacterFromRune;
		window.toggleTrueNormalMode = toggleTrueNormalMode;
		window.startGame = startGame;
		window.resetRandomEventPool = resetRandomEventPool;
		window.yearlyResetRandomEventPool = yearlyResetRandomEventPool;
		window.openV2Preview = openV2Preview;

