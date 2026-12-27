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
- **Units and wellbeing:** estimated alcohol units, and a note of how you felt the day after (Great to Awful). Units are estimates, not medical advice.
- **Buddies** ("Potes" in French): following is one-way. New sign-ups and @boilatom become buddies both ways.
- **Nearby alerts:** sent when a buddy logs a drink within 1.5 km, once per visit, never for private visits. They are on by default and can be turned off in Preferences.
- **Location:** the last position is rounded to about 100 m, ignored after 2 hours, and cleared when alerts are turned off.
- **Pub crawls:** built but switched off since 26 December 2026 (`FEATURES.crawls`). Phones need a way in before they come back.
- **Not available:** push notifications, Google sign-in, maps on place pages.

## Brand Commitments

- The name is **Boilà**, with the accent.
- Say "buddies" / "potes", not "friends" or "followers".

## Evidence on Hand

- 354 Marseille places in `convex/data/marseille-bars.json`, from OpenStreetMap. The data is under the ODbL, so OpenStreetMap contributors must be credited.
- There are no testimonials, user numbers or press. Don't invent any.

## Product Principles

1. **Phone first.** Design for one-handed use while out. Desktop works, but comes second.
2. **French and English are equal.** Every screen ships complete in both.
3. **Friends first, public later.** Serve the current circle well, and note where a feature only works if you already know people.
4. **Keep the three jobs connected.** Logging, buddies and discovery should feed each other; don't improve one at the expense of another without deciding to.

## Open Decisions

- When to launch publicly, and what must change first.
- What someone with no buddies on the app should see.
- Whether the @boilatom auto-buddy rule stays after a public launch.
