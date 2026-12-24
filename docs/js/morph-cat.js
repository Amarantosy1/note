// Morph Bot approach: state targets -> damped springs -> vector pose.
// The header, large cat and pixel grid share a single simulation clock.
(() => {
  if (customElements.get('morph-cat')) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const ink = '#111116';
  let pointer, frame, last;
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const between = (a, b) => a + Math.random() * (b - a);

  class Spring {
    constructor(value, speed, damping = .86) {
      this.value = value;
      this.velocity = 0;
      this.speed = speed;
      this.damping = damping;
    }
    approach(goal, dt) {
      // Subdivide slow frames to keep the fast eyelid spring stable.
      const steps = Math.max(1, Math.ceil(dt * 120));
      const h = dt / steps;
      for (let i = 0; i < steps; i++) {
        const force = (goal - this.value) * this.speed * this.speed;
        this.velocity += h * (force - 2 * this.damping * this.speed * this.velocity);
        this.value += h * this.velocity;
      }
      return this.value;
    }
  }

  // Only the tips and inside edges of the ears move. The cheeks stay round.
  function contours(p) {
    const l = p.left, r = p.right;
    const head = 'M5 28 L' + (6-3*l) + ' ' + (9+7*l)
      + ' Q' + (6-3*l) + ' ' + (2+6*l) + ' 11 ' + (6+4*l)
      + ' L23 15 Q31 12.5 40 14.5 L53 ' + (5+4*r)
      + ' Q' + (57.5+3*r) + ' ' + (1.5+6*r) + ' ' + (57.5+3*r) + ' ' + (8+7*r)
      + ' L59 28 C61 32 62 36 62 40 C62 53 49 59 32 59 S2 53 2 40 C2 36 3 32 5 28Z';
    const y = 36 + p.smile * 2;
    const upper = y - 12*p.open - 1.7*(1-p.open) - 6*p.smile;
    const lower = y + 12*p.open + 1.7*(1-p.open) - 6*p.smile;
    const eye = x => 'M' + (x-8) + ' ' + y +
      ' C' + (x-8) + ' ' + upper + ' ' + (x+8) + ' ' + upper + ' ' + (x+8) + ' ' + y +
      ' C' + (x+8) + ' ' + lower + ' ' + (x-8) + ' ' + lower + ' ' + (x-8) + ' ' + y + 'Z';
    return { head, eyes: eye(22) + eye(43) };
  }

  function vectorRenderer(root) {
    const add = (parent, name, attrs = {}) => {
      const node = document.createElementNS('http://www.w3.org/2000/svg', name);
      for (const key in attrs) node.setAttribute(key,attrs[key]);
      parent.append(node);
      return node;
    };
    const svg = add(root, 'svg', {viewBox:'0 0 64 64', width:'100%', height:'100%', overflow:'visible'});
    const group = add(svg,'g');
    const head = add(group,'path',{fill:ink,stroke:'white','stroke-width':3,'paint-order':'stroke'});
    const eyes = add(group,'path',{fill:'white'});
    const pupils = [22,43].map(() => add(group,'ellipse',{fill:ink,rx:3.5}));
    return (p, shape) => {
      group.setAttribute('transform', 'translate(32 ' + (36+p.y) + ') rotate(' + p.angle +
        ') scale(' + (2-p.scale) + ' ' + p.scale + ') translate(-32 -36)');
      head.setAttribute('d',shape.head);
      eyes.setAttribute('d',shape.eyes);
      pupils.forEach((node,i) => {
        node.setAttribute('cx',(i ? 43 : 22) + p.dx);
        node.setAttribute('cy',36 + p.dy*p.open - p.smile*2);
        node.setAttribute('ry',5.5*p.open);
      });
    };
  }

  function gridRenderer(root) {
    // Rasterize the very same moving paths directly into a 35-pixel display.
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 35;
    canvas.style.width = canvas.style.height = '100%';
    canvas.style.imageRendering = 'pixelated';
    root.append(canvas);
    const ctx = canvas.getContext('2d');
    return (p, shape) => {
      ctx.resetTransform();
      ctx.clearRect(0,0,35,35);
      ctx.translate(17.5,17.5);
      ctx.scale(.44*(2-p.scale),.44*p.scale);
      ctx.translate(0,p.y);
      ctx.rotate(p.angle*Math.PI/180);
      ctx.translate(-32,-32);
      const head = new Path2D(shape.head);
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'white';
      ctx.stroke(head);
      ctx.fillStyle = ink;
      ctx.fill(head);
      ctx.fillStyle = 'white';
      ctx.fill(new Path2D(shape.eyes));
      ctx.fillStyle = ink;
      for (const x of [22,43]) {
        ctx.beginPath();
        ctx.ellipse(x+p.dx,36+p.dy*p.open-p.smile*2,3.5,5.5*p.open,0,0,2*Math.PI);
        ctx.fill();
      }
    };
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    const elapsed = now - last;
    if (elapsed < 1000/32) return;
    last = now;
    const dt = Math.min(.1,elapsed/1000);
    for (const cat of visible) cat.step(dt);
  }
  function schedule() {
    if (document.hidden || reduced.matches || !visible.size) {
      cancelAnimationFrame(frame);
      frame = null;
      if (reduced.matches) for (const cat of visible) cat.rest();
    } else if (!frame) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  const observer = new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (isIntersecting && target.isConnected) visible.add(target);
      else visible.delete(target);
    }
    schedule();
  });
  window.addEventListener('pointermove', e => {
    if (!reduced.matches && e.pointerType !== 'touch') pointer = {x:e.clientX, y:e.clientY, time:performance.now()};
  },{passive:true});
  document.addEventListener('pointerleave', () => pointer = null);
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change',schedule);

  class MorphCat extends HTMLElement {
    connectedCallback() {
      if (!this.shadowRoot) {
        const root = this.attachShadow({mode:'open'});
        this.draw = (this.hasAttribute('pixel') ? gridRenderer : vectorRenderer)(root);
        this.addEventListener('pointerenter', e => {
          if (e.pointerType !== 'touch') this.over = true;
        });
        this.addEventListener('pointerleave', () => this.over = false);
        this.parentElement.addEventListener('click', () => {
          if (!reduced.matches) this.pet = this.clock;
        });
      }
      this.rest();
      observer.observe(this);
    }
    disconnectedCallback() {
      observer.unobserve(this);
      visible.delete(this);
      schedule();
    }
    rest() {
      this.clock = 0;
      this.pet = -10;
      this.blink = between(1.4,3.5);
      this.flick = between(.6,1.9);
      this.phase = between(0,6);
      this.springs = {
        angle:new Spring(0,10,.67), y:new Spring(0,16,.64), scale:new Spring(1,18,.62),
        dx:new Spring(2,21), dy:new Spring(-1,21), open:new Spring(1,53,.93),
        left:new Spring(0,28,.55), right:new Spring(0,28,.55), smile:new Spring(0,21)
      };
      this.dataset.state = 'idle';
      this.render();
    }
    step(dt) {
      const t = this.clock += dt;
      const age = t - this.pet;
      const watch = pointer && performance.now()-pointer.time < 2600;
      const state = age < .95 ? 'happy' : this.over ? 'curious' : watch ? 'tracking' : 'idle';
      if (this.dataset.state !== state) this.dataset.state = state;
      const wave = Math.sin(2*t+this.phase);
      let dx = 2.1*Math.sin(t*.92+this.phase);
      let dy = -.8+Math.sin(t*1.26)*.8;
      if (watch) {
        const box = this.getBoundingClientRect();
        const x = pointer.x-box.left-box.width/2;
        const y = pointer.y-box.top-box.height/2;
        const distance = Math.hypot(x,y,this.over ? 26 : 145);
        dx = 3.45*x/distance;
        dy = 2.8*y/distance;
      }
      if (t > this.blink+.13) this.blink = t+between(2.7,5.8);
      if (t > this.flick+.12) this.flick = t+between(2.5,6);
      const happy = state === 'happy';
      const curious = state === 'curious';
      const jump = age < .36 ? Math.sin(age*Math.PI/.36) : 0;
      const goals = {
        dx,dy,
        angle: happy ? -8 + 3*wave : curious ? 10 : dx*1.35 + wave*1.4,
        y: happy ? -5*jump : .55*wave - (curious ? 1.7 : 0),
        scale: 1 + .012*wave + .055*jump - (happy ? .04 : 0),
        smile: happy ? 1 : 0,
        open: happy || t>=this.blink ? 0 : curious ? 1.09 : 1,
        left: happy ? .8 : t>=this.flick ? .94 : 0,
        right: happy ? .8 : curious ? .62 : t>=this.flick-.14 && t<this.flick ? .65 : 0
      };
      for (const key in goals) this.springs[key].approach(goals[key],dt);
      this.render();
    }
    render() {
      const pose = {};
      for (const key in this.springs) pose[key] = this.springs[key].value;
      pose.open = clamp(pose.open,0,1.12);
      this.draw(pose,contours(pose));
    }
  }
  customElements.define('morph-cat', MorphCat);
})();
