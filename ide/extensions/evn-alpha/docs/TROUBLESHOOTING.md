# Troubleshooting

What to check when something does not work, and how to report a problem.

## The status bar says "EVN: no board"

1. **Is the board switched on?** The red LED is lit while it is. Switched off, the USB cable only charges the cells and the computer never sees the board. Press ON/OFF.
2. **Is the cable a data cable?** Some USB-C cables only charge. Try another cable.
3. **Is the firmware on it?** A new board has none yet: [put the firmware on the board](GETTING_STARTED.md#4-put-the-firmware-on-the-board).
4. **Does the status bar say `EVN: mpremote missing`?** It needs [Python 3](https://www.python.org/downloads/): install that first, then close VS Code and open it again. Then run **EVN: Install mpremote**. On Linux, see [below](#linux-mpremote-will-not-install).

The status bar can take up to ten seconds to catch up after a change. After **EVN: Install mpremote**, or a `pip install mpremote` typed in VS Code's terminal, it keeps looking for ten minutes. Installed it in a Command Prompt or outside VS Code? Click the status bar, or switch to another window and back. *View → Output*, then **EVN ALPHA log** in the list, shows what the extension tried.

## A remote window: WSL, SSH, a container or a codespace

The status bar says **EVN: no board on WSL** (or *on the remote computer*, *the container*, *the codespace*). In such a window VS Code runs the extension on the computer that holds your folder. The extension sees only the boards of that computer, not one plugged into the computer in front of you.

**The board is plugged into the computer in front of you:**

1. Choose *File → Close Remote Connection*, or press **Close remote connection** in the extension's message. In a WSL window, **WSL: Reopen in Windows** (in the Command Palette) opens the same folder in Windows.
2. Open your program's folder on this computer. If the program is on the other computer, copy or download it first.
3. No EVN in the new window? Install the extension there: VS Code keeps one set of extensions per computer.

**VS Code is in a browser**, or this computer has no VS Code? Use the [EVN ALPHA IDE](https://evn.coresg.tech/ide/) in Chrome or Edge: it reaches a board plugged into this computer.

**The board is plugged into the other computer**, a Raspberry Pi over SSH for example: it is found as usual. Install mpremote there with **EVN: Install mpremote**. If mpremote is in another Python there, set `evn.pythonPath` in the **Remote** settings, not in your User settings.

- **WSL** has no USB of its own. Microsoft's guide [Connect USB devices](https://learn.microsoft.com/en-us/windows/wsl/connect-usb) shows how to hand it the board. The other programs of Windows cannot use the board while WSL has it.
- **A container** sees a board only if it was started with it, on a Linux computer: `--device=/dev/ttyACM0`.
- **A codespace** is a computer in the cloud. No board can be plugged into it.
- **To flash the firmware**, use a window on the computer that has the board. WSL and a computer without a desktop do not open the `RPI-RP2` drive by themselves ([Linux: no RPI-RP2 drive](#linux-no-rpi-rp2-drive-during-a-flash)).

## A school or office network blocks the simulator

**What you see:** the browser IDE opens, but the simulator, the blocks editor, a notebook or a guide stays an empty tab. After half
a minute the simulator says that it is blocked on this network.

**Why, most often:** a web filter lets EVN's pages through and stops one other address. The browser IDE is VS Code, and VS Code opens each panel from
an address of Microsoft's. What is in the panel still comes from evn.coresg.tech, and your programs stay in your browser.

**What to do:** send this to whoever looks after the network.

> Please let these three addresses through on the learners' computers, all of them https, port 443:
>
> - `evn.coresg.tech` (the browser IDE and its simulator)
> - `learn.coresg.tech` (the lessons)
> - `*.vscode-cdn.net` (Microsoft's address for VS Code's panels; the part before the dot is different for each panel, so the star is needed)
>
> Nothing is installed, and no learner needs an account or an e-mail address (the lessons open with a licence key). Chrome or Edge is best.

**To try it:** on one of the school's computers, open [evn.coresg.tech/ide/](https://evn.coresg.tech/ide/) and press **Open the simulator**.
A robot on a floor means that all is well. Do this some days before the first lesson. Then load the page again wherever it was blocked.

## The network goes while you work in the browser

Go on. The editor, the simulator and a program that is open work without a network, and your work is kept in this browser.
Only your first **Run challenge** needs the network.

**Do not load the page again, and do not close a blocks program or the simulator**, until the network is back. Their pages come over the
network, so they would stay empty. EVN then says that the blocks are kept: press **Open again** when the network is back. For an
empty simulator, close it and open it again.

## The port is "in use"

Only one program can hold the board's port at a time. One board at a time works per VS Code window; the *EVN ALPHA* terminal holds the port, and every other command closes that terminal first.

If another tool holds the port (a serial monitor, mpremote in a terminal), close it. **Disconnect the live console (free the port)** lets go of the port when you want another tool to use it (a paused console still reads the port).

A second VS Code window does not compete for the board: it says *the board is open in another VS Code window* and names that window, and nothing in it fails. Click **Take over** to bring the board to this window, or Disconnect it in the other window, or close that window ([The Board view](BOARD_VIEW.md#the-live-console)). There is no need to switch the board off and on.

This holds for one board on the USB cable in one window and on Bluetooth in the other, too. If you moved a Bluetooth module to another board, pair it again (**Pair the Bluetooth module**): until then the windows take it for the board it was on.

**Flash firmware on a board that is in use** says who uses it and asks first: a program of this window, the board's own `main.py`, or another VS Code window. A program is stopped only when you press **Stop it and flash**; another window that is running one keeps the board. When a program outside VS Code has the port, the message names it where your computer can tell (Windows often cannot). Close it and press **Try again**, or press **Use the BOOTSEL button** to flash with the button on the board instead.

## Linux: the board is found but cannot be opened

Linux lets only members of one group open a serial port: `dialout` on Debian, Ubuntu and Fedora, `uucp` on Arch. Add yourself once, then log out and in again:

    sudo usermod -aG dialout $USER     # Arch: uucp instead of dialout

The board's port is then a name such as `/dev/ttyACM0`.

## Linux: mpremote will not install

On recent Debian and Ubuntu, `pip` refuses to install into the system's Python (*externally-managed-environment*). Make a Python of your own for the extension, then point the extension at it:

    python3 -m venv ~/evn-python
    ~/evn-python/bin/python -m pip install mpremote

Set the `evn.pythonPath` setting to that Python's full path, for example `/home/you/evn-python/bin/python`, in your **User** settings: a folder's `.vscode/settings.json` cannot set it, because the extension runs that program as soon as VS Code starts.

## Linux: no RPI-RP2 drive during a flash

Flashing needs neither the serial port nor Python, so it works before mpremote is installed.

The extension looks for the `RPI-RP2` drive where the desktop mounts USB drives (`/media/<you>`, `/run/media/<you>`, `/mnt`, `/media`). Without a desktop that mounts drives by itself, mount it by hand while the board is in BOOTSEL mode.

## Flashing

**No `RPI-RP2` drive appears.** With the board on and USB connected, hold BOOTSEL, press and release RESET, then let go of BOOTSEL. Or, also with the board switched on: unplug USB, hold BOOTSEL, plug USB back in, then let go. A board that is switched off does not run on USB power alone (USB only charges the cells), so switch it on first.

If the drive still does not appear, try another cable: a charge-only cable carries no data.

![The other way into BOOTSEL mode, with the board switched on, in four steps: unplug the USB-C cable, press and hold BOOTSEL, plug the cable back in still holding, release BOOTSEL; the RPI-RP2 drive appears and the status bar offers the flash](images/bootsel-gesture.webp)

**The board is in BOOTSEL mode by mistake** (BOOTSEL held during a reset or while plugging in). A board that already has its firmware does not need a flash. Press **Restart the board without flashing** on the *Board* view's port row (also *EVN: Restart the board without flashing*): it starts the firmware already on the board and writes nothing. The board's RESET button does the same.

A board with no firmware comes back in BOOTSEL mode, and the extension says so: flash it.

**The flash says the board did not come back.** The extension reports **firmware flashed** (or that the board reports the version that was flashed) only when the board answers with the new version within 40 s. If the drive went away during the copy and no board answers with the new version, the firmware may be only half on the board: check the cable. A board that stays in BOOTSEL mode, comes back silent or answers with another version is reported as such. Flash again; if it fails again, [report it](#reporting-problems).

### More than one board on USB

The flash confirmation names the board it flashes. The board selected in the status bar is restarted into BOOTSEL mode, and only the `RPI-RP2` drive *it* brings up is written. A board already sitting in BOOTSEL mode is left alone; with exactly one, the confirmation offers to flash that one instead.

With no running board selected and several in BOOTSEL mode, the extension asks which drive to flash. The drives look alike, so if you are not sure which board is which, **unplug the others first**.

<details>
<summary>Slow drives and drive letters (Windows)</summary>

A drive letter that does not answer within 2 s (a network or sleeping drive) is never written; the extension then asks which drive to flash. That letter is used again only once it answers quickly and is seen empty twice in a row.

A slow letter is skipped for up to a minute.

A drive that was there before the flash stays another board's, even when one read of it is slow. A board unplugged before you click frees its letter, and the selected board may then come up on it.

If the flash ends with "did not appear as a new RPI-RP2 drive", flash again, or unplug the other drives first. On macOS and Linux a second board's drive (`RPI-RP2 1`, `RPI-RP21`) is looked for too. One flash, or restart, runs at a time, also across VS Code windows.

</details>

## If `evn` is not found

`evn` exists only on the board; the editor reads its description from `typings/evn.pyi`. A red *Import "evn" could not be resolved* (or *…from source*) means that description did not reach your file.

Run **EVN: Check Python setup** with the file open. It says what applies and offers the fix. The usual causes:

- **EVN says that a file in `typings/` has a change of yours.** An update renews EVN's own files there and leaves one that you changed as it is. **Use EVN's** takes the new one and keeps yours beside it, as `evn.pyi.mine`. EVN says so once for each version.
- **The file is not in your projects folder, or you opened a parent folder.** Only a `typings/` at the top of the opened folder counts. Use **Open my projects folder as the workspace**, or **EVN: Enable evn autocomplete in every Python file**.
- **BasedPyright is installed.** It ignores Pylance's settings and shows the stub as an error. The projects folder is set up for it; elsewhere, the check command's *Fix* adds its settings. Keep one Python language server, not two.
- **Your folder has a `pyrightconfig.json`, or a `pyproject.toml` with `[tool.pyright]`.** Pylance then ignores its settings there. In `pyrightconfig.json` add `"stubPath": "typings"` and `"reportMissingModuleSource": "none"`. In `pyproject.toml`, under `[tool.pyright]`, add `stubPath = "typings"` and `reportMissingModuleSource = "none"`.
- **Pylint or mypy report it.** The projects folder has `.pylintrc` and `.mypy.ini` for them, and *Set up this folder* adds them elsewhere. If you already have a configuration of your own for that tool, a file of ours would switch yours off. The check command then names the one line to add to yours instead. Ruff and Flake8 never report it.

## The motors do not move

- **Are the cells in and charged?** The motors run from the cells, not from USB. Protected 18650 cells do not fit the holder. The *Board* view's battery row shows the pack voltage.
- **Is the program on the right port?** `Motor(1)` is the port marked **1** on the board.
- **A non-LEGO motor runs away and stops with a `RuntimeError`.** Its encoder counts the other way. [Calibrate it](CALIBRATION.md#motors) once.

## The robot moves by itself, or never answers, when it is switched on

A file on the board named `boot.py` runs at every start. One that starts `main.py` by itself, drives a motor or never ends can keep you out.

**Firmware 0.2.84 and older:** the held user button skips `main.py` only. Lift the wheels off the table, connect the USB cable and run **EVN: Open REPL**. Press Ctrl-C there to end a `boot.py` that never ends, then type `import os; os.rename('boot.py', 'old_boot.py')`.

**Firmware 0.2.85 or later:** hold the user button while you switch the board on, and let go when the blue light blinks. Neither `boot.py` nor `main.py` runs then. Connect the USB cable, run **EVN: Open REPL** and type `import os; os.rename('boot.py', 'old_boot.py')`. `boot.py` stays off until you switch the board off and on again. A Bluetooth console that it starts is off too.

If the board still does not answer, [flash the firmware](GETTING_STARTED.md#4-put-the-firmware-on-the-board). That does not remove your files, so `boot.py` runs again after it.

## The robot misbehaves on the table

The program worked before, or works in the simulator, and the real robot does something else. Go down this list in order, and run the program again after each fix. The quick checks and the common causes come first.

1. **The battery row.** Look at the *battery* row of the [Board view](BOARD_VIEW.md#the-firmware-and-battery-rows). A warning or an error there means a low pack: motors turn weakly and moves fall short. Charge it before you change any code.
2. **The cables and the ports.** Push every plug fully in. Check that each motor and sensor is on the port the program names: `Motor(1)` is the port marked **1**. Turn a wheel by hand: its row in the Board view should count. If a row counts while its wheel stands still, no motor is plugged into that port. In a program, a move on such a port mostly stops with `RuntimeError: Motor(3) does not answer: is a motor plugged in on port 3? Check the plug and the port number`, or the `Pose` says that a standing robot moves. Push that plug in, or write the right port number.
3. **The calibration page.** Open [the calibration page](CALIBRATION.md#what-is-calibrated-the-calibration-page). It shows what is calibrated and what is not. Calibrate again after you swap a motor, move a sensor, or change the room's light for a colour sensor.
4. **The wheels and the slop.** Hold the robot and wiggle each wheel. A loose axle, a wheel rubbing on a beam, a dusty tyre or a slippery table makes the same program end in a new place each time. If it is wrong by the same amount every time, measure the wheels and the axle track again, and put those numbers in [`DriveBase`](API_ROBOT.md#drivebase--two-motors-as-a-robot).
5. **The program's own log.** Still wrong? Let the program write down what it saw. Record the sensor and the motors with [`evn.DataLog`](DATA_LOGGER.md#logging-from-your-own-program), or print each decision, then find the first line that is not what you expected.

Change one thing at a time. Two changes at once cannot tell you which one fixed it.

## Known limitations of this build

- One board at a time per VS Code window.
- `run_until_stalled` needs a real obstruction; an unloaded shaft never stalls. **`duty_limit` is the force it pushes with before the stall is reported.** Without one the motor pushes with the whole pack.
- A file write on the board is **refused while a motor drives**: it raises `OSError: [Errno 16] EBUSY`. It is refused because a write would stall the motor control for 45–400 ms. Motors that hold, brake or coast do not block it. Collect your readings in a list while the robot moves, and write the file after `stop()`, `hold()` or a `wait=True` move.
  <details>
  <summary>Writing after a stop, and a refused close()</summary>

  Because `stop()` returns once the motor coasts, the write can follow at once; or catch the `OSError` and write later.

  A refused `close()` keeps its data and writes it once the motors stop. A file never closed loses its buffered bytes if it is freed while a motor drives, so close files or use `with`.

  Reading files and `import` are not refused (except a file opened for writing that still holds unwritten data, or one whose refused `close()` is still waiting).

  </details>
- A peripheral that is unplugged raises `OSError` from its next reading. It recovers by itself when plugged back into the **same** port; a different port is not followed.
- `Compass.calibrate_stop()` refuses a calibration until the sensor has been through enough directions, and keeps collecting: turn it more and stop again, or `calibrate_cancel()`.
- In the browser IDE, closing the tab does not stop a running motor. Press **Stop** first.
- **A single huge integer calculation may take up to about 30 s; printing a number of more than roughly 60 000 digits raises `MemoryError`; other single operations may take 3 s.** The 3 s hardware watchdog is fed between Python steps and in every wait (`time.sleep()`, a `wait=True` move, a file write), so those may take as long as they need. Print a part of a huge number instead (`x % 10**20`, or `len(str(...))` of one well under about 40 000 digits: `str()` keeps a second copy of the text).
  <details>
  <summary>How the watchdog treats a long calculation</summary>

  A huge integer's power, product, division or conversion to or from text is fed while it runs, for at most 30 s from its start. (`3**100000` takes about 4 s, `3**32000` about 0.4 s.) One still running then is taken as a frozen board, and the watchdog reboots it about 3 s later.

  Turning a huge number into text is slower than computing it: the conversion goes over the number once for every four digits it writes (base 10), so its time grows with the square of the number's length. `print(3**100000)`, or `3**100000` typed at the REPL (which prints the result; 47 713 digits) finishes in about 13 s (measured on a board), inside the 30 s.

  Printing a number of more than roughly 60 000 digits raises `MemoryError` instead: the number, the text being built and a working copy of the number (about 2 bytes a digit together) no longer fit in the board's memory. That limit is estimated from a freshly started board's free memory, not measured, and is lower when the program holds other large objects. It comes before the 30 s bound (a 60 000-digit print would take about 21 s), so printing a number does not reboot the board; the 30 s bound applies to the other calculations.

  `str(3**100000)` raises `MemoryError` instead of finishing: a string keeps a second copy of the text, and the number, its text and the copy (about 120 KB) do not fit in the board's memory at once. Print the number, or keep it as a number.

  While such a calculation runs, the board does not answer the console. Ctrl-C, the extension's **Stop** and the end of the program take effect only when it ends, up to about 30 s later. A motor move already running goes on until then (a 2 s button hold counts from then too). The user button still coasts the motors at once.

  Any other single operation that runs 3 s without reaching a wait reboots the board (a search in a very long string, a regular expression that backtracks without end).

  After a watchdog reboot the console loses the board, the motors coast, and `evn.reset_cause()` returns `"watchdog"`; `main.py` is skipped, after soft reboots (Ctrl-D) too, until the board next restarts.

  </details>

## Reporting problems

**A key, a payment or a licence, or no GitHub account?** Write to [kenneth@coresg.tech](mailto:kenneth@coresg.tech), and say what you did and what you saw. Never send a whole key. Learners: ask a parent or your teacher to write.

Report a problem as an issue on the site's GitHub repository: **[Report a problem](https://github.com/EVNdevs/evndevs.github.io/issues/new?template=report-a-problem.yml)**. This form is for teachers and adults: what you type here is public, and GitHub's terms require its users to be 13 or older. Learners: ask your teacher to report the problem. It opens a form with a field for each of these (you need a free GitHub account; the issue is public, so leave out passwords and personal data):

1. The output of **EVN: Collect board diagnostics** (it opens as a document). The command then offers **Report a problem**: it copies the diagnostics to the clipboard and opens the form, so you paste them into its first field.
2. The program you ran, and what the motors did compared with what you expected.
3. If VS Code showed an error, the *EVN ALPHA log* output panel (*View → Output*, then *EVN ALPHA log*).

Something wrong or unclear on a page of this site? Use **Suggest a change** at the top of the page: it opens an issue there with the page and the section you are reading filled in.
