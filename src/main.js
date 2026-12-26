import './style.css';
import { SceneManager } from './SceneManager.js';
import { MainMenu } from './scenes/MainMenu.js';
import { CreditsScene } from './scenes/CreditsScene.js';
import { VideoCutscene } from './components/VideoCutscene.js';
import { CarDriveScene } from './scenes/CarDriveScene.js';
import { MansionScene } from './scenes/MansionScene.js';

const canvas = document.getElementById('game-canvas');
const uiRoot = document.getElementById('ui-root');
const curtain = document.getElementById('transition-curtain');

const sceneManager = new SceneManager({ canvas, uiRoot, curtain });

sceneManager.register('menu', new MainMenu());
sceneManager.register('credits', new CreditsScene());
sceneManager.register('cutscene', new VideoCutscene());
sceneManager.register('carDrive', new CarDriveScene());
sceneManager.register('mansion', new MansionScene());

const params = new URLSearchParams(window.location.search);
const startScene = params.get('scene');
if (startScene === 'carDrive') {
  sceneManager.transitionTo('carDrive');
} else if (startScene === 'nearGate') {
  sceneManager.transitionTo('carDrive', { nearGate: true });
} else if (startScene === 'night2') {
  sceneManager.transitionTo('mansion', { spawn: 'hall', night: 2 });
} else if (startScene === 'night3') {
  sceneManager.transitionTo('mansion', { spawn: 'hall', night: 3 });
} else if (startScene === 'danceRoom') {
  sceneManager.transitionTo('mansion', { spawn: 'danceRoom', night: 3 });
} else if (startScene && ['courtyard', 'hall', 'basement', 'firstFloor', 'secondFloor'].includes(startScene)) {
  sceneManager.transitionTo('mansion', { spawn: startScene, midnight: params.has('midnight') });
} else if (startScene === 'credits') {
  sceneManager.transitionTo('credits');
} else {
  sceneManager.transitionTo('menu');
}
