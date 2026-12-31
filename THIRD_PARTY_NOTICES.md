# Third-party notices

The EVN ALPHA firmware bundled with this extension (`firmware/EVN_ALPHA_MicroPython.uf2`) and published on
the EVN site is built from the components below, and this file carries their notices: the Raspberry Pi pico-sdk and
pico-examples, MicroPython (with the libraries of its tree the firmware compiles in), newlib's maths functions, ST's
VL53L1X ultra lite driver, the tuning table of ST's VL53L0X API, parts of Pybricks, InvenSense's DMP image (proprietary,
not MIT), and the Fixed4x6 bitmap font (the OLED's small font). Which
licence governs ST's VL53L1X material is still an open question for the EVN owner (item 22 of `docs/OPEN_QUESTIONS.md`
in the firmware repository); the VL53L1X entry below is a precaution until it is settled. The extension's own
third-party files, the Blockly block editor (Apache License 2.0), the Jost typeface (SIL Open Font License 1.1),
Pyodide 0.28.3 - CPython 3.13 compiled to WebAssembly, the robot simulator's Python (Mozilla Public License 2.0;
CPython itself: the PSF License Agreement) - pdf.js 6.4.299, the simulator's renderer of a WRO mat (Apache License
2.0) - Jolt Physics through JoltPhysics.js 1.1.1, the simulator's physics engine (MIT) - and OpenCV 4.10.0's ArUco
dictionary `DICT_4X4_50` and its AprilTag `DICT_APRILTAG_36h11`, the simulator's printed tags (Apache License 2.0) - ship in the extension with
their licence files beside them (`media/blockly/LICENSE`, `media/fonts/LICENSE-Jost.txt`, for Pyodide the files in
`media/pyodide/` listed under "Pyodide" below, for pdf.js `dist/sim/LICENSE-pdfjs.txt`, for Jolt the files in
`media/jolt/` listed under "Jolt Physics" below, for OpenCV `media/sim/LICENSE-OpenCV.txt`; the sources: <https://github.com/pyodide/pyodide/tree/0.28.3>,
<https://github.com/python/cpython>, <https://github.com/mozilla/pdf.js/tree/v6.4.299> and
<https://github.com/jrouwe/JoltPhysics.js/tree/1.1.1>).

## Raspberry Pi pico-sdk

The firmware is built with the Raspberry Pi Pico SDK 2.3.0 (<https://github.com/raspberrypi/pico-sdk>), under
the licence in its `LICENSE.TXT`, reproduced verbatim:

```
Copyright 2020 (c) 2020 Raspberry Pi (Trading) Ltd.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the
following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following
   disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following
   disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products
   derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES,
INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL,
SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY,
WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF
THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

The SDK's USB stack, TinyUSB (<https://github.com/hathach/tinyusb>, the copy in the SDK's `lib/tinyusb`), is
"Copyright (c) 2018, hathach (tinyusb.org)" under the MIT License, whose text is the one reproduced for
MicroPython below with that copyright line.

## Raspberry Pi pico-examples

The PIO programs `pio/quadrature.pio` (from `quadrature_encoder_substep.pio`), `pio/ws2812.pio` (from `ws2812.pio`) and
`pio/servo.pio` (after `pwm.pio`), and the encoder's position and speed estimate in `hal/hal_encoder.c` (from
`quadrature_encoder_substep.c`), are from Raspberry Pi's pico-examples (<https://github.com/raspberrypi/pico-examples>),
some of them changed by EVN: "Copyright (c) 2020 Raspberry Pi (Trading) Ltd." and "Copyright (c) 2023 Raspberry Pi
(Trading) Ltd.", BSD-3-Clause, with the conditions and the disclaimer reproduced for the pico-sdk above.

## MicroPython

The firmware's Python is MicroPython v1.26.1 (<https://github.com/micropython/micropython>), under the licence
in its `LICENSE`, reproduced verbatim (its first part; the second part of that file is a tree of the licences
of third-party code in MicroPython's other ports and libraries):

```
The MIT License (MIT)

Copyright (c) 2013-2025 Damien P. George

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
THE SOFTWARE.
```

Individual files may include additional copyright holders. Of the third-party libraries in MicroPython's tree,
the firmware compiles in two, each under the terms its files state:

- littlefs (`lib/littlefs`, the board's file system): "Copyright (c) 2022, The littlefs authors. Copyright (c)
  2017, Arm Limited. All rights reserved.", SPDX BSD-3-Clause - the BSD 3-clause conditions and disclaimer
  reproduced for the pico-sdk above, with these copyright lines;
- re1.5 (`lib/re1.5`, the `re` module): "Copyright 2007-2009 Russ Cox. All Rights Reserved. Copyright 2014 Paul
  Sokolovsky.", a BSD-style licence (BSD 3-clause in MicroPython's licence tree).

## ST VL53L1X ultra lite driver (STSW-IMG009)

The VL53L1X driver's register tables — the 91-byte default configuration, the distance-mode and timing-budget
tables and the range-status mapping in `hal/hal_vl53l1x.c` — are derived from ST's VL53L1X ultra lite driver,
STSW-IMG009 v3.5.5 (`API/core/VL53L1X_api.c`). No ST file is copied into the EVN sources.

Which licence governs that material is not settled; ST's package states it three ways:

- `VL53L1X_api.c` / `.h`: licensed under the terms in the LICENSE file in the root directory of the component;
- that file, `API/LICENSE.txt`: the terms are in the package's `Package_license` file for a component received as
  part of a package, and ST's BSD open-source licence SLA0103 (<https://www.st.com/SLA0103>) applies to one
  received outside a package or without applicable terms — the package as downloaded holds no `Package_license`;
- the package's `API/Release_Notes.html`: "Licensed under Software License Agreement SLA0080".

Until that is settled, ST's copyright notice is reproduced below with the BSD 3-clause conditions and disclaimer,
verbatim as ST ships them in the same package (`Example/Drivers/BSP/STM32F4xx-Nucleo/stm32f4xx_nucleo.c`). This
is a precaution, not a statement that SLA0103 (or SLA0080) is the licence in force.

```
Copyright (c) 2023 STMicroelectronics. All rights reserved.

Redistribution and use in source and binary forms, with or without modification,
are permitted provided that the following conditions are met:
  1. Redistributions of source code must retain the above copyright notice,
     this list of conditions and the following disclaimer.
  2. Redistributions in binary form must reproduce the above copyright notice,
     this list of conditions and the following disclaimer in the documentation
     and/or other materials provided with the distribution.
  3. Neither the name of STMicroelectronics nor the names of its contributors
     may be used to endorse or promote products derived from this software
     without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## newlib's maths functions

The firmware links single-precision maths functions of newlib (<https://sourceware.org/newlib/>), the C library of the
Arm GNU Toolchain: `erff`, `erfcf`, `lgammaf`, `tgammaf`, and the logarithm, exponential, sine and cosine kernels under
them. The files of these functions carry this notice:

```
Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.

Developed at SunPro, a Sun Microsystems, Inc. business.
Permission to use, copy, modify, and distribute this
software is freely granted, provided that this notice
is preserved.
```

## ST VL53L0X API (STSW-IMG005): the tuning table

The table `s_tuning` in `hal/hal_vl53l0x.c` is `DefaultTuningSettings` of ST's VL53L0X API (`vl53l0x_tuning.h`):

```
Copyright 2016, STMicroelectronics International N.V.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:
        * Redistributions of source code must retain the above copyright
          notice, this list of conditions and the following disclaimer.
        * Redistributions in binary form must reproduce the above copyright
          notice, this list of conditions and the following disclaimer in the
          documentation and/or other materials provided with the distribution.
        * Neither the name of STMicroelectronics nor the
          names of its contributors may be used to endorse or promote products
          derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND
NON-INFRINGEMENT OF INTELLECTUAL PROPERTY RIGHTS ARE DISCLAIMED.
IN NO EVENT SHALL STMICROELECTRONICS INTERNATIONAL N.V. BE LIABLE FOR ANY
DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Pybricks

These parts of the firmware, and the simulator's copies of the colour distances (`media/sim/evn.py`,
`src/sim/engine/datalogSensors.ts`), are ported from Pybricks (<https://github.com/pybricks/pybricks-micropython>), and
changed by EVN: the motor state observer in `motion/observer.c` and `motion/observer.h`, from `lib/pbio/src/observer.c`
(2019-2023); the two colour distances in `hal/hal_color.c`, from `lib/pbio/src/color/util.c` (2018-2022). EVN is not made,
sponsored or endorsed by Pybricks. Licence:

```
MIT License

Copyright (c) 2018-2026 The Pybricks Authors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

`observer.c` also names a second holder and licence: "SPDX-License-Identifier: BSD-3-Clause, Copyright (c)
2020-2023 LEGO System A/S". Its conditions and disclaimer are those of the BSD 3-clause licence reproduced for the
pico-sdk above, with this copyright line.

## InvenSense Embedded MotionDriver 6.12 (the DMP image)

The firmware holds the DMP image of InvenSense's Embedded MotionDriver 6.12, which the MPU-6500 motion sensor's own
processor runs (`hal/hal_mpu6500_dmp.h`), and that driver's byte tables and memory addresses for it (in
`hal/hal_mpu6500.c`). Copyright (C) 2011-2012 InvenSense Corporation, All Rights Reserved. **It is proprietary to InvenSense
and is not under the MIT licence.** It is for use solely and exclusively with InvenSense products.

## Fixed4x6 bitmap font (tom-thumb.bdf)

The OLED's small font - the port map's text and `Display.set_font('small')` - is the ASCII part (32..126) of a BDF
font supplied by the owner as `tom-thumb.bdf`, 2026-10-20 (kept in the firmware repository as
`tools/fonts/tom-thumb.bdf`, md5 e3fe9446a3fc3c90b43b6776b5e28f6a), packed into `hal/hal_ssd1306_font4x6.h` by
`tools/oled_font_gen.py`. The file identifies itself as FONT `-Raccoon-Fixed4x6-Medium-R-Normal--6-60-75-75-P-40-ISO10646-1`,
FAMILY_NAME "Fixed4x6", FOUNDRY "Raccoon", and its COPYRIGHT property reads `MIT`; it carries no COMMENT, no author and
no copyright holder line, so none is stated here. The MIT licence's terms:

```
Permission is hereby granted, free of charge, to any person obtaining a copy of
this software and associated documentation files (the "Software"), to deal in
the Software without restriction, including without limitation the rights to
use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of
the Software, and to permit persons to whom the Software is furnished to do so,
subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS
FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR
COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN
CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## Pyodide (the robot simulator's Python)

The robot simulator runs Pyodide 0.28.3 (<https://github.com/pyodide/pyodide/tree/0.28.3>): CPython 3.13.2
compiled to WebAssembly with Emscripten 4.0.9 (Pyodide's `Makefile.envs`). Its files ship in `media/pyodide/`
(in the extension and in the browser IDE), and these licence texts ship beside them, each copied verbatim from the
upstream file named. One file is changed: `python_stdlib.zip` holds every file of Pyodide's own, unchanged, and beside
115 of the library's modules their compiled code (`.pyc`), made from them by this same Python
(`scripts/pyodideStdlib.js`), so that Python starts sooner:

| Component in `pyodide.asm.wasm` / `pyodide.asm.js` / `python_stdlib.zip` | Licence | File beside it | Copied from |
|---|---|---|---|
| Pyodide | Mozilla Public License 2.0 | `LICENSE-Pyodide.txt` | Pyodide's `LICENSE` |
| CPython 3.13 | PSF License Agreement | `LICENSE-CPython.txt` | CPython's `LICENSE` |
| The code CPython incorporates: expat, libmpdec (mpdecimal), zlib and the others it lists | each its own, as listed | `LICENSE-CPython-incorporated.txt` | "Licenses and Acknowledgements for Incorporated Software", `Doc/license.rst` at CPython v3.13.2 |
| Emscripten's runtime | MIT / University of Illinois NCSA | `LICENSE-Emscripten.txt` | Emscripten 4.0.9 `LICENSE` |
| musl libc (Emscripten's C library) | MIT | `COPYRIGHT-musl.txt` | Emscripten 4.0.9 `system/lib/libc/musl/COPYRIGHT` |
| libffi | MIT | `LICENSE-libffi.txt` | libffi `LICENSE` at f08493d2 (the commit Pyodide's `cpython/Makefile` builds) |
| HACL* (the hash functions) | MIT | `LICENSE-HACL.txt` | the header of `Modules/_hacl/Hacl_Hash_SHA2.h` at CPython v3.13.2 |
| bzip2 / libbzip2 1.0.6 (the `bz2` module; Pyodide's `Makefile.envs` links Emscripten's `-s USE_BZIP2` port) | bzip2's own BSD-style licence | `LICENSE-bzip2.txt` | `LICENSE` at tag 1.0.6 of github.com/emscripten-ports/bzip2 (the source Emscripten 4.0.9's `tools/ports/bzip2.py` builds) |

## The notebook's packages (the browser IDE's notebook)

The notebook loads Pyodide 0.28.3's own builds of NumPy, SciPy, Matplotlib and the packages
they need, in the browser IDE also OpenCV (BCAM-2, `docs/design/BCAM.md` §3: the desktop never downloads it, OQ 694),
and Pyodide's unvendored standard-library modules, each wheel exactly as Pyodide publishes it (its sha256 is the
one in `pyodide-lock.json`). They ship in the browser IDE in `media/pyodide/`, with these licence texts beside them in
`media/pyodide/nb-licenses/` (from `licenses/nb/`, each copied verbatim from the file named). The VS Code extension
(the VSIX) does not carry the packages: by the owner's ruling on OQ 88 (c) the desktop downloads the same files from
the site on first use (NB-6). It does carry these licence texts, in its own `licenses/nb/`.

| Package (version) | Licence | File beside it | Copied from |
|---|---|---|---|
| NumPy 2.2.5 | BSD-3-Clause | `LICENSE-numpy.txt` | the wheel's `numpy-2.2.5.dist-info/LICENSE.txt` |
| Every library NumPy 2.2.5 bundles, as it lists them (lapack-lite, dragon4, libdivide installed; Meson, spin and tempita only in the source, not installed) | as listed in the file | `LICENSE-numpy-BUNDLED.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `LICENSES_bundled.txt` (the wheel's `.dist-info` carries only the BSD-3-Clause text; review nb7_r1 S3). The installed three are the next rows; the rows after them are the other code NumPy compiles in with a licence text of its own (pocketfft, pythoncapi-compat, the random generators) and Highway, which it may (kept, as the cautious reading). Left out: svml and x86-simd-sort (x86-only, not in the wasm32 build). NumPy's own list misses two that do ship: the msun and UTF-8 decoder rows below (review nb6_r2) |
| NumPy 2.2.5 bundles: lapack-lite | BSD-3-Clause | `LICENSE-numpy-LAPACK_LITE.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/linalg/lapack_lite/LICENSE.txt` |
| NumPy 2.2.5 bundles: dragon4 | MIT | `LICENSE-numpy-DRAGON4.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): lines 1-31 (the licence comment and its relicensing note) of `numpy/_core/src/multiarray/dragon4.c` |
| NumPy 2.2.5 bundles: libdivide | Zlib | `LICENSE-numpy-LIBDIVIDE.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/_core/include/numpy/libdivide/LICENSE.txt` |
| NumPy 2.2.5 bundles: pocketfft | BSD-3-Clause | `LICENSE-numpy-POCKETFFT.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/fft/pocketfft/LICENSE.md` |
| NumPy 2.2.5 bundles: FreeBSD msun's complex functions (the pinned wheel's `libnpymath.a` defines `npy_cacos`, `npy_casin`, `npy_catan` and the rest itself) | BSD-2-Clause | `LICENSE-numpy-NPYMATH-COMPLEX.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): lines 1-33 (the licence comment) of `numpy/_core/src/npymath/npy_math_complex.c.src` |
| NumPy 2.2.5 bundles: Bjoern Hoehrmann's DFA UTF-8 decoder (StringDType; always compiled) | MIT | `LICENSE-numpy-UTF8-DECODER.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): lines 167-186 (the licence comment) of `numpy/_core/src/multiarray/stringdtype/utf8_utils.c` |
| NumPy 2.2.5 bundles: pythoncapi-compat | 0BSD | `LICENSE-numpy-PYTHONCAPI_COMPAT.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/_core/src/common/pythoncapi-compat/COPYING` |
| NumPy 2.2.5 bundles: Highway | Apache-2.0 or BSD-3-Clause | `LICENSE-numpy-HIGHWAY.txt`, `LICENSE-numpy-HIGHWAY-BSD3.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/_core/src/highway/LICENSE`, `numpy/_core/src/highway/LICENSE-BSD3` |
| NumPy 2.2.5's random generators: the distributions, MT19937, PCG64, Philox, SFC64, SplitMix64 | as listed in each file | `LICENSE-numpy-RANDOM-DISTRIBUTIONS.txt`, `LICENSE-numpy-RANDOM-MT19937.txt`, `LICENSE-numpy-RANDOM-PCG64.txt`, `LICENSE-numpy-RANDOM-PHILOX.txt`, `LICENSE-numpy-RANDOM-SFC64.txt`, `LICENSE-numpy-RANDOM-SPLITMIX64.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/random/src/<name>/LICENSE.md` for each |
| NumPy 2.2.5's own in-wheel texts: numpy.random (NCSA / BSD-3-Clause), numpy.ma, and the random C headers' | as listed in each file | `LICENSE-numpy-RANDOM.txt`, `LICENSE-numpy-MA.txt`, `LICENSE-numpy-RANDOM-INCLUDE.txt` | NumPy's 2.2.5 source release (PyPI `numpy-2.2.5.tar.gz`, sha256 `a9c0d994…43c291`): `numpy/random/LICENSE.md`, `numpy/ma/LICENSE` (each the same bytes as the wheel's); the third from the wheel itself (`numpy-2.2.5-cp313-cp313-pyodide_2025_0_wasm32.whl`, sha256 as `media/nb/nb-packages.json` pins it): `numpy/_core/include/numpy/random/LICENSE.txt`, which the source release does not hold (its bytes are libdivide's text, `LICENSE-numpy-LIBDIVIDE.txt`) |
| SciPy 1.14.1 | BSD-3-Clause | `LICENSE-scipy.txt` | the wheel's `scipy-1.14.1.dist-info/LICENSE.txt` (the same bytes as SciPy's `LICENSE.txt` at tag v1.14.1) |
| The code SciPy 1.14.1 bundles, with its licence text in the wheel | uarray: BSD-3-Clause; pocketfft: BSD-3-Clause; ARPACK: BSD-3-Clause; Qhull: the Qhull licence | `LICENSE-scipy-UARRAY.txt`, `LICENSE-scipy-POCKETFFT.txt`, `LICENSE-scipy-ARPACK.txt`, `LICENSE-scipy-QHULL.txt` | the wheel's `scipy/_lib/_uarray/LICENSE`, `scipy/fft/_pocketfft/LICENSE.md`, `scipy/sparse/linalg/_eigen/arpack/COPYING`, `scipy/spatial/qhull_src/COPYING.txt` |
| Every component SciPy 1.14.1 bundles (Cephes, SuperLU, HiGHS, Boost.Math, UNU.RAN, fast_float, ryu and the rest: BSD, MIT and BSL-1.0 licences, each named with its files) | as listed in the file | `LICENSE-scipy-BUNDLED.txt` | SciPy's `LICENSES_bundled.txt` at tag v1.14.1 (the wheel's `.dist-info` carries only the BSD-3-Clause text). Its "For details, see" paths are older than 1.14.1's tree; the texts they point to are the `LICENSE-scipy-*.txt` rows below, each from the file named |
| SciPy 1.14.1 bundles: fast_matrix_market | BSD-2-Clause | `LICENSE-scipy-FAST_MATRIX_MARKET.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/io/_fast_matrix_market/LICENSE.txt` |
| SciPy 1.14.1 bundles: fast_float (in fast_matrix_market) | MIT | `LICENSE-scipy-FAST_FLOAT.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/io/_fast_matrix_market/fast_matrix_market/dependencies/fast_float/LICENSE-MIT` |
| SciPy 1.14.1 bundles: ryu (in fast_matrix_market) | BSL-1.0 | `LICENSE-scipy-RYU.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/io/_fast_matrix_market/fast_matrix_market/dependencies/ryu/LICENSE-Boost` |
| SciPy 1.14.1 bundles: pystreambuf (cctbx) | BSD-3-Clause | `LICENSE-scipy-PYSTREAMBUF.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `lines 1-56 (the licence comment) of scipy/io/_fast_matrix_market/src/pystreambuf.h` |
| SciPy 1.14.1 bundles: decorator | BSD-2-Clause | `LICENSE-scipy-DECORATOR.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `lines 1-28 (the licence comment) of scipy/_lib/decorator.py` |
| SciPy 1.14.1 bundles: ID (interpolative decomposition) | BSD-3-Clause | `LICENSE-scipy-ID_DIST.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `lines 31-75 (the licence) of scipy/linalg/src/id_dist/doc/doc.tex` |
| SciPy 1.14.1 bundles: L-BFGS-B | BSD (as its README states); its Python wrapper MIT | `LICENSE-scipy-LBFGSB.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/optimize/lbfgsb_src/README` |
| SciPy 1.14.1 bundles: SuperLU | BSD-3-Clause | `LICENSE-scipy-SUPERLU.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/sparse/linalg/_dsolve/SuperLU/License.txt` |
| SciPy 1.14.1 bundles: PROPACK | BSD-3-Clause | `LICENSE-scipy-PROPACK.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/sparse/linalg/_propack/PROPACK/license.txt` |
| SciPy 1.14.1 bundles: HiGHS | MIT | `LICENSE-scipy-HIGHS.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/highs/LICENSE` |
| SciPy 1.14.1 bundles: HiGHS's filereaderlp | MIT | `LICENSE-scipy-HIGHS-FILEREADERLP.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/highs/extern/filereaderlp/LICENSE` |
| SciPy 1.14.1 bundles: HiGHS's pdqsort | zlib | `LICENSE-scipy-HIGHS-PDQSORT.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/highs/extern/pdqsort/license.txt` |
| SciPy 1.14.1 bundles: HiGHS's extern code under the Boost licence | BSL-1.0 | `LICENSE-scipy-HIGHS-BOOST.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/highs/extern/LICENCE_1_0.txt` |
| SciPy 1.14.1 bundles: Boost.Math | BSL-1.0 | `LICENSE-scipy-BOOST_MATH.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/boost_math/LICENSE` |
| SciPy 1.14.1 bundles: pocketfft (C++, scipy/_lib/pocketfft) | BSD-3-Clause | `LICENSE-scipy-POCKETFFT_CPP.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/pocketfft/LICENSE.md` |
| SciPy 1.14.1 bundles: pocketfft's header, compiled into `pypocketfft` (its copyright lines beyond LICENSE.md's: Peter Bell; Matteo Frigo and MIT for the odd-sized DCT-IV; Tan Ping Liang) | BSD-3-Clause | `LICENSE-scipy-POCKETFFT_HDRONLY.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): lines 1-40 (the licence comment) of `scipy/_lib/pocketfft/pocketfft_hdronly.h` (review nb6_r3) |
| SciPy 1.14.1 bundles: the ellipsoidal harmonics of Bardhan, Knepley and Padmanabhan (compiled into `scipy/special/_ellip_harm_2`) | BSD-2-Clause | `LICENSE-scipy-ELLIP_HARM.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): lines 1-29 (the licence comment) of `scipy/special/_ellip_harm.pxd`; neither the wheel nor SciPy's LICENSES_bundled.txt carries it (review nb6_r3) |
| SciPy 1.14.1 bundles: COBYQA | BSD-3-Clause | `LICENSE-scipy-COBYQA.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/cobyqa/LICENSE` |
| SciPy 1.14.1 bundles: DIRECT | MIT | `LICENSE-scipy-DIRECT.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/optimize/_direct/COPYING` |
| SciPy 1.14.1 bundles: TNC | MIT | `LICENSE-scipy-TNC.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/optimize/tnc/LICENSE` |
| SciPy 1.14.1 bundles: ndimage (Peter J. Verveer) | BSD-3-Clause | `LICENSE-scipy-NDIMAGE.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/ndimage/LICENSE.txt` |
| SciPy 1.14.1 bundles: BiasedUrn | BSD-3-Clause (permission by Agner Fog) | `LICENSE-scipy-BIASEDURN.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/stats/biasedurn/license.txt` |
| SciPy 1.14.1 bundles: UNU.RAN | BSD-3-Clause (permission by its authors) | `LICENSE-scipy-UNURAN.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/unuran/license.txt` |
| SciPy 1.14.1 bundles: NumPy's logfactorial | BSD-3-Clause | `LICENSE-scipy-LOGFACTORIAL.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `lines 1-34 (the licence comment) of scipy/stats/libnpyrandom/logfactorial.h` |
| SciPy 1.14.1 bundles: array-api-compat | MIT | `LICENSE-scipy-ARRAY_API_COMPAT.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_lib/array_api_compat/LICENSE` |
| SciPy 1.14.1 bundles: Tempita (a build tool; no code in the wheel) | MIT | `LICENSE-scipy-TEMPITA.txt` | SciPy's 1.14.1 source release (PyPI `scipy-1.14.1.tar.gz`, sha256 `5a275584…08417`: the tag v1.14.1 with its submodules at their pinned commits): `scipy/_build_utils/tempita/LICENSE.txt` |
| OpenBLAS 0.3.26 (`libopenblas`, the linear algebra SciPy calls) | BSD-3-Clause | `LICENSE-libopenblas.txt` | OpenBLAS's `LICENSE` at tag v0.3.26 (the archive carries only `libopenblas.so`, no text) |
| Reference LAPACK, built into OpenBLAS 0.3.26 | modified BSD (LAPACK's licence) | `LICENSE-libopenblas-LAPACK.txt` | OpenBLAS's `lapack-netlib/LICENSE` at tag v0.3.26 |
| Matplotlib 3.8.4 | Matplotlib License (PSF-based), and the licences of the fonts and code it bundles | `LICENSE-matplotlib.txt` and `LICENSE-matplotlib-*.txt` (AMSFONTS, BAKOMA, CARLOGO, COLORBREWER, COURIERTEN, JSXTOOLS_RESIZE_OBSERVER, QHULL, QT4_EDITOR, SOLARIZED, STIX, YORICK) | the wheel's `matplotlib-3.8.4.dist-info/licenses/LICENSE/` |
| contourpy 1.3.1 | BSD-3-Clause | `LICENSE-contourpy.txt` | its wheel's `.dist-info/LICENSE` |
| cycler 0.12.1 | BSD-3-Clause | `LICENSE-cycler.txt` | its wheel's `.dist-info/LICENSE` |
| fonttools 4.56.0 | MIT | `LICENSE-fonttools.txt` | its wheel's `.dist-info/LICENSE` |
| kiwisolver 1.4.8 | BSD-3-Clause | `LICENSE-kiwisolver.txt` | its wheel's `.dist-info/licenses/LICENSE` |
| packaging 24.2 | Apache-2.0 or BSD-2-Clause | `LICENSE-packaging.txt`, `LICENSE-packaging-APACHE.txt`, `LICENSE-packaging-BSD.txt` | its wheel's `.dist-info/licenses/` |
| Pillow 11.3.0 | MIT-CMU | `LICENSE-pillow.txt` | its wheel's `.dist-info/licenses/LICENSE` |
| pyparsing 3.2.1 | MIT | `LICENSE-pyparsing.txt` | its wheel's `.dist-info/LICENSE` |
| python-dateutil 2.9.0.post0 | Apache-2.0 and BSD-3-Clause | `LICENSE-python-dateutil.txt` | its wheel's `.dist-info/LICENSE` |
| pytz 2025.2 | MIT | `LICENSE-pytz.txt` | its wheel's `.dist-info/LICENSE.txt` |
| six 1.17.0 | MIT | `LICENSE-six.txt` | its wheel's `.dist-info/LICENSE` |
| OpenCV 4.11.0 in opencv-python 4.11.0.86 (the browser IDE only, BCAM-2): OpenCV itself; opencv-python's packaging | Apache-2.0 (OpenCV); MIT (opencv-python) | `LICENSE-opencv-python.txt`, `LICENSE-opencv-python-3RD-PARTY.txt` | the wheel's `opencv_python-4.11.0.86.dist-info/LICENSE.txt` and `LICENSE-3RD-PARTY.txt` (the same bytes as `cv2/LICENSE.txt` and `cv2/LICENSE-3RD-PARTY.txt`); the second holds OpenCV's Apache-2.0 text and the texts of what opencv-python bundles |
| opencv-python bundles: FFmpeg 4.4.1, statically linked into `cv2/cv2.so` (`Lavc58.134.100`, `Lavf58.76.100`) | LGPL-2.1-or-later | its text in `LICENSE-opencv-python-3RD-PARTY.txt` ("FFmpeg is redistributed within all opencv-python packages"); `LICENSE-opencv-python-FFMPEG-SOURCE.txt`: LGPL 2.1 §6's corresponding source, how to relink, and the written offer (owner, 2026-12-12, OQ 7862 (a); whether this meets §6 is a legal reading for whoever the owner asks) | written by the EVN project from Pyodide's recipes `packages/libffmpeg/meta.yaml` (FFmpeg n4.4.1, sha256 `82b43cc6…a6666`) and `packages/opencv-python/meta.yaml` in pyodide/pyodide-recipes |
| opencv-python bundles (Pyodide's build): libtiff 4.4.0 (the wheel's build information: `TIFF: …/libtiff.a (ver 42 / 4.4.0)`), named in `LICENSE-opencv-python-3RD-PARTY.txt`'s TIFF section; `-LIBTIFF.txt` is the 4.4.0 source's own COPYRIGHT | the libtiff licence (BSD-like) | `LICENSE-opencv-python-LIBTIFF.txt` | libtiff 4.4.0's source release (`download.osgeo.org/libtiff/tiff-4.4.0.tar.gz`): `COPYRIGHT` |
| OpenSSL 1.1.1w (`libopenssl`, for `ssl` and `hashlib`) | OpenSSL License and the original SSLeay License | `LICENSE-libopenssl.txt` | OpenSSL's `LICENSE` at tag `OpenSSL_1_1_1w` (the archive carries none) |
| `sqlite3`, `lzma`, `hashlib`, `ssl`, `pydecimal`, `pydoc-data` (CPython 3.13's own modules, built apart) | PSF License Agreement; the libraries they link: SQLite (public domain) and liblzma (xz: public domain before 5.6, 0BSD from 5.6) | `LICENSE-CPython.txt`, `LICENSE-CPython-incorporated.txt` beside Pyodide's core | as under "Pyodide" above |

## Jolt Physics (the simulator's physics engine)

The simulator's physics engine is Jolt Physics (Copyright 2021 Jorrit Rouwe, MIT; <https://github.com/jrouwe/JoltPhysics>,
commit 6f8bc72f) through its WebAssembly binding JoltPhysics.js 1.1.1 (Copyright 2022 Jorrit Rouwe, MIT;
<https://github.com/jrouwe/JoltPhysics.js/tree/1.1.1>), compiled for EVN with Emscripten 6.0.13 and
`-DCROSS_PLATFORM_DETERMINISTIC=ON` (`tools/sim/jolt/build_jolt.sh` in the firmware repository; one change to the
binding's build, `tools/sim/jolt/glue.patch`, passes that define and `-ffp-contract=off` to its glue). Its two files ship
in `media/jolt/` (`jolt.wasm`, `jolt.glue.js`; in the extension and in the browser IDE), and these licence texts ship
beside them, each copied verbatim from the upstream file named:

| Component in `jolt.wasm` / `jolt.glue.js` | Licence | File beside it | Copied from |
|---|---|---|---|
| Jolt Physics | MIT | `LICENSE-JoltPhysics.txt` | Jolt Physics `LICENSE` at 6f8bc72f |
| JoltPhysics.js (the binding and its glue) | MIT | `LICENSE-JoltPhysics.js.txt` | JoltPhysics.js `LICENSE` at tag 1.1.1 |
| Emscripten's runtime | MIT / University of Illinois NCSA | `LICENSE-Emscripten.txt` | Emscripten 6.0.13 `LICENSE` |
| libc++ (Emscripten's C++ library) | Apache License 2.0 with LLVM Exceptions | `LICENSE-libcxx.txt` | Emscripten 6.0.13 `system/lib/libcxx/LICENSE.TXT` |
| compiler-rt (Emscripten's runtime builtins) | Apache License 2.0 with LLVM Exceptions | `LICENSE-compiler-rt.txt` | Emscripten 6.0.13 `system/lib/compiler-rt/LICENSE.TXT` |
| musl libc (Emscripten's C library) | MIT | `COPYRIGHT-musl.txt` | Emscripten 6.0.13 `system/lib/libc/musl/COPYRIGHT` |

## musl's maths functions (the simulator's controller, pose and compass modules)

The simulator's `evn.ADRC` and `evn.PID` run the firmware's own controller code compiled to WebAssembly
(`src/sim/engine/ctrlWasm.ts`, built by `tools/simwasm/ctrl/build.py` in the firmware repository;
`docs/curriculum/SIMAPI_DESIGN.md` SA-1, SA-2). The module
links musl 1.2.5's single-precision `expf` and its table (`src/math/expf.c`, `exp2f_data.c`, `__math_oflowf.c`,
`__math_uflowf.c`, `__math_xflowf.c`; Copyright (c) 2017-2018, Arm Limited; MIT), vendored unchanged in
`tools/simwasm/libm/musl/` (its `README.md` names the release and its hash). The module ships inside the simulator's
script, in the extension and in the browser IDE, which also ship Pyodide's files; musl's licence text ships beside
those as `media/pyodide/COPYRIGHT-musl.txt` (the same file as `licenses/COPYRIGHT-musl.txt`, musl's `COPYRIGHT`).

The pose module (`src/sim/engine/poseWasm.ts`) links musl's `sinf`, `cosf`, `scalbn` and `fmaxf` with their kernels, and
the compass module (`src/sim/engine/compassWasm.ts`) its `atan2f`, `atanf`, `fmodf` and `powf` with their tables, vendored
unchanged in `tools/simwasm/libm/musl_trig/` and `tools/simwasm/libm/musl_atan/`, under the same licence. Their sine,
cosine and arctangent files are "Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved.", with the permission
reproduced for newlib above; `powf` is Copyright (c) 2017-2018, Arm Limited; MIT.

## MicroPython's compiler, as WebAssembly (the settings under `evn.run`)

`src/mpyc/mpycWasm.ts` is the compiler of MicroPython v1.26.1 (its `py/` folder; MIT, Copyright (c) 2013-2025 Damien P. George
and others, the licence under "MicroPython" above) with EVN's changes (`micropython/patches/py-*.patch` in the firmware
repository), built to WebAssembly by `tools/mpyc/build.py`. It links parts of wasi-sdk 34's C library: musl's string,
number and maths functions (MIT; `COPYRIGHT-musl.txt`, as above), dlmalloc (Doug Lea; public domain, CC0), and LLVM's
runtime (Apache License 2.0 with LLVM Exceptions; `LICENSE-compiler-rt.txt` in `media/jolt/`). It ships in the
extension and in the browser IDE.

## pdf.js (the simulator's renderer of a WRO mat)

The simulator renders the WRO mat a user loads (their own copy of WRO's printing file; "WRO RoboMission geometry"
below) with pdf.js 6.4.299 (the npm package `pdfjs-dist`, <https://github.com/mozilla/pdf.js/tree/v6.4.299>), Copyright
2024 Mozilla Foundation, licensed under the Apache License, Version 2.0. Its two files ship minified by esbuild, their code otherwise unchanged, as
`dist/sim/pdf.js` (the library) and `dist/sim/pdf.worker.js` (its worker), each headed by a line naming pdf.js and its
licence, with the licence's text beside them in `dist/sim/LICENSE-pdfjs.txt` (copied from the package's `LICENSE`).
pdf.js ships no NOTICE file. None of pdf.js's CMaps, standard fonts, ICC profiles or WebAssembly decoders is shipped
or used.

## The documentation site's libraries

The EVN site (evn.coresg.tech) serves these itself, from `assets/lib/`; the extension does not carry them. Each file is
the npm package's own, unchanged, and each folder holds the package's licence:

- **marked** 12.0.2 (<https://github.com/markedjs/marked>), Copyright (c) 2018+ MarkedJS and (c) 2011-2018 Christopher
  Jeffrey: MIT, `marked-12.0.2/LICENSE.md`, which also carries the notice of John Gruber's Markdown.
- **DOMPurify** 3.1.6 (<https://github.com/cure53/DOMPurify>), (c) Cure53 and other contributors: Apache License 2.0 or
  Mozilla Public License 2.0, `dompurify-3.1.6/LICENSE`.
- **highlight.js** 11.9.0 (the npm package `@highlightjs/cdn-assets`, <https://github.com/highlightjs/highlight.js>),
  Copyright (c) 2006 Ivan Sagalaev: BSD 3-Clause, `highlightjs-11.9.0/LICENSE`.
- **three.js** r163 (the npm package `three` 0.163.0, <https://github.com/mrdoob/three.js>), Copyright 2010-2024 three.js
  authors: MIT, `three-0.163.0/LICENSE`. Its `jsm/libs/meshopt_decoder.module.js` is part of meshoptimizer 0.18
  (<https://github.com/zeux/meshoptimizer>), Copyright (C) 2016-2022 Arseny Kapoulkine, under the MIT License too.

## OpenCV's ArUco dictionary (the simulator's printed tags)

The simulator draws ArUco tags (a course's `prints`) from the dictionary `DICT_4X4_50`
of OpenCV 4.10.0 (<https://github.com/opencv/opencv/tree/4.10.0>), licensed under the Apache License, Version 2.0, so a
tag the simulator draws is the one `cv2.aruco` detects. The 50 markers' bytes, as OpenCV stores them, ship as
`media/sim/aruco_4x4_50.js` (in the extension and in the browser IDE), written by `scripts/aruco_dict.py` from the
pinned release (`opencv-python-headless` 4.10.0.84) and otherwise unchanged; no OpenCV code ships. The licence's text
ships beside it in `media/sim/LICENSE-OpenCV.txt`, after OpenCV's `COPYRIGHT` lines, each copied verbatim from OpenCV
4.10.0's `LICENSE` and `COPYRIGHT`. OpenCV 4.10.0 ships no NOTICE file. The simulator also draws AprilTag prints (a
course's `apriltag-36h11:<id>` pattern) from OpenCV 4.10.0's `DICT_APRILTAG_36h11`: its first 50 markers' bytes ship as
`media/sim/apriltag_36h11.js`, written by the same script from the same release (OpenCV's
`modules/objdetect/src/aruco/apriltag/predefined_dictionaries_apriltag.hpp`, under the same licence) and otherwise
unchanged.

## RCJ Rescue CMS tile images and the 2026 official fields (the simulator's RCJ courses)

`assets/rcj/tiles/` holds the line-tile images of the RoboCup Junior Rescue CMS
(<https://github.com/robocup-junior/rcj-rescue-cms>, `public/images/tiles`, MIT License, Copyright (c) 2016 Fredrik
Lofgren; the licence text is in `assets/rcj/tiles/NOTICE.md`). `assets/rcj/fields-2026/` holds the eight 2026
official Rescue Line fields the RCJ Rescue Committee publishes
(<https://rescue.rcj.cloud/events/2026/RoboCup2026/line/practice>), bundled with the EVN owner's permission
(`assets/rcj/fields-2026/NOTICE.md`). `assets/rcj/tiles.json` is EVN's tracing of the tile images.

## LDraw parts (the simulator's wheels and drive motors)

`media/sim/models/wheel_32020.js` and `media/sim/models/motor_99455.js`, `motor_95658.js` and `motor_53787.js`, the wheel
and the EV3 Medium, EV3 Large and NXT drive motors the simulator's 3D view draws, are converted from parts of the LDraw
parts library (<https://www.ldraw.org>): 32020c01 (Wheel Rim 18 x 37 with 6 Pegholes and Long Axle Bush with Rubber
Black Tyre 20/ 64 x 37 S, with its sub-parts 32019 (the tyre) and 32020 (the rim)), 99455 (Electric Mindstorms EV3
Medium Motor), 95658 (Electric Mindstorms EV3 Large Motor) and 53787 (Electric Mindstorms NXT Motor), and the primitives
they use. Licence: Creative Commons Attribution 4.0 International (CC BY 4.0,
<https://creativecommons.org/licenses/by/4.0/>). Five of the 223 library files (`parts/53787.dat`, `54714.dat`, `54715.dat`
and `54716.dat`, in the NXT motor, and `54725.dat`, in the NXT and EV3 Large motors) say instead "Licensed under CC BY 2.0
and CC BY 4.0": by the library's `CAreadme.txt`, a change their `!HISTORY` lines date before 2023-03-05 is under CC BY 2.0
(<https://creativecommons.org/licenses/by/2.0/>) and a later one under CC BY 4.0. Authors and contributors, as the files'
`Author` and `!HISTORY` lines name them (`[name]` an LDraw.org user, `{name}` a name given in full):

- Alex Taylor [anathema]
- Chris Dee [cwdee]
- Donald Sutter [technog]
- Franklin W. Cain [fwcain]
- Gerald Lasser [GeraldLasser]
- J.C. Tchang [tchang]
- James Jessiman
- Kevin Clague [kclague]
- Magnus Forsberg [MagFors]
- Marc Klein [marckl]
- Mark Kennedy [mkennedy]
- Massimo Maso [Sirio]
- Max Martin Richter [MMR1988]
- Max Murtazin [SwampKryakwa]
- Michael Heidemann [mikeheide]
- Niels Karsdorp [nielsk]
- Orion Pobursky [OrionP]
- Paul Easter [pneaster]
- Philippe Hurbain [Philo]
- Santeri Piippo [arezey]
- Steffen [Steffen]
- Steve Bliss [sbliss]
- Tim Gould [timgould]
- Tore Eriksson [Tore_Eriksson]
- Willy Tschager [Holly-Wood]
- [BrickCaster]
- [PTadmin]
- [WilliamH]
- [bbroich]
- [benedettelli]
- [guyvivan]
- [hafhead]
- [kuramapika1]
- {LEGO MINDSTORMS Team}

The three motors are also in the site's 3D model `site/assets/3d/scene_motors.glb`, and so in the documentation's pictures
`docs/images/parts-what-you-need.jpg` and `docs/images/ports-motors.jpg`, which are rendered from it.

Changed by EVN: the parts' triangles are joined, reduced in number (COLLAPSE decimation) and recoloured to flat
colours (from the library's `LDConfig.ldr`: the rim Light Bluish Grey, the tyre Rubber Black, the motors as the parts and
the EV3 motors' white / the NXT's grey), and each model is turned and placed for the simulator's robot, the wheel scaled
to the configured wheel. These models are under the licences above (CC BY 4.0, and for those five files CC BY 2.0 as
well), not under this extension's MIT licence. LEGO and Mindstorms are
trademarks of the LEGO Group, which does not sponsor, authorise or endorse this project.

## WRO RoboMission geometry (the simulator's WRO course)

`assets/wro/junior-2026.json` is EVN's own measurement of the World Robot Olympiad 2026 RoboMission Junior game mat
("Heritage Heroes"): the sizes and places of its scoring areas, start marks, roads and black lines, and the fill
colours they are printed in, traced by `tools/wro/trace_mat.py` (in the EVN ALPHA repository) from WRO's printing file
and the RoboMission Junior Game Rules 2026, with short attributed quotes of those rules. It holds numbers only: no
image, artwork or page of WRO's. The mat itself is never shipped with the extension: the simulator draws a plain
schematic from these numbers, and WRO's artwork appears only from a printing file the user downloads from
<https://wro-association.org> and loads themself. World Robot
Olympiad, WRO and RoboMission are names and trademarks of the World Robot Olympiad Association; EVN is not affiliated
with, endorsed by or sponsored by it, and neither is the simulator. WRO's mat and rules are WRO's: the user loads their
own copy of the mat, which the extension keeps in its own storage on the user's computer (never uploaded, never in a
run record) until they forget it.

`assets/wro/elementary-2026.json` and `assets/wro/senior-2026.json` are EVN's own measurements, made the same way, of
the World Robot Olympiad 2026 RoboMission Elementary game mat ("Robot Rockstars") and Senior game mat ("Mosaic
Masters"): traced by `tools/wro/trace_mat.py` from WRO's Elementary and Senior printing files and the RoboMission
Elementary, Senior and General Rules 2026, with short attributed quotes of those rules. They hold numbers only: no
image, artwork or page of WRO's. What is said above of WRO's names and trademarks, of EVN's non-affiliation and of the
user's own copy of a mat applies to them too. The extension keeps one copy per WRO mat, the user's own, each under its
mat's name in its storage, and refuses one category's printing file on another category's table. The Elementary game
package (`assets/games/wro-2026-elementary/game.json`) and its objects' interface file
(`assets/wro/models/elementary-2026/interface.json`) are EVN's own, written from the Elementary rules: numbers and short
attributed quotes, no image of WRO's.

`assets/wro/models/senior-2026/frame.json` is EVN's own measurement of the World Robot Olympiad 2026 RoboMission
Senior mosaic frame: convex pieces, sections, openings and a drawing mesh that `tools/wro/bake_frame.py` (in the EVN
ALPHA repository) computes from the sections of WRO's 3D file of the frame (`Template without logo.stl`, WRO's Senior
2026 materials), with its sha256. It holds numbers only: the geometry measured, no triangle of WRO's file, which is
never shipped with the extension or kept in the repository. What is said above of WRO's names and trademarks and of
EVN's non-affiliation applies to it too.
