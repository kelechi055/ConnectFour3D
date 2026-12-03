# Connect Four — Table for Two

A browser-based JavaScript class project. Iteration 1 uses CSS depth for a tabletop look; the board remains the standard 7 columns by 6 rows.

## Classroom setting

The “After Class” environment is inspired by the team's real classroom photographs: cream cinderblock walls, chalkboards, a ceiling projector, patterned office chairs, and cream desks with inset monitors. A generated background plate is combined with the live CSS board, hand, shadows, paper player cards, and an HTML scoreboard aligned to the projector screen. The projector updates scores, turns, round results, and match winners. The scene remains on one page and supports the existing mouse and keyboard controls.

The background is bundled locally at `assets/classroom-room.png`; there are no runtime image generation calls. Its creation prompt is saved in `assets/classroom-art.json`. Original reference photographs are not bundled with the app.

## Run

Open `index.html` directly in your browser, or run `node server.js` and visit http://localhost:3000.
No installation is required. Optional Google Fonts fall back to local fonts when offline.

## Play

**Customize your chips** on the paper menu opens Chip Studio. Both players can independently choose their rim color and one of five illustrated designs: LeBron James, Lamar Jackson, Fortnite, Roblox Bacon Head, and Roblox Bacon Woman. Upload a PNG/JPG/WebP under 5 MB for your own design; images stay in the current browser session and are not sent to a server. Choices appear in previews, held chips, falling chips, and placed discs, including the bot's chips. Red and Yellow remain the logical player names regardless of cosmetic rim color.

Choose **1 Player** for human versus bot, or **2 Players** to share the keyboard. In bot mode you are Red and move first each round; the computer is Yellow. Select **Easy** for random legal moves or **Smart** for an immediate win, otherwise an immediate block, otherwise a random legal column. Smart randomly chooses among equally valid winning/blocking moves. The bot varies its thinking delay, hand speed and pause before releasing the chip. It follows the same rules, and gameplay keys cannot take over its turn. Reduced-motion mode skips the bot's hand travel.

Select **2 Players**. Hold **Left/Right arrows** to move the hand gradually across the top; release to stop. Press **Space or Enter** to drop into the nearest highlighted column. Press **1–7** to drop directly into a numbered column. The mouse does not aim or drop discs. The held chip matches the current player's color. Red starts. Discs fall to the lowest empty cell, and a full column does not consume a turn. Input pauses during each falling animation. **New match** clears the board and score; **Back to table** returns to the menu. Starting from the menu begins a fresh game.

The hand stops at the left and right edges. Arrow movement stops when dropping, restarting, leaving the game, or switching away from the window. The complete scene scales to the available window size so the menu and game fit without page scrolling.

The paper menu offers **Best of 1, 3, or 5**: first to 1, 2, or 3 wins. Draws do not count, and Red starts every round. Scores appear above the board. After a round, **Next round** keeps the score and clears the board. It disappears when a player wins the match. **New match** resets the score and board using the selected match length; returning to the menu lets you change it.

A round win triggers a brief, small confetti burst near the board. Winning the match triggers a larger celebration in the winner's color and a champion banner. In Best of 1, the first round also wins the match, so it gets the large celebration. Draws do not celebrate. Effects clear on Next round, New match, or Back to table. Reduced-motion mode shows a gently fading winner notice without flying confetti.

Four connected discs horizontally, vertically, or diagonally end the round immediately. The winning line is highlighted; all further moves are rejected until the next round or new match. A full board without a winner is a draw. Visual depth uses CSS perspective, a thick board cabinet, transparent recessed holes, and a shaded SVG hand; it is not a WebGL scene.

## Tests

Run `node --test` (or `npm.cmd test` on Windows). Tests use Node's built-in test runner with no dependencies.

Manual interface checks:

1. Open the page, select 2 Players, and confirm 42 empty cells and Red's turn.
2. Press 1 twice: Red lands at the bottom and Yellow directly above it.
3. Fill that column with six moves. A seventh attempt shows a full-column message and preserves the turn; another column still works.
4. Use Start over: the board clears and Red starts. Return to the menu and start again.
5. Resize to a narrow mobile window; verify the board and controls fit. Use Tab and Enter to operate the menu and column buttons.
6. Hold an arrow: the hand moves gradually and stops on release. Space/Enter drops into the highlighted column. Verify that mouse movement and clicks do not aim or drop. Number keys still drop directly, and repeated input during a fall cannot consume another turn.
7. Play columns **4, 4, 5, 5, 6, 6, 7** (keyboard numbering). Red wins; four cells highlight, the hand disappears, and keyboard/mouse moves no longer change the board. Start over restores Red's hand and an empty board.
8. Start over or return to the menu during a falling animation. No old chip or old result should appear in the new round.

## Files

- `game.js`: pure state and move validation; bottom row is index 0, columns are 0–6.
- `app.js`: rendering, menu, mouse and keyboard input.
- `styles.css`: notebook menu, tabletop background, board depth and responsive layout.
- `test/game.test.js`: state, gravity, turn, full-column and input validation tests.
- `server.js`: optional dependency-free local server.

## Next iterations

1. **Complete:** local two-player placement, turn handling, full-column rejection, basic tabletop interface and tests.
2. **Brought forward at request:** horizontal, vertical and both diagonal wins; draws; immediate game end. Both class reference sequences are tested for no earlier wins. Added mouse-controlled hand, falling chips and stronger CSS perspective.
3. Human versus computer: level 1 random legal column; level 2 immediate win, otherwise immediate block, otherwise random legal column.
4. Winning-line highlight, animation refinement, accessibility and final regression checks.

Rules remain the supplied class rules. No extra gameplay dimension or networked multiplayer is introduced.
