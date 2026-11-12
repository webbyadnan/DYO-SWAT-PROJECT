# DYO Swat static site

This directory is the reviewable static implementation of the approved designs.

## Locked design directions

- Public website: Civic Signal
- Admin workspace: monochrome operations console

## Static page sequence

1. Home (`index.html`) — complete
2. Opportunities listing (`opportunities.html`) — complete
3. Opportunity detail (`opportunity-detail.html`) — complete
4. Programs and training (`programs.html`) — complete
5. Program detail (`program-detail.html`) — complete
6. Events listing (`events.html`) — complete
7. Event detail (`event-detail.html`) — complete
8. Youth Talent Register (`youth-register.html`) — complete
9. Jawan Markaz (`jawan-markaz.html`) — complete
10. Youth services (`services.html`) — complete
11. News, notices and media (`news.html`) — complete
12. About DYO Swat (`about.html`) — complete
13. Contact and visit information (`contact.html`) — complete
14. Opportunity and event application (`apply.html`) — complete
15. Application status (`application-status.html`) — complete
16. Volunteer registration (`volunteer.html`) — complete
17. Admin sign-in (`admin/login.html`)
18. Admin overview (`admin/index.html`)
19. Admin opportunities manager (`admin/opportunities.html`)
20. Admin applications manager (`admin/applications.html`)
21. Admin events manager (`admin/events.html`)
22. Admin youth registry (`admin/youth-registry.html`)
23. Admin content and media manager (`admin/content.html`)
24. Admin staff and settings (`admin/settings.html`)

## Static structure

- Shared public styles: `assets/css/site.css`
- Shared public behavior: `assets/js/site.js`
- Shared logo and favicon: `assets/images/dyo-swat-logo.png`
- Admin assets will be kept separate under `admin/assets/`

Every public and admin screen is a separate HTML file. There will be no single-page routing in the static review phase.

The static pages intentionally use semantic HTML, shared CSS and minimal JavaScript so they can be reviewed independently before framework conversion.
