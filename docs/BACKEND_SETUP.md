# Booking backend setup (about 20 minutes, free)

This turns on three things:

1. **Inquiries are saved** to a private database, not only sent on WhatsApp.
2. **Date checking.** When a customer picks a date, the site checks it. If it is already booked they see a friendly message and the nearest free dates.
3. **Owner dashboard** at `/admin.html`. Only the owner can sign in. They see every inquiry, move it through *New, In talks, Approved, Declined*, and add private notes. **When you press Approve deal, a place on that date is reserved automatically and silently.** Customers never see the calendar.
4. **More than one event per day.** The owner sets how many events can run on the same day (default **2**, change it any time in the dashboard's Calendar tab). A date only shows as taken to customers once that many deals are approved for it, or when the owner closes the whole day.

Without this setup the site keeps working exactly as before (WhatsApp hand-off only).

## How it stays private

| Who | Can do |
|---|---|
| Any visitor | Ask "is this date free?", get the nearest free dates, send an inquiry. Nothing else. They cannot read bookings, names, phone numbers or the calendar. |
| The owner (signed in) | Everything: read and edit bookings, approve, decline, block dates. |
| Anyone else who signs up | Nothing. Public sign-ups are switched off (step 3). |

The rules live in the database itself (`supabase/schema.sql`), not in the website code, so they cannot be bypassed from the browser.

## Steps

### 1. Create the free Supabase project
1. Go to **supabase.com**, sign up, click **New project**.
2. Name it `rari-events`, choose a strong database password (save it somewhere safe), and pick the nearest region (for example **Cape Town** or **Frankfurt**).
3. Wait about two minutes while it is created.

### 2. Create the tables and rules
1. Open `supabase/schema.sql` from this repo and find the line containing `CHANGE_ME@example.com`.
2. Replace it with **the owner's real login email**, in the same quotes. Keep it exactly the email you will use in step 3.
3. In Supabase: **SQL Editor > New query**, paste the whole file, press **Run**. You should see "Success".

> **Already ran an older version of `schema.sql`?** First run `supabase/upgrade_events_per_day.sql` once, then run the newest `schema.sql` again. Your bookings are kept. If you have not run anything yet, ignore this.

### 3. Create the owner login and lock the door
1. **Authentication > Sign In / Providers** (or **Settings**): turn **OFF** "Allow new users to sign up". This is important. It stops strangers creating accounts.
2. **Authentication > Users > Add user > Create new user**. Use the same email as step 2, set a strong password, and tick **Auto Confirm User**.

### 4. Connect the website
1. **Project Settings > API**. Copy the **Project URL** and the **anon public** key.
2. Paste them into `js/config.js`:
   ```js
   supabase: {
     url: "https://YOUR-PROJECT.supabase.co",
     anonKey: "YOUR-ANON-PUBLIC-KEY"
   }
   ```
3. Commit and push. GitHub Pages redeploys in about a minute.

> The **anon** key is meant to be public. It can only do what the rules in step 2 allow. **Never** put the `service_role` key anywhere in this repo.

### 5. Allow password-reset emails (recommended)
**Authentication > URL Configuration**: set **Site URL** to the live website address (for example `https://yourdomain.co.ke`), and add `https://yourdomain.co.ke/admin.html` to **Redirect URLs**. Supabase's built-in email sender is limited in volume, which is fine for occasional resets.

### 6. Test it end to end
1. Open the live site, fill in the form with a test booking and a date, and send it.
2. Open `/admin.html`, sign in, find the test booking, press **Approve deal** and confirm.
3. Go back to the site, pick the same date. You should see the friendly "already booked" message with other dates.
4. In the dashboard, open the booking and press **Cancel approval**. The date is free again.
5. Delete the test booking if you like (Supabase > Table Editor > bookings).

### 7. Stop the free project from sleeping
Free Supabase projects pause after about a week with no activity, which would break date checking. This repo includes `.github/workflows/keepalive.yml`, which pings the database twice a week. To switch it on: GitHub repo **Settings > Secrets and variables > Actions > New repository secret**, add `SUPABASE_URL` and `SUPABASE_ANON_KEY` with the same values as step 4.
(Or pay for Supabase Pro, which never pauses.)

## Daily use (for the owner)

- Go to `yourdomain.co.ke/admin.html` (do not link it publicly; it is hidden from search engines).
- **New** inquiries have a badge on the Bookings tab. The page refreshes itself every 45 seconds.
- Open a card to see details, call or WhatsApp the customer, fix the date, or write private notes.
- **Start talks** when you begin negotiating. **Approve deal** when you have agreed. That blocks the date. **Decline** if it falls through (you can **Reopen** it).
- **Calendar** tab: see every booked day, with "1 of 2" style counts. Click a day to see who is booked, or to **close the whole day** yourself (holiday, personal event) and reopen it later.
- **Events per day:** at the top of the Calendar tab, set how many events you can handle on the same day (1 to 10). Raise or lower it whenever your team changes. Existing approvals are kept.
- Several customers can ask for the same date while it is still pending. Only **approved** deals use up places. If a date is already full, the dashboard refuses another approval and tells you.

## What the customer sees
- Free date: "Good news! Sat, 9 Jan 2027 is available."
- Full date: "Thank you for choosing us! Unfortunately we are fully booked on Sat, 9 Jan 2027." plus three nearby free dates to tap, and a WhatsApp link. They cannot continue with a taken date.
- If two people choose the same free date at once, the second is sent back to pick another when they press send.
- If the booking service is ever unreachable, the form falls back to the WhatsApp hand-off so no customer is lost.

## Troubleshooting
| Problem | Fix |
|---|---|
| Dashboard says "Booking service not connected" | `url` / `anonKey` in `js/config.js` are empty or wrong |
| "Wrong email or password" | Check the user exists under Authentication > Users and is confirmed; use **Forgot password** |
| "This account is not the owner account" | The login email does not match the email put in `schema.sql`. Fix with SQL: `insert into public.admins values ('owner@email.com');` |
| Date check never shows a message | Open the browser console; check the URL/key, and that the project is not paused |
| Re-running schema.sql | Safe. It will not delete bookings |
| Error about `full_day` when running schema.sql | You had the older version. Run `upgrade_events_per_day.sql` first, then `schema.sql` again |

## Later upgrades
Automatic WhatsApp or email alerts to the owner on each new inquiry (Supabase Database Webhooks or Edge Functions), Cloudflare Turnstile to block bots, calendar export (Google Calendar `.ics`), and deposit payments by M-Pesa.
