最后一个Project，用Python实现一个Scheme的解释器
解释器的一个实际应用是，允许用某种编程语言编写的程序包含用另一种编程语言编写的代码。
## Interpreter details

- 读取-求值-打印

```python
scm> 2 2 
scm> (+ 2 3) 5 
scm> ((lambda (x) (* x x)) 5) 25
```

- 加载

```python
scm> (load 'tests)
```

- 符号

```python
scm> 'Hello hello
```

```python
python3 scheme.py #启动

scm> (exit) #退出

python3 scheme.py tests.scm #加载
```

## Phase 1 Evaluators
其实没什么必要做了。