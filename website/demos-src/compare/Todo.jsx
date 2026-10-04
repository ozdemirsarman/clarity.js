function Todo() {
  const [text, setText] = React.useState("");
  const [nextId, setNextId] = React.useState(4);
  const [filter, setFilter] = React.useState("all");
  const [todos, setTodos] = React.useState([
    { id: 1, text: "Learn Clarity.js", done: true },
    { id: 2, text: "Build a dashboard", done: false },
    { id: 3, text: "Ship to production", done: false },
  ]);

  const remaining = todos.filter((t) => !t.done).length;
  const shown =
    filter === "all" ? todos : filter === "active" ? todos.filter((t) => !t.done) : todos.filter((t) => t.done);

  function add() {
    if (text.trim() === "") return;
    setTodos([...todos, { id: nextId, text: text.trim(), done: false }]);
    setNextId(nextId + 1);
    setText("");
  }

  return (
    <div className="todo">
      <h2 className="todo-h">Todos<span className="todo-count">{remaining} left</span></h2>
      <div className="todo-add">
        <input value={text} onInput={(e) => setText(e.target.value)} placeholder="What needs doing?" />
        <button onClick={add}>Add</button>
      </div>
      <div className="todo-filters">
        <button className={filter === "all" ? "tf on" : "tf"} onClick={() => setFilter("all")}>All</button>
        <button className={filter === "active" ? "tf on" : "tf"} onClick={() => setFilter("active")}>Active</button>
        <button className={filter === "done" ? "tf on" : "tf"} onClick={() => setFilter("done")}>Done</button>
      </div>
      {shown.map((item) => (
        <div className="todo-item" key={item.id}>
          <span
            className={item.done ? "tdot on" : "tdot"}
            onClick={() => setTodos(todos.map((t) => (t.id === item.id ? { ...t, done: !t.done } : t)))}
          ></span>
          <span className={item.done ? "tlabel done" : "tlabel"}>{item.text}</span>
          <button className="trm" onClick={() => setTodos(todos.filter((t) => t.id !== item.id))}>✕</button>
        </div>
      ))}
    </div>
  );
}
