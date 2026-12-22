# Deployment guide — GitHub Pages

## Intended public origin

- Repository: `https://github.com/sevinctumen-wq/ulugbey-vr`
- Pages URL: `https://sevinctumen-wq.github.io/ulugbey-vr/`

This is a project site, so the Vite base path is `/ulugbey-vr/` in CI.

## Required GitHub identity

The repository must be created and administered by `sevinctumen-wq`.
A token for a different GitHub account cannot create or publish that repository.

Never publish this project to `sevinctumen-wq/ulugbey_gokyuzu`.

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

## First-time repository setup

1. Sign in to GitHub as `sevinctumen-wq`.
2. Create a public repository named `ulugbey-vr`. Do not initialize it with a README if the local history will be pushed.
3. Push the preserved M0 history and the M0.1 commit.
4. In repository Settings → Pages, set Source to **GitHub Actions**.
5. Wait for the `Deploy GitHub Pages` workflow to succeed.
6. Open `https://sevinctumen-wq.github.io/ulugbey-vr/` and verify HTTPS, assets, GLB, and WebXR.

## Accidental repository

An empty public repository `https://github.com/kemaltumen/ulugbey-vr` was created during the M0.1 authentication probe. It is not the intended project remote. Delete it from the `kemaltumen` account. The stored token can create repositories but does not have `delete_repo` scope.
