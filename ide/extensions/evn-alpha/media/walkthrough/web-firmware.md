![The EVN ALPHA board from above, its buttons on the right edge. From the top: the ON/OFF button, the USB-C port, the Reset button, the BOOTSEL button and the User button. The labels of Reset and BOOTSEL are orange.](buttons.jpg)

## A new board, once

The firmware is the program inside the board that runs your Python. A new board does not have it yet, so the browser
cannot find the board. Has the board run EVN programs before? Then go on to **Connect the board**.

1. Switch the board on and plug the USB cable in. USB power alone does not run the board.
2. **Hold the BOOTSEL button down, press and release RESET, then let go of BOOTSEL.** The board appears on your computer
   as a drive named **RPI-RP2**.
3. Press **Put the firmware on** in this step, then **Download the firmware**. The file is `EVN_ALPHA_MicroPython.uf2`.
4. Drag the file from your downloads onto the **RPI-RP2** drive. The drive goes away and the board restarts by itself.
5. Go on to **Connect the board**.

## If something goes wrong

- **No RPI-RP2 drive?** Try another USB cable: some cables only charge. Is the red light on? If not, press ON/OFF.
- **A school computer that refuses USB drives?** Ask the person who looks after the computers, or put the firmware on at
  another computer. It is needed once.
- Your programs and the board's calibrations stay on the board. Only the firmware is replaced.
