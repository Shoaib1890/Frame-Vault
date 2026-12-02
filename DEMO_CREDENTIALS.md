# Local Demo Credentials

Use these seeded accounts for local development and testing after running `npm run db:seed`. Never use demo credentials in production environments.

## Studio Admin

- **Email:** `admin@framevault.demo`
- **Password:** `Admin123!`

## Photographer (Team Member)

- **Email:** `member@framevault.demo`
- **Password:** `Member123!`

## Seeded Client Gallery

Running `npm run db:seed` prints the generated gallery path in your terminal, for example:

- **Gallery URL:** `http://localhost:3000/gallery/<generated-slug>`
- **PIN:** `482917` (or the value set in `DEMO_GALLERY_PIN`)

Reset local demo data anytime with:

```bash
npm run db:seed
```
