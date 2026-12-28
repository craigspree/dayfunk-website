# Updating DayFunk.com

Everything that changes month to month lives in this folder. The pages read these lists, so nothing in the design needs touching.

| When this happens | Change this file | What updates by itself |
|---|---|---|
| Only the date is confirmed | `events.json`: add the date with `"tba": true` | Homepage shows the date and "Lineup to be announced" |
| A party is announced | `events.json`, plus the flyer in `img/flyers/` and `img/flyers/s/`, named by date | Homepage, calendar link, and the flyer archive after the party |
| A set is uploaded | `mixes.json` (artist, date, SoundCloud track number, length in minutes) | Homepage, DJs & Mixes, the artist's page, that party's flyer |
| A guest needs a bio | `artists.json` (say where the text came from) | Artist page |
| You want to show off a past raffle prize (optional) | `raffle.json`: add it to the top of `past` with a photo | Keep DayFunk Free, that party's flyer |
| A roundup is planned | `people.json`: `upcoming`, then move it to `past` with the verified total, a `kind` (Outreach, Fundraisers or Broadcasts) and a one-line `short` version | Homepage, DayFunk People |
| Merch changes | `goods.json`. Fundraising items must have `beneficiary` and `contribution` | Goods, DayFunk People |

Spell an artist's name the same way everywhere. If a flyer uses another version, add it under `aliases` in `artists.json`.
Dates are written year-month-day, like `2026-12-20`. Never publish a total, date or lineup that hasn't been confirmed.

A pop-up goes in `events.json` like any party, with `"popup": true`, its `venue`, and a `time` once confirmed.

The email icon opens the EmailOctopus signup page. Change its wording and picture in EmailOctopus, not here.

After a party, add the selfie to `img/selfies/` and a small one to `img/selfies/s/`, named by date, and put `"selfie": true` on that party in `events.json`. It appears on DJs & Mixes and the artist's page.

If a party has a selfie but no flyer yet, add `"noFlyer": true` and it shows the selfie instead. If only the month is known, use a date like `"2024-11"` and name the photos the same way. When the flyer turns up, remove `noFlyer`.

If a selfie is square, add `"square": true` to the party. The small copy should always be 800 x 600.

The homepage shows only the goods that have a `"home"` name in `goods.json`. Keep it to four, one of each kind. Everything else lives on the Goods page.

If you only have the design and not a photo of the item, add `"artwork": true`. Remove it when you swap in a photo.

Picture addresses end in `?v=2`. If a picture is replaced but the old one keeps showing, raise that number everywhere in the site's files.
