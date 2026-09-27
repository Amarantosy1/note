## Lecture 26 Scheme
### Reading 3.1 Interpreting Computer Programs

This chapter focuses on the third fundamental element of programming: programs themselves. A Python program is just a collection of text. Only through the process of interpretation do we perform any meaningful computation based on that text. A programming language like Python is useful because we can define an _interpreter_, a program that carries out Python's evaluation and execution procedures. It is no exaggeration to regard this as the most fundamental idea in programming, that an interpreter, which determines the meaning of expressions in a programming language, is just another program.
To appreciate this point is to change our images of ourselves as programmers. We come to see ourselves as designers of languages, rather than only users of languages designed by others.

#### 3.1.1 Programming Languages

编程语言有很大的差异。课程介绍`scheme`语言（an example of a powerful language with a minimal set of features）
本章将介绍解释器。
许多解释器都具有一种优雅的共同结构：两个相互递归的函数。第一个在环境中求值表达式；第二个将函数应用于参数。

### Reading 3.2 Functional Programming

从底层到高级的语言：

- 物理语言关注的是用单个存储位和基本机器指令来表示数据和控制。
- 机器语言程序员关注的是利用给定的硬件来构建系统和实用程序，以便高效实现资源受限的计算。
- 高级语言构建在机器语言的基底之上，使人们无需关注将数据表示为位集合、将程序表示为基本指令序列等问题。这些语言具有组合与抽象的手段，例如函数定义，这些手段适合于软件系统更大规模的组织。

#### 3.2.1 Expressions

基本形式：`(操作符 参数1 参数2 ...)`

```scheme
(+ 1 2)        ; 3，对应 Python 的 1 + 2
(* 3 4 5)      ; 60，可以接受任意多个参数
(+ (* 2 3) 4)  ; 10，嵌套表达式，括号决定求值顺序
```

不像 Python 的中缀写法 `1 + 2`，Scheme 把操作符放在最前面，这叫**前缀记法**。好处是所有运算符和函数调用的写法完全统一。

```scheme
; 条件表达式
(if (> x 0) 'positive 'negative)   ; if <条件> <真值> <假值>

(cond ((> x 0) 'positive)
      ((< x 0) 'negative)
      (else 'zero))               ; 多分支用 cond

; define
(define x 10)              ; 相当于 Python 的 x = 10

(define (<name> <formal parameters>) <body>)

(define (square x) (* x x))   ; 相当于 def square(x): return x * x
(square 5)                    ; 25

; lambda
(lambda (x) (* x x)) ; 相当于 Python 的 lambda x: x * x

; 数据结构
(cons 1 2)          ; 构造一个 pair: (1 . 2)
(car (cons 1 2))    ; 1，取第一个
(cdr (cons 1 2))    ; 2，取第二个

(list 1 2 3)        ; (1 2 3)
'(1 2 3)             ; 同上，' 是 quote 的简写，表示"不要求值，当作数据"

; 递归示例
(define (factorial n)
  (if (= n 1)
      1
      (* n (factorial (- n 1)))))

(factorial 5)   ; 120

```

### Homework 07 Scheme

（实在是很不习惯这个语法啊，就不写了，了解一下这个语言就好了）
