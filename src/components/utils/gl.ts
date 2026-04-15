/**
 * 创建一个2D纹理
 *
 * @param gl WebGL2渲染上下文
 * @param filter 纹理过滤方式
 * @param data 纹理数据，可以是Uint8Array或Float32Array类型
 * @param width 纹理宽度
 * @param height 纹理高度
 * @returns 返回创建的纹理对象
 */
export const create2DRTexture = (
  gl: WebGL2RenderingContext,
  filter: number,
  data: Float32Array,
  width: number,
  height: number
) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA32F, // 内部格式：32 位浮点每通道
    width,
    height,
    0,
    gl.RGBA, // 外部格式
    gl.FLOAT, // 数据类型
    data
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
};

export const create2DTexture = (
  gl: WebGL2RenderingContext,
  filter: number,
  data: any,
  width: number,
  height: number
) => {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);

  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    width,
    height,
    0,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    data
  );
  gl.bindTexture(gl.TEXTURE_2D, null);
  return texture;
};

export const bindTexture = (
  gl: WebGL2RenderingContext,
  texture: WebGLTexture | null,
  unit: number,
  type = gl.TEXTURE_2D
) => {
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(type, texture);
};

export const createProgram = (
  gl: WebGL2RenderingContext,
  vertexSource: string,
  fragmentSource: string
) => {
  let program = gl.createProgram();

  let vertexShader = createShader(gl, gl.VERTEX_SHADER, vertexSource);
  let fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);

  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program));
  }

  let wrapper: any = { program: program };

  let numAttributes = gl.getProgramParameter(program, gl.ACTIVE_ATTRIBUTES);
  for (let i = 0; i < numAttributes; i++) {
    let attribute = gl.getActiveAttrib(program, i);
    wrapper[attribute.name] = gl.getAttribLocation(program, attribute.name);
  }
  let numUniforms = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
  for (let i$1 = 0; i$1 < numUniforms; i$1++) {
    let uniform = gl.getActiveUniform(program, i$1);
    wrapper[uniform.name] = gl.getUniformLocation(program, uniform.name);
  }

  return wrapper;
};

export const createShader = (
  gl: WebGL2RenderingContext,
  type: any,
  source: any
) => {
  let shader = gl.createShader(type);
  gl.shaderSource(shader, source);

  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader));
  }

  return shader;
};

export const createVao = (
  gl: WebGL2RenderingContext,
  a_Position: number,
  size = 3,
  pos: Float32Array,
  index?: Uint32Array | Uint16Array
) => {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  let verticesBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, verticesBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, pos, gl.STATIC_DRAW);
  gl.vertexAttribPointer(
    a_Position,
    size,
    gl.FLOAT,
    false,
    pos.BYTES_PER_ELEMENT * size,
    0
  );
  gl.enableVertexAttribArray(a_Position);

  if (index) {
    let indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
  }

  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);
  if (index) {
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null);
  }
  return vao;
};
