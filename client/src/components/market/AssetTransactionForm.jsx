import { useState, useEffect } from 'react';
import { numericOnly } from '../../lib/numericInput';
import { marketAPI, transactionsAPI, subscriptionsAPI } from '../../lib/api';
import { formatCurrency, formatCount, formatDate, formatSigned, pnlColor, todayStr } from '../../lib/utils';
import { ASSET_TYPES, PURITY_OPTIONS, isPurityAsset, isRateAsset, rateLabel, isManualSymbol, isSelfPricedHolding } from '../../lib/constants';
import DatePicker from '../forms/DatePicker';
import TypePicker from '../forms/TypePicker';
import SegmentedControl from '../ui/SegmentedControl';
import { accountOptions } from '../../lib/accountPickerOptions';
import RecurrenceFields, { RecurrenceToggle } from '../forms/RecurrenceFields';
import { emptyRecurrence } from '../../lib/recurrence';
import { ArrowRight, RotateCcw, Check, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

/**
 * Buy/sell form. Pass one of: `security` (a market pick), `holding` (a position already owned)
 * or `transaction` (edit mode).
 */
export default function AssetTransactionForm({
  security: securityProp,
  transaction,          // present in edit mode
  holding,              // present when changing a position already owned
  accounts = [],
  defaultAccountId,
  onSuccess
}) {
  const isEdit = !!transaction;

  // Derive the security from whatever identifies the instrument in this mode: the
  // transaction being edited, the holding being changed, or an explicit market pick.
  const security = isEdit
    ? {
        symbol:   transaction.assetSymbol,
        name:     transaction.assetName || transaction.assetSymbol,
        type:     transaction.assetType || 'other',
        isManual: isManualSymbol(transaction.assetSymbol)
      }
    : holding
    ? {
        symbol:   holding.symbol,
        name:     holding.name || holding.symbol,
        type:     holding.type || 'other',
        currency: holding.currency || '',
        owned:    true,
        isManual: isSelfPricedHolding(holding)
      }
    : securityProp;

  const isManual       = !!security?.isManual;
  // An instrument that is already on the user's books, reached from the search's own
  // "In your portfolio" group. It is manual in the sense that nothing quotes it, but it
  // is NOT new: asking for its name and type again is asking the user to reproduce a
  // string exactly, and one character out ("Wedding gold") silently opens a SECOND
  // asset and splits the position between them.
  const isOwned        = !!security?.owned;
  const nonDebtAccounts = accounts.filter(a => !a.isDebt);

  // Resolve the account ID from a populated or raw transaction account field
  const txAccountId = isEdit
    ? (transaction.account?._id || transaction.account || '')
    : '';

  const initialType = isEdit ? transaction.type : 'buy';

  const [txType,       setTxType]       = useState(initialType);
  // Whether the trade settles against the account's cash balance.
  // Default: buy → false (asset tracked independently), sell → true (proceeds land in cash).
  const [usesCashBalance, setUsesCashBalance] = useState(
    isEdit ? !!transaction.usesCashBalance : initialType === 'sell'
  );
  const [date,         setDate]         = useState(isEdit ? transaction.date?.split?.('T')[0] ?? todayStr() : todayStr());
  const [typedUnits,   setTypedUnits]   = useState(!isEdit ? ''
    : String((transaction.assetType === 'epf_nps' ? transaction.amount : transaction.units) ?? ''));
  const [sellAll,      setSellAll]      = useState(false);  // 100%: units follow the date and account
  const [positionRes,  setPositionRes]  = useState(null);
  const [price,        setPrice]        = useState(isEdit ? String(transaction.pricePerUnit ?? '') : '');
  const [priceSource,  setPriceSource]  = useState(isEdit ? 'manual' : '');
  const [priceLoading, setPriceLoading] = useState(false);
  const [priceError,   setPriceError]   = useState('');
  const [refetchNonce, setRefetchNonce] = useState(0); // bump to re-run auto-fetch
  const [accountId,    setAccountId]    = useState(
    txAccountId || defaultAccountId || holding?.positions?.[0]?.account || nonDebtAccounts[0]?._id || ''
  );
  const [notes,        setNotes]        = useState(isEdit ? (transaction.notes || '') : '');
  const [saving,       setSaving]       = useState(false);
  const [error,        setError]        = useState('');
  const [recur,        setRecur]        = useState(emptyRecurrence);

  // Manual asset custom name & type (only relevant in create mode with manual security)
  const [customName, setCustomName] = useState('');
  const [assetType,  setAssetType]  = useState(security?.type || 'other');

  // Valuation metadata: purity for physical metal, annual rate for unlisted assets.
  // A holding already knows how it is valued — carry its purity/rate over so a sale
  // does not have to re-declare (or worse, silently drop) them.
  const [purity, setPurity] = useState(
    isEdit ? (transaction.purity || '') : (holding?.purity || security?.purity || '')
  );
  const [rate,   setRate]   = useState(
    isEdit ? String(transaction.rate ?? '')
      : (holding?.rate != null ? String(holding.rate)
        : security?.rate != null ? String(security.rate) : '')
  );

  // Foreign-quoted assets (US stocks, USD crypto): `price` is the NATIVE figure the
  // exchange quotes and what we store; `fxRate` (INR per unit of that currency)
  // converts it for the INR total we book. Both come back from the price endpoint.
  const [currency, setCurrency] = useState(
    isEdit ? (transaction.currency || '') : (holding?.currency || securityProp?.currency || '')
  );
  const [fxRate, setFxRate] = useState(isEdit ? (transaction.fxRate ?? null) : null);
  const isForeign = !!currency && currency !== 'INR';

  // The effective type drives which metadata field applies. In create mode a
  // manual asset's type is user-selectable, so it can change under the form.
  // An owned asset's type is settled — it is what every past transaction in it was
  // booked as, and letting this form change it would re-type the position underneath.
  const effectiveType = (isEdit || isOwned) ? security.type : (isManual ? assetType : security.type);
  const showPurity    = isPurityAsset(effectiveType);
  const showRate      = isRateAsset(effectiveType);

  // Default a metal to its most common purity rather than leaving it blank.
  useEffect(() => {
    if (!showPurity) return;
    const opts = PURITY_OPTIONS[effectiveType] || [];
    if (!opts.some(o => o.value === purity)) {
      setPurity(effectiveType === 'gold' ? '22K' : '999');
    }
  }, [effectiveType, showPurity, purity]);

  // EPF/NPS is a BALANCE, not a holding of units: you know the rupees contributed, and
  // there is no unit or price to speak of. Model it as `units = amount, price = 1`, so
  // the rest of the engine (cost basis, rate accrual, valuation) needs no special case
  // — the value is simply the amount, growing at the holding's rate.
  const isBalanceAsset = effectiveType === 'epf_nps';

  // An amount-invariant schedule fixes the ₹ outlay, not the quantity — so the units
  // field becomes an amount field and the price is only informational.
  const amountMode = !isEdit && recur.recurring && recur.invariant === 'amount';

  /** The quantity field is really an amount field. */
  const enterAmount = isBalanceAsset || amountMode;

  // What the chosen account held on the chosen date, without the transaction being edited.
  const isNewAsset  = isManual && !isEdit && !isOwned;
  const positionKey = !isNewAsset && security?.symbol && accountId && date
    ? [accountId, security.symbol, date].join('|') : null;
  const excludeId   = transaction?._id;
  useEffect(() => {
    if (!positionKey) return;
    let cancelled = false;
    const [account, symbol, on] = positionKey.split('|');
    transactionsAPI.getPosition({ account, symbol, date: on, exclude: excludeId })
      .then(r => { if (!cancelled) setPositionRes({ key: positionKey, ...r.data }); })
      .catch(() => { if (!cancelled) setPositionRes({ key: positionKey }); });
    return () => { cancelled = true; };
  }, [positionKey, excludeId]);
  // A reply for another date or account is never shown as this one's.
  const positionLoading = !!positionKey && positionRes?.key !== positionKey;
  const position = !positionLoading && positionRes?.held != null ? positionRes : null;
  const sellable = position?.sellable ?? 0;

  // A withdrawal from a balance asset releases units at their accrued value, so interest leaves with it.
  const isWithdrawal = isBalanceAsset && txType === 'sell' && !recur.recurring;
  const accruedUnit  = isWithdrawal && position?.held > 0 ? (position.accrued ?? position.avgCost * position.held) / position.held : null;
  const balance      = accruedUnit ? accruedUnit * sellable : null;

  const canSellAll = txType === 'sell' && sellable > 0 && (isBalanceAsset ? isWithdrawal && balance > 0 : !amountMode);
  const allOn = sellAll && txType === 'sell' && (isBalanceAsset ? isWithdrawal : !amountMode);
  // The figure in the field: rupees for a balance asset, units otherwise.
  const units = !allOn ? typedUnits
    : !canSellAll ? ''
    : isBalanceAsset ? balance.toFixed(2) : String(+sellable.toFixed(10));

  // A balance asset has no price — its "unit" is one rupee.
  useEffect(() => {
    if (isBalanceAsset) setPrice('1');
  }, [isBalanceAsset]);

  // The figure typed in the price field, in its native currency…
  const nativeTotal = units && price ? parseFloat(units) * parseFloat(price) : null;
  // …and what we actually book: always INR. A foreign trade without a rate can't
  // be converted, so we show nothing rather than an INR figure that is really USD.
  const totalAmount = enterAmount
    ? (units ? parseFloat(units) : null)
    : nativeTotal == null
      ? null
      : (isForeign ? (fxRate ? nativeTotal * fxRate : null) : nativeTotal);

  const submitTone  = txType === 'buy' ? 'var(--color-success)' : 'var(--color-danger)';

  const heldQty  = position?.held ?? null;
  const heldAvg  = position?.avgCost ?? null;
  const showHeld = heldQty != null && !enterAmount;
  const heldWhen = date === todayStr() ? 'held' : `held on ${formatDate(date)}`;

  const unitsNum = parseFloat(units);

  // What a balance asset books. Taking the whole balance or more closes it, whatever was paid out.
  const closesBalance = balance > 0 && unitsNum >= balance - 0.01;
  const balanceUnits  = closesBalance ? sellable : accruedUnit ? unitsNum / accruedUnit : unitsNum;
  // Legal (it opens a short), so this warns rather than blocks.
  const oversell = showHeld && txType === 'sell' && heldQty > 0 && unitsNum > sellable + 1e-9;

  // What the sale would BOOK, against the average cost on that date. The price field is
  // native for a foreign asset while the cost basis is INR, so compare in INR or a $185
  // sale reads as a catastrophic loss against a ₹16,000 average.
  const unitPriceInr = price === '' ? null : (isForeign ? (fxRate ? parseFloat(price) * fxRate : null) : parseFloat(price));
  const realisedGain = (showHeld && heldQty > 0 && txType === 'sell' && heldAvg != null && unitPriceInr != null && unitsNum > 0)
    ? (unitPriceInr - heldAvg) * unitsNum
    : null;

  // Auto-fetch the market price when the date changes (listed assets).
  // Physical metal has no market symbol but IS priceable (INR per gram, by type
  // and purity), so it auto-fetches like a listed asset despite being "manual".
  const canAutoPrice = !isManual || showPurity;

  // In edit mode, the transaction ALREADY carries the price for its own date — that
  // is the price it was actually booked at. Going back to the network for it would
  // be pointless and could even return a different figure (a revised close, a
  // different FX print), silently rewriting what the user recorded.
  const originalDate  = isEdit ? (transaction.date?.split?.('T')[0] ?? null) : null;
  const originalPrice = isEdit ? transaction.pricePerUnit : null;

  useEffect(() => {
    if (!canAutoPrice || !date) return;
    if (!showPurity && !security?.symbol) return;

    // Back on the transaction's own date (including on mount): restore what was
    // stored. `refetchNonce` is the explicit "Refetch" button, which still overrides.
    if (isEdit && date === originalDate && refetchNonce === 0) {
      setPrice(String(originalPrice ?? ''));
      setPriceSource('manual');
      setPriceError('');
      setPriceLoading(false);
      return;
    }

    let cancelled = false;
    setPriceLoading(true);
    setPriceError('');
    setPriceSource('');

    const opts = showPurity ? { assetType: effectiveType, purity } : {};

    marketAPI.price(security?.symbol || effectiveType, date, opts)
      .then(r => {
        if (cancelled) return;
        setPrice(String(r.data.price));
        setPriceSource('auto');
        // The quote tells us the asset's real currency and the rate to book it at.
        setCurrency(r.data.currency || '');
        setFxRate(r.data.fxRate ?? null);
      })
      .catch(() => {
        if (!cancelled) { setPriceError('Price unavailable — enter manually'); setPriceSource('manual'); }
      })
      .finally(() => { if (!cancelled) setPriceLoading(false); });

    return () => { cancelled = true; };
  }, [date, security?.symbol, canAutoPrice, showPurity, effectiveType, purity, isEdit, originalDate, originalPrice, refetchNonce]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!accountId) { setError('Select an account'); return; }
    if (isWithdrawal && positionLoading) { setError('Still working out the balance on this date'); return; }
    if (enterAmount) {
      if (!units) { setError(amountMode ? 'Enter the amount to invest each time' : 'Enter an amount'); return; }
    } else if (!units || !price) {
      setError('Units and price are required'); return;
    }
    if (!enterAmount && isForeign && !fxRate) {
      setError(`Exchange rate for ${currency} is unavailable — cannot convert this trade to INR.`);
      return;
    }
    if (!isEdit && isManual && !isOwned && !customName.trim()) { setError('Enter an asset name'); return; }

    // A name is typed only when the asset is being CREATED. Editing, selling and adding
    // to something already owned all reuse the symbol it already has — which is what
    // keeps every transaction in it aggregating to one position.
    const named = !isEdit && !isOwned && isManual;
    const sym  = named ? customName.trim().toUpperCase().replace(/\s+/g, '-') : security.symbol;
    const name = named ? customName.trim() : security.name;

    setSaving(true);
    try {
      const data = {
        type:            txType,
        // A contribution books its rupees as units at ₹1; a withdrawal, units at their accrued value.
        units:           isBalanceAsset ? balanceUnits : unitsNum,
        pricePerUnit:    isBalanceAsset ? unitsNum / balanceUnits : parseFloat(price),
        assetSymbol:     sym,
        assetName:       name,
        assetType:       effectiveType,
        purity:          showPurity ? purity : undefined,
        rate:            showRate && rate !== '' ? parseFloat(rate) : undefined,
        // Native price + its currency; the server books `amount` in INR at the
        // trade date's rate, so it is the one authority on the conversion.
        currency:        isForeign ? currency : undefined,
        usesCashBalance,
        date,
        notes:           notes || undefined
      };

      if (isEdit) {
        await transactionsAPI.update(transaction._id, data);
      } else if (recur.recurring) {
        // A schedule, not a one-off: the date becomes the start, and the server fires
        // every occurrence already due, pricing each on its own date. Exactly ONE side
        // is fixed — the amount, or the units — and the other is derived, so the field
        // that isn't the invariant must not be sent.
        await subscriptionsAPI.create({
          ...data,
          account:   accountId,
          startDate: date,
          endDate:   recur.ongoing ? null : (recur.endDate || null),
          frequency: recur.frequency,
          // A balance asset has no units — the amount IS the invariant.
          invariant: isBalanceAsset ? 'amount' : recur.invariant,
          amount:    enterAmount ? parseFloat(units) : undefined,
          units:     enterAmount ? undefined : parseFloat(units),
          // A quotable asset is priced on each occurrence's own date. One nothing can
          // quote (EPF/NPS at ₹1 a unit, an FD) carries its price on the schedule, or
          // every occurrence would price to nothing and be skipped.
          pricePerUnit: canAutoPrice ? undefined : (isBalanceAsset ? 1 : (price === '' ? undefined : parseFloat(price))),
        });
      } else {
        await transactionsAPI.create({ ...data, account: accountId });
      }
      onSuccess?.();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  };

  if (!security) return null;

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Manual asset: custom name + type on one row (create mode only — an asset
          picked out of your own holdings already has both) */}
      {isManual && !isEdit && !isOwned && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, alignItems: 'start' }}>
          <div className="field">
            <label className="label">Asset Name</label>
            <input type="text" value={customName} onChange={e => setCustomName(e.target.value)}
              className="input-field" placeholder="e.g. Mumbai Apartment" required
              autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} />
          </div>
          <div className="field">
            <label className="label">Asset Type</label>
            <TypePicker options={ASSET_TYPES} value={assetType} onChange={setAssetType} searchable={ASSET_TYPES.length > 6} />
          </div>
        </div>
      )}

      {/* Buy / Sell — a segmented control with clear buy (gold) vs sell (green) states */}
      <div className="field">
        <label className="label">Transaction</label>
        <SegmentedControl size="lg" block ringless solid ariaLabel="Buy or sell" value={txType}
          onChange={t => { setTxType(t); if (!isEdit) setUsesCashBalance(t === 'sell'); }}
          options={[
            { key: 'buy',  label: 'Buy',  icon: ArrowDownLeft, tone: 'var(--color-success)' },
            { key: 'sell', label: 'Sell', icon: ArrowUpRight,  tone: 'var(--color-danger)' },
          ]} />
      </div>

      {/* Account (create mode only; in edit mode account is fixed) */}
      {/* Account + Date — one row when both are shown */}
      <div style={{ display: 'grid', gridTemplateColumns: isEdit ? '1fr' : '1fr 1fr', gap: 12 }}>
        {!isEdit && (
          <div className="field">
            <label className="label">Account</label>
            <TypePicker
              options={accountOptions(nonDebtAccounts)}
              value={accountId}
              onChange={setAccountId}
              placeholder="Select account"
              searchable={nonDebtAccounts.length > 6}
            />
          </div>
        )}
        <div className="field">
          <label className="label">Date</label>
          <DatePicker value={date} onChange={setDate} max={todayStr()} />
        </div>
      </div>

      {/* Valuation metadata — purity for metal, annual rate for unlisted assets.
          Both feed the pricing engine, so they sit above the figures they drive. */}
      {showPurity && (
        <div className="field">
          <label className="label">Purity</label>
          <TypePicker
            options={PURITY_OPTIONS[effectiveType] || []}
            value={purity}
            onChange={setPurity}
            placeholder="Select purity"
          />
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Valued at the live {effectiveType} spot price per gram, scaled to this purity.
          </p>
        </div>
      )}

      {showRate && (
        <div className="field">
          <label className="label">{rateLabel(effectiveType)}</label>
          <input type="number" step="any" min="0" value={rate} {...numericOnly()}
            onChange={e => setRate(e.target.value)}
            className="input-field" placeholder="e.g. 7.1"
            style={{ fontFamily: 'var(--font-mono)' }} />
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            This asset has no market quote — its value compounds at this rate from the purchase price.
          </p>
        </div>
      )}

      {/* Units + Price — side by side to keep the form compact. A balance-style asset
          (EPF/NPS) has no units at all: the user knows a rupee figure, so the price
          column is dropped entirely and the amount spans the row. */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isBalanceAsset ? '1fr' : '1fr 1fr',
        gap: 12, alignItems: 'start',
      }}>
      {/* Units */}
      {/* The same field carries the quantity — OR the amount, when the asset is
          balance-style, or the schedule is amount-invariant (a ₹5,000 SIP buys whatever
          units that day's price allows, so asking for units would be nonsense). */}
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, gap: 8, minHeight: 18 }}>
          <label className="label">
            {enterAmount
              ? <>Amount <span style={{ color: 'var(--color-accent)', fontWeight: 600 }}>
                  {amountMode ? '(₹ each time)' : '(₹)'}
                </span></>
              : (showPurity ? 'Weight (grams)' : 'Units / Quantity')}
          </label>
          {canSellAll && (
            <button type="button" aria-pressed={allOn} className={`fill-all${allOn ? ' active' : ''}`}
              title={isBalanceAsset ? 'Withdraw the whole balance' : `Sell everything ${heldWhen}`}
              onClick={() => { if (allOn) setTypedUnits(units); setSellAll(!allOn); }}>
              100%
            </button>
          )}
        </div>
        <input type="number" step="any" min="0.000001" value={units} {...numericOnly()}
          onChange={e => { setSellAll(false); setTypedUnits(e.target.value); }}
          className="input-field" required style={{ fontFamily: 'var(--font-mono)' }}
          placeholder={enterAmount ? '5000' : '0.00'} />
        {amountMode ? (
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Units are worked out from the price on each date.
          </p>
        ) : isBalanceAsset && (
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            {txType === 'buy'
              ? <>The amount contributed.{showRate && rate !== '' && ' It then grows at the rate above.'}</>
              : balance > 0
                ? <><span className="figure">{formatCurrency(balance)}</span> estimated balance{date === todayStr() ? '' : ` on ${formatDate(date)}`}, interest included.
                    {closesBalance && ' This closes it.'}</>
                : position?.held > 0 ? 'All of this balance was withdrawn on a later date.' : 'The amount withdrawn.'}
          </p>
        )}
        {showHeld && heldQty > 0 && (
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            <span className="figure">{formatCount(heldQty, 6)}</span> {heldWhen}
            {txType === 'sell' && sellable < heldQty - 1e-9 && (
              <> · <span className="figure">{formatCount(heldQty - sellable, 6)}</span> of it sold later</>
            )}
          </p>
        )}
        {oversell && (
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-chart-warm)' }}>
            More than the <span className="figure">{formatCount(sellable, 6)}</span> available to sell — this opens a short position.
          </p>
        )}
        {showHeld && heldQty === 0 && (isOwned || txType === 'sell') && (
          <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            None {heldWhen} in this account.
          </p>
        )}
      </div>

      {/* Price per unit — omitted entirely for a balance-style asset, which has none. */}
      {!isBalanceAsset && (
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, minHeight: 18 }}>
          <label className="label">
            {showPurity ? 'Price per gram' : 'Price per unit'}
            {isForeign && (
              <span style={{ marginLeft: 5, color: 'var(--color-accent)', fontWeight: 600 }}>({currency})</span>
            )}
          </label>
          {priceSource === 'auto' && canAutoPrice && (
            <span style={{ fontSize: '0.6875rem', color: 'var(--color-accent)', display: 'flex', alignItems: 'center', gap: 4 }}>
              Auto-filled ·{' '}
              <button type="button" onClick={() => setPriceSource('manual')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: '0.6875rem', padding: 0, fontFamily: 'inherit' }}>
                Override
              </button>
            </span>
          )}
          {priceSource === 'manual' && canAutoPrice && (
            <button type="button"
              onClick={() => setRefetchNonce(n => n + 1)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: '0.6875rem', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: 3 }}>
              <RotateCcw size={10} /> Refetch
            </button>
          )}
        </div>
        {priceLoading ? (
          <div className="input-field" style={{ color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} />
            <span style={{ fontSize: '0.875rem' }}>Fetching price…</span>
          </div>
        ) : (
          <>
            <input type="number" step="any" min="0" value={price} {...numericOnly()}
              onChange={e => { setPrice(e.target.value); setPriceSource('manual'); }}
              className="input-field" placeholder="0.00" required
              style={{ fontFamily: 'var(--font-mono)', ...(priceSource === 'auto' ? { color: 'var(--color-accent)' } : null) }}
            />
            {priceError && (
              <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>{priceError}</p>
            )}
            {/* Foreign quote — spell out the per-unit INR value and the rate it books at. */}
            {isForeign && !priceError && price && (
              <p style={{ marginTop: 4, fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
                {fxRate
                  ? <>≈ <span className="figure" style={{ color: 'var(--color-text-secondary)' }}>
                      {formatCurrency(parseFloat(price) * fxRate)}
                    </span> per unit · 1 {currency} = ₹{fxRate.toFixed(2)}</>
                  : <span style={{ color: 'var(--color-chart-warm)' }}>
                      Exchange rate for {currency} unavailable — cannot convert to INR.
                    </span>}
              </p>
            )}
          </>
        )}
      </div>
      )}
      </div>

      {/* Settle-against-cash and Repeat share one row — two toggles, one line. The
          recurrence body expands underneath only once Repeat is ticked. */}
      <div style={{ display: 'grid', gridTemplateColumns: isEdit ? '1fr' : '1fr 1fr', gap: 12 }}>
        <button
          type="button"
          onClick={() => setUsesCashBalance(v => !v)}
          title={txType === 'buy' ? 'Deduct the cost from this account’s cash balance' : 'Add the proceeds to this account’s cash balance'}
          style={{
            display: 'flex', alignItems: 'center', gap: 8, minWidth: 0,
            padding: '11px 12px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
            fontFamily: 'inherit', textAlign: 'left',
            border: `1px solid ${usesCashBalance ? 'var(--color-accent)' : 'var(--color-border)'}`,
            background: usesCashBalance ? 'var(--color-accent-dim)' : 'var(--color-bg-elevated)',
            transition: 'background 0.15s, border-color 0.15s',
          }}
        >
          <span style={{
            width: 15, height: 15, borderRadius: 4, flexShrink: 0,
            border: `2px solid ${usesCashBalance ? 'var(--color-accent)' : 'var(--color-border-hover)'}`,
            background: usesCashBalance ? 'var(--color-accent)' : 'transparent',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            {usesCashBalance && <Check size={10} style={{ color: 'var(--color-bg-primary)', strokeWidth: 3 }} />}
          </span>
          <span style={{
            fontSize: '0.8125rem', color: 'var(--color-text-primary)', fontWeight: 500,
            minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
          }}>
            Settle against cash
          </span>
        </button>

        {/* Not offered in edit mode: editing one transaction of a schedule must not
            silently rewrite the schedule. */}
        {!isEdit && <RecurrenceToggle value={recur} onChange={setRecur} isAsset compact />}
      </div>

      {/* Spell out what the toggle actually does — the consequence differs by side,
          and "off" is the non-obvious case: the asset is tracked on its own, with the
          money having moved in an account we are not recording here. */}
      <p style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)', marginTop: -6, lineHeight: 1.5 }}>
        {usesCashBalance
          ? (txType === 'buy'
              ? <>The cost is <span style={{ color: 'var(--color-text-secondary)' }}>deducted from this account’s cash</span>.</>
              : <>The proceeds are <span style={{ color: 'var(--color-text-secondary)' }}>added to this account’s cash</span>.</>)
          : (txType === 'buy'
              ? <>Cash is untouched — the holding is tracked on its own, as if paid from elsewhere.</>
              : <>Cash is untouched — the holding leaves, but the proceeds are not recorded here.</>)}
      </p>

      {!isEdit && (
        <RecurrenceFields value={recur} onChange={setRecur} isAsset fromDate={date} hideToggle showInvariant={!isBalanceAsset} />
      )}

      {/* Notes */}
      <div className="field">
        <label className="label">Note</label>
        <input type="text" value={notes} onChange={e => setNotes(e.target.value)}
          className="input-field" placeholder="Optional" />
      </div>

      {/* What the sale would BOOK. A sell is the one trade with a result, and it was
          only discoverable after the fact on the Analytics page — by which point it is
          too late to think again about the quantity or the date. Measured against the
          average cost, which is exactly what the server will realise it against. */}
      {realisedGain != null && (
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
          padding: '10px 12px', borderRadius: 'var(--radius-sm)',
          background: 'var(--color-bg-input)', border: '1px solid var(--color-border-subtle)',
        }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--color-text-muted)' }}>
            Realised gain vs <span className="figure">{formatCurrency(heldAvg)}</span> avg cost
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6, flexShrink: 0 }}>
            <span className="figure" style={{ fontSize: '0.875rem', fontWeight: 600, color: pnlColor(realisedGain) }}>
              {formatSigned(realisedGain)}
            </span>
            {heldAvg > 0 && (
              <span className="figure" style={{ fontSize: '0.6875rem', color: pnlColor(realisedGain), opacity: 0.8 }}>
                {realisedGain >= 0 ? '+' : '−'}{Math.abs((realisedGain / (heldAvg * unitsNum)) * 100).toFixed(1)}%
              </span>
            )}
          </span>
        </div>
      )}

      {error && <p style={{ fontSize: '0.8125rem', color: 'var(--color-danger)' }}>{error}</p>}

      <button type="submit" disabled={saving} className="btn-primary"
        style={{
          width: '100%', padding: '13px 18px', marginTop: 2, justifyContent: 'space-between',
          background: `color-mix(in srgb, ${submitTone} 68%, #0B0D10)`,
          color: 'var(--color-text-primary)',
          border: `1px solid color-mix(in srgb, ${submitTone} 45%, transparent)`,
          boxShadow: 'none',
        }}>
        {saving ? (
          <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2, margin: '0 auto' }} />
        ) : (
          <>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
              {isEdit ? 'Save changes' : (txType === 'buy' ? 'Record purchase' : 'Record sale')}
              <ArrowRight size={15} />
            </span>
            {totalAmount !== null && (
              <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6 }}>
                {/* Foreign trade: show what was typed, then what gets booked. */}
                {isForeign && (
                  <span className="figure" style={{ fontSize: '0.75rem', opacity: 0.7 }}>
                    {nativeTotal.toFixed(2)} {currency} →
                  </span>
                )}
                <span className="figure" style={{ fontWeight: 700 }}>
                  {formatCurrency(totalAmount)}
                </span>
              </span>
            )}
          </>
        )}
      </button>
    </form>
  );
}
