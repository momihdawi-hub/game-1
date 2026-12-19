// Every word of the AR mode. One message at a time, short.
export const SAY = {
  start: 'Opening the camera', wait: 'Hold the phone up', slowCamera: 'Still waiting for the camera',
  floor: 'Point at the floor. Move slowly.', walls: 'Now the walls, all the way round', things: 'Now the sofa and the table', more: 'Look into every corner', done: 'Nice. That will do!',
  walk: 'Look up while you walk', dark: 'Too dark. Turn on a light.', fast: 'Slower, please', jump: 'Hold still for a moment',
  lost: 'Finding the room again',
  corner1: 'Point at one front corner, on the floor', corner2: 'Now the other front corner', short: 'Too close together. Again.',
  spot1: 'Point at spot 1 on the floor', spot2: 'Now point at spot 2', wrong: 'That does not fit the map. Again, from spot 1.', fit: 'Do the lines fit your room?',
  runway: 'Point at a free bit of floor', thing: 'Something is in the way', wall: 'Too close to the wall', air: 'It needs more air in front',
  ready: 'Sit down. Ready?', up: 'Drag anywhere to steer', home: 'Coming back', circle: 'Circling. Drag to steer.', round: 'Back at the runway. Land it!', edge: 'End of your map. Turning round.', freed: 'Stuck! There it goes.',
  chase: 'Hidden, so you see the copy', camera: 'There it is', bedroom: (n) => `In the ${n}`, goal: (w) => `Done: ${w}!`, notHere: 'Only a toy runway fits here',
};
export const ADVICE = { floor: SAY.floor, walls: SAY.walls, things: SAY.things, furniture: SAY.things, more: SAY.more, done: SAY.done, dark: SAY.dark, fast: SAY.fast, slow: SAY.fast, light: SAY.dark };
export const TROUBLE = {
  camera: ['No camera picture', 'iPhone Settings, then HelloXR: switch Camera on. Then try again.'],
  start: ['AR did not start', 'Close the HelloXR app fully, open it again and come back here.'],
  stopped: ['The camera stopped', 'It comes back when you look at this page again. If not, start again. Your home is saved.'],
  lostPicture: ['The picture stopped', 'Your phone needed the memory for something else. Your home is saved.'],
  broke: ['Something broke', 'Start again. Your home is saved.'],
};
export const VIEWER = 'https://apps.apple.com/us/app/helloxr/id6757726359';
