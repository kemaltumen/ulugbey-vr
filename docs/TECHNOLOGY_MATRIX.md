# Technology matrix — M0 verification

Verification date: 2026-12-22.

Official sources consulted:

- https://iwsdk.dev/guides/overview
- https://iwsdk.dev/guides/01-project-setup.html
- https://iwsdk.dev/guides/02-testing-experience
- https://iwsdk.dev/guides/01a-project-manifest.html
- https://github.com/meta/immersive-web-sdk
- npm registry metadata for `@iwsdk/core`, `@iwsdk/create`, `@iwsdk/cli`, `@iwsdk/vite-plugin-dev`

## Local environment

| Tool | Result |
| --- | --- |
| Node.js | v24.21.0 |
| npm | 11.19.0 |
| Git | 2.56.0.windows.4 |
| Python | 3.12.10 |
| Blender | 4.2.23 LTS at `C:\Program Files\Blender Foundation\Blender 4.2\blender.exe` |
| Blender Python | 3.11.7 |
| pnpm / yarn | not installed; npm is the package manager |
| openssl / mkcert | not installed; IWSDK generates a local untrusted HTTPS certificate |
| gh CLI | not installed |

IWSDK 1.2.0 engines: `>=20.19.0 <21.0.0-0 \|\| >=22.12.0 <23.0.0-0 \|\| >=24.0.0`. Local Node 24.21.0 is inside the supported range.

## Pinned runtime stack

| Package | Pinned version | Role |
| --- | --- | --- |
| `@iwsdk/core` | 1.2.0 | Official current IWSDK runtime |
| `three` | `npm:super-three@0.185.0` | Required IWSDK Three.js alias |
| `@iwsdk/vite-plugin-dev` | 1.2.0 | Vite plugin, HTTPS dev cert, IWER |
| `@iwsdk/cli` | 1.2.0 | Managed HTTPS dev session |
| `@iwsdk/create` | 1.2.0 | Official scaffolder used to verify the starter |
| `@iwsdk/reference` | 1.2.0 | Official starter companion package |
| `vite` | 7.3.8 | Build system; plugin peer is `vite@^7.0.0` |
| `typescript` | 5.9.3 | Strict TypeScript |
| `@pmndrs/uikit` and kits | 1.0.78 | IWSDK spatial UI dependency graph |
| `vitest` | 4.1.12 | Unit tests; 4.1.12 chosen because 4.1.10/4.1.11 had npm audit findings |
| `eslint` | 10.17.0 | Linting |

`@iwsdk/core@1.3.0-rc.0` exists on the `next` tag. M0 pins the current stable `latest` release, 1.2.0.

`three` must remain the `super-three@0.185.0` alias, with npm `overrides`, so IWSDK and the app share one module instance.

## Compatibility notes

- Official install: `npm install @iwsdk/core three@npm:super-three@0.185.0`
- Official scaffold: `npm create @iwsdk@latest`
- Application code should import Three.js from `@iwsdk/core`
- `@iwsdk/vite-plugin-dev` depends on `@vitejs/plugin-basic-ssl` and serves HTTPS in development
- IWSDK GLTF loader includes Draco decoding; the M0 diagnostic GLB uses `KHR_draco_mesh_compression`
- `@meta-quest/metavr` is present in the official starter but was removed here because M0 does not use APK/native packaging

## Explicitly out of stack

Unity, Unreal Engine, Flutter, Android Studio, native Android wrappers, mandatory APK packaging, Cardboard/phone VR, desktop/mobile production modes.
