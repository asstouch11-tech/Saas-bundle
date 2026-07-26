# Selling Guide — 6 Micro-SaaS Products

## Pricing Strategy (monthly)
1. **Sponsor Tracker** — $5/mo (single creator), $15/mo (team)
2. **Roommate Split** — Free (core), $3/mo (premium: payment links, reminders)
3. **Allergy Alert** — Free (1 list), $5/mo (unlimited lists + SMS)
4. **Gallery Drop** — Free (3 galleries, 50 photos), $10/mo (unlimited)
5. **Pet Sitter Pro** — $8/mo (solo), $15/mo (multi-sitter team)
6. **Menu Sync** — $15/mo (single location), $30/mo (multi-location)

## Where to Find Customers
- **Sponsor Tracker** — r/PartneredYoutube, r/NewTubers, Facebook creator groups
- **Roommate Split** — r/badroommates, college Facebook groups, Craigslist housing
- **Allergy Alert** — parenting forums, r/Parenting, Facebook mom groups
- **Gallery Drop** — r/WeddingPhotography, r/photography, local photographer FB groups
- **Pet Sitter** — r/petsitting, Rover.com sitters, Nextdoor, local FB pet groups
- **Menu Sync** — r/restaurantowners, local restaurant associations, Yelp for Business

## Marketing Tactics
1. **Post the Reddit thread** that inspired each product (real problems get upvotes)
2. **Offer free 1-month trials** to first 50 users
3. **Collect testimonials** from early users immediately
4. **Cross-post on Product Hunt, Hacker News, Indie Hackers**
5. **Use the "build in public" approach** on Twitter/X

## Tech Stack (for maintaining)
- Node.js + Express + SQLite (zero DB cost)
- Host on Render.com ($7/mo) or Railway ($5/mo)
- No external API keys needed (except SMS for Allergy Alert → Twilio)
- Each product can be extracted to its own repo if one takes off

## Monetization Flow
1. Deploy on Render/Railway → 2. Add Stripe with 10 lines of code
3. Gate premium features behind subscription check
4. Launch on PH + Reddit same day
