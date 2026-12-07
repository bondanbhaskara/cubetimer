# Cube Timer

Cube Timer is a speedcubing timer you can use with a keyboard, a touchscreen, recorded times from a physical timer, or a GAN Bluetooth smart cube. It runs in the browser and includes session statistics, move-by-move replays, CFOP splits, algorithm drills, a metronome, and an optional AI coach.

- [Get started](#get-started)
- [Time a solve](#time-a-solve)
- [Connect a GAN smart cube](#connect-a-gan-smart-cube)
- [Analyze and replay a smart-cube solve](#analyze-and-replay-a-smart-cube-solve)
- [Practice algorithms](#practice-algorithms)
- [Read History & stats](#read-history--stats)
- [Configure the AI coach](#configure-the-ai-coach)
- [Manage sessions and backups](#manage-sessions-and-backups)
- [Use the metronome and color schemes](#use-the-metronome-and-color-schemes)
- [Keyboard shortcuts](#keyboard-shortcuts)

## Get started

Use an HTTPS-hosted copy of the app, or use Git and Python 3 to run a local copy.

```bash
git clone https://github.com/bondanbhaskara/cubetimer.git
cd cubetimer
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [http://localhost:8080](http://localhost:8080). There is no build step. You can also double-click `index.html` for manual timing. For Bluetooth, use localhost or HTTPS in a browser and on a platform with Web Bluetooth support. [Chrome Web Bluetooth requirements](https://developer.chrome.com/docs/capabilities/bluetooth#before-we-start)

Choose a **Puzzle** and **Session** in the top bar. The default session is **3x3**. To explore example charts before recording a solve, select **Settings → Add demo session**. It creates a separate session with 420 example times.

## Time a solve

1. In **Timer**, apply the scramble at the top of the screen. Use the previous and next arrows to browse scrambles, **Copy** to copy the current scramble, or **Edit** to enter your own.
2. Hold **Space** or touch and hold the timer until the display turns green. Release to start.
3. Press a key, click, or tap to stop and save the result. Press **Esc** to cancel an active attempt.
4. Use **OK**, **+2**, or **DNF** under the timer to change the last result. Use **Note** or **Delete** to edit or remove it. Select any row in **Solves** to open its details, change the penalty, add a comment, or copy the result and scramble.

Cube Timer generates scrambles for 2x2 through 7x7, 3x3 One-Handed, 3x3 Blindfolded, Pyraminx, Skewb, Megaminx, and Clock. Use **Settings → Scramble preview** to show or hide the NxN sticker net. The scrambles use random moves for practice. Official WCA scrambles use a separate generator.

### Inspection and timer settings

- Turn on **Settings → Inspection → WCA 15 s**. Press and release **Space** or tap the timer once to begin inspection, then hold and release as usual to start the solve. The optional beeps sound at 8 and 12 seconds. The timer applies **+2** at 15 seconds and records **DNF** at 17 seconds.
- Set **Hold before start** to none, 0.3 s, or 0.55 s. Use **While solving show** to display the running time, whole seconds, or the word **solving**.
- Set **Precision** to 0.01 s or 0.001 s.

### Enter a time from a physical timer

In **Settings → Input method**, select **Type times in**. Enter a result and press **Enter** to save it to the current session. Examples include `12.34`, `1234` for 12.34 seconds, `1:02.34`, `DNF`, and `12.34+` for a raw time of 12.34 seconds with a +2 penalty.

## Connect a GAN smart cube

### Pair a GAN iCarry 4

1. Open Cube Timer at localhost or over HTTPS in Chrome or Edge with Web Bluetooth enabled. Turn on Bluetooth in the operating system.
2. Close CubeStation and other apps using the cube. Rotate the white face to wake the iCarry 4. [GAN iCarry 4 manual and product page](https://www.gancube.com/products/gan-i-carry-4-smart-cube)
3. Select a **3x3** or **3x3 One-Handed** session. In **Settings → Input method**, select **Timer (Space / touch)**.
4. Select **Connect smart cube → Choose cube**, then select the GAN device and click **Pair** in the browser’s picker. If the browser cannot read the address, enter the cube’s six-byte Bluetooth address and select **Continue pairing**. In Chrome, use **Copy link** and paste `chrome://bluetooth-internals/#devices` into a new tab’s address bar. On macOS, use the Terminal instructions in the pairing dialog to find the hardware address. Other browsers show the [GAN Bluetooth address guide](https://gist.github.com/afedotov/52057533a8b27a0277598160c384ae71). Cube Timer remembers the address in this browser after it reads the cube successfully.
5. Wait for the cube name and the **Live cube** 3D view to appear. Open **Cube info** to read the battery and hardware details the cube reports. Use **Refresh device info** to request them again.

The live view animates layer turns as you scramble and solve. Drag or swipe to see other sides. With the view focused, use the arrow keys to rotate. Press **Home** or select **Reset cube view** to return to white on top and green in front.

The connection uses [gan-web-bluetooth 3.0.2](https://github.com/afedotov/gan-web-bluetooth), loaded from jsDelivr. The driver detects GAN Gen2, Gen3, and Gen4 Bluetooth services. Software checks used simulated GAN notifications. Physical pairing with an iCarry 4 is still unverified.

### Record a smart-cube solve

1. Begin with the physical cube solved. Hold it with **white on top** and **green in front** to follow the displayed notation. The guide highlights the next turn, marks completed moves, and fills the progress bar as you go. For a double turn such as `R2`, either direction works.
2. If you turn away from a recognized scramble position, follow the **Undo** instruction. If you connect while scrambled and the app cannot identify the position in the scramble, solve the cube to start again.
3. When the display says **Scramble matched**, turn the cube to start solving. If inspection is enabled, it starts when the scramble matches and the first solve turn ends inspection.
4. The turn that solves the cube stops the timer and saves the result and move timeline. The recap shows the four CFOP splits, total quarter turns, average TPS, and a turning-speed graph. Swipe the on-screen 3D cube or turn a face on the connected cube to dismiss it. Press **Esc** during a solve to abort an attempt. Select **Disconnect cube** to return to manual timing.
5. If the cube cannot finish the attempt, for example after a pop or when the live view no longer matches the physical cube, press **Space** to stop the timer. The attempt is saved as **DNF** with the elapsed time and no move timeline. Select **OK** under the timer to keep the time if the cube was solved.

If the physical cube is solved and the live preview shows a different state, open **Cube info → Set cube as solved**. Keep the cube still while it confirms the reset. The scramble guide restarts at the beginning of the current scramble.

The timer prefers cube timestamps. It estimates clock drift from multiple turns and uses a median slope to reduce the effect of delayed Bluetooth notifications. It uses browser timing when needed and marks interpolated timestamps in the replay. The iCarry 4 has a replaceable battery and lacks a gyroscope. [iCarry 4 hardware details](https://acubemy.com/blog/gan-icarry-4-review)

| What you see | What to try |
| --- | --- |
| **Connect smart cube** is missing | Select **3x3** or **3x3 One-Handed** and switch the input method to **Timer**. |
| The browser cannot use Bluetooth | Open the app on localhost or HTTPS in a supported browser. Check OS Bluetooth permissions and adapter availability. |
| The picker cannot find the cube | Close CubeStation, wake the cube again, and keep it near the computer or phone. |
| The cube connects but the app cannot read its state | If still connected, open **Cube info → Resync cube state**. If pairing fails with the wrong address, choose **Use a different address** and enter the correct one. |

## Analyze and replay a smart-cube solve

From **Solves**, select a recorded smart-cube result. You can also select its dot on the **History & stats** progress chart.

- **Smart cube analysis** shows quarter turns, average turns per second (TPS), longest gap between turns, and inspection time when recorded.
- **Turning speed** plots quarter turns per second over elapsed solve time, smoothed over a one-second window. Color bands mark the inferred Cross, F2L pairs 1–4, OLL, and PLL when they have elapsed time. The cursor follows playback and scrubbing.
- **Inferred CFOP splits** shows time, quarter turns, initial pause, and execution for Cross, F2L total and each of the four pairs, OLL, and PLL. The app splits at the first aligned cross and the first time each number of F2L slots is solved with that cross. Pairs already in place can share a checkpoint. Initial pause is the gap before the first turn of a phase. Execution is the rest of that phase’s elapsed time.
- **OLL and PLL cases** shows the detected case diagram, a recommended algorithm, and stats from this solve and earlier attempts. Select **Drill** to practice the pictured setup in the timer. **AUF only** means the last layer only needed alignment. [57 OLL cases](https://www.cubeskills.com/uploads/pdf/tutorials/oll-algorithms.pdf), [21 PLL cases](https://www.cubeskills.com/uploads/pdf/tutorials/pll-algorithms.pdf)
- **Solve replay** animates the recorded turns on a 3D cube. Drag, swipe, or use the arrow keys on the cube to rotate the view. Play at 0.5×, 1×, or 2×, scrub the timeline, step one turn at a time, or select a phase name to jump to its end.
- **Copy replay link** includes the scramble, move timeline, and result in the URL fragment. Open or share it using an address where the recipient can reach the app. A `localhost` link works on the machine serving it. The replay link omits comments and session names.

## Practice algorithms

1. In a **3x3** or **3x3 One-Handed** session with **Timer** input, select **Algorithm drills**.
2. Choose any of the **57 OLL** or **21 PLL** cases, or select **Custom algorithm**. Recommendations use outer-face turns so the smart cube can guide the setup. Custom algorithms accept up to 100 turns using `U R F D L B`, with primes such as `R'` and doubles such as `U2`.
3. Select **Start drill**. Cube Timer reverses the algorithm to generate the setup. Scramble to that state, solve the case, then repeat from the same setup. Repetitions have a dedicated session. Use a connected smart cube to record moves for analysis, or time repetitions manually.
4. Select **Exit drill** to go back to a regular session. Use the **Session** selector to revisit the saved drill.

After recording smart-cube solves, expand the **OLL cases** or **PLL cases** table under **History & stats → Smart cube performance**. Each case has a diagram and a **Drill** button for the recommended sequence. **Training focus** uses a sequence from your own recorded solves. [Algorithm data adapted from cfop-tracker](https://github.com/linluiben/cfop-tracker/blob/130d32b055be06bad2e1b498f929d0ac67f1d057/js/algs.js)

## Read History & stats

Select **History & stats** in the top bar or **Charts →** in the solves panel. Pick a **Range** to report all solves, today, the last 7 or 30 days, or the last 12, 50, 100, 500, or 1,000 solves in the current session.

| Section | How to use it |
| --- | --- |
| **Summary** | Compare solve count, DNF rate, best times, mean, median, middle 50%, consistency, and estimated change in time per 100 solves. |
| **Progress** | Inspect individual solves and rolling ao5, ao12, and ao100. Toggle series in the legend. Hover over a point or focus the chart and use **← / →** to inspect results. Select a point to open that solve. |
| **Distribution** | Use automatic histogram bins or choose **Bin width**. Read the mean, median, and P10–P90 strip. The table shows counts, shares, and the cumulative share below each time threshold. Hover over a row or bar to highlight its counterpart. |
| **Percentiles & spread**, **Averages**, **By day** | Review spread, current/best/worst rolling averages, and daily results. Rolling averages are shown by the date or solve where the window ends. |
| **Smart cube performance** | Review completed smart-cube solves, average TPS and quarter turns, longest gaps, inferred phase and F2L pair averages, and X-cross frequency. Expand the OLL and PLL tables to see every case with its count, average turns and time, best time, pause, and execution in the selected range. |

The **Timer** tab shows current and best single, mo3, ao5, ao12, ao50, ao100, and ao1000 as results become available. Select a time or average there to inspect its solves. A mean of three uses all three results. Averages trim the fastest and slowest 5%, rounded up on each end. An average is DNF if it has more DNFs than the number of results trimmed from the slow end.

## Configure the AI coach

### Connect directly from the browser

On the hosted Cube Timer page, open **Settings → AI coach**. Enter an OpenAI-compatible provider URL and a token intended for browser use, then select **Connect**. If the provider lists a single model, Cube Timer selects it. Otherwise, choose or enter the model ID. The provider must allow requests from the page’s origin through CORS. Cube Timer restores the connection after a reload using a cookie for the provider URL and model, and browser storage for the API token. When editing the connection, leave the token blank to reuse it for the same provider URL. Select **Disconnect browser** to clear the saved connection.

### Use the local coach server

The local coach server uses Node.js 22 or later and an OpenAI-compatible **Chat Completions** provider. Stop the Python server if it is running, then start the coach server with `node server.cjs` from the repository. Open [http://localhost:8080](http://localhost:8080) using the same address as your previous local session to keep access to its browser storage.

Open **Settings → AI coach**, enter the provider URL, exact model ID, and API token, then choose **Save settings**. The provider URL can be an HTTPS base URL such as `https://api.openai.com/v1` or a full endpoint ending in `/chat/completions`. A loopback provider can use HTTP and an empty token if it accepts unauthenticated requests. The settings stay in server memory until the server restarts or you select **Clear saved settings**.

You can also supply defaults through the server environment. Settings saved from the web override these defaults for the current server run.

- `CUBETIMER_COACH_API_URL` accepts an HTTPS base URL such as `https://api.openai.com/v1` or the full endpoint ending in `/chat/completions`. A provider running on loopback can use HTTP, for example `http://127.0.0.1:11434/v1`.
- `CUBETIMER_COACH_MODEL` is the exact model ID from the provider.
- `CUBETIMER_COACH_API_TOKEN` is the provider token. A loopback provider that accepts unauthenticated requests can leave it unset.

With a provider connected, choose **Analyze with AI** in the smart-cube solve recap or open a recorded solve. The coach can discuss pacing, phase efficiency, and equivalent reductions in recorded same-face turns. For session-wide feedback, open **History & stats → AI practice review** and select **Get AI advice**. Ask a follow-up in the same dialog to continue the conversation.

Use **Settings → Coaching preferences** to save your solving method, the cross colors you use, and what you want to work on. Choose one color, several, or **All colors**. Cube Timer stores these preferences in your browser and includes them in every AI review.

Use **History & stats → Bulk AI review** to select up to 50 solves in the current range. Check individual solves or select the latest 50 available. Choose **Solve times only** to share final results, including +2 penalties and DNFs. Choose **Solve times, CFOP timings, and OLL and PLL algorithms** to also share phase timings, detected OLL and PLL case names, and the actual moves recorded in those two phases of selected completed smart-cube solves. Select **Review selected solves** to check what will be shared, then select **Get AI advice**.

Each review links to a CubeSkills tutorial and uses its topic to suggest a practice drill or goal. For CFOP, the coach prioritizes a transition when the initial pause accounts for at least half of its phase time. Otherwise it uses the longest timed phase. For other methods or when no timed CFOP splits are available, it links to the general practice module. Some videos require a free or Premium CubeSkills account. [CubeSkills 3×3 tutorials](https://www.cubeskills.com/categories/3x3)

The configured provider receives the selected solve data and saved coaching preferences. Single-solve analysis includes recorded face turns. The detailed bulk option shares recorded last-layer moves. Follow-ups include the recent chat messages, and the conversation lasts while the review is open. The app omits scrambles, saved comments, session names, and Bluetooth identifiers from the metrics. In local server mode, the provider token stays on the server after you save settings. Provider usage charges may apply.

The included server listens on loopback for personal use. A public deployment that supplies a shared provider can use an authenticated, rate-limited same-origin `POST /api/coach` endpoint. The first request sends a metrics object. Follow-ups send `{ metrics, conversation }` with alternating assistant and user messages. The endpoint returns `{ "advice": "…" }` with an optional `lesson` object containing a CubeSkills tutorial `title`, `url`, and `access` (either `"free account"` or `"premium"` when applicable).

## Manage sessions and backups

- Use the **Session** selector to switch between histories. Use **Manage sessions** in the top bar to create, rename, or delete a session. Each session tracks one puzzle. The **Puzzle** selector switches to or creates a regular session for the selected puzzle.
- **Settings → Export all (JSON)** saves a backup of sessions, solves, comments, move timelines, drill configurations, and app preferences. **Settings → Import…** adds the sessions from a Cube Timer export alongside the current sessions.
- **Settings → Clear current session** removes the solves in the selected session after confirmation. **Settings → Add demo session** gives you practice data to explore the charts.

Timer data, analysis, and drills are processed in the browser. Saved data uses localStorage for the current browser profile and app address. Export a backup before clearing browser storage or moving to a different browser or address.

## Use the metronome and color schemes

### Metronome

Select the metronome icon in the top bar, then press the play button. You can also press **M** when the timer is idle. Hiding the panel keeps the metronome playing, including while viewing History.

- Set **30–300 BPM** with the slider, the −/+ buttons, a typed number, or repeated presses on **Tap**. The beats-per-second readout helps you practice a steady turning rate.
- Under **Options**, choose a click, beep, or wood block sound, set volume, and accent every 2, 3, 4, or 6 beats.
- Enable **Auto-play during solves only** to start the beat with a solve and stop it when the solve ends. The app schedules clicks using Web Audio.

### Color schemes

Use the half-circle icon in the top bar for live previews, or select **Settings → Color scheme**. Choose **Basic**, **Pro**, **Homebrew**, **Ocean**, **Grass**, **Red Sands**, **Man Page**, **Novel**, or **Silver Aerogel**. **Match system light/dark** follows your OS using Basic or Pro.

**SpeedStacks** shows an LCD-style display. **Competition** uses an oval blue bezel and fixed-width red LED digits. Both styles show red while holding and green when ready.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| **Space** | Hold and release to start manual timing. With inspection enabled, press and release once to start inspection. During a smart-cube solve, press to stop the timer and save a DNF. |
| **Esc** | Cancel an active timing attempt. |
| **M** | Start or stop the metronome when idle. |
| **Alt+1**, **Alt+2**, **Alt+3** | Set the last solve to OK, +2, or DNF. |
| **Alt+Z** | Delete the last solve after confirmation. |
| **← / →** | Step through solves when the progress chart is focused. |

## Development

Use a recent version of Node.js to run the regression tests.

```bash
node --test tests/*.test.cjs
```

The app loads directly from [index.html](index.html). [scramble.js](js/scramble.js) generates scrambles and models sticker states, [smart-cube.js](js/smart-cube.js) handles GAN Bluetooth, and [smart-analysis.js](js/smart-analysis.js) handles timing and CFOP analysis. [ai-coach.js](js/ai-coach.js) handles browser connections and requests to the optional coach relay in [server.cjs](server.cjs). Both use [coach-core.js](js/coach-core.js) for lesson selection and provider requests. [app.js](js/app.js) connects these features to browser storage and the interface. [stats.js](js/stats.js), [charts.js](js/charts.js), and [metronome.js](js/metronome.js) provide their respective engines.

Timer digits use DSEG7 Classic Bold Italic by keshikan under the [SIL Open Font License](fonts/DSEG-LICENSE.txt). The interface uses Roboto from Google Fonts.
