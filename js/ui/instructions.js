		// ==================== 游戏说明系统 ====================

		function showGuide(type) {
			let title = '';
			let content = '';
			
			switch(type) {
				case 'basics':
					title = '📖 基础玩法与属性';
					content = `
		<div>
			<section>
				<h4>🎯 游戏目标</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>硕士毕业</strong>：第3学年结束时，科研分达到本局硕士毕业要求。</li>
					<li><strong>博士毕业</strong>：从入学起共5学年，读硕士的时间也算在内。第5年12月已达标且发表过 Nature 正刊或子刊，可选择多留1年。</li>
					<li><strong>转博</strong>：研二、研三的第12月分别判定。研二可以再等等，研三是最后一次机会。</li>
					<li>💡 转博和毕业要看导师。选择时显示的分数已计入本局难度。</li>
				</ul>
			</section>
			
			<section>
				<h4>📊 五大属性详解</h4>
				
				<div style="margin-bottom:10px;padding:8px;border-left:3px solid #e74c3c;">
					<strong>🧠 SAN值（精神状态）</strong>
					<div style="color:var(--text-secondary);">
						• 常规开局基础值为20/20。角色、学校和难度设置可能改变初始属性。<br>
						• 每月基础回复1点。逆位大多数回复3点，觉醒后再回复已损SAN的10%（向上取整）。<br>
						• <span style="color:var(--danger-color);">降为负数触发"不堪重负"结局</span><br>
						• 设计思路：模拟研究生的精神压力，需要平衡科研强度和休息
					</div>
				</div>
				
				<div style="margin-bottom:10px;padding:8px;border-left:3px solid #3498db;">
					<strong>🔬 科研能力</strong>
					<div style="color:var(--text-secondary);">
						• 基础值：1，上限：20<br>
						• 直接影响论文分数生成<br>
						• <strong>解锁论文槽</strong>：6→第2槽，12→第3槽，18→第4槽<br>
						• 生成基础分时，科研能力乘以0.5～1.5（不含1.5）的随机系数，再加0～5的随机整数并四舍五入。<br>
						• 设计思路：核心成长属性，决定论文质量上限
					</div>
				</div>
				
				<div style="margin-bottom:10px;padding:8px;border-left:3px solid #9b59b6;">
					<strong>👥 社交能力</strong>
					<div style="color:var(--text-secondary);">
						• 基础值：1，上限：20<br>
						• 社交达到 <strong>6</strong>，开会时有机会结识大牛或异性学者，委托指导毕设、帮忙审稿也不再扣社交。<br>
						• 社交达到 <strong>12</strong>，可在后续开会中继续接触此前认识的异性学者。<br>
						• <span style="color:var(--danger-color);">降为负数触发"被孤立"结局</span><br>
						• 设计思路：影响人际关系和事件选项，高社交能获得更多帮助
					</div>
				</div>
				
				<div style="margin-bottom:10px;padding:8px;border-left:3px solid #e91e63;">
					<strong>❤️ 导师好感度</strong>
					<div style="color:var(--text-secondary);">
						• 基础值：1，上限：20<br>
						• 好感达到 <strong>6</strong>，国内会议可免费报销。<br>
						• 好感达到 <strong>12</strong>，亚太会议可免费报销。达到 <strong>18</strong>，欧美会议也可免费报销。<br>
						• <span style="color:var(--danger-color);">降为负数触发"逐出师门"结局</span><br>
						• 设计思路：模拟导学关系，影响资源获取和事件结果
					</div>
				</div>
				
				<div style="padding:8px;border-left:3px solid #f39c12;">
					<strong>💰 金币</strong>
					<div style="color:var(--text-secondary);">
						• 基础值：1<br>
						• 导师决定月薪，硕士1～1.75金，博士2.5～3.5金。每月生活费1金。<br>
						• 月薪的小数会累积。生活费和约会开销先扣，实习工资后发。<br>
						• <span style="color:var(--danger-color);">降为负数触发"穷困潦倒"结局</span><br>
						• 设计思路：模拟经济压力，需要合理规划支出
					</div>
				</div>
			</section>
			
			<section>
				<h4>🎮 基本操作</h4>
				<table class="guide-costs">
					<tr>
						<th scope="col">操作</th>
						<th scope="col">消耗</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>📖 看论文</td><td class="guide-value">SAN-2</td><td>下次想idea加分。第11、21、31…次阅读时，科研+1</td></tr>
					<tr><td>💼 打工</td><td class="guide-value">SAN-5起</td><td>金钱+2起，每8次升1档（SAN消耗+1，收益+1）</td></tr>
					<tr><td>💡 想idea</td><td class="guide-value">SAN-2</td><td>增加论文idea分数</td></tr>
					<tr><td>🔬 做实验</td><td class="guide-value">SAN-3</td><td>增加论文实验分数</td></tr>
					<tr><td>✍️ 写论文</td><td class="guide-value">SAN-4</td><td>增加论文写作分数</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					每月通常能行动1次，隐藏觉醒“勤能补拙”可增加到2次。论文上的额外尝试不会多占行动次数。<br>🍂 秋季每月额外回复1点SAN，冬季少回复1点。春季主动消耗减1，夏季加1。表中是基础消耗，实际以行动按钮为准。
				</div>
			</section>
			
			<section>
				<h4>💡 设计思路</h4>
				<div style="color:var(--text-secondary);">
					游戏模拟真实研究生生活的资源管理：
					<ul style="margin:5px 0;padding-left:20px;">
						<li><strong>精力有限</strong>：SAN值代表精神状态，过度劳累会崩溃</li>
						<li><strong>多维平衡</strong>：科研、社交、导师关系、经济都需要兼顾</li>
						<li><strong>属性门槛</strong>：科研和社交达到6、12、18，分别解锁新的论文槽和关系槽。</li>
						<li><strong>建议</strong>：前期优先将科研和社交提升到6，解锁更多可能性</li>
					</ul>
				</div>
			</section>
		</div>`;
					break;
					
				case 'paperScore':
					title = '📊 论文分数计算';
					content = `
		<div>
			<section>
				<h4>📐 基础分数公式</h4>
				<div class="guide-formula">
					<strong>一次尝试怎样计分</strong><br>
					基础分 = 四舍五入（科研能力 × 随机系数 + 随机整数）<br>系数从0.5到1.5（不含1.5），整数从0到5。<br>
					生成分先乘倍率、再加固定加成，四舍五入且最低为0。实验室、订阅和部分装备还会额外加分。<br><br>
					<strong>每次尝试都有保底</strong><br>
					该项新分数 = 生成分与「当前分数 + 保底增量」中的较大值。
				</div>
				<div style="margin-top:8px;color:var(--text-secondary);">
					💡 通常至少涨1分，豪华工位可以提高保底。一次行动有多次尝试时，按顺序逐次更新。临时的分数加成只用于第一次，月度订阅另算。
				</div>
			</section>
			
			<section>
				<h4>📈 分数期望值计算</h4>
				<table class="guide-numeric">
					<tr>
						<th scope="col">科研能力</th>
						<th scope="col">期望基础分</th>
						<th scope="col">分数范围</th>
					</tr>
					<tr><td class="guide-value">1</td><td class="guide-value">3.5</td><td class="guide-value">1～6</td></tr>
					<tr><td class="guide-value">5</td><td class="guide-value">7.5</td><td class="guide-value">3～12</td></tr>
					<tr><td class="guide-value">10</td><td class="guide-value">12.5</td><td class="guide-value">5～20</td></tr>
					<tr><td class="guide-value">15</td><td class="guide-value">17.5</td><td class="guide-value">8～27</td></tr>
					<tr><td class="guide-value">20</td><td class="guide-value">22.5</td><td class="guide-value">10～35</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					这里按科研能力 + 2.5 估算基础分，未计入加成和保底。表中上限为四舍五入后的可达值。
				</div>
			</section>
			
			<section>
				<h4>⏳ 分数衰减机制</h4>
				<div class="guide-formula">
					每次换月，idea和实验分别扣掉当前分数的10%（向下取整，至少扣1）。写作分不衰减。<br>
					已得分的项目最低留1分，原本是0的仍为0。会议审稿使用投稿时的分数，等待期间底稿仍会衰减。
				</div>
				<div style="margin-top:8px;color:var(--text-secondary);">
					⚠️ <strong>设计思路</strong>：模拟科研时效性，热点会过时，需要及时投稿<br>
					💡 隐藏觉醒“预见未来热点”能阻止衰减。期刊送审进入修改阶段后也不再衰减。
				</div>
			</section>
			
			<section>
				<h4>✨ Buff加成系统</h4>
				<div class="guide-bonuses">
					<div>
						<strong>加法Buff（叠加）</strong><br>
						• 看论文：第1～10次每次给下次想idea加1分，第11～20次每次加2分，以此类推。<br>
						• 导师谈话时认真准备（科研≥6），下次想idea+5分。<br>
						• 同学合作：实验+5<br>
						• 开会找大牛合作：下次写论文+8。
					</div>
					<div>
						<strong>乘法Buff（叠加）</strong><br>
						• 著名学者交流：idea×1.25<br>
						• 企业交流：实验×1.25<br>
						• AI Lab实习：实验初始×1.25。
					</div>
				</div>
				<div style="margin-top:8px;color:var(--text-secondary);">
					同类倍率加成按增量相加。两个×1.25合计为×1.5。想idea、做实验、写论文各自每累计10次，获得对应的永久+1分。
				</div>
			</section>
			
			<section>
				<h4>😰 Debuff惩罚系统</h4>
				<div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;margin-bottom:6px;">
						<strong>疲劳累积</strong>（三种行动各自累计，每满5次触发，穿插其他行动也计数）<br>
						• 灵感枯竭：下次想idea的首次生成分÷2<br>
						• 主机发烫：下次做实验的首次生成分÷2<br>
						• 无从下笔：下次写论文的首次生成分÷2。减半后仍有保底。
					</div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;">
						<strong>松懈</strong>（连续中稿3篇触发）<br>
						• 生效期间，想idea、做实验、写论文的首次生成分÷2。<br>
						• 下一次换月自动消除，打工和看论文不受影响。
					</div>
				</div>
			</section>
			
			<section>
				<h4>🎯 投稿分数参考</h4>
				<table class="guide-numeric">
					<tr>
						<th scope="col">等级</th>
						<th scope="col">备稿参考</th>
						<th scope="col">Oral候选</th>
						<th scope="col">最佳候选</th>
					</tr>
					<tr><td class="guide-value">A类</td><td class="guide-value">≥70</td><td class="guide-value">≥85</td><td class="guide-value">≥100</td></tr>
					<tr><td class="guide-value">B类</td><td class="guide-value">≥45</td><td class="guide-value">≥55</td><td class="guide-value">≥70</td></tr>
					<tr><td class="guide-value">C类</td><td class="guide-value">≥30</td><td class="guide-value">≥35</td><td class="guide-value">≥45</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					💡 第一列分数是备稿建议。录用后再判定类型，优先使用会议历史中稿分的第90和第99百分位。表中后两列是无统计时的候选线，达到后仍需抽取，未抽中则为Poster。
				</div>
			</section>
		</div>`;
					break;
					
				case 'review':
					title = '📝 审稿机制详解';
					content = `
		<div>
			<section>
				<h4>👨‍🔬 审稿人类型与默认概率</h4>
				<table class="guide-reviewers">
					<tr>
						<th scope="col">类型</th>
						<th scope="col">概率</th>
						<th scope="col">特点</th>
					</tr>
					<tr><td>普通审稿人</td><td class="guide-value">40%</td><td>随机建议改进idea或实验（+3）</td></tr>
					<tr><td>心软审稿人</td><td class="guide-value">10%</td><td>宽松评审，看最高两项分数</td></tr>
					<tr><td>资深大牛</td><td class="guide-value">10%</td><td>重视idea(×2)，改进建议+8</td></tr>
					<tr><td>恶意小同行</td><td class="guide-value">10%</td><td>严苛评审，看最低两项，<span class="guide-unit">SAN-1</span></td></tr>
					<tr><td>GPT审稿人</td><td class="guide-value">20%</td><td>随机权重评审</td></tr>
					<tr><td>39问题审稿人</td><td class="guide-value">10%</td><td>只看最低分(×3)，<span class="guide-unit">SAN-1</span></td></tr>
				</table>
				<p>审稿压力属于被动消耗。每位恶意小同行或39问审稿人固定扣1点SAN，多人叠加，不受季节、遮阳伞或怠惰倍率影响。</p>
				<p>关闭任一结果页时先扣压力，再结算录用或拒稿。SAN降到0仍可继续，降到负数会直接触发「不堪重负」，本次录用不入账。</p>
			</section>
			
			<section>
				<h4>📐 有效分计算公式</h4>
				<div class="guide-formula">
					<div style="margin-bottom:6px;"><strong>普通/GPT审稿人：</strong></div>
					有效分 = idea×w1 + exp×w2 + write×w3<br>
					<span>普通审稿人的三项权重各为0.8～1.4，总和为3。GPT审稿人的每项权重限制在0.2～1.8。</span><br><br>
					
					<div style="margin-bottom:6px;"><strong>资深大牛：</strong></div>
					有效分 = idea×2 + exp×0.5 + write×0.5<br><br>
					
					<div style="margin-bottom:6px;"><strong>心软审稿人：</strong></div>
					有效分 = 最高分×1.5 + 次高分×1.5<br><br>
					
					<div style="margin-bottom:6px;"><strong>恶意小同行：</strong></div>
					有效分 = 最低分×1.5 + 次低分×1.5<br><br>
					
					<div style="margin-bottom:6px;"><strong>39问题审稿人：</strong></div>
					有效分 = 最低分×3
				</div>
			</section>
			
			<section>
				<h4>🎯 基础录取阈值（A类为例）</h4>
				<table>
					<tr>
						<th scope="col">审稿人</th>
						<th scope="col">拒稿线</th>
						<th scope="col">录用线</th>
					</tr>
					<tr><td>普通/资深</td><td class="guide-value">50</td><td class="guide-value">80</td></tr>
					<tr><td>心软</td><td class="guide-value">40</td><td class="guide-value">60</td></tr>
					<tr><td>GPT</td><td class="guide-value">40</td><td class="guide-value">90</td></tr>
					<tr><td>恶意/39问题</td><td class="guide-value">70</td><td class="guide-value">100</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					有效分四舍五入后按当次阈值判定。低于第一条线为Reject（-1），达到第一条线但未到第二条为Borderline（0），达到第二条线为Accept（+1）。
				</div>
			</section>
			
			<section>
				<h4>⚖️ PC最终决定</h4>
				<div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>总审稿分 = 三位审稿人分数之和</strong><br>
						• ≥1：直接录用<br>
						• =0：进入概率判定，基础值为A类50%、B类60%、C类70%。<br>
						• =-1：仍有录用机会，基础概率低于0分的情况。<br>
						• ≤-2：直接拒稿
					</div>
					<div style="padding:8px;background:rgba(253,203,110,0.15);border-radius:6px;">
						<strong>边缘稿怎么看</strong><br>
						统计调整未启用时，0分使用上述基础值，-1分先减20个百分点，再按论文分数修正。<br>
						启用调整后，采用会议给出的基础概率，-1分先减15个百分点，最低保留15%。<br>
						计入分数修正和会议波动后，先限制到8%～98%。0分用这个概率，-1分还要再减半（4%～49%）。
					</div>
				</div>
			</section>
			
			<section>
				<h4>🌡️ 会议热度调整</h4>
				<div style="color:var(--text-secondary);">
					<p>同一模式下，按投稿月份和会议等级分别统计。</p>
					<ul style="margin:5px 0;padding-left:20px;">
						<li><strong>满50份投稿记录</strong>，开始计算热度。投稿量越高，目标录取率越低，上下最多调整5个百分点。</li>
						<li><strong>满100份投稿记录</strong>，开始参考实际录取率。偏离目标区间时，再调整阈值或边缘稿概率。</li>
					</ul>
					<p style="color:var(--warning-color);">设计思路：模拟真实会议的竞争程度差异</p>
				</div>
			</section>
			
			<section>
				<h4>💡 提高中稿率的策略</h4>
				<ul style="margin:0;padding-left:20px;">
					<li>均衡发展三项分数，避免明显短板</li>
					<li>资深大牛重视idea，需要保证idea分数高</li>
					<li>遇到恶意审稿人时，最低分很关键</li>
					<li>社交达人觉醒可以改变审稿人分布（增加好审稿人概率）</li>
					<li>🍀 三位都是资深大牛，且都给出了改进建议？哪怕被拒稿，也能拿到「幸运儿」。</li>
					<li>会议审稿用投稿时的分数，4个月后出结果。拒稿后可按当前分数修改、重投</li>
				</ul>
			</section>
		</div>`;
					break;
					
				case 'citation':
					title = '📈 引用增长公式';
					content = `
		<div>
			<section>
				<h4>📐 每月引用增长</h4>
				<div class="guide-formula">


					<strong>① 有效分数衰减</strong><br>
					初始有效分 = 中稿时的论文分数<br>
					每月先扣除有效分的5%（向上取整），最低扣到0分。<br><br>

					<strong>② 基础增速</strong><br>
					基础增速 = 衰减后的有效分 × 0.1<br><br>

					<strong>③ 会议影响因子</strong><br>
					影响因子 =（该会中稿均分 ÷ 各等级会议中稿均分的平均值）×（该会投稿量 ÷ 同等级平均投稿量）<br>
					<span>取值限制在0.2～4。期刊、数据不足或该会投稿不足10份时取1。</span><br><br>

					<strong>④ 推广倍率（加法叠加）</strong><br>
					推广倍率 = 1 + 各项加成之和<br><br>

					<strong>⑤ 最终增速</strong><br>
					当月增长 = 基础增速 × 影响因子 × 推广倍率 × 惩罚倍率。每层“引用减半”乘0.5。小数留到下月，凑满1才计入总引用。
				</div>
			</section>
			
			<section>
				<h4>📊 推广加成明细</h4>
				<table class="guide-publicity">
					<tr>
						<th scope="col">推广方式</th>
						<th scope="col">加成</th>
						<th scope="col">消耗</th>
					</tr>
					<tr><td>📄 挂arxiv</td><td class="guide-value">+25%</td><td class="guide-value">SAN-3</td></tr>
					<tr><td>💻 GitHub开源</td><td class="guide-value">+50%</td><td class="guide-value">SAN-6</td></tr>
					<tr><td>📱 小红书宣传</td><td class="guide-value">+25%</td><td class="guide-value">SAN-3</td></tr>
					<tr><td>📰 量子位封面<small>仅A类</small></td><td class="guide-value">有效分增加<br>中稿分的25%</td><td class="guide-value">金钱-10</td></tr>
					<tr><td>📰 机器之心<small>仅S类</small></td><td class="guide-value">有效分增加<br>中稿分的25%</td><td class="guide-value">金钱-10</td></tr>
				</table>
			</section>
			
			<section>
				<h4>🏆 录取类型加成</h4>
				<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
					<div style="padding:8px;text-align:center;">
						<div style="font-size:1.2rem;">📄</div>
						<strong>Poster</strong><br>
						<span style="color:var(--text-secondary);">基础倍率</span>
					</div>
					<div style="padding:8px;background:rgba(253,203,110,0.2);border-radius:6px;text-align:center;">
						<div style="font-size:1.2rem;">🎤</div>
						<strong>Oral</strong><br>
						<span style="color:var(--warning-color);">+50%</span>
					</div>
					<div style="padding:8px;background:rgba(253,121,168,0.2);border-radius:6px;text-align:center;">
						<div style="font-size:1.2rem;">🏆</div>
						<strong>Best Paper</strong><br>
						<span style="color:var(--accent-color);">+400%</span>
					</div>
				</div>
			</section>
			
			<section>
				<h4>📉 有效分数衰减机制</h4>
				<div style="color:var(--text-secondary);">
					<p>当前有效分越低，每次扣得越少。</p>
					<ul style="margin:5px 0;padding-left:20px;">
						<li>月衰减量 = 当前有效分 × 5%，向上取整。</li>
						<li>剩余有效分为1～20时，每月都扣1分。</li>
						<li>有效分降到0时，该论文靠分数产生的增长停止。</li>
					</ul>
					<div style="margin-top:8px;padding:8px;">
						<strong>例：论文分数60</strong><br>
						第1月扣3分，剩余57分。<br>
						第5月从48分扣到45分。<br>
						没有额外加分时，第36次衰减后归0。
					</div>
				</div>
			</section>
			
			<section>
				<h4>🔢 引用增长示例</h4>
				<div style="background:var(--card-bg);border-radius:8px;padding:10px;">
					<strong>假设：A类Oral论文，分数80，会议影响因子1.2</strong><br>
					推广：arxiv + GitHub开源<br><br>

					第1个月计算：<br>
					• 先扣80分的5%，即4分。<br>
					• 剩下76分，基础增速为7.6。<br>
					• Oral、arxiv、GitHub分别加50%、25%、50%。<br>
					• 推广倍率 = 1 + 0.5 + 0.25 + 0.5 = 2.25。<br>
					• 7.6 × 1.2 × 2.25 = <strong>20.52</strong>。如无其他加成、惩罚和之前的小数，本月到账20次引用，余下0.52留到下月。
				</div>
			</section>
			
			<section>
				<h4>💡 最大化引用的策略</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>追求高分投稿</strong>：论文分数直接决定引用增长速度和持续时间</li>
					<li><strong>争取Oral/Best Paper</strong>：提供50%~400%的永久加成</li>
					<li><strong>及时推广</strong>：arxiv+GitHub+小红书组合可达+100%加成</li>
					<li><strong>同门合作buff</strong>：随机事件中约定互挂，下篇会议中稿的引用倍率+1</li>
					<li><strong>量子位和机器之心</strong>：分别用于A类和S类。花10金币，把中稿分数的25%向下取整后加到当前有效分上。</li>
				</ul>
			</section>
		</div>`;
					break;
					
				case 'events':
					title = '🎲 事件系统';
					content = `
		<div>
			<section>
				<h4>📅 固定事件时间表</h4>
				<table class="guide-schedule">
					<tr>
						<th scope="col">游戏月份</th>
						<th scope="col">公历月</th>
						<th scope="col">事件</th>
					</tr>
					<tr><td class="guide-value">1月<small>第2～5年</small></td><td class="guide-value">9月</td><td>🎓 奖学金评定</td></tr>
					<tr><td class="guide-value">2月</td><td class="guide-value">10月</td><td>🎁 教师节</td></tr>
					<tr><td class="guide-value">3月<small>第3年</small></td><td class="guide-value">11月</td><td>💬 留言板</td></tr>
					<tr><td class="guide-value">3月<small>第4年</small></td><td class="guide-value">11月</td><td>👨‍🏫 指派师弟师妹 👥</td></tr>
					<tr><td class="guide-value">5月</td><td class="guide-value">1月</td><td>❄️ 寒假，压岁钱+1，回复已损SAN的10%</td></tr>
					<tr><td class="guide-value">7月</td><td class="guide-value">3月</td><td>🎲 合作类随机事件</td></tr>
					<tr><td class="guide-value">9月</td><td class="guide-value">5月</td><td>🏛️ CCIG领域年会 👥</td></tr>
					<tr><td class="guide-value">11月</td><td class="guide-value">7月</td><td>☀️ 暑假，回复已损SAN的20%</td></tr>
					<tr><td class="guide-value">12月</td><td class="guide-value">8月</td><td>📝 学年总结，研二、研三先看转博资格</td></tr>
					<tr><td class="guide-value">4、6、8、10月</td><td class="guide-value">—</td><td>🎲 随机事件</td></tr>
				</table>
				<div style="margin-top:6px;color:var(--text-secondary);">
					👥 可能结识新伙伴。正位富可敌国寒假拿4金。假期回复向上取整。第6年没有奖学金和寒暑假。<br>📬 同月有审稿结果时，先处理审稿，再进入当月事件。
				</div>
			</section>
			
			<section>
				<h4>🎓 奖学金要求</h4>
				<table class="guide-numeric">
					<tr>
						<th scope="col">年份</th>
						<th scope="col">科研分要求</th>
						<th scope="col">奖金</th>
					</tr>
					<tr><td class="guide-value">第2年</td><td class="guide-value">≥1</td><td class="guide-value">5金币</td></tr>
					<tr><td class="guide-value">第3年</td><td class="guide-value">≥3</td><td class="guide-value">5金币</td></tr>
					<tr><td class="guide-value">第4年</td><td class="guide-value">≥6</td><td class="guide-value">8金币</td></tr>
					<tr><td class="guide-value">第5年</td><td class="guide-value">≥9</td><td class="guide-value">8金币</td></tr>
				</table>
			</section>
			
			<section>
				<h4>🎲 随机事件池（16种）</h4>
				<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">1. 指导本科生毕设</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">2. 帮导师审稿</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">3. 突然感冒</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">4. 导师安排做项目</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">5. 导师找你谈话</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">6. 实验室组会</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">7. 实验室团建</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">8. 导师经费充足</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">9. 学习新知识</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">10. 同门找你合作</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">11. 师兄师姐合作 👥</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">12. 导师抢一作</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">13. 服务器坏了</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">14. 指导师弟师妹 👥</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">15. 玩游戏放松</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">16. 数据丢失（没有在写的稿子可躲过）</div>
				</div>
				<div style="margin-top:8px;color:var(--text-secondary);">
					每学年重置事件池，同一事件每年最多一次。整局前3次随机事件不会抽到感冒、抢一作、服务器坏或数据丢失。<br>
					7月只从指导毕设、同门合作、师兄师姐合作和指导师弟师妹中抽取，没有合适的事件就跳过。
				</div>
			</section>
			
			<section>
				<h4>🎉 开会事件</h4>
				<div>
					<p>按国内、亚太、欧美的顺序看费用。好感达到6、12、18，分别解锁对应地区的免费报销。</p>
					<div class="guide-travel" style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:8px 0;">
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;text-align:center;">
							💰 自费<br><span style="color:var(--danger-color);">基础2/4/6金</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;text-align:center;">
							👨‍🏫 导师报销<br><span style="color:var(--danger-color);">扣0～3好感</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;text-align:center;">
							👥 代参加<br><span style="color:var(--text-secondary);">国内免费，其余社交不足6扣1金</span>
						</div>
					</div>
					<p><strong>亲自参会</strong>可选一项活动。C类给3个选项，B、A类给4个。A类优先抽取至多2个进阶或后续选项。</p>
					<ul style="margin:5px 0;padding-left:20px;">
						<li>🏖️ 顺便旅游（SAN+6）</li>
						<li>☕ 茶歇+晚宴（SAN+1，社交+1）</li>
						<li>🔬 同行交流（下次实验多做3次）</li>
						<li>💡 广泛交流（下次想idea多想3次）</li>
						<li>🌟 找著名学者交流（下次idea×1.25）或找同学合作（下次实验+5分）</li>
						<li>🎓 社交≥6可找大牛合作（下次写论文+8分，社交+1）。科研≥12后，再深入合作2次，有机会联培。</li>
						<li>🏢 找企业交流（下次实验×1.25）。累计3次可收到AI Lab实习邀请。</li>
						<li>💕 社交≥6可结识异性学者，社交≥12后再与同一人交流，有机会发展为恋人。</li>
					</ul>
				</div>
			</section>
			
			<section>
				<h4>💡 事件系统设计思路</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>属性门槛机制</strong>：社交≥6/12解锁更多选项，好感≥6减少惩罚</li>
					<li><strong>风险收益平衡</strong>：高收益选项通常有更高风险或消耗</li>
					<li><strong>累积效应</strong>：多次与大牛/企业/异性交流可解锁特殊发展路线</li>
					<li><strong>别硬扛</strong>：连续多月处于低SAN，抽到感冒的机会会增加。</li>
				</ul>
			</section>
		</div>`;
					break;
					
				case 'buffs':
					title = '✨ Buff与Debuff';
					content = `
		<div>
			<section>
				<h4>✨ 永久Buff（获取后一直生效）</h4>
				<table class="guide-source">
					<tr>
						<th scope="col">来源</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>🪑 人体工学椅（10金）</td><td>每月SAN+1</td></tr>
					<tr><td>⌨️ 机械键盘（8金）</td><td>写论文基础消耗变为3 SAN，分数+1</td></tr>
					<tr><td>🖥️ 2K显示器（8金）</td><td>看论文SAN消耗-1</td></tr>
					<tr><td>🖥️ GPU服务器（10金）</td><td>每次做实验多做1次，分数+1</td></tr>
					<tr><td>🌟 联合培养（大牛深入合作）</td><td>想idea+5分，做实验+5分</td></tr>
					<tr><td>🏢 AI Lab实习</td><td>做实验初始×1.25，每月1～6金、SAN-2。白手起家术再翻倍</td></tr>
					<tr><td>💕 恋人-活泼型</td><td>先回满SAN，再加4点上限。每月回复已损SAN的10%，金币-2</td></tr>
					<tr><td>💕 恋人-聪慧型</td><td>科研+2，想idea、实验、写论文各多尝试1次。每月金币-2</td></tr>
					<tr><td>📖 指点迷津（大牛拒稿）</td><td>每次想idea+1分</td></tr>
					<tr><td>📚 学习新知识</td><td>对应操作+1分</td></tr>
				</table>
			</section>
			
			<section>
				<h4>⏱️ 临时Buff（使用后消失）</h4>
				<table class="guide-source">
					<tr>
						<th scope="col">来源</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>📖 看论文</td><td>下次想idea+1分起，每读满10次，下一档多加1分</td></tr>
					<tr><td>🌟 著名学者交流</td><td>下次想idea×1.25</td></tr>
					<tr><td>🏢 企业交流</td><td>下次做实验×1.25</td></tr>
					<tr><td>🤝 同学合作</td><td>下次做实验+5分</td></tr>
					<tr><td>👨‍🎓 师兄指导</td><td>下次想idea+10分</td></tr>
					<tr><td>💡 开会广泛交流</td><td>下次想idea多想3次</td></tr>
					<tr><td>🔬 开会同行交流</td><td>下次做实验多做3次</td></tr>
					<tr><td>🤝 同门互挂</td><td>下篇会议中稿的引用倍率+1</td></tr>
				</table>
			</section>
			
			<section>
				<h4>🤖 本月订阅Buff（月末消失）</h4>
				<table class="guide-price">
					<tr>
						<th scope="col">商品</th>
						<th scope="col">价格</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>Gemini订阅</td><td class="guide-value">2金</td><td>本月想idea <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>GPT订阅</td><td class="guide-value">3金</td><td>本月做实验 <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>Claude订阅</td><td class="guide-value">3金</td><td>本月写论文 <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>租GPU服务器</td><td class="guide-value">2金</td><td>本月做实验多做1次且分数+1</td></tr>
				</table>
			</section>
			
			<section>
				<h4>😰 Debuff（负面效果）</h4>
				<table class="guide-effects">
					<tr>
						<th scope="col">名称</th>
						<th scope="col">触发条件</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>💫 灵感枯竭</td><td>想idea每累计5次</td><td>下次想idea首次生成分÷2</td></tr>
					<tr><td>🔥 主机发烫</td><td>做实验每累计5次</td><td>下次做实验首次生成分÷2</td></tr>
					<tr><td>✏️ 无从下笔</td><td>写论文每累计5次</td><td>下次写论文首次生成分÷2</td></tr>
					<tr><td>😴 松懈</td><td>连续中稿 3篇</td><td>本月三种论文行动的首次生成分÷2</td></tr>
					<tr><td>😈 被偷idea</td><td>同门学术交流时社交不足6</td><td>下次想idea首次生成分÷2</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					💡 疲劳和被偷idea会在下次对应行动后消失。松懈换月自动解除。生成分减半仍有保底。
				</div>
			</section>
			
			<section>
				<h4>💡 Buff系统设计思路</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>叠加机制</strong>：同类型buff会叠加，乘法buff叠加为加法（两个×1.25 = ×1.5）</li>
					<li><strong>成就追踪</strong>：触发所有类型buff可获得"Buff之神"成就</li>
					<li><strong>策略性消耗</strong>：临时buff需要规划何时使用，配合订阅buff效果更佳</li>
					<li><strong>平衡设计</strong>：强力buff通常有消耗代价或获取条件</li>
				</ul>
			</section>
		</div>`;
					break;
					
				case 'characters':
					title = '👥 角色与觉醒系统';
					content = `
		<div>
			<section>
				<h4>☀️ 正位角色一览</h4>
				<div class="guide-roles">
					${characters.map(c => `
					<div style="padding:8px;margin-bottom:6px;border-left:3px solid var(--primary-color);">
						<div class="guide-role-name">
							<strong>${c.icon} ${c.name}</strong>
							<span style="color:var(--text-secondary);">${c.bonus}</span>
						</div>
						<div class="guide-awaken">
							⚡ 转博觉醒【${c.awakenName}】：${c.awakenDesc}
						</div>
						${c.hiddenAwakenName ? `
						<div class="guide-awaken hidden-choice">
							⚙️ 隐藏觉醒【${c.hiddenAwakenName}】：${c.hiddenAwakenDesc}
						</div>` : ''}
					</div>`).join('')}
				</div>
			</section>
			
			<section>
				<h4>🌑 逆位角色一览</h4>
				<div class="guide-roles reversed">
					${characters.filter(c => c.reversed).map(c => `
					<div style="padding:8px;margin-bottom:6px;border-left:3px solid #9b59b6;">
						<div class="guide-role-name">
							<strong>${c.reversed.icon} ${c.reversed.name}</strong>
						</div>
						<div style="color:var(--text-secondary);margin-top:2px;">${c.reversed.bonus}</div>
						<div class="guide-awaken">
							⚡ 逆位觉醒【${c.reversed.awakenName}】：${c.reversed.awakenDesc}
						</div>
					</div>`).join('')}
				</div>
			</section>
			
			<section>
				<h4>⚙️ 隐藏觉醒触发条件</h4>
				<table>
					<tr>
						<th scope="col">角色</th>
						<th scope="col">隐藏觉醒条件</th>
					</tr>
					<tr><td>大多数</td><td>转博时科研、社交、好感都≤5</td></tr>
					<tr><td>院士转世</td><td>转博时无A类和B类论文</td></tr>
					<tr><td>社交达人</td><td>转博时社交≤9</td></tr>
					<tr><td>富可敌国</td><td>转博时金币≤3</td></tr>
					<tr><td>导师子女</td><td>转博时好感度≤9</td></tr>
					<tr><td>天选之人</td><td>转博时科研=社交=好感（三项相等）</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					💡 满足条件时可在普通觉醒和隐藏觉醒之间选择
				</div>
			</section>
			
			<section>
				<h4><span class="gold-icon">👤</span> 真·大多数（隐藏角色）</h4>
				<div>
					<div>
						<strong>解锁条件</strong>：6个角色的正位和逆位都要博士毕业，共12次。使用诅咒或祝福的局不计入解锁进度。<br><br>
						<strong>角色特点</strong><br>
						• 开局没有额外属性加成。<br>
						• 转博觉醒「往昔荣光」，持有的成就币翻倍。<br><br>
						<strong>🏆 博士毕业时按以下顺序判定</strong><br>
						• 真·诺奖之始：发表过Nature正刊。<br>
						• 真·投身科研：总引用≥1000。<br>
						• 真·博士毕业：已发表≥3篇论文。<br>
						• 真·感受生活：本局获得≥12项成就。<br><br>都没达到时是普通博士毕业。硕士毕业时若总引用不足1000，且有≥12项成就，也能达成「真·感受生活」。
					</div>
				</div>
			</section>
			
			<section>
				<h4>💡 角色选择建议</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>新手推荐</strong>：天选之人（全面发展）、院士转世（科研强势）</li>
					<li><strong>想快速毕业</strong>：院士转世（科研能力高，论文分数高）</li>
					<li><strong>想体验事件</strong>：社交达人（解锁更多选项）、导师子女（导师关系好）</li>
					<li><strong>想挑战高难度</strong>：逆位模式、真·大多数</li>
					<li><strong>隐藏觉醒流派</strong>：故意压低属性触发隐藏觉醒，获得独特能力</li>
				</ul>
			</section>
		</div>`;
					break;
					
				case 'strategy':
					title = '🎯 进阶策略攻略';
					content = `
		<div>
			<section>
				<h4>📈 开局策略（第1年）</h4>
				<div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>🎯 核心目标</strong>：科研分≥1（拿到第2年奖学金），属性提升到6
					</div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>📊 推荐节奏</strong>：<br>
						• 前3个月：看论文攒buff，科研能力低时想idea效率低<br>
						• 第4～6月：想idea、做实验、写论文，先备一篇C类稿。<br>
						• 第7～8月：准备好就投。审稿要4个月，别把时间算得太紧。<br>
						• 等审稿的时候，可以补SAN，或用空槽准备下一篇。
					</div>
					<div>
						<strong>⚠️ 注意事项</strong>：<br>
						• 优先把科研提到6（解锁第2论文槽）<br>
						• 社交提到6（解锁更多事件选项）<br>
						• 保持SAN值≥5，避免崩溃<br>
						• 金钱留3-5备用，应对突发事件
					</div>
				</div>
			</section>
			
			<section>
				<h4>📝 论文写作节奏</h4>
				<div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>🔄 单篇论文流程</strong>：<br>
						1. 看论文攒buff，AI订阅留到对应行动当月再买。<br>
						2. 想idea，留意这次能尝试几次。<br>
						3. 做实验，手头宽裕可以租或买GPU。<br>
						4. 补写作，也看看前两项有没有衰减。<br>
						5. 及时投稿，锁定本次送审的分数
					</div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>📊 分数分配建议</strong>：<br>
						• 尽量均衡，避免短板被恶意审稿人抓住<br>
						• idea稍高一点（大牛审稿人重视idea）<br>
						• 投稿前总分目标：A类≥70，B类≥45，C类≥30
					</div>
					<div>
						<strong>⏰ 时机选择</strong>：<br>
						• 在论文工作站打开「会议一览」，有统计时参考往届分数。<br>
						• 疲劳影响生成分。稿子已经写好，就不用为了消除疲劳推迟投稿。<br>
						• 想赶上当年转博，最晚第8月投稿，第12月出结果后再判定
					</div>
				</div>
			</section>
			
			<section>
				<h4>🔄 转博决策分析</h4>
				<div>
					<table>
						<tr>
							<th scope="col">时机</th>
							<th scope="col">导师基础要求</th>
							<th scope="col">建议</th>
						</tr>
						<tr><td>第2年12月</td><td>2～4分</td><td>属性好就转，否则等</td></tr>
						<tr><td>第3年12月</td><td>3～6分</td><td>最后机会，建议转</td></tr>
					</table>
					<div style="padding:8px;background:rgba(253,203,110,0.15);border-radius:6px;">
						<strong>💡 转博收益分析</strong>：<br>
						• 觉醒效果非常强力（属性翻倍/特殊能力）<br>
						• 博士工资更高（每月平均2.5～3.5金）<br>
						• 有更多时间冲击高成就<br>
						• 解锁更高级结局（青椒、学术之星、未来院士）
					</div>
				</div>
			</section>
			
			<section>
				<h4>🏆 成就攻略精要</h4>
				<div>
					<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>❤️ 喜结良缘</strong><br>
							<span>社交≥6结识异性学者，社交≥12再交流并接受表白</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>🎯 百发百中</strong><br>
							<span>前5次投稿全部命中</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>☕ 绝世咖啡</strong><br>
							<span>本局累计喝45杯冰美式，自动咖啡机冲泡的也算</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>🏆 全收集</strong><br>
							<span>中稿A,B,C的poster和oral共6类</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>🧒 天才少年</strong><br>
							<span>获得转博机会时，科研分已达博士毕业线</span>
						</div>
						<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
							<strong>🔥 火力全开</strong><br>
							<span>4篇论文同时在审</span>
						</div>
					</div>
				</div>
			</section>
			
			<section>
				<h4>⚠️ 常见失败原因</h4>
				<div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;margin-bottom:6px;">
						<strong>1. SAN值崩溃</strong><br>
						原因：连续高强度操作、逆位大多数的SAN减少翻倍<br>
						对策：保持SAN≥8，购买人体工学椅，适时休息
					</div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;margin-bottom:6px;">
						<strong>2. 金钱耗尽</strong><br>
						原因：过度消费、恋人开销、事件选择不当<br>
						对策：保持金钱≥3，打工补充，合理规划开支
					</div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;margin-bottom:6px;">
						<strong>3. 导师关系破裂</strong><br>
						原因：多次拒绝导师安排、教师节不送礼<br>
						对策：好感度低时多配合导师，送礼挽回
					</div>
					<div style="padding:8px;background:rgba(231,76,60,0.1);border-radius:6px;">
						<strong>4. 论文质量不足</strong><br>
						原因：科研能力太低、分数衰减、短板明显<br>
						对策：先提升科研能力，攒buff后集中写作
					</div>
				</div>
			</section>
			
			<section>
				<h4>🌑 逆位模式攻略</h4>
				<div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>怠惰之大多数</strong>：主动消耗SAN翻倍（觉醒后3倍），但每月回复+3（觉醒后+已损SAN的10%）<br>
						策略：减少消耗大的操作，利用高回复平衡
					</div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>愚钝之院士转世</strong>：科研=0，全论文槽<br>
						策略：靠转化获得金钱和SAN，多写论文获取转化收益
					</div>
					<div style="padding:8px;margin-bottom:6px;">
						<strong>贪求之富可敌国</strong>：觉醒前每月SAN和三项属性重置为1，三项属性的变化转为金币，每月再加3金。<br>
						觉醒后SAN仍重置为1，三项属性各扣20%（向下取整）换金币，每月金币+5%。每累计花6金，SAN和三项属性各+1。
					</div>
					<div>
						<strong>空想之天选之人</strong>：每月属性随机交换<br>
						策略：接受随机性，突破上限的属性会保留
					</div>
				</div>
			</section>
			
			<section>
				<h4>🎯 冲刺「未来院士」</h4>
				<div>
					<div style="padding:10px;">
						<strong>👑 未来院士路线</strong>：<br>
						要求：非真·大多数角色博士毕业，A类与S类合计≥5篇，总引用&gt;2000，已联合培养。发表过Nature正刊会优先进入「诺奖之始」。<br><br>
						<strong>关键节点</strong>：<br>
						1. 第1年：C类保底拿奖学金，社交提到6<br>
						2. 第2年：冲A类，多参加开会认识大牛<br>
						3. 科研达到12后，争取再和大牛深入合作两次。<br>
						4. 博士期：稳定产出A类，做好推广涨引用<br>
						5. 毕业前再对一次条件，2000次引用整还差1次！<br><br>
						<strong>核心策略</strong>：<br>
						• 科研能力尽快到18（开全槽）<br>
						• 开会必须亲自去，发展大牛关系<br>
						• 每篇A类都做完整推广（arxiv+GitHub+小红书）<br>
						• Best Paper论文优先发展（额外增加400%引用增速）
					</div>
				</div>
			</section>
		</div>`;
					break;

				case 'advisor':
					title = '👨‍🏫 导师系统';
					content = `
		<div>
			<section>
				<h4>👨‍🏫 导师类型一览</h4>
				<div style="color:var(--text-secondary);margin-bottom:8px;">
					首位固定为副教授，其余3位按表中概率抽取。表中是未加诅咒的毕业线和硕士、博士月薪。
				</div>
				<table class="guide-advisors">
					<tr>
						<th scope="col">类型</th>
						<th scope="col">概率</th>
						<th scope="col">硕士线</th>
						<th scope="col">博士线</th>
						<th scope="col">月薪<small>硕 / 博</small></th>
					</tr>
					<tr><td>📚 副教授</td><td class="guide-value">40%</td><td class="guide-value">≥1分</td><td class="guide-value">≥7分</td><td class="guide-value">1/2.5</td></tr>
					<tr><td>🎓 四级教授</td><td class="guide-value">25%</td><td class="guide-value">≥2分</td><td class="guide-value">≥9分</td><td class="guide-value">1/2.75</td></tr>
					<tr><td>⭐ 三级教授<small>四青</small></td><td class="guide-value">20%</td><td class="guide-value">≥2分</td><td class="guide-value">≥11分</td><td class="guide-value">1.25/3</td></tr>
					<tr><td>🌟 二级教授<small>杰青</small></td><td class="guide-value">10%</td><td class="guide-value">≥3分</td><td class="guide-value">≥13分</td><td class="guide-value">1.5/3.25</td></tr>
					<tr><td>🏅 一级教授<small>院士</small></td><td class="guide-value">5%</td><td class="guide-value">≥3分</td><td class="guide-value">≥15分</td><td class="guide-value">1.75/3.5</td></tr>
				</table>
				<div style="margin-top:6px;color:var(--text-secondary);">
					💡 工资按月发整金，小数攒满1金就发。例如月薪1.75金，每4个月依次发1、2、2、2金。
				</div>
			</section>

			<section>
				<h4>🎓 转博要求</h4>
				<table>
					<tr>
						<th scope="col">导师类型</th>
						<th scope="col">第2年转博</th>
						<th scope="col">第3年转博</th>
					</tr>
					<tr><td>📚 副教授</td><td class="guide-value">≥2分</td><td class="guide-value">≥3分</td></tr>
					<tr><td>🎓 四级教授</td><td class="guide-value">≥2分</td><td class="guide-value">≥3分</td></tr>
					<tr><td>⭐ 三级教授</td><td class="guide-value">≥3分</td><td class="guide-value">≥4分</td></tr>
					<tr><td>🌟 二级教授</td><td class="guide-value">≥3分</td><td class="guide-value">≥5分</td></tr>
					<tr><td>🏅 一级教授</td><td class="guide-value">≥4分</td><td class="guide-value">≥6分</td></tr>
				</table>
				<p class="guide-difficulty">💀「卷王标准」提高研二、研三的转博线，「毕业地狱」提高硕士、博士的毕业线。每层都加基础分的50%，叠加后向上取整。<br>例如副教授两项各选1层，研二、研三转博要3、5分，硕士、博士毕业要2、11分。</p>
			</section>

			<section>
				<h4>📊 导师特点分析</h4>
				<div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;margin-bottom:4px;">
						<strong>📚 副教授（推荐新手）</strong><br>
						毕业要求最低，但工资也最低。适合想要稳定毕业的玩家。
					</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;margin-bottom:4px;">
						<strong>🌟 二级/一级教授</strong><br>
						毕业要求极高，但工资丰厚。适合追求高难度挑战的玩家。
					</div>
				</div>
			</section>

			<section>
				<h4>💡 选择建议</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>新手</strong>：选择副教授或四级教授，毕业压力小</li>
					<li><strong>进阶</strong>：选择三级教授，平衡难度和收益</li>
					<li><strong>挑战</strong>：选择二级/一级教授，工资高但要求极高</li>
					<li><strong>逆位角色</strong>：建议选择副教授，降低Game Over风险</li>
				</ul>
			</section>
		</div>`;
					break;

				case 'shop':
					title = '🛒 天赋与商店';
					content = `
		<div>
			<section>
				<h4>⭐ 在哪看天赋？</h4>
				<p>在行动区点「天赋」，可查看角色觉醒、关系和装备效果。各页会列出获得条件或当前进度。买齐工位装备，还能提高论文保底。</p>
			</section>
			<section>
				<h4>🏪 普通商店（金币）</h4>
				<table class="guide-price">
					<tr>
						<th scope="col">商品</th>
						<th scope="col">价格</th>
						<th scope="col">效果</th>
					</tr>
					<tr><td>☕ 冰美式</td><td class="guide-value">2金</td><td>基础回复3 SAN，通常每月限买1杯</td></tr>
					<tr><td>🤖 Gemini订阅</td><td class="guide-value">2金</td><td>本月想idea <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>🤖 GPT订阅</td><td class="guide-value">3金</td><td>本月做实验 <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>🤖 Claude订阅</td><td class="guide-value">3金</td><td>本月写论文 <span class="guide-unit">SAN-1</span>，+5分</td></tr>
					<tr><td>💻 租GPU</td><td class="guide-value">2金</td><td>本月做实验多做1次且分数+1</td></tr>
					<tr><td>🖥️ 买GPU</td><td class="guide-value">10金</td><td>永久每次做实验多做1次且分数+1（可叠加）</td></tr>
					<tr><td>🪑 人体工学椅</td><td class="guide-value">10金</td><td>永久每月SAN+1</td></tr>
					<tr><td>⌨️ 机械键盘</td><td class="guide-value">8金</td><td>写论文基础消耗变为3 SAN，分数+1</td></tr>
					<tr><td>🖥️ 2K显示器</td><td class="guide-value">8金</td><td>永久看论文<span class="guide-unit">SAN-1</span>（原-2）</td></tr>
					<tr><td>☕ 咖啡机</td><td class="guide-value">5金</td><td>持有后每喝15杯，单杯多回1 SAN，最多多回2</td></tr>
					<tr><td>🚴 平把公路车</td><td class="guide-value">10金</td><td>每月<span class="guide-unit">SAN-1</span>，累计减少6后SAN上限+1</td></tr>
					<tr><td>🧥 羽绒服</td><td class="guide-value">8金</td><td>使冬季"寒风刺骨"debuff无效</td></tr>
					<tr><td>☂️ 遮阳伞</td><td class="guide-value">8金</td><td>使夏季"烈日当空"debuff无效</td></tr>
				</table>
				<div style="margin-top:6px;color:var(--text-secondary);">
					💡 永久物品按出售页标价回收。预购后，换月时SAN没满会买冰美式。想idea时买Gemini，做实验时买GPT、租GPU，写论文时买Claude。只买已勾选且付得起的项目。
				</div>
			</section>

			<section>
				<h4>🏆 成就商店（成就币）</h4>
				<div style="color:var(--text-secondary);margin-bottom:8px;">
					每局开局按历史成就数领取<strong>成就币</strong>。游戏中达成新成就也能获得奖励。
				</div>
				<div>
					<div style="margin-bottom:12px;">
						<strong>📊 可购买属性</strong>
						<table>
							<tr>
								<th scope="col">属性</th>
								<th scope="col">基础值</th>
								<th scope="col">说明</th>
							</tr>
							<tr><td>🧠 SAN值</td><td class="guide-value">+1</td><td>直接获得整数</td></tr>
							<tr><td>🔬 科研能力</td><td class="guide-value">+0.2</td><td>小数累积，满1实得</td></tr>
							<tr><td>👥 社交能力</td><td class="guide-value">+0.2</td><td>小数累积，满1实得</td></tr>
							<tr><td>❤️ 导师好感</td><td class="guide-value">+0.25</td><td>小数累积，满1实得</td></tr>
							<tr><td>💰 金币</td><td class="guide-value">+0.5</td><td>小数累积，满1实得</td></tr>
						</table>
					</div>
					<div style="margin-bottom:12px;">
						<strong>⚡ 年份倍率</strong>
						<div style="color:var(--text-secondary);margin-top:4px;">
							第N年 = 基础值 × N倍（最高×5倍）<br>
							例：第3年购买科研 = 0.2 × 3 = +0.6
						</div>
					</div>
					<div>
						<strong>💰 购买成本</strong>
						<div style="color:var(--text-secondary);margin-top:4px;">
							每次消耗（n² + n + 2）÷ 2 枚成就币，n 是本局已购买次数。<br>
							前7次依次花 ${achievementCostSequence().join(" → ")} 枚。<br>
							<span style="color:var(--warning-color);">⚠️ 所有属性共用购买次数。</span>
						</div>
					</div>
				</div>
			</section>

			<section>
				<h4>💡 购买建议</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>成就商店</strong>：第5年起达到最高倍率，急需的属性可以提前买</li>
					<li><strong>SAN值</strong>：直接获得整数，适合应急</li>
					<li><strong>其他属性</strong>：需要累积满1才实得，适合长期规划</li>
					<li><strong>成本控制</strong>：前几次购买较便宜，后期成本急剧增加</li>
				</ul>
			</section>
		</div>`;
					break;

				case 'journal':
					title = '📰 期刊与Nature论文';
					content = `
		<div>
			<section>
				<h4>📈 论文槽升级系统</h4>
				<div style="color:var(--text-secondary);margin-bottom:8px;">
					发表A类会议论文后，对应槽位可升级为<strong>期刊槽</strong>
				</div>
				<div style="padding:8px;margin-bottom:6px;">
					<strong>普通槽</strong> → 可投：A/B/C类会议，底稿的idea和实验分每月衰减
				</div>
				<div style="padding:8px;background:linear-gradient(135deg,rgba(155,89,182,0.2),rgba(142,68,173,0.2));border-radius:6px;">
					<strong style="color:#9b59b6;">期刊槽</strong> → <strong>只能</strong>投Nature系列，<strong>送审后</strong>分数不再衰减
				</div>
				<div style="margin-top:8px;color:var(--danger-color);">
					⚠️ 升级后无法恢复为普通槽，且不能再投ABC会议
				</div>
			</section>

			<section>
				<h4>🏆 Nature系列论文</h4>
				<table class="guide-journals">
					<tr>
						<th scope="col">类型</th>
						<th scope="col">科研分</th>
						<th scope="col">送审 / 接收</th>
						<th scope="col">OA费</th>
					</tr>
					<tr><td>📚 Nature子刊</td><td class="guide-value">10分</td><td class="guide-value">100 / 250分</td><td class="guide-value">10金</td></tr>
					<tr><td>🏆 Nature正刊</td><td class="guide-value">25分</td><td class="guide-value">150 / 500分</td><td class="guide-value">20金</td></tr>
				</table>
				<div style="margin-top:8px;color:var(--text-secondary);">
					💡 总分 = 三项分数的几何平均数 × 3，向下取整。正刊送审后可以继续修改，也能在250分时付10金转投子刊。
				</div>
			</section>

			<section>
				<h4>📐 期刊槽特点</h4>
				<div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;margin-bottom:4px;">
						📖 <strong>送审前</strong>：idea和实验照常衰减，写作不衰减
					</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;margin-bottom:4px;">
						✅ <strong>接收发表</strong>：修改达标并支付OA费后即可发表
					</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;margin-bottom:4px;">
						🎯 <strong>只能投期刊</strong>：升级后不能再投ABC会议
					</div>
					<div style="padding:6px;background:var(--card-bg);border-radius:4px;">
						🏆 <strong>高科研分</strong>：子刊10分，正刊25分
					</div>
				</div>
			</section>

			<section>
				<h4>💡 冲击Nature的建议</h4>
				<ul style="margin:0;padding-left:20px;">
					<li><strong>前提条件</strong>：先在该槽位发表A类论文，然后升级为期刊槽</li>
					<li><strong>分数积累</strong>：达到门槛就可以先送审，进入修改阶段后再慢慢打磨</li>
					<li><strong>分数目标</strong>：子刊需要250分，正刊需要500分</li>
					<li><strong>Buff组合</strong>：AI订阅+大牛联培+设备buff有助于提高分数</li>
					<li><strong>结局解锁</strong>：博士毕业时发表过Nature正刊，优先解锁"诺奖之始"结局</li>
				</ul>
			</section>
		</div>`;
					break;

				default:
					title = '❓ 未知类型';
					content = '<p>请选择有效的说明类型。</p>';
			}
			
			showModal(title, `<div class="guide-reading" data-topic="${type}">${content}</div>`, [{ text: '关闭', class: 'btn-primary', action: closeModal }]);

			// 长攻略可从底部直达小节。目录直接取自正文标题，避免维护两份名称。
			const body = document.getElementById('modal-content');
			const headings = body.querySelectorAll('.guide-reading section > h4');
			if (headings.length < 2) return;
			const jump = document.createElement('select');
			jump.className = 'guide-jump';
			jump.setAttribute('aria-label', '跳到章节');
			jump.add(new Option('跳到章节', ''));
			headings.forEach((heading, index) => jump.add(new Option(heading.textContent.trim(), index)));
			jump.onchange = () => {
				const heading = headings[jump.value];
				if (!heading) return;
				body.scrollTop += heading.getBoundingClientRect().top - body.getBoundingClientRect().top - parseFloat(getComputedStyle(body).paddingTop);
				jump.value = '';
			};
			document.getElementById('modal-buttons').prepend(jump);
		}

