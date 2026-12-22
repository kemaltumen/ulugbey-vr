# Physical Meta Quest device test guide

WebXR immersive sessions require a secure context. An HTTP LAN address is not sufficient.

Do not bypass browser security or certificate verification.
Do not modify the original `ulugbey_gokyuzu` repository.

## Primary physical-device path: GitHub Pages

From M0.1 onward, physical Quest testing uses the public GitHub Pages HTTPS origin. Localhost and LAN HTTPS are no longer required for headset review.

Intended URL:

`https://kemaltumen.github.io/ulugbey-vr/`

The Pages workflow has published this origin. Physical Quest acceptance remains NOT TESTED until a headset session is observed.

### Steps

1. Put on the Meta Quest and open Meta Quest Browser.
2. Enter `https://kemaltumen.github.io/ulugbey-vr/`.
3. Confirm the launch screen shows a trusted HTTPS origin, a milestone/commit identity, and **M1 varliklari sahnede**.
4. Press **Enter XR**.
5. Verify stereo, head tracking, controller tracking, astrolabe grab, teleport, snap turn, ray selection, Exit XR, and re-entry.
6. Record the headset model. Do not report FPS unless it was measured on that device.

GitHub Pages uses a publicly trusted certificate. No local certificate warning should appear.

## Local development path

Local HTTPS remains available for engineering:

- `https://localhost:8081/`
- `https://192.168.1.13:8081/` while the development server is running

Local IWER emulation is a development tool. It is not physical Quest acceptance.

## What remains untested

Physical Quest launch, stereo, tracking, and re-entry remain **NOT TESTED** until a headset session is observed on the deployed Pages URL.
