# Recording data

The data logger records what the board measures (motor angles, sensor readings, the battery) to a CSV file you can chart, open in Excel or read in Python. A program can record the same way with `evn.DataLog`.

## Opening the data logger

Press the graph button at the top of the *Board* view, or run **EVN: Open data logger**. It opens beside your program.

If another VS Code window has the board, the page says so and has a **Take over** button: press it, then Record. A recording that is running is never cut short this way: the other window is told to stop it first.

The logger needs the [live console](BOARD_VIEW.md#the-live-console): the board idle, not running a program.

The board itself does the recording. Its firmware samples each source at the rate the source makes new readings, keeps them in the board's memory and never lets the recording delay the motors. The logger then fetches what was recorded.

## Choosing what to record

**On the left** is everything the board can measure right now:

- the four motor ports: angle, speed, load, stalled;
- every I2C device it found, with its readings (an IMU's heading, tilt, acceleration …; a colour sensor's hsv, rgb, lux …);
- the battery and the user button.

Tick what to record and choose each source's **rate**:

- **max** records every new reading, and never the same reading twice. A motor gives up to 1000 a second (its engine's tick), an IMU 200, a compass 75, the battery 25. Measured on a board (2026-09-26), a motor gave about 820 a second with nothing on I2C, and about 460 with an IMU on the bus.
- **1000 Hz down to 1 Hz** otherwise. A rate above the source's own gives the source's.
- Over Bluetooth every reading is held to 50 Hz.

Right-click a motor, the battery or a device in the *Board* view and choose **Add to data logger** to tick its usual readings.

## Recording

![The data logger recording on the simulated board: the sources on the left with Motor 1 angle and speed, the IMU heading and the distance ticked, the Stop button, and the chart with one lane per unit and the statistics under it](images/datalogger-recording.png)

**Record** starts a new file and **Stop** ends it. The status bar shows `0:12 logging` while it runs, even with the logger's tab closed.

- **A light set**, up to 100 values a second (the note under the list says), goes into the file as it is measured.
- **A heavier set** (a motor at **max** is up to 1000 values a second) is kept in the board's memory while it records. The chart shows a preview meanwhile. The USB link is not made to carry a stream of samples while motors drive.

The note says how long the memory lasts at full rate: about 10 s for one reading at max, longer at lower rates. When a reading's share is full, the board keeps every second sample and **halves its rate**. The recording goes on; a long run comes back evenly thinned, and the file says where (`# rate halved: ...`).

A run of identical readings is kept as two rows, its first and its last. A motor at rest costs two rows, and one more for each 71 minutes that it rests. The chart shows the value flat between them: every reading in between was taken and was the same. The file's last line gives the number of samples taken (`# samples taken: ...`), which is more than the rows.

After **Stop** the logger waits until every motor has stopped, then fetches the samples and writes the file.

> **Warning:** a recording also ends when the console lets go of the board: you press **Run**, open the REPL or unplug. What was already in the file stays; what the board still held is lost.

## Capture point

**Capture point** is for an experiment by hand: set it up, type a note (`10 cm`), capture. One reading of everything ticked is added to the day's points file, one row per value with your note.

The times in a points file count from its first point, also after you close VS Code and come back the same day. You may open the file in a spreadsheet and save it in between. The logger looks at it before each point:

- **It can still take a row:** the point is added at its end. Nothing already in the file changes.
- **It cannot** (it has `;` between its cells, decimal commas, numbers that cannot be read any more, another column order, or no start time): your file stays as you saved it. The point goes into a new file beside it, `arm test points 2026-09-25 (2).csv`, whose times start at 0. A message says so.

## The files

Files go to the **Data** folder of your projects folder and show under **Data logs** in *My projects*: `2026-09-25 14-03-11 arm test.csv` (the name box sets the last part), and `arm test points 2026-09-25.csv` for points.

They are plain CSV, one row per value:

    # EVN ALPHA data log
    # started: 2026-09-25T14:03:11.123+08:00
    # board: EVN ALPHA E4630000000000AB, firmware 0.2.67, MicroPython v1.26.1
    time_s,device,port,quantity,value,unit,note
    0.000000,Motor,1,angle,12,deg,
    0.001000,Motor,1,angle,13,deg,
    0.004210,MPU-6500 IMU,3,acceleration.x,12.5,mm/s²,

`time_s` is the board's own clock, in seconds since Record, to the microsecond. A gap or jitter in the data is the board's, not the cable's.

Excel opens the file as it is, with `°C`, `mm/s²` and your notes as written (the file starts with a UTF-8 byte-order mark, which Excel looks for); filter the `quantity` column. In Python: `pandas.read_csv(f, comment='#')`, or `open(f, encoding='utf-8-sig')` in a reader of your own, or **Open in notebook** to read it in the extension's own Python ([The notebook](NOTEBOOK.md)).

### A log saved again from a spreadsheet

A log you save again as CSV still opens in the viewer and in the notebook. Its cells may be separated by commas, `;` or tabs, its numbers may have decimal commas (`8,004`) or marks for thousands (`1,284`), and its text may be in quotes. The columns `time_s` and `value` must keep their names. This was tested with files saved by LibreOffice Calc, not yet with Excel.

**Does your computer write 3,5 and not 3.5?** Then choose English (USA) as the language when Calc asks how to open the log. With another language, Calc can take `9.807` for 9807, and it saves that. And leave the times and the numbers in the format they have: marks for thousands and other decimals can hide what was changed. Do not import the columns as text: then numbers such as `9.807` can be left out.

A log that already has decimal commas is the other way round: open it with a language that writes 3,5, not with English.

What the spreadsheet changed cannot be undone. Where the file shows that something is lost, the viewer says so in red above the chart, and the notebook says so under the cell:

- **Numbers with three decimals**, when the log was opened with the wrong language. The viewer can say this though nothing was lost: compare a number with your first file.
- **A number such as `1,284`**, when nothing in the file shows if it is 1284 or 1.284. It is left out. A time is read as 1.284 when the times could be right both ways.
- **The number of samples.** `1,045,678` can lose a zero. New logs write it without commas.
- **Letters**, when you do not save as UTF-8: `°C` and `mm/s²` break. Other letters can become `?`, and then nothing can tell you.

Some changes are never said:

- A note that looks like a date or a number: `1/2` can become `01/02/2026`, and `007` becomes `7`. Write `1 of 2` or `run 007`.
- A number that looks like a date: Excel can make `12.5` into `12. May`. Then the channel is shown as text.
- A note with a `;` or with quotes in it can lose them.
- A number is saved as you see it in its cell: a column shown without decimals loses them.

Keep the first file if you may need it: save from the spreadsheet under another name.

## Logging from your own program

A program records the same way with `evn.DataLog` (Pybricks' `DataLog`, with EVN's `add()` for motors and sensors). It keeps the samples in the board's memory while it runs. It writes a CSV file on the board once the motors have stopped, never while one drives, which would stall its control loop.

```python
from evn import Motor, IMU, DataLog, wait

motor = Motor(1)
imu = IMU(1)
log = DataLog(name='run1')           # the file: /data/run1_<date>_<time>.csv
log.add(motor, 'angle')              # every new reading (up to 1000 a second)
log.add(imu, 'heading', 50)          # 50 a second
log.start()
motor.run(300)
wait(5000)
motor.stop()                         # save() is refused while a motor drives (a stop just issued is fine)
log.stop()
print(log.save())
```

A log not yet saved is saved by itself (`autosave=True`) once the motors coast: when `main.py` ends, the editor's Run finishes, the board soft-reboots or a `with` block ends. If a motor still drives at the end of a `with` block, the samples are lost: stop the motors first.

To get the file, open the **data** folder under *Files on the board* in the *Board* view and click the log, or its cloud button. It is copied into the **Data** folder of your projects folder and opens in the viewer. From a terminal, `mpremote cp :/data/run1_....csv .` does the same.

A `reset_angle()` during the recording moves the motor's `angle` column too: a step in the chart where the motor did not move ([how to tell it from a move](API_SYSTEM.md#datalog--recording-on-the-board), under *Notes*).

The board keeps the logger's rule: a run of identical samples is two rows. `log.log()` rows are each kept until the memory is full. Then every second one goes, as with the others, or no new one is kept with `on_full='drop'`. `log.log(x, y)` adds rows of your own values, in the columns of `DataLog('x', 'y', ...)`.

The whole class is in the API reference, [DataLog](API_SYSTEM.md#datalog--recording-on-the-board). `examples/22_data_log/` has a minimal and a complete program, in Python and in blocks (the *Data log* category).

## Looking at a log

![A recorded log in the data viewer: the file name and when it started, the chart in lanes, the overview strip and the statistics of the span in view](images/datalogger-viewer.png)

Click a log under *Data logs*, or **Open log...** in the logger, or right-click any `.csv` and **Open in data viewer**. **Open in notebook** at the top of the page reads the log in a Python notebook ([The notebook](NOTEBOOK.md)).

Each unit gets its own lane with its own scale, on one time axis.

- **Hover** for the values at that moment.
- **Drag** across the lanes to zoom into a span; the **wheel** zooms around the pointer; **double-click** shows everything.
- The strip underneath shows the whole log, with the span in view; drag it to pan.
- Click a name in the legend to hide or show that line.

The table under the chart gives the statistics of the span in view: rows, rate, min, max, mean, standard deviation, change, slope and the last value. Zoom into the part you care about and read it off.

When the file says how many samples the board took, the rows cell adds them while the whole reading is in view: `2 (1,284 samples)`. Its tooltip explains the difference: a run of identical samples is two rows, and each time the board halved a rate it kept every second row.

The mean, standard deviation and slope weight each row by the time it holds, so a flat run counts for its whole span. The rate comes from the shortest gap between rows, which such a run does not stretch.

## Comparing the board with the simulator

One program can do different things on your robot and in the simulator. To see where, run it on both and lay the two logs over each other.

1. Write a program that logs a motor's angle and speed, 100 values a second. It calls `log.log(60)` just before each command, with the number that it gives the motor. Put the move in a loop of five. When a log has no such rows, the page shows a program that has them.
2. Run it in the simulator, then on the board. Give the robot room first.
3. Download each log from the *Board* view. If the two names are the same, choose **Keep both**.
4. Right-click one under *Data logs*, choose **Compare board and simulator**, and pick the other.

Move one motor at a time: a command does not say which motor it was for.

The page says, for each command, how far the motor turned, its last speed and when it stopped turning. Beside each gap stands how much the board differs from itself, so you can tell a real difference from chance. It names the battery of each side, asks what else can differ, and draws both.

It takes only logs that a program saved with `DataLog`, one from a board and one from the simulator. It reads the two files: it never runs a program or moves a motor. It does not show the robot's path, because a board does not know where it stands.
