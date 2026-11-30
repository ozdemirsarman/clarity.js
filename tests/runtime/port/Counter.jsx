import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Badge from './Badge';
import './counter.css';

const STEP = 1;
function clamp(n, max) { return Math.min(n, max); }

export default function Counter({ title = 'Count', max = 10, onChange, children }) {
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');
  const [items, setItems] = useState([]);
  const inputRef = useRef(null);
  const renders = useRef(0);
  const double = useMemo(() => count * 2, [count]);
  const isMax = count >= max;
  const label = `${title}: ${count}`;

  const add = useCallback(() => {
    setCount((c) => clamp(c + STEP, max));
    onChange?.(count + 1);
  }, [count, max, onChange]);

  const addItem = () => setItems((list) => [...list, { id: Date.now(), text: name }]);
  function reset() {
    setCount(0);
    setName('');
    renders.current = 0;
  }

  useEffect(() => {
    document.title = label;
  }, [label]);

  useEffect(() => {
    inputRef.current.focus();
    const t = setInterval(() => setCount((c) => c + 0), 60000);
    return () => clearInterval(t);
  }, []);

  if (max <= 0) return <p className="empty">Nothing to count</p>;

  return (
    <div className="counter" id="c">
      <h2 className={isMax ? 'full' : undefined}>{label}</h2>
      <Badge value={double} onPick={(v) => setCount(v)} />
      <button onClick={add} disabled={isMax}>Add</button>
      <button onClick={() => setCount(count - 1)}>Less</button>
      <button onClick={reset}>Reset</button>
      <input ref={inputRef} value={name} onChange={(e) => setName(e.target.value)} placeholder="Name" />
      <button onClick={addItem}>Add item</button>
      {items.length > 0 && <p className="n">{items.length} items</p>}
      {isMax ? <strong>Full</strong> : <em>{max - count} left</em>}
      <ul>
        {items.map((item, i) => (
          <li key={item.id} onDoubleClick={() => setItems(items.filter((x) => x.id !== item.id))}>
            {i + 1}. {item.text}
          </li>
        ))}
      </ul>
      {children}
    </div>
  );
}
