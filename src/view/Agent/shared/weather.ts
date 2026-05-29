export interface WeatherDailyEntry {
  date: string
  dayLabel: string
  high: number
  low: number
  condition: string
  icon: string
}

export interface WeatherHourlyEntry {
  time: string
  label: string
  temp: number
}

export interface WeatherCardPayload {
  city: string
  region?: string
  country?: string
  timezone: string
  unit: 'celsius' | 'fahrenheit'
  current: {
    temp: number
    condition: string
    icon: string
    weatherCode: number
  }
  daily: WeatherDailyEntry[]
  hourly: WeatherHourlyEntry[]
}
