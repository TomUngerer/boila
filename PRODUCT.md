# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Now:** Tom's circle of friends in Marseille, who already know each other. They use Boilà while out in bars, and the day after.
- **Later:** a public launch for people who go out in Marseille, including those who know nobody on the app yet. No date is set.

Users are adults: sign-up asks for a date of birth with a minimum age of 18.

## Product Purpose

Boilà is for logging what you drink, seeing where your buddies are, and finding places and drinks in Marseille.

The main job is deliberately a mix of three, with no fixed order between them:

1. **Log your drinks:** check in at a place, add drinks, look back through the calendar and stats.
2. **Meet up with buddies:** see who is out and where, and hear when one is drinking nearby.
3. **Find a place or drink:** explore bars, wine shops and drinks.

## Positioning

One check-in serves all three jobs: it fills your own record, tells your buddies where you are, and adds to what is known about what each place serves.

Boilà is the Pints of Nice Android app (v1.1.4) rebuilt for the web and centred on Marseille.

## Operating Context

- Used on a phone, in a bar, often with friends. It can be installed to the home screen.
- Everything except the sign-in screens needs an account.
- A visit runs until the next 8 AM, so one night out stays one visit.
- Drinks can also be logged at "Home / Shop" or "Away", and added to past days from the Calendar.

## Capabilities and Constraints

- **Sections:** Today, Explore, Calendar, Me, Settings.
- **Visits:** place, drinks with size and strength, who you were with. A visit can be private.
- **Units and wellbeing:** estimated alcohol units (about 10 g of pure alcohol each), and a note of how you felt the day after (Great to Awful). Today warns when tonight reaches the amount that left you groggy or worse before. Units are estimates, not medical advice.
- **Going out together:** Today shows which buddies are out and where; say you're on the way, or invite buddies to a bar.
- **Buddies** ("Potes" in French): both people say yes, by a request or a personal invite link. Only buddies, and people added to a visit, see it. New sign-ups get a buddy request from @boilatom.
- **Nearby alerts:** sent when a buddy logs a drink within 1.5 km, once per visit, never for private visits. They are on by default and can be turned off in Preferences.
- **Location:** the last position is rounded to about 100 m, ignored after 2 hours, and cleared when alerts are turned off.
- **Pub crawls:** built but switched off since 26 December 2026 (`FEATURES.crawls`). Phones need a way in before they come back.
- **Phone notifications:** off until turned on in Preferences. On iPhone they need Boilà on the home screen.
- **Corrections:** what members add shows at once; their changes to a place or drink wait for an admin.
- **Deleting an account:** in Settings › My account, with the password.
- **Not available:** Google sign-in.

## Brand Commitments

- The name is **Boilà**, with the accent.
- Say "buddies" / "potes", not "friends" or "followers".

## Evidence on Hand

- 453 Marseille places in `convex/data/marseille-bars.json`, from OpenStreetMap, with addresses from the Base Adresse Nationale and the business register. OpenStreetMap data is under the ODbL, so its contributors must be credited.
- 321 drinks. Many strengths are usual label figures, and cocktails are estimates.
- There are no testimonials, user numbers or press. Don't invent any.

## Product Principles

1. **Phone first.** Design for one-handed use while out. Desktop works, but comes second.
2. **French and English are equal.** Every screen ships complete in both.
3. **Friends first, public later.** Serve the current circle well, and note where a feature only works if you already know people.
4. **Keep the three jobs connected.** Logging, buddies and discovery should feed each other; don't improve one at the expense of another without deciding to.

## Open Decisions

- When to launch publicly, and what must change first.
- What someone with no buddies on the app should see.
- Whether @boilatom keeps asking every new member after a public launch.
