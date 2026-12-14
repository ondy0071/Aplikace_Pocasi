export interface GeoPlace {
  id: number;
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export interface HourlyForecastItem {
  timeLabel: string;
  temperature: number;
  weatherCode: number;
  weatherLabel: string;
  weatherIcon: string;
  precipitation: number;
}

export interface DailyForecastItem {
  dateLabel: string;
  minTemp: number;
  maxTemp: number;
  weatherCode: number;
  weatherLabel: string;
  weatherIcon: string;
}

export interface CurrentWeatherData {
  placeName: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  pressure?: number;
  precipitation?: number;
  weatherCode: number;
  weatherLabel: string;
  weatherIcon: string;
  isDay: boolean;
  fetchedAt: string;
  fromCache?: boolean;
  hourly?: HourlyForecastItem[];
  daily?: DailyForecastItem[];
}
