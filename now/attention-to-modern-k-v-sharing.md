# 从朴素 Attention 到现代 K & V 共享

## 朴素 Attention

我们有一个查询 $q$ 和一个序列隐藏状态 $H$ ，我们希望知道查询 $q$ 与先前序列的哪一个节点 $h_t$ 相关性最高。则我们可以快速得出公式：

$$ o = h_{\arg \max_t (q^\top h_t)}. $$

由于 `arg max` 不方便 E2E 训练，我们将将选择改成软选择即得出：

$$ o = \operatorname{softmax}(q^\top H) H $$

# DeepSeek-V2 首次大规模工程回归
