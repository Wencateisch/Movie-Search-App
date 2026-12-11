import { useEffect, useState } from 'react';
import { subscribeActivity } from '../lib/tmdb';

export function NetBar() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = subscribeActivity((count) => {
      if (count > 0) {
        timer = window.setTimeout(() => setActive(true), 220);
      } else {
        if (timer) window.clearTimeout(timer);
        setActive(false);
      }
    });
    return () => {
      unsubscribe();
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  return <div className="net-bar" data-active={active} aria-hidden="true" />;
}
