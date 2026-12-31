---
title: 每日认知拓展 · Day 3｜卡尔曼滤波与 LQR 的对偶性
date: '2027-01-01'
tags:
  - 每日认知拓展
  - 控制理论
description: 同一个 Riccati 方程，两个面孔：滤波与控制如何通过对偶映射互相翻译，又不完全等价。
---
> 日期：2027-01-01 ｜ 主题：**卡尔曼滤波与 LQR 的对偶性：同一个数学对象的两个面孔** ｜ 难度：中（与 Day 1、Day 2 持平，向“统一框架”推半步）
> 阅读约 12 分钟 + 作答约 8 分钟

## 今天的“最近发展区”在哪

前两天的楼梯已经搭好：Day 1 告诉你控制器里要放扰动模型（内模原理），Day 2 让你算清了观测器带宽的三笔账（噪声、模型误差、采样延迟）。你也亲手搭过 PMSM 负载转矩的龙伯格观测器，会写状态空间 $\dot x=Ax+Bu$，会配极点，知道分离原理。

今天要往上走一级：**LQR 和卡尔曼滤波看起来是两个问题——一个设计控制器，一个设计估计器——但它们在数学上是同一个问题，只是“转置”了一下。** Kalman 在 1960 年的原始论文里就写下了这句话：滤波问题是无噪声调节器问题的对偶（见 [Kalman, 1960](https://doi.org/10.1115/1.3662552)）。[5]

但“对偶”到底对偶了什么？它承诺了什么？**又不承诺什么？** 这是今天的核心。你的 ZPD 就在这条分界线上：数学上的一行代换很容易写，难的是说清楚这一行代换在工程上能帮你省什么、不能帮你省什么。

## 一、两个问题，长得不一样

先把两个问题并排放在桌上。

**LQR（线性二次调节器）**：系统 $\dot x=Ax+Bu$，找一个反馈 $u=-Kx$，使代价

$$J=\int_0^\infty \left(x^T Q x+u^T R u\right)dt$$

最小。$Q\ge 0$ 惩罚状态偏离，$R>0$ 惩罚控制能量。解是代数 Riccati 方程（CARE）：

$$A^T P+P A-P B R^{-1}B^T P+Q=0,\qquad K=R^{-1}B^T P.$$

**卡尔曼滤波**：系统 $\dot x=Ax+Bu+w$，测量 $y=Cx+v$，$w,v$ 是零均值白噪声，强度分别为 $W$ 和 $V$。找估计器 $\dot{\hat x}=A\hat x+Bu+H(y-C\hat x)$，使估计误差的协方差最小。解是滤波代数 Riccati 方程（FARE）：

$$A\Sigma+\Sigma A^T-\Sigma C^T V^{-1}C\Sigma+W=0,\qquad H=\Sigma C^T V^{-1}.$$

把两个方程上下对齐看：$A^T P+PA$ 对 $A\Sigma+\Sigma A^T$；$-PBR^{-1}B^TP$ 对 $-\Sigma C^TV^{-1}C\Sigma$；$Q$ 对 $W$；$R$ 对 $V$。**没有一个项是“新”的，只是 $A$ 转了置，$B$ 换成了 $C^T$，$Q/R$ 换成了 $W/V$。** 这不是巧合，是对偶映射的直接结果（见 [MIT OCW 2.154 教材](https://ocw.mit.edu/courses/2-154-maneuvering-and-control-of-surface-and-underwater-vehicles-13-49-fall-2004/mit2_154_f04_coursetextbook.pdf) 第 20 章的对偶表）。[16]

## 二、对偶映射：一张表说清

把上面那个“看起来像”变成严格的“可以互相翻译”，需要一张对照表。MIT OCW 的教材把它列得很清楚[16]，Stengel 的 LQG 讲义也给出了同样的结构（见 [Stengel, MAE 546](https://stengel.mycpanel.princeton.edu/MAE546Seminar24.pdf)）。[17]

| LQR（控制） | 卡尔曼滤波（估计） |
|---|---|
| $A$ | $A^T$ |
| $B$ | $C^T$ |
| $Q$（状态惩罚） | $W$（过程噪声强度） |
| $R$（控制惩罚） | $V$（测量噪声强度） |
| $P$（Riccati 解） | $\Sigma$（误差协方差） |
| $K=R^{-1}B^TP$ | $H^T=V^{-1}C\Sigma$ |

读法是：**如果你有一个能解 LQR 的求解器，把它喂给对偶系统 $(A^T,C^T,W,V)$，它吐出来的就是卡尔曼增益的转置。** 反过来也一样。CMU 的讲义把这句话写得更直白：卡尔曼滤波是 $(A,C,W,V)$ 的 LQR，只是把 $L^T$ 放在 $K$ 的位置上（见 [CMU 16-899 讲义](http://www.cs.cmu.edu/afs/cs/project/ACRL/www/LectureNotes/16899C_lecture13.llindzey.pdf)）。[18]

但这里有一个**容易被忽略的细节**：时间方向是反的。LQR 的 Riccati 方程在有限时域里是从终端时间**向后**积分的；卡尔曼滤波的 Riccati 方程是从初始时刻**向前**积分的。稳态时两者都收敛到常数矩阵，方向差异被抹平；但在有限时域里，这个差异是真实的。[18]

**反问**：既然 $A\to A^T$、$B\to C^T$ 这么简单，为什么教科书不干脆说“控制和滤波是同一个问题”？

因为**对偶不是相同**。转置改变的是数学结构，不改变物理含义。下面一节专门拆这句话。

## 三、对偶性承诺了什么

对偶性最直接的工程价值，是把一个问题的**存在性条件和稳定性保证**翻译成另一个问题的对应物。

**第一，能控/能观的对偶。** 线性系统理论里最基本的对偶是：系统 $(A,C)$ 能观，当且仅当其对偶系统 $(A^T,C^T)$ 能控。Kalman 在 1960 年代建立的这组关系，是后来所有对偶性讨论的起点（见 [IEEE TAC 2025 综述](https://ieeexplore.ieee.org/document/10930508) 对 Kalman 原始对偶定理的回顾）。[8] 落到设计上：LQR 要求 $(A,B)$ 能稳，卡尔曼滤波要求 $(A,C)$ 能检测（不能观的部分渐近稳定）——**这两个条件是对偶的**。你在 Day 2 里熟悉的“能观性”，在这里和“能控性”站到了同一张桌子的两边。

**第二，稳定性保证的对偶。** MIT OCW 的教材指出：只要对象完全能观，卡尔曼滤波保证标称误差动态 $A-HC$ 稳定；这**对偶于** LQR 在 $(A,B)$ 能控时保证 $A-BK$ 稳定。[16] 换句话说，你在 LQR 里学过的“能控就能稳”，在滤波里有一个逐字对应的版本：“能观就能稳”。

**第三，鲁棒性保证的对偶（这一点常被忽略）。** 同一个来源指出：LQR 回路具有至少 $60^\circ$ 的相位裕度和无限增益裕度；**卡尔曼滤波回路在同样条件下也享有对偶的鲁棒性保证**——对所有通道一起或单独成立。[16] 这解释了为什么在 LQG 里，尽管观测器会引入额外动态，卡尔曼滤波本身的回路仍然比随便配极点的龙伯格观测器“更规矩”。但注意：这是**滤波器回路**的保证，不是整个 LQG 闭环的保证。Day 2 里 Doyle 的结论——LQG 闭环可以没有保证裕度——仍然成立，两者不矛盾。

## 四、对偶性不承诺什么

**第一，对偶性不承诺“控制问题等于滤波问题”。** MIT OCW 的教材特意提醒：控制问题等价的是**平滑（smoothing）**问题，不是滤波问题。[16] 滤波是“用截至当前的信息估计当前状态”，平滑是“用全部信息（包括未来测量）估计过去状态”。LQR 的“向后看”在时间方向上更接近平滑，而不是滤波。这个区别在有限时域里会真实地影响设计，不能因为稳态方程长得像就把它抹掉。

**第二，对偶性不承诺“Q/R 和 W/V 的工程含义可以互换”。** $Q$ 是你**希望**状态怎样（性能权重），$W$ 是过程噪声**实际**怎样（物理扰动）。你可以把 $Q$ 调大来“要求”更快的响应，但你不能把 $W$ 调大来“假装”有更大的扰动——$W$ 应该反映真实的模型不确定性。对偶表告诉你数学上怎么翻译，不告诉你物理上该取什么值。这个区别在 Day 2 的噪声账里已经埋下了伏笔：观测器带宽的代价来自 $H$ 的噪声增益，而 $H$ 由 $\Sigma C^T V^{-1}$ 决定；你调 $V$ 等于在说“我信不信传感器”，调 $W$ 等于在说“我信不信模型”。**对偶性把这两个旋钮和 LQR 的 $Q/R$ 放进了同一个数学形式，但没有替你做工程判断。**

**第三，对偶性不承诺非线性情形自动成立。** 上面所有讨论都限于线性、高斯、已知噪声统计的设定。PMSM 的无传感器 EKF 在每一步都要线性化，对偶性只在**局部线性化模型**上成立；一旦工作点跑远，线性对偶的保证不能直接搬过去。这也是为什么 EKF 的调参至今仍是一个有工程经验的活（见 [Bolognani et al., 2003](https://doi.org/10.1109/tia.2003.818991) 对 EKF 协方差矩阵选择的讨论）。[20]

## 五、工程案例：PMSM 无传感器 EKF 的 Q/R 调参

把上面的对偶表拿到你的电机控制场景里。

PMSM 无传感器 EKF 的典型做法是：以定子电流和转子位置/转速为状态，用电流和电压测量做观测，在每一步线性化，然后跑卡尔曼滤波。EKF 最让人头疼的调参问题是**协方差矩阵 $Q$（过程噪声）和 $R$（测量噪声）怎么选**。Bolognani 等人的论文明确指出，这是 EKF 从研究原型走向产品时“主要且仍未解决”的问题，他们用归一化方法来替代试错（见 [Bolognani et al., 2003](https://doi.org/10.1109/tia.2003.818991)）。[20] 更早的经典工作已经展示了 EKF 在 PMSM 无传感器驱动中同时估计转速和转子位置（见 [Bolognani et al., 1999](https://doi.org/10.1109/41.744410)）。[13]

对偶性在这里能帮你什么？

**它把“调 $Q/R$”变成了“调 LQR 的 $Q/R$ 的镜像”。** 在 LQR 里，$Q$ 大、$R$ 小 → 控制增益 $K$ 大 → 闭环快，但控制能量大、对噪声敏感；$Q$ 小、$R$ 大 → 增益小 → 慢而温和。在对偶的卡尔曼滤波里，$W$ 大、$V$ 小 → 滤波器增益 $H$ 大 → 更信测量、估计带宽高，但测量噪声更容易进来；$W$ 小、$V$ 大 → $H$ 小 → 更信模型、带宽低，但对模型误差更敏感。**这不是类比，是同一个 Riccati 方程在转置后的同一套单调性。** MIT OCW 的教材把极限情形写得很清楚：$V\ll W$（好传感器、大扰动）时 $H$ 很大，对偶于“廉价控制”问题；$V\gg W$（差传感器、小扰动）时 $H$ 很小，对偶于“昂贵控制”问题。[16]

**反例**：如果你把 EKF 的 $W$ 调得很大、$V$ 调得很小，以为“这样滤波器反应快”，你确实会得到一个带宽很高的估计器——但代价和 Day 2 算过的完全一样：电流测量噪声和位置量化噪声会以更高的增益进入估计，转子位置估计会抖，转矩给定会抖。对偶性没有消除这笔代价，它只是让你**提前在 LQR 的语境里见过这笔代价长什么样**。

## 六、三个跨学科回声

1. **数学中的对偶**：线性规划有原问题与对偶问题，电路有对偶网络（串联↔并联、电压↔电流）。对偶性的普遍模式是：**把“输入”和“输出”的角色交换，把“约束”和“目标”的角色交换，然后发现同一个数学结构在另一边重现。** 控制与估计的对偶是这条模式在线性系统里的一个特例。[8]

2. **信息与控制**：卡尔曼滤波的 $\Sigma$ 是“不确定性”的度量，LQR 的 $P$ 是“代价”的度量。对偶表把 $W$ 和 $Q$ 放在同一列、$V$ 和 $R$ 放在同一列，暗示**过程噪声的不确定性与状态惩罚的代价在数学上扮演对偶角色**——一个说你“不知道什么”，一个说你“在意什么”。这不是说它们物理相同，而是说最优化的结构把它们放在了对称的位置上。[16]

3. **无源性/能量视角**：LQR 的 Riccati 解 $P$ 可以读成一个存储函数（$x^T P x$ 沿闭环轨迹下降），卡尔曼滤波的 $\Sigma$ 读成误差协方差。无源性控制里“能量整形 + 阻尼注入”的思想，与 Riccati 方程里“$Q$ 提供耗散、$R$ 限制注入”的结构有形式上的呼应；但这不是同一个定理，只是同一种“用二次型写稳定性”的语言。真正把能量视角和无源性严格结合起来的是另一条路线（见 [Guerrero-Ramirez 等关于电机无源性控制的工作](https://www.tandfonline.com/doi/abs/10.1080/09377255.2021.1944570) 所代表的 PBC 文献），今天不展开，留作后续候选。

## 七、今天可以带走的 3 句话

1. **LQR 和卡尔曼滤波共享同一个代数 Riccati 方程，通过对偶映射 $A\to A^T$、$B\to C^T$、$Q\to W$、$R\to V$ 互相翻译。** 一个求解器可以同时服务两个问题（[Kalman, 1960](https://doi.org/10.1115/1.3662552)；[MIT OCW](https://ocw.mit.edu/courses/2-154-maneuvering-and-control-of-surface-and-underwater-vehicles-13-49-fall-2004/mit2_154_f04_coursetextbook.pdf)）。[5][16]
2. **对偶性承诺的是数学结构和稳定性/鲁棒性保证的对应，不承诺物理含义的等同，也不承诺有限时域里时间方向的无差别。** 控制问题对偶的是平滑，不是滤波；$Q/R$ 是“在意什么”，$W/V$ 是“不知道什么”。[16]
3. **工程上，对偶性最大的用处是“借直觉”：** 你在 LQR 里对 $Q/R$ 的单调性直觉，可以直接翻译成卡尔曼滤波里 $W/V$ 对带宽和噪声的直觉——但 Day 2 的代价账仍然要照算。[16][20]

## 八、三个检验问题（先作答，再看末尾答案）

**第 1 题（标量对偶，算一遍）**
标量系统 $\dot x=ax+bu$，LQR 代价 $\int(qx^2+ru^2)dt$；对偶的标量卡尔曼滤波：$\dot x=ax+w$，$y=x+v$，$E[w^2]=W$，$E[v^2]=V$。
（a）写出 LQR 的代数 Riccati 方程和增益 $K$（用 $a,b,q,r$ 表示）。
（b）写出卡尔曼滤波的 Riccati 方程和增益 $H$（用 $a,W,V$ 表示）。
（c）说明如何从 LQR 的解直接写出卡尔曼滤波的解（给出变量替换）。

**第 2 题（对偶性的边界）**
判断下列说法是否正确，并各用一句话说明理由：
（a）“LQR 和卡尔曼滤波是同一个问题，所以 LQR 的 $Q$ 和卡尔曼的 $W$ 可以取相同的数值。”
（b）“只要 $(A,C)$ 能观，卡尔曼滤波就保证误差动态稳定，这和 LQR 的能控性保证是对偶的。”
（c）“在有限时域里，LQR 的 Riccati 方程和卡尔曼滤波的 Riccati 方程时间方向相同。”

**第 3 题（迁移到 PMSM 无传感器 EKF）**
在你的 PMSM 无传感器 EKF 中，如果把过程噪声协方差 $W$（或离散 $Q$）调大、测量噪声协方差 $V$（或离散 $R$）调小：
（a）滤波器增益 $H$ 会变大还是变小？估计器带宽会怎样？
（b）这会对偶于 LQR 中的什么操作？会带来什么代价（用 Day 2 的语言说）？
（c）Bolognani 等人（2003）指出的 EKF 调参主要困难是什么？

---

## 参考答案与评分要点（做完再看）

**第 1 题**
（a）$2ap-p^2b^2/r+q=0$（即 $a p+p a-p b r^{-1}b p+q=0$），$K=r^{-1}bp$。
（b）$2a\sigma-\sigma^2/V+W=0$，$H=\sigma/V$。
（c）做替换 $a\to a$（标量转置不变），$b\to 1$（因为 $C=1$，$C^T=1$），$q\to W$，$r\to V$，$p\to\sigma$，则 LQR 方程变为 $2a\sigma-\sigma^2/V+W=0$，与卡尔曼方程一致；$K$ 的对应物是 $H$（标量下 $H^T=H$）。
评分：(a) 方程 1 分、增益 0.5 分；(b) 方程 1 分、增益 0.5 分；(c) 替换关系 1 分。

**第 2 题**
（a）错误。对偶是数学结构上的对应，$Q$ 是性能权重（你“在意”什么），$W$ 是过程噪声强度（物理扰动/模型不确定性“实际”多大），工程含义不同，数值不能随意互换。
（b）正确。滤波的稳定性保证（能观 $\Rightarrow$ $A-HC$ 稳定）对偶于 LQR 的能控性保证（能控 $\Rightarrow$ $A-BK$ 稳定）。
（c）错误。LQR 的 Riccati 方程在有限时域里从终端时间向后积分，卡尔曼滤波从初始时刻向前积分；只有稳态时才都收敛到常数矩阵，方向差异消失。
评分：每题判断 1 分 + 理由 1 分，共 6 分；若只判断不说明理由，该小题最多 0.5 分。

**第 3 题**
（a）$H=\Sigma C^T V^{-1}$，$V$ 变小、$W$ 变大 → $\Sigma$ 变大 → $H$ 变大；估计器带宽升高，更信测量、更不信模型。
（b）对偶于 LQR 中 $Q$ 调大、$R$ 调小（“廉价控制”）：控制增益 $K$ 变大、闭环更快，但控制能量和对噪声的敏感性上升。代价是 Day 2 算过的观测器噪声放大：测量噪声以更高增益进入估计，转子位置/转速估计抖动，进而引起电流/转矩给定抖动。
（c）EKF 协方差矩阵（$Q$、$R$ 或 $W$、$V$）的选择缺乏系统方法，通常靠试错；Bolognani 等人用归一化方法来替代试错，使 EKF 更接近产品化。
评分：(a) 方向 1 分 + 带宽 0.5 分；(b) 对偶操作 1 分 + 代价 1 分；(c) 困难描述 1 分。

**难度校准**：三题 ≥5 分 → 下一天进入“内模控制（IMC）与史密斯预估”；3–5 分 → 下一天巩固“对偶表 + Riccati 方程的手算”；<3 分 → 先重做第 1 题和 Day 2 第 3 题，再前进。

---

## 参考来源

[1] Kalman, R. E. (1960). A new approach to linear filtering and prediction problems. *Journal of Basic Engineering*, 82(1), 35–45. <https://doi.org/10.1115/1.3662552> — 摘要明确指出“The filtering problem is shown to be the dual of the noise-free regulator problem”。

[2] Stengel, R. F. (1994). *Optimal Control and Estimation*. Dover. 目录与章节结构（含 4.5 节 Duality）可核实于美国国会图书馆目录：<https://catdir.loc.gov/catdir/enhancements/fy1318/94020406-t.html>

[3] Stengel, R. F. (2018). *Linear-Quadratic-Gaussian Controllers*. Princeton University MAE 546 seminar notes. <https://stengel.mycpanel.princeton.edu/MAE546Seminar24.pdf> — 分离性质与确定性等价的表述（“LQG control is certainty-equivalent”）。

[4] MIT OpenCourseWare. *2.154 Maneuvering and Control of Surface and Underwater Vehicles* (Fall 2004), course textbook, Chapter 20: Kalman Filter. <https://ocw.mit.edu/courses/2-154-maneuvering-and-control-of-surface-and-underwater-vehicles-13-49-fall-2004/mit2_154_f04_coursetextbook.pdf> — 第 20 章给出 LQR 与卡尔曼滤波的对偶表、稳态 Riccati 方程、$60^\circ$ 相位裕度与无限增益裕度的对偶表述，以及“控制对偶于平滑而非滤波”的提醒。

[5] Carnegie Mellon University. *16-899C Lecture 13: Estimation*. <http://www.cs.cmu.edu/afs/cs/project/ACRL/www/LectureNotes/16899C_lecture13.llindzey.pdf> — 第 3.1 节 KF/LQR Duality，给出对偶变量对应表与时间方向差异。

[6] IEEE Transactions on Automatic Control (2025). Duality Between Controllability and Observability for Target Control and Estimation in Networks. <https://ieeexplore.ieee.org/document/10930508> — 引言回顾 Kalman 的能控/能观对偶定理与分离原理。

[7] Bolognani, S., Oboe, R., & Zigliotto, M. (1999). Sensorless full-digital PMSM drive with EKF estimation of speed and rotor position. *IEEE Transactions on Industrial Electronics*, 46(1), 184–191. <https://doi.org/10.1109/41.744410>

[8] Bolognani, S., Tubiana, L., & Zigliotto, M. (2003). Extended Kalman filter tuning in sensorless PMSM drives. *IEEE Transactions on Industry Applications*, 39(6), 1741–1747. <https://doi.org/10.1109/tia.2003.818991> — 讨论 EKF 协方差矩阵选择这一“主要且仍未解决”的调参问题。

[9] Ding, W. (2024). A review of sensorless permanent magnet synchronous motors with adaptive observer. *MATEC Web of Conferences*, 404, 02011. <https://doi.org/10.1051/matecconf/202440402011> — 综述包含 EKF 在 PMSM 无传感器控制中的应用。

[10] Vygotsky, L. S. (1978). *Mind in Society: The Development of Higher Psychological Processes*. Harvard University Press. ZPD 定义见第 6 章。可核实于：<https://archive.org/details/levs.vygotskymindinsocietythedevelopmentzlib.org>
