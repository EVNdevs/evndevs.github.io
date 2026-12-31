# Commands and updates

The extension's commands are in the command palette (**Ctrl+Shift+P**, on a Mac **Cmd+Shift+P**); type `EVN:` to list them. A row's own actions
(Run, Rename, Delete on a program in *My projects*, for example) are on that row's menu, not in the palette.

![The command palette with EVN: typed: the EVN commands listed, from Open a data log and Open data logger to Calibrate all motors, Calibrate colour sensors and Check for extension and firmware updates](images/commands-palette.png)

## The commands

Some commands show in the palette only when they can be used: the ones for a Python file while a Python file is in front, for example.

### Programs

| Command | What it does |
| :--- | :--- |
| Run current file on the board / Stop all motors | **Ctrl+F5** (on a Mac, **Ctrl+Cmd+R**) / **Ctrl+Shift+F5** (on a Mac, **Cmd+Shift+F5**; [Programs](PROGRAMS.md#running-a-program)) |
| Run the program last in front | what **Ctrl+F5** does when you clicked somewhere else last: it runs the program that you looked at last and that is still open ([Programs](PROGRAMS.md#running-a-program)) |
| Upload current file as main.py / Remove main.py from the board | the program the user button starts ([A program that starts from the user button](MAIN_PY.md)) |
| Open REPL | the board's prompt (Ctrl+] leaves it and coasts the motors); also the `REPL` button in the status bar and the terminal icon next to Run |
| New Python program / New blocks program | ask for a name and make the program in your projects folder ([Programs](PROGRAMS.md#your-own-programs)) |
| New blocks file here (choose a folder) | a new blocks program in a folder you choose |
| Run blocks program on the board / Upload blocks program as main.py / Export blocks program as Python | for the blocks program in front: run it, make it the program the user button starts, or save its Python as a `.py` file ([Blocks](BLOCKS.md)) |
| Open my projects folder as the workspace / Show my projects folder in the file explorer | the folder behind *My projects*, in VS Code or in your computer's own file window |
| New project folder (examples, autocomplete stubs) | a folder of your own with the examples, a first `main.py` and the autocomplete files |
| Open a copy of another pair's program or map (credited) | pick a program (`.py`), blocks file (`.evnblocks`) or simulator map (`.evnmap.json`) another pair made, for example in a folder your class shares, and say who made it: a copy opens in your open folder (your projects folder when none is open) as `<name>-built-on.py` (or `.evnblocks`, `.evnmap.json`), a comment at its top (a blocks file's `builtOn`, a map's name) crediting them. The original is never changed and nothing is uploaded: improve your copy, then give it back to them. In the browser IDE, bring their file in first with *Upload...* in the Explorer's right-click menu: the command lists the open folder's files only |
| Say where the program is | the line where the program running in the simulator last called the robot (or that a program is running on the board), or the line the last run stopped at with an error, said in a notification a screen reader reads ([Programs](PROGRAMS.md#running-a-program)) |
| Show the program terminal | bring the terminal of your last run to the front |
| Back up my work / Restore from a backup | save your programs and your progress as one `.zip`, or read one back ([Programs](PROGRAMS.md#your-own-programs)) |
| My progress / My progress: delete it here | what is saved on this computer (**Errors I have met**: how often each kind of error ended a run on this computer; the counts are sent nowhere), or take it off; your programs are kept |

### The board

| Command | What it does |
| :--- | :--- |
| Select board port | choose which board to use when several are connected; it is remembered by its USB serial number |
| Name this board | give the board a name, shown in the status bar as `EVN: Kenneth's robot (COM7)` |
| Flash MicroPython firmware | put the extension's firmware on the board ([Getting started](GETTING_STARTED.md#4-put-the-firmware-on-the-board)) |
| Restart the board without flashing | a board in BOOTSEL mode starts the firmware already on it, writing nothing |
| Reset the board | restart it (motors coast; `main.py` then waits for the user button) |
| List files on the board | the board's files, in the *EVN ALPHA log* output panel |
| Download all data logs from the board | copy every log in the board's `data` folder to the *Data* folder of your projects folder |
| Read the board (firmware, battery, files) | read the firmware, the files and the I2C devices into the *Board* view again; also its refresh button |
| Connect the live console / Pause the live console (keep listening) / Disconnect the live console (free the port) | take the port for the live console; stop sending to the board but keep showing what it prints; or let go of the port for another tool |
| Take over the board from another VS Code window | the board is open in another VS Code window: ask that window to stop the motors and let go of it, then connect here |
| Start now (the board runs main.py) | on the *Board is waiting for the user button* row: the board resets into `main.py` (as *Upload and run now*), and the console connects again to show its output |
| Connect instead (the board does not start main.py) | on the *Board is waiting for the user button* row: end the start wait without starting `main.py` and connect |
| Send a command to the board | one line of Python through the live console; the *Command line* row ([The Board view](BOARD_VIEW.md#the-command-line)) |
| Show the board output | the *EVN Board output* panel: what the command line answered, and what a program the board started by itself prints |
| Clear the console view | empty the *Console* view's transcript (Ctrl+L in the view does the same) |
| Show where each port is (a drawing of the board) | a drawing of the board with its motor ports 1 to 4 and I2C ports 1 to 16, and the same in words |
| Pair the Bluetooth module | on Windows, open the Windows Bluetooth settings to add the module (`HC-05` or `EVN Bluetooth`, PIN `1234`); on macOS and Linux, say where to pair it ([Working without the USB cable](BLUETOOTH.md#on-macos-and-linux)) |
| Switch the board to Bluetooth now (test the wireless link) / Switch the board back to USB | move the live console onto the wireless link with the cable still in, and back |
| Collect board diagnostics | firmware version, battery, motion-engine counters and files, to paste into a bug report |

### Calibration

| Command | What it does |
| :--- | :--- |
| Set up drive base | on the *Motors* row (the rocket): the two wheel ports, both calibrated, each wheel's direction from a short drive, the wheel, the axle track and the IMU; then the robot measures itself (with an IMU) or drives a 300 mm square. It can store the robot on the board, and ends in the lines for your program, or in the blocks of an open blocks program ([Calibration](CALIBRATION.md)) |
| What is calibrated (calibration page) | one page with every motor, IMU, compass and colour sensor, and what each still needs ([Calibration](CALIBRATION.md)) |
| Calibrate what needs it... | pick from the ones that are not calibrated yet; they are done one after the other |
| Calibrate all motors (one after the other)... / Calibrate colour sensors... | the four motor ports in turn, or every colour sensor side by side in one panel |

### The simulator

| Command | What it does |
| :--- | :--- |
| Open the simulator (a simulated robot to run programs on) | open the *Simulator* panel: a simulated robot that is the board for Run, the REPL and the *Board* view while it is open ([Simulator](SIMULATOR.md)) |
| Configure the simulated robot | open the hardware configurator: the simulated robot's motors, wheels and sensors ([Simulator](SIMULATOR.md#configuring-the-robot)) |
| New program for the simulated robot | a first program for the robot you configured, in your projects folder: `line_follower.py` when the course open has a line to follow, else `first_square.py`; while you work in blocks, a new blocks program ([Simulator](SIMULATOR.md#running-a-program)) |
| Copy the simulated robot's setup code | the lines that build the configured robot in a program, on the clipboard ([Simulator](SIMULATOR.md#configuring-the-robot)) |
| Run from start (simulator) | put the simulated robot back at the course's start and run the program in the editor, in one press (with the Simulator panel active Ctrl+Alt+R; on a Mac Cmd+Alt+R); the same as **Run from start** under the panel's **More** ([Simulator](SIMULATOR.md#the-panel)) |
| Say the robot's position | with the Simulator panel active (Ctrl+Alt+P; on a Mac Cmd+Alt+P): the robot's x, y and heading, and on a challenge course the nearest named item and its side, said by a screen reader; nothing reaches your program ([Simulator](SIMULATOR.md#the-tools-pane)) |
| Open an own floor or track file... | open a class's own floor (a `.evnfloor.json` file) or a track with its par (a `.evntrack.json` file) in the Simulator panel; it opens from its file each time ([Simulator](SIMULATOR.md#building-a-map)) |
| New own floor file... | write a starter own floor file where you choose and open it in the editor, to change its squares and share it |
| Enter a licence key | paste the key that opens EVN Learn: the simulator after its 14-day trial, and the lessons; it is checked as you paste it ([Simulator](SIMULATOR.md#licence)) |
| Show the licence | who the licence is for and its last day, or the trial's days left ([Simulator](SIMULATOR.md#licence)) |
| Remove the licence key | take the key off this computer ([Simulator](SIMULATOR.md#licence)) |

### Lessons and challenges

| Command | What it does |
| :--- | :--- |
| Open lessons | the lessons site in your browser, signed in with the licence key you entered when that key unlocks the lessons (a teacher's key opens the teacher pages first); otherwise its sign-in page and free preview ([Simulator](SIMULATOR.md#lessons)) |
| Check this program | run the program in the editor against the lesson check its `# check: <name>` line names, in the Simulator panel, and see PASS or FAIL line by line; the field and the board are left alone (checks ship for some lessons; more come later) ([Simulator](SIMULATOR.md#lesson-checks)) |
| Save a challenge submission | seal the last challenge you ran (Run challenge in the Simulator panel) for your teacher and EVN, as a `.evnsub` file to hand in ([Simulator](SIMULATOR.md#handing-it-in)) |
| Read re-test results / Re-test jobs (offline) | for a teacher who re-tests a level run with a PC program: **Export re-test job** in the report writes the job, *Re-test jobs (offline)* runs it in desktop VS Code on another login or computer (Windows or Linux, with `evn.retestPython` set), and *Read re-test results* puts the result in the report |
| Seal work for your teacher | seal a folder's decision files and programs (*Sort by sight*, Levels 2 and 3) for your teacher and EVN, as a `.evnsub` file to hand in ([Simulator](SIMULATOR.md#handing-in-files-seal-work-for-your-teacher)) |
| Open a teacher's reply | read the reply (`.evnreply`) your teacher sent to a hand-in; it opens on the computer that saved the hand-in |
| Make a teacher key (for challenge submissions) | for teachers: your key file (keep it to yourself) and the teacher code to give your class ([Simulator](SIMULATOR.md#for-teachers)) |
| Show my signing code (teachers) | for teachers: the signing code of your teacher key file again. EVN needs it for a teacher licence key that can attest badges; Copy puts it on the clipboard ([Simulator](SIMULATOR.md#for-teachers)) |
| Open a challenge submission | for teachers: open a student's `.evnsub` with your key, re-run it in the simulator and see whether it is verified; a file of sealed work opens as a list of its files, to save and score yourself ([Simulator](SIMULATOR.md#for-teachers)) |
| Open a class folder (the class view of hand-ins) | for teachers: every `.evnsub` hand-in of a folder in one table, with your key ([Simulator](SIMULATOR.md#for-teachers)) |

### Notebooks, data and pictures

| Command | What it does |
| :--- | :--- |
| New notebook | a new notebook in the *Notebooks* folder of your projects folder, its first cell reading your newest data log ([The notebook](NOTEBOOK.md#making-a-notebook)) |
| Open in notebook | a notebook that reads a CSV file: right-click the file, or use the button in the data viewer or after a download from the *Board* view; the same file opens the same notebook again ([The notebook](NOTEBOOK.md#making-a-notebook)) |
| Check this cell | in a lesson's notebook, run the cell's check and write its verdict under the cell (checks ship for some lessons; more come later) ([The notebook](NOTEBOOK.md#what-it-has)) |
| Show data table | the numbers a chart in a notebook cell was drawn from, as text beside the notebook ([The notebook](NOTEBOOK.md#what-it-has)) |
| Restart notebook kernel | in a notebook (`.ipynb`) on the *EVN Python (offline)* kernel: start its Python again; its variables are cleared. The kernel runs Python in the extension, with no network and nothing to install |
| Install notebook packages (NumPy, SciPy and Matplotlib) | on the desktop: fetch the packages the notebook uses, once ([The notebook](NOTEBOOK.md)) |
| Open data logger / Open a data log / Stop the data logger recording | record what the board measures, open a recording, end a recording ([Recording data](DATA_LOGGER.md)) |
| Compare board and simulator | two logs of one program, a real board's and the simulator's, laid over each other: right-click one ([Recording data](DATA_LOGGER.md#comparing-the-board-with-the-simulator)) |
| Open in data viewer | a `.csv` in the data viewer (right-click it in the Explorer, or **Reopen Editor With...**) |
| Open in the frame viewer (H, S, V) | a `.jpg` or `.png` of the project with the colour under the pointer as H, S and V |
| Run PC program / Get the camera lessons ready to use offline | in the browser IDE only: run a program that is written for the computer, not for the board ([Cameras](SIMULATOR.md#cameras)); keep OpenCV and NumPy in this browser |

### Setup, updates and help

| Command | What it does |
| :--- | :--- |
| Getting started walkthrough | the guided steps: five on the desktop (four when no Python is found), six in the browser IDE |
| Install mpremote | install the Python tool the extension talks to the board with |
| Enable evn autocomplete in every Python file | `evn` autocompletes in any Python file, not only inside your projects folder |
| Check Python setup (why is evn not found?) | for the open Python file: whether the `evn` stubs reach it, and what is in the way; offers a fix ([Troubleshooting](TROUBLESHOOTING.md#if-evn-is-not-found)) |
| Check for extension and firmware updates | ask the documentation site whether a newer extension or firmware is out ([Updates](#updates)) |
| Update the extension (download and install the published version) / Update the extension and reload the window | install the newer extension; the second also reloads the window so it runs |
| Open API reference / Open getting started guide / Open blocks reference / Open calibration guide | these documents, inside VS Code |
| Open online documentation (evn.coresg.tech) | the same documents on this site |
| Open online documentation for the symbol under the cursor | **Ctrl+F1** (on a Mac, **Cmd+F1**): the online API reference at the word under the cursor |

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
