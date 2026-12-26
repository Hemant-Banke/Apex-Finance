/** An icon action on a list row: hidden until the row (a `.group`) is hovered or the button is focused. */
export default function RowAction({ icon: Icon, onClick, title, label = title }) {
  return (
    <button type="button" onClick={onClick} title={title} aria-label={label}
      className="row-action opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity">
      <Icon size={13} />
    </button>
  );
}
