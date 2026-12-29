        // ==================== 游戏状态 ====================
        let gameState = {};
        let selectedCharacter = null;
        let isReversedMode = false;
        let characterDifficultyData = {};
        let currentEndingData = null;
		
		let isTrueNormalMode = false;  // 是否选择了真·大多数模式

		// 开局、保存和读档共用。成就达成标记与尚未达标的事件进度分开持久化。
		function getEventProgress(state = {}) {
			return {
				coldCount: state.coldCount ?? 0,
				hospitalCount: state.hospitalCount ?? 0,
				projectCompletedCount: state.projectCompletedCount ?? 0,
				pokerWinCount: state.pokerWinCount ?? 0,
				ktvCount: state.ktvCount ?? 0,
				terrariaCount: state.terrariaCount ?? 0,
				magicTowerCount: state.magicTowerCount ?? 0,
				gradSimCount: state.gradSimCount ?? 0,
				consecutiveScholarships: state.consecutiveScholarships ?? 0,
				consecutiveStampGifts: state.consecutiveStampGifts ?? 0,
				rejectedMentoring: !!state.rejectedMentoring,
				rejectedReview: !!state.rejectedReview,
				rejectedProject: !!state.rejectedProject,
				rebelCycleCount: state.rebelCycleCount ?? 0,
				ideaStolenCount: state.ideaStolenCount ?? 0
			};
		}

		function getInitialState() {
			return {
				...getEventProgress(),
				character: null,
				characterName: '',
				degree: 'master',
				year: 1,
				month: 1,
				totalMonths: 0,
				maxYears: 3,
				san: 20,
				sanMax: 20,
				research: 1,
				social: 1,
				favor: 1,
				gold: 1,
				goldMax: 200,  // 金币上限
				paperS: 0,          // S类论文数量（Nature + Nature子刊）
				paperNature: 0,     // Nature论文数量
				paperNatureSub: 0,  // Nature子刊数量
				paperA: 0,
				paperB: 0,
				paperC: 0,
				totalScore: 0,
				upgradedSlots: [],  // 已升级的槽位索引数组（升级后可投期刊）
				totalCitations: 0,
				publishedPapers: [],
				paperSlots: 1,
				papers: [null, null, null, null],
				buffs: { permanent: [], temporary: [] },
				actionUsed: false,
				readCount: 0,
				workCount: 0,
				firstPaperAccepted: false,
				firstAPaperAccepted: false,
				hasLover: false,
				loverType: null,
				bigBullCooperation: false,
				rejectedCount: 0,
				teaBreakCount: 0,
				tourCount: 0,
				metBigBull: false,
				metBeautiful: false,
				metSmart: false,
				bigBullDeepCount: 0,
				beautifulCount: 0,
				smartCount: 0,
				availableRandomEvents: [],
				usedRandomEvents: [],
				triggeredBuffTypes: [],
				coffeeBoughtCount: 0,
				isReversed: false,
				reversedAwakened: false,
				blockedResearchGains: 0,

				phdChoiceMadeThisYear: false,
				pendingPhDChoice: false,
				pendingNatureExtension: false,      // ★★★ 新增：延毕发Nature选择等待中 ★★★
				natureExtensionChoiceMade: false,   // ★★★ 新增：是否已做过延毕选择 ★★★
				yearEndSummaryTriggeredThisYear: 0, // ★★★ 新增：学年总结已触发的年份（防止重复触发）★★★
				pendingConference: null,
				goldSpentTotal: 0,
				enterpriseCount: 0,
				ailabInternship: false,
				firstBestPaperAccepted: false,
				firstABestPaperAccepted: false,
				badmintonYear: -1,
				feedbackEventYear: 3,  // 留言事件固定在第3年触发
				feedbackEventTriggered: false,  // 留言事件是否已触发
				
				lastResetMonth: 0,
				socialAwakened: false,
				reviewerDistribution: null,
				
				ideaClickCount: 0,
				expClickCount: 0,
				writeClickCount: 0,
				consecutiveAccepts: 0,
				
				rejectedPapers: {},
				maxConcurrentReviews: 0,
				phdOpportunitiesRejected: 0,
				gpuServersBought: 0,
				gpuRentedThisMonth: 0,  // 本月已租用GPU数量（每月重置，上限20）
				furnitureBought: {
					chair: false,
					monitor: false,
					keyboard: false
				},
				achievementConditions: {
					highScorePaper: false,
					unanimousImprovement: false,
					allBadReviewers: false,
					tripleRejected: false,
					bought5GPUs: false,
					fullFurnitureSet: false,
					phdRequirementMetEarly: false,
					rejectedPhdTwice: false,
					savedByPC: false,
				},
				paperTypeCollection: new Set(),
				
				// ★★★ 新增：隐藏觉醒相关状态 ★★★
				hiddenAwakened: false,           // 是否触发了隐藏觉醒
				hiddenAwakenType: null,          // 隐藏觉醒类型
				actionLimit: 1,                  // 每月行动次数限制（勤能补拙为2）
				actionCount: 0,                  // 本月已使用行动次数
				noDecay: false,                  // 是否禁止论文分数衰减（预见未来热点）
				// 替换原有的技能状态字段
				hasSeniorHelpSkill: false,       // 是否有师兄师姐救我技能
				seniorHelpUses: 0,               // ★★★ 新增：师兄师姐救我剩余使用次数 ★★★
				hasTeacherHelpSkill: false,      // 是否有导师救我技能
				teacherHelpUses: 0,              // ★★★ 新增：导师救我剩余使用次数 ★★★
				nextActionBonus: 0,              // ★★★ 新增：下次操作的临时加成值 ★★★
				nextActionBonusSource: null,     // ★★★ 新增：加成来源 'senior' 或 'teacher' ★★★
				nextActionBonusType: null,       // ★★★ 新增：加成类型 'idea', 'exp', 'write' ★★★
				monthlyWageBonus: 0,             // 每月工资加成（不求暴富但求稳定）
				nextIdeaResearchBonus: 0,        // 下次想idea的临时科研加成（主动技能用，不算buff）
				nextIdeaBonusSource: null,        // 加成来源（'senior' 或 'teacher'）
				isTrueNormal: false,  // 是否使用真·大多数角色
				researchMax: 20,
				socialMax: 20,
				favorMax: 20,
				// ★★★ 新增：自行车SAN上限增益追踪 ★★★
				bikeSanMaxGained: 0,             // 骑行获得的SAN上限增益（最多+6平把/+12弯把）
				// ★★★ 新增：高级选项触发记录 ★★★
				metBigBullCoop: false,           // 是否触发过"找大牛合作"

				// ★★★ 新增：拒绝次数统计（分开计算）★★★
				rejectedBeautifulLoverCount: 0,  // 拒绝活泼恋人次数
				rejectedSmartLoverCount: 0,      // 拒绝聪慧恋人次数
				rejectedInternshipCount: 0,      // 拒绝实习次数
				rejectedBigBullCoopCount: 0,     // 拒绝大牛联培次数

				// ★★★ 新增：永久阻止标志 ★★★
				permanentlyBlockedBeautifulLover: false,  // 永久阻止活泼恋人相关
				permanentlyBlockedSmartLover: false,      // 永久阻止聪慧恋人相关
				permanentlyBlockedInternship: false,      // 永久阻止实习事件
				permanentlyBlockedBigBullCoop: false,     // 永久阻止大牛联培事件                
                // ★★★ 新增：投稿统计和会议信息 ★★★
                submissionStats: null,           // 投稿统计快照
                pendingConferenceInfo: null,      // 待开会议信息
				achievementCoins: 0,  // 成就币
				earnedAchievementsThisGame: [],  // 本局游戏中获得的成就
				// ★★★ 新增：成就点数商店状态 ★★★
				achievementPointShop: {
					purchaseCount: 0,              // 已购买次数（用于计算下次购买成本）
					accumulated: {                 // 累积的小数部分（满1提现）
						san: 0,
						research: 0,
						social: 0,
						favor: 0,
						gold: 0
					}
				},
				// ★★★ 新增：预购订阅状态 ★★★
				subscriptions: {
					coffee: false,      // 冰美式订阅
					claude: false,      // Claude订阅
					gpt: false,         // GPT订阅
					gemini: false,      // Gemini订阅
					gpu_rent: false     // 租GPU服务器订阅
				},
				// ★★★ 新增：人际关系网络 ★★★
				relationships: [],      // 人际关系网络数组
				// ★★★ 新增：永久解锁记录（一旦解锁不会因能力下降而重新锁定）★★★
				paperSlotsUnlocked: 1,        // 论文槽已解锁数量（初始1个）
				relationshipSlotsUnlocked: 2, // 人际关系槽已解锁数量（初始2个）

				// ★★★ 新增：生涯里程碑记录（用于结局总结）★★★
				careerMilestones: [],         // 重要事件记录 [{month, type, title, detail}]
				// ★★★ 新增：峰值/谷值记录 ★★★
				peakStats: {
					maxSan: 20,               // SAN最高值
					minSan: 20,               // SAN最低值
					maxResearch: 1,           // 科研最高值
					maxSocial: 1,             // 社交最高值
					maxFavor: 1,              // 好感最高值
					maxGold: 1,               // 金币最高值
				},
				// ★★★ 新增：操作统计（用于结局总结）★★★
				totalSubmissions: 0,          // 总投稿次数
				totalAccepts: 0,              // 总中稿次数
				totalRejects: 0,              // 总拒稿次数
				submissionHistory: [],        // 投稿历史 [{month, grade, accepted}]

				// ★★★ 新增：生涯总结统计数据 ★★★
				// 审稿人统计
				maliciousReviewerCount: 0,    // 恶意小同行次数
				thirtyNineQuestionsCount: 0,  // 39个问题审稿人次数
				// 科研之余统计
				dinnerCount: 0,               // 聚餐次数
				meetingCount: 0,              // 开会次数
				gamePlayCount: 0,             // 打游戏总次数
				// 里程碑相关
				scholarshipCount: 0,          // 获得奖学金次数
				serverCrashCount: 0,          // 服务器损坏次数
				dataLossCount: 0,             // 数据丢失次数
				firstOralMonth: 0,            // 第一篇oral的月份
				firstJournalMonth: 0,         // 第一篇期刊的月份
				firstMentoringMonth: 0,       // 第一次指导师弟师妹的月份
				firstWorkMonth: 0,            // 第一次打工的月份
				firstLoverMonth: 0,           // 第一次遇见恋人的月份
				citation100Month: 0,          // 引用破百的月份
				citation1000Month: 0,         // 引用破千的月份
				// 入学信息
				startYear: new Date().getFullYear(), // 入学年份（现实年份）
			};
		}

		// ★★★ 新增：记录生涯里程碑 ★★★
		function addCareerMilestone(type, title, detail = null) {
			if (!gameState.careerMilestones) {
				gameState.careerMilestones = [];
			}
			// ★★★ 修复：防止重复记录first_*类型的里程碑 ★★★
			if (type.startsWith('first_')) {
				const exists = gameState.careerMilestones.some(m => m.type === type);
				if (exists) {
					return; // 已存在该类型的里程碑，不重复添加
				}
			}
			gameState.careerMilestones.push({
				month: gameState.totalMonths,
				year: gameState.year,
				monthInYear: gameState.month,
				type: type,
				title: title,
				detail: detail
			});
		}

		// ★★★ 新增：更新峰值/谷值记录 ★★★
		function updatePeakStats() {
			if (!gameState.peakStats) {
				gameState.peakStats = {
					maxSan: 20, minSan: 20,
					maxResearch: 1, maxSocial: 1, maxFavor: 1, maxGold: 1
				};
			}
			const ps = gameState.peakStats;
			if (gameState.san > ps.maxSan) ps.maxSan = gameState.san;
			if (gameState.san < ps.minSan) ps.minSan = gameState.san;
			if (gameState.research > ps.maxResearch) ps.maxResearch = gameState.research;
			if (gameState.social > ps.maxSocial) ps.maxSocial = gameState.social;
			if (gameState.favor > ps.maxFavor) ps.maxFavor = gameState.favor;
			if (gameState.gold > ps.maxGold) ps.maxGold = gameState.gold;
		}


