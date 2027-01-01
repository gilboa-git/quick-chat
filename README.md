# Quick Chat

Type a phone number and open a WhatsApp chat with it, without saving a contact. Installable PWA, no dependencies, no build step, no server code.

- Accepts local (`06 1234 5678`), international (`+31 6…`, `0031 6…`) and pasted numbers
- Local numbers use the country picked next to the field; the choice is remembered
- Recent numbers stay on the device (`localStorage`)

## Develop

    npm start   # http://localhost:8080
    npm test

## Deploy

Serve the folder from any static host over HTTPS (needed to install it), such as GitHub Pages.
Then open it on your phone and choose **Add to Home Screen** (iPhone: Safari's Share menu) or **Install app** (Android: Chrome's menu).
