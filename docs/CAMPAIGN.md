# Campaign and scene sheets

Generated from src/story.js and the scenes table in src/main.js. Edit the sources and run `node tools/document-campaign.mjs`. Keep interpretation in [Design](DESIGN.md).

51 objectives. IDs are zero-based save positions. Coordinates are X, Z in world units. Times are seconds. Automatic triggers ignore the default hold value. Waves count regular enemies before bosses and summons. Dialogue is preserved verbatim, including text defects.


## 1. The torch

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 0 | Read the tracks in the mud | 0, 29 | tracks · Hold 0.6 s | You — Bare feet. The left heel hardly touches the ground. Seya still has that thorn. |
| 1 | Recover the clay elephant | 0, 24 | toy · Automatic | You — I made this for her. She made me promise to mend the leg when we got home. |
| 2 | Inspect the torn cloth | -6, 22 | rag · Hold 0.6 s | You — A strip of her blue skirt. Three knots. Our signal to stay quiet. |
| 3 | Listen at the old bell | -8, 16 | bell · Hold 0.6 s | A voice in the reeds — ?Ring it! I cannot see you!? Seya knows what three knots mean. Do I answer? |
| 4 | Cross the clearing | 0, 17 | walk · Bell Keeper + 1 or 3 | You — The thing in the reeds knew her voice. It didn?t know our signal. |
| 5 | Search the abandoned camp | 8, 20 | camp · Hold 0.6 s | You — Two bowls. One still warm. A trail of rice leads north. |
| 6 | Follow the scattered rice | 8, 12 | rice · Hold 0.6 s | Seya?s whisper — ?If we get separated, light the way home.? That was the last thing she said. |
| 7 | Light a beacon for Seya | 3, 9 | beacon · Hold 1.25 s | You — One light for the path. Two for home. Now she?ll know where to find me. |
| 8 | Light the second beacon | -3, 9 | beacon · Hold 1.25 s | You — Across the water, a little light blinks twice. She saw me. |
| 9 | Get inside the house | 0, 3 | door · Automatic | You — Three knocks. I almost answer. Then I hear my own voice asking to come in. |

## 2. The house

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 10 | Light candle 1 of 4 | -4, 3 | wax · Hold 0.5 s | You — A child’s mat. |
| 11 | Light candle 2 of 4 | -4, -3.6 | wax · Hold 0.5 s | You — A loom left threaded. |
| 12 | Light candle 3 of 4 | 4, -3.6 | wax · Hold 0.5 s | You — Four hands carved around one stone. |
| 13 | Light candle 4 of 4 | 4, 3 | wax · Hold 0.5 s | You — Rice gone black. They left during supper. |
| 14 | Sweep the floor | 1.2, 1.8 | dust · Hold 1.6 s | You — A little less of the dark. |
| 15 | Clear the leaves | -2.6, 0 | dust · Hold 1.6 s | You — A healer’s notebook. Someone tore out the last pages. |
| 16 | Stack the firewood | 3, 0.2 | wood · Hold 1.6 s | You — Enough wood for one night. |
| 17 | Light the hearth | 0, -3 | fire · Hold 1.2 s | You — I will make this place hold. |
| 18 | Sleep until morning | -3, 1.8 | sleep · Hold 1.5 s | You — In my dream a great stone cracks. |

## 3. The first day

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 19 | Gather wild fruit | 7, 10 | fruit · Hold 0.6 s | You — The sun is warm. I had forgotten. |
| 20 | Collect firewood | 10, 6 | wood · Hold 0.6 s | You — Claw marks, higher than my head. |
| 21 | Draw water from the well | 9, -8 | well · Hold 0.6 s | You — The great tank is cracked, but the well still answers. |
| 22 | Bar the west shutter | -6.4, 0 | seal · Hold 1.4 s | You — One side safe. |
| 23 | Bar the east shutter | 6.4, 0 | seal · Hold 1.4 s | You — The house is ready. |
| 24 | Bar the door before dark | 0, 7 | seal · Hold 1.4 s | You — Let them knock. |

## 4. The first neighbour

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 25 | Lift the fallen beam | 9.5, -12 | rescue · Hold 2 s | Gurunnanse — Thank you, child. I used to heal people here. |
| 26 | Bring herbs for his wounds | 7, -10 | fruit · Hold 1.4 s | Gurunnanse — Those four hands in your book… where did you see them? |

## 5. The village grows

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 27 | Welcome the family | -8, 9 | npc · Hold 0.6 s | Mother — We saw your smoke. My little one has not slept in four nights. |
| 28 | Recruit the hunter | -9, -8 | npc · Hold 0.6 s | Hunter — Ha! A fire, a roof, and nobody has eaten me yet. I’m staying. |
| 29 | Help the potter | 8, 13 | npc · Hold 0.6 s | Potter — No wheel. I make bowls with my thumbs. They hold water. |
| 30 | Plant rice with the family | -10, 14 | farm · Hold 2 s | Mother — The first green shoots. |

## 6. The first shrine

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 31 | Raise a shrine | 0, -9 | shrine · Hold 2.5 s | Gurunnanse — Whose name will we call? |
| 32 | Offer the first rice | 0, -7.6 | choice · Hold 0.6 s | Gurunnanse — Rain falls on our field alone. Choose who watches over us. |

## 7. The forest has eyes

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 33 | Track Seya’s voice | -13, -23 | walk · Thorn Sister + 4 | Seya — This way. Don’t be afraid. She only looks angry. |
| 34 | Face Kuveni | -23, -28 | queen · Hold 0.6 s | Kuveni — Your axes cut my grove. Will you protect what remains? |
| 35 | Bring Seya home | -20, -25 | child · Hold 0.6 s | Seya — The trees are not angry. Only tired. |
| 36 | Return to the village with Seya | 0, 9 | walk · Automatic | You — Our smoke is still rising. |

## 8. Water and stone

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 37 | Meet the Naga King | 25, -20 | naga · Hold 0.6 s | Naga King — Grain for the river. Keep my water clean, and it will keep you. |
| 38 | Build the river temple | 21, -12 | temple · Hold 3 s | You — The waters draw back. We are a settlement now. |

## 9. The first army

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 39 | Muster the village guard | 9, 14 | npc · Hold 2 s | Hunter — The dead are on the road. Tell us where to stand. |
| 40 | Defend the road | 0, 22 | fight · Waves 4 / 5 / 6 / 3 | Hunter — They fall back. Count the living. |
| 41 | Answer the voices offering help | -7, 17 | pact · Hold 0.6 s | Maha Sona — I will lend you my teeth. Or take the Golden Mouth’s grain. Choose. |

## 10. The healer’s secret

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 42 | Confront Gurunnanse | 8, -8 | npc · Hold 0.6 s | Gurunnanse — I broke the stone to save my daughter. She died anyway. |
| 43 | Find the torn page | 0, 2.6 | page · Hold 0.6 s | You — The Hollow One wore my face. It has taken Seya. |

## 11. War of the shards

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 44 | Win the human shard | -24, 15 | fight · Waves 3 / 4 / 4 | You — Another piece of the oath burns in my palm. |
| 45 | Win the yaksha shard | 22, 11 | fight · Waves 4 / 5 / 5 | You — Another piece of the oath burns in my palm. |
| 46 | Win the naga shard | 42, -20 | fight · Waves 5 / 6 / 6 | You — Another piece of the oath burns in my palm. |
| 47 | Win the deva shard | 0, -30 | fight · Waves 6 / 7 / 7 | You — Another piece of the oath burns in my palm. |
| 48 | Break the moat guard | 0, -35 | fight · Waves 5 / 5 | Potter — I brought burning oil. Go. |
| 49 | Storm the stairs | 0, -41.5 | fight · Waves 5 / 6 | Mother — You fed my child. I will hold this step. |

## 12. The fifth oath

| ID | Objective | X, Z | Trigger | Speaker and line |
| --- | --- | --- | --- | --- |
| 50 | Face the Hollow One | 0, -50 | final · Waves 4 / 5 / 2 | The Hollow One — Give me the shards. I will give you every life you lost. |

## Automatic scenes

Each shot lists the camera subject, speaker and subtitle in playback order.

### The night I woke (opening)

- **hero** · You — I woke with mud in my mouth. My hand was still closed around hers.
- **tracks** · You — Only it was empty. Seya? Can you hear me?
- **hero** · A voice like Seya — Can you hear me?

### Three knots (rag)

- **hero** · Seya — If we lose each other, tie one knot for the road.
- **bell** · Seya — Two for water. Three if something is listening.
- **hero** · You — She made me practise until I could do it in the dark.

### The missing page (rescue)

- **healer** · Gurunnanse — I had a daughter once. She drew a bird on every page of my book.
- **hero** · You — Who tore the last page out?
- **healer** · Gurunnanse — I did. I could not bear to see the last bird.

### Counting fingers (family)

- **mother** · Mother — Every night I count his fingers. The one who came to our door had eleven.
- **child** · Mother — This one has ten. Will you leave a lamp burning?
- **hero** · You — All night. I promise.

### The long way home (child)

- **seya** · Seya — She taught me the names of the trees we cut down.
- **kuveni** · Kuveni — Ask her which one used to stand where your house is.
- **hero** · You — We took the long way home. She named every stump.

### A borrowed face (page)

- **hero** · You — I found a paper bird on the sleeping mat.
- **healer** · Gurunnanse — What did she tell you before she left?
- **hero** · You — She asked why I had come home twice.
