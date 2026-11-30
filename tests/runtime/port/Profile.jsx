import React, { useState, useEffect, useRef, useContext, memo, forwardRef, useImperativeHandle } from 'react';
import { ThemeContext } from './theme';
import { useWindowSize } from './hooks';

function Avatar(props) {
  const initials = props.name.split(' ').map((w) => w[0]).join('');
  return (
    <>
      <svg viewBox="0 0 40 40" width={props.size} height={props.size}>
        <circle cx="20" cy="20" r="18" strokeWidth={2} fillOpacity={0.5} />
        <text x="20" y="25" textAnchor="middle" fontSize="14">{initials}</text>
      </svg>
      {props.online && <span className="dot" />}
    </>
  );
}

const Row = memo(({ label, value }) => <p key="row"><b>{label}</b>: {value}</p>);

export const Profile = forwardRef(function Profile({ userId, tabs, renderFooter, header, ...rest }, ref) {
  const theme = useContext(ThemeContext);
  const size = useWindowSize();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(() => '');
  const [tab, setTab] = useState(0);
  const boxRef = useRef(null);
  const title = <h1>{user?.name}</h1>;

  useImperativeHandle(ref, () => ({ reload: () => setUser(null) }));

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/users/${userId}`)
      .then((r) => r.json())
      .then((u) => { if (!cancelled) setUser(u); })
      .catch((e) => setError(String(e)));
    return () => { cancelled = true; };
  }, [userId]);

  useEffect(() => {
    boxRef.current.style.width = size.width > 600 ? '600px' : '100%';
  }, [size.width]);

  if (error) return <p role="alert">{error}</p>;
  if (!user) return <p>Loading…</p>;

  return (
    <div ref={boxRef} className={`profile ${theme}`} style={{ padding: 8, borderRadius: '4px' }} {...rest}>
      {header}
      {title}
      <Avatar name={user.name} size={40} online={user.online} />
      {tabs.length > 1
        ? <nav>{tabs.map((t, i) => <button key={t} aria-selected={i === tab} onClick={() => setTab(i)}>{t}</button>)}</nav>
        : tabs.length === 1 ? <h3>{tabs[0]}</h3> : null}
      <Row label="Mail" value={user.mail} />
      {user.age > 0 && user.age}
      <div dangerouslySetInnerHTML={{ __html: user.bio }} />
      {renderFooter(user)}
    </div>
  );
});

class Legacy extends React.Component {
  render() { return <p>{this.props.text}</p>; }
}
