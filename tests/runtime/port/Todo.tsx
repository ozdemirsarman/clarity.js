import { useState, useReducer, type ChangeEvent } from 'react';

interface Todo { id: number; text: string; done: boolean }
type Filter = 'all' | 'open' | 'done';

interface TodoListProps {
  initial?: Todo[];
  title: string;
  onCount?: (open: number) => void;
}

type Action = { type: 'add'; text: string } | { type: 'toggle'; id: number };

function reducer(todos: Todo[], action: Action): Todo[] {
  switch (action.type) {
    case 'add': return [...todos, { id: todos.length + 1, text: action.text, done: false }];
    case 'toggle': return todos.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t));
  }
}

export const TodoList = ({ initial = [], title, onCount }: TodoListProps) => {
  const [todos, dispatch] = useReducer(reducer, initial);
  const [text, setText] = useState<string>('');
  const [filter, setFilter] = useState<Filter>('all');
  const shown = todos.filter((t) => filter === 'all' || (filter === 'done') === t.done);
  const open = todos.filter((t) => !t.done).length;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch({ type: 'add', text });
    setText('');
    onCount?.(open + 1);
  };

  return (
    <form onSubmit={submit} className="todos">
      <h1>{title} ({open})</h1>
      <input value={text} onChange={(e: ChangeEvent<HTMLInputElement>) => setText(e.target.value)} />
      <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
        <option value="all">All</option>
        <option value="open">Open</option>
        <option value="done">Done</option>
      </select>
      <ul>
        {shown.map(({ id, text, done }) => (
          <li key={id} className={done ? 'done' : ''}>
            <label>
              <input type="checkbox" checked={done} onChange={() => dispatch({ type: 'toggle', id })} />
              {text}
            </label>
          </li>
        ))}
      </ul>
      {shown.length === 0 ? <p>Nothing here</p> : null}
    </form>
  );
};
