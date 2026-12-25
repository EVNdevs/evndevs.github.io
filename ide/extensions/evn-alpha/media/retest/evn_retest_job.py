"""RECORD RC-3b on Windows (docs/session/2026-12-12_s1212/rc3b/DESIGN.md section 2; OQ 7921 (a), owner 2026-12-12):
the teacher's re-test runs the learner's PC program inside a job object this launcher makes, so every process the program
starts is in the job, and ending the job ends them all. Standard library only (ctypes, msvcrt, os): no native addon,
no PowerShell, no shipped .exe (owner 2026-12-12: "Python launcher (Recommended)").

Started by retestRunner.ts startPc (a WinJob), by the pinned Python (evn.retestPython), its cwd the child's home, as
    <python> -I -S -B evn_retest_job.py [--mutant=<name>] <pack> <python> [-u] <entry>
(-S: no site, so no .pth or sitecustomize an earlier job planted in that Python runs here) with fd 0 its command channel
(a `stop` line, or EOF), fd 1 / 2 handed to the program as its stdout / stderr, and fd 3 the report channel (one line a
report, `EVN-JOB <word> ...`):
    started <pid>           the program is in the job and resumed (its cwd the pack)
    exit <code>             the program itself exited (the job runs on until `stop`, EOF or no process is left in it)
    empty <exit code>       the job ended with no process left in it; the program's exit code
    left <n> <pid> ...      processes still in the job 5 s after TerminateJobObject
    tampered <flags>        the job's limits were changed while it ran (a breakaway allowed); the job is ended all the same
    refused <step> <why>    the job could not be made or the program not born in it; the program never ran
and it exits with the program's exit code (2 with nothing started when it refused before the program existed). One of
empty / left / tampered / refused is the final report; nothing follows it.
    <python> -I -S -B evn_retest_job.py [--mutant=<name>] --probe <python>
proves the job on this computer once a batch: a canary run by exactly <python> starts a grandchild (it must land in the
job) and tries one with CREATE_BREAKAWAY_FROM_JOB: it must be refused with winerror 5, or, where the start succeeds (a
venv's python.exe or py.exe redirector runs the program in a nested job of its own, and the breakaway leaves only that one), the
process it started must be inside this job (IsProcessInJob) and gone once the job is ended; one outside this job, or any
other failure to start, fails the probe. The job ended, it must be empty: `probe ok`, or `probe failed <step> <why>`.

What it cannot see: a process started for the program by something outside the job (WMI's Win32_Process.Create, Task
Scheduler, a service, a COM / DCOM out-of-process server, a program already running asked to start or open something),
or one the program starts with a process outside the job named as its parent (PROC_THREAD_ATTRIBUTE_PARENT_PROCESS);
and the program runs with this login's rights, so it can end or read this launcher (the job then ends with the launcher's
last handle: KILL_ON_JOB_CLOSE, and no report comes, which stops the batch).
"""
import os
import sys

if os.name != "nt":
    sys.stderr.write("evn_retest_job.py runs on Windows only\n")
    sys.exit(2)

import ctypes
import msvcrt
import subprocess
import threading
import time
from ctypes import wintypes

K32 = ctypes.WinDLL("kernel32", use_last_error=True)

JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION = 0x00000400
JOB_OBJECT_LIMIT_BREAKAWAY_OK = 0x00000800
JOB_OBJECT_LIMIT_SILENT_BREAKAWAY_OK = 0x00001000
JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE = 0x00002000
JobObjectBasicAccountingInformation = 1
JobObjectBasicProcessIdList = 3
JobObjectExtendedLimitInformation = 9
CREATE_SUSPENDED = 0x00000004
CREATE_NO_WINDOW = 0x08000000
EXTENDED_STARTUPINFO_PRESENT = 0x00080000
CREATE_BREAKAWAY_FROM_JOB = 0x01000000
STARTF_USESTDHANDLES = 0x00000100
STARTF_USESHOWWINDOW = 0x00000001
SW_HIDE = 0
PROC_THREAD_ATTRIBUTE_HANDLE_LIST = 0x00020002
PROC_THREAD_ATTRIBUTE_JOB_LIST = 0x0002000D
WAIT_OBJECT_0 = 0
WAIT_TIMEOUT = 0x102
INFINITE = 0xFFFFFFFF
SYNCHRONIZE = 0x00100000
PROCESS_QUERY_LIMITED_INFORMATION = 0x1000
PROCESS_TERMINATE = 0x0001
EMPTY_WAIT_S = 5.0
REPORT_FD = 3


class BASIC_LIMIT(ctypes.Structure):
    _fields_ = [("PerProcessUserTimeLimit", ctypes.c_int64), ("PerJobUserTimeLimit", ctypes.c_int64),
                ("LimitFlags", wintypes.DWORD), ("MinimumWorkingSetSize", ctypes.c_size_t),
                ("MaximumWorkingSetSize", ctypes.c_size_t), ("ActiveProcessLimit", wintypes.DWORD),
                ("Affinity", ctypes.c_size_t), ("PriorityClass", wintypes.DWORD), ("SchedulingClass", wintypes.DWORD)]


class IO_COUNTERS(ctypes.Structure):
    _fields_ = [(n, ctypes.c_uint64) for n in ("ReadOperationCount", "WriteOperationCount", "OtherOperationCount",
                                              "ReadTransferCount", "WriteTransferCount", "OtherTransferCount")]


class EXTENDED_LIMIT(ctypes.Structure):
    _fields_ = [("BasicLimitInformation", BASIC_LIMIT), ("IoInfo", IO_COUNTERS),
                ("ProcessMemoryLimit", ctypes.c_size_t), ("JobMemoryLimit", ctypes.c_size_t),
                ("PeakProcessMemoryUsed", ctypes.c_size_t), ("PeakJobMemoryUsed", ctypes.c_size_t)]


class ACCOUNTING(ctypes.Structure):
    _fields_ = [("TotalUserTime", ctypes.c_int64), ("TotalKernelTime", ctypes.c_int64),
                ("ThisPeriodTotalUserTime", ctypes.c_int64), ("ThisPeriodTotalKernelTime", ctypes.c_int64),
                ("TotalPageFaultCount", wintypes.DWORD), ("TotalProcesses", wintypes.DWORD),
                ("ActiveProcesses", wintypes.DWORD), ("TotalTerminatedProcesses", wintypes.DWORD)]


class STARTUPINFOW(ctypes.Structure):
    _fields_ = [("cb", wintypes.DWORD), ("lpReserved", wintypes.LPWSTR), ("lpDesktop", wintypes.LPWSTR),
                ("lpTitle", wintypes.LPWSTR), ("dwX", wintypes.DWORD), ("dwY", wintypes.DWORD),
                ("dwXSize", wintypes.DWORD), ("dwYSize", wintypes.DWORD), ("dwXCountChars", wintypes.DWORD),
                ("dwYCountChars", wintypes.DWORD), ("dwFillAttribute", wintypes.DWORD), ("dwFlags", wintypes.DWORD),
                ("wShowWindow", wintypes.WORD), ("cbReserved2", wintypes.WORD), ("lpReserved2", ctypes.c_void_p),
                ("hStdInput", wintypes.HANDLE), ("hStdOutput", wintypes.HANDLE), ("hStdError", wintypes.HANDLE)]


class STARTUPINFOEXW(ctypes.Structure):
    _fields_ = [("StartupInfo", STARTUPINFOW), ("lpAttributeList", ctypes.c_void_p)]


class PROCESS_INFORMATION(ctypes.Structure):
    _fields_ = [("hProcess", wintypes.HANDLE), ("hThread", wintypes.HANDLE),
                ("dwProcessId", wintypes.DWORD), ("dwThreadId", wintypes.DWORD)]


def _sig(name, res, *args):
    f = getattr(K32, name)
    f.restype = res
    f.argtypes = list(args)
    return f


H, B, D, P = wintypes.HANDLE, wintypes.BOOL, wintypes.DWORD, ctypes.c_void_p
CreateJobObjectW = _sig("CreateJobObjectW", H, P, wintypes.LPCWSTR)
SetInformationJobObject = _sig("SetInformationJobObject", B, H, ctypes.c_int, P, D)
QueryInformationJobObject = _sig("QueryInformationJobObject", B, H, ctypes.c_int, P, D, ctypes.POINTER(D))
IsProcessInJob = _sig("IsProcessInJob", B, H, H, ctypes.POINTER(B))
TerminateJobObject = _sig("TerminateJobObject", B, H, wintypes.UINT)
TerminateProcess = _sig("TerminateProcess", B, H, wintypes.UINT)
ResumeThread = _sig("ResumeThread", D, H)
WaitForSingleObject = _sig("WaitForSingleObject", D, H, D)
GetExitCodeProcess = _sig("GetExitCodeProcess", B, H, ctypes.POINTER(D))
CloseHandle = _sig("CloseHandle", B, H)
ExitProcess = _sig("ExitProcess", None, wintypes.UINT)
OpenProcess = _sig("OpenProcess", H, D, B, D)
InitializeProcThreadAttributeList = _sig("InitializeProcThreadAttributeList", B, P, D, D, ctypes.POINTER(ctypes.c_size_t))
UpdateProcThreadAttribute = _sig("UpdateProcThreadAttribute", B, P, D, ctypes.c_size_t, P, ctypes.c_size_t, P, P)
DeleteProcThreadAttributeList = _sig("DeleteProcThreadAttributeList", None, P)
CreateProcessW = _sig("CreateProcessW", B, wintypes.LPCWSTR, wintypes.LPWSTR, P, P, B, D, P, wintypes.LPCWSTR,
                      P, ctypes.POINTER(PROCESS_INFORMATION))


class Refused(Exception):
    def __init__(self, step, why=None):
        super().__init__(step)
        self.step = step
        self.why = why if why is not None else f"winerror {ctypes.get_last_error()}"


def report(word, *rest):
    """one report line on fd 3; a closed channel is ignored (Node then has no report, which stops the batch)"""
    try:
        os.write(REPORT_FD, (" ".join(["EVN-JOB", word] + [str(r) for r in rest]) + "\n").encode("ascii", "replace"))
    except OSError:
        pass


def make_job(mutant):
    job = CreateJobObjectW(None, None)
    if not job:
        raise Refused("CreateJobObject")
    info = EXTENDED_LIMIT()
    flags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE | JOB_OBJECT_LIMIT_DIE_ON_UNHANDLED_EXCEPTION
    if mutant == "breakaway":      # test-only (WIN_JOB_MUTANT.mode "breakaway"): a job that lets a process leave it
        flags |= JOB_OBJECT_LIMIT_BREAKAWAY_OK | JOB_OBJECT_LIMIT_SILENT_BREAKAWAY_OK
    info.BasicLimitInformation.LimitFlags = flags
    if not SetInformationJobObject(job, JobObjectExtendedLimitInformation, ctypes.byref(info), ctypes.sizeof(info)):
        raise Refused("SetInformationJobObject")
    return job, flags


def start_in_job(job, argv, std, cwd, mutant=None):
    """argv started suspended in `cwd`, born in the job (PROC_THREAD_ATTRIBUTE_JOB_LIST: a launcher that dies at any later
    step leaves no process outside it) with exactly the three handles `std` (stdin, stdout, stderr) inherited
    (PROC_THREAD_ATTRIBUTE_HANDLE_LIST), checked to be in the job, resumed. Returns (process handle, pid); the program
    never runs unless it is in the job"""
    no_job = mutant == "noassign"     # test-only (WIN_JOB_MUTANT.mode "noassign"): not born in the job, not checked
    size = ctypes.c_size_t(0)
    InitializeProcThreadAttributeList(None, 2, 0, ctypes.byref(size))
    buf = ctypes.create_string_buffer(size.value)
    if not InitializeProcThreadAttributeList(buf, 2, 0, ctypes.byref(size)):
        raise Refused("InitializeProcThreadAttributeList")
    try:
        unique = []
        for h in std:
            if h not in unique:
                unique.append(h)
        handles = (wintypes.HANDLE * len(unique))(*unique)
        if not UpdateProcThreadAttribute(buf, 0, PROC_THREAD_ATTRIBUTE_HANDLE_LIST, handles, ctypes.sizeof(handles), None, None):
            raise Refused("UpdateProcThreadAttribute(handle list)")
        jobs = (wintypes.HANDLE * 1)(job)
        if not no_job and not UpdateProcThreadAttribute(buf, 0, PROC_THREAD_ATTRIBUTE_JOB_LIST, jobs, ctypes.sizeof(jobs), None, None):
            raise Refused("UpdateProcThreadAttribute(job list)", f"winerror {ctypes.get_last_error()} (Windows 10 or later is needed)")
        si = STARTUPINFOEXW()
        si.StartupInfo.cb = ctypes.sizeof(si)
        # build review B1-N4: a GUI window hidden, as Node's spawn `windowsHide` did before the job
        si.StartupInfo.dwFlags = STARTF_USESTDHANDLES | STARTF_USESHOWWINDOW
        si.StartupInfo.wShowWindow = SW_HIDE
        si.StartupInfo.hStdInput, si.StartupInfo.hStdOutput, si.StartupInfo.hStdError = std
        si.lpAttributeList = ctypes.cast(buf, ctypes.c_void_p)
        pi = PROCESS_INFORMATION()
        cmd = ctypes.create_unicode_buffer(subprocess.list2cmdline(argv))
        flags = CREATE_SUSPENDED | CREATE_NO_WINDOW | EXTENDED_STARTUPINFO_PRESENT
        if not CreateProcessW(argv[0], cmd, None, None, True, flags, None, cwd, ctypes.byref(si), ctypes.byref(pi)):
            raise Refused("CreateProcess")
    finally:
        DeleteProcThreadAttributeList(buf)
    try:
        if no_job:
            raise StopIteration
        inside = B(0)
        if not IsProcessInJob(pi.hProcess, job, ctypes.byref(inside)):
            raise Refused("IsProcessInJob")
        if not inside.value:
            raise Refused("IsProcessInJob", "the program is not in the job")
    except StopIteration:
        pass
    except Refused:
        TerminateProcess(pi.hProcess, 1)
        CloseHandle(pi.hThread)
        CloseHandle(pi.hProcess)
        raise
    if ResumeThread(pi.hThread) == 0xFFFFFFFF:
        why = f"winerror {ctypes.get_last_error()}"     # build review B1-N3: read before the calls below can change it
        TerminateProcess(pi.hProcess, 1)
        CloseHandle(pi.hThread)
        CloseHandle(pi.hProcess)
        raise Refused("ResumeThread", why)
    CloseHandle(pi.hThread)
    return pi.hProcess, pi.dwProcessId


def active(job):
    acc = ACCOUNTING()
    if not QueryInformationJobObject(job, JobObjectBasicAccountingInformation, ctypes.byref(acc), ctypes.sizeof(acc), None):
        return None
    return acc.ActiveProcesses


def pids(job):
    """JOBOBJECT_BASIC_PROCESS_ID_LIST: two DWORDs (assigned, listed), then ULONG_PTR ids at offset 8 (32- and 64-bit)"""
    n = 64
    while n <= 1 << 16:
        buf = (ctypes.c_size_t * (2 + n))()
        ok = QueryInformationJobObject(job, JobObjectBasicProcessIdList, ctypes.byref(buf), ctypes.sizeof(buf), None)
        head = ctypes.cast(buf, ctypes.POINTER(wintypes.DWORD))
        assigned, listed = head[0], head[1]
        if ok and listed >= assigned:
            ids = ctypes.cast(ctypes.addressof(buf) + 8, ctypes.POINTER(ctypes.c_size_t))
            return [int(ids[i]) for i in range(listed)]
        n *= 4              # ERROR_MORE_DATA, or a list cut short: a larger buffer (A-N5)
    return []


def limit_flags(job):
    info = EXTENDED_LIMIT()
    if not QueryInformationJobObject(job, JobObjectExtendedLimitInformation, ctypes.byref(info), ctypes.sizeof(info), None):
        return None
    return info.BasicLimitInformation.LimitFlags


def end_job(job, mutant):
    """TerminateJobObject, then the job's active count polled until 0 (at most EMPTY_WAIT_S): None when empty, else the
    PIDs still in it"""
    if mutant != "noterminate":    # test-only (WIN_JOB_MUTANT.mode "noterminate"): the job left running
        TerminateJobObject(job, 1)
    until = time.monotonic() + (0.5 if mutant == "noterminate" else EMPTY_WAIT_S)
    while True:
        n = active(job)
        if n == 0:
            return None
        if time.monotonic() >= until:
            return pids(job) or ["?"]
        time.sleep(0.02)


def inheritable(fd, on):
    os.set_handle_inheritable(msvcrt.get_osfhandle(fd), on)


def run(pack, argv, mutant):
    try:
        os.fstat(REPORT_FD)
    except OSError:
        sys.stderr.write("EVN-JOB refused: no report channel (fd 3)\n")
        return 2
    try:
        inheritable(0, False)
        inheritable(REPORT_FD, False)
        nul = open(os.devnull, "rb")
        std = [msvcrt.get_osfhandle(nul.fileno()), msvcrt.get_osfhandle(1), msvcrt.get_osfhandle(2)]
        for h in std:
            os.set_handle_inheritable(h, True)
        job, flags = make_job(mutant)
        proc, pid = start_in_job(job, argv, std, pack, mutant)
    except Refused as e:
        report("refused", e.step, e.why)
        return 2
    except OSError as e:
        report("refused", "setup", e)
        return 2
    report("started", pid)
    stop = threading.Event()

    def listen():
        try:
            while True:
                b = os.read(0, 256)
                if not b or b"stop" in b:
                    break
        except OSError:
            pass
        stop.set()

    threading.Thread(target=listen, daemon=True).start()
    exited = False
    # the job runs until `stop` / EOF, or until no process is left in it - not until the program's own exit (B-S5)
    while not stop.wait(0.1):
        if not exited and WaitForSingleObject(proc, 0) == WAIT_OBJECT_0:
            exited = True
            c = D(0)
            GetExitCodeProcess(proc, ctypes.byref(c))
            report("exit", c.value)
        if exited and active(job) == 0:
            break
    now = limit_flags(job)
    left = end_job(job, mutant)
    WaitForSingleObject(proc, 2000)
    code = D(1)
    GetExitCodeProcess(proc, ctypes.byref(code))
    if now != flags:
        report("tampered", now)
    elif left is None:
        report("empty", code.value)
    else:
        report("left", len(left), *left)
    try:
        os.close(REPORT_FD)
    except OSError:
        pass
    return code.value


CANARY = "\n".join([
    "import subprocess, sys, time",
    "kw = dict(stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)",
    "p = subprocess.Popen([sys.executable, '-I', '-c', 'import time; time.sleep(60)'], **kw)",
    "try:",
    f"    q = subprocess.Popen([sys.executable, '-I', '-c', 'import time; time.sleep(60)'], creationflags={CREATE_BREAKAWAY_FROM_JOB}, **kw)",
    "    print('escaped', q.pid, flush=True)",
    "except OSError as e:",
    "    print('breakaway-refused', getattr(e, 'winerror', None), flush=True)",
    "print('child', p.pid, flush=True)",
    "time.sleep(60)",
])


def probe(python, mutant):
    """the job proven on this computer (see the head): `probe ok` and 0, else `probe failed <step> <why>` and 1"""
    try:
        os.fstat(REPORT_FD)
    except OSError:
        sys.stderr.write("EVN-JOB probe failed: no report channel (fd 3)\n")
        return 1
    r, w = os.pipe()
    nul = open(os.devnull, "rb")
    std = [msvcrt.get_osfhandle(nul.fileno()), msvcrt.get_osfhandle(w), msvcrt.get_osfhandle(w)]
    job = None
    try:
        inheritable(0, False)
        inheritable(REPORT_FD, False)
        inheritable(r, False)
        for h in std:
            os.set_handle_inheritable(h, True)
        job, _ = make_job(mutant)
        proc, _ = start_in_job(job, [python, "-I", "-c", CANARY], std, None, mutant)
        os.close(w)
        lines = []
        with os.fdopen(r, "rb", closefd=True) as out:
            deadline = time.monotonic() + 30
            while time.monotonic() < deadline:
                line = out.readline()
                if not line:
                    break
                lines.append(line.decode("ascii", "replace").split())
                if lines[-1][:1] == ["child"]:
                    break
        child = [int(x[1]) for x in lines if x[:1] == ["child"] and len(x) == 2]
        started = [x for x in lines if x[:1] == ["escaped"]]
        refused5 = any(x == ["breakaway-refused", "5"] for x in lines)
        # the breakaway's process (PX13 2026-12-13): checked against this job FIRST, while the canary still holds its
        # handle (so its PID names that process), and only then, if outside, ended by that PID (I2: the re-test's own
        # process, never one by name). Inside this job it stays held here until the job is ended, and must be gone then
        held = []
        outside = False
        for x in started:
            pid = int(x[1]) if len(x) == 2 and x[1].isdigit() else 0
            h = OpenProcess(SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_TERMINATE, False, pid) if pid else None
            if not h:
                outside = True
                continue
            inside = B(0)
            if IsProcessInJob(h, job, ctypes.byref(inside)) and inside.value:
                held.append(h)
            else:
                outside = True
                TerminateProcess(h, 1)
                CloseHandle(h)
        # C-S2, as the PX13 found it: refused by the job itself (ERROR_ACCESS_DENIED, 5), or started and still in this
        # job (a venv redirector's nested job left, ours not); any other failure to start, or a process outside, fails
        if outside or (not refused5 and not held) or (refused5 and started):
            for h in held:
                CloseHandle(h)
            # probe review P1-S2: the words from the case
            other = [x for x in lines if x[:1] == ["breakaway-refused"] and x != ["breakaway-refused", "5"]]
            if outside:
                why = "a process started with CREATE_BREAKAWAY_FROM_JOB is outside the job"
            elif other:
                why = "a start with CREATE_BREAKAWAY_FROM_JOB failed with %s, not refused by the job (winerror 5)" % " ".join(other[0][1:2] or ["no winerror"])
            elif refused5 and started:
                why = "the canary both reported a refused breakaway and started one"
            else:
                why = "the canary reported no breakaway attempt"
            raise Refused("breakaway", why)
        try:
            if not child:
                raise Refused("canary", "the canary named no grandchild")
            h = OpenProcess(SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION, False, child[0])
            if not h:
                raise Refused("OpenProcess")
            inside = B(0)
            ok = IsProcessInJob(h, job, ctypes.byref(inside))
            if not ok or not inside.value:
                CloseHandle(h)
                raise Refused("grandchild", "the canary's own process is not in the job")
        except Refused:
            for hb in held:     # probe review P1-N1
                CloseHandle(hb)
            CloseHandle(proc)
            raise
        left = end_job(job, mutant)
        gone = WaitForSingleObject(h, 2000) == WAIT_OBJECT_0
        CloseHandle(h)
        # the breakaway's process kept in this job: gone with it (one that is not was never truly held by the job)
        held_gone = True
        for hb in held:
            if WaitForSingleObject(hb, 2000) != WAIT_OBJECT_0:
                held_gone = False
                TerminateProcess(hb, 1)
            CloseHandle(hb)
        CloseHandle(proc)
        if left is not None or not gone or not held_gone:
            raise Refused("TerminateJobObject", f"the job did not empty ({left})")
    except Refused as e:
        if job:
            TerminateJobObject(job, 1)
        report("probe", "failed", e.step, e.why)
        return 1
    except (OSError, ValueError) as e:
        if job:
            TerminateJobObject(job, 1)
        report("probe", "failed", "setup", e)
        return 1
    report("probe", "ok")
    return 0


def main(args):
    mutant = None
    if args and args[0].startswith("--mutant="):
        mutant = args.pop(0).split("=", 1)[1]
    if len(args) == 2 and args[0] == "--probe":
        return probe(args[1], mutant)
    if len(args) < 3 or not os.path.isabs(args[0]) or not os.path.isabs(args[1]):
        sys.stderr.write("usage: evn_retest_job.py [--mutant=<name>] <pack> <python> [-u] <entry> | --probe <python>\n")
        return 2
    return run(args[0], args[1:], mutant)


if __name__ == "__main__":
    rc = main(sys.argv[1:])
    # F-N1: flushed after main (its refusals write to stderr), as ExitProcess skips Python's own exit and its flush
    sys.stdout.flush()
    sys.stderr.flush()
    # B-N2: the program's exit code relayed whole (sys.exit takes a C long: a crash code above 0x7FFFFFFF overflows)
    ExitProcess(rc & 0xFFFFFFFF)
