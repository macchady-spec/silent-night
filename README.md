# Silent Night — prototype v2

Play online: https://macchady-spec.github.io/silent-night/ (computer, iPad or phone held sideways)

## Touch controls (phones and iPads)
They switch on by themselves on a touch screen (or add `?touch` to the link).
- **House:** thumb stick moves (push it all the way to run) · **ACT** (hold for cookies and traps) · **RUN** · tap a gadget card to use it · 🦴/🌭 treat · top row: 📜 list, 📷 camera, ⏸ Freeze, 💤 Dream Dust · tap the objectives title to open it.
- **Flight:** stick steers and climbs · hold **BOOST** · **LAND**.
- **Street:** ◀ ▶ pick a house, then tap the card's buttons.
- **Chimney:** tap anywhere. **Belief Moment:** arrow buttons.
- **Packing:** tap the shelf to choose, tap the grid to place (tap a piece to pick it up), ⟳ rotates.
- **Head-to-head on one iPad:** Santa uses the left stick and buttons, Krampus the right.

Run locally: `python3 serve.py` → http://127.0.0.1:8820

## The night
1:00 a.m. to sunrise at 6:30. Two towns: Halifax (Lighthouse Lane) and Moncton (Magnetic Hill Road), with four families each.
Santa flies the sleigh between towns. Krampus (a shaggy green goblin) rides a beat-up sled with his dog Sprocket.
On a street, pick a house, go down the chimney, do the job, get out, and pick the next one. When you're done (or out of time), leave for the next town.
Getting busted costs 25 minutes and puts the whole street on alert, so the people left asleep there wake more easily.

## Packing the sleigh (start of every night)
Before take-off you have 90 seconds to fit items into a grid, like puzzle pieces. Whatever you pack is all you have that night.
- **Santa's sack (8×6):** the presents on the nice kids' letters, plus extra gadgets, dog biscuits (+1 treat per house) and candy canes (+25). The shelf holds every kind of present, so you have to check the letters to pick the right ones. Forget one and that kid can't get their wish.
- **Krampus's sled (7×6):** loot sacks (each one carries 2 raids), coal (1 per naughty stocking), a sock bundle (chains stay quiet all night), sausages, gadgets and candy canes.
- A load over 70% full is **heavy**: the sleigh cruises and boosts slower and climbs worse.
- Controls: WASD or arrows move · E/Enter place (or pick a piece back up) · R rotate · Q next item · F done. The mouse works too: click to place, right-click to rotate. In head-to-head each player packs on their own half of the screen (Krampus: Right Shift rotates, / picks the next item, Backspace finishes).

## Flight race (head-to-head)
In head-to-head, every trip to a town is a split-screen race: Santa's sleigh (WASD, Left Shift boost, E land) against Krampus's sled pulled by Sprocket (arrows, Right Shift boost, Enter land). The world and hazards are shared, and candy canes go to whoever grabs them first. The first to land gets +30 points and +20 candy canes. If you crash, the elves tow you in last.

## Head-to-head (2 players, 1 keyboard)
Pick **Head-to-head** on the main menu. Santa and Krampus sneak through the same house at the same time.

| | Santa | Krampus |
|---|---|---|
| Move / run | WASD / Left Shift | Arrows / Right Shift |
| Act (hold for cookies & traps) | E | Enter |
| Spy gadgets | 1 2 3 | 8 9 0 |
| Dog treat | T | P |

- Santa scores presents for nice kids (+40), nice stockings (+15) and Believers (+50).
- Krampus scores raids on naughty kids' presents (+35) and naughty stockings (+15).
- You race each other for the cookies (+30), the golden cane (+25), trap disarms (+10) and the stockings (first one there decides what goes in).
- Krampus can steal a present Santa already left (Santa −40, Krampus −30).
- You share one sleeping family, so either player's noise wakes the same people. A Jingle Decoy thrown near your rival sends the grown-ups their way.
- Getting caught costs −50 and puts you out of that house; escaping up the chimney is +20. A house ends when both players are out.
- The player with the most points at sunrise wins. The Elf Workshop is single-player only.

## Houses
Every family has its own floor plan (6 plans, some mirrored): Bungalow, Saltbox, Long Ranch, Cottage, Split-Level and Big Family Home. Rooms include kids' rooms, the parents' room, the living room with the fireplace, the kitchen, a bathroom, a den and a playroom.
Each house also has some of these:
- **Santa traps**: kids string jingle-bell tripwires across doorways. Hold E to disarm one (+10), or walk into it and wake the house.
- **Squeaky toys** on the floor (and a rubber duck in the bathroom).
- **Cats** wander around and meow at you if they see you. Biscuits don't work on cats; a Jingle Decoy or Sleepy Dust does.
- **One golden candy cane** hidden somewhere (+25).

## Elf Workshop (press U on the street)
Spend candy canes on upgrades that last all night: Soft Boots (40), Deep Pockets (60), Quick Hands (35), Elf Spyglass (30), Biscuit Tin (20).

## In a house (whole-house cutaway)
- **The Naughty or Nice List (L)**: Santa gives nice kids their present (read the letter on their desk first) plus treats in the stocking, and gives naughty kids coal. Krampus raids only the naughty kids. Touching a nice kid's things costs you.
- **Noise** wakes people (running, creaky boards, Krampus's chains until he wraps them in socks). Kids get up on their own to check whether Santa came, and parents make midnight snack runs.
- **Awake people see in a cone** drawn on the floor. Walls and big furniture block it.
- **Hide (E on a blue ring)**: wardrobes, the coat closet, the pantry, behind the couch or armchair, or under the kitchen table. Dogs can still smell you, so use a treat (T) or Dream Dust (F).
- Spotted by a parent: BUSTED. A nice kid gives Santa a Belief Moment. A naughty kid snaps a photo and wakes the parents.

- **Spy gadgets (one of each free per house; spares cost candy canes):**
  - **1 Camo Sack** (spare 20): you become a lumpy laundry bag for 18 s. People walk right past you as long as you don't move. Dogs still smell you.
  - **2 Sleepy Dust** (spare 15): a purple circle that lasts 25 s. Nobody inside it can be woken, and anyone awake who's in it, or walks into it, yawns and goes back to bed. Set it as a trap in a doorway.
  - **3 Jingle Decoy** (spare 10): throws a jingling toy the way you're facing. Everyone awake, the dog included, goes to check it out, so you slip away the other way.

Keys: WASD move · Shift run · E interact/hide · 1 2 3 gadgets · L list · C camera · Q Time Freeze (50) · F Dream Dust (30) · T dog treat

Debug: `?go=street|house|krampus|flight|chimney&s=0..1&h=0..3` · `lineup.html` shows every character.
