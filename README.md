<div align="center">

<img src="assets/banner.png" alt="EVN ALPHA MicroPython" width="880">

### MicroPython for the EVN ALPHA robotics controller, and the VS Code extension that runs your programs on it

[![Extension 0.2.85, early access](https://img.shields.io/badge/extension-0.2.85%20%C2%B7%20early%20access-a8977b?style=flat-square&labelColor=111518)](https://evn.coresg.tech/#/changelog)
[![VS Code 1.106 or newer](https://img.shields.io/badge/VS%20Code-1.106%2B-a8977b?style=flat-square&labelColor=111518&logo=visualstudiocode&logoColor=white)](https://code.visualstudio.com/)
[![MicroPython on RP2040](https://img.shields.io/badge/MicroPython-RP2040-a8977b?style=flat-square&labelColor=111518&logo=micropython&logoColor=white)](https://micropython.org/)
[![Documentation at evn.coresg.tech](https://img.shields.io/badge/docs-evn.coresg.tech-a8977b?style=flat-square&labelColor=111518)](https://evn.coresg.tech)
[![MIT licensed](https://img.shields.io/badge/license-MIT-a8977b?style=flat-square&labelColor=111518)](https://github.com/EVNdevs/evndevs.github.io/blob/main/LICENSE)

**[evn.coresg.tech](https://evn.coresg.tech)** &nbsp;&middot;&nbsp;
[Getting started](https://evn.coresg.tech/#/getting-started) &nbsp;&middot;&nbsp;
[Calibration](https://evn.coresg.tech/#/calibration/) &nbsp;&middot;&nbsp;
[API reference](https://evn.coresg.tech/#/api/) &nbsp;&middot;&nbsp;
[Blocks reference](https://evn.coresg.tech/#/blocks/) &nbsp;&middot;&nbsp;
[Downloads](https://evn.coresg.tech/#/downloads) &nbsp;&middot;&nbsp;
[Changelog](https://evn.coresg.tech/#/changelog)

</div>

---

This repository is the published side of **EVN ALPHA MicroPython**: the documentation site served at
[evn.coresg.tech](https://evn.coresg.tech), the Markdown the site renders, the example programs, the
MicroPython firmware and the packaged VS Code extension. It is generated from the extension source, so
nothing here is edited by hand.

The **EVN ALPHA** is a LEGO&reg; Technic&trade;-compatible robotics controller from the
[Centre of Robotics Excellence](https://edu.coresg.tech/): an RP2040 with four EV3/NXT motor ports,
four servo ports, sixteen I2C and two UART ports, and 18650 cells charged over USB-C. This project gives
it MicroPython, a block editor, autocomplete, and a live view of the board inside VS Code. It is in
**early access** — user testing, with the motor layer, the board services and fifteen standard
peripherals bench-validated.

## Quick start

<!-- The extension and firmware versions on this page (the badge, the VSIX file name, the Downloads rows) are stamped by scripts/publish_public.py (stamp_readme) with the versions being published; keep them equal to package.json and firmware/BUILD.txt here so the source reads right too. -->

1. **Install the extension.** Download
   [`evn-alpha-micropython-0.2.85.vsix`](https://evn.coresg.tech/vsix/evn-alpha-micropython-0.2.85.vsix),
   then in VS Code (1.106 or newer): *Extensions* view → the `...` menu → **Install from VSIX…** → pick the file.
2. **Set the board up.** Run **EVN: Install mpremote** once, then **EVN: Flash MicroPython firmware** with
   the board plugged in. The firmware travels inside the extension; a board in UF2 (BOOTSEL) mode is
   recognised and flashed without a COM port (a flash keeps your programs, files and calibrations), or
   restarted into the firmware it already has with **EVN: Restart the board without flashing**.
3. **Run something.** Open the **EVN ALPHA** tab in the activity bar, click *Motor* under *Examples* and choose
   **Minimal · Python**, plug a motor into port 1, and press **Ctrl+F5** (on a Mac, **Ctrl+Cmd+R**).

The written guide is [Getting started](https://evn.coresg.tech/#/getting-started); the extension also has
a five-step walkthrough (**EVN: Getting started walkthrough**; four steps when no Python is found).

## Downloads

| | Version | Download | Notes |
| :--- | :--- | :--- | :--- |
| **VS Code extension** | 0.2.85 | [`.vsix`](https://evn.coresg.tech/vsix/evn-alpha-micropython-0.2.85.vsix) | [Changelog](https://evn.coresg.tech/#/changelog) |
| **MicroPython firmware** | 0.2.85 | [`.uf2`](https://evn.coresg.tech/firmware/EVN_ALPHA_MicroPython.uf2) | [BUILD.txt](firmware/BUILD.txt) |

The extension carries the firmware and flashes it for you, so the UF2 is only needed without it: with the
board switched on, hold **BOOTSEL** while you press and release RESET (or while you plug USB back in) and copy the
file onto the drive that appears.
[`latest.json`](latest.json) is the manifest the extension's update check reads.

## What is in this repository

| Path | What it is |
| :--- | :--- |
| [`docs/`](docs/) | The Markdown the site renders: `GETTING_STARTED.md` and its guides (`PROGRAMS.md`, `BOARD_VIEW.md`, `DATA_LOGGER.md`, `NOTEBOOK.md`, `MAIN_PY.md`, `BLUETOOTH.md`, `SIMULATOR.md`, `COMMANDS.md`, `BOARD.md`, `TROUBLESHOOTING.md`), `CALIBRATION.md`, `API.md` (the API reference's index) with its parts `API_*.md`, `BLOCKS.md`, `REPL.md`, `KNOWN_LIMITATIONS.md`, `WHATS_NEW.md`, `CHANGELOG.md`. |
| [`examples/`](examples/) | The bundled example programs: one folder per object of the API (the board, the motor, the robot, the pose, every standard peripheral, UART, I2C, files, the data log, the controllers, and an *Extended Peripherals* group with a folder per device), each with a minimal and a complete program, in Python and, where the object has blocks, for the block editor. |
| [`firmware/`](firmware/) | `EVN_ALPHA_MicroPython.uf2` and `BUILD.txt`, the build record of that firmware. |
| [`vsix/`](vsix/) | The packaged VS Code extension: the current VSIX and the previous release's, served by Pages; every older version is the asset of a GitHub release `vsix-<version>` of this repository, all of them listed on the [versions page](https://evn.coresg.tech/vsix/) (`vsix/index.html`, from `vsix/versions.json`). |
| [`latest.json`](latest.json) | Extension and firmware versions with their download URLs; read by **EVN: Check for extension and firmware updates**. |
| `index.html` + [`assets/`](assets/) | The documentation site: one page, no build step, rendering the Markdown in the browser. Jost is self-hosted in `assets/fonts/`. |
| `ide/` | The EVN IDE in the browser: the same editor and blocks over Web Serial, for a Chromium browser. |

## Documentation

- **[Getting started](https://evn.coresg.tech/#/getting-started)** — what you need, switching the board on, flashing, the first program; its guides cover programs, the Board view, the data logger, Bluetooth, the board's pinout and troubleshooting.
- **[Calibrating your robot](https://evn.coresg.tech/#/calibration/)** — motors, IMU, compass and colour sensors: from the Board view, from Python and from blocks.
- **[API reference](https://evn.coresg.tech/#/api/)** — every class and function of the `evn` module, with units and defaults.
- **[Blocks reference](https://evn.coresg.tech/#/blocks/)** — every block and the MicroPython it generates.
- **[Changelog](https://evn.coresg.tech/#/changelog)** — what changed in each release.

In VS Code, **Ctrl+F1** (on a Mac, **Cmd+F1**) on a word in a Python file opens this site at the matching API section.

## Part of EVN

| Repository | What it is |
| :--- | :--- |
| [EVN-arduino](https://github.com/EVNdevs/EVN-arduino) | The Arduino IDE library for the RP2040 in EVN ALPHA. |
| [EVN-robot-builds](https://github.com/EVNdevs/EVN-robot-builds) | Robot builds, with stud.io build instructions and Arduino code. |
| [EVN-PlatformIO-example](https://github.com/EVNdevs/EVN-PlatformIO-example) | An example PlatformIO project for EVN ALPHA. |
| [evndevs.github.io](https://github.com/EVNdevs/evndevs.github.io) | This repository: the MicroPython documentation site and downloads. |

The controller itself, with what is in the box: **[coresg.tech/evn](https://coresg.tech/evn)**.

## Credits

**EVN is made by [Kenneth Chow](https://www.linkedin.com/in/kc-robotics/) at the [Centre of Robotics Excellence (CORE)](https://edu.coresg.tech/), Singapore.**
[Heng Teng Yi](https://www.linkedin.com/in/heng-teng-yi/) ([GitHub](https://github.com/HTY2003)) carried out the EVN ALPHA board's
mechanical and electrical design, wrote the [EVN Arduino library](https://github.com/EVNdevs/EVN-arduino)
([documentation](https://evn.readthedocs.io)), and handled sourcing and manufacturing for the Kickstarter campaign.

Kenneth founded the Centre in 2014, and EVN was created there in 2023. Teng Yi came to it with four years of
international competitive robotics behind him, including wins in five RoboCup sub-leagues.

LEGO&reg; MINDSTORMS&reg; was discontinued in 2022. The material for learning with it thinned out, and
serious robotics hardware stayed expensive. EVN is meant to be an affordable, open platform &mdash; the
natural evolution of LEGO MINDSTORMS, and a basecamp for students who want to get serious about robotics.

The board exists because of its backers. The Kickstarter campaign
[**EVN: The Natural Evolution of the LEGO&reg; MINDSTORMS&reg; System**](https://www.kickstarter.com/projects/thenaturalevolution/evn-the-natural-evolution-of-the-lego-mindstorms-system) ran from 22 December 2023 to
20 February 2024 and was funded by **71 backers** pledging **S$13,053** against a S$8,888 goal. Without
them EVN would not exist.

---

<div align="center">
  <sub>A <a href="https://edu.coresg.tech/">Centre of Robotics Excellence</a> project &nbsp;&middot;&nbsp; Singapore<br>
  MIT licensed. LEGO&reg;, Technic&trade; and MINDSTORMS&reg; are trademarks of the LEGO Group,
  which does not sponsor, authorise or endorse this project.</sub>
</div>
