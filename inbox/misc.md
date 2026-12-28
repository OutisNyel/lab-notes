# ParaEmbd
将词表v放到多卡
k每张卡都放
单卡没找到就置空

把 $Q$ 按行分块，整块矩阵乘法自然按行解耦：


# FA
$$S = Q K^\top = \begin{bmatrix} Q_1 \\ \vdots \\ Q_{T_r} \end{bmatrix} K^\top = \begin{bmatrix} Q_1 K^\top \\ \vdots \\ Q_{T_r} K^\top \end{bmatrix}$$
由于 $\mathrm{softmax}$ 是逐行（row-wise）作用的，不同行之间没有任何依赖，因此：

$$O = \mathrm{row\_softmax}(Q K^\top) V = \begin{bmatrix} \mathrm{row\_softmax}(Q_1 K^\top) V \\ \vdots \\ \mathrm{row\_softmax}(Q_{T_r} K^\top) V \end{bmatrix}$$
$Q_i$ 内部再按行拆给多个 warp 同理，天然完全独立。

$$C[r, :] = \mathrm{concat}_i\!\big(A[r, :] B[:, i]\big) = A[r, :] \cdot \mathrm{concat}_i(B[:, i]) = A[r, :] B$$


# NORM
norm就是归一化

# DCP
Decode Context Parallel
并行发生在单步内，自回归阶段
DCP 的存在是因为 KV太大（seq_len）上去之后，单卡装不下而且搬运的慢


# RSInfer
RSInfer EvoInfer
框架，生态位sglang vllm


---

# Raw Score
$$
\begin{aligned}
\tilde{S}_{m,n} & = [Q^\top K]_{m,n} \\
& = \langle q_m, k_n \rangle \\
& = \sum_{i=0}^{D-1} q_{m, i} k_{n, i}
\end{aligned} 
$$
