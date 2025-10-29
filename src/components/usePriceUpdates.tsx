// src/components/usePriceUpdates.ts
import { useState, useEffect } from 'react';
import useWebSocket, { ReadyState } from 'react-use-websocket';

// Define the shape of the data we expect from the WebSocket
interface PriceUpdate {
  symbol: string;
  price: number;
}

// This is a custom hook to manage our price updates
export const usePriceUpdates = () => {
  // A state to hold the latest price for each symbol
  const [latestPrices, setLatestPrices] = useState<Record<string, number>>({});

  // The URL for your Django Channels WebSocket endpoint
  const socketUrl = 'ws://localhost:8000/ws/updates/';

  const { lastJsonMessage, readyState } = useWebSocket(socketUrl, {
    onOpen: () => console.log('WebSocket connection opened.'),
    shouldReconnect: (closeEvent) => true,
  });

  // This effect runs every time a new message is received from the WebSocket
  useEffect(() => {
    if (lastJsonMessage) {
      // Assuming the backend sends data like: { 'type': 'price.update', 'data': {'symbol': 'AAPL', 'price': 150.50} }
      // You will need to adjust this based on your actual backend implementation.
      const message = lastJsonMessage as any; // Cast to 'any' for flexibility
      if (message.type === 'price.update' && message.data) {
        const update: PriceUpdate = message.data;
        // Update the state with the new price
        setLatestPrices(prevPrices => ({
          ...prevPrices,
          [update.symbol]: update.price,
        }));
      }
    }
  }, [lastJsonMessage]);

  const connectionStatus = {
    [ReadyState.CONNECTING]: 'Connecting',
    [ReadyState.OPEN]: 'Open',
    [ReadyState.CLOSING]: 'Closing',
    [ReadyState.CLOSED]: 'Closed',
    [ReadyState.UNINSTANTIATED]: 'Uninstantiated',
  }[readyState];

  return { latestPrices, connectionStatus };
};