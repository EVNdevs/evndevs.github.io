![The Start section of the side bar, with the Documentation row marked.](docs.png)

## The documentation

**Open the documentation** takes you to [evn.coresg.tech](https://evn.coresg.tech): every motor call,
the board itself, the battery, button and LED, all fourteen standard peripherals, the extended ones (HiTechnic, HuskyLens, VL53L1X, TCS3430), and the blocks.

It is also the **Documentation** button in the Start section of the EVN ALPHA side bar.

## Without leaving the editor

Three commands open the reference that ships with the extension, so they work offline:

- **EVN: Open API reference** - every class and call in the `evn` module.
- **EVN: Open blocks reference** - every block and the Python it generates.
- **EVN: Open getting started guide** - the longer written version of this walkthrough.

Type `EVN:` in the command palette (**Ctrl+Shift+P**, on a Mac **Cmd+Shift+P**) to find them, and
everything else the extension can do.

## Straight to the right page

Put the cursor on a word in a Python file - `run_angle`, `ColorSensor`, `Stop` - and press **Ctrl+F1**
(on a Mac, **Cmd+F1**). The online documentation opens at that section.

Autocomplete and inline help for `evn` work as you type. With the Microsoft **Python** and **Pylance**
extensions they come from Pylance, inside your projects folder; *EVN: Enable evn autocomplete in every
Python file* turns that on everywhere. Where Pylance does not answer, this extension completes `evn` itself.

## When something is wrong

Run **EVN: Collect board diagnostics**. It opens a document with the firmware version, the battery, the
motion-engine counters and the files on the board. A teacher or another adult can press **Report a problem**:
it copies the document and opens a public form to paste it in. Add the program you ran and what the motors did instead of what you expected.
