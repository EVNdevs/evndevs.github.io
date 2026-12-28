/* The Simulator panel's challenge card and its one live region (docs/CHK_DESIGN.md §6 "CHK owns the card code and the one live
 * region", §11 CHK5a): the code of #chCard, moved out of media/sim/sim.js so that jsdom loads this very file
 * (scripts/test_challenge.js "card"), and `say(line)`, the one way a card's line reaches a screen reader.
 *
 * - The region is one <div class="sr" role="status" aria-live="polite"> outside every card, visually hidden (sim.css .sr)
 *   but never `hidden`, so a closed card does not silence it. Its id stays TRAIL's `trSay`: TRAIL's own `say()` in
 *   sim.js (the tools' keyboard words, written at once) writes the same element, so the panel has one region.
 * - say(line) clears the region now and writes the line on the next frame: a line said twice is announced twice (the
 *   same text written over itself is no change a screen reader hears). A later say() before that frame wins; a write
 *   made between the clear and the frame (TRAIL's, at once) is newer, so the frame leaves it.
 * - The card: its title, progress, the level's line (CHK7), a row per run (with, under a run that ended in an error, the error's last line as text
 *   across the table: TRAIL S5, A11Y_DESIGN W6), the summary line, Save submission (student runs only, enabled by the
 *   summary), Practice (after a student's or a practice's runs: challengeHost.ts rehearse(), P8e1) and Close. Card text is set with textContent only (a program's error is the learner's text).
 * - On a level whose points are the scoring shape's three parts (50 the job, up to 40 how well, 10 the bonus;
 *   src/sim/course/scoreParts.ts, #400 rec 5), under each run's rows the run's parts as a bar of three boxes (a picture,
 *   aria-hidden) and as one line of text ("The job 50 of 50 + how well 31.3 of 40 + the bonus 10 of 10 = 91.3 points").
 * - On a Maze mapper level (kernel.maze), under the table, a map view per run on request (COURSE_CONTENT_DESIGN.md §3.3, CC-4):
 *   a <details> whose summary is the view's line ("Map view, run 3: 2 wrong places"), the run's true maze as G8.3.3's `+--+`
 *   text with each wrong place `x`, and the wrong places in words. The text is the report's (src/sim/course/mazeView.ts,
 *   posted by challengeHost.ts with the summary as `maps`), set here with textContent only.
 *
 * No vscode API and no state of sim.js's: the page hands in `el`, `post` (vscode.postMessage) and `tryAt` (a run's Try).
 * CC-4 and CC-8 write through this file.
 *
 * The check card (#ckCard, CheckCard; CHK_DESIGN.md §6, CHK5b): a lesson check's states, every line from the extension host
 * (src/sim/checkHost.ts), which alone judges:
 *   open        the check's title; with `predict` its label, a box and Run check (the box's words never leave the page:
 *               Run check posts { present, number } alone, §7). The box keeps its text across presses (Run check again) and
 *               only Close empties it (CHK6, §7.1); a box not edited since the last press posts present false, so it records
 *               nothing and gets no PREDICTED line (a prediction comes before the run it predicts). parseBox reads it;
 *   running     "Part 1 of 2…" (one part: "Running…");
 *   verdict     verdictShown()'s lines: the overall line, or on a FAIL of several clauses the first FAIL line and the hint, how many
 *               passed, the other lines; PREDICTED; Run check again, Close;
 *               on a FAIL with a `show`, the run it speaks of as a picture with its places in words (docs/design/CHECK_REPLAY.md
 *               §7; the page hands the runs' tapes in with keep(), no host sees them);
 *   could not run   the reason in words (or "not in your version"), never a FAIL.
 * The overall line (on a FAIL of several parts with the failing clause's part: verdictSaid), a could-not-run line and "not in
 * your version" go through say(); the challenge card's say() is the same
 * region, so the panel has one. Focus moves into the card as it opens, so Tab from there reaches its buttons.
 */
(function (root) {
    'use strict';

    /** OQ 3008 (b) (owner, 2026-12-02): the score as the card shows it, to 0.1 - the pass is the host's, on the unrounded
     *  mean (engine/challenges.ts passes); a level that rounds its own score already shows 0.1, so only an unrounded one
     *  (G6.4's) changes. Not a number: as given */
    /** OQ 3003 (b): the sentence a practice line takes while Save submission still seals the student's runs */
    /** (#430 C7: the practice line ends without a full stop, so the sentence brings it; the runs stand in the table under the line) */
    function sealsText(score) { return `. Save submission still seals the challenge runs in the table below (score ${score}), not this practice.`; }

    function shownScore(x) { return typeof x === 'number' && Number.isFinite(x) ? Math.round(x * 10) / 10 : x; }
    /** #431 fix 5: a challenge level's goal in one line, where the learner plays - its par in seconds (the cfg's
     *  `parS`: only where the level's score reads par as a time, challengeHost.ts parSeconds; review next431_r1 B1), or its
     *  score to beat (the cfg's `beat`: a level that is not about time, #432 finding 2, levelPars.ts), and the
     *  learner's kept best score (a passing set's: owner, 2026-12-20 "Passed only"); '' when the level has neither */
    function goalText(par, best, beat) {
        const parts = [];
        if (typeof par === 'number' && Number.isFinite(par)) { parts.push(`par ${shownScore(par)} s`); }
        if (!parts.length && typeof beat === 'number' && Number.isFinite(beat)) {
            // beaten: a goal already met is not asked for again (review par443_r1 S3)
            const met = best && typeof best.score === 'number' && Number(shownScore(best.score)) > beat;
            parts.push(`score to beat ${shownScore(beat)}${met ? ', beaten' : ''}`);
        }
        if (best && typeof best.score === 'number' && Number.isFinite(best.score)) { parts.push(`your best score ${shownScore(best.score)}`); }
        return parts.join(' · ');
    }

    /** the run's end, in the card's words */
    const ENDS = { goal: 'goal', time: 'out of time', ended: 'stopped short', error: 'error', still: 'stood still', touch: 'touched', visits: 'every target visited', fall: 'fell', stop: 'stopped in the box', reach: 'within reach', window: 'the window closed', lane: 'the lane judge', line: 'the line judge', tiles: 'the tile judge', cover: 'covered the count', route: 'end of the route', offRoad: 'off the road', rcj: 'the referee\'s end' };

    /** a body-rig level's run that stood to its limit (kernel.balance with no stop - its keys `fell` false and `tUp`, no
     *  `boxStop` - ended `time`): on such a level the limit is the task done, not a miss (COURSE_FORMAT_DESIGN.md §30.9, OQ 1824
     *  (b)). Its words "stood 30 s" (the limit it stood) and its row "ok"; src/sim/challengeReport.ts endWord() says the same
     *  (test_challenge.js balanceKernel K10 ties the two) */
    function stood(r) { return r.end === 'time' && !!r.m && r.m.fell === false && typeof r.m.tUp === 'number' && !('boxStop' in r.m); }

    /** a run's end in the card's words: a stood limit's own (stood()), else ENDS', an unknown end as itself. `noGoal`: the level is judged when
     *  the program ends (its goal null), so an ended program fell short of nothing (walk21 C3). A run that stood still in the goal is
     *  at the goal (#430 A5) */
    function endWord(r, noGoal) { return stood(r) ? `stood ${r.m.tUp} s` : r.end === 'ended' && (noGoal || r.reached) ? 'program ended' : r.end === 'still' && r.reached ? ENDS.goal : (ENDS[r.end] || r.end); }

    /** a run's start in words (#410 finding 4, lane sim15-1222p), from the first run's start `first`: how far ahead or back, left
     *  or right as the robot faces there, and how far it is turned; "on the start" within half a mm and 0.05 degrees. With no
     *  first start, or more than 300 mm from it (a level that draws its start anywhere), where it is. The numbers stay in the
     *  cell's title */
    function startWords(s, first) {
        const heading = (d) => (((d % 360) + 540) % 360) - 180;
        const f = first || s, dx = s.x - f.x, dy = s.y - f.y, a = (f.heading * Math.PI) / 180;
        if (!first || Math.hypot(dx, dy) > 300) { return `x ${Math.round(s.x)} mm, y ${Math.round(s.y)} mm, facing ${Math.round(s.heading) % 360}°`; }
        const ahead = Math.round(dx * Math.cos(a) + dy * Math.sin(a)), left = Math.round(dy * Math.cos(a) - dx * Math.sin(a)), turn = Math.round(heading(s.heading - f.heading) * 10) / 10;
        const parts = [];
        if (ahead) { parts.push(`${Math.abs(ahead)} mm ${ahead > 0 ? 'ahead' : 'back'}`); }
        if (left) { parts.push(`${Math.abs(left)} mm ${left > 0 ? 'left' : 'right'}`); }
        if (turn) { parts.push(`turned ${Math.abs(turn)}° ${turn > 0 ? 'left' : 'right'}`); }
        return parts.join(', ') || 'on the start';
    }

    /** what came first in a run that missed, as one sentence (#410 finding 4; the worker's `why`, src/sim/course/runWhy.ts): the
     *  first touch, then what ended it. '' when there is nothing to add to the Result column */
    function whyText(r, why, noGoal) {
        if (!why || typeof why !== 'object') { return ''; }
        const t = why.touch, parts = [];
        if (t && Number.isFinite(t.t)) { parts.push(`it touched ${t.what === 'wall' ? 'a wall' : t.what === 'block' ? 'a block' : typeof t.what === 'string' && t.what ? t.what : 'something'} ${t.t} s in`); }
        if (r.end === 'time') { parts.push(Number.isFinite(why.still) ? `it stood still from ${why.still} s until the time ran out at ${r.time} s` : `it was still moving when the time ran out at ${r.time} s`); }
        else if (r.end === 'ended') { parts.push(`the program ended at ${r.time} s, before the goal`); }
        else if (r.end === 'error') { parts.push(`the program stopped on an error at ${r.time} s`); }
        else if (r.end === 'still' && !noGoal) { parts.push(`it stood still at ${r.time} s, not wholly inside the goal`); }
        return parts.length ? `What happened: ${parts.join(', then ')}.` : '';
    }

    /** a DriveBase on a port with no wheel (walk21 C1; the worker's `noWheel`, src/sim/engine/runtime.ts), in a learner's words */
    function noWheelText(n) {
        if (!n || !Array.isArray(n.ports) || !n.ports.length || !Array.isArray(n.wheels)) { return ''; }
        const p = [...new Set(n.ports)];
        return `Motor port${p.length > 1 ? 's' : ''} ${p.join(' and ')} ${p.length > 1 ? 'have no wheels' : 'has no wheel'} on this robot: its wheels are on ports ${n.wheels.join(' and ')}. Check the ports in your program.`;
    }

    /** a run's ball ends (RunResult.balls) as one line, the text src/sim/course/pickPlace.ts ballEndsText() makes (test_challenge.js
     *  pickPlaceGaps C-4 ties the two); '' when the run has none or an entry is not one */
    function ballLine(balls) {
        if (!Array.isArray(balls) || !balls.length) { return ''; }
        const ok = (e) => !!e && typeof e.name === 'string' && typeof e.drop === 'boolean' && [0, 5, 10].includes(e.band)
            && (e.spot === null || (typeof e.spot === 'string' && typeof e.d === 'number' && Number.isFinite(e.d)));
        if (!balls.every(ok)) { return ''; }
        return balls.map((e) => `${e.name} ${e.spot !== null ? `on ${e.spot}, ${e.d.toFixed(1)} mm: +${e.band}` : 'on no spot: +0'}${e.drop ? ', dropped (-5)' : ''}`).join(' · ');
    }

    /** #400 rec 5: the scoring shape's three parts, their sizes and names (src/sim/course/scoreParts.ts SHAPE; the micro-lesson
     *  ENG.REL.points-add-up teaches the same names) */
    const PARTS = [[50, 'the job'], [40, 'how well'], [10, 'the bonus']];

    /** a run's parts as the host sends them: three numbers, each from 0 to its size */
    function partsOk(p) {
        return Array.isArray(p) && p.length === PARTS.length && p.every((v, i) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= PARTS[i][0]);
    }

    /** a run's parts as one line: "The job 50 of 50 + how well 31.3 of 40 + the bonus 10 of 10 = 91.3 points" (the sum to 0.1, as
     *  the Points column shows it) */
    function partsText(p) {
        const sum = Math.round(p.reduce((s, v) => s + v, 0) * 10) / 10;
        const said = PARTS.map(([of, name], i) => `${name} ${p[i]} of ${of}`).join(' + ');
        return `${said.charAt(0).toUpperCase()}${said.slice(1)} = ${sum} points`;
    }

    /** the page's one live region: made once per document, found again after */
    function region(doc, el) {
        return doc.getElementById('trSay') || el('div', { class: 'sr', id: 'trSay', role: 'status', 'aria-live': 'polite' });
    }

    /** say(line) on `doc`'s region: cleared now, written on the next frame (`raf`, the page's requestAnimationFrame) */
    function sayer(doc, raf) {
        let pending = null;
        return function say(line) {
            const r = doc.getElementById('trSay');
            if (!r) { return; }
            r.textContent = '';
            const text = String(line);
            const mine = pending = { text };
            raf(() => {
                if (pending !== mine) { return; }
                pending = null;
                // something written since the clear (TRAIL's say, at once) is newer than this line
                if (r.textContent === '') { r.textContent = text; }
            });
        };
    }

    /** game432: the card's best line (challenge-best: `score` this set's, `best` and `was` the learner's best set after and
     *  before it, each { score, n }) */
    function bestText(m) {
        const runs = (n) => `${n} run${n === 1 ? '' : 's'}`;
        if (!m.was) { return `Your best on this level: ${shownScore(m.best.score)} over ${runs(m.best.n)}, your first full set. Beat it next time.`; }
        // as shown (review game432_r1 N1): a set that rounds to the old best is not called a new one
        if (Number(shownScore(m.score)) > Number(shownScore(m.was.score))) { return `A new best: ${shownScore(m.score)} over ${runs(m.n)}. Your best was ${shownScore(m.was.score)}.`; }
        return `Your best on this level: ${shownScore(m.best.score)} over ${runs(m.best.n)}. This set: ${shownScore(m.score)}.`;
    }

    class ChallengeCard {
        /** `doc` the page's document, `el` its element maker (sim.js el), `post` vscode.postMessage, `tryAt(start)` a run's Try
         *  button (the robot put at that run's start), `raf` the page's requestAnimationFrame */
        constructor({ doc, el, post, tryAt, raf }) {
            this.doc = doc; this.el = el; this.post = post; this.tryAt = tryAt;
            this.purpose = '';
            /** COURSE_FORMAT_DESIGN.md §16.4.7: the job whose summary the card shows (0: none), and what that summary would
             *  have turned on had no comparison been pending */
            this.jobId = 0;
            this.held = null;
            // OQ 3003 (b): the shown score of the student's runs Save submission can seal, null with none (open() clears it)
            this.sealable = null;
            // review r2 S7: a practice line shown while a pending comparison held Save off (compare() names the runs when Save goes on)
            this.heldPractice = null;
            this.say = sayer(doc, raf || ((cb) => root.requestAnimationFrame(cb)));
        }

        $(id) { return this.doc.getElementById(id); }

        /** the card's element, hidden until a job opens it */
        element() {
            const el = this.el;
            return el('div', { class: 'card ref chal', id: 'chCard', hidden: '' },
                el('div', { class: 'row' }, el('b', { id: 'chTitle' }), el('span', { class: 'v', id: 'chProg' })),
                // #431 fix 5: the level's par and the learner's best, on the card of a job on the level shown
                el('div', { class: 'row', id: 'chGoalRow', hidden: '' }),
                el('div', { class: 'row', id: 'chLine', hidden: '' }),
                el('table', { class: 'chtab' }, el('thead', {}, el('tr', {}, ...['Run', 'Start', 'Result', 'Time', 'Touches', 'Points', ''].map((h) => el('th', {}, h)))), el('tbody', { id: 'chRows' })),
                el('div', { id: 'chMaps', hidden: '' }),
                el('div', { class: 'row', id: 'chSum' }),
                // record421-1223p (walk20 C22): a set that scored 0: the level's own words, which no other part of the panel showed but a title
                el('details', { class: 'chwhy', id: 'chWhy', hidden: '' }, el('summary', {}, 'Score 0: what this level asks'), el('p', { id: 'chWhyText' })),
                // game432 (#432 rec 1): the learner's best kept run set on this level, beside this set's (the host's challenge-best)
                el('div', { class: 'row', id: 'chBest', hidden: '' }),
                // TR-1s batch trails (BATCH_TRAILS D4): the host's fan line, as text
                el('div', { class: 'row', id: 'chRank', hidden: '' }),
                el('div', { class: 'row', id: 'chFan', hidden: '' }),
                el('div', { class: 'row', id: 'chCmp', hidden: '' }),
                // #422.3 (OWN_TRACKS.md): a learner's own track: the par its five runs made, or why they made none
                el('div', { class: 'row', id: 'chTrack', hidden: '' },
                    el('span', { id: 'chTrackWords' }),
                    el('button', { class: 'btn', id: 'chPar', type: 'button', hidden: '', title: 'Write your track to a file with this par: the middle time of your five runs', onclick: () => this.post({ type: 'challenge-par', id: this.jobId }) }, 'Keep as par…')),
                el('div', { class: 'row' },
                    el('button', { class: 'btn primary', id: 'chSave', type: 'button', disabled: '', title: 'Seal these runs, your program and your robot for your teacher (and EVN), as a .evnsub file to hand in', onclick: () => this.post({ type: 'challenge-save' }) }, 'Save submission…'),
                    el('button', { class: 'btn', id: 'chPractice', type: 'button', disabled: '', title: 'Run your program again from the same starts, for practice: a practice run is never sealed or recorded', onclick: () => this.post({ type: 'challenge-practice' }) }, 'Practice'),
                    readButton(this.doc, el, 'chCard', (line) => this.say(line)),
                    el('button', { class: 'btn', type: 'button', onclick: () => { stopReading(this.doc, 'chCard'); this.$('chCard').hidden = true; } }, 'Close')));
        }

        /** the header's Runs box for the level the panel shows (`level`: simPanel.ts challengeCfg's entry, or none): a level
         *  that fixes its runs sets the box to N and disables it; another gives the box back the learner's own number */
        header(level) {
            const box = this.$('chRuns');
            if (!box) { return; }
            // the reason in words a screen reader reaches: the box's aria-describedby (sim.js), as the title is out of reach
            const why = this.$('chRunsWhy');
            const fixed = level && Number.isInteger(level.fixed) ? level.fixed : null;
            if (fixed !== null) {
                if (!box.disabled) { box.dataset.chosen = box.value; }
                box.value = String(fixed);
                box.disabled = true;
                box.title = `This level always runs ${fixed} times`;
                if (why) { why.textContent = box.title; }
            } else if (box.disabled) {
                box.disabled = false;
                if (box.dataset.chosen !== undefined) { box.value = box.dataset.chosen; delete box.dataset.chosen; }
                box.removeAttribute('title');
                if (why) { why.textContent = ''; }
            }
        }

        /** #431 fix 5: the level the panel shows (sim.js challengeHeader; null: none) - its par now, its best asked of the host.
         *  True when the level changed (the page then asks the host for its best) */
        goal(level) {
            const id = level ? level.id : null;
            const changed = id !== (this.goalLevel ?? null);
            if (changed) { this.goalLevel = id; this.goalPar = level && typeof level.parS === 'number' ? level.parS : null; this.goalBeat = level && typeof level.beat === 'number' ? level.beat : null; this.goalBest = null; this.beaten = false; }
            this.goalShow();
            return changed;
        }

        /** the host's `challenge-best`, one message of two parts (lanes next431 and game432, joined at int13): a message that
         *  names a job's card `id` is a kept run set's note for that card (game432: setBest); one that names a `level` is that
         *  level's kept best (next431: levelBest). True when shown */
        best(m) {
            return !!m && m.id !== undefined ? this.setBest(m) : this.levelBest(m);
        }

        /** #431 fix 5: `challenge-best` {level, best, beaten} - the level's kept best; `beaten` (a pass just raised it) marks the
         *  card and says it once. False for another level's answer (the shown level changed meanwhile) */
        levelBest(m) {
            if (!m || m.level !== this.goalLevel) { return false; }
            this.goalBest = m.best && typeof m.best.score === 'number' ? m.best : null;
            this.beaten = !!m.beaten && !!this.goalBest;
            this.goalShow();
            if (this.beaten) { this.say(`New best score: ${shownScore(this.goalBest.score)}`); }
            return true;
        }

        /** #431 fix 5: the open job's level (sim.js, after open): its goal row shown when it is the level the panel shows */
        jobOn(level) {
            this.jobLevel = level ?? null;
            this.goalShow();
        }

        /** the goal line in the challenge box (#chGoal, the page's) and on the card (#chGoalRow) while its job is the level's */
        goalShow() {
            const text = goalText(this.goalPar, this.goalBest, this.goalBeat) + (this.beaten ? ' · new best!' : '');
            const box = this.$('chGoal');
            if (box) { box.textContent = text; box.hidden = !text; }
            const row = this.$('chGoalRow');
            if (row) { const on = !!text && !!this.jobLevel && this.jobLevel === this.goalLevel; row.textContent = on ? text : ''; row.hidden = !on; }
        }

        /** rest462-1223p (walk20 C21): the button in the card's place while another course is on the floor (at()) */
        backElement() {
            return this.el('div', { class: 'card', id: 'chBack', hidden: '' }, this.el('button', { class: 'btn', id: 'chBackBtn', type: 'button', onclick: () => { this.back(); this.focusBack(); } }, ''));
        }

        /** the course on the floor (sim.js challengeHeader; a drawn course's `#f2` is the same course). The results of another course do
         *  not stay over this one: the card goes, and a button with its name brings it back, as its runs may still be saved. It is back
         *  by itself with its course. `busy` (a job runs): the card stays, it is that job's */
        at(course, busy) {
            this.course = String(course).split('#')[0];
            // its floor when it began, or its level's own (a verify runs its level whatever floor is shown)
            // or one where the learner brought it back: a Plot of its run ends there and asks again
            const own = this.openOn === this.course || this.shownOn === this.course || (!!this.jobLevel && this.course === `challenge:${this.jobLevel}`);
            const c = this.$('chCard'), b = this.$('chBack');
            if (!c || !b) { return; }
            if (!b.hidden && own) { this.back(); return; }
            if (c.hidden || busy || own) { return; }
            stopReading(this.doc, 'chCard');
            c.hidden = true;
            this.$('chBackBtn').textContent = `Show the results: ${this.$('chTitle').textContent}`;
            b.hidden = false;
        }

        back() { this.shownOn = this.course; this.$('chBack').hidden = true; this.$('chCard').hidden = false; }

        /** the button pressed is gone: the keyboard's focus goes to the card it opened */
        focusBack() { const c = this.$('chCard'); c.tabIndex = -1; c.focus(); }

        /** the live region's element, for the page to place outside every card */
        region() { return region(this.doc, this.el); }

        /** a job begins: the card shown, emptied, titled; `purpose` the host's (student, verify, retest) */
        open({ title, runs, purpose, tiles, rounds, noGoal }) {
            stopReading(this.doc, 'chCard');
            this.purpose = purpose;
            // #431 fix 5: a new job's card: no level until the page names it (jobOn), no mark
            this.jobLevel = null;
            this.beaten = false;
            this.goalShow();
            // a tile level (course/tiles.ts; the host's level list says so): its run 1 is drawn like the others (challenges.ts
            // startPoses), and a run is at the goal by its `goal` word, as the level has no goal box (`reached` is never set)
            this.tiles = !!tiles;
            this.noGoal = !!noGoal;
            this.firstStart = null;
            // P0c-2r §5.10: a rounds level's card (opened once by the level, its rounds' rows added under their headings): Try on
            // every row, a round tried included
            this.rounds = !!rounds;
            // a new job's card shows no other job's comparison (r2 F-S3)
            this.jobId = 0;
            this.held = null;
            this.sealable = null;
            this.heldPractice = null;
            this.$('chCmp').textContent = '';
            this.$('chCmp').hidden = true;
            this.track(null);
            this.$('chBest').textContent = '';
            this.$('chBest').hidden = true;
            /** the job's level's own words (the page's chBrief); its summary shows them when the set scored 0 */
            this.brief = '';
            this.why0(false);
            this.openOn = this.course;
            this.shownOn = null;
            const old = this.$('chBack');
            if (old) { old.hidden = true; }
            this.$('chCard').hidden = false;
            this.$('chTitle').textContent = title;
            this.$('chProg').textContent = `starting (${runs} run${runs === 1 ? '' : 's'})…`;
            this.$('chRows').textContent = '';
            // TRAILFRAC F2: the runs' rows in order since open (summary() fills each missed run's words by it)
            this.rowN = 0;
            this.$('chMaps').textContent = '';
            this.$('chMaps').hidden = true;
            this.fan(undefined);
            this.rank(undefined);
            this.$('chSum').textContent = purpose === 'student' || purpose === 'rehearse' || purpose === 'calibrate' ? '' : 'The report is in the editor.';
            this.$('chLine').textContent = '';
            this.$('chLine').hidden = true;
            this.$('chSave').disabled = true;
            this.$('chSave').hidden = purpose !== 'student';
            // Practice: after a student's (or a practice's) runs, the same job again on its own seed (CHK_DESIGN.md §8)
            this.$('chPractice').disabled = true;
            this.$('chPractice').hidden = purpose !== 'student' && purpose !== 'rehearse';
        }

        /** Plot beside a result (#426 finding 4): what the card says while that run goes once more, and after it */
        plotting(words) { this.$('chProg').textContent = words; }

        /** a run's row, as the challenge worker gave its result */
        /** `plot`: opens the run in the Plot pane (none: no button). `came`: the run's first touch and last stand (the worker's `why`, beside the result), on a level with a goal only */
        row(r, came, plot) {
            const el = this.el;
            if (r.run === 1) { this.firstStart = r.start; }
            const atGoal = r.reached || (this.tiles && !!r.m && r.m.goal === true) || stood(r);
            // TRAILFRAC F2: the run's place in the job (result order), so summary()'s words land under this run's rows
            const tr = el('tr', { class: atGoal ? 'ok' : 'miss', 'data-i': String(this.rowN || 0) },
                el('td', {}, String(r.run)),
                el('td', { title: `x ${r.start.x} mm, y ${r.start.y} mm, heading ${r.start.heading}°` }, startWords(r.start, this.tiles ? null : this.firstStart)),
                el('td', { title: r.error || '' }, endWord(r, this.noGoal)),
                el('td', {}, `${r.time} s`),
                el('td', {}, String(r.touches)),
                // CFD §13.7: a calibration run is not scored, so its row shows no points
                // review scorecard r1 N3: the points to 0.1, as the score and the parts line show them (Hill-climb's score.run has no round())
                el('td', {}, this.purpose === 'calibrate' ? '-' : String(shownScore(r.points))),
                el('td', {}, this.purpose === 'student' || this.rounds ? el('button', { class: 'btn', type: 'button', 'aria-label': `Try run ${r.run}`, title: this.rounds ? 'Put the robot at this run\'s start on its round\'s field and run that round\'s program (shown beside the editor, read-only)' : 'Put the robot at this run\'s start, to run your program from there and watch', onclick: () => this.tryAt(r.start, r) }, 'Try') : '',
                    // #426 finding 4 (lane simstate16): this run, as it was scored, in the Plot pane
                    plot ? el('button', { class: 'btn', type: 'button', 'aria-label': `Plot run ${r.run}`, title: 'Open this run in Plot: its motors and sensors against time, as they were when it was scored', onclick: plot }, 'Plot') : ''));
            this.$('chRows').append(tr);
            // why a run ended in an error, as text under its own row: the tooltip alone reaches neither a keyboard nor a
            // screen reader (A11Y_DESIGN W6); the row spans the table, as the words do not fit the Result column
            const why = r.error && r.error.trim().split('\n').pop();
            if (why) { this.$('chRows').append(el('tr', { class: 'why' }, el('td', { colspan: '7' }, why))); }
            // #410 finding 4: what came first in a run that missed, under its row
            const first = atGoal || this.tiles || this.purpose === 'calibrate' ? '' : whyText(r, came, this.noGoal);
            if (first) { this.$('chRows').append(el('tr', { class: 'why first' }, el('td', { colspan: '7' }, first))); }
            const off = noWheelText(came && came.noWheel);
            if (off) { this.$('chRows').append(el('tr', { class: 'why wheel' }, el('td', { colspan: '7' }, off))); }
            // a series report's state and a refused write, as text under the row (COURSE_FORMAT_DESIGN.md §17.7, lane e2-report)
            const rep = reportSentences(r.m, this.reportFile);
            if (rep.length) { this.$('chRows').append(el('tr', { class: 'why' }, el('td', { colspan: '7' }, rep.join(' ')))); }
            // a Pick and place run's ball ends, as text under the row (docs/design/PICK_AND_PLACE_GAPS.md §3: which ball cost
            // the points; the line is pickPlace.ts ballEndsText()'s)
            const balls = ballLine(r.balls);
            if (balls) { this.$('chRows').append(el('tr', { class: 'why balls' }, el('td', { colspan: '7' }, balls))); }
            this.rowN = (this.rowN || 0) + 1;
        }

        /** TRAILFRAC F2 (lane jrelegance-1211c; owner 2026-12-11 D1-D3 (a)): the host's `got` (challenge-summary: result order, a
         *  whole per cent or null), as text under each missed run's rows (after its error / report / ball rows; A11Y_DESIGN W6:
         *  text, not a title) - D3's words, goalDist.ts gotSentence's. The host works it out after the runs, so the rows were
         *  drawn first: each run's row carries its place (data-i). True when any is shown */
        got(list) {
            const box = this.$('chRows'), el = this.el;
            for (const old of [...box.querySelectorAll('tr.got')]) { old.remove(); }
            if (!Array.isArray(list)) { return false; }
            let shown = 0;
            for (const tr of [...box.querySelectorAll('tr[data-i]')]) {
                const p = list[Number(tr.getAttribute('data-i'))];
                if (!(Number.isInteger(p) && p >= 0 && p <= 99)) { continue; }
                let last = tr;
                while (last.nextElementSibling && last.nextElementSibling.classList.contains('why')) { last = last.nextElementSibling; }
                last.after(el('tr', { class: 'why got' }, el('td', { colspan: '7' }, `Stopped ${p} % of the way to the goal (the shortest clear way).`)));
                shown++;
            }
            return shown > 0;
        }

        /** #400 rec 5 (lane scorecard-1218p): the host's `parts` (challenge-summary: result order; each run's three parts, to 0.1,
         *  or null; src/sim/course/scoreParts.ts), as a row under each run's rows (after its error / report / ball / got rows):
         *  a bar of three boxes, 50, 40 and 10 wide, each filled to what the run earned (a picture only: aria-hidden), and the
         *  same as one line of text, which a screen reader reads (A11Y_DESIGN W6: text, not a title). True when any is shown */
        parts(list) {
            const box = this.$('chRows'), el = this.el;
            for (const old of [...box.querySelectorAll('tr.parts')]) { old.remove(); }
            if (!Array.isArray(list)) { return false; }
            let shown = 0;
            for (const tr of [...box.querySelectorAll('tr[data-i]')]) {
                const pp = list[Number(tr.getAttribute('data-i'))];
                if (!partsOk(pp)) { continue; }
                let end = tr;
                while (end.nextElementSibling && end.nextElementSibling.classList.contains('why')) { end = end.nextElementSibling; }
                const bar = el('div', { class: 'ptbar', 'aria-hidden': 'true' });
                PARTS.forEach(([of, name], i) => {
                    const cell = el('span', { class: `pt pt${i + 1}`, title: `${name}: ${pp[i]} of ${of}` }, el('span', { class: 'ptfill' }));
                    cell.style.flexGrow = String(of);
                    cell.firstChild.style.width = `${Math.round((1000 * pp[i]) / of) / 10}%`;
                    bar.append(cell);
                });
                const td = el('td', { colspan: '7' }, bar, el('span', { class: 'ptline' }));
                td.lastChild.textContent = partsText(pp);
                end.after(el('tr', { class: 'why parts' }, td));
                shown++;
            }
            return shown > 0;
        }

        /** P0c-2r §5.6: a round's heading row ("Round 2: house 5", "Round 2" on a field round), its runs' rows under it */
        roundHead(text) {
            this.$('chRows').append(this.el('tr', { class: 'round' }, this.el('th', { colspan: '7' }, String(text))));
        }

        /** the extension host's summary (challenge-summary): shown, and Save submission ready for a student's runs; false when
         *  the host could not score them (`m.error`: the page's note says why) */
        summary(m) {
            if (m.error) { this.$('chProg').textContent = 'not scored'; return false; }
            // CFD §13.7 (lane eng-g41cal): a calibration run's card shows what it measured, said; no score, no line, no Save
            if (this.purpose === 'calibrate') {
                const text = calibrationText(m.calibrate);
                this.$('chProg').textContent = 'done';
                this.$('chSum').textContent = text;
                this.jobId = m.id;
                this.held = { save: false, practice: false, runs: 0 };
                this.sealable = null;
                this.say(text);
                return true;
            }
            const s = m.summary;
            this.$('chProg').textContent = 'done';
            // a level's named values (COURSE_FORMAT_DESIGN.md §12.3) after the summary, an undefined one as -
            const u = m.units || {};
            const vals = s.values ? Object.entries(s.values).map(([k, v]) => ` · ${k} ${v ?? '-'}${v !== null && u[k] ? ' ' + u[k] : ''}`).join('') : '';
            // a goal: null level (the host's `noGoal`, its line word or ''; M2P-76): no goal words, which no run could earn there
            this.$('chSum').textContent = typeof m.noGoal === 'string'
                ? `score ${shownScore(s.score)} · ${s.runs} run${s.runs === 1 ? '' : 's'}${vals}${!vals && m.noGoal ? ` · ${m.noGoal}` : ''}`
                : `score ${shownScore(s.score)} · at the goal ${s.reached} of ${s.runs} · clean ${s.clean} · best ${s.best ?? '-'} s · median ${s.median ?? '-'} s${vals}`;
            this.why0(shownScore(s.score) === 0);
            this.maps(m.maps);
            this.got(m.got);
            this.parts(m.parts);
            this.rank(m.rank);
            this.fan(m.fan);
            this.jobId = m.id;
            this.track(m);
            // §16.4.7: with a comparison pending, Save and Practice stay off until its challenge-compare
            const practiceLine = typeof m.line === 'string' && m.line.startsWith('PRACTICE');
            const save = this.purpose === 'student' && !practiceLine, practice = this.purpose === 'student' || this.purpose === 'rehearse';
            this.held = m.compare === 'pending' ? { save, practice, runs: s.runs } : { save: false, practice: false, runs: s.runs };
            // a Junior pair's run (the host's `noSeal`) is handed in from the Junior page: the panel's Save refuses it (review r1 S3)
            this.sealable = save && !m.noSeal ? shownScore(s.score) : null;
            if (m.compare !== 'pending') {
                if (this.purpose === 'student' && m.noSeal !== 'track') { this.$('chSave').disabled = false; }
                if (practice) { this.$('chPractice').disabled = false; }
            }
            // the level's line (CHK7: PASS, FAIL, NOT YET, PRACTICE; challengeRecord.ts levelLine), shown and said; under a
            // PRACTICE line Save submission stays off, so a practice score never seals an older run (CHK_DESIGN.md §8)
            if (typeof m.line === 'string' && m.line) {
                this.$('chLine').textContent = m.line;
                this.$('chLine').hidden = false;
                if (m.line.startsWith('PRACTICE')) { this.$('chSave').disabled = true; }
                this.say(m.line);
            }
            return true;
        }

        /** record421-1223p (walk20 C22: "score 0 and no word of why"): under a score of 0 the level's own words, closed until asked for
         *  (they run to 1,000 letters, and the card is small); hidden for any other score, and at a new job */
        why0(on) {
            const box = this.$('chWhy'), show = !!on && !!this.brief;
            box.open = false;
            this.$('chWhyText').textContent = show ? this.brief : '';
            box.hidden = !show;
        }

        /** #422.3: a track's row from the summary (`noSeal: 'track'`; `track`: the par on offer, or why there is none); hidden for
         *  every other level and at a new job. The button sends the job's id, never a time (challengeHost.ts keepPar) */
        track(m) {
            const on = !!m && m.noSeal === 'track', t = on && m.track ? m.track : null, par = t && typeof t.par === 'number' ? t.par.toFixed(1) : null;
            const words = par ? `All ${m.summary.runs} runs reached the Goal: your track can have its par.` : t && t.why ? String(t.why) : on ? 'Your own track: its runs are for racing, not for handing in.' : '';
            this.$('chTrack').hidden = !on;
            this.$('chTrackWords').textContent = words;
            this.$('chPar').hidden = !par;
            this.$('chPar').textContent = par ? `Keep ${par} s as par…` : '';
        }

        /** the course changed, so the host dropped its offer (challengeHost.ts setOwnOpen): the button goes with it. True when it
         *  had the keyboard's focus, which the page then moves */
        dropPar() {
            const b = this.$('chPar'), had = b.ownerDocument.activeElement === b;
            if (b.hidden) { return false; }
            b.hidden = true;
            this.$('chTrack').hidden = true;
            return had;
        }

        /** TR-1s batch trails (BATCH_TRAILS D4): the host's fan line (challengeHost.ts, from the runs' finals: "Fan: the ends 62 mm
         *  apart at the widest, headings within 9.4° over 10 runs."), shown as text; none (one run, a calibration, an RCJ,
         *  twin or linked level) hides the row */
        fan(line) {
            const e = this.$('chFan');
            if (!e) { return; }
            e.textContent = typeof line === 'string' ? line : '';
            e.hidden = !e.textContent;
        }

        /** OQ 883 (M-4): the host's line of the runs in their order of merit, equal points the faster first (challengeRecord.ts
         *  rankLine: Full rescue line level 3), shown as text; none hides the row */
        rank(line) {
            const e = this.$('chRank');
            if (!e) { return; }
            e.textContent = typeof line === 'string' ? line : '';
            e.hidden = !e.textContent;
        }

        /** CCD §3.3: the summary's map views, one <details> a run under the table, every string by textContent; none (another
         *  level) leaves the block hidden. True when any was shown */
        maps(list) {
            const box = this.$('chMaps'), el = this.el;
            box.textContent = '';
            const views = Array.isArray(list) ? list.filter((v) => v && typeof v.line === 'string' && typeof v.grid === 'string' && Array.isArray(v.wrong)).slice(0, 20) : [];
            for (const v of views) {
                const d = el('details', { class: 'chmap' }, el('summary', {}));
                d.firstChild.textContent = v.line;
                if (v.grid) { const pre = el('pre', {}); pre.textContent = v.grid; d.append(pre); }
                if (v.wrong.length) {
                    const ul = el('ul', {});
                    for (const w of v.wrong) { const li = el('li', {}); li.textContent = String(w); ul.append(li); }
                    d.append(ul);
                }
                box.append(d);
            }
            box.hidden = views.length === 0;
            return views.length > 0;
        }

        /** game432 (#432 rec 1; LEARNER_DATA_DESIGN §4 "Schema 3"): the host's challenge-best, after the learner's own complete
         *  run set was kept - shown only on the card whose summary has its id, as compare() is. This set's score beside the
         *  learner's best on the level (OD-22: personal best on every display; never another learner's). True when shown */
        setBest(m) {
            if (!this.jobId || m.id !== this.jobId || !m.best || typeof m.score !== 'number') { return false; }
            this.$('chBest').textContent = bestText(m);
            this.$('chBest').hidden = false;
            return true;
        }

        /** §16.4.7: the host's challenge-compare - shown only on the card whose summary has its id (never another Run's, nor a
         *  verification's): one row under the summary, the ratio over its pairs of N runs or why there is none, the
         *  comparison's own score, "the same text" when it is; Save and Practice on where the summary held them off. True
         *  when shown */
        compare(m) {
            if (!this.jobId || m.id !== this.jobId || !m.comparison) { return false; }
            const c = m.comparison, n = this.held ? this.held.runs : '?';
            const r0 = String(c.roles && c.roles[0]), r1 = String(c.roles && c.roles[1]);
            const text = c.ratio === null || c.ratio === undefined ? `${r0} / ${r1}: no ratio (${c.why || 'none'})` : `${r0} / ${r1}: ${c.ratio} over ${c.pairs} of ${n} runs (${r1} score ${c.vsScore ?? '-'})`;
            this.$('chCmp').textContent = text + (c.same ? ' · the two programs are the same text' : '');
            this.$('chCmp').hidden = false;
            this.$('chProg').textContent = '';
            if (this.held) {
                if (this.held.save) { this.$('chSave').disabled = false; }
                if (this.held.practice) { this.$('chPractice').disabled = false; }
                this.held = null;
                // OQ 3003 (b), review r2 S7: Save goes on under a practice line shown while it was held: the line now names its runs
                if (this.heldPractice !== null && this.sealable !== null && !this.$('chSave').disabled) {
                    const said = `${this.heldPractice}${sealsText(this.sealable)}`;
                    this.$('chLine').textContent = said;
                    this.say(said);
                }
                this.heldPractice = null;
            }
            return true;
        }

        /** CC-8's practice line (the panel's own Run on a challenge level, workerCore.ts): said through the one region whether
         *  the card is open or not (COURSE_CONTENT_DESIGN.md §8 item 10); on an open card it is the card's line. A practice
         *  score never seals: Save submission is off under it, unless the card holds a student's unsaved runs, which Save
         *  still seals and the line names (OQ 3003 (b)). True when the card showed it */
        /** a rounds level's end on the page (P0c-2r, sim.js chLevelEnd): the card's progress word, then the line as practice()
         *  says it; the card writes #chProg, never sim.js outside its challenge presenter (CHK5b wiring) */
        levelEnded(failed, line) {
            this.$('chProg').textContent = failed ? 'did not run' : 'ended';
            // a rounds level that ended has nothing of its own to seal: Save goes off under its line, as before OQ 3003
            this.sealable = null;
            return this.practice(line);
        }

        practice(line) {
            let text = String(line);
            const open = !this.$('chCard').hidden;
            if (open) {
                // OQ 3003 (b) (owner, 2026-12-02): a panel Run never strands the student's unsaved runs. While the card holds
                // runs Save submission can seal, Save stays as it was and the line says what it seals (not this practice), so
                // a practice 90 is never taken for the 40 that Save seals; with none, Save goes off under the line as before
                this.heldPractice = null;
                if (this.sealable === null) { this.$('chSave').disabled = true; }
                else if (!this.$('chSave').disabled) { text += sealsText(this.sealable); }
                else { this.heldPractice = text; }
                this.$('chLine').textContent = text;
                this.$('chLine').hidden = false;
            }
            this.say(text);
            return open;
        }
    }

    /** §7.1's box as a number, or undefined (words): the trimmed text less a unit suffix in any case (`°`, `deg` or `degrees` for
     *  a `deg` unit, the unit's own word otherwise), trimmed again (round 3 N1), is one number. A comma before exactly three
     *  digits, in groups after a first group of 1-9 and up to two digits more, is a thousands separator ("1,440" is 1440; "0,500"
     *  is 0.5, round 3 N1); any other single comma is the decimal point ("12,5" is 12.5). Never Number() of the raw text ("   " is
     *  0) or parseFloat ("2 turns" is 2). A value past Number's range (a 401-digit integer, "1e999" never matches) is words. */
    const NUMBER_RE = /^[+-]?([1-9]\d{0,2}(,\d{3})+(\.\d+)?|\d+([.,]\d*)?|[.,]\d+)$/;
    const THOUSANDS_RE = /^[+-]?[1-9]\d{0,2}(,\d{3})+(\.\d+)?$/;
    function parseBox(text, unit) {
        let t = String(text).trim();
        if (t === '') { return undefined; }
        const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const suffix = unit === 'deg' ? /\s*(°|degrees|deg)$/i : unit ? new RegExp(`\\s*${esc(String(unit))}$`, 'i') : null;
        if (suffix) { t = t.replace(suffix, '').trim(); }
        if (!NUMBER_RE.test(t)) { return undefined; }
        const n = Number(THOUSANDS_RE.test(t) ? t.replace(/,/g, '') : t.replace(',', '.'));
        return Number.isFinite(n) ? n : undefined;
    }

    /** what a check's verdict says (extide-d 1 (a), TODO 2629a; owner, 2026-12-04: "Add the part, no repeat"): the overall line,
     *  then PREDICTED (CHK6). On a FAIL the overall line already holds the first failing clause's words (src/sim/check/line.ts
     *  verdictLines: `FAIL 1 of 3 checks: <title>: <its words>`; with one clause it is that clause's line), so of that clause's
     *  card line only its part is said, and only on a check of several parts, where line.ts writes `Part n: ` before each clause
     *  line: `... (Part 2)`. A PASS, or a FAIL with one part, says the overall line alone */
    function verdictSaid(m) {
        const failed = m.ok ? undefined : (m.lines || []).find((l) => /^(Part \d+: )?FAIL /.test(l));
        const part = failed && /^Part (\d+): /.exec(failed);
        const said = part ? `${m.overall} (Part ${part[1]})` : m.overall;
        return m.predicted ? `${said} ${m.predicted}` : said;
    }

    /** the lines the card shows for a verdict, the first in bold (lane hand479-1223p). A FAIL of several clauses opens with its first FAIL
     *  line, then what the hint says to do: on a 1366 px laptop those two are all that is in view, and the overall line there said the
     *  title again and that line again before the hint. Then how many passed, in words ("FAIL 3 of 4 checks" reads as three that failed),
     *  the other FAIL lines, the PASS lines. Any other verdict: the overall line, its clauses, the hint. `off`: noWheelText()'s line */
    function verdictShown(m, off) {
        const all = m.lines || [], isFail = (l) => /^(?:Part \d+: )?FAIL /.test(l);
        const next = [...(off ? [off] : []), ...(m.hints || [])];
        const said = [...(m.predicted ? [m.predicted] : []), ...(m.ok && m.board ? [m.board] : [])];   // on a PASS, where the program stops on a robot (same485)
        const count = m.ok ? null : /^FAIL (\d+) of (\d+) checks: /.exec(m.overall), first = all.find(isFail), at = all.indexOf(first);
        if (!count || !first) { return [m.overall, ...all.filter((l) => l !== m.overall), ...next, ...said]; }
        const more = all.filter((l, i) => isFail(l) && i !== at);
        // an error or the limit is no check of its own: all the rest may have passed, and "7 of 7" under a FAIL reads as a pass
        const held = count[1] !== count[2] ? `${count[1]} of ${count[2]} checks passed.` : `The other ${count[2]} checks passed.`;
        return [first, ...next, `${held}${more.length ? ' Look at these next:' : ''}`, ...more, ...all.filter((l) => !isFail(l)), ...said];
    }

    /* ---- a failed check's run as a picture (docs/design/CHECK_REPLAY.md §7) ------------------------------------------
     * runPlan() works out what is shown - the places, their numbers and every sentence - from the run's tape (src/sim/check/tape.ts)
     * and the host's `show` (check/line.ts ShownRun); runPicture() makes the elements. All of them are children of #ckLines, so what
     * empties the box takes the picture with it, and nothing here touches the page outside them. */
    /** the picture's own size (its viewBox), the margin the frame leaves for the numbers, the least width it frames (mm), a mark's
     *  width: two places nearer than that are one */
    const PIC = { w: 320, h: 240, pad: 24, least: 800, mark: 12, num: 12 };
    /** what "Look here" says for each mark, and at which place */
    const LOOK = {
        error: ['end', 'your program stopped with a mistake.'], limit: ['end', 'the time ran out.'], soon: ['end', 'your program ended too soon.'],
        end: ['end', 'the check wants another place, or another way to face.'], touch: ['touch', 'the check counts what your robot touches.'],
    };
    /** `foot` (forward, left: mm) at the pose x, y, heading, on the floor */
    function placed(foot, [x, y, h]) {
        const c = Math.cos(h * Math.PI / 180), s = Math.sin(h * Math.PI / 180);
        return foot.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
    }
    /** how far the end is from the start, in the robot's own sizes, told as it stood at its start: never a measure */
    function farWords(foot, from, to) {
        const c = Math.cos(from[2] * Math.PI / 180), s = Math.sin(from[2] * Math.PI / 180), dx = to[0] - from[0], dy = to[1] - from[1];
        const side = (k) => Math.max(...foot.map((q) => q[k])) - Math.min(...foot.map((q) => q[k]));
        const parts = [];
        const add = (mm, size, unit, plus, minus) => { const n = Math.round(Math.abs(mm) / size); if (n) { parts.push(`${n} robot ${unit}${n === 1 ? '' : 's'} ${mm > 0 ? plus : minus}`); } };
        add(dx * c + dy * s, side(0), 'length', 'forward', 'back');
        add(dy * c - dx * s, side(1), 'width', 'to its left', 'to its right');
        return `From where it started, that is ${parts.length ? `about ${parts.join(' and ')}` : 'less than the size of your robot away'}.`;
    }
    /** the distance from `p` to the line's stretch `a` to `b` */
    function offLine(p, a, b) {
        const dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy, t = n ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / n)) : 0;
        return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
    }
    /** do the stretches a-b and c-d cross */
    function crosses(a, b, c, d) {
        const side = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
        return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
    }
    /** where each place's number stands: in the margin, at the nearest spot from which its line passes no other number's place and
     *  meets no other number's line. `at` the places in the picture; one spot each, in order */
    function numberSpots(at) {
        const e = PIC.num, spots = [], out = [];
        for (let x = PIC.pad + e; x <= PIC.w - PIC.pad - e; x += 4) { spots.push([x, e], [x, PIC.h - e]); }
        for (let y = PIC.pad + e; y <= PIC.h - PIC.pad - e; y += 4) { spots.push([e, y], [PIC.w - e, y]); }
        at.forEach((p, i) => {
            let best = spots[0], cost = Infinity;
            for (const q of spots) {
                let c = Math.hypot(q[0] - p[0], q[1] - p[1]);
                at.forEach((o, k) => { if (k !== i && Math.hypot(o[0] - p[0], o[1] - p[1]) >= PIC.mark && offLine(o, p, q) < PIC.mark) { c += 1e4; } });
                out.forEach((o, k) => { if (Math.hypot(o[0] - q[0], o[1] - q[1]) < 2 * e || offLine(o, p, q) < e || offLine(q, at[k], o) < e) { c += 1e4; } else if (crosses(p, q, at[k], o)) { c += 1e3; } });
                if (c < cost) { cost = c; best = q; }
            }
            out.push(best);
        });
        return out;
    }
    /** what the card shows of the run `tape` (null: nothing); `show` the host's: { title, still, places, lines, look, to } */
    function runPlan(tape, show) {
        const q = tape.xyh, n = q.length / 3, pose = (i) => [q[3 * i], q[3 * i + 1], q[3 * i + 2]], first = pose(0), last = pose(n - 1);
        const where = [...(show.part ? [`part ${show.part}`] : []), ...(show.nth ? [`run ${show.nth}`] : [])].join(', ');
        const title = `What your robot did${where ? ` in ${where}` : ''}`;
        let moved = false;
        for (let i = 1; i < n && !moved; i++) { const p = pose(i); moved = Math.hypot(p[0] - first[0], p[1] - first[1]) > 5 || Math.abs(p[2] - first[2]) > 5; }
        if (!moved) { return { title, still: true, places: [], lines: ['Your robot stayed in its place in this run, so there is no picture.'] }; }
        // the frame: the path with the outline along it, inside the numbers' margin
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = 0; i < n; i++) { for (const [x, y] of placed(tape.foot, pose(i))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
        const iw = PIC.w - 2 * PIC.pad, ih = PIC.h - 2 * PIC.pad, k = Math.min(iw / Math.max(x1 - x0, PIC.least), ih / (y1 - y0));
        const to = ([x, y]) => [PIC.w / 2 + (x - (x0 + x1) / 2) * k, PIC.h / 2 - (y - (y0 + y1) / 2) * k];
        const look = show.mark && LOOK[show.mark] && (LOOK[show.mark][0] !== 'touch' || tape.touch) ? LOOK[show.mark] : undefined;
        const places = [{ kind: 'start', pose: first, text: 'Your robot started here.' },
            ...(tape.touch ? [{ kind: 'touch', pose: tape.touch, text: 'It was here when it first touched something.' }] : []),
            { kind: 'end', pose: last, text: `The run ended here. ${farWords(tape.foot, first, last)}` }]
            .map((p) => ({ ...p, at: to(p.pose), look: look && look[0] === p.kind ? `Look here: ${look[1]}` : '' }));
        numberSpots(places.map((p) => p.at)).forEach((s, i) => { places[i].num = s; });
        return { title, still: false, places, to, k, pose, n, lines: [
            ...(tape.scene.moves ? ['Everything on the floor is drawn as it was at the start.'] : []),
            ...(look ? [] : ['This picture shows only the drive. What to fix is written above the picture.'])] };
    }
    /** the picture of `plan`: one inline SVG a screen reader leaves out, as the lines under it say what it shows. Its colours are its
     *  own, on a white floor, whatever the theme */
    function runPicture(doc, tape, plan) {
        const svg = (tag, attrs, ...kids) => { const e = doc.createElementNS('http://www.w3.org/2000/svg', tag); for (const [a, v] of Object.entries(attrs)) { e.setAttribute(a, String(v)); } e.append(...kids); return e; };
        const f1 = (v) => Math.round(v * 10) / 10, pts = (ps) => ps.map((p) => plan.to(p).map(f1).join(',')).join(' ');
        const { w, h } = PIC, INK = '#14213d', floor = [];
        for (const p of tape.scene.paint) {
            const shape = p.w === undefined ? svg('polygon', { points: pts(p.pts), fill: p.css })
                : svg('polyline', { points: pts(p.pts), fill: 'none', stroke: p.css, 'stroke-width': f1(p.w * plan.k), 'stroke-linejoin': p.round ? 'round' : 'miter' });
            if (!p.clip) { floor.push(shape); continue; }
            // a nested <svg> cuts to its box: a clipPath is taken by address, which the picture never does
            const a = plan.to([p.clip[0], p.clip[3]]), b = plan.to([p.clip[2], p.clip[1]]), box = { x: f1(a[0]), y: f1(a[1]), width: f1(b[0] - a[0]), height: f1(b[1] - a[1]) };
            if (box.width > 0 && box.height > 0) { floor.push(svg('svg', { ...box, viewBox: `${box.x} ${box.y} ${box.width} ${box.height}`, overflow: 'hidden' }, shape)); }
        }
        for (const t of tape.scene.things) {
            const look = { fill: t.css || '#c3c9d4', stroke: '#4a5160', 'stroke-width': 1 };
            if (t.ball) { const c = plan.to(t.ball); floor.push(svg('circle', { cx: f1(c[0]), cy: f1(c[1]), r: f1(t.ball[2] * plan.k), ...look })); } else { floor.push(svg('polygon', { points: pts(t.pts), ...look })); }
        }
        const path = [];
        for (let i = 0; i < plan.n; i++) { path.push(plan.pose(i)); }
        const way = (width, stroke) => svg('polyline', { points: pts(path), fill: 'none', stroke, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
        // the robot's outline at a pose, a dark arrowhead at the middle of its front
        const front = Math.max(...tape.foot.map((q) => q[0])), wing = Math.max(...tape.foot.map((q) => q[1])) * 0.35;
        const at = plan.bot = (pose) => [pts(placed(tape.foot, pose)), pts(placed([[front, 0], [front - wing, wing], [front - wing, -wing]], pose))];
        const robot = (pose, attrs) => { const [body, nose] = at(pose); return svg('g', { stroke: INK, ...attrs }, svg('polygon', { points: body }), svg('polygon', { points: nose, fill: INK, 'fill-opacity': 1, 'stroke-dasharray': 'none' })); };
        const end = plan.places[plan.places.length - 1], bot = robot(end.pose, { id: 'ckBot', fill: '#2f6fde', 'fill-opacity': 0.35, 'stroke-width': 1.5 });
        const marks = plan.places.map((p, i) => {
            const dot = p.look ? '#c2410c' : '#ffffff', [x, y] = p.at.map(f1), [nx, ny] = p.num.map(f1);
            return [svg('line', { x1: x, y1: y, x2: nx, y2: ny, stroke: '#ffffff', 'stroke-width': 3 }), svg('line', { x1: x, y1: y, x2: nx, y2: ny, stroke: INK, 'stroke-width': 1 }),
                svg('circle', { cx: x, cy: y, r: PIC.mark / 2, fill: dot, stroke: INK, 'stroke-width': 1.5 }),
                svg('circle', { cx: nx, cy: ny, r: PIC.num - 2, fill: dot, stroke: INK, 'stroke-width': 1.5 }),
                svg('text', { x: nx, y: ny, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 13, 'font-weight': 700, fill: p.look ? '#ffffff' : INK }, String(i + 1))];
        });
        // where two places are one, the dot of the one to look at is on top
        const top = plan.places.findIndex((p) => p.look);
        if (top >= 0) { marks.push(...marks.splice(top, 1)); }
        const pic = svg('svg', { id: 'ckPic', class: 'ckpic', viewBox: `0 0 ${w} ${h}`, 'aria-hidden': 'true', focusable: 'false' },
            svg('rect', { width: w, height: h, fill: '#ffffff' }), ...floor, way(5, '#ffffff'), way(2.5, '#1d4ed8'),
            ...plan.places.slice(0, -1).map((p) => robot(p.pose, { fill: 'none', 'stroke-width': 1, 'stroke-dasharray': '4 3' })), bot, ...marks.flat());
        return pic;
    }

    /** the longest a run is played, s: a shorter one takes its own time */
    const WATCH_S = 8;
    /** The run of `plan` played in its picture `pic` (CHECK_REPLAY.md §7.2 item 6): returns the press. The robot's outline alone moves,
     *  from the start to the end, where it stands as the still picture has it. A press while it plays starts it again; a frame whose
     *  picture has left the page is the last. `raf` the page's frames, `reduced` its reduced-motion setting: nothing moves under it */
    function watchRun(pic, tape, plan, raf, reduced) {
        const parts = [...pic.querySelector('#ckBot').children], still = parts.map((e) => e.getAttribute('points'));
        const all = plan.n - 1, ms = 1000 * Math.min(WATCH_S, all * tape.dt);
        const put = (at) => parts.forEach((e, i) => e.setAttribute('points', at[i]));
        let press = 0;
        return () => {
            const mine = ++press;
            let from;
            const frame = (t) => {
                if (mine !== press || !pic.isConnected) { return; }
                if (from === undefined) { from = t; }
                const k = (t - from) / ms * all;
                if (k >= all || reduced()) { put(still); return; }
                const i = Math.floor(k), a = plan.pose(i), b = plan.pose(i + 1);
                put(plan.bot(a.map((v, j) => v + (b[j] - v) * (k - i))));
                raf(frame);
            };
            raf(frame);
        };
    }

    class CheckCard {
        /** `doc`, `el` and `post` as ChallengeCard's; `say` the page's one say() (ChallengeCard's), so both cards speak in one
         *  region; `raf` and `reduced` for a picture's run played (watchRun), without them there is no button for it */
        constructor({ doc, el, post, say, raf, reduced = () => false }) {
            this.doc = doc; this.el = el; this.post = post; this.say = say; this.raf = raf; this.reduced = reduced;
            this.id = 0;
            this.closed = false;
            /** the box was edited since the last press (CHK6) */
            this.edited = false;
            this.unit = undefined;
            /** the runs' tapes of the check that has just run, until its verdict: { id, tapes } (keep) */
            this.kept = undefined;
        }

        $(id) { return this.doc.getElementById(id); }

        /** the card's element, hidden until a check opens it */
        element() {
            const el = this.el;
            return el('div', { class: 'card ref chk', id: 'ckCard', role: 'region', 'aria-labelledby': 'ckTitle', hidden: '' },
                // #431 fix 7: the verdict's mark beside its word (✓ passed, ↻ not yet), the word itself what is read
                el('div', { class: 'row' }, el('b', { id: 'ckTitle', tabindex: '-1' }), el('span', { class: 'v', id: 'ckProg' }), el('span', { class: 'ckmark', id: 'ckMark', 'aria-hidden': 'true' })),
                el('div', { class: 'row', id: 'ckAsk', hidden: '' },
                    el('label', { for: 'ckNum', id: 'ckLabel' }),
                    el('input', { type: 'text', id: 'ckNum', inputmode: 'decimal', autocomplete: 'off', style: 'width:6em', oninput: () => { this.edited = true; } }),
                    el('span', { id: 'ckUnit' }),
                    el('button', { class: 'btn primary', type: 'button', id: 'ckGo', title: 'Run the program in the editor against this check', onclick: () => this.go() }, 'Run check')),
                el('div', { id: 'ckLines' }),
                el('div', { class: 'row' },
                    // #432 rec 8, #431 finding 7: after a pass, the way on: the lesson's page at the part after this check
                    el('button', { class: 'btn primary', type: 'button', id: 'ckNext', hidden: '', title: 'Open your lesson in the browser, at the part after this check', onclick: () => this.post({ type: 'check-next', id: this.id }) }),
                    el('button', { class: 'btn', type: 'button', id: 'ckAgain', hidden: '', title: 'Check the program in the editor again', onclick: () => this.post({ type: 'check-start' }) }, 'Run check again'),
                    readButton(this.doc, el, 'ckCard', (line) => this.say(line)),
                    el('button', { class: 'btn', type: 'button', id: 'ckClose', onclick: () => this.close() }, 'Close')));
        }

        /** the lines under the title: `lines` as rows, the first in bold when `lead` */
        lines(lines, lead) {
            const box = this.$('ckLines');
            box.textContent = '';
            lines.forEach((t, i) => box.append(this.el(i === 0 && lead ? 'b' : 'div', { class: 'ckline' }, t)));
        }

        /** #431 fix 7: a pass looks different from a not-yet at a glance, without reading - the card's band and a mark beside
         *  the word (sim.css .ckpass / .cknot; a pass's short flourish, none under reduced motion). `ok` null: neither */
        mark(ok) {
            const card = this.$('ckCard');
            this.marked = ok;
            this.$('ckNext').hidden = true;     // only a pass's verdict shows it (nextStep)
            card.classList.toggle('ckpass', ok === true);
            card.classList.toggle('cknot', ok === false);
            this.$('ckMark').textContent = ok === true ? '✓' : ok === false ? '↻' : '';
        }

        /** a pass's *Next step*, with the heading it goes to ("Next step: 8 · Before you pack up"); `say` undefined: none (a FAIL, a
         *  check with no lesson page) */
        nextStep(say) {
            const b = this.$('ckNext');
            b.hidden = typeof say !== 'string';
            b.textContent = say ? `Next step: ${say}` : 'Next step';
        }

        /** the page's runs are over: each one's tape in the job's order, null for a run with none, until check `id`'s verdict comes */
        keep(id, tapes, noWheel) { this.kept = { id, tapes, noWheel }; }

        /** under a FAIL's lines, the run it speaks of as a picture and its places in words (CHECK_REPLAY.md §7.1): every element a
         *  child of #ckLines, so what empties the box leaves nothing of it. True when there is a picture */
        showRun(tape, show) {
            const plan = runPlan(tape, show), el = this.el, line = (...kids) => el('div', { class: 'ckline' }, ...kids);
            const pic = plan.still ? undefined : runPicture(this.doc, tape, plan);
            const watch = pic && this.raf && !this.reduced() ? [el('button', { class: 'btn', type: 'button', id: 'ckWatch', onclick: watchRun(pic, tape, plan, this.raf, this.reduced) }, 'Watch the run')] : [];
            this.$('ckLines').append(el('b', { class: 'ckline', id: 'ckRunTitle' }, plan.title), ...(pic ? [pic] : []), ...watch,
                ...plan.places.map((p, i) => (p.look ? line(`${i + 1}. ${p.text} `, el('b', {}, p.look)) : line(`${i + 1}. ${p.text}`))), ...plan.lines.map((t) => line(t)));
            return !plan.still;
        }

        /** focus into the card (on `to`) unless it is there already, so Tab reaches its buttons next; only while the page has the
         *  focus itself, so a check started from an editor beside it leaves the keyboard there */
        focusIn(to) {
            if (!this.doc.hasFocus()) { return; }
            if (to || !this.$('ckCard').contains(this.doc.activeElement)) { this.$(to || 'ckTitle').focus(); }
        }

        /** a check begins (check-open): shown, emptied, titled; with `predict` the box and Run check, else it is running */
        open({ id, check, title, parts, predict }) {
            stopReading(this.doc, 'ckCard');
            this.id = id;
            // another check's card: the box holds nothing of the last one's (review chk6_r1 N1)
            if (check !== this.check) { this.$('ckNum').value = ''; this.edited = false; }
            this.check = check;
            this.closed = false;
            this.kept = undefined;
            this.$('ckCard').hidden = false;
            this.$('ckTitle').textContent = title;
            this.mark(null);
            this.lines([], false);
            this.$('ckAgain').hidden = true;
            const ask = !!predict;
            this.$('ckAsk').hidden = !ask;
            if (ask) {
                this.$('ckLabel').textContent = predict.label;
                this.$('ckUnit').textContent = predict.unit === 'deg' ? '°' : predict.unit || '';
                this.unit = predict.unit;
                // the box keeps its text after a verdict (Run check again); only Close empties it (§7.1)
                this.$('ckGo').disabled = false;
                this.$('ckProg').textContent = 'predict, then Run check';
                this.focusIn('ckNum');
            } else {
                this.running(0, parts);
                this.focusIn();
            }
        }

        /** Run check: the box's number goes, its words stay here (§7). A box not edited since the last press is no prediction:
         *  present false. Every press clears the flag, a press that could not run included (round 3 S4) */
        go() {
            const text = this.$('ckNum').value;
            const present = this.edited && text.trim() !== '';
            const n = present ? parseBox(text, this.unit) : undefined;
            this.edited = false;
            this.$('ckGo').disabled = true;
            this.$('ckAsk').hidden = true;
            this.running(0, 0);
            this.focusIn();
            this.post({ type: 'check-go', id: this.id, present, number: n === undefined ? null : n });
        }

        /** a program is started with Run while a verdict is shown (walk21 C24): the verdict is of the check before it. Its colours go and
         *  its word says so; a pass keeps its title row and its buttons (the way on), not its lines, which stood over the floor */
        before() {
            const ok = this.marked, next = this.$('ckNext').hidden;
            if (this.$('ckCard').hidden || typeof ok !== 'boolean') { return; }
            stopReading(this.doc, 'ckCard');
            this.mark(null);
            this.$('ckNext').hidden = next;
            if (ok) { this.lines([], false); }
            this.$('ckProg').textContent = ok ? 'passed, before this run' : 'not yet, before this run';
        }

        /** part `i` (0-based) of `parts` is running */
        running(i, parts) {
            this.$('ckProg').textContent = parts > 1 ? `Part ${i + 1} of ${parts}…` : 'Running…';
        }

        /** the host's verdict (check-verdict): its lines (verdictShown), and the overall line said */
        verdict(m) {
            if (m.id !== this.id) { return; }
            // a card the learner closed while it ran stays closed: the line is still said (review chk5b_r1 N2)
            if (!this.closed) { this.$('ckCard').hidden = false; }
            this.$('ckAsk').hidden = true;
            this.$('ckProg').textContent = m.ok ? 'passed' : 'not yet';
            this.mark(!!m.ok);
            // walk21 C1: a DriveBase on a port with no wheel is why most such checks are not passed, so it stands before the hints
            const off = !m.ok && this.kept && this.kept.id === m.id ? noWheelText(this.kept.noWheel) : '';
            this.lines(verdictShown(m, off), true);
            this.$('ckAgain').hidden = false;
            this.nextStep(m.ok ? m.next : undefined);
            const tape = m.show && !this.closed && this.kept && this.kept.id === m.id ? this.kept.tapes[m.show.run] : undefined;
            this.kept = undefined;
            if (!this.closed) { this.focusIn(); }
            // the card is taller now: back to its title from wherever in it the focus was, so its FAIL line is in view; only while
            // the page has the focus itself, so no key is taken from an editor beside it
            if (tape && this.showRun(tape, m.show) && this.doc.hasFocus()) { this.$('ckTitle').focus(); }
            this.say([verdictSaid(m), off, m.ok && m.board].filter(Boolean).join(' '));
        }

        /** the check could not run (check-cannot): the reason in words, said; never a FAIL. `id` the press's when it had one
         *  (its title stays), else the card is titled Check */
        cannot(line, id) {
            if (id === undefined || id !== this.id) { this.id = 0; this.closed = false; this.$('ckTitle').textContent = 'Check'; }
            if (!this.closed) { this.$('ckCard').hidden = false; }
            this.$('ckAsk').hidden = true;
            this.$('ckProg').textContent = 'could not run';
            this.mark(null);
            this.lines([line], false);
            this.$('ckAgain').hidden = false;
            if (!this.closed) { this.focusIn(); }
            this.say(line);
        }

        /** Close: hidden, the focus back on the header's Check button; a check waiting for Run check is dropped */
        close() {
            const had = this.$('ckCard').contains(this.doc.activeElement);
            stopReading(this.doc, 'ckCard');
            this.closed = true;
            this.lines([], false);
            this.kept = undefined;
            this.$('ckCard').hidden = true;
            // Close empties the box (§7.1; the built Close only hid it)
            this.$('ckNum').value = '';
            this.edited = false;
            if (had && this.$('ckRun')) { this.$('ckRun').focus(); }
            this.post({ type: 'check-close', id: this.id });
        }
    }

    /* ---- the pose readout (A11Y_DESIGN.md §5 W3) ---------------------------------------------------------------------
     * Pure: the page (sim.js) says what these return through the one region. The panel draws the robot where it truly is,
     * so saying that pose is what a sighted learner already sees; it reaches no program (README §9 GT's wall is the
     * program's reads: workerCore.ts trailRefused, challengeRun.ts's VM without tools), and nothing here is posted. */

    /** a series report's sentences for a run's measures (COURSE_FORMAT_DESIGN.md §17.7): its state 1-5 with the line, and,
     *  whenever a write of the file was refused, when and why (M2P-12: a later good write leaves it said); [] on a run with
     *  no report words or a report taken with no refusal. `file` the level's report file, else "the report file" */
    function reportSentences(m, file) {
        if (!m || typeof m.repState !== 'number') { return []; }
        const f = file ? file : 'the report file', out = [];
        const at = m.repLine > 0 ? ` (line ${m.repLine})` : '';
        const S = {
            1: `No report: ${f} was not written and closed in this run.`,
            2: `The report was not read: a line is not a row of the level's columns${at}.`,
            3: `The report was not read: t_ms does not rise row by row${at}.`,
            4: 'The report was not read: it has too many rows or bytes for this level.',
            5: 'The report was not read: the run gave two reports.',
        };
        if (S[m.repState]) { out.push(S[m.repState]); }
        if (typeof m.repRefusedMs === 'number' && m.repRefusedMs >= 0) {
            out.push(`The write of ${f} at ${(m.repRefusedMs / 1000).toFixed(3)} s was refused: a motor was driving (stop the motors first).`);
        }
        return out;
    }

    /** CFD §13.7: a calibration's card line from the host's `calibrate` (calibrationWords: per run, its shown words) - a turn
     *  (trailTurned, counter-clockwise +) as "turned 3445.2° clockwise (to the right)", any other word as "<word> <value>", a
     *  value the run did not give as "-"; one run's line, or each run's under its number */
    function calibrationText(list) {
        const runs = Array.isArray(list) ? list.slice(0, 3) : [];
        const word = (w) => {
            const v = w && w.value, name = String(w && w.word);
            if (typeof v !== 'number' || !Number.isFinite(v)) { return `${name} -`; }
            if (name === 'trailTurned') { return v === 0 ? 'the robot did not turn' : `the robot turned ${Math.abs(v)}° ${v < 0 ? 'clockwise (to the right)' : 'counterclockwise (to the left)'}`; }
            return `${name} ${v}`;
        };
        const line = (r) => (Array.isArray(r && r.words) ? r.words.slice(0, 4).map(word).join(', ') : '-');
        if (!runs.length) { return 'Calibration run: nothing measured'; }
        return runs.length === 1 ? `Calibration run: ${line(runs[0])}.` : runs.map((r) => `Calibration run ${r.run}: ${line(r)}.`).join(' ');
    }

    /** a heading as the panel states it: above -180, up to 180 */
    function wrap180(d) { const a = ((d % 360) + 360) % 360; return a > 180 ? a - 360 : a; }
    /** a whole number as the panel says it: never "-0" */
    const whole = (v) => (Number.isFinite(v) ? (Math.round(v) + 0).toFixed(0) : '-');
    /** a pose in the panel's words (TRAIL's pane, its said lines, W3) */
    const poseText = (p) => `x ${whole(p.x)} mm, y ${whole(p.y)} mm, heading ${whole(wrap180(p.heading))}°`;
    /** where (x, y) lies from a robot at `p`: ahead within 45° of its heading, behind within 45° of its back, else to its
     *  left or right (y up, heading anticlockwise from +x: the world's convention, world.ts `Math.cos(h), Math.sin(h)`) */
    function side(p, x, y) {
        const rel = wrap180(Math.atan2(y - p.y, x - p.x) * 180 / Math.PI - p.heading);
        if (Math.abs(rel) <= 45) { return 'ahead'; }
        if (Math.abs(rel) >= 135) { return 'behind'; }
        return rel > 0 ? 'to the left' : 'to the right';
    }
    /** W3's sentence: the pose, then the course's nearest named item (`geometry.names`: workerCore.ts courseNames, each
     *  item's middle and each area's centre; a challenge course only), its distance from the robot's middle in whole mm and
     *  its side. The first of equally near names wins (the level's order). No names: the pose alone */
    function poseSentence(pose, geometry) {
        const text = poseText(pose);
        const names = geometry && Array.isArray(geometry.names) ? geometry.names.filter((n) => n && typeof n.name === 'string' && Number.isFinite(n.x) && Number.isFinite(n.y)) : [];
        if (!names.length) { return text; }
        let best = names[0], bd = Math.hypot(best.x - pose.x, best.y - pose.y);
        for (const n of names) { const d = Math.hypot(n.x - pose.x, n.y - pose.y); if (d < bd) { best = n; bd = d; } }
        const mm = Math.round(bd);
        return `${text}; nearest: ${best.name}, ${mm === 0 ? 'under the robot' : `${mm} mm ${side(pose, best.x, best.y)}`}`;
    }

    /* ---- the cards' Read aloud (A11Y_DESIGN.md §5 W4) -------------------------------------------------------------------
     * A3's Reader with the cards' blocks (src/sim/cardReader.ts, bundled as dist/sim/reader.js: the global EVNReader, loaded
     * before this file) reads a card block by block under §4.2's invariant: speak() only with a local voice for the page's
     * language, looked up again for every utterance; none, and speak() is never called. The device's default local voice and
     * the normal rate (the panel has no Reading settings). One reading for the page: `it.card` names the card being read, or
     * waited for (the reader's voice wait, up to 2 s), and every way of stopping goes through cancel(): pressed again (while it
     * waits too), Escape (wherever the focus is, and then only that: the key goes no further), Close, a new job on that card,
     * the other card's press, the panel hidden. With no voice (or no reader: an older page) nothing is spoken, the button says
     * so and stays pressable (each press looks again), and a line under it names the device's own routes, also said. */
    const READ = 'Read aloud', STOP_READ = 'Stop reading', NO_VOICE = 'No voice on this device';
    const NO_VOICE_LINE = 'No voice on this device for read-aloud. The device\'s own routes: Edge\'s Read aloud, a Chromebook\'s Select-to-speak, an iPad\'s Speak Screen, or a screen reader (some may send the text to the company that made the voice).';

    /** one reading at a time for the page: `it.card` the card read or waited for, `it.reset` its button's label back */
    function cancel(it) {
        const reset = it.reset;
        it.card = null; it.waiting = false; it.reset = null;
        it.reader.stop();
        if (reset) { reset(); }
    }

    /** one reader for the page's cards (`win` the page's window); null without dist/sim/reader.js */
    function cardReader(win) {
        if (win.__evnCardReader !== undefined) { return win.__evnCardReader; }
        const R = win.EVNReader;
        let hooks = null;
        const reader = R && typeof R.Reader === 'function' && typeof R.cardBlocks === 'function' ? new R.Reader(win, (win.document.documentElement.lang || 'en'), {
            voice: () => '', rate: () => 1,
            reduced: () => { try { return win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } },
            changed: (state) => { if (hooks) { hooks.changed(state); } },
            noVoice: () => { if (hooks) { hooks.noVoice(); } },
        }) : null;
        const it = reader ? { reader, cardBlocks: R.cardBlocks, card: null, waiting: false, reset: null, set(h) { hooks = h; } } : null;
        win.__evnCardReader = it;
        if (it) {
            const doc = win.document;
            // Escape stops speech wherever the focus is (§4.2); while it reads, that is all the key does: the document hears it
            // before sim.js's window listeners (a selected robot let go, a pick, the map builder), which it does not reach
            doc.addEventListener('keydown', (e) => { if (e.key === 'Escape' && it.card) { cancel(it); e.stopPropagation(); } });
            // leaving the page stops speech (§4.2): the panel hidden (another editor's tab in front)
            doc.addEventListener('visibilitychange', () => { if (doc.hidden && it.card) { cancel(it); } });
        }
        return it;
    }

    /** the Read aloud button of card `cardId`; `say` the page's say() (the no-voice line) */
    function readButton(doc, el, cardId, say) {
        const win = doc.defaultView;
        const btn = el('button', { class: 'btn', type: 'button', id: `${cardId}Read`, title: 'Read this card aloud with a voice built into this device (pressed again, or Escape, stops)' }, READ);
        const label = (t) => { btn.textContent = t; };
        /** the line under the button's row that names the device's routes: shown only after a press found no voice */
        const note = () => {
            let n = doc.getElementById(`${cardId}NoVoice`);
            if (!n && btn.parentElement) { n = el('div', { class: 'row', id: `${cardId}NoVoice`, hidden: '' }, NO_VOICE_LINE); btn.parentElement.after(n); }
            return n;
        };
        const noVoice = () => { label(NO_VOICE); const n = note(); if (n) { n.hidden = false; } say(NO_VOICE_LINE); };
        btn.onclick = () => {
            const it = cardReader(win);
            if (!it) { noVoice(); return; }
            if (it.card === cardId) { cancel(it); return; }
            cancel(it);
            const n = note(); if (n) { n.hidden = true; }
            it.card = cardId; it.waiting = true; it.reset = () => label(READ);
            label(STOP_READ);
            it.set({
                changed: (state) => { if (state === 'idle' && it.card === cardId && !it.waiting) { it.card = null; it.reset = null; label(READ); } },
                noVoice: () => { cancel(it); noVoice(); },
            });
            void it.reader.ready().then((ok) => {
                if (it.card !== cardId || !it.waiting) { return; }      // cancelled during the wait, or another card's press
                it.waiting = false;
                if (!ok) { cancel(it); noVoice(); return; }
                const card = doc.getElementById(cardId);
                const blocks = card && !card.hidden ? it.cardBlocks(win, card) : [];
                if (!blocks.length) { cancel(it); return; }
                it.reader.read(blocks);
            });
        };
        return btn;
    }
    /** The paid re-test's strip (LMS_DESIGN §8 L3; src/sim/outboxHost.ts RetestWiring.draw): drawn only from the host's
     *  `retest-ui` message, which is never sent while features.retest is off, so the panel holds no strip and no button
     *  then. `m`: {button: {label} | null, waiting: "1 waiting" | "", held: [{id, level, text}] (why a waiting item was not
     *  sent), items: [{id, level, text, mark, sendAgain, openings, rid}] (openings: its openings copies' state; rid: a
     *  result's evidence id, shown with a *Copy* button that posts the item's id, act `copy`: badge7c), buy: [{purpose,
     *  label}]}. Every press posts `challenge-retest` with its act; every text is set with textContent. */
    function retestStrip(doc, el, post, m) {
        let box = doc.getElementById('rtStrip');
        if (!m || typeof m !== 'object') { return box; }
        if (!box) {
            box = el('div', { class: 'card ref', id: 'rtStrip', role: 'region', 'aria-label': 'Re-test' });
            const card = doc.getElementById('chCard');
            if (card) { card.after(box); } else { doc.body.append(box); }
        }
        box.textContent = '';
        const row = el('div', { class: 'row' });
        if (m.button && typeof m.button.label === 'string') {
            row.append(el('button', { class: 'btn', id: 'rtSend', type: 'button', title: 'Send your last challenge run to EVN for a re-test (a voucher or paid code is asked)', onclick: () => post({ type: 'challenge-retest', act: 'send' }) }, m.button.label));
        }
        for (const b of Array.isArray(m.buy) ? m.buy : []) {
            if (b && typeof b.purpose === 'string' && typeof b.label === 'string') { row.append(el('button', { class: 'btn', type: 'button', 'data-buy': b.purpose, onclick: () => post({ type: 'challenge-retest', act: 'buy', purpose: b.purpose }) }, b.label)); }
        }
        box.append(row);
        const waiting = el('div', { class: 'row', id: 'rtWaiting', role: 'status' });
        waiting.textContent = typeof m.waiting === 'string' ? m.waiting : '';
        waiting.hidden = !waiting.textContent;
        box.append(waiting);
        for (const h of Array.isArray(m.held) ? m.held : []) {
            if (h && typeof h.id === 'string' && typeof h.text === 'string') { box.append(el('div', { class: 'row', 'data-held': h.id }, `${String(h.level || '')}: not sent yet: ${h.text}`)); }
        }
        for (const it of Array.isArray(m.items) ? m.items : []) {
            if (!it || typeof it.id !== 'string') { continue; }
            const line = el('div', { class: 'row', 'data-item': it.id });
            line.append(el('span', {}, `${String(it.level || '')}: ${String(it.text || '')}${it.mark ? ` (${String(it.mark)})` : ''}`));
            if (it.sendAgain === true) { line.append(el('button', { class: 'btn', type: 'button', onclick: () => post({ type: 'challenge-retest', act: 'again', id: it.id }) }, 'Send again')); }
            box.append(line);
            if (typeof it.openings === 'string' && it.openings) { box.append(el('div', { class: 'row', 'data-openings': it.id }, `Who opened it: ${it.openings}`)); }
            if (typeof it.rid === 'string' && it.rid) {
                const rid = el('div', { class: 'row', 'data-rid': it.id });
                rid.append(el('span', {}, 'Result id: '), el('code', {}, it.rid),
                    el('button', { class: 'btn', type: 'button', 'aria-label': 'Copy the result id', title: 'Copy the result id (a badge voucher for this result names it)', onclick: () => post({ type: 'challenge-retest', act: 'copy', id: it.id }) }, 'Copy'));
                box.append(rid);
            }
        }
        return box;
    }
    /** stops a card's reading (Close, a new job): only when it is that card's */
    function stopReading(doc, cardId) {
        const it = doc.defaultView.__evnCardReader;
        if (it && it.card === cardId) { cancel(it); }
    }

    root.EVNCard = { ChallengeCard, CheckCard, goalText, verdictSaid, ENDS, region, sayer, parseBox, poseText, poseSentence, wrap180, reportSentences, ballLine, startWords, whyText, noWheelText, PARTS, partsText, readButton, stopReading, runPlan, PIC, retestStrip, calibrationText, NO_VOICE, NO_VOICE_LINE };
})(typeof self !== 'undefined' ? self : this);
