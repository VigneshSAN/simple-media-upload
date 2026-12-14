# Simple Media Upload

A local-only full-stack app for sending photos and videos from a phone or desktop to folders on your laptop.

## Requirements

- Node.js 20 or newer
- npm

## Install

```bash
npm install
npm install --prefix frontend
npm install --prefix backend
```

## Start

From the project root:

```bash
npm run dev
```

Open `http://localhost:3000` on the laptop.

The terminal prints the laptop's LAN address. On a phone connected to the same Wi-Fi, open:

```text
http://<laptop-ip>:3000
```

Do not use `localhost` on the phone.

Select files with **Choose photos or videos**, **Photos**, or **Videos** first;
the Upload files button becomes available once files are selected. If an open
page does not respond after an update, reload it. Development WebSocket errors
can prevent automatic refresh on some networks; they do not prevent uploads.
Uploads are streamed to the laptop, so multiple files do not need to fit in
memory. The app shows any failed files separately so they can be retried.
The browser may warn before refreshing or leaving while selecting, preparing,
or uploading files. Mobile browsers may not show this warning if the browser
is closed or the operating system suspends it.

For regular transfers, use the production server (`npm run build`, then
`npm run start`). Development mode can automatically reload when its
connection or source files change, interrupting file selection or uploads.

## Storage

Files are saved automatically in `Downloads/MediaUploads` on macOS and Windows.
On Windows, the app uses the system Downloads folder, including if it has been
moved. Existing files in the former `~/MediaUploads` location are not moved.

```text
MediaUploads/
  Photos/YYYY/MM/
  Videos/YYYY/MM/
  Temp/
```

Set a custom storage root before starting:

```bash
UPLOAD_DIR=/Users/your-name/MyUploads npm run dev
```

On Windows, set a custom location in PowerShell with `$env:UPLOAD_DIR = "C:\MyUploads"` before starting. There is no default per-file size limit; available disk space and the filesystem's maximum file size still apply. To set a limit, use the `MAX_FILE_SIZE` environment variable (bytes). Keep the app open and both devices awake during large uploads. An interrupted upload must be retried from the beginning.

Existing filenames are never overwritten. The app adds a numeric suffix when needed.

## Commands

- `npm run dev` - Start frontend and backend.
- `npm run build` - Build frontend and backend.
- `npm run start` - Start production frontend and built backend.
- `npm run typecheck` - Run TypeScript checks.
- `npm run lint` - Run frontend linting.
- `npm test` - Test backend storage and the streaming upload proxy.

The backend listens on `0.0.0.0:4000`. It is intended for a trusted local Wi-Fi network, not public internet exposure.
