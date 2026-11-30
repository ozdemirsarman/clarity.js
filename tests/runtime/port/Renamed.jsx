import { useContext, useEffectEvent, useMemo, useState } from 'react';
import { Theme } from './theme';
import { format, unusedNow } from './helpers';
import Pill from './Pill';

// What real code does and the first rules did not read: a prop given another name inside the
// component while the component has that name for something of its own, a setter handed on as
// a value, a hook's result taken apart.
export default function Renamed({ rows: rawRows, onToggle: tell, getKey: rawGetKey, 'aria-label': label }) {
  const [open, setOpen] = useState(false);
  const { tone } = useContext(Theme);
  const getKey = rawGetKey ?? ((r) => r.id);
  const { rows, count } = useMemo(() => {
    const rows = rawRows.filter((r) => !r.hidden);
    return { rows, count: rows.length };
  }, [rawRows]);
  const [first, last] = useMemo(() => [rows[0], rows[rows.length - 1]], [rows]);
  const ping = useEffectEvent(() => tell('ping', open));
  const width = useMemo(() => unusedNow(count), [count]);

  function onToggle() {
    setOpen(!open);
    tell(getKey(first), open);
  }

  return (
    <div className={tone}>
      <Pill onOpen={setOpen} onPing={ping} />
      <button onClick={onToggle}>
        {count}: {format(first)} to {format(last)}, {open ? 'open' : 'shut'}
      </button>
    </div>
  );
}
