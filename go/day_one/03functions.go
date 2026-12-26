package main 

import ( "fmt"
		"math"	
	)


func add(x int, y int) int {
	return x + y
}

func addSingle(x, y int ) int {
	pass
}

func returnMultiple(x, y, string) (string, string) {
	return y,x
}

func main(){
	fmt.Println(add(42, 13))
	a, b := swap("hello", "world")
	fmt.Println(a, b)
}

func split(sum int) (x, y int) {
	x = sum * 4 / 9
	y = sum - x
	return
}