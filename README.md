# SPARTANS: Trade Journal

*Disciplined self-analysis. Log, review, and compound.*

SPARTANS is a web app for journaling perpetual futures trades, built around Hyperliquid-style trading. You log a trade when you open it, complete it when you close it, and review your performance over time. Trades are entered manually; the app does not connect to any exchange.

## Features

**Two-phase logging**
- **Open:** asset, direction, margin, risk %, risk:reward, rationale and a required setup screenshot. Max risk and reward are calculated as you type.
- **Close:** actual P&L, an optional result screenshot and a post-trade review. Win, loss or breakeven and the trade duration are set automatically.

**History**
- Sortable table with All / Open / Closed filters and search by ticker, trade ID or date
- Detail drawer with rationale, review, screenshots and delete

**Analytics** (closed trades, filtered by open date: 1D, 7D, MTD, 3M, All)
- Total P&L, win rate, average win and loss, average duration
- Profit factor and expectancy
- Equity curve, daily P&L and win/loss distribution

**Accounts and data**
- Google sign-in through Supabase Auth
- Row Level Security, so each user sees only their own trades
- Private screenshot storage, accessed with signed URLs
- Editable asset list, saved in your browser

## Tech stack

- React 18 (Create React App)
- Supabase: Postgres, Auth, Storage, Realtime
- Vercel for hosting

## Getting started

### Prerequisites
- Node.js (LTS) and npm
- A [Supabase](https://supabase.com) project
- A Google Cloud OAuth client (Web application)

### 1. Clone and install

```bash
git clone https://github.com/anuragmt20/spartans.git
cd spartans
npm install
```

### 2. Set up the database

In the Supabase **SQL Editor**, run the contents of `supabase_schema.sql`. This creates the `trades` table, the access policies and a private `screenshots` bucket.

For live sync across tabs, also enable Realtime on the table:

```sql
alter publication supabase_realtime add table public.trades;
```

### 3. Configure Google sign-in

1. In Google Cloud Console, create an OAuth client and add this redirect URI:
   `https://<your-project-id>.supabase.co/auth/v1/callback`
2. In Supabase, go to **Authentication → Providers → Google** and paste the Client ID and Secret.
3. Under **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` for local development.

The Client Secret belongs only in the Supabase dashboard. Never commit it.

### 4. Add environment variables

Create a `.env` file in the project root:

```env
REACT_APP_SUPABASE_URL=https://<your-project-id>.supabase.co
REACT_APP_SUPABASE_ANON_KEY=<your-anon-or-publishable-key>
```

Never put the Supabase `service_role` or secret key here, because these values are visible in the browser.

### 5. Run

```bash
npm start
```

The app opens at `http://localhost:3000`.

## Deploy to Vercel

1. Import the repository into Vercel.
2. Add both environment variables in the project settings.
3. Deploy.
4. In Supabase, set the Site URL to your Vercel URL and add `https://<your-app>.vercel.app/**` to the redirect URLs.

## Access control

By default, anyone who can reach the app and sign in with Google can create an account. They cannot see your trades. To limit who can sign up, restrict it in Supabase Auth, or keep the Google OAuth app in testing mode with approved test users.

## Project structure

```
├── public/index.html
├── src/
│   ├── App.jsx               # App shell, tabs, auth routing
│   ├── index.js              # Entry point
│   ├── index.css             # Global styles and theme variables
│   ├── components/
│   │   ├── LoginPage.jsx
│   │   ├── LogPanel.jsx      # Open and close trades
│   │   ├── HistoryPanel.jsx
│   │   ├── AnalyticsPanel.jsx
│   │   ├── AssetSelector.jsx
│   │   └── UI.jsx            # Shared components
│   ├── hooks/
│   │   ├── useAuth.js
│   │   └── useTrades.js      # Data loading and realtime sync
│   └── lib/supabase.js       # Client, API and analytics
├── supabase_schema.sql
└── vercel.json
```

## Known limitations

- Screenshot links expire after one year.
- Trade IDs are based on the trade count, so they can repeat after a deletion.
- Breakeven trades appear in the loss share of the win/loss chart.
- The layout is designed for desktop screens.
