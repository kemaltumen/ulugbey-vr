# Physical Meta Quest device test guide

WebXR immersive sessions require a secure context. An HTTP LAN address such as `http://192.168.1.13:8081` is not sufficient.

Do not bypass browser security or certificate verification on the headset.
Do not publish the app to a public host without explicit user approval.

## Fastest supported local method

Official IWSDK method: HTTPS development server on the same Wi-Fi as the Quest.

Current machine URL observed during M0:

- Local: `https://localhost:8081/`
- Network: `https://192.168.1.13:8081/`

These URLs are valid only while the development server is running. Confirm with:

```sh
npx @iwsdk/cli dev status
```

### Steps

1. Put the development PC and the Meta Quest on the same Wi-Fi.
2. Start the server:

```sh
npm run dev
```

or, without opening the managed desktop browser:

```sh
npm run dev:https
```

3. Read the Network URL from the CLI status. It must start with `https://`.
4. Put on the Quest and open Meta Quest Browser.
5. Enter the HTTPS network URL, for example `https://192.168.1.13:8081/`.
6. The IWSDK development certificate is untrusted. Quest Browser will show its normal certificate warning. Accept that warning to continue. This is the official local-dev path; it is not a certificate-store modification.
7. Confirm the M0 launch screen loads, then press **Enter XR**.
8. Verify stereo, head tracking, controller tracking, ray selection, Exit XR, and re-entry.
9. Record the headset model. Do not report FPS unless it was measured on that device.

Windows Firewall may need to allow Node.js on private networks. That is a local permission, not a certificate bypass.

## USB fallback

If the LAN URL is blocked:

1. Enable Quest developer mode.
2. Connect USB.
3. Use Chrome `chrome://inspect/#devices` port forwarding, or ADB reverse, so the headset can open `https://localhost:8081/`.
4. Accept the certificate warning and enter XR.

ADB was not required to prepare the HTTPS method. `adb` availability was not used as a PASS criterion.

## What M0 did not test

No physical Quest session was observed. Physical launch, stereo, tracking, and re-entry remain **NOT TESTED**.

Desktop IWER evidence was collected on `https://localhost:8081/` in the managed IWSDK browser: immersive-vr entry, side-by-side stereo, headset and controller pose updates, ray select, exit, and re-entry. That evidence is development validation, not physical-headset acceptance.

## Production hosting later

Public Quest use requires a publicly trusted HTTPS origin. That deployment is out of M0 and needs user approval.
