/**
 * WeatherController
 * -----------------
 * Lightweight day/night & weather state controller for JAAT-6.
 */

export const WEATHER_STATES = ['CLEAR', 'CLOUDY', 'RAIN', 'FOG'];

export class WeatherController {
  constructor() {
    this.weather = 'CLEAR';
    this.timeOfDay = 11.0; // 0..24 hours
    this.daySpeed = 0.05;  // hours per second
    this.fogDensity = 0.0;
  }

  setWeather(state) {
    if (!WEATHER_STATES.includes(state)) return false;
    this.weather = state;
    this.fogDensity = state === 'FOG' ? 0.015 : (state === 'RAIN' ? 0.006 : 0.0);
    return true;
  }

  update(delta) {
    this.timeOfDay = (this.timeOfDay + delta * this.daySpeed) % 24.0;
  }

  isNight() {
    return this.timeOfDay >= 19.5 || this.timeOfDay < 5.5;
  }
}
