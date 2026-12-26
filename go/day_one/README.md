# Day 1 of learning the Go language.

We start with the very basics of go, its syntax, functions, typing, etc. 


## Program Structure

The structure of the program in Go, is somewhat similar to java + python, in that we declare the name of the package first, at the very top. THen we import a set of packages we're going to be using in the program like we do in python, 

Then, going back to java again, we have a `main` function, with the functions being defined by the `func` keyword.

The main formatting/printing package it called "fmt", short for format ( supposedly ), 

```go
import "fmt" for a singluar package
or
import (
    "fmt"
    "time" for several packages at once. 
    )
```

The packages mentioned so far are, 
1. fmt (`Println`)
2. time (`time.Now()`)
3. math and subsequently math/rand (`math.rand.IntN()`)

>[!Note]
>So far, I've noticed that Go used `camelCase`. 
>Well, apparently this is because of something called an **exported name.**

#### Exported Name
An exported name is something that can be called by other packages, i.e something that is reusable, Therefore they must follow one golden rule, that being that they should always be **capitalized**

> [!TIP] Excerpt from 'A tour of Go'
> In Go, a name is exported if it begins with a capital letter. For example, Pizza is an exported name, as is **Pi**, which is exported from the math package.
> Pizza and pi do not start with a capital letter, so they are not exported.
> When importing a package, you can refer only to its exported names. Any "unexported" names are not accessible from outside the package.

## Functions, and how they work.
As we previously established, the main function works similarly to other languages like C++, and Java, 

Functions are declared with the `func` keyword, and the syntax is as follows 

```go

func add(x int, y int) int {
    return x + y
}
```

We see that in Go, the type declaration goes AFTER the variable name, moreso we can define the type to be returned or the type of the output of the function after the closing parentheses.

Moreso, if **two or more** parameters are of the same type we can maek this easier by using the following syntax 

```go
func add(x, y int) int {}
```
This makes both x, and y of **int** type. 

Funtions may also return **multple values** as output, similar to how it occurs in python, and the return type can be specified as follows. 

```go
func swap(x, y string) (string, string) {
    return y, x
}
```

**(string, string)** can be equated to a set from python ( supposedly ). 

### Named Return Values, 
Typically in other languages, you're supposed to specify what exactly you're supposed to return at the end of the function. 
However, Go has a method in which you can define what you're going to return at the very top and leave a **naked return** call at the bottom, this automatically returns the specified variables when return is called. 

```go
func split(sum int) (x, y int) {
	x = sum * 4 / 9
	y = sum - x
	return
}
```

The above function returns x, y because it is mentioned previously.


## Variable Declaration. 

So, there are multiple ways of declaring a variable, namely
1. The `var` keyword, used to declare a LIST of variables with the type at the very end. 
```go
var a, b, c int
var var1, var2, var3 varType
```
2. Variables with initializers, similar to No. 1 but with intialization, 
```go
var i, j int = 1, 2
var c, python, java = true, false, "no!"
```
I guess this doesn't involve declaring types on the spot. 
3. Finally the `:=` operator, it is used to declare variables inside a function and can be used to initialize more than one vairable as well.

```go
k := 3
c, python, java := true, false, "no!"
```
