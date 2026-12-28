# Rotary Position Embedding
From RoFormer(2021) [[Paper]][rope-paper] [[arXiv]][rope-arxiv]

[rope-paper]: https://www.sciencedirect.com/science/article/pii/S0925231223011864
[rope-arxiv]: https://arxiv.org/abs/2104.09864


## I Formulation:
`RoPE(Q)` as an example:

Make $Q \in \mathbb{R}^{S \times D}$
$$
\begin{aligned}
\operatorname{RoPE}(Q) & = \bigoplus_{m=0}^{S-1} \underbrace{R_m}_{D\times D}\underbrace{q_m}_{D\times 1} \\
& = \bigoplus_{m=0}^{S-1} \bigoplus_{i=0}^{\frac{D}{2}-1} R_{m, i} \begin{bmatrix} q_{m,2i} \\ q_{m,2i+1} \end{bmatrix}
\end{aligned}
$$

$$
R_{m,i}=
\begin{bmatrix}
\cos(m{\theta}_i) & -\sin(m{\theta}_i)\\
\sin(m{\theta}_i) & \cos(m{\theta}_i)
\end{bmatrix}.
$$
$$
{\theta}_i = \text{base}^{-\frac{2i}{D}}
$$

$\text{base}$ is a large number, which is **500k** in MSA2 and is **10k** in ReFormer.
![](../img/rotation-theta.png)

---
---

## II Effect
Make `RoPE(X)` $X'$

$$
\begin{aligned}
\tilde{\text{Score}}'_{m,n} & = [{Q'}^\top K']_{m,n} \\
& = \langle R_m q_m,R_n k_n\rangle \\
& = {\left( R_m q_m \right)}^\top R_n k_n \\
& = q_m^\top R_m^\top R_n k_n \\
& = q_m^\top R_{n-m}k_n \\
& = \sum_{i=0}^{D/2-1} \begin{bmatrix} q_{m,2i} & q_{m,2i+1} \end{bmatrix} R_{n-m,i} \begin{bmatrix} k_{n,2i} \\ k_{n,2i+1} \end{bmatrix} \\
& = \langle q_m,R_{n-m}k_n \rangle
\end{aligned}  

$$

当n=m，即距离为0，则旋转阵为E，即不旋转。

K&V Cache 友好，旋转直接作用在K上，旋转后落盘；

纯内积形态，算子友好；

循环是代价，超大base的多freq为循环兜底

## Appendix

### Quick inference for R matrix

$$
\begin{bmatrix}
\cos(\theta) & -\sin(\theta)\\
\sin(\theta) & \cos(\theta)
\end{bmatrix}
$$
$$
V = \begin{bmatrix} x \\ y \end{bmatrix} = \begin{bmatrix} \cos(\alpha) \\ \sin(\alpha) \end{bmatrix}
$$
Rotate $V$:
$$
V_r = R V
$$
$x_r = \cos(\alpha + \theta) = \cos(\alpha)\cos(\theta) -  \sin(\alpha)\sin(\theta)$
Matrix $R$ provides $[\cos(\theta) \quad -\sin(\theta)]$ for $x$.
$y_r = \sin(\alpha + \theta) = \cos(\alpha)\sin(\theta) + \sin(\alpha)\cos(\theta)$
Matrix $R$ provides $[\sin(\theta) \quad \cos(\theta)]$ for $y$.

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



---

$$
R(\alpha)^\top=R(-\alpha)
$$
$$
R(\alpha)R(\beta)=R(\alpha+\beta)
$$





