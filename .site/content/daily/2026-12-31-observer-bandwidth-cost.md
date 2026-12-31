---
title: "每日认知拓展 · Day 2｜观测器带宽的代价：分离原理何时失效？"
date: 2026-12-31
tags:
  - 每日认知拓展
  - 控制理论
description: "分离原理何时失效？观测器带宽的三笔账：噪声放大、模型误差与鲁棒性、采样延迟。"
---

> 日期：2026-12-31 ｜ 主题：**观测器带宽的代价：分离原理何时失效？** ｜ 难度：中（与 Day 1 持平，向“设计取舍”推半步）
> 阅读约 12 分钟 + 作答约 8 分钟

## 今天的“最近发展区”在哪

你搭过的龙伯格负载转矩观测器——把 $T_L$ 当慢变量扩成状态（$J\dot\omega=T_e-T_L-B\omega$），在 Simulink 里验证过——就是你今天要用的楼梯。你知道分离原理与对偶性；昨天的内模原理又提醒你：观测器本质上是控制器里“对象的内模”。[1]

维果茨基把“最近发展区”（ZPD）定义为：实际发展水平与在引导/协助下能达到的潜在水平之间的距离。支架式教学（scaffolding）来自 Wood、Bruner 与 Ross 的经典研究：先给支撑，再撤走。[2][3] 你没有给 Day 1 的三道题留下作答记录，所以今天**难度保持“中”**：实际水平是“会设计观测器、会配极点”，潜在水平是“会回答‘这个观测器该多快’，并说出加速要付的三笔账”。

## 一、先问一个“太简单”的问题

分离原理说：对于标称的连续线性系统（精确已知 $(A,B,C)$，无噪声、无延迟），用状态反馈增益 $K$ 和观测器增益 $L$，

$$\dot x=Ax+Bu,\quad y=Cx,\qquad \dot{\hat x}=A\hat x+Bu+L(y-C\hat x),\quad u=-K\hat x+k_r r$$

时，闭环特征多项式为

$$\det(sI-A+BK)\cdot\det(sI-A+LC).$$

也就是说：**状态反馈极点（$A-BK$）和观测器极点（$A-LC$）可以独立配置**——只要系统能控且能观。[1]

那么，既然观测器极点可以随便放，为什么不把特征值全放到 $-1000$ rad/s，让估计误差立刻消失？

**因为观测器带宽 $\omega_o$ 不是免费旋钮。** 下面三节分别算三笔账：噪声、模型误差/鲁棒性、采样延迟。

## 二、代价一：噪声放大（最直观的一笔账）

用最小模型把账算清。对象 $\dot x=0$（缓变量），测量 $y=x+n(t)$，观测器 $\dot{\hat x}=l(y-\hat x)$。记 $\tilde x=\hat x-x$，则

$$\dot{\tilde x}=-l\tilde x+l\,n \quad\Longrightarrow\quad \tilde X(s)=\frac{l}{s+l}N(s).$$

- **收敛速度**：误差极点 $-l$，时间常数 $1/l$；$l$ 越大越快。[1]
- **噪声传递**：$l/(s+l)$ 是低通。$l$ 越大，通带越宽，高频噪声几乎原样进入估计；$l$ 越小，对慢变噪声反而有抑制作用（$|\cdot|\approx l/\omega$）。
- **白噪声**：若 $n$ 的双边功率谱密度为 $S_0$，则估计误差方差 $\mathrm{Var}(\tilde x)=\dfrac{S_0\,l}{2}$——**方差随带宽 $l$ 线性增长**。

一般地，观测器增益 $L$ 把 $A-LC$ 的极点推向左边、加快误差衰减，同时把测量噪声经 $L(sI-A+LC)^{-1}$ 更宽地放进状态估计。这不是实现问题，而是观测器结构的必然；高增益观测器对噪声与峰值（peaking）的敏感性是它的众所周知代价。[4]

**反例**：以为“误差收敛慢就加大 $L$，总能调到满意”。若你估计的是**扩展状态**（如从转速估计负载转矩），这本质上是在从带噪数据里恢复一个变化率；阶次越高，高频噪声增益随 $\omega_o$ 涨得越快。下一节的电机算例会给出 $|H(j\omega)|\propto\omega_o^2/\omega$：$\omega_o$ 翻倍，高频噪声放大 4 倍。

## 三、代价二：模型误差与鲁棒性——分离原理没有承诺的部分

分离原理的证明用的是精确的 $(A,B,C)$。实际对象有参数偏差（$J$ 估偏、$K_t$/磁链偏差、$B$ 未建模、逆变器死区）与未建模动态。此时闭环特征多项式不再干净地分解成 $\det(sI-A+BK)\det(sI-A+LC)$——**那一组极点只属于标称模型**。[1]

更重的一击来自 Doyle (1978)：基于 LQG（LQR + 卡尔曼滤波）的“最优”调节器，闭环增益裕度可以**任意小**——最优不等于鲁棒。[5] 随后 Doyle 与 Stein (1979) 指出：基于观测器的控制器可以通过一项调整（回路传递恢复，LTR），使其回路传递函数渐近地逼近全状态反馈实现，从而获得同样的相对稳定性、鲁棒性与抗扰性[6]；1981 年他们把它发展成 LQG/LTR 的系统方法。[7] 但“可恢复”恰恰说明：**随便设计的观测器不会自动继承状态反馈的回路鲁棒性**——你得专门去恢复，而恢复往往要把滤波器增益推大，噪声的账又回来了。

**反问**：既然分离原理只管极点，为什么教科书还把它当定理？——因为它回答的是“能不能分开设计”，不是“分开设计结果好不好”。**可分离的是设计，不可分离的是代价。**

## 四、代价三：采样、计算延迟与离散化

真实电机控制器是数字系统：测量、计算、PWM 更新都不在一个瞬间完成。一拍 $T_s$ 的延迟在穿越频率 $\omega_c$ 处带来约 $\omega_c T_s$ 的相位滞后（纯延迟 $e^{-sT}$ 的相位是 $-\omega T$）；零阶保持同样引入相位滞后。相位裕度被吃掉，闭环就可能振荡。

于是采样频率反过来给闭环带宽设了天花板。多伦多大学 ECE484 数字控制讲义的经验规则：做连续设计再离散化（emulation）时，最好让采样角频率 $\omega_s=2\pi/T_s$ 约为闭环连续带宽的 **25 倍**；若采样率低于 20 倍，应改为直接离散设计。[8] 换成 $f_s$ 与 $f_{bw}$ 的语言：$f_s\gtrsim 25 f_{bw}$。

**反例**：在 Simulink 里用连续求解器把带宽设到 2 kHz 跑得漂亮，不说明 $f_s=10$ kHz 的 MCU 上也能跑。离散化后，观测器极点必须落在单位圆内；带宽逼近 $\omega_s$ 时，离散等效先出问题。

> 提醒：25 倍只是经验规则，不是定理；不同教材给出 10–30 倍不等。但它背后的物理是确定的：**采样与延迟是带宽的天花板。**[8]

## 五、案例：把你的 PMSM 负载转矩观测器算一遍

PMSM 速度环常用负载转矩观测器，把观测到的 $T_L$ 按比例转为补偿电流以提升抗扰性。[12] 用你熟悉的简化机械方程 $J\dot\omega=T_e-T_L$（$B=0$），把 $T_L$ 当慢变量：$\dot T_L=0$。取状态 $x=[\omega,\ T_L]^T$，输出 $y=\omega$：

$$A=\begin{bmatrix}0&-\tfrac1J\\[2pt]0&0\end{bmatrix},\quad B=\begin{bmatrix}\tfrac1J\\0\end{bmatrix},\quad C=[1\ \ 0].$$

观测器 $\dot{\hat x}=A\hat x+Bu+L(y-C\hat x)$，$L=[l_1,\ l_2]^T$。$A-LC$ 的特征多项式为

$$s^2+l_1s-\frac{l_2}{J}.$$

把观测器极点都放在 $-\omega_o$：$(s+\omega_o)^2=s^2+2\omega_os+\omega_o^2$，得

$$l_1=2\omega_o,\qquad l_2=-J\omega_o^2.$$

**① 好处**：$\omega_o$ 越大，$\hat T_L$ 追上真实负载越快，扰动补偿的滞后越小。

**② 噪声代价**：从转速测量噪声 $n$ 到 $\hat T_L$ 的传递函数为

$$H(s)=\frac{\hat T_L(s)}{N(s)}=\frac{-J\omega_o^2\,s}{s^2+2\omega_o s+\omega_o^2}.$$

高频（$\omega\gg\omega_o$）时 $|H(j\omega)|\approx \dfrac{J\omega_o^2}{\omega}$：**与 $\omega_o^2$ 成正比**。$\omega_o$ 翻倍，高频噪声放大 4 倍；$\omega_o$ 提高 10 倍则是 100 倍。转速采样噪声（编码器量化、ADC 噪声）就这样变成 $\hat T_L$ 的抖动，再变成电流环的转矩/电流给定抖动。

**③ 延迟与失配**：若 $f_s=10$ kHz 而观测器带宽取到 kHz 量级，测量—计算—PWM 的延迟足以吃掉相位裕度；$J$、$K_t$ 偏差，摩擦与死区等未建模因素会造成估计偏差或振荡。**分离原理只保证标称模型下的极点配置，不覆盖这三笔账**（噪声、延迟、失配）。

**④ 工程折中**：
- 观测器带宽取“够快以抑制目标扰动频段，又不宽到把噪声和相位裕度吃光”；
- 与电流环同频或按采样做离散观测器；对转速做必要滤波（但要计入其相位延迟）；
- 需要“最优”地分配对模型与测量的信任时，用卡尔曼滤波（过程噪声 $Q$ 与测量噪声 $R$ 的权衡）；[9]
- 应对模型误差：在线辨识 $J$、$K_t$ 或采用鲁棒设计；恢复回路形状可用 LQG/LTR。[6][7]

**反问**：“观测器带宽是不是越高越好、低就一定稳？”——都不是。带宽是约束下的最优折中：想快，就拿噪声、延迟裕度和鲁棒性去换。昨天你学会“控制器里要放扰动模型”，今天补上半句：**这个模型也要有合适的速度，而速度是有限资源。**

## 六、三个跨学科回声

1. **估计理论**：卡尔曼滤波（Kalman, 1960）给出按噪声统计最优的估计器形式：增益不是拍脑袋定的，而由过程噪声与测量噪声的协方差权衡出来。[9] 观测器带宽像一个手调旋钮；卡尔曼滤波把“信模型多少、信测量多少”写进 $Q/R$。
2. **统计学习**：偏差–方差困境（Geman, Bienenstock & Doursat, 1992）说，模型复杂度提高会降低偏差、抬高方差。[10] 观测器带宽高 → 对模型失配反应快、偏差小，却把噪声当信号（方差大）；带宽低则相反。不是同一个定理，是同一种结构。
3. **数值分析**：从带噪数据求导是病态问题（Anderssen & Bloomfield, 1974）：步长越小、导数估计越“灵敏”，噪声放大越厉害，必须正则化。[11] 扩展状态观测器从转速里恢复负载转矩，面对的是同一笔账。

## 七、今天可以带走的 3 句话

1. 分离原理只保证“标称连续模型下极点可以分开配置”——它不保证噪声、模型误差、采样延迟条件下的鲁棒性。
2. 观测器带宽是一笔交易：增益 $L$ 越大，误差收敛越快（时间常数 $\propto 1/\omega_o$），但测量噪声进入估计的通带越宽；对扩展状态（负载转矩），高频噪声增益可达 $\omega_o^2/\omega$ 量级。
3. 现实里没有“最宽”，只有“约束下最合适”：看采样率（$\omega_s\approx25\,\omega_{bw}$ 经验规则）、看噪声与相位裕度、看模型失配；需要最优权衡用卡尔曼的 $Q/R$，需要恢复回路用 LQG/LTR。

## 八、三个检验问题（先作答，再看末尾答案）

**第 1 题（标量计算）**
对象 $\dot x=0$，测量 $y=x+n(t)$，观测器 $\dot{\hat x}=l(y-\hat x)$。记估计误差 $\tilde x=\hat x-x$。
（a）写出从 $n$ 到 $\tilde x$ 的传递函数（零初始条件）。
（b）若 $n(t)=\sin(100t)$，$l=10$，$\tilde x$ 的稳态幅值是多少？若 $l=100$ 呢？
（c）用一句话概括 $l$ 与“收敛速度 / 噪声”的关系。

**第 2 题（分离原理的边界）**
标称连续 LTI 系统 $(A,B,C)$ 能控、能观，采用 $u=-K\hat x$ 和上述观测器。
（a）写出闭环特征多项式的分解式。
（b）若实际系统相对观测器模型存在参数偏差或未建模延迟，这个分解式还成立吗？为什么？
（c）Doyle（1978）关于 LQG 调节器保证裕度的结论是什么？它说明了什么？

**第 3 题（迁移到你的 PMSM 负载转矩观测器）**
简化机械模型 $J\dot\omega=T_e-T_L$，状态 $[\omega,T_L]^T$，输出 $\omega$，观测器极点都放在 $-\omega_o$。
（a）写出观测器增益 $(l_1,l_2)$；写出转速测量噪声 $n$ 到 $\hat T_L$ 的传递函数，并说明 $\omega\gg\omega_o$ 时 $|H(j\omega)|$ 随 $\omega_o$ 的标度。
（b）若 $\omega_o$ 翻倍，高频噪声增益变为原来的几倍？
（c）若 $f_s=10$ kHz，按“$\omega_s\approx25\,\omega_{bw}$”的经验规则，连续设计的闭环带宽大约不能超过多少 Hz？2 kHz 的观测器带宽与这条规则相容吗？

---

## 参考答案与评分要点（做完再看）

**第 1 题**
（a）$\tilde x$ 满足 $\dot{\tilde x}=-l\tilde x+ln$，故 $\tilde X(s)/N(s)=l/(s+l)$。
（b）稳态幅值 $=l/\sqrt{l^2+\omega^2}$。$l=10,\ \omega=100$：$10/\sqrt{10100}\approx0.0995$；$l=100$：$100/\sqrt{20000}\approx0.707$（约 7.1 倍）。
（c）$l$ 越大收敛越快（时间常数 $1/l$），但噪声通带越宽、进入估计的噪声越大；带宽是收敛速度与抑噪之间的权衡。
评分：传递函数 1 分；两个数值 1 分；权衡表述 1 分。

**第 2 题**
（a）$\det(sI-A+BK)\cdot\det(sI-A+LC)$——闭环极点 = 状态反馈极点 ∪ 观测器极点。
（b）不成立。该分解只在标称、精确的 $(A,B,C)$、无噪声、无延迟的连续时间模型中成立；存在参数偏差/延迟时，闭环特征多项式不再是这个乘积，鲁棒稳定性须另行检验（裕度/不确定性分析）。
（c）LQG 调节器的闭环增益裕度可以任意小（没有正的保证裕度）。说明“最优（LQR+卡尔曼滤波）”不等于“鲁棒”，分离原理不提供鲁棒性保证。
评分：分解式 1 分；(b) 判断 + 理由 1 分；(c) 结论 + 含义 1 分。

**第 3 题**
（a）$l_1=2\omega_o$，$l_2=-J\omega_o^2$；由 $A-LC=\begin{bmatrix}-l_1&-1/J\\-l_2&0\end{bmatrix}$ 得 $H(s)=\dfrac{-J\omega_o^2\,s}{s^2+2\omega_o s+\omega_o^2}$；$\omega\gg\omega_o$ 时 $|H(j\omega)|\approx J\omega_o^2/\omega$，与 $\omega_o^2$ 成正比。
（b）$2^2=4$ 倍。
（c）$\omega_s=2\pi\times10^4\,\mathrm{rad/s}$，$\omega_{bw}\approx\omega_s/25\approx2513\,\mathrm{rad/s}$，即 $f_{bw}\approx400$ Hz。2 kHz 的观测器带宽是采样频率的 1/5，远小于 25 倍的要求，不相容：要么把带宽降到约 400 Hz 以内并校核相位裕度，要么改做直接离散设计。
评分：增益 $l_1$ 与传递函数 1 分；$l_2$ 与标度 0.5 分；4 倍 0.5 分；400 Hz 及相容性判断 1 分。

**难度校准**：三题 ≥2.5 分 → 下一天进入“卡尔曼滤波与 LQR 的对偶性”；1.5–2.5 分 → 下一天巩固“分离原理 + 观测器噪声传递”；<1.5 分 → 先重做 Day 2 第 1、3 题的计算再前进。

---

## 参考来源

[1] Åström, K. J., & Murray, R. M. (2021). *Feedback Systems: An Introduction for Scientists and Engineers* (2nd ed.). Princeton University Press. 免费全文：<http://www.cds.caltech.edu/~murray/books/AM08/pdf/fbs-public_24Jul2020.pdf> — 第 8 章 Output Feedback：8.2 State Estimation（观测器）、8.3 Control Using Estimated State（Theorem 8.3 输出反馈极点配置；分离原理）、8.4 Kalman Filtering。

[2] Vygotsky, L. S. (1978). *Mind in Society: The Development of Higher Psychological Processes*. Harvard University Press. ZPD 定义见第 6 章（p. 86）。可核实：<https://archive.org/details/levs.vygotskymindinsocietythedevelopmentzlib.org>

[3] Wood, D., Bruner, J. S., & Ross, G. (1976). The role of tutoring in problem solving. *Journal of Child Psychology and Psychiatry*, 17(2), 89–100. <https://doi.org/10.1111/j.1469-7610.1976.tb00381.x>

[4] Khalil, H. K., & Praly, L. (2014). High-gain observers in nonlinear feedback control. *International Journal of Robust and Nonlinear Control*, 24(6), 993–1015. <https://doi.org/10.1002/rnc.3051>；另见 Khalil, H. K. (2017). *High-Gain Observers in Nonlinear Feedback Control*. SIAM. <https://doi.org/10.1137/1.9781611974867>（高增益观测器的峰值现象与噪声敏感性）

[5] Doyle, J. C. (1978). Guaranteed margins for LQG regulators. *IEEE Transactions on Automatic Control*, 23(4), 756–757. <https://doi.org/10.1109/TAC.1978.1101812>

[6] Doyle, J. C., & Stein, G. (1979). Robustness with observers. *IEEE Transactions on Automatic Control*, 24(4), 607–611. <https://doi.org/10.1109/TAC.1979.1102095>（该调整过程使观测器型控制器渐近达到与全状态反馈相同的回路传递函数，从而具有相同的相对稳定性、鲁棒性与抗扰性）

[7] Doyle, J. C., & Stein, G. (1981). Multivariable feedback design: Concepts for a classical/modern synthesis. *IEEE Transactions on Automatic Control*, 26(1), 4–16. <https://doi.org/10.1109/TAC.1981.1102555>

[8] Simpson, J. W. ECE484 Digital Control Systems — Instructor notes, Sections 1 & 3, University of Toronto. <https://www.control.utoronto.ca/~jwsimpson/digital/ECE484-Instructor-2x1.pdf>（Section 3, p. 3-141：emulation 时取 $\omega_s=2\pi/T$ 约为闭环连续带宽的 25 倍；低于 20 倍时考虑直接数字设计；Section 1, p. 1-43：抗混叠滤波截止频率的 $\omega_{bw}<\omega_{cut}<\omega_s/2$ 经验规则）

[9] Kalman, R. E. (1960). A new approach to linear filtering and prediction problems. *Journal of Basic Engineering*, 82(1), 35–45. <https://doi.org/10.1115/1.3662552>

[10] Geman, S., Bienenstock, E., & Doursat, R. (1992). Neural networks and the bias/variance dilemma. *Neural Computation*, 4(1), 1–58. <https://doi.org/10.1162/neco.1992.4.1.1>

[11] Anderssen, R. S., & Bloomfield, P. (1974). Numerical differentiation procedures for non-exact data. *Numerische Mathematik*, 22(3), 157–182. <https://doi.org/10.1007/BF01436965>

[12] Liu, D., Han, J., Chen, G., Cheng, Y., Liang, X., & Song, C. (2025). Fuzzy self-tuning fractional order PD permanent magnet synchronous motor speed control based on torque compensation. *Scientific Reports*, 15, 2141. <https://doi.org/10.1038/s41598-024-84768-4>（PMSM 速度控制中设计负载转矩观测器，将观测到的负载转矩按比例转换为补偿电流）
