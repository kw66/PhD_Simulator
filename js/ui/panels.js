
		// ==================== 浏览器滚轮滚动修复 ====================

		function isEdgeBrowser() {
			return navigator.userAgent.indexOf('Edg') > -1;
		}

		function isChromeBrowser() {
			return navigator.userAgent.indexOf('Chrome') > -1 && navigator.userAgent.indexOf('Edg') === -1;
		}

		function initWheelScrollFix() {
			if ((!isEdgeBrowser() && !isChromeBrowser()) || document.body.dataset.wheelFixBound === 'true') {
				return;
			}

			document.body.dataset.wheelFixBound = 'true';
			console.log('🔧 启用滚轮滚动修复');

			document.addEventListener('wheel', function(e) {
				if (e.defaultPrevented || document.querySelector('#modal-overlay.active, #career-summary-container')) return;

				let target = e.target;
				while (target && target !== document.body && target !== document.documentElement) {
					const style = getComputedStyle(target);
					const overflowY = style.overflowY;

					if ((overflowY === 'auto' || overflowY === 'scroll') &&
						target.scrollHeight > target.clientHeight) {
						const atTop = target.scrollTop === 0;
						const atBottom = target.scrollTop + target.clientHeight >= target.scrollHeight - 1;

						if ((e.deltaY < 0 && !atTop) || (e.deltaY > 0 && !atBottom)) {
							return;
						}
					}

					target = target.parentElement;
				}

				window.scrollBy({
					top: e.deltaY,
					behavior: 'auto'
				});
			}, { passive: true });
		}

		// ==================== 面板折叠功能（完整版）====================

		// 折叠状态存储
		const collapseStates = {};

		// 初始化折叠状态（从localStorage读取）
		function initCollapseStates() {
			const saved = localStorage.getItem('graduateSimulator_collapseStates');
			if (saved) {
				try {
					Object.assign(collapseStates, JSON.parse(saved));
				} catch (e) {
					console.warn('读取折叠状态失败:', e);
				}
			}
		}

		// 保存折叠状态
		function saveCollapseStates() {
			localStorage.setItem('graduateSimulator_collapseStates', JSON.stringify(collapseStates));
		}

		// 只折叠有展开入口的面板，避免旧设置把行动按钮留在空白卡片里。
		const collapsiblePanels = ['research-panel', 'log-panel', 'buff-panel', 'workstation-panel', 'relationship-panel'];

		function renderPanelCollapse(panelId) {
			const collapsed = !!collapseStates[panelId];
			document.getElementById(panelId)?.classList.toggle('panel-collapsed', collapsed);
			const content = document.getElementById(panelId + '-content');
			if (content) {
				content.classList.toggle('collapsed', collapsed);
				content.inert = collapsed;
			}
			const icon = document.getElementById(panelId + '-collapse-icon');
			icon?.classList.toggle('rotated', collapsed);
			icon?.closest('button')?.setAttribute('aria-expanded', String(!collapsed));
		}

		function applyCollapseStates() {
			collapsiblePanels.forEach(renderPanelCollapse);
			const allCollapsed = collapsiblePanels.every(id => collapseStates[id]);
			document.getElementById('collapse-all-btn-text').textContent = allCollapsed ? '展开全部' : '收起全部';
			document.getElementById('collapse-all-btn-icon').className = allCollapsed ? 'fas fa-expand-alt' : 'fas fa-compress-alt';
		}

		function toggleCollapse(panelId) {
			collapseStates[panelId] = !collapseStates[panelId];
			applyCollapseStates();
			saveCollapseStates();
		}

		function toggleAllPanels() {
			const collapse = !collapsiblePanels.every(id => collapseStates[id]);
			collapsiblePanels.forEach(id => { collapseStates[id] = collapse; });
			applyCollapseStates();
			saveCollapseStates();
		}

		// ==================== 开始页面折叠功能 ====================

		// 开始页面区块折叠状态（每次进入都折叠）
		const startSectionStates = {
			guide: true,
			message: true,
			stats: true
		};

		function initStartSectionStates() {
			// 不再从localStorage读取，每次进入都使用默认折叠状态
		}

		function saveStartSectionStates() {
			// 不再保存状态，每次进入都折叠
		}

		// 懒加载标记
		let statsLoaded = false;
		let messageBoardTriggered = false;

		function toggleStartSection(sectionId) {
			const body = document.getElementById(`${sectionId}-body`);
			const icon = document.getElementById(`${sectionId}-collapse-icon`);
			const header = body?.previousElementSibling;

			if (!body) {
				console.warn(`找不到区块: ${sectionId}-body`);
				return;
			}

			const isCollapsed = body.classList.toggle('collapsed');
			startSectionStates[sectionId] = isCollapsed;
			body.inert = isCollapsed;
			header?.setAttribute('aria-expanded', String(!isCollapsed));

			if (header) {
				header.classList.toggle('collapsed', isCollapsed);
			}

			if (icon) {
				icon.style.transform = isCollapsed ? 'rotate(-90deg)' : 'rotate(0deg)';
			}

			// ★★★ 懒加载：展开时才加载数据 ★★★
			if (!isCollapsed) {
				if (sectionId === 'stats' && !statsLoaded) {
					statsLoaded = true;
					console.log('📊 懒加载全球统计...');
					if (typeof loadGlobalStatsDisplay === 'function') {
						loadGlobalStatsDisplay();
					}
				}
				if (sectionId === 'message' && !messageBoardTriggered) {
					messageBoardTriggered = true;
					console.log('💬 懒加载留言板...');
					if (typeof loadMessagesOnDemand === 'function') {
						loadMessagesOnDemand();
					}
				}
			}
		}

		function applyStartSectionStates() {
			// 每次进入都强制折叠这些区块
			const sectionsToCollapse = ['guide', 'message', 'stats'];

			sectionsToCollapse.forEach(sectionId => {
				const body = document.getElementById(`${sectionId}-body`);
				const icon = document.getElementById(`${sectionId}-collapse-icon`);
				const header = body?.previousElementSibling;

				if (body) {
					body.classList.add('collapsed');
					startSectionStates[sectionId] = true;
					if (header) header.classList.add('collapsed');
					header?.setAttribute('aria-expanded', 'false');
					body.inert = true;
					if (icon) icon.style.transform = 'rotate(-90deg)';
				}
			});
		}
	
