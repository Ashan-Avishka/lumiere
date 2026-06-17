# Square & Resend Go-Live Checklist

When ready to accept real payments, make these changes:

## 1. Replace sandbox Square SDK with production SDK

In `src/components/Booking.js`, change:
```
src="https://sandbox.web.squarecdn.com/v1/square.js"
```
to:
```
src="https://web.squarecdn.com/v1/square.js"
```

## 2. Update `.env.local` with production credentials

```env
SQUARE_ACCESS_TOKEN=your_production_access_token
SQUARE_LOCATION_ID=your_production_location_id
NEXT_PUBLIC_SQUARE_APP_ID=your_production_app_id
NEXT_PUBLIC_SQUARE_LOCATION_ID=your_production_location_id
```

## 3. Switch environment in `src/app/api/book/route.js`

Change:
```js
environment: SquareEnvironment.Sandbox,
```
to:
```js
environment: SquareEnvironment.Production,
```

## 4. Resend custom domain (optional but recommended)

The `from` address currently uses `onboarding@resend.dev`. To send from your own domain,
verify a domain at https://resend.com/domains and update the `from` field in:
- `src/app/api/contact/route.js`
- `src/app/api/book/route.js`

Example: `from: "Lumiere <hello@yourdomain.com>"`

## 5. Update indoor lighting images

Replace placeholder images in `public/` with real indoor lighting photos:
- `indoor_1.png` → Under Cabinet lighting photo
- `indoor_2.png` → Cove Lighting photo
- `indoor_3.png` → Accent Walls photo
- `indoor_4.png` → Living Room photo
- `indoor_5.png` → Dining & Kitchen photo

## 6. Add your video URL

In `src/components/ProjectVideo.js`, replace:
```js
const VIDEO_URL = "";
```
with your YouTube or Vimeo embed URL:
```js
// YouTube: const VIDEO_URL = "https://www.youtube.com/embed/YOUR_VIDEO_ID";
// Vimeo:   const VIDEO_URL = "https://player.vimeo.com/video/YOUR_VIDEO_ID";
const VIDEO_URL = "https://www.youtube.com/embed/YOUR_VIDEO_ID";
```

## 7. Set your RESEND_API_KEY

Get your API key from https://resend.com/api-keys and update `.env.local`:
```env
RESEND_API_KEY=re_your_actual_key_here
```

Test by submitting the contact form and checking that you receive the email at Minispotlights@gmail.com.
