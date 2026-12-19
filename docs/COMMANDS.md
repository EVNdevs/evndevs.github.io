# Commands and updates

The extension's commands are in the command palette (**Ctrl+Shift+P**); type `EVN:` to list them. A row's own actions
(Run, Rename, Delete on a program in *My projects*, for example) are on that row's menu, not in the palette.

![The command palette with EVN: typed: the EVN commands listed, from Open a data log and Open data logger to Calibrate all motors, Calibrate colour sensors and Check for extension and firmware updates](images/commands-palette.png)

## The commands

The main ones; type `EVN:` in the palette to see every one.

| Command | What it does |
| :--- | :--- |
| Run current file on the board / Stop all motors | **Ctrl+F5** / **Ctrl+Shift+F5** ([Programs](PROGRAMS.md#running-a-program)) |
| Open REPL | the board's prompt (Ctrl+] leaves it and coasts the motors); also the `REPL` button in the status bar and the terminal icon next to Run |
| Upload current file as main.py / Remove main.py from the board | the program the user button starts ([A program that starts from the user button](MAIN_PY.md)) |
| Flash MicroPython firmware | put the extension's firmware on the board ([Getting started](GETTING_STARTED.md#4-put-the-firmware-on-the-board)) |
| Restart the board without flashing | a board in BOOTSEL mode starts the firmware already on it, writing nothing |
| Install mpremote | install the Python tool the extension talks to the board with |
| Select board port | choose which board to use when several are connected; it is remembered by its USB serial number |
| Open the simulator (a simulated robot to run programs on) | open the *Simulator* panel: a simulated robot that is the board for Run, the REPL and the *Board* view while it is open ([Simulator](SIMULATOR.md)) |
| Configure the simulated robot | open the hardware configurator: the simulated robot's motors, wheels and sensors ([Simulator](SIMULATOR.md#configuring-the-robot)) |
| New line-follower program for the simulated robot | a first line follower for the robot you configured, `line_follower.py` in your projects folder ([Simulator](SIMULATOR.md#running-a-program)) |
| Copy the simulated robot's setup code | the lines that build the configured robot in a program, on the clipboard ([Simulator](SIMULATOR.md#configuring-the-robot)) |
| Enter a simulator licence key | paste the key that opens the simulator after its 14-day trial; it is checked as you paste it ([Simulator](SIMULATOR.md#licence)) |
| Show the simulator licence | who the licence is for and its last day, or the trial's days left ([Simulator](SIMULATOR.md#licence)) |
| Remove the simulator licence key | take the key off this computer ([Simulator](SIMULATOR.md#licence)) |
| Restart notebook kernel | in a notebook (`.ipynb`) on the *EVN Python (offline)* kernel: start its Python again; its variables are cleared. The kernel runs Python in the extension, with no network and nothing to install |
| New notebook | a new notebook in the *Notebooks* folder of your projects folder, its first cell reading your newest data log ([The notebook](NOTEBOOK.md#making-a-notebook)) |
| Open in notebook | a notebook that reads a CSV file: right-click the file, or use the button in the data viewer or after a download from the *Board* view; the same file opens the same notebook again ([The notebook](NOTEBOOK.md#making-a-notebook)) |
| Check this cell | in a lesson's notebook, run the cell's check and write its verdict under the cell (checks ship for some lessons; more come later) ([The notebook](NOTEBOOK.md#what-it-has)) |
| Show data table | the numbers a chart in a notebook cell was drawn from, as text beside the notebook ([The notebook](NOTEBOOK.md#what-it-has)) |
| Open lessons | the lessons site in your browser, signed in with the licence key you entered when that key unlocks the lessons; otherwise its sign-in page and free preview ([Simulator](SIMULATOR.md#lessons)) |
| Check this program | run the program in the editor against the lesson check its `# check: <name>` line names, in the Simulator panel, and see PASS or FAIL line by line; the field and the board are left alone (checks ship for some lessons; more come later) ([Simulator](SIMULATOR.md#lesson-checks)) |
| Say the robot's position | with the Simulator panel active (Ctrl+Alt+P; on a Mac Cmd+Alt+P): the robot's x, y and heading, and on a challenge course the nearest named item and its side, said by a screen reader; nothing reaches your program ([Simulator](SIMULATOR.md#the-tools-pane)) |
| Open an own floor file... | open a class's own floor (a `.evnfloor.json` file) in the Simulator panel; it opens from its file each time |
| New own floor file... | write a starter own floor file where you choose and open it in the editor, to change its squares and share it |
| Save a challenge submission | seal the last challenge you ran (Run challenge in the Simulator panel) for your teacher and EVN, as a `.evnsub` file to hand in ([Simulator](SIMULATOR.md#handing-it-in)) |
| Make a teacher key (for challenge submissions) | for teachers: your key file (keep it to yourself) and the teacher code to give your class ([Simulator](SIMULATOR.md#for-teachers)) |
| Open a challenge submission | for teachers: open a student's `.evnsub` with your key, re-run it in the simulator and see whether it is verified ([Simulator](SIMULATOR.md#for-teachers)) |
| Name this board | give the board a name, shown in the status bar as `EVN: Kenneth's robot (COM7)` |
| List files on the board | the board's files, in the *EVN ALPHA log* output panel |
| Reset the board | restart it (motors coast; `main.py` then waits for the user button) |
| Collect board diagnostics | firmware version, battery, motion-engine counters and files, to paste into a bug report |
| Read the board (firmware, battery, files) | read the firmware, the files and the I2C devices into the *Board* view again; also its refresh button |
| Send a command to the board | one line of Python through the live console; the *Command line* row ([The Board view](BOARD_VIEW.md#the-command-line)) |
| Show the board output | the *EVN Board output* panel: what the command line answered, and what a program the board started by itself prints |
| Clear the console view | empty the *Console* view's transcript (Ctrl+L in the view does the same) |
| Connect the live console / Pause the live console (keep listening) / Disconnect the live console (free the port) | take the port for the live console; stop sending to the board but keep showing what it prints; or let go of the port for another tool |
| Start now (the board runs main.py) | on the *Board is waiting for the user button* row: the board resets into `main.py` (as *Upload and run now*), and the console connects again to show its output |
| Connect instead (the board does not start main.py) | on the *Board is waiting for the user button* row: end the start wait without starting `main.py` and connect |
| Set up drive base | on the *Motors* row (the rocket): the two wheel ports, both calibrated, each wheel's direction from a short drive, the wheel, the axle track and the IMU, ending in the `DriveBase(...)` line ([Calibration](CALIBRATION.md)) |
| Open data logger / Open a data log / Stop the data logger recording | record what the board measures, open a recording, end a recording ([Recording data](DATA_LOGGER.md)) |
| Open in data viewer | a `.csv` in the data viewer (right-click it in the Explorer, or **Reopen Editor With...**) |
| Pair the Bluetooth module | on Windows, open the Windows Bluetooth settings to add the module (`HC-05` or `EVN Bluetooth`, PIN `1234`); on macOS and Linux, say where to pair it ([Working without the USB cable](BLUETOOTH.md#on-macos-and-linux)) |
| Switch the board to Bluetooth now (test the wireless link) / Switch the board back to USB | move the live console onto the wireless link with the cable still in, and back |
| Getting started walkthrough | the guided steps: five on the desktop (four when no Python is found), five in the browser IDE |
| Enable evn autocomplete in every Python file | `evn` autocompletes in any Python file, not only inside your projects folder |
| Check Python setup | for the open Python file: whether the `evn` stubs reach it, and what is in the way; offers a fix ([Troubleshooting](TROUBLESHOOTING.md#if-evn-is-not-found)) |
| Open online documentation for the symbol under the cursor | **Ctrl+F1**: the online API reference at the word under the cursor |
| Check for extension and firmware updates | ask the documentation site whether a newer extension or firmware is out ([Updates](#updates)) |
| Update the extension / Update the extension and reload the window | install the newer extension; the second also reloads the window so it runs |
| Open API reference / getting started guide / blocks reference / calibration guide | these documents, inside VS Code |
| Open online documentation (evn.coresg.tech) | the same documents on this site |

The buttons on the *Board* rows (run a motor, drive a servo port, set or read a device, download or delete a file) are not in the palette. Each belongs to its row and needs the live console. File downloads and deletes also work with the console off, while nothing else holds the port.

**Enable evn autocomplete in every Python file** is also offered once by itself, when you open a `.py` file that imports `evn` outside your projects folder: *Turn it on*, *Not now* (it asks again in a week) or *Never*.

## Updates

The last row of *Start* in the EVN ALPHA side bar says where the extension stands:

- **Up to date**: the extension is the latest published. The time says when it last looked; click to look again.
- **Update to 0.2.x**: a newer extension is out. **Update** downloads and installs it. **Update and Reload** also reloads the window, so the new version, and the firmware it brings, runs at once. After a plain *Update* the row reads **Reload to start 0.2.x** until you reload.
- **Could not check for updates**: the site did not answer, for example with no internet connection. Click the row to try again.

In the browser IDE the page itself is the latest version, so an update is a reload.

With `evn.updates.check` on (the default), the extension checks when a window opens (reusing an answer less than a day old) and once a day after. A message appears only when something newer is out, once per version, with the same *Update* and *Update and Reload* buttons; *Remind me later* waits a week. Nothing is ever downloaded or installed until you press a button.

A newer extension brings a newer firmware: the *Board* view's firmware row then offers the [flash](GETTING_STARTED.md#4-put-the-firmware-on-the-board).
