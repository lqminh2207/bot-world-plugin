import type { ViewportTransform } from './camera.ts';
import type { Orbit } from './office-space.ts';

import { createFaces } from './office-faces.ts';

const STRIDE = 14;
// Reusable unit meshes. Per-instance transforms and material colours keep
// the model count independent of the number of WebGL draw calls.
type Shape = 'box' | 'soft' | 'head' | 'ball' | 'tube' | 'cone' | 'shadow' | 'glass';
const SHADOW_SIZE = 1024;
// Orthographic light projection. Keep the room in one fixed map as the camera orbits.
const LIGHT_SPACE = `
uniform vec2 room;
vec3 lightSpace(vec3 p){
  vec2 uv = (p.xz-vec2(room.x)+p.y*vec2(.52,-.32))/(room.x+vec2(205.,175.));
  return vec3(uv, (140.-p.y)/200.);
}`;
const VERTEX = `
${LIGHT_SPACE}
layout(location=0) in vec3 vertex;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 origin;
layout(location=3) in vec3 size;
layout(location=4) in vec4 tint;
layout(location=5) in vec4 rotation;
uniform vec4 camera;
uniform vec4 viewport;
uniform vec2 pixels;
out vec3 n, world, local;
flat out vec4 material;
void main(){
  mat2 r = mat2(rotation.x,-rotation.y,rotation.y,rotation.x);
  mat2 tilt = mat2(rotation.z,rotation.w,-rotation.w,rotation.z);
  vec3 p = vertex * size;
  p.xy = tilt * p.xy;
  p.xz = r * p.xz;
  // A halo always faces the camera, unlike floor contact shadows.
  if(tint.a < -1. && tint.a > -2.){
    vec2 right=vec2(camera.x,-camera.y);
    p.xz=right*vertex.x*size.x+camera.yx*vertex.z*size.z*camera.z;
    p.y=-vertex.z*size.z*camera.w;
  }
  world = origin + p;
#ifdef DEPTH_PASS
  gl_Position = vec4(lightSpace(world),1.);
#else
  n = normal / size;
  n.xy = tilt * n.xy;
  n.xz = r * n.xz;
  n = normalize(n);
  local = vertex;
  material = tint;
  vec2 f = world.xz - vec2(room.x);
  float side = dot(f,vec2(camera.x,-camera.y));
  float distance = dot(f,camera.yx);
  vec2 screen = viewport.xy + viewport.z * (vec2(688.,384.) +
     viewport.w * vec2(side, distance*camera.z + (room.y-world.y)*camera.w));
  gl_Position = vec4(screen / pixels * vec2(2.,-2.) + vec2(-1.,1.),
    -(distance*camera.w + world.y*camera.z)/1900.,1.);
#endif
}`;

const FRAGMENT = `#version 300 es
precision highp float;
in vec3 n, world, local;
flat in vec4 material;
uniform vec4 camera;
uniform vec3 light;
uniform sampler2D faces;
uniform highp sampler2DShadow depthMap;
${LIGHT_SPACE}
float visibility(vec3 p){
  vec3 q=lightSpace(p)*.5+.5;
  q.z-=.009;
  float result=0.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)
    result+=texture(depthMap,q+vec3(vec2(i,j)*1.25/${SHADOW_SIZE}.,0.));
  return result/9.;
}
out vec4 color;
void main(){
  if(material.a < -2.){
    float streak=local.x-.44*local.y;
    float shine=(1.-smoothstep(.04,.10,abs(streak-.28)))+.6*(1.-smoothstep(.02,.04,abs(streak-.46)));
    color=vec4(mix(material.rgb,vec3(1.),shine*.5),fract(-material.a)+shine*.18);
    return;
  }
  if(material.a < 0.){
    float t = max(0.,1.-dot(local.xz,local.xz));
    color = vec4(material.rgb,t*t*fract(-material.a));
    return;
  }
  vec3 N = normalize(n);
  vec3 V = vec3(camera.y*camera.w,camera.z,camera.x*camera.w);
  vec3 L = normalize(vec3(-0.48,0.84,0.38));
  vec3 base = material.rgb;
  if(material.a >= 10.){
    float tile = material.a - 10.;
    // Follow the curved cheeks, looking slightly up from the keyboard.
    vec2 uv = vec2(local.x, .29*local.z-.96*local.y)*.5+.5;
    vec4 decal=texture(faces,(vec2(mod(tile,4.),floor(tile/4.))+clamp(uv,.01,.99))/vec2(4.,6.));
    // Filter premultiplied colours to avoid dark outlines at small sizes.
    decal.rgb/=max(decal.a, .001);
    float dim=smoothstep(.12,.65,max(base.r,max(base.g,base.b)));
    if(base.r==base.g && base.g==base.b) decal.rgb=vec3(dot(decal.rgb,vec3(.25,.5,.25)));
    base=mix(base,decal.rgb*mix(.38,1.,dim),decal.a*smoothstep(.02,.18,local.z)*(1.-smoothstep(.87,.96,length(uv-.5)*2.)));
  }else if(material.a == 2.){
    float grain = sin(world.x*.77+sin(world.z*.021+world.x*.072)*2.4);
    base *= .99+.01*grain;
  }else if(material.a == 3.){
    float row=floor(world.y/16.);
    vec2 brick=vec2((world.x+world.z)/41.+row*.5,world.y/16.);
    base*=.96+.05*sin(floor(brick.x)*43.+row*7.);
    vec2 gap=abs(fract(brick)-.5);
    base=mix(base,vec3(.97,.76,.57),.30*smoothstep(.9,1.,max(gap.x*2.,gap.y*2.1)));
  }else if(material.a == 4.){
    color=vec4(mix(base,vec3(1.,.96,.84),.85-.0028*world.y),1.);
    return;
  }
  float diffuse = max(0.,dot(N,L));
  diffuse+=.34*max(0.,N.x);
  float rim = pow(1.-max(0.,dot(N,V)),3.);
  float gleam = pow(max(0.,dot(N,normalize(V+L))),32.);
  vec3 illumination = vec3(.75,.71,.77)+N.y*.10+diffuse*vec3(.29,.31,.25);
  float ao = .82 + .18*smoothstep(0.,55.,world.y);
  if(world.y < 3.) ao = .94;
  if(world.y < 3. && light.r>.8 && material.a==2.){
    // Window light falls across the planks in the afternoon.
    float pane=mod(world.x+world.z*.54,224.);
    float glow=smoothstep(8.,43.,pane)*smoothstep(8.,43.,224.-pane);
    illumination+=glow*vec3(.12,.10,.055)*(1.-smoothstep(160.,730.,world.z));
  }
  vec3 lit = (base * illumination + rim*vec3(.13,.10,.08) + gleam*.05) * light * ao;
  if(material.a!=1.){
    float shade=(1.-visibility(world+N*1.5))*(1.-.6*max(0.,N.x));
    lit*=vec3(1.)-vec3(.20,.21,.16)*shade;
  }
  if(material.a>=10.)lit=mix(lit,base,.32);
  color = vec4(material.a == 1. ? base : lit,1.);
}`;

function mesh(shape: Shape): { vertices: Float32Array; indices: Uint16Array } {
  const data: number[] = [];
  if (shape === 'box' || shape === 'glass' || shape === 'shadow') {
    for (let axis = 0; axis < 3; axis++) {
      for (const sign of [-1, 1]) {
        if (shape === 'shadow' && (axis !== 1 || sign !== 1)) continue;
        for (const i of [0, 1, 2, 2, 3, 0]) {
          const p = [0, 0, 0],
            n = [0, 0, 0];
          n[axis] = sign;
          p[axis] = shape === 'shadow' ? 0 : sign;
          p[(axis + 1) % 3] = i === 0 || i === 3 ? -1 : 1;
          p[(axis + 2) % 3] = i < 2 ? -1 : 1;
          data.push(...p, ...n);
        }
      }
    }
  } else {
    const rounded = shape === 'soft' || shape === 'head',
      sphere = rounded || shape === 'ball',
      cone = shape === 'cone';
    const sides = rounded ? 24 : 16,
      bands = rounded ? 16 : sphere ? 10 : 1;
    for (let j = 0; j < bands; j++) {
      for (let i = 0; i < sides; i++) {
        for (const k of [0, 1, 2, 2, 3, 0]) {
          const a = ((i + (k === 1 || k === 2 ? 1 : 0)) * 2 * Math.PI) / sides;
          const t = (j + (k >= 2 ? 1 : 0)) / bands;
          const angle = (t - 0.5) * Math.PI;
          const x = Math.sin(a),
            z = Math.cos(a);
          if (sphere) {
            const p = [x * Math.cos(angle), Math.sin(angle), z * Math.cos(angle)];
            // Superellipsoids give cushions and faces smooth flat centres.
            const exponent = shape === 'soft' ? 0.32 : shape === 'head' ? 0.82 : 1;
            const power = (a: number) =>
              p.map((v) => Math.sign(v) * Math.pow(Math.abs(v) < 1e-8 ? 0 : Math.abs(v), a));
            data.push(...power(exponent), ...power(2 - exponent));
          } else {
            const r = cone ? 1 - t : 1;
            data.push(x * r, 2 * t - 1, z * r, x, cone ? 0.5 : 0, z);
          }
        }
        if (!sphere) {
          for (const y of cone ? [-1] : [-1, 1]) {
            data.push(0, y, 0, 0, y, 0);
            for (const k of [i, i + 1]) {
              const a = (k * 2 * Math.PI) / sides;
              data.push(Math.sin(a), y, Math.cos(a), 0, y, 0);
            }
          }
        }
      }
    }
  }
  // Share vertices between adjacent triangles, keeping hard-edge normals
  // distinct. Both passes reuse the same index buffer for every instance.
  const vertices: number[] = [],
    indices: number[] = [];
  const lookup = new Map<string, number>();
  for (let i = 0; i < data.length; i += 6) {
    const vertex = data.slice(i, i + 6);
    const key = vertex.join(',');
    let index = lookup.get(key);
    if (index === undefined) {
      index = vertices.length / 6;
      lookup.set(key, index);
      vertices.push(...vertex);
    }
    indices.push(index);
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

type Batch = {
  vao: WebGLVertexArrayObject;
  vertices: WebGLBuffer;
  indices: WebGLBuffer;
  instances: WebGLBuffer;
  count: number;
  data: Float32Array;
  used: number;
};

function createProgram(gl: WebGL2RenderingContext, depth: boolean): WebGLProgram {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, '#version 300 es\n' + (depth ? '#define DEPTH_PASS\n' : '') + VERTEX],
    [gl.FRAGMENT_SHADER, depth ? '#version 300 es\nvoid main(){}' : FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? 'program');
  return program;
}

export class OfficeGL {
  readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly shadowBuffer: WebGLFramebuffer;
  private readonly shadowProgram: WebGLProgram;
  private readonly shadowRoom: WebGLUniformLocation | null;
  private readonly depthMap: WebGLTexture;
  private readonly faces: WebGLTexture;
  private readonly program: WebGLProgram;
  private readonly batches = new Map<Shape, Batch>();
  private readonly uniforms = new Map<string, WebGLUniformLocation | null>();
  private baseX = 0;
  private baseZ = 0;
  private unit = 1;
  private cos = 1;
  private sin = 0;
  dim = 1;
  gray = false;

  constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.canvas = canvas;
    this.gl = gl;
    this.shadowProgram = createProgram(gl, true);
    this.shadowRoom = gl.getUniformLocation(this.shadowProgram, 'room');
    this.depthMap = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.depthMap);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.shadowBuffer = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.depthMap, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const program = createProgram(gl, false);
    this.program = program;
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program, 'depthMap'), 1);
    this.faces = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.faces);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, createFaces());
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const name of ['camera', 'viewport', 'pixels', 'room', 'light'])
      this.uniforms.set(name, gl.getUniformLocation(program, name));
    for (const shape of ['box', 'soft', 'head', 'ball', 'tube', 'cone', 'shadow', 'glass'] as const) {
      const vao = gl.createVertexArray()!;
      gl.bindVertexArray(vao);
      const vertices = gl.createBuffer()!,
        instances = gl.createBuffer()!;
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      const geometry = mesh(shape);
      gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
      const indices = gl.createBuffer()!;
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
      for (let i = 0; i < 2; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 24, i * 12);
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, instances);
      for (const [index, width, offset] of [
        [2, 3, 0],
        [3, 3, 12],
        [4, 4, 24],
        [5, 4, 40],
      ]) {
        gl.enableVertexAttribArray(index);
        gl.vertexAttribPointer(index, width, gl.FLOAT, false, STRIDE * 4, offset);
        gl.vertexAttribDivisor(index, 1);
      }
      this.batches.set(shape, {
        vao,
        vertices,
        instances,
        indices,
        count: geometry.indices.length,
        data: new Float32Array(STRIDE * 512),
        used: 0,
      });
    }
    gl.enable(gl.DEPTH_TEST);
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  group(x = 0, z = 0, scale = 1, yaw = 0): void {
    this.baseX = x;
    this.baseZ = z;
    this.unit = scale;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    this.dim = 1;
    this.gray = false;
  }

  // Dimensions are full widths for boxes, radii for rounded parts.
  add(
    shape: Shape,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    material = 0,
    tilt = 0,
    yaw = 0
  ): void {
    const batch = this.batches.get(shape)!;
    if (batch.used + STRIDE > batch.data.length) {
      const larger = new Float32Array(batch.data.length * 2);
      larger.set(batch.data);
      batch.data = larger;
    }
    const k = this.unit,
      size = shape === 'glass' || shape === 'box' || shape === 'soft' ? k * 0.5 : k;
    let r = color >> 16,
      g = (color >> 8) & 255,
      b = color & 255;
    if (this.gray) r = g = b = (r + g * 2 + b) / 4;
    const a = batch.data;
    let i = batch.used;
    a[i++] = this.baseX + k * (x * this.cos + z * this.sin);
    a[i++] = k * y;
    a[i++] = this.baseZ + k * (z * this.cos - x * this.sin);
    a[i++] = w * size;
    a[i++] = h * size;
    a[i++] = d * size;
    a[i++] = (r * this.dim) / 255;
    a[i++] = (g * this.dim) / 255;
    a[i++] = (b * this.dim) / 255;
    a[i++] = shape === 'glass' ? material - 2 : material;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    a[i++] = this.cos * c - this.sin * s;
    a[i++] = this.sin * c + this.cos * s;
    a[i++] = Math.cos(tilt);
    a[i++] = Math.sin(tilt);
    batch.used = i;
  }

  paint(
    ctx: CanvasRenderingContext2D,
    vt: ViewportTransform,
    orbit: Orbit,
    width: number,
    height: number,
    dpr: number,
    light: number[]
  ): void {
    const gl = this.gl;
    const w = Math.max(1, Math.round(width * dpr)),
      h = Math.max(1, Math.round(height * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    // Upload once for both the light and camera passes.
    gl.useProgram(this.shadowProgram);
    gl.uniform2f(this.shadowRoom, orbit.size / 2, orbit.elevation);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.shadowBuffer);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const [shape, batch] of this.batches) {
      if (!batch.used) continue;
      gl.bindBuffer(gl.ARRAY_BUFFER, batch.instances);
      gl.bufferData(gl.ARRAY_BUFFER, batch.data, gl.DYNAMIC_DRAW, 0, batch.used);
      if (shape === 'shadow' || shape === 'glass') continue;
      gl.bindVertexArray(batch.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, batch.count, gl.UNSIGNED_SHORT, 0, batch.used / STRIDE);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.useProgram(this.program);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.depthMap);
    gl.viewport(0, 0, w, h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform4f(
      this.uniforms.get('camera')!,
      Math.cos(orbit.yaw),
      Math.sin(orbit.yaw),
      Math.sin(orbit.pitch),
      Math.cos(orbit.pitch)
    );
    gl.uniform4f(this.uniforms.get('viewport')!, vt.originX, vt.originY, vt.scale, orbit.fit);
    gl.uniform2f(this.uniforms.get('pixels')!, width, height);
    gl.uniform2f(this.uniforms.get('room')!, orbit.size / 2, orbit.elevation);
    gl.uniform3fv(this.uniforms.get('light')!, light);
    for (const [shape, batch] of this.batches) {
      if (!batch.used) continue;
      if (shape === 'shadow' || shape === 'glass') {
        gl.enable(gl.BLEND);
        gl.depthMask(false);
      }
      gl.bindVertexArray(batch.vao);
      gl.drawElementsInstanced(gl.TRIANGLES, batch.count, gl.UNSIGNED_SHORT, 0, batch.used / STRIDE);
      batch.used = 0;
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    ctx.drawImage(this.canvas, 0, 0, width, height);
  }

  dispose(): void {
    for (const batch of this.batches.values()) {
      this.gl.deleteBuffer(batch.instances);
      this.gl.deleteBuffer(batch.vertices);
      this.gl.deleteBuffer(batch.indices);
      this.gl.deleteVertexArray(batch.vao);
    }
    this.gl.deleteTexture(this.depthMap);
    this.gl.deleteFramebuffer(this.shadowBuffer);
    this.gl.deleteProgram(this.shadowProgram);
    this.gl.deleteTexture(this.faces);
    this.gl.deleteProgram(this.program);
  }
}
