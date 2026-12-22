# Uluğ Bey VR

Meta Quest immersive WebXR astronomy experience. Current milestone: **M0.1 — GitHub Pages deployment and remote VR testing**.

This repository is separate from the original web app:

- Live reference: https://sevinctumen-wq.github.io/ulugbey_gokyuzu/
- Original repository (read-only for this project): https://github.com/sevinctumen-wq/ulugbey_gokyuzu

Do not modify the original project from this workspace.

## Intended review URL

https://sevinctumen-wq.github.io/ulugbey-vr/

That URL is the primary physical Quest testing environment after M0.1. It is not live until the `sevinctumen-wq` repository is created and the Pages workflow succeeds.

## Local engineering

The current scene is an isolated technical validation scene. It is not a production visual scene.

```sh
npm install
npm run assets:diagnostic
npm run check
npm run dev
```

Physical Quest testing: `docs/DEVICE_TEST_GUIDE.md`  
Deployment: `docs/DEPLOYMENT_GUIDE.md`

M1 has not started. Wait for explicit approval.
