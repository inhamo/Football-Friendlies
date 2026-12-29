# Many sports, coaches and group classes

December 2026. What was added, why, and what it is based on.

## What changed

- **Sports.** Teams now have a sport. Teams can be football, netball, cricket,
  rugby, hockey, basketball, volleyball or tennis. Coaches and classes can also
  be running (athletics), boxing, fitness or swimming. Teams made before this
  change count as football. The team finder only suggests teams of the same sport.
- **Each kind of sport has its own pages.** The Sports tab asks "What do you
  play?" and opens that sport's page:
  - Team sports (football, netball, cricket, rugby, hockey, basketball,
    volleyball): Teams (opens the Teams tab), Classes, Coaches, Places.
  - Tennis: **Partners** ("I want to play" posts with level, singles/doubles,
    days, place; "Ask to play" opens a chat), Classes, Coaches, Courts.
  - Running, fitness, swimming, boxing: **Groups** (clubs that meet up; join,
    leave, message the organiser, share), Classes, Coaches, Places.
  Tennis is no longer a team sport, so it never uses the team pages.
- **Sports tab** (every role). Inside each sport:
  - **Classes**: group classes posted by coaches. One tap to join or leave,
    message the coach, share on WhatsApp. Spots are limited and counted safely
    (a transaction plus security rules, so two people cannot take the last spot).
  - **Coaches**: coach pages with sports, area, price, coaching badge and a short
    bio. Message or report a coach.
  - **Places**: grounds, courts, halls and pools, tagged with the sports played
    there. Anyone can add one.
- **Coach sign-up.** "Trainer" is a choice on the welcome screen. It creates a
  normal account and opens straight on the coach registration form.
- **New logo** (wordmark, icon, animation) in `assets/` and the header.

## Design decisions

- **No money in the app.** The price is shown and people pay the coach directly
  (cash or EcoCash, which holds most of Zimbabwe's mobile money market). This
  keeps the zero-budget promise and avoids holding other people's money.
- **Supply first.** Marketplaces start by getting the hard side first. Here
  that is coaches: registration is free, short and reachable from the first screen.
- **Group classes before one-to-one.** Community training in Zimbabwe is
  mostly group sessions (school programmes, fitness clubs, development clinics).
  Groups are cheaper per person and safer for children.
- **Safety for children.** Coaches must agree to a short coach promise (open
  places, another adult present with children, no hidden one-to-one time,
  respect). It is based on the International Safeguards for Children in Sport.
  Kids' and teens' classes show a note for parents. Any coach can be reported;
  reports go to the private `safeguardingReports` collection.
- **Pictures first.** Every sport is shown as an emoji plus one word, for people
  who read little.

## Data

| Collection | Key | Who can write |
|---|---|---|
| `trainers/{uid}` | one per account | only that person; needs `safeguardingPledge: true` and 1–12 sports |
| `classes/{id}` | auto | coach creates (must have a trainer profile, starts empty, 1–60 spots); anyone signed in may add or remove only themselves; only the coach edits or deletes |
| `partnerPosts/{uid_sport}` | one per person per sport | only that person |
| `groups/{id}` | auto | anyone signed in starts one (they are the first member, 2–500 members); others add or remove only themselves; the organiser cannot be removed |
| `communityGrounds` | existing | now also stores `sports`, `placeType`, `fee` |

Rules tests: `tests/firestore.rules.test.mjs` ("trainers", "classes").
**Production needs the updated `firestore.rules` published**, or the Train
lists show "still being switched on".

## Sources

Sports in Zimbabwe
- https://en.wikipedia.org/wiki/Sport_in_Zimbabwe
- https://en.wikipedia.org/wiki/Football_in_Zimbabwe
- https://en.wikipedia.org/wiki/Cricket_in_Zimbabwe
- https://en.wikipedia.org/wiki/Rugby_union_in_Zimbabwe
- https://en.wikipedia.org/wiki/Netball_in_Zimbabwe
- https://www.topendsports.com/world/countries/zimbabwe.htm
- https://theindependent.co.zw/2022/06/01/most-popular-sports-in-zimbabwe
- https://www.heraldonline.co.zw/more-popular-than-football/
- https://www.newsday.co.zw/news/article/121119/building-communities-through-sport
- https://www.statista.com/outlook/amo/sports/zimbabwe
- https://src.org.zw/zimbabwe-national-youth-games/
- https://www.sundaynews.co.zw/?p=298729
- https://www.manicapost.co.zw/?p=76957
- https://thestandard.co.zw/sport/article/200033254/msu-lecturer-uses-sports-to-fight-drug-abuse-among-youths
- https://www.ksl.com/article/43934684

Netball, cricket, rugby, tennis, basketball development
- https://allafrica.com/stories/202504250451.html
- https://www.herald.co.zw/new-professional-netball-league-launched/
- https://newsday.co.zw/sport/article/200024113/young-gems-smile-all-the-way-to-the-bank
- https://www.espncricinfo.com/page2/content/story/403069.html
- https://www.chronicle.co.zw/zc-introduces-cricket-in-mberengwa/
- https://www.263chat.com/zim-cricket-goes-kumusha-ekhaya/
- https://www.newsday.co.zw/local-news/article/200055584/old-mutual-tag-rugby-trust-celebrate-decade-of-transforming-young-lives
- https://www.newsday.co.zw/2015/10/28/zru-partners-school-in-grassroots-initiative/
- https://www.rugbyafrique.com/zimbabwes-minister-of-sports-lt-gen-rtd-anselem-sanyatwe-meets-world-rugby-chairman-brett-robinson-and-rugby-africa-president-herbert-mensah-to-advance-rugbys-future-in-zimbabwe/
- https://allafrica.com/stories/202406110347.html
- https://www.pressreader.com/zimbabwe/the-herald-zimbabwe/20240120/281741274282643
- https://thestandard.co.zw/2020/09/27/ex-stars-keep-mufakose-tennis-legacy-alive
- https://en.wikipedia.org/wiki/BUZ_National_Championship
- https://www.heraldonline.co.zw/basketball-extravaganza-on-the-cards/

Coaches, accreditation, community fitness
- https://www.heraldonline.co.zw/sporting-recreational-bodies-must-be-registered-src/
- https://fanzone.co.zw/pacific-storm-eastern-region-soccer-league-cracks-down-on-unqualified-coaches
- https://www.heraldonline.co.zw/zoc-set-to-host-coach-development-training/
- https://www.heraldonline.co.zw/world-athletics-courses-for-zimbabwe-coaches/
- https://www.voazimbabwe.com/a/6861196.html
- https://www.africanews.com/2025/02/09/fitness-club-helps-zimbabwes-elderly-fight-chronic-diseases/
- https://www.heraldonline.co.zw/mental-wellness-exercising-euphoria-grips-zim/

Facilities
- https://hararecity.co.zw/services/about/halls-stadia
- https://www.heraldonline.co.zw/facilities-in-decline/
- https://bulawayo24.com/news/national/255009
- https://newsday.co.zw/opinion-analysis/article/200035953/councils-to-lose-sports-facilities

Platforms and marketplaces
- https://playtomic.com/cookies (how Playtomic matches players by level and books courts)
- https://helpmanager.playtomic.com/hc/en-gb/articles/20535035123473-How-to-configure-Open-Matches-at-your-Club
- https://d3.harvard.edu/platform-digit/submission/classpass-navigating-the-challenges-of-building-a-sustainable-marketplace-model
- https://classpass.com/blog/how-classpass-credits-work/
- https://www.mindbodyonline.com/business/education/blog/how-classpass-works
- https://www.sharetribe.com/create/how-to-build-website-like-coachup/
- https://support.coachup.com/hc/en-us/articles/203651107-How-does-CoachUp-work-Coaches
- https://sidehusl.com/coachup/
- https://www.nfx.com/post/19-marketplace-tactics-for-overcoming-the-chicken-or-egg-problem
- https://www.library.hbs.edu/working-knowledge/how-uber-airbnb-and-etsy-attracted-their-first-1-000-customers

Safety, payments, phones
- https://sport.nspcc.org.uk/resource-library/tools/international-safeguards-for-children-in-sport/
- https://worldrowing.com/wp-content/uploads/2020/12/FISACoachEducationSafeguarding_English-1.pdf
- https://www.sportintegrity.gov.au/node/831
- https://newsday.co.zw/business/article/200040539/ecocash-maintains-market-leadership-amid-rising-competition
- https://www.heraldonline.co.zw/mobile-internet-access-smash-zimbabwes-records/
- https://www.newsday.co.zw/local-news/article/200055071/telecoms-margins-squeezed-as-costs-outpace-revenue

Logo
- https://vectorseek.com/logo-design/the-art-of-creating-hidden-symbols-within-brand-logos/
- https://www.sitepoint.com/the-power-of-negative-space-in-logo-design
- https://lottiefiles.com/blog/tips-and-tutorials/mastering-disney-12-principles-animation.md
- https://helpx.adobe.com/lt/after-effects/how-to/animate-logo-branding.html
