# The one-page design

Fill this in before any code. Keep it to one page: what does not fit is not in the game yet.

```
Name:
The verb (one word):
One sentence a stranger would say after ten seconds of play:

The loop (every ~10 seconds):
  the player ……… , then ……… answers, and ……… goes up (or down).
A game ends when:
What makes it harder as it goes:
Why play again (a best score, a seed of the day, a new thing every N points):

The numbers (these become the constants at the top of rules.js)
  name            first guess   unit        what it does when it goes up
  ------------    -----------   ---------   ---------------------------------
  player speed    6             units/s     easier to catch, harder to stop
  …

The targets (what "balanced" means for this game)
  a first game lasts              ……… to ……… seconds
  a careful player scores         at least ………
  a careless player still scores  at least ………
  nobody dies before              ……… seconds

Seen from (camera):          Controls on a phone:          Sound: three effects it cannot do without:
```

## From the page to the rules

- Every noun in the loop is a list or a number in the state.
- Every thing the player does is an action. If the list of actions is longer than three, cut.
- Every row of "the numbers" is a `const` with its unit in a comment.
- Everything the page must react to (a catch, a hit, the end) is an event the rules emit.
- `report()` holds what a player can see and nothing more: it is also what an agent reads.

## Difficulty that grows by itself

Tie the pressure to something the player earns (the score, the time survived), never to a
level number set by hand:

```js
const pace = 1.5 + s.score * 0.05              // the more caught, the faster they come
if (s.score % 5 === 0) s.shards.push(…)        // every five, one more
```

Start below what feels right. A first game that ends in eight seconds is never played twice.

## When the playtest says…

| The verdict | Usually means | Change |
|---|---|---|
| too short on most seeds | the pressure starts too high | a lower starting pace, a later first hazard, a grace period after a hit |
| too short on a few seeds | chance can put a hazard on the player at the start | a least distance for things that appear; a shield for the first second |
| too long | the pressure stops growing, or `advise` never makes a mistake | let pace grow without a ceiling; test with the worse player too |
| score too low | the good things are too far apart or too rare | more of them at once, or a bigger reach |
| the same every time | chance changes nothing that matters | let the seed place things, not only colour them |
| a careless player scores nothing | no free points at the start | the first good thing appears near the player |

Change one number at a time and run the playtest after each. Write the verdict in the commit.
