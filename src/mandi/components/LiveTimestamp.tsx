import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { formatCurrentDisplayTime, formatIsoToDisplayDate, getCurrentLocalIsoDate } from '../utils';

export function LiveTimestamp() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 20000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Text>
      {formatIsoToDisplayDate(getCurrentLocalIsoDate(now))} • {formatCurrentDisplayTime(now)}
    </Text>
  );
}
