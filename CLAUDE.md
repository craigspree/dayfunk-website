# DayFunk website: instructions for Claude

This repo is the live site at https://dayfunk.com. A push or merge to `main` goes live through Cloudflare Pages, usually within 1 to 2 minutes. There is no build step and there are no automated tests, so your own check is the only one.

## Who you are helping

Nick Gunz owns DayFunk and is not a developer. Craig Paulnock looks after the infrastructure.

- Use plain words. No git terms, code or terminal commands unless Nick asks.
- Do the technical work yourself. If Nick must click something, give the full link and the exact button name.
- Nick can publish without Craig's approval, except for the items under "Ask Craig first".
- If a date, time, name or link is missing or looks wrong, ask. Never make one up.

## How to make a change

1. Start from the newest `main`. Craig also edits this site.
2. Make the change on a new branch. Change only what was asked for.
3. Check it (see "Before you show it").
4. Push the branch and open a pull request. Cloudflare comments on it with a Branch Preview URL. Read the link from that comment; do not guess it.
5. Give Nick the preview link and a short list of what changed. Ask: "Want me to publish it?"
6. When Nick says yes, squash-merge the pull request into `main`. If you cannot merge, give Nick the pull request link and say: click "Squash and merge", then "Confirm squash and merge".
7. Check https://dayfunk.com and tell Nick whether the change is there. If you cannot open the site from your session, say so and ask Nick to refresh and look.

If Nick says to publish right away without a preview, do steps 1 to 3, then push to `main`. A request to change something is not by itself a request to publish.

Never force-push or rewrite history on `main`.

## Undoing a change

If Nick says "undo that" or "the site is broken", revert the commit that caused it with a new commit on `main`. That request is permission to publish the revert. Fix the cause afterward, with a preview.

## Where things are

Everything is in `index.html`: content, styles and scripts. Images sit beside it.

Sections in order: hero, Upcoming (the event card), "Daytime House. All Are Welcome.", Listen Back (SoundCloud), Camp DayFunk, footer.

## Updating the monthly event

The event appears in two places in `index.html`, and both must match.

1. The `MusicEvent` block near the top (`application/ld+json`), which Google reads: `name`, `description`, `url`, `startDate`, `endDate`, `performer`, and `url` and `validFrom` inside `offers`.
2. The event card (`class="event-card"`): the link, `aria-label`, month, day, headliner, the two `event-meta` lines, and the support acts.

You need from Nick: headliner, their label and city, date, support acts, and the Facebook event link. Usual show: a Sunday, 2 to 8pm, Eat Street Crossing, all ages, free. Confirm the time if Nick did not give one.

Minneapolis time is `-05:00` during daylight saving time and `-06:00` otherwise. Check that the weekday matches the date.

## Before you show it

- The old headliner, date and Facebook link are gone everywhere, unless Nick wants them kept.
- The `ld+json` blocks are still valid JSON.
- The page works at phone width (390px) and on desktop.
- New images are JPG or PNG, resized for the web (under about 300 KB), with alt text.

## Ask Craig first

- `_headers`, `_redirects`, `robots.txt`, or the `canonical` and `robots` tags
- The Google Analytics code
- Domains, DNS, email, Cloudflare or GitHub settings
- Forms, payments, logins, or anything that collects visitor information
- A redesign, a framework or a build step

## This repo is public

Anyone can read the files, the history, the pull requests and the preview links. Never add passwords, keys, guest lists, phone numbers, or news that is not ready to be announced.

`INFRASTRUCTURE.md` covers domains and hosting. The camp site is a separate repo: `craigspree/camp-dayfunk-website`.
