import { useState, useEffect } from 'react';

// --- Helper Function to Calculate Market Holidays ---
const getMarketHolidays = (year: number): string[] => {
  const holidays: Date[] = [];

  // 1. New Year's Day
  let newYearsDay = new Date(year, 0, 1);
  if (newYearsDay.getDay() === 6) newYearsDay.setDate(newYearsDay.getDate() - 1); // If Sat, close Fri
  else if (newYearsDay.getDay() === 0) newYearsDay.setDate(newYearsDay.getDate() + 1); // If Sun, close Mon
  holidays.push(newYearsDay);

  // 2. Martin Luther King, Jr. Day (3rd Monday in Jan)
  const firstJan = new Date(year, 0, 1);
  let mlkDay = new Date(year, 0, 1 + (1 - firstJan.getDay() + 7) % 7 + 14);
  holidays.push(mlkDay);

  // 3. Washington's Birthday (3rd Monday in Feb)
  const firstFeb = new Date(year, 1, 1);
  let presidentsDay = new Date(year, 1, 1 + (1 - firstFeb.getDay() + 7) % 7 + 14);
  holidays.push(presidentsDay);

  // 4. Good Friday (Friday before Easter)
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  const easter = new Date(year, month, day);
  let goodFriday = new Date(easter.setDate(easter.getDate() - 2));
  holidays.push(goodFriday);

  // 5. Memorial Day (Last Monday in May)
  let memorialDay = new Date(year, 5, 1);
  memorialDay.setDate(memorialDay.getDate() - memorialDay.getDay() + 1);
  if(memorialDay.getMonth() !== 4) memorialDay.setDate(memorialDay.getDate() - 7);
  holidays.push(memorialDay);

  // 6. Juneteenth National Independence Day
  let juneteenth = new Date(year, 5, 19);
  if (juneteenth.getDay() === 6) juneteenth.setDate(juneteenth.getDate() - 1);
  else if (juneteenth.getDay() === 0) juneteenth.setDate(juneteenth.getDate() + 1);
  holidays.push(juneteenth);

  // 7. Independence Day
  let independenceDay = new Date(year, 6, 4);
  if (independenceDay.getDay() === 6) independenceDay.setDate(independenceDay.getDate() - 1);
  else if (independenceDay.getDay() === 0) independenceDay.setDate(independenceDay.getDate() + 1);
  holidays.push(independenceDay);
  
  // 8. Labor Day (1st Monday in Sep)
  const firstSep = new Date(year, 8, 1);
  let laborDay = new Date(year, 8, 1 + (1 - firstSep.getDay() + 7) % 7);
  holidays.push(laborDay);

  // 9. Thanksgiving Day (4th Thursday in Nov)
  const firstNov = new Date(year, 10, 1);
  let thanksgiving = new Date(year, 10, 1 + (4 - firstNov.getDay() + 7) % 7 + 21);
  holidays.push(thanksgiving);

  // 10. Christmas Day
  let christmas = new Date(year, 11, 25);
  if (christmas.getDay() === 6) christmas.setDate(christmas.getDate() - 1);
  else if (christmas.getDay() === 0) christmas.setDate(christmas.getDate() + 1);
  holidays.push(christmas);

  // Return dates in "YYYY-MM-DD" format for easy comparison
  return holidays.map(date => date.toISOString().split('T')[0]);
};

// --- Helper to format seconds into hh:mm:ss ---
const formatCountdown = (totalSeconds: number): string => {
  if (totalSeconds < 0) totalSeconds = 0;
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return [hours, minutes, seconds]
      .map(v => v.toString().padStart(2, '0'))
      .join(':');
};

const MarketStatus = () => {
  const [marketStatus, setMarketStatus] = useState<string>('Checking...');
  const [statusColor, setStatusColor] = useState<string>('bg-gray-400');

  useEffect(() => {
    const checkMarketStatus = () => {
      const nowET = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/New_York' }));
      const day = nowET.getDay();
      const hour = nowET.getHours();
      const minute = nowET.getMinutes();
      const seconds = nowET.getSeconds();
      const timeInMinutes = hour * 60 + minute;
      const timeInSeconds = timeInMinutes * 60 + seconds;
      
      const year = nowET.getFullYear();
      const holidays = getMarketHolidays(year);
      const todayStr = nowET.toISOString().split('T')[0];

      const preMarketStart = 4 * 60;
      const marketOpen = 9 * 60 + 30;
      const marketClose = 16 * 60;
      const afterHoursEnd = 20 * 60;

      let statusText = 'Market Closed';
      let newStatusColor = 'bg-red-700';
      let isOpen = false;
      let countdownTargetInMinutes = 0;

      if (day !== 0 && day !== 6 && !holidays.includes(todayStr)) {
        if (timeInMinutes >= marketOpen && timeInMinutes < marketClose) {
          isOpen = true;
          statusText = 'Market Open';
          countdownTargetInMinutes = marketClose;
        } else if (timeInMinutes >= preMarketStart && timeInMinutes < marketOpen) {
          isOpen = true;
          statusText = 'Pre-Market';
          countdownTargetInMinutes = marketClose;
        } else if (timeInMinutes >= marketClose && timeInMinutes < afterHoursEnd) {
          isOpen = true;
          statusText = 'After-Hours';
          countdownTargetInMinutes = afterHoursEnd;
        }
      }

      if (isOpen) {
        const secondsUntilClose = (countdownTargetInMinutes * 60) - timeInSeconds;
        const countdown = formatCountdown(secondsUntilClose);
        setMarketStatus(`${statusText} ${countdown}`);
        newStatusColor = 'bg-green-600';
      } else {
        setMarketStatus(statusText);
      }
      setStatusColor(newStatusColor);
    };

    checkMarketStatus();
    // Update the status every second for the countdown
    const interval = setInterval(checkMarketStatus, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className={`absolute top-1/2 -translate-y-1/2 flex items-center p-2 rounded-lg ${statusColor}`}>
      <p className="text-sm font-semibold text-white">{marketStatus}</p>
    </div>
  );
};

export default MarketStatus;

