# demos/fw —— 固件 Lab 配套 demo（PC 上可直接单测）
#
#   make        编译 test_fw
#   make test   编译并运行
#   make clean  清理产物
#
# 全部代码是 C99 + 标准库，不依赖 MCU 头文件；
# 移植到 ARM 工程时只替换 HAL 层的 I2C/Flash 回调。

CC      ?= gcc
CFLAGS  ?= -std=c99 -Wall -Wextra -Werror -O2
LDFLAGS ?=
TARGET  := test_fw
OBJS    := test_fw.o gauge_fw.o nvm.o

.PHONY: all test clean

all: $(TARGET)

$(TARGET): $(OBJS)
	$(CC) $(CFLAGS) $(LDFLAGS) -o $@ $(OBJS)

test_fw.o: test_fw.c gauge_fw.h nvm.h
	$(CC) $(CFLAGS) -c $< -o $@

gauge_fw.o: gauge_fw.c gauge_fw.h
	$(CC) $(CFLAGS) -c $< -o $@

nvm.o: nvm.c nvm.h gauge_fw.h
	$(CC) $(CFLAGS) -c $< -o $@

test: $(TARGET)
	./$(TARGET)

clean:
	rm -f $(OBJS) $(TARGET) $(TARGET).exe
