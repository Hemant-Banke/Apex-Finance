import Modal from '../ui/Modal';
import AssetIcon from '../market/AssetIcon';
import AssetTransactionForm from '../market/AssetTransactionForm';
import { assetTypeLabel } from '../../lib/constants';

/** Buy more of, or sell, a position already owned. `holding` doubles as the open flag (null = closed). */
export default function ChangeHoldingModal({ holding, accounts = [], defaultAccountId, onClose, onSuccess }) {
  if (!holding) return null;

  return (
    <Modal
      open
      onClose={onClose}
      align="top"
      wide
      eyebrow="Change holding"
      title={holding.name || holding.symbol}
      subtitle={holding.symbol && !holding.name?.startsWith(holding.symbol) ? (
        <span className="figure" style={{ color: 'var(--color-text-secondary)', fontWeight: 600 }}>
          {holding.symbol}
        </span>
      ) : undefined}
      tag={holding.type ? assetTypeLabel(holding.type) : undefined}
      titlePrefix={
        <AssetIcon symbol={holding.symbol} name={holding.name} type={holding.type} size={40} />
      }
    >
      <AssetTransactionForm
        holding={holding}
        accounts={accounts}
        defaultAccountId={defaultAccountId}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}
