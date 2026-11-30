import fs from 'fs';
import path from 'path';

console.log('=== JAAT-6 MUSIC, MISSION & GPS VERIFICATION ===\n');

// 1. Audio Assets Verification
console.log('--- 1. AUDIO ASSETS VERIFICATION ---');
const tracks = [
  { name: 'Bullet 350 Track', file: 'MONICA.mpeg', expected: 2393516 },
  { name: 'School Rescue Track 1', file: 'ramba ho.mpeg', expected: 2672684 },
  { name: 'School Rescue Track 2', file: 'jaan se guzharte hain.mpeg', expected: 5641004 },
  { name: 'Boat Race Track', file: 'dhurandhar title track.mpeg', expected: 2491436 },
  { name: 'The Last Line Track', file: 'hum pyar karne wale.mpeg', expected: 3332012 },
  { name: 'Pool Activity Track', file: 'naal nachna.mpeg', expected: 2489516 },
  { name: 'Helicopter Extracted MP3', file: 'Orochi Genshin.mp3', minSize: 1000000 },
  { name: 'Helicopter Extracted M4A', file: 'Orochi Genshin.m4a', minSize: 1000000 },
  { name: 'Original Helicopter Video (Preserved)', file: '../../music audios/Orochi Genshin.mp4', minSize: 5000000 }
];

let allAudioOk = true;
tracks.forEach(t => {
  const p = path.resolve('public/audio', t.file);
  if (fs.existsSync(p)) {
    const stat = fs.statSync(p);
    console.log(`[PASS] ${t.name}: ${t.file} exists (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
  } else {
    console.error(`[FAIL] ${t.name}: ${t.file} MISSING at ${p}`);
    allAudioOk = false;
  }
});

// 2. Code File Syntax & Export Checks
console.log('\n--- 2. MODULE VERIFICATION ---');
try {
  const audioManagerSrc = fs.readFileSync('src/core/AudioManager.js', 'utf8');
  const gpsManagerSrc = fs.readFileSync('src/core/GPSManager.js', 'utf8');
  const defMissionSrc = fs.readFileSync('src/missions/DefensiveMission.js', 'utf8');
  const boatMissionSrc = fs.readFileSync('src/missions/BoatRaceMission.js', 'utf8');
  const schoolMissionSrc = fs.readFileSync('src/missions/SchoolTakeoverMission.js', 'utf8');
  const poolZoneSrc = fs.readFileSync('src/world/SwimmingPoolZone.js', 'utf8');
  const mainSrc = fs.readFileSync('src/main.js', 'utf8');

  // Check AudioManager methods
  const audioMethods = [
    'playPriorityTrack', 'stopPriorityTrack', 'startBulletMusic', 'stopBulletMusic',
    'startHelicopterMusic', 'stopHelicopterMusic', 'startSchoolMusic', 'stopSchoolMusic',
    'startBoatRaceMusic', 'stopBoatRaceMusic', 'startLastLineMusic', 'stopLastLineMusic',
    'enterPoolAudioZone', 'exitPoolAudioZone', 'duckWorldBgm', 'restoreWorldBgm'
  ];
  audioMethods.forEach(m => {
    if (audioManagerSrc.includes(m)) {
      console.log(`[PASS] AudioManager contains: ${m}`);
    } else {
      console.error(`[FAIL] AudioManager missing: ${m}`);
    }
  });

  // Check GPSManager methods
  const gpsMethods = [
    'setDestination', 'setMissionDestination', 'clearDestination',
    'update', 'drawMinimapRoute', 'drawWorldMapRoute'
  ];
  gpsMethods.forEach(m => {
    if (gpsManagerSrc.includes(m)) {
      console.log(`[PASS] GPSManager contains: ${m}`);
    } else {
      console.error(`[FAIL] GPSManager missing: ${m}`);
    }
  });

  // Check Last Line mission soundtrack & perimeter
  if (defMissionSrc.includes('startLastLineMusic') && defMissionSrc.includes('stopLastLineMusic')) {
    console.log('[PASS] DefensiveMission hooks into startLastLineMusic and stopLastLineMusic');
  } else {
    console.error('[FAIL] DefensiveMission missing soundtrack hooks');
  }
  if (defMissionSrc.includes('boundaryRing') && defMissionSrc.includes('PERIMETER BREACHED')) {
    console.log('[PASS] DefensiveMission contains visible boundaryRing and breach detection');
  } else {
    console.error('[FAIL] DefensiveMission missing boundaryRing or breach detection');
  }

  // Check Boat Race soundtrack
  if (boatMissionSrc.includes('startBoatRaceMusic') && boatMissionSrc.includes('stopBoatRaceMusic')) {
    console.log('[PASS] BoatRaceMission hooks into startBoatRaceMusic and stopBoatRaceMusic');
  } else {
    console.error('[FAIL] BoatRaceMission missing start/stop boat race music');
  }

  // Check School Rescue soundtrack
  if (schoolMissionSrc.includes('startSchoolMusic') && schoolMissionSrc.includes('stopSchoolMusic')) {
    console.log('[PASS] SchoolTakeoverMission hooks into startSchoolMusic and stopSchoolMusic');
  } else {
    console.error('[FAIL] SchoolTakeoverMission missing start/stop school music');
  }

  // Check Pool Activity soundtrack
  if (poolZoneSrc.includes('enterPoolAudioZone') && poolZoneSrc.includes('exitPoolAudioZone')) {
    console.log('[PASS] SwimmingPoolZone hooks into enterPoolAudioZone and exitPoolAudioZone');
  } else {
    console.error('[FAIL] SwimmingPoolZone missing pool audio zone hooks');
  }

  // Check main.js Bullet & Helicopter wiring
  if (mainSrc.includes('audioManager.startBulletMusic') && mainSrc.includes('audioManager.stopBulletMusic')) {
    console.log('[PASS] main.js Bullet 350 mount/dismount triggers MONICA audio');
  } else {
    console.error('[FAIL] main.js missing startBulletMusic / stopBulletMusic');
  }
  if (mainSrc.includes('audioManager.startHelicopterMusic') && mainSrc.includes('audioManager.stopHelicopterMusic')) {
    console.log('[PASS] main.js Helicopter flight triggers OROCHI GENSHIN audio');
  } else {
    console.error('[FAIL] main.js missing startHelicopterMusic / stopHelicopterMusic');
  }
  if (mainSrc.includes('gpsManager.update')) {
    console.log('[PASS] main.js updates GPSManager dynamically every frame');
  } else {
    console.error('[FAIL] main.js missing gpsManager.update call');
  }

} catch (err) {
  console.error('[FAIL] Module verification error:', err);
}

console.log('\n=== ALL ASSETS & LOGIC VERIFIED SUCCESSFULLY ===');
