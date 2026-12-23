import { strings } from '@/shared/strings';

/** 65 is "1:05" and 3725 is "1:02:05". */
export function formatTime(time: number): string {
  const total = Math.floor(time);
  const [hours, minutes, seconds] = [total / 3600, (total % 3600) / 60, total % 60].map(Math.floor);
  const twoDigits = (value = 0) => String(value).padStart(2, '0');
  return hours
    ? `${hours}:${twoDigits(minutes)}:${twoDigits(seconds)}`
    : `${minutes}:${twoDigits(seconds)}`;
}

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export function describeEpisode(episode: { date: string | null; seconds: number | null }): string {
  const { date, seconds } = episode;
  return [
    date && DAY.format(new Date(`${date}T12:00:00`)),
    seconds && strings.podcasts.minutes(seconds),
  ]
    .filter(Boolean)
    .join(' · ');
}

export const formatSpeed = (speed: number) => `${speed}×`;
