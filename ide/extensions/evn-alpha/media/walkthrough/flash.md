![The EVN ALPHA board from above, its buttons on the right edge. From the top: the ON/OFF button, the USB-C port, the Reset button, the BOOTSEL button and the User button. The labels of Reset and BOOTSEL are orange.](buttons.jpg)

## What firmware is

The firmware is the program that lives inside the board and makes it an EVN ALPHA: it runs MicroPython,
drives the four motor ports a thousand times a second, reads the sensors and answers VS Code. This
extension carries a matching firmware file (a `.uf2`), and **Flash the firmware** copies it onto the
board.

You do this once with a new board, and again whenever a new version of the extension brings a newer
firmware. The **Board** view (in the secondary side bar, on the right) shows which version is bundled and
which one the board is running.

## Two ways in

Press **Flash the firmware** on the left and confirm.

- **If the board already runs the EVN MicroPython firmware**, the extension asks it to reboot into
  bootloader mode by itself. Nothing for you to do but watch.
- **Otherwise** (a brand-new board, or one whose firmware is not answering): with the board
  **switched on** (USB alone does not run it) and USB connected, **hold the BOOTSEL button down**,
  press and release RESET, then let go. Or, also switched on: unplug the USB cable, hold BOOTSEL,
  plug the cable back in, then let go. The board appears on your
  computer as a USB drive called **RPI-RP2**, the extension copies the firmware onto it, and the board
  reboots by itself.

The extension waits up to 90 seconds for that drive, so there is no rush.

## Good to know

- **Your programs, files and calibrations are kept.** A flash writes only the firmware: `main.py`,
  anything else you copied onto the board, and its motor, IMU, compass and colour calibrations survive it.
- **In BOOTSEL mode by mistake?** A board that already has its firmware does not need a flash to leave
  the RPI-RP2 drive: **Restart the board without flashing** (the button on the *Board* view's port row,
  or *EVN: Restart the board without flashing*) starts the firmware already on it and writes nothing.
  The board's RESET button does the same.
- **More than one board plugged in?** The confirmation names the board. The selected board is rebooted
  into bootloader mode and only the drive it brings up is written; a board already in BOOTSEL mode is
  left alone, also when a moment's slow read hides it, and a board unplugged before you click frees its
  drive letter for the selected one. With several boards in BOOTSEL and none selected - or one beside a
  drive letter that did not answer in time - you pick the drive (unplug the others if you are not sure
  which is which). Whatever sits on a drive letter the confirmation names as not answering is never
  written: the letter is used again only once it answers quickly and is seen empty twice (a slow letter
  is skipped for up to a minute - if the flash then says the board did not appear, flash again). On macOS and Linux a second board's drive (`RPI-RP2 1`) is looked for too.
- **Motors coast** while the board reboots - a robot up on blocks will free-wheel for a moment. Keep
  wheels off the ground.
- The board's two cells power the board and the motors; USB alone only charges them.
- When it is done the status bar shows the port, for example **EVN: COM7**, and this step ticks itself
  off.

If no `RPI-RP2` drive ever appears, try another USB cable - charge-only cables carry no data.
