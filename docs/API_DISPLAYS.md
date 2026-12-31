# Standard peripherals: displays, lights, servo and Bluetooth

Part 3 of the [EVN ALPHA MicroPython API reference](API.md), which has the units, the port numbers and the differences from Pybricks. Previous: [Standard peripherals: sensors](API_SENSORS.md) · Next: [Extended peripherals: HiTechnic, HuskyLens, VL53L1X and TCS3430](API_EXTENDED.md).

The standard peripherals that show, move or talk: the OLED display, the LED matrix, the seven-segment display, the RGB LEDs, the servo and the Bluetooth module. The rules every standard peripheral follows, and the table of all fifteen, are at the top of [Standard peripherals: sensors](API_SENSORS.md#standard-peripherals).

## Display — 128×64 OLED (SSD1306 / SSD1315)

![An EVN OLED module in a white printed housing, its 128 by 64 display facing the camera between two other modules.](images/module-oled.jpg)

Plug the EVN OLED into an I2C port; only SDA and SCL are used. Text sits on a grid of 16 columns × 8 rows of 8×8 characters; drawing uses pixels, x 0..127 from the left and y 0..63 from the top. A character the font does not have (°, é, €, an emoji) takes one cell and shows blank. The `draw_*` calls and `print()` are Pybricks' EV3 screen names.

**Constructor**

| Call | Notes |
| :--- | :--- |
| `oled = Display(port, addr=0x3C, *, flip=False)` | `port` 1..16; `addr` 0x3C (the EVN OLED) or 0x3D, else `ValueError`; `flip=True` mounts the picture rotated 180°. (details below the table) |

**`Display()` in detail**

- `OSError` if nothing answers at the address, `OSError` when two displays are already open, `OSError(ETIMEDOUT)` if the panel does not come up;
- a device at the address whose status byte does not follow the display commands (a panel the firmware cannot identify) is opened anyway, about 0.5 s later, with one line `WARNING: Display(n): the device at I2C 0x3c is not identified ...`. It draws as usual, but a panel that resets without being unplugged (or is unplugged for less than about 0.3 s) stays dark until the display is opened again. A longer unplug identifies whatever is plugged in afresh;
- `MemoryError` (`"Display(n): no memory for the display's 1024-byte frame"`) when the heap cannot supply the picture's memory, taken from the heap here and given back at `close()` or the soft reboot.
- Returns with the EVN mark (the N of the EVN site's icon) in the middle of the panel and the panel on, contrast 207 (≈ 55 ms; up to ≈ 740 ms on a panel that has just been plugged in).
- The mark stays until the program draws: the first drawing call of any kind (`write()`, `print()`, `pixel()`, `clear()`, …) blanks the screen first, then draws; `contrast()`, `flip()`, `invert()`, `on()`, `off()` and `scroll()` keep it. An empty or control-only `print()` output (a bare newline, a cursor move) keeps it, and so does `draw_pixel()` at a point off the screen, which draws nothing

### Text

| Call | Notes |
| :--- | :--- |
| `oled.write(row, text)` | a whole row 0..7: the text from column 0, cut at 16 characters and padded with spaces; forgets the row's label. `text` may be a `str`, int, float (2 decimals), bool or `None`; anything else raises `TypeError` |
| `oled.label(row, text)` | the row's label from column 0 (`"Dist:"`), which `data()` writes after (the EVN Arduino `writeLabel`); a shorter label blanks the rest of the old one |
| `oled.data(row, value)` | `value` after the row's label, the rest of the row cleared (the EVN Arduino `writeData`); the same types as `write()`: `oled.label(1, "Dist:"); oled.data(1, 123)` |
| `oled.text(col, row, text, invert=False)` | characters from column 0..15 (else `ValueError`) on a row, no padding, cut at the right edge; `invert=True` draws dark on lit. Returns how many characters were written |
| `oled.print(*args, sep=" ", end="\n")` | like the built-in `print()`, on the text grid at a cursor: wraps at 16 characters and scrolls up at the bottom (the eighth row is used before the first scroll). `sep` and `end` are keywords; `clear()` puts the cursor back at the top left |
| `oled.mirror([enable])` | `oled.mirror(True)` copies everything the board prints (the REPL, every `print()`, tracebacks) to this display's console, with or without a USB host; one display at a time. `mirror(False)`, `close()` or a soft reset (Ctrl-D) ends it; `oled.mirror()` says whether this display is mirroring. Each mirrored line scrolls the whole panel, so a program that prints steadily keeps it busy. `mirror(True)` alone keeps the EVN mark, and so does mirrored output with nothing printable in it (a bare newline); the first mirrored printable character clears it. On this display `mirror(True)` ends `ports()` |
| `oled.clear_row(row)` | blank one row 0..7 and forget its label |
| `oled.clear()` | blank the whole screen, forget every label and put the `print()` cursor at the top left |

### Drawing

| Call | Notes |
| :--- | :--- |
| `oled.pixel(x, y)`, `oled.pixel(x, y, on)` | read one pixel (`True` = lit) or set it; x 0..127, y 0..63, else `ValueError` |
| `oled.line(x0, y0, x1, y1, on=True, /)` | a one-pixel line; both ends must be on the screen (else `ValueError`); a `False` last argument erases |
| `oled.rect(x0, y0, x1, y1, on=True, *, fill=False)` | a rectangle between two corners given in either order, outlined or filled; corners must be on the screen |
| `oled.draw_pixel(x, y, color=True)` | one pixel in EV3 colours: the EV3 draws `Color.BLACK` on a white screen, so here a colour **lights** the pixel (as the default `True` does) and `Color.WHITE`, `Color.GRAY` (any grey of 50 % value or more) and `Color.NONE` **erase** it; `True` / `False` work too. A pixel off the screen is skipped, not refused |
| `oled.draw_line(x1, y1, x2, y2, width=1, color=True)` | a line `width` 1..64 pixels thick (a square brush, so a thick line runs `width / 2` past its ends); clipped at the edges |
| `oled.draw_box(x1, y1, x2, y2, r=0, fill=False, color=True)` | a rectangle with corner radius `r` (≥ 0; `r=0` = `rect()`), outlined or filled; clipped at the edges |
| `oled.draw_circle(x, y, r, fill=False, color=True)` | a circle of radius `r` 0..255 around (x, y), outlined or filled; clipped at the edges |
| `oled.draw_text(x, y, text, text_color=True, background_color=None)` | characters with their top-left corner at a pixel position, in the font `set_font()` chose (8×8 by default); `background_color=None` leaves the pixels around the letters as they are, a colour fills or erases them; clipped at the edges |
| `oled.set_font(font)` | the font of `draw_text()`, as the EV3 screen's `set_font()`: `'normal'` (8×8, 8 pixels a character, the default) or `'small'` (the 4×6 Tom Thumb font, 4 pixels a character and 6 rows: 5 above the line, 1 for the tails of g, j, p, q, y); anything else raises `ValueError`. `write()`, `label()`, `data()`, `text()`, `print()` and the mirror stay 8×8 on the 16 × 8 grid. A new `Display(port)` or a soft reset starts at `'normal'`; the EVN mark stays until the next drawing call |
| `oled.width`, `oled.height` | 128 and 64 |
| `oled.frame([data])` | the whole picture as 1024 bytes, page by page: byte `page * 128 + x` holds the pixels (x, 8 × page .. 8 × page + 7), bit 0 the top one. `oled.frame()` returns it, `oled.frame(data)` replaces it (another length raises `ValueError`) |
| `oled.splash()` | the EVN mark again, as at the start; forgets every label. The next drawing call blanks the screen first |
| `oled.show()` | send every pending change to the panel now and wait: ≈ 30 ms for a whole new picture, ≈ 1 ms for one pixel. While an `IMU` or a `Compass` runs, their reads go between the picture's 16 chunks (a few ms more for a whole picture), so the IMU and the pose never fall a whole picture behind. Stops a hardware scroll first. `OSError` while the display is unplugged |

### Panel

| Call | Notes |
| :--- | :--- |
| `oled.contrast([value])` | 1..255 (default 207) |
| `oled.flip([enable])` | rotate the picture 180°; the picture is repainted (≈ 30 ms) |
| `oled.invert([enable])` | the panel shows dark on lit; the picture itself is unchanged |
| `oled.on(enable=True, /)` | switch the panel on (or off with `False`); the picture is kept |
| `oled.off()` | switch the panel off (it sleeps); the picture is kept and comes back with `on()` |
| `oled.scroll(left=False, rows=None, speed=0, vertical=0)` | the panel's hardware scroll: to the right (or left) over the rows `(first, last)` 0..7 in ascending order (`None` = the whole screen), `speed` 0..7 (the chip's frame-interval code), `vertical` −63..63 rows per step for a diagonal scroll; out-of-range values raise `ValueError`. While it runs the panel cannot be drawn on, so drawing waits: the next drawing call (or `show()`) stops the scroll and repaints; a new `scroll()` stops the old one first |
| `oled.scroll_stop()` | stop the scroll; the picture is repainted |
| `oled.fade(mode, interval=0, /)` | `'off'`, `'fade'` (fade out) or `'blink'`, `interval` 0..15 (the chip's frame-interval code); anything else raises `ValueError` |
| `oled.zoom(enable=True, /)` | the panel's zoom-in (every row shown twice as tall); `False` ends it |
| `oled.all_on(enable=True, /)` | light every pixel whatever the picture (a panel test); `False` shows the picture again |
| `oled.command(data)` | send 1..32 raw command bytes to the panel, for anything not wrapped (another length raises `ValueError`) |
| `oled.close()` | switch the panel off, end a `mirror()` or `ports()` and free the port |

### Port map

| Call | Notes |
| :--- | :--- |
| `oled.ports([enable])` | `oled.ports(True)` turns the screen into a live map of the 16 I2C ports, in the small 4×6 font: ports 1..8 down the left half, 9..16 down the right, one row each. A **plain** number means nothing answers on that port; a number **in a lit box** (dark on light, like the EVN icon) means a device does. (details below the table) |

**`oled.ports()` in detail**

- Beside the number, up to 12 characters: `?` for a device the firmware does not know;
  - the name of a known device no program has open — `VL53L0X`, `VL53L1X`, `TCS34725`, `TCS34727`, `TCS3430`, `APDS9960`, `HMC5883L`, `QMC5883L`, `MPU6500`, `LSM6DSV`, `OLED`, `HT COLOR` / `HT COMPASS` (HiTechnic), `BME280`, `ADS1115`, `MPR121`, `HT16K33` (LED matrix / seven-segment). `BAT` on port 16 is the board's own charger. A HuskyLens has no ID register the map may read: it shows `?` until a program opens it;
  - for a device the program has open, its newest reading, live, whether or not the program reads it. A distance shows `123 mm` / `1.23 m` / `far` (`s 6`: a range status the sensor's `distance()` does not accept either). A colour sensor shows its clear count `C 1234` (the TCS3430 `Y …`), the gesture sensor its proximity `px 40`. A heading shows `h 271` (compass, IMU, HiTechnic compass), a HiTechnic colour number `# 12`, a temperature `23.5 C`, the ADC's newest input `3.30 V`. The lowest touched pad shows `t 3` (`t 3+` with more, `t -` none), the HuskyLens's objects `obj 2`, an output its name;
  - `---` before its first reading and `lost` (boxed) while it does not answer.
- `I2C` marks a port the program talks to through `evn.I2C`. The firmware identifies one port every 0.1 s by its ID register (all 16 in 1.6 s), never one a program has open or uses through `evn.I2C`, and never waits. While the map is on, a busy loop runs about 2-2.5 % slower (measured on the board, 2026-10-20: 2.0, 2.3 and 2.5 %).
- Reading an ID register writes the register's number first. So a chip that is not an EVN device but answers at an address an EVN device uses receives those bytes about every 1.6 s while the map is on. It gets one byte at 0x01, 0x0D, 0x1E, 0x39, 0x5A–0x5D, 0x68–0x6B and 0x76–0x77; two (0x02, then 0x03) at 0x48–0x4B. At 0x29 it gets up to four in three writes (0xC0, 0x92, then 0x01 0x0F, which writes 0x0F into register 0x01 of a chip with 8-bit registers).
- A port expander such as a PCF8574A takes them as data. A device unplugged shows as empty on the next pass; one plugged in shows on the next pass. One display at a time (a second display takes it over and the first is cleared); `ports(True)` on the display already showing the map changes nothing.
- `ports(False)`, `close()` or a soft reset (Ctrl-D) ends it and the screen is cleared; on this display `ports(True)` ends `mirror()` and `mirror(True)` ends the map.
- **The map owns the screen**: it repaints the whole screen every 0.2 s, so anything a program draws while it runs is overwritten. `oled.ports()` says whether this display shows the map. Off, the map costs nothing

**Example**

```python
from evn import Display
oled = Display(16)
oled.write(0, "Distance")
oled.label(1, "mm:")
oled.data(1, 123)
```

```python
from evn import Display, DistanceSensor
oled = Display(7)
oled.ports(True)          # 7 shows OLED, every other port what is plugged in
d = DistanceSensor(1)     # port 1 now shows the distance, live
```

**Notes**

Drawing changes a picture held in the firmware and returns at once (50 `write()` calls take about 28 ms). The changed parts are streamed to the panel in the background: a whole new picture in about 60 ms, or at once with `show()`. Drawing and `contrast()`, `flip()`, `invert()`, `on()` / `off()` keep working while the display is unplugged (in the first 0.3 s a setting can raise `OSError`). A replugged display gets its picture and settings back by itself. So does one that lost its power for a moment, within about 0.3 s, unless it was switched `off()`.

`show()`, `scroll()`, `scroll_stop()`, `fade()`, `zoom()`, `all_on()` and `command()` need the panel: they raise `OSError("display on port N not responding")` while it is unplugged.

The constructor raises `OSError` when nothing answers on the port or two displays are already open. The getters read the firmware's copy and do not raise while the display is unplugged. After `close()` every call except `close()` raises `ValueError("Display is closed")`. Two objects on one port share the display, so closing one closes both.

## MatrixLED — 8×8 LED matrix (HT16K33)

![An EVN 8 by 8 LED matrix module in a printed housing, the matrix facing the camera.](images/module-matrix.jpg)

Plug the EVN 8×8 LED matrix into an I2C port; only SDA and SCL are used. The names follow Pybricks' `hub.display` (row first, `icon()`, `number()`, `text()`, `animate()`, `orientation()`).

**Constructor**

| Call | Notes |
| :--- | :--- |
| `m = MatrixLED(port, addr=None)` | `port` 1..16. `addr=None` is the EVN matrix's 0x71; another HT16K33 board 0x71..0x77. **0x70 raises `ValueError`**: it is the board's own I2C multiplexer. `OSError` if nothing answers at the address (the chip has no ID register: an answer at the address is taken as the display), `OSError` when four LED displays (`MatrixLED` and `SevenSegmentLED` together) are already open, `OSError(ETIMEDOUT)` if the chip does not come up. One LED display per port: a second `MatrixLED` or `SevenSegmentLED` on the same port re-attaches the one slot at its own address. Returns with the matrix cleared and on, brightness 16, no blink (≈ 6 ms) |

### Drawing

| Call | Notes |
| :--- | :--- |
| `m.pixel(row, column, brightness=100)` | row 0..7 from the top, column 0..7 from the left (else `ValueError`); `brightness` 0, 0.0 or `False` turns the pixel off, any other value lights it (the chip has one brightness for the whole matrix: `m.brightness()`) |
| `m.get(row, column)` | `True` if that pixel is lit in the picture |
| `m.hline(row, col0, col1, on=True, /)` | a horizontal line, both ends included, in either order; a `False` last argument clears it |
| `m.vline(column, row0, row1, on=True, /)` | a vertical line, both ends included; a `False` last argument clears it |
| `m.rect(row0, col0, row1, col1, on=True, /)` | a filled rectangle between the two corners; a `False` last argument clears it |
| `m.bitmap(rows)` | the whole picture from 8 bytes (one per row, top row first, bit 7 = leftmost pixel), 8 ints of the same form, or 8 rows of 8 values (non-zero = on). `ValueError` for fewer than 8 bytes, a list that is not 8 rows or a row that is not 8 values |
| `m.image(matrix)` | the same as `bitmap()` (the Pybricks name) |
| `m.icon(icon)` | the same as `bitmap()`, for an `Icon` member (below): `m.icon(Icon.HEART)` |
| `m.char(c)` | one 8×8 character (printable ASCII; anything else shows blank); a string that is not one character raises `ValueError` |
| `m.number(n)` | an int −99..99 in 3×5 digits; a negative two-digit number is marked by one pixel at the left edge, a negative single digit by a dash. Outside the range `ValueError("number must be -99..99")` |
| `m.text(text, on=500, off=50, *, wait=True)` | one character at a time, `on` ms lit then `off` ms blank, and blank at the end. `wait=False` returns at once and the text runs in the background (`m.animating()`). Up to 63 characters; `on` below 1 ms, a negative `off` or a longer text raises `ValueError`; with `wait=True` an unplug during the text raises `OSError` |
| `m.animate(images, interval)` | cycle 1..32 images (any `bitmap()` form, e.g. `Icon` members) forever in the background, `interval` ms (≥ 1) each; the first image shows at once. Any drawing call ends it |
| `m.animating()` | `True` while an `animate()` or a `text()` is running |
| `m.stop()` | end an `animate()` or a `text()`, leaving the picture as it is |
| `m.orientation([up])`, `m.orientation(*, invert_x=False, invert_y=False, swap_xy=False)` | which edge of the matrix is up: `Side.TOP` (as wired, the default), `Side.RIGHT`, `Side.BOTTOM` or `Side.LEFT`; any other `Side` raises `ValueError`. The keyword form is for a mirrored mounting (the flags left out are reset to `False`). `m.orientation()` returns the `Side` (an int, so `m.orientation() == Side.RIGHT` works), or `(invert_x, invert_y, swap_xy)` when the setting is not a rotation. It applies to the drawing calls that follow it: a picture already drawn keeps its LEDs |
| `m.clear()` | every LED off |
| `m.fill()` | every LED on |
| `m.show()` | send the picture to the chip now and wait (≈ 1.2 ms) instead of within the next 10 ms; `OSError` while the display is unplugged |
| `m.raw([frame])`, `m.raw(led, on)` | the chip's 16 display-RAM bytes: `m.raw()` returns them (as held by the firmware), `m.raw(frame)` writes all 16 (another length raises `ValueError`), `m.raw(led, on)` sets one LED 0..127 (= byte × 8 + bit). Not affected by `orientation()` |

### Panel

| Call | Notes |
| :--- | :--- |
| `m.brightness([level])` | 1 (dim) .. 16 (default), the whole matrix |
| `m.blink([hz])` | 0 (off, the default), 2, 1 or 0.5 Hz; any other value raises `ValueError` |
| `m.on(enable=True, /)` | switch the display on (or off with `False`); the picture is kept |
| `m.off()` | switch the display off; the picture is kept and comes back with `on()` |
| `m.keys([enable])` | the chip's key scan: `m.keys(True)` / `m.keys(False)` turns it on or off (off by default), `m.keys()` returns the six key-scan bytes, or raises `ValueError("key scan is off: keys(True)")` while it is off or before its first scan. The EVN matrix has no keys wired: six zero bytes |
| `m.close()` | switch the display off (chip in standby) and free the port. Two objects on one port share the display, so closing one closes both |

### Icon

`Icon` (from `evn`) is Pybricks' icon set redrawn at 8×8, for `m.icon()`, `m.image()`, `m.bitmap()` and `m.animate()`. Each member is 8 `bytes`, one per row, top row first, bit 7 = leftmost pixel, so your own `bytes` of the same form work in the same places.

`Icon.UP`, `DOWN`, `LEFT`, `RIGHT`, `ARROW_UP`, `ARROW_DOWN`, `ARROW_LEFT`, `ARROW_RIGHT`, `ARROW_RIGHT_UP`, `ARROW_RIGHT_DOWN`, `ARROW_LEFT_UP`, `ARROW_LEFT_DOWN`, `HAPPY`, `SAD`, `EYE_LEFT`, `EYE_RIGHT`, `EYE_LEFT_BLINK`, `EYE_RIGHT_BLINK`, `EYE_LEFT_BROW`, `EYE_RIGHT_BROW`, `EYE_LEFT_BROW_UP`, `EYE_RIGHT_BROW_UP`, `HEART`, `PAUSE`, `EMPTY`, `FULL`, `SQUARE`, `TRIANGLE_UP`, `TRIANGLE_DOWN`, `TRIANGLE_LEFT`, `TRIANGLE_RIGHT`, `CIRCLE`, `CLOCKWISE`, `COUNTERCLOCKWISE`, `TRUE`, `FALSE`.

**Example**

```python
from evn import MatrixLED, Icon, Side
m = MatrixLED(1)
m.orientation(Side.RIGHT)   # the matrix is mounted with its right edge up
m.animate([Icon.HAPPY, Icon.SAD], 500)
```

**Notes**

Drawing calls change a picture held in the firmware, which reaches the chip within 10 ms (1.2–3.8 ms measured); `show()` sends it at once. Drawing calls and settings keep working while the display is unplugged. A replugged display gets its picture, brightness, blink and orientation back by itself (the firmware looks for it every 250 ms). A chip reset without an unplug (a supply dip) is healed within about 110 ms.

The constructor raises `OSError` when nothing answers on the port or the display pool is full. The display's getters read the firmware's copy and do not raise while it is unplugged; `show()` does, and so does a setting sent while the chip stops answering. After `close()` every call except `close()` raises `ValueError("MatrixLED is closed")`.

## SevenSegmentLED — 4-digit seven-segment display (HT16K33)

Plug the EVN 4-digit seven-segment display into an I2C port; only SDA and SCL are used. Positions are 0..3 from the left.

**Constructor**

| Call | Notes |
| :--- | :--- |
| `seg = SevenSegmentLED(port, addr=None)` | `port` 1..16. `addr=None` is the EVN seven-segment board's 0x74; another HT16K33 board 0x71..0x77. **0x70 raises `ValueError`**: it is the board's own I2C multiplexer. `OSError` if nothing answers at the address (the chip has no ID register: an answer at the address is taken as the display), `OSError` when four LED displays (`MatrixLED` and `SevenSegmentLED` together) are already open, `OSError(ETIMEDOUT)` if the chip does not come up. One LED display per port: a second `MatrixLED` or `SevenSegmentLED` on the same port re-attaches the one slot at its own address. Returns with the display cleared and on, brightness 16, no blink (≈ 6 ms) |

### Numbers and letters

| Call | Notes |
| :--- | :--- |
| `seg.number(value)` | a float with the point after the integer part and the remaining positions filled with decimals, cut off rather than rounded (the EVN Arduino layout), cut from the value as written: `12.5` → `12.50`, `3.14159` → `3.141`, `1234.5` → `1234.`, `-1.5` → `-1.50`, `2.3` → `2.300`, `23.4` → `23.40` (a value within one part in four million below a cut shows that cut: `3.584999` → `3.585`). Firmware 0.2.82 and earlier can show such a value one lower in its last digit: `2.3` → `2.299`; a float of 10000 or more shows `9999`, of −1000 or less `-999`. An int goes to the `integer()` layout and raises `ValueError("number must be -999..9999")` outside that range; NaN or infinity raise `ValueError`. Clears the colon |
| `seg.integer(value)` | −999..9999, right-aligned, a minus before a negative number (`-42` → ` -42`); outside the range `ValueError`. Clears the points and the colon |
| `seg.text(text)` | up to 4 characters, left-aligned (any after the fourth are ignored); a `'.'` after a character lights that character's point (`"12.5"`); one before the first character is ignored. Every position is cleared first (the colon is kept). Lower case is accepted; a character without a glyph (see `char()`) raises `ValueError`, with the characters before it already drawn |
| `seg.digit(position, value)` | `value` 0..9 at `position` 0..3 (else `ValueError`); the position's point is kept |
| `seg.char(position, letter)` | the first character of `letter`: `0`–`9`, `A B C D E F G H J L N O P R T U Y` (either case), `-`, `_` or a space; anything else, or an empty string, raises `ValueError`. The position's point is kept |
| `seg.point(position, on=True, /)` | the decimal point after that position; a `False` last argument turns it off |
| `seg.colon(on=True, /)` | the colon between positions 1 and 2; `False` turns it off |
| `seg.segments(position, mask)` | raw segments, `mask` 0..255: a..g = bits 0..6, the point = bit 7 |
| `seg.clear_position(position, clear_point=True, /)` | blank one position; a `False` last argument keeps its point |
| `seg.clear()` | every segment, point and the colon off |
| `seg.fill()` | every segment, point and the colon on |
| `seg.show()` | send the picture to the chip now and wait (≈ 1.1 ms) instead of within the next 10 ms; `OSError` while the display is unplugged |
| `seg.raw([frame])`, `seg.raw(led, on)` | the chip's 16 display-RAM bytes: `seg.raw()` returns them (as held by the firmware), `seg.raw(frame)` writes all 16 (another length raises `ValueError`), `seg.raw(led, on)` sets one LED 0..127 (= byte × 8 + bit) |

### Panel

| Call | Notes |
| :--- | :--- |
| `seg.brightness([level])` | 1 (dim) .. 16 (default), the whole display |
| `seg.blink([hz])` | 0 (off, the default), 2, 1 or 0.5 Hz; any other value raises `ValueError` |
| `seg.on(enable=True, /)` | switch the display on (or off with `False`); what it shows is kept |
| `seg.off()` | switch the display off; what it shows is kept and comes back with `on()` |
| `seg.keys([enable])` | the chip's key scan: `seg.keys(True)` / `seg.keys(False)` turns it on or off (off by default), `seg.keys()` returns the six key-scan bytes, or raises `ValueError("key scan is off: keys(True)")` while it is off or before its first scan. The EVN board has no keys wired: six zero bytes |
| `seg.close()` | switch the display off (chip in standby) and free the port. Two objects on one port share the display, so closing one closes both |

**Example**

```python
from evn import SevenSegmentLED
seg = SevenSegmentLED(2)
seg.text("1234"); seg.colon(True)   # 12:34
seg.number(3.14159)                  # 3.141 (number() clears the colon)
```

**Notes**

Every call changes a picture held in the firmware, which reaches the chip within 10 ms (1.7–4.9 ms measured; many changes in a row go out as one write). `show()` sends it at once. The calls and settings keep working while the display is unplugged. A replugged display gets its digits, brightness and blink back by itself (the firmware looks for it every 250 ms).

The constructor raises `OSError` when nothing answers on the port or the display pool is full. The display's getters read the firmware's copy and do not raise while it is unplugged; `show()` does, and so does a setting sent while the chip stops answering. After `close()` every call except `close()` raises `ValueError("SevenSegmentLED is closed")`.

## RGBLED — RGB LED module (WS2812B)

Plug the EVN RGB LED module (or any WS2812B strip) into a servo port; the strip borrows that port's servo channel while the object is open.

**Constructor**

| Call | Notes |
| :--- | :--- |
| `leds = RGBLED(port, count=8, *, invert=False)` | `port` is the servo port, 1..4; `count` 1..64 LEDs (8 = the EVN module), brightness starts at 255 and every LED off. `invert` is keyword-only: `True` makes LED 0 the far end of the strip. `ValueError` for a port or count out of range; `OSError` while a `Servo` object holds the port (`"servo port n is used by a Servo object"`), while another `RGBLED` already has it (`"... already has an RGBLED strip"`) or when the channel cannot be taken (`"... is not available for an LED strip"`); `MemoryError` (`"RGBLED(n): no memory for the strip's 640-byte buffer"`) when the heap cannot supply the strip's memory, taken from the heap here and given back at `close()` or the soft reboot |

### Colours

| Call | Notes |
| :--- | :--- |
| `leds.on(color)` | every LED this colour (Pybricks `hub.light.on`): a `Color`, an `(r, g, b)` tuple, or `None` for off |
| `leds.on([c0, c1, ...])` | one colour per LED from LED 0 on (Pybricks `ColorLightMatrix`); `None` in the list turns that LED off, LEDs past the end of the list keep their colour, entries past `count` are ignored |
| `leds.off()` | every LED off (ends a pattern) |
| `leds.set(led, r, g, b)`, `leds.set(led, color)` | one LED; `color` is a `Color` or an `(r, g, b)` tuple, components 0..255. `led` 0..`count`−1, else `ValueError("led index out of range")` |
| `leds.fill(r, g, b)`, `leds.fill(color)` | every LED the same colour |
| `leds.range(first, last, r, g, b)`, `leds.range(first, last, color)` | LEDs `first`..`last` inclusive |
| `leds.clear()` | every LED off |
| `leds.get(led)` | `(r, g, b)` stored for that LED, before the brightness scale |
| `leds.hsv(h, s, v)` | colour helper, does not touch the strip: `h` degrees (wrapped into 0..359), `s` and `v` 0..100 → `(r, g, b)`; `ValueError` for `s` or `v` outside 0..100 |

### Patterns

| Call | Notes |
| :--- | :--- |
| `leds.blink(color, durations)` | background pattern, the whole strip: `color` on / off for `[on1, off1, on2, off2, ...]` ms, repeated until something else is written. 2..16 entries, an even number of them, each ≥ 2 ms, else `ValueError`. `leds.blink(Color.BLUE, [500, 500])` |
| `leds.animate(colors, interval)` | background pattern: the colours one after another for `interval` ms each (≥ 2 ms), repeated. 1..16 colours; `None` is off. `leds.animate([Color.RED, Color.GREEN], 250)` |
| `leds.pattern()` | `'blink'`, `'animate'` or `None` |
| `leds.stop()` | end the pattern and keep the colours it was showing |

### Settings

| Call | Notes |
| :--- | :--- |
| `leds.brightness([value])` | global scale 0..255 (default 255, very bright on the EVN module: 40 or so is plenty indoors) applied as the frame is sent, each part of the colour to the nearest of its 256 levels; the stored colours keep their full values |
| `leds.count([n])` | LEDs on the strip, 1..64. An LED re-exposed by a larger count is off until it is set; LEDs beyond a smaller count are no longer sent, so they keep showing their last colour (clear them before shrinking the count) |
| `leds.invert([enable])` | `True`: LED 0 is the far end of the strip (a module mounted the other way round) |
| `leds.show()` | send the frame now, when a colour or the brightness changed since the last one, and return once the transfer has started; the strip has it 0.6 ms later on the 8-LED module (30 µs per LED + 340 µs latch). Not needed: every change goes out by itself within a millisecond. `OSError(ETIMEDOUT)` if the previous frame blocks it for 20 ms |
| `leds.close()` | a black frame goes out (to the `count()` LEDs only) and the servo channel is handed back once it has drained, so the strip is dark and the port free about 1–3 ms later: `Servo(port)` then works without a soft reset, straight away too (its constructor waits up to 10 ms for the hand-back). A second `close()` does nothing, and never touches a strip a newer `RGBLED(port)` has opened |

**Example**

```python
from evn import RGBLED, Color
leds = RGBLED(1)                      # servo port 1, the 8-LED module
leds.on([Color.RED, Color.GREEN, None, Color.BLUE])
leds.blink(Color.YELLOW, [200, 200, 200, 800])   # double blink, in the background
```

**Notes**

Any `set()`, `fill()`, `range()`, `clear()`, `on()` or `off()` ends a running `blink()` / `animate()`. A pattern is stepped by the firmware's 1 kHz poll in the background, so it keeps time while the program waits, prints or computes. A step below 2 ms is refused rather than silently stretched. Colours accept the whole `Color` set, including `Color(h, s, v)`, `c * 0.5` (dimmer) and `c >> 30` (hue shifted).

The servo port has one owner at a time. `Servo(n)` raises `OSError("servo port n is used by an RGBLED strip")` while the strip is open, and `RGBLED(n)` raises while a `Servo` object holds the port (`Servo.close()` gives it back). A servo port pulses nothing until a `Servo` object is built, so a strip plugged in at power-on stays dark.

Nothing is read back from the strip, so there is no unplug detection: writes to an unplugged strip simply go nowhere. A strip that you plug in again stays dark until a colour or the brightness changes: call `leds.off()`, then your colours. After `close()` every call except `close()` itself raises `ValueError("RGBLED is closed")`, even once a new `RGBLED(port)` has opened the same port: an old object never acts on the new one's strip.

## Servo — hobby servo (Geekservo 270° / continuous-rotation)

Plug a servo into servo port 1..4 and name its profile:

- `Servo(port)` is the kit's Geekservo 270° servo.
- `Servo(port, "geekservo_360")` is the grey Geekservo 2KG, which turns to an angle over a full 360°.
- Any other servo is the `generic` profile with its own `range`, `min_us` and `max_us` (the Board view's *Custom servo...* builds that line for you).

The port sends 50 Hz pulses, and a new position is on the wire within one 20 ms frame.

| Profile | Travel | Pulse | Start | Sweep limit | Drive with |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `"geekservo_270"` (default) | 0..270° | 600..2400 µs | 135° | 500 deg/s | `angle()`, `move()` |
| `"geekservo_360"` | 0..360° (the grey Geekservo 2KG) | 500..2500 µs | 180° | 400 deg/s | `angle()`, `move()` |
| `"generic"` | 0..180° | 500..2500 µs | 90° | 500 deg/s | `angle()`, `move()` |
| `"geekservo_cr"` | continuous rotation | 600..2400 µs, stop = 1500 µs | stopped | — | `duty()` |

**Constructor**

| Call | Notes |
| :--- | :--- |
| `servo = Servo(port, profile=None, reverse=False, *, range=None, min_us=None, max_us=None, start=None, max_dps=None)` | `port` 1..4; `profile` one of the four above (`None`: `"geekservo_270"`). `reverse=True` mirrors the direction (0° at the `max_us` end; a positive duty the other way). The keyword-only overrides replace one field of the profile: `range` 0..3600 degrees (0 = continuous rotation), `min_us` / `max_us` 200..2800 with `min_us < max_us`, `start` degrees within the range, `max_dps` ≥ 1 (with `"geekservo_cr"`, a `range` needs `max_dps` too). `range=R` without `start=` starts at R/2. The servo goes to its start position (or its stop pulse) at once. `ValueError` for any value out of range, an unknown profile or a non-finite number; `OSError` while an `RGBLED` strip holds the port or the port is not available |

### Moving

| Call | Notes |
| :--- | :--- |
| `servo.angle([deg, reverse=False, /])` | fixed-range profiles: jump to `deg` (0..range, else `ValueError`); `reverse` (positional) mirrors this one write: the servo goes to `range - deg`, which `angle()` then reports and a later `move()` sweeps from (the constructor's `reverse=True` mirrors every write, for a mirrored mounting). `servo.angle()` → the tracked position in degrees (float) — what was last commanded, not a measurement. `TypeError` on a continuous profile |
| `servo.move(angle, speed=None, wait=True)` | fixed-range profiles: sweep from the tracked position to `angle` at `speed` deg/s (default and upper limit the profile's `max_dps`; a higher speed is capped to it, a negative one counts as positive). `wait=True` returns at the end of the sweep; `wait=False` returns at once — poll `done()`. `speed=0` raises `ValueError` (use `angle()` to jump); `TypeError` on a continuous profile |
| `servo.done()` | `True` when no sweep is running |
| `servo.duty([pct])` | continuous profile: −100..100 % (0 = the stop pulse), pulse = (1 − \|pct\|/100) × half the span from the `min_us` end for a positive duty and from the `max_us` end for a negative one (duty 50 → 1050 µs). `servo.duty()` → the current duty (float). `ValueError` outside −100..100; `TypeError` on a fixed-range profile |
| `servo.stop()` | continuous: the stop pulse (duty 0); fixed-range: end a sweep where it is and hold that position |
| `servo.pulse([us])` | the raw pulse width, 200..2800 µs (`ValueError` outside); the tracked position follows it (on a continuous servo `duty()` keeps its last number). `servo.pulse()` → the current width (int) |

### Settings

| Call | Notes |
| :--- | :--- |
| `servo.profile()` | `(name, range, min_us, max_us, start, max_dps, reverse)` in force, overrides and `set_range()` included |
| `servo.set_range(min_us, max_us)` | new pulse endpoints for this servo, 200 ≤ `min_us` < `max_us` ≤ 2800 (`ValueError` otherwise); the current position or duty is re-sent under them at once, and a running `move()` ends there |
| `servo.enable()` | pulses on again, at the last width |
| `servo.disable()` | pulses off and the pin low: the servo goes limp. Sticky until `enable()` (a later write does not revive it) or a new `Servo` object on the port |
| `servo.close()` | give the port back: the pulse stops and the pin goes low, so an `RGBLED` strip or a new `Servo` object can take it without a soft reset |

**Example**

```python
from evn import Servo
arm = Servo(1)                   # Geekservo 270°, starts at 135°
arm.move(270, speed=200)         # sweep at 200 deg/s, returns at the end
wheel = Servo(2, "geekservo_cr")
wheel.duty(50)                   # about 185 deg/s unloaded; wheel.stop() to stop
```

**Notes**

How accurate they are, measured with an encoder on the horn:

- The Geekservo 270° travels 277..281° over its 0..270 command, in a straight line, and follows `move(270, 200)` at 200..206 deg/s.
- The continuous-rotation servo does not creep at duty 0. It turns at about 185 / 315 / 450 deg/s at duty 50 / 75 / 100, starts in about 100 ms and stops in about 150 ms. Under a heavy load it is limited by its torque below duty 50.

The emergency stop (Ctrl-C, the board button) ends every sweep and sends a continuous servo its stop pulse. A fixed-range servo keeps holding its position, the way a motor keeps its brake.

A servo port pulses nothing until the first `Servo` object on it is built, and a new object drives its port even after `disable()` on an earlier one. A second `Servo(n)` while an older object holds the port **takes it over**. The pulse is the new object's from its first frame (its profile's start). Every call on the older object raises `ValueError("Servo(n) was replaced by a newer Servo(n)")` and its `close()` does nothing.

The port has one owner at a time. `RGBLED(n)` raises `OSError("servo port n is used by a Servo object")` while this object is open. While a strip holds the port, the constructor and every writing call here raise `OSError("servo port n is used by an RGBLED strip")`. A strip's `close()` frees the port about 1–3 ms later (its black frame drains first). Straight after `leds.close()`, `Servo(port)` waits up to 10 ms for that. It raises only if the strip is still open or has not handed the port back within those 10 ms.

A servo has no feedback line, so nothing detects an unplugged servo. After `close()` every call except `close()` itself raises `ValueError("Servo is closed")` (on an object a newer `Servo(n)` replaced: `"... was replaced by a newer Servo(n)"`).

## Bluetooth — Bluetooth module (HC-05)

Plug the EVN Bluetooth module into Serial 1 or Serial 2. Once a peer is connected the module is a transparent serial link: bytes written on one end come out of the other.

The module has two modes:

- **Hold its button while you switch the board on** and it boots in command mode. The constructor then programs the baud, name and role, reboots the module (about 1 s) and switches to data mode.
- Switched on without the button, the module is already in data mode. The constructor then sends an `AT` probe, gets no answer within 300 ms, and only opens the port at `baud`.

`configured()` says which happened. The settings persist in the module, so it only needs programming once.

Right after the board is switched on (`boot.py`), the module is still starting, so the constructor keeps asking until the board has been up about 2 s. With nothing plugged into the header (no answer, and nothing driving its receive line) the constructor raises `OSError("no Bluetooth module on serial port n")` instead of opening a port that goes nowhere.

**Constructor**

| Call | Notes |
| :--- | :--- |
| `bt = Bluetooth(port, baud=None, name=None, mode=None, addr=None, *, stay_in_command=False, wait=True, rxbuf=None)` | `port` is the serial port, 1 or 2. `None` means *not given*: `baud` 230400 (or, on a module that carries the REPL, the port's own baud), and, when the module is programmed, `name` `"EVN Bluetooth"` and `mode` `'remote'` - the module is then given those, whatever it was called or set to before (a programmed module's name and role are always written); `addr=None` sends no binding, so a module keeps the address it was bound to. (details below the table) |

**`Bluetooth()` in detail**

- `rxbuf` (2026-11-01, as `UART`'s): `None` or up to 255 uses the port's 255-byte receive buffer (about 11 ms of data at 230400 baud). 256..16384 gives a buffer of that many bytes on the MicroPython heap, freed by `close()` and at the soft reboot (`MemoryError` when the heap has no room, `ValueError` above 16384). A module that carries the REPL may take it too.
- Applied only in command mode (button held): `baud` 4800..1382400, rounded down to the module's table (4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600, 1382400). 230400 is the highest the module sustains without losing data. `name` 1..32 characters (an é or a ü counts as two); `mode` `'remote'` (a PC or a host module connects to it) or `'host'` (it connects by itself to the module at `addr`, `'NAP,UAP,LAP'` as `address()` prints it, `:` accepted). `addr` counts only with `mode='host'`.
- `stay_in_command=True` leaves the module in command mode for `command()`, `address()`, `version()`. `wait=True` returns once the module is ready (`OSError(ETIMEDOUT)` after 3 s, plus what is left of the first 2 s after power-on); `OSError("no Bluetooth module on serial port n")` with nothing on the header. `wait=False` returns at once — poll `ready()`, and stop when `state()` reads `'absent'` (nothing on the header: `ready()` never comes true).
- `ValueError` for any value out of range; `OSError` while an `evn.UART` object or another live `Bluetooth` object holds the port, `OSError(EIO)` when the port cannot be opened

### Sending and receiving

| Call | Notes |
| :--- | :--- |
| `bt.write(data)` | queue `bytes` for the peer; returns `len(data)`. Every byte is queued, never dropped: it waits only while the 1 KiB transmit queue is full. `OSError(EIO)` if the module leaves data mode meanwhile. Bytes written with no peer connected are lost inside the module |
| `bt.read(n=-1, timeout=0)` | up to `n` bytes (everything buffered when `n` is −1) as `bytes`. `timeout=0` returns at once (`b""` when nothing is waiting), `timeout=None` waits for `n` bytes (at least one when `n` is −1), a value in ms waits at most that long and returns what arrived. When it waits, `n` may be larger than the receive buffer (255 bytes, or `rxbuf`): the bytes are taken out as they arrive. Ctrl-C during the wait loses the bytes taken so far. `ValueError` for a negative timeout |
| `bt.readline(timeout=5000)` | the next line without its `b"\n"` (and a `b"\r"` in front of it), or `None` on timeout or if the module leaves data mode. Only the line leaves the buffer; `timeout=0` never waits; `ValueError` for a negative timeout. A line longer than the receive buffer (255 bytes, or `rxbuf`) never completes and `overflow()` counts the drop |
| `bt.read_all()` | everything buffered, at once (`b""` when nothing) |
| `bt.any()`, `bt.waiting()` | bytes buffered (`waiting` is the Pybricks `UARTDevice` name) |
| `bt.overflow()` | bytes the receive buffer (255 bytes, or `rxbuf`) had to drop since the last call because the program read too slowly; read-and-clear, 0 means none was dropped for that reason |
| `bt.clear()` | drop everything buffered |
| `bt.wait_until(pattern, timeout=None)` | wait for the byte sequence `pattern` (1..32 bytes), discarding everything up to and including it; `True` when it arrived, `False` after `timeout` ms. `OSError(EIO)` if the module leaves data mode |
| `bt.set_baudrate(baud)` | the board side's speed, 1200..1382400, for a module already set to another baud (the module's own baud only changes through the constructor). Queued bytes leave at the old speed first. Data mode only, `ValueError` otherwise |

### The module

| Call | Notes |
| :--- | :--- |
| `bt.repl([enable])` | `bt.repl(True)` puts the board's REPL (prompt, `print()`, tracebacks, Ctrl-C) on the module as well as USB; `bt.repl()` → whether it is on. Data mode only (`ValueError("repl needs data mode")`). Bytes the REPL consumes never reach `read()`. Survives a soft reboot; put it in `boot.py` for every power-up |
| `bt.state()` | `'probing'`, `'configuring'`, `'resetting'`, `'command'`, `'data'` or `'absent'` (nothing on the header; `wait=False` only) |
| `bt.ready()` | `True` in data mode, or in command mode with no command in flight. The module's STATE pin is not on the header, so it does **not** mean a peer is connected |
| `bt.configured()` | `True` when the module was found in command mode and accepted every setting |
| `bt.config_errors()` | the configuration commands the module refused (`"AT+UART"`, `"AT+NAME"`, `"AT+ROLE"`, `"AT+CMODE"`, `"AT+BIND"`, `"AT+RESET"`) followed by its last reply (`"ERROR:(n)"`, `"FAIL"`, or `""` for a timeout); `()` when everything was accepted |
| `bt.in_command_mode()` | `True` while the module is in command mode |
| `bt.command(cmd)` | command mode only: send one AT command (`"AT+NAME?"`) and return `(ok, payload)` — whether the module answered `OK`, and its last reply line. `OSError("module is not in command mode")` in data mode, `OSError(ETIMEDOUT)` when no reply comes within 300 ms |
| `bt.address()`, `bt.version()` | command mode only: the module's Bluetooth address (`"98D3:41:F71802"`) and firmware version as strings, `None` when the module answers with an error. No answer raises `OSError`, as `command()` does |
| `bt.exit_command_mode()` | reboot the module into data mode (`AT+RESET`, about 1 s until `ready()`); `True` when it answered `OK` (at once when already in data mode) |
| `bt.factory_reset()` | command mode only: `AT+ORGL`, the module's factory settings (role remote, the bound address cleared) **including its data baud** (38400 on an HC-05 3.0), so a default `Bluetooth(n)` at 230400 can no longer talk to it; `True` when it answered `OK`. The module is left in command mode while the board's port reports data mode: switch the board off and on and re-program the module with its button held (`Bluetooth(n)` programs the baud again), or open it in data mode with `Bluetooth(n, baud=38400)` |
| `bt.startup_time()` | ms from the constructor to the module being ready (0 while it is looked for or set up; during the 1 s restart after a set-up it already counts that second) |
| `bt.close()` | release the serial port (the REPL leaves the module if it was on it), so an `evn.UART` or a new `Bluetooth` object can take it. Dropping the object without `close()` closes it too, unless the module carries the REPL |

**Example** — the REPL over the air, in `boot.py`:

```python
import evn
bt = evn.Bluetooth(2)
bt.repl(True)
```

**Notes**

**Pairing with a PC.** Pair the module in the Windows Bluetooth settings (it shows as `HC-05` or `EVN Bluetooth`, PIN `1234`). Windows then lists a *Standard Serial over Bluetooth link (COMxx)* port, and a PC program that opens it talks to `bt.read()` / `bt.write()`. Only a module in the `'remote'` role can be reached from a PC.

**Two modules, no PC.** Program one module as the host bound to the other's address, once: switch on with the host module's button held and run `Bluetooth(1, mode="host", addr="98D3:41:F71802")` (the address the other module's `address()` gave). From then on the host connects to that module by itself at every power-up.

**The REPL over the air.** `bt.repl(True)` lets the PC's Bluetooth COM port carry the prompt, Run and Stop, so the USB cable can come out. The *Board* view does the whole set-up: [Working without the USB cable](BLUETOOTH.md). Put it in `boot.py`, as in the example above.

A module that already carries the REPL is adopted as it stands by a plain `Bluetooth(n)`: at the port's own baud, nothing sent to the module, `configured()` `False`. That holds even for one whose object was dropped, as in `evn.Bluetooth(2).repl(True)`. Any configuration argument (a `baud` equal to the port's own is accepted) then raises `ValueError("the module carries the REPL; call repl(False) before changing its configuration")`. A program that needs the module for its own traffic calls `bt.repl(False)` first.

One object per serial header:

- `Bluetooth(n)` raises `OSError("serial port n is used by a UART object")` while an `evn.UART` object holds the port.
- It raises `OSError("serial port n is already open")` while another live `Bluetooth` object does.
- `UART(n)` raises the mirror error while this object holds it.

The module does not answer from the serial side in data mode, so the constructor tells an empty header by its receive line instead. A module drives that line, an empty header leaves it low, and then the constructor raises `OSError("no Bluetooth module on serial port n")` (with `wait=False`, `state()` reads `'absent'`).

Before firmware 0.2.76 it did not: an empty header gave an object in data mode exactly like a module switched on without its button. That is why the Board view still words a silent header *no answer (a module in data mode, or nothing attached)*. Nothing detects an unplug once the object is open. Only `configured()` `True` (or a non-empty `config_errors()`) proves a module answered.

After `close()` every call except `close()` itself raises `ValueError("Bluetooth is closed")`, even once a new `Bluetooth(n)` has opened the same port. An old object never acts on the new one's module, and its second `close()` does nothing.
