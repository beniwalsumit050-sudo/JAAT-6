/**
 * WeatherController
 * -----------------
 * Lightweight day/night & weather state controller for JAAT-6.
 */

export const WEATHER_STATES = ['CLEAR', 'CLOUDY', 'RAIN', 'FOG'];

export class WeatherController {
  constructor(scene = null, skyAndLighting = null) {
    this.scene = scene;
    this.skyAndLighting = skyAndLighting;
    this.weather = 'CLEAR';
    this.timeOfDay = 11.0; // 0..24 hours
    this.daySpeed = 0.05;  // hours per second
    this.fogDensity = 0.0;
    this.currentFogDensity = 0.0;
  }

  setWeather(state) {
    if (!WEATHER_STATES.includes(state)) return false;
    this.weather = state;
    this.fogDensity = state === 'FOG' ? 0.015 : (state === 'RAIN' ? 0.006 : (state === 'CLOUDY' ? 0.002 : 0.0));
    return true;
  }

  update(delta) {
    this.timeOfDay = (this.timeOfDay + delta * this.daySpeed) % 24.0;
    const blend = Math.min(1.0, delta * 1.5);
    this.currentFogDensity += (this.fogDensity - this.currentFogDensity) * blend;

    if (this.scene && this.scene.fog) {
      if ('density' in this.scene.fog) {
        this.scene.fog.density = this.currentFogDensity;
      } else if ('far' in this.scene.fog) {
        this.scene.fog.far = this.currentFogDensity > 0.001 ? Math.max(120, 900 - this.currentFogDensity * 40000) : 1600;
      }
    }

    if (this.skyAndLighting?.sunLight) {
      const nightFactor = this.isNight() ? 0.25 : 1.0;
      const weatherFactor = (this.weather === 'RAIN' || this.weather === 'CLOUDY') ? 0.65 : 1.0;
      this.skyAndLighting.sunLight.intensity = 1.3 * nightFactor * weatherFactor;
    }
  }

  isNight() {
    return this.timeOfDay >= 19.5 || this.timeOfDay < 5.5;
  }
}
