// One set of component poses for pinned timelines and normal document scrolling.
// Delays and durations are fractions of each scene's entrance.
window.ProfileDepth = (() => {
  const poses = {
    radio: [
      ['.section-heading h2', {rotationX:-65, y:42}, 0, .68],
      ['.project-image', {rotationY:32, rotationX:14, z:-260, x:-55}, 0, .92],
      ['.project-copy', {rotationY:-24, x:65}, .23, .77]
    ],
    tools: [
      ['.tools-heading h2', {rotationX:-55,y:35}, 0,.7],
      ['.project-image', i => ({rotationY:i ? 42 : -42, rotationX:12, z:-220, y:55}), 0,.84,.08],
      ['.project-copy', {y:42,rotationX:-22}, .24,.68,.08]
    ],
    workbench: [
      ['.capabilities dl>div', {rotationY:-30, x:46, z:-85}, .12,.52,.12]
    ],
    team: [
      ['.team-copy', {rotationY:24,x:-48}, 0,.8],
      ['.team-atlas img', i => ({rotationY:-76, rotationZ:(i-1.5)*7, y:86, z:-210}), 0,.61,.13]
    ],
    horizon: [
      ['.uncharted-row>div:first-child', {y:52,rotationX:-35}, 0,.8],
      ['.query', {rotationY:-46,rotationX:20,z:-270}, 0,.83],
      ['.query code', {x:56}, .24,.52,.12]
    ],
    contact: [
      ['#connect-title', {rotationX:-58,y:55,z:-155}, 0,.86],
      ['.connect-links a', {rotationY:-35,x:70,z:-175}, .08,.72,.2]
    ]
  };

  function add(timeline, scene, scope, start, span, remember) {
    const section = scope.closest('[data-story-scene]');
    for (const [selector, pose, delay, duration, stagger=0] of poses[scene]) {
      section.querySelectorAll(selector).forEach((el,i) => {
        if (!scope.contains(el)) return;
        if (remember) remember(el);
        const initial = typeof pose === 'function' ? pose(i) : pose;
        const rest = Object.fromEntries(Object.keys(initial).map(key => [key,0]));
        timeline.fromTo(el, {opacity:0, transformPerspective:1050, ...initial},
          {...rest, opacity:1, duration:duration*span, ease:'power2.out', immediateRender:true},
          start + (delay + i*stagger)*span);
      });
    }
  }
  return {add};
})();
