# Picon Energies

The Picon Energies website is a Next.js application hosted on Netlify. It includes the Solar Calculator, Picon Insights, and Picon Content Studio.

## Local development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Run `npm run build` to check the production build locally.

## Netlify deployment

Netlify hosts the site and processes the contact form registered in `public/__forms.html`. Set `NEXT_PUBLIC_CONTACT_DELIVERY_PROVIDER=netlify-forms` in the Netlify production build context. See [.env.example](.env.example) for configuration names and [Content Studio setup](docs/content-studio.md) for editorial publishing and Netlify deployment tracking.
