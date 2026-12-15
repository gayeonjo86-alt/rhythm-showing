// Flowing liquid background (reference: swirling white/blue liquid gradient), mapped to the
// RHYTHM palette: Night Black, Dusk Violet, Mist Blue, Lavender Glow, Moon White.
function mountFlowBackground(host, { scale = .5, speed = 1 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "flow-bg";
  canvas.setAttribute("aria-hidden", "true");
  host.prepend(canvas);
  const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: false });
  if (!gl) { canvas.remove(); return null; }
  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `precision mediump float;
uniform vec2 R;uniform float T;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<3;i++){v+=a*n(p);p=m*p;a*=.5;}return v;}
void main(){
 vec2 uv=gl_FragCoord.xy/R; vec2 p=(gl_FragCoord.xy-.5*R)/R.y*1.4;
 float t=T*.05;
 vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-t*.7));
 vec2 r=vec2(fbm(p+2.2*q+vec2(1.7,9.2)+t*1.3),fbm(p+2.2*q+vec2(8.3,2.8)-t));
 float f=fbm(p+2.4*r);
 f=smoothstep(.2,.8,f)*.85+.2;
 vec3 night=vec3(.027,.027,.031), deep=vec3(.06,.045,.16), dusk=vec3(.404,.329,.639),
      vivid=vec3(.42,.32,.95), mist=vec3(.36,.33,.93), lav=vec3(.5,.36,.98), moon=vec3(.6,.46,1.);
 vec3 c=mix(night,deep,.6);
 c=mix(c,deep,smoothstep(.2,.4,f));
 c=mix(c,dusk,smoothstep(.34,.62,f));
 float vig=smoothstep(1.25,.35,length((uv-.5)*vec2(1.1,1.4)));
 c*=mix(.8,1.,vig);
 gl_FragColor=vec4(c,1.);}`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return null; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, "R"), uT = gl.getUniformLocation(prog, "T");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false, raf = 0, last = 0, t0 = performance.now();
  const size = () => {
    const r = canvas.getBoundingClientRect();
    canvas.width = Math.max(1, Math.round(r.width * scale)); canvas.height = Math.max(1, Math.round(r.height * scale));
    gl.viewport(0, 0, canvas.width, canvas.height); draw(performance.now(), true);
  };
  function draw(now, force) {
    raf = 0;
    if (force || now - last > 32) {
      last = now;
      gl.uniform2f(uR, canvas.width, canvas.height);
      gl.uniform1f(uT, still.matches ? 40 : 40 + (now - t0) / 1000 * speed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    if (visible && !still.matches && !document.hidden) raf = requestAnimationFrame(draw);
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !raf) raf = requestAnimationFrame(draw); }).observe(canvas);
  return canvas;
}
