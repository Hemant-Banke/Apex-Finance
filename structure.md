# Apex — Structure

## 1. Components (`client/src/components/`)

### auth
- `auth/OAuthButtons.jsx` — Google / Apple sign-in buttons for the login page.

### charts
- `charts/PriceGrapher.jsx` — The one price/value chart (net worth, accounts, markets, stocks) with benchmark overlays, editable technical indicators (lines + an RSI pane), drag-to-measure, preset ranges ending in All and a calendar for custom dates; a price axis floors at 0; no candlestick view; `axisFormat` for non-rupee prices. Long series are drawn at a level of detail (≤600 points, each bucket's low and high) while every figure uses the full data; with `saveStudies` (market charts only — stock, asset, Markets) indicators and comparisons persist across charts via `lib/chartStudies`, and `symbol` keeps a chart from overlaying itself. Fetchers are `(days, growth, { pad })` — `pad` = warm-up days before the window.
- `charts/ChartTooltip.jsx` — Shared solid chart tooltip (+ `TooltipPanel`), with % change from window start.
- `charts/CompareIndexDialog.jsx` — Picker for what a chart draws besides its line; tabs Benchmarks · Fixed return (`RATE:<pct>`) · Indicators (an editor: the chart's instances with their period/σ fields, then types to add), + a search icon opening the shared Find-an-asset modal; `onAdd` adds and selects; `initialTab` per opening.
- `charts/CashflowChart.jsx` — Monthly income/expense bars + net cashflow line (`incomeLabel`/`expenseLabel`); Analytics, the Dashboard, cash account pages.
- `charts/MoneyFlow.jsx` — Analytics' money-flow card (own 6/12/24M range): monthly stacked bars of where money went with income as a line, click a month (or the average month) for Came from / Went to, a Net invested line (bought − sold) under it and in each month's tooltip, then seven window insights (savings rate, net invested with its monthly average vs the window before, invested from income, months invested, months overspent and how they were covered, cash added, lifestyle share) vs the window before.
- `charts/BandCursor.jsx` — Tooltip cursor for bar charts: a soft band over the hovered slot instead of ComposedChart's bright full-height line (`count` = slots). Width from `chartBandWidth` (lib/utils).
- `charts/CategoryBreakdown.jsx` — Ranked category ledger: stacked share bar (hover-linked), rows with icon, count/avg, trend sparkline (when `series`), share and prior-window change; `onSelect`/`active` make rows filters (Analytics, Transactions).
- `charts/MonthlyLedger.jsx` — Month-by-month In · Out · Net · Saved ledger with best/worst markers and an Average-month line; Analytics and cash account pages.

### accounts
- `accounts/AccountCard.jsx` — One account as a dark card dithered in its type's colour (styles in `.account-card*`): `CardDither` face, a faint dot screen, a dotted hover sheen, chip icon, embossed type mark, balance, cash/invested and 90-day move, type set like a card network, share.
- `accounts/CardDither.jsx` — An account card's dithered face: a corner wash in the type's colour and the 90-day balance as dithered terrain; brightens on hover.
- `accounts/AccountsEmpty.jsx` — Accounts page with no accounts: a `GardenEmpty` with four starter cards (bank, brokerage, retirement, card/loan), each opening New account with that type.
- `accounts/AccountEmpty.jsx` — A brand-new account's page body in place of the chart and activity: a left-aligned `GardenEmpty`: what will appear (cash or investment wording), Add asset / Add transaction / Import statement.

### plan
- `plan/FreedomHero.jsx` — Plan page hero: gilt card over the money-garden `DitherField` (with falling petals), which grows fuller with FIRE progress and floods the card at FIRE; lean/FIRE/fat tiers are built around the CHOSEN spend; "Free at N" headline, gold progress ring, Coast FIRE progress readout (gold rule), lean/regular/fat (chosen one in gold). House colours only — ink and gold.
- `plan/Journey.jsx` — Milestone strip under the path chart (which hides its own x-axis), on the same age axis (`inset` = plot margins): each milestone's dashed line runs from the chart down to its dot; labels below in two staggered rows. Milestones from `planModel.journeyMarks`, rounded to whole ages so the lines meet the chart's yearly hover steps.
- `plan/PlanControls.jsx` — Compact assumptions board (its `Dial`/`Field`/`GroupHead`/`Choice` live in `ui/AssumptionControls`) (spending and corpus sections carry bold titles with their figure; spending split essential/discretionary/unclassified with amounts and shares): typed `.plan-field` inputs for exact values (ages, monthly investing, custom spend), gold `.plan-range` sliders only for the four rates (explanations in tooltips), spending choice (radio cards — the chosen one raised (lighter surface, no border) with a filled white radio mark) with its composition bar, what-counts toggles; consequences in the header line. Persisted on the device.
- `plan/RunwayTiers.jsx` — Months of spending covered by cash → + liquid → + locked-in → net of debts.
- `plan/ProjectionChart.jsx` — Corpus by age in today's rupees with FIRE number, retirement, FI and depletion markers.
- `plan/IndependenceCard.jsx` — The plan in brief for the Dashboard: progress to the FIRE number, FI age, Coast FIRE, retirement surplus, runway.
- `plan/SensitivityGrid.jsx` — FI age across withdrawal rates × returns (CSS grid), deeper garden green = sooner, yours (or the nearest cell) as the one light chip.

### goals
- `goals/GoalsCard.jsx` — Dashboard summary of the goal plan (same `useGoalPlan`, same saved assumptions, so it cannot disagree with the Goals page): goals on target, this month's goal money by goal against the cap, spare and set-aside, then the next four goals with cost then and odds.
- `goals/GoalsView.jsx` — The Goals page body: masthead (cost when due, on-target count; band: set aside today, invested a month, cap, spare), `GoalTimeline`, `GoalCard` selector grid, `GoalDetail` of the selected goal, `PlanRoutes` beside `GoalAssumptions`, then `PlanLevers`. Solves via `useGoalPlan`.
- `goals/GoalForm.jsx` — Add/edit a goal on one unscrolled screen. Left, four steps: What (type `TypePicker`, name, cost via `MoneyInput`, inflation prefilled per type), When (one field: Months/Years/Date tabs over the number or date, capped at 60 years / 720 months; priority as a `StepSlider`), Paid out (All at once / Spread out with a − N + years stepper, capped at 40, and a line saying what that means), Invested (the risk `StepSlider` with "Apex picks" as its detached first stop; the step header states the mix). Right, a deeply inset ticket: the corpus needed (one figure for a lump sum; a spread goal also shows the total paid out), today-vs-then bars (a spread goal's payouts anchored at the right end), a facts list, and the submit button. No contribution inputs.
- `goals/GoalDetail.jsx` — One goal inside the whole plan: odds vs its tier's target, corpus needed, set aside today (and how far that alone gets it), first monthly amount, middle outcome, average shortfall; the fan chart under the plan; Money in (earmark by account, monthly by phase routed to accounts) and Money out (payouts by account); glide path; its own levers (date +1y, trim 10%, from scratch, bolder mix) via `LeverEffects`.
- `goals/GoalCard.jsx` — A goal as an account-style metal card (`CardDither` in the goal's colour, the plan's middle path as terrain): cost when due, the plan in one line (set aside · ₹/mo from when), priority, odds dot. Selection raises the card, never outlines it.
- `goals/GoalTimeline.jsx` — Measured SVG timeline: each goal at its date as a ring filled to its odds (stems on collision-free levels; spread payouts along the axis), and below the axis the monthly plan hanging as stacked bands per goal against the dashed cap. Hover links ring, band and legend; click selects.
- `goals/PlanRoutes.jsx` — "Where the money goes": Now (moves between accounts and classes, unused money), Each month (per phase: split by goal, then by account), Payouts (dated, by account).
- `goals/PlanLevers.jsx` — Plan-wide sensitivity (each lever re-solves the plan). Exports `LeverEffects`: goals crossing their target, odds of goals below target, change in spare money (shown only above 1% of headroom).
- `goals/GoalAssumptions.jsx` — The plan's assumptions as controls: monthly cap (default the surplus) and its yearly rise, class returns, inflation shift, emergency reserve, target odds per priority, and which accounts the plan may draw on. Per device.
- `goals/PlanAccount.jsx` — An account tag in the plan (type icon + name); one the plan recommends opening is dashed with a "new" chip.
- `goals/PlanMethod.jsx` — Modal ("How it works" in the Goals masthead) explaining the optimisation in 11 parts — inputs, corpus, markets, a pot's linearity, utility, constraints, the greedy solve and repricing, routing to accounts, levers, what it leaves out — with this plan's live numbers and `PLAN_METHOD` constants. Formulas are typeset with KaTeX (`F rows={[[tex, note]]}`).
- `goals/GoalCharts.jsx` — `GoalFanChart` (10th–90th percentile band, median, needed), `GlidePathChart` (equity/debt/gold by year).

### cashflow
- `cashflow/CashflowPanel.jsx` — A cash/debt account's counterpart to `AllocationPanel`: window control, profile, chart + ledger, category breakdowns, patterns (fetches `/accounts/:id/cashflow`).
- `cashflow/CashflowProfile.jsx` — Account role verdict (salary / spending / pass-through / savings; paid-in-full for cards), savings-rate scale, monthly figures (earned, spent, saved, runway, committed), where-it-came-from / where-it-went bars.
- `cashflow/SpendingPatterns.jsx` — Spend calendar from the first active month, time-of-month split, recurring payments, saving potential.

### forms
- `forms/TransactionForm.jsx` — Add/edit cash transactions (income, expense, transfer, adjustment).
- `forms/TxnTypeTiles.jsx` — The coloured cash-type tiles (icon + label); shared by the transaction form and import review (`inline`).
- `forms/TypePicker.jsx` — Generic dropdown-select (searchable, clearable); replaces native `<select>`. `showIcon` puts the chosen option's icon in the closed picker.
- `forms/CategoryPicker.jsx` — Hierarchical category picker wired to the categories API.
- `forms/CategoryMultiPicker.jsx` — Multi-select category filter: tick whole groups or single categories (tri-state groups, search); used by the Transactions ledger.
- `forms/DatePicker.jsx` — Date picker + `DateRangePicker`.
- `forms/MoneyInput.jsx` — ₹ amount field with live Indian digit grouping (25,00,000), caret preserved, compact echo (₹25L) once ≥ ₹1L. Value is a number or null.
- `forms/EmojiPicker.jsx` — Searchable emoji grid for category icons.
- `forms/RecurrenceFields.jsx` — "Repeat" toggle + schedule fields for subscriptions.

### import
- `import/ImportModal.jsx` — Two-step statement import dialog (upload → review).
- `import/StatementUpload.jsx` — File drop/upload for PDF/CSV/HTML/image statements.
- `import/TransactionReview.jsx` — Review/edit parsed rows before importing.
- `import/ConfidenceBadge.jsx` — Single confidence pill for the whole parsed file.

### layout
- `layout/AppShell.jsx` — App frame: sidebar navigation, the top bar, and the page outlet (a layout route — it stays mounted across pages; pages render through `<Outlet>` under `Suspense`, keyed by path). `useScrollMemory` on `<main>`: Back restores the scroll, a new page opens at the top.
- `layout/TopBar.jsx` — The sticky top bar: back link, a one-line breadcrumb (section icon + section › page name), page actions, global market search (⌘K). Pages fill it with `<PageBar back title actions>` — back/title as data through context, actions portalled; `TopBarProvider` holds the state.
- `layout/PriceBasis.jsx` — Sidebar card: the Live prices switch and what every figure is really as of ("Assets at close of Mon 5 Oct · cash as of today", "Live · 18:02", or "Quotes unavailable · showing close of …" when a live fetch fell back), read from the last priced response's `asof`.
- `layout/DesktopOnly.jsx` — Gates the app to wide, hover-capable screens.

### market
- `market/MarketSearch.jsx` — Asset search (your holdings, then assets you fully sold, then market hits).
- `market/AssetTransactionForm.jsx` — Buy/sell form for an asset (metals, FX, rates, recurrence).
- `market/AssetIcon.jsx` — Company/asset logo with fallbacks.

### markets
- `markets/QuoteTile.jsx` — Index/asset tile: level, 1D delta, 1W/1M/1Y, sparkline; links to the asset page when it has a `symbol`.
- `markets/SectorMap.jsx` — Nifty 500 sector treemap + ranked table, drillable to stocks.
- `markets/FlowsPanel.jsx` — FII/DII/MF flows ledger, chart and positioning.

### economy
- `economy/StoryGrid.jsx` — The "What's happening" findings, one ruled row each: the key figure (`stat`), the headline (its sentence opens under "Why"), then a small labelled trend (`spark`) or signed in/out bars (`bars`), with a link that scrolls to the chart. `StoryLede` is the lede paragraph with its figures lifted out.
- `economy/BopFlow.jsx` — One quarter's balance of payments as a Sankey (earned and borrowed → India → spent and sent), a quarter picker and a one-line summary.
- `economy/BopHistory.jsx` — Quarterly BoP bars: current account by part, capital flows by channel, or foreign investment gross in/out (FDI and portfolio arriving vs leaving, since FY24), with the CA / reserves / net line.
- `economy/WorldStanding.jsx` — India's share of world output (PPP) since 2000 against China and the US, IMF projections dashed; and who supplies the world's growth in a year (share × growth, top 10 + the rest).
- `economy/WorldMap.jsx` — The world as a choropleth (geometry from `lib/worldMap.json`): capital in/out (−current account), direct investment, markets 1Y in $, growth, income per head; hover tooltip, click or search to pick the page's country, a leaders strip (economies above $200B).
- `economy/Flag.jsx` — A country's flag from its ISO3 code (flagcdn.com images, not emoji, which Windows draws as letters); `CountryHeading` is the flag + name heading over the selected economy.
- `economy/CountryProfile.jsx` — Any economy but India from IMF/World Bank figures: masthead (growth, size and rank, shares of world output and growth, inflation, current account, debt, FDI, exports, remittances), `PeerCompare` focused on it, its country fund in `PriceGrapher`.
- `economy/PeerCompare.jsx` — A country (`focus`, India by default) against 11 peer economies and the world/emerging/advanced groups, one measure at a time (growth, investment, savings, manufacturing, FDI, current account, inflation, income): a ranked bar list and the measure over time.
- `economy/Contribution.jsx` — `ContributionChart` (stacked contributions to growth in pp per quarter + the total's growth line; click selects a quarter) and `ContributionTable` (share · growth · contribution as a `DivergingBar`, rows summing to the total).
- `economy/Production.jsx` — What India makes: GVA by industry as contributions to output growth, a share-of-output bar and the selected quarter's ledger.
- `economy/Spending.jsx` — What the output is spent on: households, investment, government, net exports, rest — sources of growth, or shares of GDP.
- `economy/CapitalRotation.jsx` — Country stock markets in US dollars (US-listed country funds) ranked over a window with the gap to the world's market; the pull strip: US 10Y, dollar index, India's yield premium.
- `economy/SavingInvestment.jsx` — Gross saving by sector against fixed investment, % of GDP by fiscal year, with the spare saving.
- `economy/ReservesRupee.jsx` — Weekly forex reserves by holding (stacked) beside USD/INR.
- `economy/FpiFlows.jsx` — Monthly FPI net flows (equity / debt / other) with calendar-year totals.
- `economy/FundFlows.jsx` — AMFI monthly net inflows by class (active equity, index & ETFs, hybrid, gold/silver ETFs; debt optional), industry and equity AUM, folios.
- `economy/BankCredit.jsx` — Bank credit vs deposit growth (fortnightly) and credit growth by sector against a year ago.
- `economy/LiquidityMoney.jsx` — Daily system liquidity (area, split at zero: teal surplus, amber deficit) with its 30-day average, beside M3 and currency growth.

### portfolio
- `portfolio/HoldingsBook.jsx` — The holdings book on Analytics and an account's page: one line per position (size·gain bar, value, return, today), full numbers on click, optional hover Change.
- `portfolio/HoldingLink.jsx` — A holding's name linked to its company/asset page (plain text if self-priced); passes router state `from` so the page's back link returns to the origin.
- `portfolio/AllocationBar.jsx` — Allocation as a stacked bar (`showValue={false}` when slices are not money; `legend`, `active`/`onActive` for linked hover, per-item `color`; exports `OTHER_TONE`/`CASH_TONE`).
- `portfolio/PortfolioProfile.jsx` — Portfolio style verdict on a risk scale, portfolio figures (growth share, yield, in profit, liquid, holding age), asset-class / market-cap / sector bars; clicking a slice opens the holdings counted in it and why. Exports `Figure`.
- `portfolio/AllocationPanel.jsx` — Renders `PortfolioProfile` (prop `profile`) above the breakdown. Full allocation card: lenses (asset type / holding / account), value bar over cost bar (drift), concentration stats, per-slice table. Analytics + investment account pages (`cash` adds an idle-cash slice).
- `portfolio/CalendarPerformance.jsx` — Calendar view on Analytics: Investments (time-weighted return / ₹ gain) or Cashflow (net / saved %) by day (12 mini-month calendars + weekday averages), month (year × month heatmap table with a seasonality row) or year; best/worst, up share, average/median, swing, streaks, deepest fall.
- `portfolio/ContributionBreakdown.jsx` — Per-holding contribution to return over a window (`account` scopes it, `bare` drops the card).
- `portfolio/PerformancePanel.jsx` — An account's performance: total gain, unrealised, realised, XIRR, last session, invested, then its contribution table.
- `portfolio/ChangeHoldingModal.jsx` — Dialog to buy more of, or sell, an owned position.
- `portfolio/PositionCard.jsx` — "Your position" card for the stock and asset pages: takes portfolio holdings whole; market value · return (realised beneath) · today · quantity (avg vs now) as one ruled row, then the cost-vs-worth `GainBar` (exported from HoldingsBook) and a held-since / accounts line.

### stock
- `stock/PricePerformance.jsx` — `StatGrid`, `RangeBar`, `Performance` for stock/asset pages (`benchLabel={null}` drops the benchmark rows).
- `asset/IndexProfile.jsx` — NSE index valuation, breadth, sector split and members with day contribution.
- `asset/FundProfile.jsx` — Fund house, category, plan/option, ISIN and sibling plans.
- `asset/FundPortfolio.jsx` — A fund / ETF / foreign index's holdings, sectors, asset mix and terms (`data.portfolio`).
- `asset/MetalProfile.jsx` — Gold/silver price by purity, world price, domestic premium, gold-silver ratio.
- `asset/ReturnSplit.jsx` — A rupee return split into asset-in-own-currency and the currency's move.
- `asset/HoldingExperience.jsx` — Monthly SIP outcomes (XIRR) and rolling 1Y/3Y returns vs benchmark.
- `stock/CompanyFinancials.jsx` — Average revenue/profit growth (3Y/5Y/10Y/12M, `financials.growth`), then annual/quarterly results, debt and cash-flow chart + table (`money` from `companyMoney`).
- `stock/PeHistory.jsx` — Historical P/E card (stock, index, and a fund/ETF via its benchmark index): weekly P/E vs its 1/3/5/10Y average (±1 SD band), range bar and a cheap/dear sentence (`valuation.history` / `valuationHistory`).
- `stock/Peers.jsx` — The company among its sector peers (abroad: "often compared with"): its rank chips (cap, 1Y, growth), then one table grouped Valuation · Share price · Growth, with this company raised on top and a median row.
- `stock/Ownership.jsx` — Shareholding pattern over 12 quarters; abroad, insiders/institutions + largest holders.

### transactions
- `transactions/TransactionRow.jsx` — The one transaction row used in every list (`leading` slot, `selected` tint).
- `transactions/SpendCalendar.jsx` — Daily in/out calendar heatmap (weeks × weekdays), green/red against the median day, with per-weekday averages; scrolls sideways when long; click a day to pick it.

### ui
- `ui/Button.jsx` — Button primitive (variants, sizes, icon).
- `ui/Card.jsx` — Surface primitive (gilt / garden / compact / flush); `garden` puts the money garden behind a page's top card.
- `ui/Badge.jsx` — Small status chip.
- `ui/Checkbox.jsx` — Square checkbox (`accent` master / `plain` row); is a `<button role=checkbox>`.
- `ui/Modal.jsx` — Portaled titled dialog; nests.
- `ui/ConfirmModal.jsx` — Confirmation dialog (replaces `confirm()`).
- `ui/Popover.jsx` — Portaled floating panel used by all pickers.
- `ui/Masthead.jsx` — Page headline figure + component band (`MastheadFigure`); `to` makes it a link.
- `ui/SectionHeader.jsx` — Eyebrow/title/action header above a block.
- `ui/Delta.jsx` — Signed change chip with arrow (`invert` for spending).
- `ui/DivergingBar.jsx` — Signed bar from a shared zero.
- `ui/Tip.jsx` — THE metric explainer: a dotted-underlined label that shows a short definition on hover/focus (Radix tooltip, popover surface). `text` wins, else `term` (or a string child) is looked up in `lib/glossary`. `MastheadFigure`, `Stat` and the figure/column helpers on every page use it.
- `ui/RowAction.jsx` — The hover icon action on a list row (transaction edit/delete, a holding's Change).
- `ui/SegmentedControl.jsx` — THE selector (pill track; pills fill the track edge to edge, no inner padding): every window/range/view/filter/tab and form choice. `size` sm/md/lg, `block`, `ringless` (no track border or tone ring), `solid` (active toned pill filled, light text — the Buy/Sell switch), options take `icon`/`hint`/`tone`/`count`, `children` for extra pills.
- `ui/StepSlider.jsx` — Slider over a few ordered stops on a coloured gradient track (`stops: [{key,label,color,icon?,detached?}]`), lit up to the chosen stop; labels are clickable, keyboard/drag via a hidden range input. A leading `detached` stop (with an `icon`) sits off the scale, joined by a dotted line — an option that is not a point on it (the goal form's "Apex picks"). For SCALES (priority, risk) — unordered choices stay on `SegmentedControl`.
- `ui/Switch.jsx` — On/off switch with label and optional sub-line, the whole row the control (white knob when on). Used by the sidebar's Live prices and the goal form's use-existing-money.
- `ui/AssumptionControls.jsx` — The controls of an assumptions board, shared by the Freedom Plan and the goal plan: `Dial` (slider with its value), `Field` (typed number with unit), `GroupHead` (section title with its figure), `Choice` (radio/check card).
- `ui/ShowMore.jsx` — Collapses long lists (head or both-ends mode).
- `ui/Sparkline.jsx` — Tiny SVG trend line (`zero` draws the zero line instead of the fill, for series that cross it).
- `ui/BackLink.jsx` — The one "back" control; `compact` = a 34px chip alone, centred (the top bar).
- `ui/Spinner.jsx` — The view/panel loader: a disc of gold dots on the dither lattice with a ripple running outward (`Bloom`, also exported). `height`, optional `label`. PriceGrapher uses it while loading.
- `ui/TopProgressBar.jsx` — Top-of-page bar driven by in-flight API requests.
- `ui/AppLoader.jsx` — Branded full-screen boot loader.
- `ui/GardenEmpty.jsx` — THE empty state: the money garden (`DitherField`, falling petals, fading up from the foot) behind an optional icon/eyebrow, title, text and actions. `card` (default) wraps it in a gilt card; `card={false}` fills a section inside one; `oneLine` keeps the text to a single line. Used by Goals, Accounts, an empty account, Analytics, Settings and the Dashboard.
- `ui/DitherField.jsx` — Static dithered "money garden" (flowers, ₹ coin-blooms, banknote leaves), drawn once; a cursor lens reveals it in colour, or `full` shows it outright (sign-in pages). `fall` adds CSS-stepped falling petals (default with `full`; the Plan hero opts in under its lens). `petalsOnly` draws just the falling petals (no garden, no lens) — the Dashboard's Independence card. It slides a background rather than a transform, so text over it stays crisp.
- `ui/ApexLogo.jsx` — SVG logo mark.
- `ui/Divider.jsx` — Horizontal rule (neutral or gilt).

### Pages (`client/src/pages/`)
- `Login.jsx` / `Register.jsx` — Auth entry (OAuth + email) / manual signup.
- `Dashboard.jsx` — Net worth masthead, net-worth chart, vital signs strip (investment gain + XIRR, portfolio style, savings rate, cash runway, spent this month), portfolio (allocation, 1D, gainers/losers) beside where it went (equal height), cashflow (avg in/out/net/saved + chart) beside Independence, recent activity; recent activity beside `GoalsCard`.
- `Accounts.jsx` — Net-position masthead with assets-by-type bar, accounts grouped by type as `AccountCard` grids (each type its own colour), liabilities; `AccountsEmpty` when there are none.
- `AccountDetail.jsx` — One account: masthead, history chart, cashflow panel (bank/wallet/other/debt), allocation, performance (any account that has traded), holdings, activity; `AccountEmpty` instead of chart and activity when it has no transactions; a "No open positions" card on an investment account with history but nothing held.
- `Transactions.jsx` — The ledger: period masthead vs the prior window, spending calendar, largest outflows, clickable category breakdown, type chips with counts, search/account/amount/sort filters, day-grouped list, bulk select-delete with undo, CSV export, add/import.
- `Analytics.jsx` — Masthead, net-worth chart, allocation, performance (+ contribution), holdings, cashflow, categories.
- `Goals.jsx` — Goals (`/goals`, own sidebar entry): loads the spending profile, accounts and portfolio (the plan's inputs), renders `GoalsView`.
- `Plan.jsx` — the Freedom Plan, FIRE & retirement (`/plan`): `FreedomHero`, assumptions, `Journey`, assumptions, the path, retirement check (surplus/shortfall, SIP to close, money lasts until), runway tiers, sensitivity, levers.
- `Markets.jsx` — Indian market overview, growth chart, sectors, flows.
- `Economy.jsx` — The world, then one economy (`/economy?country=ISO3`, India by default): `WorldMap`; for another country `CountryProfile`; for India the masthead (growth, size and rank, share of world output and growth, investment rate, current account, rupee), "What's happening" (lede + `StoryGrid`), then India in the world (`WorldStanding`, `PeerCompare`) → what it makes and spends (`Production`, `Spending`) → where global capital goes (`CapitalRotation`, INDA vs the world in `PriceGrapher`, `FpiFlows`) → money crossing the border (`BopFlow`, `BopHistory`, `ReservesRupee`) → capital at home (`SavingInvestment`, `FundFlows`, `BankCredit`, `LiquidityMoney`).
- `Stock.jsx` — One company in full; `/markets/stocks/:nse` and `/markets/world/:yahoo` (`global` prop).
- `Asset.jsx` — Price page for any non-NSE-equity instrument.
- `Settings.jsx` — Subscriptions, custom categories, and AI (connections + the connector); `?tab=` opens a section.
- `Assistant.jsx` — The assistant (`/assistant`): conversation list, streamed answers with tool progress, suggestions, the model picker in the top bar; empty state offers a connection or the connector.
- `ConnectAuthorize.jsx` — `/connect/authorize`: the consent page Claude / ChatGPT send the user to before the connector can read their data (outside the shell; resumes after sign-in).

### Assistant (`client/src/components/assistant/`)
- `Markdown.jsx` — The markdown subset the assistant writes, rendered as React elements (never HTML); numeric table columns right-aligned in the ledger face.
- `ConnectAiModal.jsx` — Connect a provider with the user's own API key (checked by listing its models, which fills the model picker), or edit a saved connection.
- `AiConnections.jsx` — The user's AI connections: default, edit, remove; plus `ConnectorPanel`.
- `ProviderLogo.jsx` — An AI provider's logo (logo.dev by domain) on a light tile, so black marks stay visible; a plain icon for a custom endpoint or a failed load.
- `ThinkingLine.jsx` — The assistant's working state: a small bloom, a rotating money-themed word with a gold shimmer, and seconds elapsed.
- `ConnectorPanel.jsx` — "Use Apex inside Claude or ChatGPT": the connector URL, setup steps, apps with access (revoke).

### Context (`client/src/context/`)
- `AuthContext.jsx` — User/session state and auth actions.
- `ToastContext.jsx` — Toasts with optional action (Undo).
- `PricingContext.jsx` — The sidebar's Live prices switch (`usePricing()` → `{ live, setLive }`), persisted via `lib/pricing`.

---

## 2. Helpers

### Client (`client/src/lib/`)
- `api.js` — Axios client + `authAPI`, `accountsAPI`, `transactionsAPI`, `dashboardAPI`, `subscriptionsAPI`, `marketAPI`, `marketsAPI`, `economyAPI`, `importAPI`, `categoriesAPI`, `networthAPI`, `assistantAPI` (`chat` streams over fetch), `mcpAPI`, `subscribeLoading`, `clearResponseCache` (GETs are cached 60s — priced ones 5 min, retired when a newer `X-Price-Snapshot` arrives — and shared while in flight; any write clears the cache).
- `glossary.js` — One- or two-sentence definitions of every metric label (`explain(label)`: exact, case-insensitive, then patterns like "Beta to the …"). Add new metrics here, not inline.
- `goals.js` — Goals for the UI: `GOAL_TYPES` (icons, default inflation and payout), `ASSET_COLORS`, `monthsUntil`, `goalModel` (one goal's own cost, corpus, mix — no simulation), `oddsTone`, `goalColours`, `GOAL_DEFAULTS`; re-exports `goalMath`.
- `goalMath.js` — Dependency-free goal maths shared with the plan worker: `PRIORITIES`, `ASSETS`, `STRATEGIES`, `PAYOUT_MIX`, `mixAt` (glide path), `mixReturn`, `monthsBetween`, `withdrawals`, `requiredCorpus`, `addMonths`, `horizonLabel`.
- `calendar.js` — Calendar performance, pure: `rollUp(days, 'day'|'month'|'year')` (gain summed, return compounded), `metricOf`, `periodStats` (best/worst, up/down, mean/median, sd, streaks), `maxDrawdown`, `cashTotals`, `byWeekday`, `byCalendarMonth`, `scaleCap`, `periodLabel`.
- `moneyFlow.js` — Money-flow vocabulary, pure: `SOURCES` / `USES` (key, label, fixed hue; cash in muted ink), `flowValues(row)` (net cash/debt split onto their side), `sumRows(rows, div)`, `isActive`, `flowRatios` (savings, invest, lifestyle).
- `worldMap.json` — Equal Earth world geometry pre-projected to SVG paths (1000×500) keyed by ISO3, plus centroid dots for countries too small for the 110m outlines and `a2` (ISO3 → ISO2, for flags); built from Natural Earth (world-atlas) offline, no runtime map library.
- `economy.js` — `usdBn` (US$ billions), `signedPct`, `usdSize`, `ordinal`, `WORLD_BENCHMARKS` (country-fund overlays), `FLOW_TONE` (one hue per kind of cross-border money), `bopFlows(items)` (a quarter's BoP as balanced inflows / outflows).
- `goalPlan.js` — The plan across all goals (pure): `fundingSources` (liquid money per account by class, less the reserve), `buildPlan` (seeded Monte Carlo + greedy marginal allocation, strict priority tiers to target odds, scarcity-priced pools, earmarks, monthly phases, routing to accounts, moves, payouts), `planLevers`, `goalLevers`, `PLAN_DEFAULTS`, `withDefaults`, `PLAN_METHOD` (the fixed constants — scenarios, λ, κ, step size, price cap, seed — so the method modal never states a number the code does not use).
- `goalPlan.worker.js` — Runs `buildPlan` then the levers off the main thread.
- `useGoalPlan.js` — `useGoalPlan(input, settings, focusId)` (worker, debounced, stale answers dropped), `goalPlanInput` (slims goals/accounts/portfolio/spending for the worker), `load`/`saveGoalPlanSettings` (localStorage `apex_goal_plan`).
- `dither.js` — Shared ordered dithering on the 3px lattice: `CELL`, `DOT`, `threshold`, `paintDots` (the garden's rule), `paintTone` (alpha → dot density). Used by `DitherField` and `CardDither`.
- `planModel.js` — `planModel(data, settings)`: the whole FIRE plan from summary + portfolio + spending profile; `loadPlanSettings`, `journeyMarks`, `PLAN_DEFAULTS`, `PLAN_STORE_KEY`. Shared by Plan and Dashboard.
- `fire.js` — Pure FIRE maths in today's rupees: `realRate`, `fireNumber`, `yearsToTarget`, `coastNumber`, `requiredMonthly`, `corpusForYears`, `project`.
- `portfolioStyle.js` — `STYLES` bands and `portfolioStyle(profile, cash)` → growth share + verdict (PortfolioProfile, Dashboard).
- `backState.js` — Back memory. `useBackState(id, initial)` is `useState` kept per history entry (sessionStorage `apex_back`), so Back returns a page to its selections; `useScrollMemory(ref)` does the same for a scroll box.
- `chartStudies.js` — The indicators and comparisons shared by every `PriceGrapher` (localStorage `apex_chart_studies`): `loadStudies`, `saveIndicators`, `saveCompareChange(prev, next, catalogue)` — saves only add/remove gestures, so a page's default benchmark is never stored.
- `indicators.js` — Technical indicators, pure: `INDICATOR_TYPES` (sma, ema, bb, rsi + their editable `params`), instances `{ id, type, period, width? }` via `newIndicator`, `indicatorLabel`, `clampParam`, `computeIndicator(ind, values)`, `lookbackDays(inds)` (warm-up to fetch, 50-day buckets), `paddedDays(days, opts)` for daily-series fetchers.
- `accountPickerOptions.jsx` — account-type icons (`TYPE_ICON`), per-type colour + group name (`ACCOUNT_TYPE_STYLE`), TypePicker options.
- `utils.js` — the shared client helpers:
  - Money: `formatCurrency`, `formatNativeCurrency`, `formatCompact`, `formatCrore`, `compactIfLarge`, `formatSigned`.
  - Numbers: `formatCount` (counts/quantities in Indian grouping), `formatPct`, `formatPoints` (pp), `pctChange` (% change from a positive base, else null), `axisCompact`.
  - Dates: `todayStr` (IST today), `toDateInput` (stored date → "YYYY-MM-DD"), `formatDate`, `formatDateShort`, `MONTHS_SHORT`, `monthLabel`, `dayLabel`, `monthYearShort`, `fiscalYear`, `fiscalQuarter`.
  - Transactions: `getTransactionColor`, `getTransactionSign`, `getTransactionName`.
  - Colour: `CHART_COLORS`, `pnlColor`; plus `cn` (class names).
- `constants.js` — `ACCOUNT_TYPES`, `TRANSACTION_TYPES`, `ASSET_TYPES`, `BENCHMARKS`, purity/rate/market asset predicates (`isManualSymbol`, `isSelfPricedHolding`, …), label lookups.
- `markets.js` — `WINDOWS`, `windowOf`, `toChartSeries`, `formatLevel` (price at market precision), `rupeeLevel` (₹ share price), routing (`backTarget` — an instrument page's back link from router state, `stockPath`, `assetPath`, `viewPathFor`, `nseSymbolOf`).
- `categoryNames.js` — Cached category taxonomy; `useCategoryNames`, `describeCategory`.
- `confidence.js` — Import confidence bands/labels (mirrors server).
- `numericInput.js` — `numericOnly({signed})`: props for a number `<input>` that let through only digits, one `.` and (if signed) `−` — typed, pasted or dropped (Safari otherwise accepts any text) — and blur on wheel — every amount/units/price field in the transaction, asset and import forms; `wholeNumber(raw, max)`: digits only, capped, null when empty.
- `pricing.js` — The app-wide price basis (`isLive`/`setLive`, localStorage `apex_live_prices`, default off) and `takesBasis(url)`, which the API interceptor uses to add `fetchLatestBal` to every endpoint that values assets.
- `recurrence.js` — `FREQUENCIES`, `emptyRecurrence`.
- `categorySelection.js` — Multi-category selection rules (`groupState`, `toggleGroup`, `toggleCode`, `isSelected`); a group never coexists with its own children.
- `undo.js` — `toCreatePayload` to re-create a deleted transaction.
- `accountPickerOptions.jsx` — Account-type icons and TypePicker option builders.

### Server utils (`server/utils/`)
- `constants.js` — `DAY_MS`, `IST_OFFSET_MS`, headers, account/transaction/asset types.
- `helpers.js` — Date math (`midnight`, `toDateStr`, `todayMs`, `t1Ms`, …), `parseNumber`, quote name/type mapping.
- `httpError.js` — `HttpError`, `badRequest`, `notFound`.
- `transactionHelpers.js` — Cash/asset impact of a txn, `flipTx`, impact/txn maps by account.
- `tsHelpers.js` — `tsAdder` (merge), `tsConcat` (append), `sliceStartIndex`.
- `assetClass.js` — `classify(holding, ctx)`: asset-class fractions (hybrids split), SEBI cap tier, region, sector, locked.
- `spendClass.js` — `spendClass(code)`: essential / discretionary / other from a category code (longest prefix wins).
- `assetPricing.js` — Metal per-gram pricing, purity, rate accrual, `resolveUnitPrice`, `listedAssetType` (a traded gold/silver instrument → `etf`). `accrueLot`/`mergeLots`: per-lot accrual pool for rate assets.
- `currency.js` — FX symbol + currency normalisation.
- `recurrence.js` — `FREQUENCIES`, `occurrencesBetween`.
- `secretBox.js` — AES-256-GCM `seal`/`open` for secrets at rest (users' AI keys; `AI_KEYS_SECRET`), `hint` (last four).
- `safeUrl.js` — `assertPublicHttps`: a user-supplied endpoint must be https and resolve to a public address.
- `series.js` — `round`, `pctChange` (server; client equivalent in `lib/utils`), `toSorted`, `valueAt`, `windowReturns`, `WINDOWS`, `xirr`, `sipReturns`, `rollingReturns`, `peWindows` / `weeklyPoints` (historical P/E bands — stock and index pages), `filingsGrowth` (a company's compounded revenue/profit growth from its filings — the stock page and peer growth), `holdingExperience` (SIP + rolling, shared by stock and asset pages).

### Server lib (`server/lib/`)
- `aiProviders.js` — The assistant's model calls on the USER's key: Anthropic (SDK, cached system prompt, refusal fallback) and any OpenAI-compatible API (OpenAI, Gemini, OpenRouter, Groq, … or a custom https endpoint). `runStep` streams one tool-loop step, `toolResults`, `listModels` (doubles as the key check), `fromTranscript`, `repair`.
- `llmService.js` — All Claude calls on the APP's key: extraction (text/image) and categorisation. Long text is split into ~12k-char chunks, 4 at a time, and merged.
- `statementParsers.js` — `parseStatement`: regex parsers (`parseDematText` for CDSL/NSDL demat statements, HDFC lines, `parseLedgerBlocks` for date-block layouts like Union Bank) and HTML, with LLM fallback.
- `txnFeatures.js` — `buildFeatures(rows)`: per-row payee, payee kind (business / vendor QR / person), file-wide payee count, days and median, weekday, day of month, hour — the behavioural signals the LLM categoriser reasons from.
- `categoryRules.js` — Keyword category rules, merchant tokens, Misc fallback.
- `confidence.js` — Per-stage scoring and file-level confidence summary.

### Server scripts (`server/scripts/`)
- `fixListedMetals.js` — Retypes purity-less gold/silver rows (misfiled ETFs) to `etf` and rebuilds; dry run unless `--apply`.

---

## 3. All files

### Root
- `README.md` — Project readme.
- `CLAUDE.md` — Architecture and conventions guide.
- `structure.md` — This file.
- `assets/*.png` — Screenshots and logo inspiration.

### Client config
- `client/package.json`, `vite.config.js`, `eslint.config.js`, `postcss.config.mjs`, `index.html`, `.env.example` — Build/tooling config.
- `client/public/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png` — The tab icon: the `ApexLogo` mark in accent gold on the app's ink (PNGs for Safari, rendered from the SVG). `icons.svg` — static icons.
- `assets/logo.svg` — The same mark, gold on transparent, for the README.
- `client/.claude/agents/*.md` — Claude Code agent definitions.
- `client/src/main.jsx` — React entry point.
- `client/src/App.jsx` — Routes and providers. Every page is `lazy()` and preloaded once the browser is idle.
- `client/src/index.css` — Design tokens and global styles.
- Components, pages, context, lib — see sections 1 and 2.

### Server
- `server/index.js` — Express app, routes, error handler, background refresh jobs.
- `server/package.json`, `.env.example` — Deps and env template.
- `server/config/db.js` — MongoDB connection (in-memory fallback).
- `server/data/defaultCategories.js` — Built-in category taxonomy.
- `server/middleware/auth.js` — JWT `protect` middleware (user row cached 30s; `forgetUser` drops it).
- `server/middleware/asyncHandler.js` — Forwards async route errors to the error handler.

#### Models (`server/models/`)
- `User.js` — User account.
- `Account.js` — Account container.
- `Transaction.js` — Every financial movement.
- `Subscription.js` — Recurring transaction templates.
- `Goal.js` — A financial goal (a plan, not money): amount in today's rupees, date, priority, inflation, withdrawal mode, strategy, `useExisting` (may the plan earmark money already held; default true). `saved`/`monthly`/`stepUp` are legacy and ignored.
- `DailyAccountBalance.js` — Per-account cash/asset time series.
- `DailyNetWorth.js` — Per-user net worth series.
- `AccountHoldings.js` — Per-account AVCO holdings.
- `Category.js` / `UserCategory.js` — Default / custom categories.
- `UserCategoryProfile.js` — Learned merchant→category profile.
- `MfScheme.js` / `MfNav.js` — AMFI fund index / NAV history caches.
- `PriceHistory.js` — Daily closes per Yahoo symbol (native), with covered range and quote currency.
- `CurrentPrice.js` — The latest live quote per Yahoo symbol (native price, previous session's close, IST day, fetchedAt). A shared cache; closes never go here.
- `MarketFlow.js` — Daily FII/DII/MF flows + participant OI.
- `MacroPoint.js` — One observation of an economic series (`series`, period-end `date`, `freq`, `value`, `src`); a shared, accumulating cache.
- `MacroRelease.js` — Publications already read (RBI press-release ids, with the parser version `v`) and recorded backfills.
- `AiConnection.js` — A user's AI provider for the assistant: provider, model (+ display name), sealed key and its hint, default.
- `AssistantConversation.js` — A conversation: visible `messages` and the provider's own `native` transcript (append-only; `minimize: false`).
- `McpClient.js` — An app registered for the connector (OAuth dynamic client registration).
- `McpGrant.js` — One app's access to one user: pending request → one-time code → tokens (hashes only); TTL-expired.

#### Routes (`server/routes/`)
- `auth.js` — Register, login, OAuth, me.
- `accounts.js` — Account CRUD, balance, holdings, daily series, `/:id/cashflow`.
- `transactions.js` — Transaction CRUD, bulk; `/position` (units held on a date, via portfolioService.positionOn); list + `/insights` via transactionQueryService.
- `subscriptions.js` — Subscription list/create/pause/delete.
- `goals.js` — Goal list/create/update/delete (`/api/goals`).
- `dashboard.js` — Thin: summary, portfolio, holdings, contribution, calendar, income-expense, money-flow, categories, spending-profile.
- `assistant.js` — `/api/assistant`: providers, connections (CRUD, `/models` key check), conversations, `POST /chat` (Server-Sent Events, one answer per user at a time).
- `mcp.js` — The Apex connector: `mountMcp(app)` (OAuth endpoints at the root via the MCP SDK, stateless Streamable HTTP server at `/mcp` serving the assistant's tools) and `/api/mcp` (connector URL, consent request/decision, grants).
- `networth.js` — Net worth series (`basis=assets` → the asset book alone, Analytics' chart), ensure, rebuild.
- `market.js` — Asset search, price, OHLC, index series (`INR:<symbol>` = a foreign index converted to ₹ day by day; `RATE:<pct>` = a fixed annual return).
- `markets.js` — Markets page: overview, sectors, stocks, assets, flows.
- `economy.js` — `/api/economy`: `headline`, `external`, `domestic`, `production`, `world`, `country/:iso`, `markets`, `story` (MacroPoint only, except markets and the rupee from the price cache).
- `categories.js` — Category list/create/delete.
- `import.js` — Statement parse → resolve symbols → categorise.

#### Services (`server/services/`)
- `transactionService.js` — Transaction lifecycle; asset pricing on save.
- `dashboardService.js` — The Dashboard's figures, shared by its routes and the assistant: `getSummary` (net worth, components, 1D/1W/1M/1Y), `getHoldingsAtCost`, `getIncomeExpense`, `getCategoryTotals`, `getSpendingProfile`.
- `behaviourService.js` — `getBehaviour(user)`: measured habits — trading (turnover, FIFO holding periods, sales at a profit/loss), timing (each instrument's 30-day move before a trade), concentration, revealed risk score with components, book volatility/drawdown, money habits — plus `observations` with their evidence. Memo 30 min; any write clears it (`forgetBehaviour`).
- `assistantTools.js` — The READ-ONLY tools shared by the assistant and the connector (`get_overview`, `get_accounts`, `get_portfolio`, `get_performance`, `get_transactions`, `get_cashflow`, `get_behaviour`, `get_goals`, `search_instruments`, `get_instrument`, `get_market_overview`); `runTool` (casts the user id, caps output), `compact`.
- `assistantService.js` — The conversation loop (`runTurn`: stream → tools → repeat, ≤8 steps), the system prompt (`SYSTEM`; `POLICY` = the advice rules, shared with the connector), `buildBrief` (the user's money in a few lines).
- `mcpAuthService.js` — OAuth 2.1 server for the connector (`provider` for the MCP SDK: client store, authorize → consent page, PKCE codes, rotating refresh tokens, revoke), `pendingRequest`, `decide`, `listGrants`, `revokeGrant`.
- `marketSearchService.js` — `searchInstruments(q, { indices })`: Yahoo ∥ AMFI ∥ Nifty 500, ranked together (`/market/search` and the assistant).
- `transactionQueryService.js` — The shared transaction filter (`buildFilter`), paged list + totals, and insights (daily flows, categories, largest, type counts, prior window).
- `cashflowService.js` — `getCashflow(user, account, months)`: one account's monthly flows incl. transfers, sources/destinations, categories vs the prior window, daily in/out, recurring payments, main income's rhythm, saving potential (discretionary categories vs their own lean months). The window never reaches back past the account's first month (`window.available`).
- `moneyFlowService.js` — `getMoneyFlow(user, months)` (`GET /dashboard/money-flow`): per month income, sold, spent (essential/discretionary/other), invested, outside in/out, net into non-debt cash (by account type) and into debt, balanced by construction; adjustments excluded. Returns `{ months, prev }` (the window before, summed).
- `dailyValueService.js` — Store orchestration: rebuild, extend, delta merge, NW, `assetTotalSeries`, `reviseAll` (re-values the last 3 days after a cache refresh).
- `tsService.js` — Pure cash/asset/net-worth series builders, `buildAssetTotalTS` (Σ assetTS).
- `holdingsService.js` — AVCO holdings maintenance.
- `accountBalance.js` — Account balances: store cash + the account's share of `markBook`; sparklines.
- `calendarService.js` — One row per calendar day: asset book value, flows, gain, daily return, income, expense (`GET /dashboard/calendar`).
- `bookCache.js` — per-user price snapshot (`PRICE_SNAPSHOT_MS`): `markBook` results shared for its life, cleared by any write; `snapshotAt` feeds the `X-Price-Snapshot` header.
- `portfolioService.js` — THE valuation (`markBook`, memoised in the user's price snapshot), trade replay (cost basis, realised), portfolio, per-account asset values, contribution.
- `portfolioProfileService.js` — `getProfile(holdings)`: the book as a whole (classes, caps, regions, sectors, liquidity, yield, in-profit, holding age); local reads only. Served as `profile` on `/dashboard/portfolio`.
- `marketDataService.js` — All Yahoo fetching, FX, live/historic prices; historic closes via the price cache; `fetchDailyCloses`, `withRecentSessions` (adds cached closes Yahoo's chart skips), `quoteCurrency`, `refreshPriceCache`.
- `priceCacheService.js` — `getCloses` (cache-first daily closes, fetch only gaps, failures never advance coverage), `getCurrency`, `refreshAll` (3-hourly top-up).
- `livePriceService.js` — `getQuotes(symbols)`: live native quotes cached in `currentprices` for `PRICE_SNAPSHOT_MS` per symbol, shared across users; one batched spark fetch for the rest, concurrent callers share it; a failed fetch serves today's last quote marked stale.
- `mfService.js` — AMFI mutual-fund cache, search, NAVs.
- `symbolResolver.js` — Statement instrument → priceable symbol (ISIN first); prices a row with no printed price at its day's close.
- `subscriptionService.js` — Materialise due recurring transactions.
- `categoryService.js` — User category taxonomy reads.
- `categoryProfileService.js` — Learn/predict categories from user history.
- `oauthService.js` — Verify Google/Apple identity tokens.
- `indiaMarketService.js` — NSE indices, asset classes, breadth, flows; historical index P/E from niftyindices (`resolvePeIndex`, `getIndexPeHistory`).
- `economyService.js` — The Economy page's series into MacroPoint: RBI press releases via the archive postback (weekly supplement → reserves, bank credit/deposits; quarterly and monthly BoP), RBI home-page policy rates, NSDL monthly FPI (equity/debt/hybrid), MoSPI national accounts (GDP, GVA by industry and GDP by expenditure each quarter, real and nominal; gross saving by sector each year — paged, 200 rows a page), FRED 10Y yield, AMFI monthly fund flows (XLS), RBI sectoral credit growth (release text), and from the weekly supplement M3, currency and daily liquidity. `refreshEconomy` (6-hourly from index.js, backfills once; RBI parsers are versioned so a new field re-reads old releases), `getHeadline`, `getExternal`, `getDomestic`, `getProduction` (contributions to growth in pp that sum to the total; shares over four quarters; saving and investment as % of fiscal-year GDP), `getStory` (`{ lede, findings }`: rule-based sentences, each a comparison the data proves); parsers exported.
- `worldEconomyService.js` — India against the world. IMF DataMapper (growth, inflation, current account, GDP in $, share of world output, income per head, debt; 2000 → projections; growth/share/size for every IMF country so the world's growth can be split and India ranked) and the World Bank (investment, saving, manufacturing, FDI, remittances, exports) into MacroPoint as `freq: 'A'`, refreshed at most every 3 days; every measure for every country (keys `world:imf:v2`/`world:wb:v2`). `getWorld` (peers, groups, contributions to world growth, size rank, and `map` — every country's latest figures, size rank and share of world growth), `getCountry(iso)` (its full series plus India and the groups), `getMarkets` (country funds' dollar returns — the peers plus ~32 more `MARKETS` over 1M…5Y, US 10Y and dollar index, memo 30 min).
- `sectorService.js` — Nifty 500 sector map, market caps, peers, index composition (`getComposition`, free-float weights), `peekClassification` (cache-only sector + cap rank; warms in background), `matchUniverseName` (exact normalised name → NSE symbol).
- `stockService.js` — One company (NSE, or abroad with `global`): price, risk, financials, valuation, holders, peers, SIP/rolling.
- `screenerService.js` — Screener.in filings, shareholding and annual-report links; falls back to standalone when consolidated is empty or stale; the half-year balance sheet is `interim`, not an annual row.
- `peerGrowthService.js` — `getPeerGrowth`: each company's 3Y/5Y revenue and profit CAGR and TTM growth from its filings, for the company and its 20 largest peers (Yahoo's "often compared" abroad), plus the peer median. Memo 6h.
- `assetService.js` — Price page data for non-NSE instruments, plus per-kind `profile`, `portfolio`, `currencyLens` and `experience`.
- `fundPortfolioService.js` — `getPortfolio(symbol, type)`: holdings/sectors/mix/terms — Groww for AMFI funds and Indian ETFs, Yahoo `topHoldings` abroad, a tracking ETF for a foreign index.
