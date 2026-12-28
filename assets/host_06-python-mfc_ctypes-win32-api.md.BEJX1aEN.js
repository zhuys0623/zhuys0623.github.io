import{_ as o,o as t,c,a6 as d}from"./chunks/framework.CQJJZeXE.js";const u=JSON.parse('{"title":"ctypes 与 Win32 API：结构体、句柄与回调的 ABI 边界","description":"从 Python 调厂商 DLL 时句柄被截断、结构体长度填错切入，讲清 ctypes 的 argtypes/restype、Win32 类型宽度、结构体对齐、LastError、句柄归属与回调生命周期，并给出可运行的 Win32 Demo。","frontmatter":{"title":"ctypes 与 Win32 API：结构体、句柄与回调的 ABI 边界","description":"从 Python 调厂商 DLL 时句柄被截断、结构体长度填错切入，讲清 ctypes 的 argtypes/restype、Win32 类型宽度、结构体对齐、LastError、句柄归属与回调生命周期，并给出可运行的 Win32 Demo。","outline":[2,3]},"headers":[],"relativePath":"host/06-python-mfc/ctypes-win32-api.md","filePath":"host/06-python-mfc/ctypes-win32-api.md","lastUpdated":1798321525000}'),s={name:"host/06-python-mfc/ctypes-win32-api.md"};function r(n,e,i,p,a,l){return t(),c("div",null,[...e[0]||(e[0]=[d(`<header class="doc-head"><div class="eyebrow">HOST · 06 · Python、MFC 与系统集成</div><h1>ctypes 与 Win32 API：结构体、句柄与回调的 ABI 边界</h1><p class="doc-lead">Python 自动化脚本经常要直接调 Win32 API 或厂商 DLL：读系统信息、枚举窗口、拿设备句柄、调用只提供 C 接口的驱动 SDK。ctypes 让这件事看起来只需要几行，但它只认稳定的 C ABI——类型宽度、调用约定、结构体对齐、错误码线程本地、句柄与回调生命周期都得自己负责。把 64 位句柄当 32 位读、把结构体长度填错、回调函数被 GC 掉，都是现场“偶尔崩一下”的典型来源。</p><div class="doc-meta"><span class="chip"><b>文档 ID</b> HOST-PY-CTYPES</span><span class="chip">维度：06 · Python、MFC 与系统集成</span><span class="chip">适用：Python 调用 Win32 API、C DLL 与系统能力的脚本</span><span class="chip">来源等级：A/B/C/D</span><span class="chip">更新：2026-12-26</span></div></header><div class="callout key"><div class="callout-title">先记住四句话</div><ul><li><strong>每个函数都要写全 restype 与 argtypes：</strong>默认返回 <code>c_int</code> 会截断 64 位句柄；参数不声明类型，Python 整数会按平台猜宽度。</li><li><strong>结构体布局要自己证明：</strong>用 <code>_fields_</code> 按 C 定义逐字段声明并核对 <code>sizeof</code>；带长度的结构（如 <code>MEMORYSTATUSEX</code>）必须由调用者填写 <code>dwLength</code>。</li><li><strong>LastError 不是全局变量：</strong>用 <code>WinDLL(..., use_last_error=True)</code> 与 <code>ctypes.get_last_error()</code>，并在调用前清零；只判断返回值，不要猜错误。</li><li><strong>回调对象必须存活到调用结束：</strong>把 <code>WINFUNCTYPE</code> 回调存成变量；ctypes 调用期间释放 GIL，回调里重新取 GIL，别做耗时操作或抛异常。</li></ul></div><h2 id="工程现场-开发机正常-现场偶发崩溃" tabindex="-1">工程现场：开发机正常，现场偶发崩溃 <a class="header-anchor" href="#工程现场-开发机正常-现场偶发崩溃" aria-label="Permalink to &quot;工程现场：开发机正常，现场偶发崩溃&quot;">​</a></h2><p>某产测脚本用 Python 调用设备厂商的 <code>Calib.dll</code>：打开设备返回一个 <code>HANDLE</code>，再用它读校准数据。开发机是 32 位 Python，脚本写得随意——<code>argtypes</code> 只声明了前两个参数，<code>restype</code> 没写；<code>ReadCalib</code> 的输出结构体用 <code>ctypes.Structure</code> 抄了字段，但没核对长度。开发机上句柄值都很小，脚本跑了几个月没出问题。换到 64 位工控机后，句柄高位非零，函数返回被默认截成 <code>c_int</code>，后续调用偶尔成功、偶尔 <code>ERROR_INVALID_HANDLE</code>；另一个 <code>GlobalMemoryStatusEx</code> 的替代实现忘了填 <code>dwLength</code>，始终返回 0，脚本把内存读成了 0。</p><p>这些不是 ctypes 的 bug，而是 C ABI 的账没有算清。ctypes 不会读 C 头文件，也不理解 C++ 类、模板与异常；它把 Python 值按你声明的类型封送进调用帧，再把返回字按 <code>restype</code> 解释。声明错一个字段，结果就可能错；而错误常常只在 64 位、特定句柄值或特定机器上出现。下面按类型、结构、错误码、回调四块拆开。</p><h2 id="类型映射与调用约定-先和-c-头文件对账" tabindex="-1">类型映射与调用约定：先和 C 头文件对账 <a class="header-anchor" href="#类型映射与调用约定-先和-c-头文件对账" aria-label="Permalink to &quot;类型映射与调用约定：先和 C 头文件对账&quot;">​</a></h2><p>ctypes 提供的是 C 兼容类型，Windows 头文件里的别名必须映射到正确宽度。Windows 采用 LLP64：指针、<code>HANDLE</code>、<code>WPARAM</code>、<code>LPARAM</code>、<code>SIZE_T</code>、<code>DWORD_PTR</code> 在 64 位下都是 8 字节，而 <code>long</code>/<code>unsigned long</code> 仍是 4 字节；这与 Linux LP64 不同，所以 <code>ctypes.c_ulong</code> 在 Windows 上恰好对应 <code>DWORD</code>，但不能把 C 的 <code>long</code> 当 64 位。调用约定方面，<code>ctypes.WinDLL</code> 使用 stdcall（x86 上由被调方清栈），<code>CDLL</code> 使用 cdecl；x64 只有一种调用约定，但用 <code>WinDLL</code> 不会错。加载厂商 DLL 前确认位数与 Python 一致：32 位解释器加载 64 位 DLL 会抛 <code>OSError</code>（WinError 193，不是有效的 Win32 应用程序），反过来也一样。</p><div class="table-wrap"><table class="data"><caption>表 1 · Win32 类型到 ctypes 的映射与本机 64 位实测宽度（条件：64 位 CPython 3.12 / Windows）</caption><thead><tr><th>Win32 类型</th><th>ctypes 写法</th><th>64 位宽度</th><th>易错点</th></tr></thead><tbody><tr><td><code>DWORD</code> / <code>ULONG</code></td><td><code>wintypes.DWORD</code>（c_ulong）</td><td>4</td><td>与 64 位 <code>SIZE_T</code> 混用会截断</td></tr><tr><td><code>BOOL</code> / <code>INT</code></td><td><code>wintypes.BOOL</code> / <code>c_int</code></td><td>4</td><td>BOOL 是 4 字节整数，非 1 字节</td></tr><tr><td><code>HANDLE</code> / <code>HWND</code> / <code>HINSTANCE</code></td><td><code>wintypes.HANDLE</code> / <code>c_void_p</code></td><td>8</td><td>restype 不声明会被截成 32 位</td></tr><tr><td><code>WPARAM</code> / <code>LPARAM</code> / <code>LRESULT</code></td><td><code>wintypes.WPARAM</code> 等</td><td>8</td><td>x86 与 x64 宽度不同，签名要两边都对</td></tr><tr><td><code>SIZE_T</code> / <code>DWORD_PTR</code></td><td><code>ctypes.c_size_t</code></td><td>8</td><td>表示长度或位掩码时别用 DWORD</td></tr><tr><td><code>LPCWSTR</code> / <code>LPWSTR</code></td><td><code>wintypes.LPCWSTR</code> / 缓冲区</td><td>8（指针）</td><td>优先调 <code>W</code> 版 API，避免 ANSI 代码页问题</td></tr><tr><td><code>LARGE_INTEGER</code></td><td><code>ctypes.c_longlong</code></td><td>8</td><td>输出参数用 <code>byref</code>；注意联合体对齐</td></tr></tbody></table></div><p>把 C 原型翻译成 ctypes 时，建议按固定顺序核对：返回类型 → 调用约定 → 每个参数的方向（in/out/in-out）与宽度 → 结构体定义 → 错误约定。例如 <code>BOOL GetExitCodeProcess(HANDLE hProcess, LPDWORD lpExitCode);</code> 要写成 <code>restype=BOOL</code>、<code>argtypes=[HANDLE, POINTER(DWORD)]</code>，第二个参数传 <code>byref(DWORD())</code>；<code>LPDWORD</code> 不是 <code>DWORD</code>，漏掉 <code>POINTER</code> 会把整数当地址。<code>BOOL</code> 在 Win32 里是 4 字节整数，不能按 1 字节的 C <code>bool</code> 处理；<code>LPCVOID</code> 对应 <code>c_void_p</code>，可接受 <code>None</code> 表示 NULL；<code>LPCWSTR</code> 传入 Python <code>str</code> 时 ctypes 会转成宽字符指针，但该指针只在调用期间有效，不能保存后下次再用。遇到 <code>LARGE_INTEGER</code> 这类联合体，用 <code>Union</code> 定义 <code>QuadPart</code> 与 <code>LowPart/HighPart</code>，不要用普通 <code>Structure</code> 猜布局。</p><p><code>argtypes</code> 与 <code>restype</code> 不是“可选注解”。不写 <code>argtypes</code> 时，Python 整数按 C <code>int</code> 传递，传指针要用 <code>byref</code> 或 <code>POINTER</code> 包装；不写 <code>restype</code> 时一律按 <code>c_int</code> 解释，64 位指针会被截断或符号扩展。用 <code>wintypes.HANDLE</code> 接句柄、用 <code>wintypes.BOOL</code> 接返回值、用 <code>POINTER</code>/<code>byref</code> 传输出参数，是最低要求。DLL 的加载路径同样有安全边界：Windows 的 DLL 搜索顺序会受当前目录与环境变量影响，优先用 <code>os.add_dll_directory</code> 加入受控目录，或按绝对路径加载，不要依赖“程序当前目录刚好有那个 DLL”。</p><h2 id="结构体、输出参数与缓冲区-布局要自己证明" tabindex="-1">结构体、输出参数与缓冲区：布局要自己证明 <a class="header-anchor" href="#结构体、输出参数与缓冲区-布局要自己证明" aria-label="Permalink to &quot;结构体、输出参数与缓冲区：布局要自己证明&quot;">​</a></h2><p>ctypes 的 <code>Structure</code> 按 C 编译器的对齐规则排布字段：字段按自身对齐要求补齐，整体再按最大对齐补齐；因此不能用“把字段声明了”代替“布局正确”。<code>SYSTEM_INFO</code> 在 64 位下是 48 字节，<code>MEMORYSTATUSEX</code> 是 64 字节，<code>LARGE_INTEGER</code> 是 8 字节；实际项目里应把 <code>sizeof(Win32Struct)</code> 与 C 侧打印的 <code>sizeof</code> 对一遍，必要时写一个小的 C 程序或静态断言核对。<code>_pack_</code> 会改变对齐，只在协议/文件结构确实要求时用；Windows API 结构一般不要加 <code>_pack_</code>。联合体用 <code>Union</code> 表达，嵌套结构先定义子类型再引用。</p><p>输出参数分两类：标量与句柄用 <code>byref(var)</code>（比 <code>pointer(var)</code> 轻，不建临时指针对象）；写缓冲区用 <code>ctypes.create_string_buffer</code>，并显式把缓冲区长度传给函数。带 <code>cbSize</code>/<code>dwLength</code> 字段的结构，调用者必须先填结构长度，否则函数返回 <code>FALSE</code> 与 <code>ERROR_INVALID_PARAMETER</code>（本机实测错误码 87）；这是 Win32 的版本兼容机制，不是可选字段。返回指针的 API 要分清“谁拥有内存”：如果函数返回指向 DLL 内部或需要 <code>LocalFree</code>/<code>CoTaskMemFree</code> 的指针，ctypes 不会帮你释放，也不能用 <code>c_char_p</code> 直接当 Python 字符串永久持有。</p><p>字符串 API 最常见的坑是编码与缓冲区长度。优先调用 A/W 成对的 W 版（如 <code>GetModuleFileNameW</code>、<code>GetTempPathW</code>）：传入 <code>create_unicode_buffer(size)</code>，函数返回写入的字符数（多数 API 不含结尾 0，具体看文档）；若返回长度达到或超过缓冲区大小，说明被截断，要按更大缓冲区重试，部分 API 可先用 0 长度或 NULL 探测所需长度。不要用 <code>c_char_p</code> 接收需要写入的缓冲区，它会把内存当只读字符串，写入可能破坏对象；返回的字符串若由 API 分配，还要按文档用对应函数释放。路径尽量使用绝对路径并做合法性校验，注意长路径、UNC 与设备路径的截断和歧义。</p><h2 id="ctypes-errors">错误处理与句柄归属：返回 0 只是开始</h2><p>Win32 的错误码通过线程本地的 LastError 暴露。用 <code>ctypes.WinDLL(&quot;kernel32&quot;, use_last_error=True)</code> 加载后，ctypes 会在调用返回时把 LastError 快照到 <code>ctypes.get_last_error()</code>；旧的 <code>ctypes.windll</code> 不保证做这个快照，容易读到 0。调用前先 <code>ctypes.set_last_error(0)</code>，调用后检查返回值，再取错误码并用 <code>ctypes.WinError(err)</code> 转成异常或映射为自己的错误类型。有些函数失败不一定通过 LastError 表达（如返回 <code>NULL</code> 与错误码组合），要按文档分别处理；<code>BOOL</code> 返回值只有 0 与非 0，别拿它当 HRESULT。</p><p>句柄的所有权必须写清：<code>GetCurrentProcess</code> 返回伪句柄 <code>-1</code>，不能 <code>CloseHandle</code>；<code>CreateFile</code> 失败时返回 <code>INVALID_HANDLE_VALUE</code>（不是 <code>NULL</code>）；<code>OpenProcess</code> 返回 <code>NULL</code> 表示失败。自己的句柄用 <code>try/finally</code> 确保关闭，线程、事件、文件映射等还要考虑等待与取消。把句柄装进 dataclass 或上下文管理器时，别让对象在复制、异常或进程退出时被“顺手”关闭两次。对不可信输入，先校验长度、路径与参数范围，再传给 API；ctypes 不做边界检查，C 侧的缓冲区溢出会直接打穿进程。</p><div class="table-wrap"><table class="data"><caption>表 2 · ctypes 常见错误、症状与修正（条件：64 位 Windows；厂商 C DLL 与 Win32 API 混用）</caption><thead><tr><th>错误写法</th><th>典型症状</th><th>修正</th></tr></thead><tbody><tr><td>不设 <code>restype</code>，句柄按 <code>c_int</code> 返回</td><td>高位非零的句柄变负或截断；偶发 INVALID_HANDLE</td><td><code>restype = wintypes.HANDLE</code>/<code>c_void_p</code></td></tr><tr><td>结构体漏字段或对齐不符</td><td><code>sizeof</code> 与 C 不符；读出的值乱码</td><td>逐字段核对；打印 <code>sizeof</code>；必要时 C 侧断言</td></tr><tr><td><code>dwLength</code>/<code>cbSize</code> 未填</td><td>返回 0，LastError=87</td><td>调用前赋 <code>sizeof(self)</code> 或文档要求值</td></tr><tr><td>用 <code>windll</code> 后读 <code>get_last_error</code></td><td>错误码总为 0 或旧值</td><td><code>WinDLL(..., use_last_error=True)</code> 并先清零</td></tr><tr><td>回调只传匿名 lambda，未保存引用</td><td>调用中或返回后随机崩溃</td><td>保存 <code>WINFUNCTYPE</code> 对象到变量/成员，调用结束前不释放</td></tr><tr><td>32 位 Python 加载 64 位 DLL</td><td><code>OSError: [WinError 193]</code></td><td>Python、DLL 与依赖统一位数；用 <code>sys.maxsize</code> 自检</td></tr><tr><td>用 Python 字符串调 ANSI API 或 <code>_A</code> 后缀</td><td>中文路径乱码；<code>?</code> 字符</td><td>优先 <code>W</code> 版 API，传 <code>str</code>/<code>LPCWSTR</code></td></tr></tbody></table></div><h2 id="回调与线程-gil-与生命周期都要管" tabindex="-1">回调与线程：GIL 与生命周期都要管 <a class="header-anchor" href="#回调与线程-gil-与生命周期都要管" aria-label="Permalink to &quot;回调与线程：GIL 与生命周期都要管&quot;">​</a></h2><p>枚举窗口、进度回调、事件回调等场景需要把 Python 函数传进 C。用 <code>ctypes.WINFUNCTYPE</code> 定义回调类型（<code>CFUNCTYPE</code> 用于 cdecl，<code>WINFUNCTYPE</code> 用于 stdcall，x64 下两者等价），把函数包装成实例并存进变量，调用期间保证它不会被 GC；如果回调是类的成员，把实例挂在长期存活的对象上。ctypes 在调用外部函数时会释放 GIL，C 线程回调 Python 时会尝试重新获取 GIL；因此回调里不要阻塞、不要长时间持锁，也不要让异常逃出回调——异常通常不会传回调用者，反而可能让进程终止或静默失败。复杂回调逻辑应尽量搬到 Python 主循环，用队列传递数据。</p><p>线程方面，把 Win32 调用放到 worker 线程没有问题，但注意 Python 线程与 OS 线程的映射、回调在哪个线程执行，以及 Windows 的 STA/MTA 要求：涉及 COM 对象（如 shell、Office、ActiveX）时应使用 <code>pythoncom.CoInitialize</code>/<code>comtypes</code>，而不是用 ctypes 直接手撸 vtable。ctypes 适合“稳定 C ABI、低频、数据量小”的调用；对 C++ 类、异常、STL 或高频大数组，改用 pybind11/C 扩展、CFFI 或进程隔离更合适。Demo 用 <code>EnumWindows</code> 只演示回调绑定，真实的窗口自动化还应考虑 UIA 与权限级别（UIPI）：低权限进程无法向高权限窗口发送消息，这是安全机制，不是 ctypes 的 bug。</p><p>还有一个常见误解：ctypes 调用“慢”到不能用。单次简单调用通常只是微秒级，真正慢的是逐字段构造结构体、把大数组转成 Python 列表和频繁的字符串编码；批量数据应一次传入缓冲区，用 <code>memoryview</code>、ctypes 数组或 NumPy 的 ctypes 接口共享内存，而不是在 Python 循环里逐点调用。反过来，如果采集循环要求毫秒级硬实时或每帧数千次调用，即使 ctypes 能跑，也要评估 GIL、GC 与错误处理开销，必要时下沉为 C 扩展或放到独立进程。把“接口能通”和“性能达标”分开验证，才不会被一次基准测试的数字误导。</p><h2 id="可运行-demo-句柄、结构体与-lasterror-实测" tabindex="-1">可运行 Demo：句柄、结构体与 LastError 实测 <a class="header-anchor" href="#可运行-demo-句柄、结构体与-lasterror-实测" aria-label="Permalink to &quot;可运行 Demo：句柄、结构体与 LastError 实测&quot;">​</a></h2><p>下面这段脚本在本机 64 位 Windows、CPython 3.12 上直接调用 kernel32/user32：对比默认返回与 <code>c_void_p</code> 的句柄差异、用 <code>GetExitCodeProcess</code> 读输出参数、用无效句柄观察 LastError、核对 <code>SYSTEM_INFO</code>/<code>MEMORYSTATUSEX</code> 的大小、验证 <code>dwLength</code> 填错时的错误码（87），最后用 <code>EnumWindows</code> 演示回调。它不依赖第三方包，部分输出（PID 与窗口数）只打印关系与布尔值，保证在不同机器上可复现。</p><pre><code>import ctypes
import os
from ctypes import wintypes

k32 = ctypes.WinDLL(&quot;kernel32&quot;, use_last_error=True)
user32 = ctypes.WinDLL(&quot;user32&quot;, use_last_error=True)

# [1] 基本调用：默认 restype 与 os.getpid 对比
k32.GetCurrentProcessId.restype = wintypes.DWORD
print(f&quot;[1] pid match: {k32.GetCurrentProcessId() == os.getpid()} (ctypes == os.getpid())&quot;)

# [2] 句柄被截断：不设 restype 时默认 c_int，-1 会被当成 32 位
k32.GetCurrentProcess.restype = ctypes.c_int
print(f&quot;[2] GetCurrentProcess default(c_int): {k32.GetCurrentProcess()}&quot;)
k32.GetCurrentProcess.restype = ctypes.c_void_p
print(f&quot;[2] GetCurrentProcess c_void_p: {k32.GetCurrentProcess():#x}&quot;)

# [3] 输出参数：拿当前进程句柄，取退出码（STILL_ACTIVE = 259）
k32.GetCurrentProcess.restype = wintypes.HANDLE
proc = k32.GetCurrentProcess()
k32.GetExitCodeProcess.argtypes = [wintypes.HANDLE, ctypes.POINTER(wintypes.DWORD)]
k32.GetExitCodeProcess.restype = wintypes.BOOL
code = wintypes.DWORD()
ok = k32.GetExitCodeProcess(proc, ctypes.byref(code))
print(f&quot;[3] GetExitCodeProcess: ret={ok}, code={code.value} (STILL_ACTIVE=259)&quot;)

# [4] 错误码：需要 use_last_error=True，随后用 get_last_error 取
k32.CloseHandle.argtypes = [wintypes.HANDLE]
k32.CloseHandle.restype = wintypes.BOOL
ctypes.set_last_error(0)
ok = k32.CloseHandle(wintypes.HANDLE(0xDEADBEEF))
err = ctypes.get_last_error()
print(f&quot;[4] CloseHandle(0xDEADBEEF): ret={ok}, last_error={err} (ERROR_INVALID_HANDLE=6)&quot;)

# [5] 高精度计数器：64 位整数要显式给出
freq = ctypes.c_longlong()
k32.QueryPerformanceFrequency.argtypes = [ctypes.POINTER(ctypes.c_longlong)]
k32.QueryPerformanceFrequency.restype = wintypes.BOOL
ok = k32.QueryPerformanceFrequency(ctypes.byref(freq))
print(f&quot;[5] QPF: ok={bool(ok)}, freq={freq.value}, tick={1e9 / freq.value:.1f} ns&quot;)

# [6] 结构体布局：指针按机器字长对齐
class SYSTEM_INFO(ctypes.Structure):
    _fields_ = [
        (&quot;wProcessorArchitecture&quot;, wintypes.WORD),
        (&quot;wReserved&quot;, wintypes.WORD),
        (&quot;dwPageSize&quot;, wintypes.DWORD),
        (&quot;lpMinimumApplicationAddress&quot;, ctypes.c_void_p),
        (&quot;lpMaximumApplicationAddress&quot;, ctypes.c_void_p),
        (&quot;dwActiveProcessorMask&quot;, ctypes.c_size_t),
        (&quot;dwNumberOfProcessors&quot;, wintypes.DWORD),
        (&quot;dwProcessorType&quot;, wintypes.DWORD),
        (&quot;dwAllocationGranularity&quot;, wintypes.DWORD),
        (&quot;wProcessorLevel&quot;, wintypes.WORD),
        (&quot;wProcessorRevision&quot;, wintypes.WORD),
    ]

si = SYSTEM_INFO()
k32.GetSystemInfo.argtypes = [ctypes.POINTER(SYSTEM_INFO)]
k32.GetSystemInfo.restype = None
k32.GetSystemInfo(ctypes.byref(si))
print(f&quot;[6] SYSTEM_INFO sizeof={ctypes.sizeof(SYSTEM_INFO)}, page={si.dwPageSize}, &quot;
      f&quot;granularity={si.dwAllocationGranularity}&quot;)

# [7] 长度字段必须由调用者填写：填错返回 0 + ERROR_INVALID_PARAMETER
class MEMORYSTATUSEX(ctypes.Structure):
    _fields_ = [
        (&quot;dwLength&quot;, wintypes.DWORD),
        (&quot;dwMemoryLoad&quot;, wintypes.DWORD),
        (&quot;ullTotalPhys&quot;, ctypes.c_ulonglong),
        (&quot;ullAvailPhys&quot;, ctypes.c_ulonglong),
        (&quot;ullTotalPageFile&quot;, ctypes.c_ulonglong),
        (&quot;ullAvailPageFile&quot;, ctypes.c_ulonglong),
        (&quot;ullTotalVirtual&quot;, ctypes.c_ulonglong),
        (&quot;ullAvailVirtual&quot;, ctypes.c_ulonglong),
        (&quot;ullAvailExtendedVirtual&quot;, ctypes.c_ulonglong),
    ]

k32.GlobalMemoryStatusEx.argtypes = [ctypes.POINTER(MEMORYSTATUSEX)]
k32.GlobalMemoryStatusEx.restype = wintypes.BOOL
ms = MEMORYSTATUSEX()
ms.dwLength = 0
ctypes.set_last_error(0)
bad = k32.GlobalMemoryStatusEx(ctypes.byref(ms))
print(f&quot;[7] MEMORYSTATUSEX sizeof={ctypes.sizeof(MEMORYSTATUSEX)}, wrong dwLength: &quot;
      f&quot;ret={bad}, err={ctypes.get_last_error()}&quot;)
ms.dwLength = ctypes.sizeof(ms)
good = k32.GlobalMemoryStatusEx(ctypes.byref(ms))
print(f&quot;[7] correct dwLength: ret={good}, total_phys&gt;0={ms.ullTotalPhys &gt; 0}&quot;)

# [8] 回调：类型、GIL 与生命周期
WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
user32.EnumWindows.argtypes = [WNDENUMPROC, wintypes.LPARAM]
user32.EnumWindows.restype = wintypes.BOOL
seen = [0]

def on_window(hwnd, lparam):
    seen[0] += 1
    return True

cb = WNDENUMPROC(on_window)  # 必须持有引用，不能在调用后立即被 GC
ok = user32.EnumWindows(cb, 0)
print(f&quot;[8] EnumWindows: ok={bool(ok)}, top_level_count&gt;0={seen[0] &gt; 0} (callback kept alive)&quot;)

# [9] 常见类型的宽度：Windows 是 LLP64，long 仍是 32 位
print(f&quot;[9] sizeof: DWORD={ctypes.sizeof(wintypes.DWORD)} WPARAM={ctypes.sizeof(wintypes.WPARAM)} &quot;
      f&quot;HANDLE={ctypes.sizeof(wintypes.HANDLE)} BOOL={ctypes.sizeof(wintypes.BOOL)} c_ulong={ctypes.sizeof(ctypes.c_ulong)}&quot;)
</code></pre><p><strong>运行：</strong>保存为 <code>ctypes_demo.py</code>，在 64 位 Windows 上执行 <code>python ctypes_demo.py</code>。<strong>本机实际输出：</strong></p><pre><code>[1] pid match: True (ctypes == os.getpid())
[2] GetCurrentProcess default(c_int): -1
[2] GetCurrentProcess c_void_p: 0xffffffffffffffff
[3] GetExitCodeProcess: ret=1, code=259 (STILL_ACTIVE=259)
[4] CloseHandle(0xDEADBEEF): ret=0, last_error=6 (ERROR_INVALID_HANDLE=6)
[5] QPF: ok=True, freq=10000000, tick=100.0 ns
[6] SYSTEM_INFO sizeof=48, page=4096, granularity=65536
[7] MEMORYSTATUSEX sizeof=64, wrong dwLength: ret=0, err=87
[7] correct dwLength: ret=1, total_phys&gt;0=True
[8] EnumWindows: ok=True, top_level_count&gt;0=True (callback kept alive)
[9] sizeof: DWORD=4 WPARAM=8 HANDLE=8 BOOL=4 c_ulong=4
</code></pre><p><strong>怎么读：</strong>第 1 行验证基础调用；第 2 行是重点——同一伪句柄 <code>-1</code> 在默认 <code>c_int</code> 下是 <code>-1</code>，在 <code>c_void_p</code> 下是 <code>0xffffffffffffffff</code>，若不声明 <code>restype</code>，真实句柄会在 64 位被截断。第 3 行通过 <code>byref</code> 拿到 <code>STILL_ACTIVE=259</code>；第 4 行用无效句柄触发 <code>ERROR_INVALID_HANDLE=6</code>，证明 <code>use_last_error</code> 链路生效；第 5 行 QPF 为 10 MHz（100 ns/tick）。第 6、7 行核对结构体大小：<code>SYSTEM_INFO</code> 48 字节、<code>MEMORYSTATUSEX</code> 64 字节；<code>dwLength</code> 填 0 时返回 0 且错误码 87，填对后读取成功。第 8 行证明回调可用，第 9 行给出类型宽度：<code>WPARAM</code>、<code>HANDLE</code> 是 8 字节，<code>DWORD</code>、<code>BOOL</code>、<code>c_ulong</code> 是 4 字节。<strong>验证与改动：</strong>给 <code>GetCurrentProcess</code> 改成 <code>restype = ctypes.c_int</code> 并传给 <code>GetExitCodeProcess</code>，后者会因参数类型不符报 <code>ArgumentError</code>（64 位下有 <code>argtypes</code> 时会被拦下）；若同时不写 <code>argtypes</code>，则可能悄悄截断。把 <code>ms.dwLength</code> 改成 32 仍会返回错误 87；把回调变量 <code>cb</code> 删掉再调用，属于未定义行为，不要在生产里试。</p><h2 id="何时不用-ctypes-替代方案与边界" tabindex="-1">何时不用 ctypes：替代方案与边界 <a class="header-anchor" href="#何时不用-ctypes-替代方案与边界" aria-label="Permalink to &quot;何时不用 ctypes：替代方案与边界&quot;">​</a></h2><p>ctypes 的定位是“稳定的 C ABI 薄封装”：调系统 API、读少量结构、低频控制厂商 DLL、写诊断脚本，它很合适。遇到 C++ 类与异常、模板/STL 参数、高频大数组搬运、需要 C 头文件自动生成绑定的项目，应优先考虑 pybind11、SIP 或独立 C 扩展；COM/ActiveX 与 Office 自动化用 <code>comtypes</code>/<code>pywin32</code>，不要手写 vtable；复杂协议或可能崩溃的第三方库放进子进程，通过管道或共享内存交换数据，主进程只做监督。CFFI 提供更接近 C 声明式的写法，适合有头文件可复用的场景；Cython 适合把热点循环下沉。选型时算三笔账：每秒调用次数与封送量、错误处理与内存所有权是否可控、崩溃是否允许拖垮采集主进程。</p><p>部署前还要验证位数、运行库与加载路径。64 位 Python 配 64 位 DLL；依赖的 CRT 版本一致；用绝对路径或 <code>os.add_dll_directory</code> 控制加载目录；避免从可写目录（如下载目录、当前目录）加载 DLL。给脚本加“启动自检”：打印 <code>sys.version</code>、<code>sys.maxsize</code>、DLL 路径与版本、关键结构体 <code>sizeof</code>，一旦现场报错，第一屏日志就能判断是位数、类型还是路径问题。</p><p>还要考虑旧 Windows 上的函数缺失：<code>GetDpiForWindow</code>、<code>GetSystemMetricsForDpi</code>、<code>SetProcessDpiAwarenessContext</code> 等并非每个版本都有，直接取属性会抛 <code>AttributeError</code>；应先探测函数是否存在，再回退到旧 API，或明确提示系统不支持。结构体也可能随版本扩长（如 <code>OSVERSIONINFOEX</code>、<code>DISPLAY_DEVICE</code>），要按 <code>dwSize</code>/<code>cbSize</code> 与目标系统版本填对。对只在较新系统可用的能力，脚本应记录能力探测结果，而不是把异常直接抛给现场操作员。</p><ol class="steps"><li><strong>对头文件：</strong>找到 C 函数原型与结构体定义，逐项写 <code>argtypes</code>、<code>restype</code> 与字段；句柄用 <code>HANDLE</code>/<code>c_void_p</code>，长度用 <code>c_size_t</code>。</li><li><strong>先测 ABI：</strong>打印结构体 <code>sizeof</code> 与关键字段偏移，与 C 侧或文档核对；核对 Python 与 DLL 位数；必要时写最小 C 程序验证。</li><li><strong>管好错误：</strong>用 <code>WinDLL(..., use_last_error=True)</code>，调用前清零；检查返回值，失败取错误码并映射业务错误；不要忽略 <code>BOOL</code> 返回 0。</li><li><strong>管好资源：</strong>明确句柄所有权，<code>try/finally</code> 关闭；区分 <code>NULL</code> 与 <code>INVALID_HANDLE_VALUE</code>；不关闭伪句柄；缓冲区长度显式传递。</li><li><strong>回调保活：</strong>保存 <code>WINFUNCTYPE</code> 实例；回调内不做重活、不抛异常；理解 GIL 释放与重入；必要时用队列交回主线程。</li><li><strong>选替代：</strong>C++/COM/高频数组/不可信库分别评估 pybind11、comtypes、CFFI 或子进程隔离；不要让一次 DLL 崩溃带走采集进程。</li><li><strong>现场自检：</strong>启动日志记录 Python 位数、版本、DLL 路径、关键 <code>sizeof</code> 与自检结果；升级 Python 或 DLL 后重跑一遍。</li></ol><p>适用边界：本文针对 64 位 Windows 上的 CPython 与 Win32/C DLL；32 位下句柄与指针为 4 字节，<code>sizeof</code> 与个别输出会不同，Demo 中的 48/64 字节与数值仅对应本机 64 位环境。Demo 验证了基本类型、结构体、LastError 与回调，但未覆盖所有 API 的错误语义、COM 线程模型、SEH 异常与多线程回调；<code>EnumWindows</code> 的窗口数量随机器变化，因此只打印布尔值。ctypes 不会为 C 侧越界或错误指针兜底，生产使用必须按目标 Windows 版本、DLL 头文件与安全要求逐项验证。</p><div class="rel-links"><h2>相关阅读</h2><ul><li><a href="/host/06-python-mfc/cpp-python-interop.html">C++ 与 Python 互操作</a>：pybind11、SIP、ctypes 与进程隔离的选型。</li><li><a href="/host/06-python-mfc/mfc-legacy.html">MFC / Win32 存量开发</a>：句柄、消息与线程边界。</li><li><a href="/host/06-python-mfc/python-offline-wheelhouse.html">Python 离线依赖与 wheelhouse</a>：扩展 wheel 的 ABI 与离线交付。</li><li><a href="/host/06-python-mfc/">返回 Python、MFC 与系统集成</a></li></ul></div><h2 id="来源与边界" tabindex="-1">来源与边界 <a class="header-anchor" href="#来源与边界" aria-label="Permalink to &quot;来源与边界&quot;">​</a></h2><ol><li>Python Documentation, <em>ctypes — A foreign function library for Python</em>（官方文档，A）：<code>WinDLL</code>、<code>argtypes</code>/<code>restype</code>、<code>Structure</code>、<code>WINFUNCTYPE</code>、<code>use_last_error</code> 与回调生命周期。<a href="https://docs.python.org/3/library/ctypes.html" target="_blank" rel="noopener">docs.python.org</a></li><li>Microsoft Learn, <em>Windows Data Types</em>（官方文档，A）：<code>DWORD</code>、<code>HANDLE</code>、<code>WPARAM</code>、<code>SIZE_T</code> 等类型的宽度与定义；Windows 为 LLP64。<a href="https://learn.microsoft.com/en-us/windows/win32/winprog/windows-data-types" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>GetExitCodeProcess</em>、<em>GetLastError</em> 与 <em>CloseHandle</em>（官方 API 文档，A）：返回值、伪句柄、<code>STILL_ACTIVE</code> 与错误码语义。<a href="https://learn.microsoft.com/en-us/windows/win32/api/processthreadsapi/nf-processthreadsapi-getexitcodeprocess" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>SYSTEM_INFO</em>、<em>MEMORYSTATUSEX</em>、<em>GetSystemInfo</em> 与 <em>GlobalMemoryStatusEx</em>（官方 API 文档，A）：结构体字段、对齐、<code>dwLength</code> 要求与返回值。<a href="https://learn.microsoft.com/en-us/windows/win32/api/sysinfoapi/nf-sysinfoapi-globalmemorystatusex" target="_blank" rel="noopener">learn.microsoft.com</a></li><li>Microsoft Learn, <em>EnumWindows</em> 与 <em>QueryPerformanceFrequency</em>（官方 API 文档，A）：回调签名、返回值与高精度计数器语义。<a href="https://learn.microsoft.com/en-us/windows/win32/api/winuser/nf-winuser-enumwindows" target="_blank" rel="noopener">learn.microsoft.com</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/api/profileapi/nf-profileapi-queryperformancefrequency" target="_blank" rel="noopener">QueryPerformanceFrequency</a></li><li>工程经验（D）：32 位开发机迁 64 位现场后句柄截断、<code>dwLength</code> 漏填等来自自动化脚本集成场景的合成；Demo 在本机 64 位 Windows + CPython 3.12.14 实际运行，输出与正文一致。不同 Windows 版本、32 位 Python、厂商 DLL 的具体行为需按目标环境复测；Demo 未覆盖 COM、SEH 与多线程回调。</li></ol>`,37)])])}const L=o(s,[["render",r]]);export{u as __pageData,L as default};
