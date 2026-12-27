# Top Tactics

Football decisions, graded. The first tool is **Fourthright**: live 4th down and 2-point calls. You make your call, then see what the model and the coach did.

- **Live:** reads ESPN's public feed in your browser while games are on.
- **Calls:** every regulation 4th down and try this season, graded, with a quiz.
- **Lab:** change the score, clock, distance or field position and see where the answer flips.
- **You:** where your own picks give up win probability.
- **Coaches:** how big an edge each coach needs before he goes for it.

## Credits
The model is a browser conversion of [nfl4th 2.0](https://github.com/nflverse/nfl4th) by Ben Baldwin and Sebastian Carl (MIT, see `LICENSE-nfl4th.md`). It matched the original's 4th down recommendation on all 600 random regulation situations tested. Season play-by-play comes from [nflverse](https://github.com/nflverse/nflverse-data).

## Known limits
The model knows team strength only through the point spread. It does not know injuries, weather or the kicker. Overtime is not graded. ESPN's feed is unofficial and can lag or change.

Not affiliated with the NFL, its teams or ESPN.

## Data credit
QB sneak flags in context.json and short.json come from FTN Data via nflverse and are shared under CC BY-SA 4.0. context.json and short.json are shared under the same licence.
