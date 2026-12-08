import { useEffect, useState } from "react";
import { CONFIG } from "../config";

type T = { today: boolean; d: number; h: number; m: number; s: number; age: number };

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];

function split(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600),
    m: Math.floor((total % 3600) / 60),
    s: total % 60,
  };
}

function compute(): T {
  const now = new Date();
  const { month, day, year } = CONFIG.birthday;
  const isToday = now.getMonth() + 1 === month && now.getDate() === day;
  if (isToday) {
    const start = new Date(now.getFullYear(), month - 1, day);
    return { today: true, age: now.getFullYear() - year, ...split(now.getTime() - start.getTime()) };
  }
  let target = new Date(now.getFullYear(), month - 1, day);
  if (target.getTime() <= now.getTime()) target = new Date(now.getFullYear() + 1, month - 1, day);
  return { today: false, age: target.getFullYear() - year, ...split(target.getTime() - now.getTime()) };
}

const pad = (n: number) => String(n).padStart(2, "0");

function Unit({ value, label }: { value: string; label: string }) {
  return (
    <div className="glass flex min-w-[64px] flex-col items-center rounded-2xl px-3 py-3 sm:min-w-[84px] sm:px-5 sm:py-4">
      <span
        key={value}
        className="font-serif text-[2rem] font-medium leading-none tabular-nums text-wine sm:text-[2.6rem]"
      >
        {value}
      </span>
      <span className="mt-2 text-[9px] font-light uppercase tracking-[0.3em] text-gold sm:text-[10px]">{label}</span>
    </div>
  );
}

export function Countdown() {
  const [t, setT] = useState<T>(compute);
  useEffect(() => {
    const id = window.setInterval(() => setT(compute()), 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col items-center">
      <p className="font-serif text-lg italic text-wine/70 sm:text-xl">
        {t.today ? "today is all yours — and it's been" : "counting down to your birthday"}
      </p>
      <p className="mb-4 mt-1 text-[10px] font-light uppercase tracking-[0.4em] text-gold">
        {CONFIG.birthday.day} {MONTHS[CONFIG.birthday.month - 1]} · {t.today ? `you're ${t.age} today` : `turning ${t.age}`}
      </p>
      <div className="flex items-center gap-2 sm:gap-3">
        {!t.today && <Unit value={pad(t.d)} label="days" />}
        <Unit value={pad(t.h)} label="hours" />
        <Unit value={pad(t.m)} label="mins" />
        <Unit value={pad(t.s)} label="secs" />
      </div>
    </div>
  );
}
