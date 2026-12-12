import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Droplets,
  Sun,
  Wind,
} from "lucide-react";
import { describeWeather, type WeatherKind } from "@/lib/weather";
import type { DayWeather } from "@/lib/types";
import { cn } from "@/lib/utils";

const ICONS: Record<WeatherKind, typeof Sun> = {
  clear: Sun,
  partly: CloudSun,
  cloudy: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: CloudSnow,
  storm: CloudLightning,
};

export function WeatherIcon({ code, className }: { code: number; className?: string }) {
  const Icon = ICONS[describeWeather(code).kind];
  return <Icon className={className} aria-hidden />;
}

export function WeatherSummary({ weather, className }: { weather: DayWeather; className?: string }) {
  const { label } = describeWeather(weather.weatherCode);
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <div className="flex size-20 shrink-0 items-center justify-center rounded-3xl bg-accent-soft text-accent">
        <WeatherIcon code={weather.weatherCode} className="size-11" />
      </div>
      <div className="min-w-0">
        <p className="font-display text-4xl font-semibold leading-none">
          {Math.round(weather.tempMax)}°
          <span className="ml-2 text-xl font-medium text-muted">/ {Math.round(weather.tempMin)}°</span>
        </p>
        <p className="mt-1 text-lg">{label}</p>
        <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1">
            <Droplets className="size-4" aria-hidden />
            {Math.round(weather.precipitationProbability)}% lluvia
          </span>
          <span className="inline-flex items-center gap-1">
            <Wind className="size-4" aria-hidden />
            {Math.round(weather.windMax)} km/h
          </span>
        </p>
      </div>
    </div>
  );
}
