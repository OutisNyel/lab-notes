# Rotary Position Embedding
From RoFormer(2021) [[Paper]][rope-paper] [[arXiv]][rope-arxiv]

[rope-paper]: https://www.sciencedirect.com/science/article/pii/S0925231223011864
[rope-arxiv]: https://arxiv.org/abs/2104.09864

Key Formula:

$$
Q'_m = R_m Q_m ,\, K'_n = R_n K_n .
$$
Where $Q$ and $K$ are **Query** and **Key** of $Attention(.)$;
$m$ is the **positon** of the sequence, i.e. $Q_m$ is the m-th of the $Q$;
$R$ is the **Rotation Matrix**, whose formula is:
$$
R_m=
\begin{bmatrix}
\cos(m\theta) & -\sin(m\theta)\\
\sin(m\theta) & \cos(m\theta)
\end{bmatrix}.
$$
Where $\theta$ is a **constant**.

$$
\theta = {base}^{-\frac{2i}{d}}
$$


---

$$
{Q'_m}^\top K'_n
=Q_m^\top R_{n-m}K_n
$$
---

$$
R Q = \mathrm{concat}(R {[q_i, q_{i+1}]}^T)
$$
**把 Q 按每两个维度一组拆开，分别旋转。**

假设某个 token 的一个 Query Head 为 8 维：

$$
q=[q_0,q_1,q_2,q_3,q_4,q_5,q_6,q_7]^\top
$$

拆成 4 组，每组乘一个 \(2\times2\) 旋转矩阵：

$$
\begin{aligned}
[q'_0,q'_1]^\top&=R(m\theta_0)[q_0,q_1]^\top\\
[q'_2,q'_3]^\top&=R(m\theta_1)[q_2,q_3]^\top\\
[q'_4,q'_5]^\top&=R(m\theta_2)[q_4,q_5]^\top\\
[q'_6,q'_7]^\top&=R(m\theta_3)[q_6,q_7]^\top
\end{aligned}
$$

等价于构造一个 **Block Diagonal Matrix（分块对角矩阵）**：

$$
\underbrace{
\begin{bmatrix}
R(m\theta_0)&0&0&0\\
0&R(m\theta_1)&0&0\\
0&0&R(m\theta_2)&0\\
0&0&0&R(m\theta_3)
\end{bmatrix}
}_{8\times8}
\underbrace{\begin{bmatrix}
q_0\\q_1\\q_2\\q_3\\q_4\\q_5\\q_6\\q_7
\end{bmatrix}}_{8\times1}
$$

**实际实现直接逐对计算，不需要构造这个大矩阵。**

对于 **MSA2 Index Branch**，每个 Q Head 有 128 维：

- 64 维参与 RoPE，组成 32 个二维平面。
- 另外 64 维保持不变。

最终输出仍然是 128 维。

### Relative rotation

Let $\alpha=m\theta_i,\ \beta=n\theta_i$.

$$
\begin{aligned}
R_{m,i}^\top R_{n,i}
&= \begin{bmatrix}
\cos\alpha & \sin\alpha\\
-\sin\alpha & \cos\alpha
\end{bmatrix}
\begin{bmatrix}
\cos\beta & -\sin\beta\\
\sin\beta & \cos\beta
\end{bmatrix}\\[6pt]
&= \begin{bmatrix}
\cos\alpha\cos\beta+\sin\alpha\sin\beta & -\cos\alpha\sin\beta+\sin\alpha\cos\beta\\
-\sin\alpha\cos\beta+\cos\alpha\sin\beta & \sin\alpha\sin\beta+\cos\alpha\cos\beta
\end{bmatrix}\\[6pt]
&= \begin{bmatrix}
\cos(\beta-\alpha) & -\sin(\beta-\alpha)\\
\sin(\beta-\alpha) & \cos(\beta-\alpha)
\end{bmatrix}\\[6pt]
&= R_{n-m,i}
\end{aligned}
$$

$$
R_m^\top R_n = \bigoplus_{i=0}^{D/2-1} \left(R_{m,i}^\top R_{n,i}\right) = R_{n-m}.
$$
