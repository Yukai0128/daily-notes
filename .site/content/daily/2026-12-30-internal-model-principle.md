---
title: "每日认知拓展 · Day 1｜内模原理"
date: 2026-12-30
tags:
  - 每日认知拓展
  - 控制理论
description: "从 PI 积分器到内模原理：扰动生成器、谐振控制、水床效应与跨学科回声，附三道检验题。"
---

> 日期：2026-12-30 ｜ 主题：**内模原理（Internal Model Principle）** ｜ 难度：中
> 阅读约 12 分钟 + 作答约 8 分钟

## 今天的“最近发展区”在哪

你的学习记录里有这些坐标：用过 PI、积分分离与抗积分饱和；知道状态空间、零极点与特征值；还搭过龙伯格负载观测器。这说明你已经站在一个很好的位置——但你可能还没意识到，这几件工具背后站着同一条原理。

维果茨基把“最近发展区”（ZPD）定义为：**实际发展水平（独立解决问题的水平）与潜在发展水平（在成人引导或更有能力的同伴协作下能达到的水平）之间的距离**。[1] 支架式教学（scaffolding）一词就来自 Wood、Bruner 与 Ross 对“引导式问题解决”的经典研究：先给支撑，再逐步撤走。[2]

所以今天只向前一小步：**把“积分能消静差”从一条经验，升级成一条能解释谐振控制、观测器、甚至跨学科现象的原理。** 前三节是支架，最后的三个问题会把支架撤走。

## 一、先问一个“太简单”的问题

PI 控制里，积分项不断累加误差。为什么恒值扰动下，积分能消除稳态误差？

常见回答是：“因为积分会一直累加，直到误差为零。”

追问：**如果扰动不是恒值，而是 $d(t)=\sin(\omega t)$ 的正弦呢？**

积分器 $1/s$ 在频率 $\omega$ 处的增益是 $1/\omega$——有限值。有限环路增益只能把误差缩小一部分，不能变成 0。于是 PI 对恒值扰动可以做到零稳态误差，对正弦扰动却总会留下一个同频残差。

再追问：把增益调大呢？误差会更小，但仍不为 0；而带宽、噪声和相位裕度会先“报警”。

真正的问题在这里：**为什么偏偏是“积分”？它对恒值信号做了什么别的环节做不到的事？**

## 二、积分器不只是“累积”：它内含一个“恒值模型”

恒值信号 $d(t)=d_0$ 的动力学是 $\dot d=0$，生成它的“小系统”有特征根 $s=0$。积分器 $1/s$ 的极点也在 $s=0$。

这不是巧合：积分器“长出”了恒值信号的那根模态。当误差驱动积分器时，闭环为了让积分器状态不再增长，只能把误差压到 0。用频率的语言说：控制器在 $s=0$ 处把环路增益推到无穷大，灵敏度函数 $S(s)=1/(1+L(s))$ 在 $s=0$ 处变成 0，恒值扰动被短路了。

把这个想法一般化：

- 恒值：生成器 $\dot w=0$，特征多项式 $p(s)=s$；
- 斜坡：$\dot w_1=w_2,\ \dot w_2=0$，$p(s)=s^2$；
- 频率为 $\omega$ 的正弦：生成器特征根 $s=\pm j\omega$，$p(s)=s^2+\omega^2$。

$\dot w=Sw,\ d=Ew$ 这类“生成外部信号的小系统”叫**外系统（exosystem）**。[3][4]

**内模原理**（Francis & Wonham, 1976）说：在闭环稳定的前提下，要让系统对这类参考或扰动实现**鲁棒的渐近跟踪/抑制**（对象参数有小变化仍成立），控制器里必须含有该外部信号生成器的一个“副本”，并由误差来驱动它。[5]

换成 SISO 的传递函数语言：环路增益 $L(s)$ 的极点中必须包含生成器多项式 $p(s)$ 的根。若在 $s=\pm j\omega$ 处 $L\to\infty$，则 $S(s)\to 0$，该频率的扰动被精确抵消。

> 一句容易忽略的区分：**高增益是“逼近”，内模是“结构性精确”。** 前者只能在有限带宽上把误差压小；后者把灵敏度零点钉在扰动频率上。这正是为什么工程上费劲地“往控制器里塞模型”，而不是只把增益调大。

## 三、你其实已经用过它

- **PI 的积分器**：恒值负载扰动的内模（$s=0$）。
- **你的龙伯格负载观测器**：把负载转矩 $T_L$ 当作“慢变常量”——$\dot T_L\approx 0$——并扩展成状态；观测器本身就是被控对象的一个内模。Åström 与 Murray 也指出，带观测器的控制器整体“通过观测器包含了对象与环境的模型”。[6]
- **一句话**：你不是在“加一个积分”，你是在让控制器“学会扰动的形状”。

## 四、案例：电机里的 6 次谐波

三相 PMSM 的相电流里常见的 5、7 次谐波，变换到同步旋转的 $dq$ 坐标后，会集中表现为 **6 次谐波（频率 $6\omega_e$）**。[7]

- $dq$ 轴的 PI 只内模了恒值（$s=0$），对 $6\omega_e$ 的脉动“眼盲”；
- 按内模原理，在 PI 旁并联一个**调谐在 $6\omega_e$ 的谐振环节**，例如 $C_r(s)=\dfrac{k_r s}{s^2+(6\omega_e)^2}$，让环路在该频率有无穷大增益；
- 已有研究利用 5、7 次→6 次这一特性，用准谐振控制器同时抑制这两种谐波。[7]

延伸：若把整个“周期为 $T$ 的信号”的生成器放进控制器，就得到**重复控制**，它能同时瞄准基波的所有倍频；代价是延迟、阶次和稳定性设计更复杂。这也解释了为什么“知道扰动长什么样”比“蒙着眼睛调增益”更省力。

## 五、代价：没有免费的午餐

在某个频率放一对无穷大增益，不是没有代价的。

Bode 敏感度积分（Åström & Murray, 2nd ed., Section 14.2, Theorem 14.3）说：对内部稳定、且 $L(s)$ 相对阶至少为 2 的闭环，若 $L$ 没有右半平面极点，则

$$\int_0^{\infty} \ln|S(j\omega)|\,d\omega = 0.$$

若 $L$ 有右半平面极点 $p_k$，右边变为 $\pi\sum_k \operatorname{Re} p_k > 0$。[8]

意思是：**你在某个频段把灵敏度（扰动传递）压下去，就必然在另一个频段把它抬起来**——这就是“水床效应”（waterbed effect）。[8]

所以谐振控制器不是“越尖越好”：高 Q 值带来窄带精确性，但转速变化导致 $\omega_e$ 漂移时会迅速失谐；准谐振用带宽换取鲁棒性，却只能近似为零；同时还要为噪声放大、相位裕度和未建模动态买单。**内模原理告诉你“必须放什么”，Bode 积分告诉你“放在哪里、放多深，都要付账”。**

反问：如果“把增益调大”就能解决，为什么还要精确构造扰动模型？——因为高增益只能在有限带宽内逼近，而水床效应决定了你无法在所有频率上同时压低灵敏度；内模提供的是频率上的**结构性零点**。

## 六、三个跨学科回声

1. **控制论**：Conant 与 Ashby（1970）的“好调节器定理”——“每一个好的调节器，都必须是被调节系统的一个模型”。[9] 内模原理可以看作它在线性控制里的精确化版本：要调节什么，就得在内部“模拟”什么。
2. **人工智能**：Ha 与 Schmidhuber 的 *World Models*（2018）让智能体先学习环境的压缩时空模型，再在模型生成的“想象”中训练策略。[10] 能干的行动者，内部都在预演世界。
3. **学习本身**：维果茨基的内化思想——外部的社会互动与工具，最终变为个体内部的能力。[1] 真正学会一条原理，不是背下答案，而是在头脑里长出一个**能自己生成答案的模型**。这与“内模”是同一种智慧。

## 七、今天可以带走的 3 句话

1. 设计控制器的第一个问题不是“增益多大”，而是“我要消灭的信号，是由什么动力学生成的？”
2. 在控制器里放进那个生成器，让误差驱动它：恒值 → 积分；正弦 → 谐振；周期 → 重复。
3. 精确抑制某频率，必然在别处付账（Bode 积分 / 水床效应）；还要检查闭环稳定与模型误差。

## 八、三个检验问题（先作答，再看末尾答案）

**第 1 题（计算 + 判断）**
对象 $P(s)=\dfrac{1}{s+1}$，控制器 $C(s)=\dfrac{K}{s}$（PI），扰动 $d(t)=\sin(2t)$ 直接加在对象输入端。问：
（a）仅靠这个 PI，闭环稳定后能否把稳态输出误差压到 0？为什么？
（b）若不能，请在 $C(s)$ 中并入一个最小环节，使其能精确抑制该扰动，写出该环节的传递函数（不必求 $K$）。

**第 2 题（生成器语言）**
（a）恒值扰动与斜坡扰动各自的生成器特征多项式是什么？
（b）按内模原理，控制器要分别包含几个积分器？这对应系统型别（type）的什么变化？

**第 3 题（迁移到你的电机）**
同步旋转 $dq$ 坐标中，5、7 次电流谐波表现为 6 次谐波（$6\omega_e$）。若要在 $dq$ 轴电流环中抑制它：
（a）按内模原理应该在 PI 旁并入什么环节？谐振频率设为多少？
（b）若电机转速大范围变化，固定频率谐振控制器会遇到什么根本问题？工程上有哪两类应对思路？

---

## 参考答案与评分要点（做完再看）

**第 1 题**
（a）不能。PI 只有 $s=0$ 处的极点，内模的是恒值；$\pm j2$ 处环路增益有限，$S(\pm j2)\ne 0$，正弦扰动会留下同频稳态误差。
（b）并入调谐在 $\omega=2$ 的谐振环节，例如 $C_r(s)=\dfrac{k_r s}{s^2+4}$（或 $\dfrac{k_r}{s^2+4}$ 等等价形式），使 $L(s)$ 在 $s=\pm j2$ 有无穷大增益、$S(\pm j2)=0$；前提是合并后的闭环仍稳定。
评分：答出“不能 + PI 只有 $s=0$ 内模”1 分；写出 $s^2+4$ 谐振环节 1 分；提到闭环稳定 0.5 分。

**第 2 题**
（a）恒值：生成器 $\dot w=0$，$p(s)=s$；斜坡：$\dot w_1=w_2,\dot w_2=0$，$p(s)=s^2$。
（b）恒值需要 1 个积分器（1 型系统）；斜坡需要 2 个积分器（2 型系统）。型别每加 1，可无静差跟踪的最高次参考/扰动多项式次数加 1。
评分：两个多项式各 0.5 分；两个积分器个数各 0.5 分；型别表述 1 分。

**第 3 题**
（a）并入调谐在 $6\omega_e$ 的谐振环节（如 $\dfrac{k_r s}{s^2+(6\omega_e)^2}$），让 $dq$ 环路在 $6\omega_e$ 有无穷大增益。
（b）转速变化 → $\omega_e$ 变化 → 固定谐振点失谐，抑制能力下降甚至失效。应对：① 让谐振频率随转速自适应（在线重调/频率跟踪）；② 采用准谐振（展宽带宽、牺牲严格零误差）或重复控制等对周期信号更鲁棒的内模形式。同时要评估稳定裕度与噪声代价。
评分：频率 $6\omega_e$ 与谐振环节 1 分；失谐问题 1 分；两类应对各 0.5 分。

**难度校准**：3 题能答对 ≥2.5 题，下一天可进入“观测器带宽与水床效应（或分离原理的失效边界）”；答对 1.5–2.5 题，下一天先做“生成器—积分器—特征值”的巩固；低于 1.5 题，下一天先把 Day 1 的支架重建一遍再前进。

---

## 参考来源

[1] Vygotsky, L. S. (1978). *Mind in Society: The Development of Higher Psychological Processes*. Harvard University Press. ZPD 定义见第 6 章（p. 86）。可核实：<https://archive.org/details/levs.vygotskymindinsocietythedevelopmentzlib.org>

[2] Wood, D., Bruner, J. S., & Ross, G. (1976). The role of tutoring in problem solving. *Journal of Child Psychology and Psychiatry*, 17(2), 89–100. <https://doi.org/10.1111/j.1469-7610.1976.tb00381.x>

[3] Åström, K. J., & Murray, R. M. (2021). *Feedback Systems: An Introduction for Scientists and Engineers* (2nd ed.). Princeton University Press. 免费全文：<http://www.cds.caltech.edu/~murray/books/AM08/pdf/fbs-public_24Jul2020.pdf>（第 8 章：观测器作为对象模型；第 14.2 节：Bode 积分；第 15 章：内模控制）

[4] KTH 课程讲义：*Output regulation and internal model principle*（第 7 章）. <https://www.math.kth.se/optsyst/grundutbildning/kurser/SF2842/ch7.pdf>

[5] Francis, B. A., & Wonham, W. M. (1976). The internal model principle of control theory. *Automatica*, 12(5), 457–465. <https://doi.org/10.1016/0005-1098(76)90006-6>

[6] Åström & Murray (2021), 第 8 章（输出反馈）：“the overall controller contains a model of the system to be controlled and its environment through the observer.”

[7] Yang, Y., Wang, Q., & Wei, F. (2025). Harmonic current suppression method for dual three-phase permanent magnet synchronous motor based on quasi-resonant active disturbance rejection composite control. *Electric Machines and Control*, 29(9), 26–37. <https://doi.org/10.15938/j.emc.2025.09.003>

[8] Åström & Murray (2021), Section 14.2 “Bode's Integral Formula”, Theorem 14.3；以及 Emami-Naeini, A., & de Roover, D. (2019). *Bode's Sensitivity Integral Constraints: The Waterbed Effect Revisited*. arXiv:1902.11302. <https://arxiv.org/abs/1902.11302>

[9] Conant, R. C., & Ashby, W. R. (1970). Every good regulator of a system must be a model of that system. *International Journal of Systems Science*, 1(2), 89–97. <https://doi.org/10.1080/00207727008920220>

[10] Ha, D., & Schmidhuber, J. (2018). *World Models*. arXiv:1803.10122. <https://arxiv.org/abs/1803.10122>

[11] 教学参考：Control Education, “Disturbance Rejection and the Internal Model Principle”. <https://control.education/lessons/disturbance-rejection-and-the-internal-model-principle/>
