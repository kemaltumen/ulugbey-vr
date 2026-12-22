# Deployment guide — GitHub Pages

## Public origin

- Repository: `https://github.com/kemaltumen/ulugbey-vr`
- Pages URL: `https://kemaltumen.github.io/ulugbey-vr/`

This is a project site, so the Vite base path is `/ulugbey-vr/` in CI.

The original reference repository `sevinctumen-wq/ulugbey_gokyuzu` is not a deploy target.

## Workflow

File: `.github/workflows/pages.yml`

On push to `main` or `master`, on milestone tags `m*`, and on manual dispatch, GitHub Actions:

1. Checks out the commit
2. Installs dependencies with `npm ci` from `package-lock.json`
3. Runs typecheck, lint, and tests
4. Builds with `GITHUB_PAGES_BASE=/ulugbey-vr/`
5. Uploads `dist/`
6. Deploys to GitHub Pages only if the build job succeeds

The workflow uses the automatic `GITHUB_TOKEN`. No personal token is stored in the repository.

GitHub Pages source must be **GitHub Actions**.

## Subpath assets

CI sets:

```text
GITHUB_PAGES_BASE=/ulugbey-vr/
ULUGBEY_MILESTONE=M0.1
```

Runtime GLB, Draco decoder, and Basis transcoder URLs are built from `import.meta.env.BASE_URL`.
Decoder files are vendored under `public/decoders/` so the Pages build does not need a CDN.

`public/.nojekyll` is included so Pages serves the Vite artifact as-is.

## Local production rehearsal

```sh
npm ci
npm run check
```

To rehearse the Pages base path:

```sh
$env:GITHUB_PAGES_BASE='/ulugbey-vr/'
$env:ULUGBEY_MILESTONE='M0.1'
npm run build
```

## Review identity

The launch screen shows `milestone · commit`.
Accepted milestone tags must be preserved. Do not replace an accepted review build with an unapproved development deploy.

## Physical testing

Open `https://kemaltumen.github.io/ulugbey-vr/` on the Quest. Localhost is not required for headset review.
