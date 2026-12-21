import { useEffect, useRef } from 'react';
import { getSocket } from '../lib/socket';

/**
 * Subscribes to a Socket.IO event for the lifetime of the component.
 * The handler always sees the latest closure without re-subscribing.
 */
export function useSocketEvent(event, handler) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!event) return undefined;
    const socket = getSocket();
    const listener = (payload) => handlerRef.current?.(payload);
    socket.on(event, listener);
    return () => {
      socket.off(event, listener);
    };
  }, [event]);
}

export default useSocketEvent;
