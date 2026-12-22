# Demo 2：Q15 定点 vs float（SOC 迭代 / OCV 反查 / 溢出）
# 用法：make && ./fixed_point
CC      = gcc
CFLAGS  ?= -std=c11 -O2 -Wall -Wextra
TARGET   = fixed_point

all: $(TARGET)

$(TARGET): fixed_point.c
	$(CC) $(CFLAGS) -o $@ $<

clean:
	rm -f $(TARGET) $(TARGET).exe

.PHONY: all clean
