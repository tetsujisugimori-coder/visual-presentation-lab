/* Math-Art-Lab PR #83 @21d8eaa93089646f95423b32064454f75c49e103, formula-analysis: cat only; module wrapper changed. */
const pinnedMathArt=(()=>{
// Geometry adapted from research/ukiyoe/animals.mjs. The source artwork remains untouched.
const sourceRevision = '1af9119e99b922e88c2446a33aec7a39721b4628';
const sourcePath = `https://github.com/tetsujisugimori-coder/Math-Art-Lab/blob/${sourceRevision}/research/ukiyoe/animals.mjs`;
const geometryPath = `https://github.com/tetsujisugimori-coder/Math-Art-Lab/blob/${sourceRevision}/research/ukiyoe/geometry.mjs`;
const viewBox = [0, 0, 760, 470];
const TAU = 2 * Math.PI;
const repeat = (count, make) => Array.from({ length: count }, (_, index) => make(index));
const add = (...terms) => ['+', ...terms];
const sub = (a, b) => ['-', a, b];
const mul = (...factors) => ['*', ...factors];
const div = (a, b) => ['/', a, b];
const sin = (value) => ['sin', value];
const cos = (value) => ['cos', value];
const smooth = (value) => ['smooth', value];

function style(fill, stroke = 'none', width = 1) {
  return { fill, stroke, width, opacity: 1 };
}

function ink(start, rows, fill, stroke, width, closed = true) {
  let previous = start;
  const segments = rows.map(([x1, y1, x2, y2, x3, y3]) => {
    const end = [x3, y3];
    const segment = [previous, [x1, y1], [x2, y2], end];
    previous = end;
    return segment;
  });
  return { kind: 'bezier', domain: [0, 1], elements: [{ geometry: { kind: 'bezier', segments, samples: 16 }, style: style(fill, stroke, width), closed }] };
}

const brush = (start, rows, color, width = 2) => ink(start, rows, 'none', color, width, false);

function oval(cx, cy, rx, ry, fill, stroke, width, angle = 0, drivers = {}) {
  const params = { angle, ...drivers.params };
  const coordinates = { cx, cy, rx, ry };
  for (const [name, value] of Object.entries(coordinates)) {
    if (typeof value === 'number') {
      params[name] = value;
      coordinates[name] = name;
    }
  }
  return {
    ...drivers, kind: 'ellipse', params, domain: [0, TAU],
    paramLimits: { angle: [-Math.PI, Math.PI, .01], rx: [.1, 400, .1], ry: [.1, 400, .1], ...drivers.paramLimits },
    elements: [{ geometry: { kind: 'ellipse', center: [coordinates.cx, coordinates.cy], radii: [coordinates.rx, coordinates.ry], angle: 'angle', samples: 48 }, style: style(fill, stroke, width), closed: true }],
  };
}

function line(start, end, color, width) {
  return { kind: 'polyline', domain: [0, 1], elements: [{ geometry: { kind: 'polyline', points: [start, end] }, style: style('none', color, width) }] };
}

function paper(color) {
  return {
    kind: 'manual', domain: [0, 1], source: `${geometryPath}#L107-L109`,
    provenance: '元の地色。4頂点の手動指定と線分補間。',
    elements: [{ geometry: { kind: 'polyline', points: [[0, 0], [760, 0], [760, 470], [0, 470]] }, style: style(color), closed: true }],
  };
}

function references(value, name) {
  if (Array.isArray(value)) return value.some((entry) => references(entry, name));
  if (value && typeof value === 'object') return Object.values(value).some((entry) => references(entry, name));
  return value === name;
}

function part(id, groupId, name, lines, shapes, options = {}) {
  return { id, groupId, name, source: `${sourcePath}#L${lines[0]}-L${lines[1]}`, shapes, ...options };
}

function artwork({ parts, ...metadata }) {
  const formulas = parts.flatMap((layer) => layer.shapes.map((shape, index) => {
    const id = `${metadata.id}-${layer.id}-${String(index + 1).padStart(2, '0')}`;
    const editable = Object.fromEntries(Object.entries(layer.params ?? {}).filter(([key]) =>
      [shape.elements, shape.parameterExpressions, shape.visibleExpression, layer.parentExpressions].some((data) => references(data, key))));
    const params = { ...shape.params, ...editable };
    const motion = [...(shape.motion ?? []), ...(layer.parentExpressions ? ['parent'] : [])];
    const limits = { ...layer.paramLimits, ...shape.paramLimits };
    const paramLimits = Object.fromEntries(Object.entries(limits).filter(([key]) => Object.hasOwn(params, key)));
    const provenance = shape.provenance ?? layer.provenance ?? '元作品の制御点と描画順から構造化。';
    return {
      schemaVersion: 1, artworkId: metadata.id, id, formulaId: id,
      name: shape.name ?? (layer.shapes.length === 1 ? layer.name : `${layer.name} ${index + 1}`),
      groupId: layer.groupId, partId: layer.id, part: layer.name, kind: shape.kind,
      domain: shape.domain, motion, params, paramLimits, parentExpressions: layer.parentExpressions,
      source: shape.source ?? layer.source, provenance, units: '作品座標・下向きが正',
      parameterExpressions: shape.parameterExpressions,
      visibleExpression: shape.visibleExpression,
      elements: shape.elements.map((element, offset) => ({ ...element, id: `${id}-${offset + 1}` })),
    };
  }));
  return { schemaVersion: 1, viewBox, source: sourcePath, ...metadata, formulas };
}

const sumi = '#352c27';
const russet = '#af7652';
const light = '#d8ac80';
const cream = '#ead2a9';
const cycle = mul(2, 'pi');
const eyesOpening = sub(1, mul(.94, 'blink', ['^', ['max', 0, cos(mul(cycle, sub('phase', .37)))], 46]));
const tailParameters = { dx: mul(22, 'swing', sin(mul(cycle, 'phase'))), dy: mul(8, 'swing', sin(add(mul(cycle, 'phase'), .4))) };

function catTail(shape) {
  return { ...shape, motion: ['time'], parameterExpressions: tailParameters };
}

function catEye(cx, cy, rx, ry, fill, stroke, width, angle) {
  return oval(cx, cy, rx, mul('baseRy', 'opening'), fill, stroke, width, angle, {
    params: { baseRy: ry }, motion: ['time'], parameterExpressions: { opening: eyesOpening },
    paramLimits: { baseRy: [.1, 30, .1] },
  });
}

const cat = artwork({
  id: 'cat', title: '弧を描く猫', subtitle: 'UKI-02 · 北斎漫画 二編「ねこ」より', duration: 4.8, loop: true,
  description: '背を丸めた猫がこちらを向く。目の開きと尾の制御点を周期的に動かす。',
  groups: [{ id: 'setting', name: '地面' }, { id: 'body', name: '背・尾・脚' }, { id: 'face', name: '顔' }],
  keyframes: [{ time: 0, label: '開始' }, { time: 1.2, label: '尾の振れ' }, { time: .37 * 4.8, label: 'まばたきの頂点' }, { time: 4.8, label: '周期末' }],
  parts: [
    part('paper', 'setting', '地色', [18, 18], [paper('#ebdaba')]),
    part('ground', 'setting', '足元の影と草', [19, 25], [
      oval(400, 393, 211, 16, '#dfc7a2'), oval(376, 390, 152, 6, '#ceb093'),
      ...repeat(13, (i) => {
        const x = i < 7 ? 83 + i * 7 : 637 + (i - 7) * 9;
        return brush([x, 398 + i % 4 * 3], [[x - 3, 376, x + 1, 366 - i % 3 * 8, x - 9 + i % 5 * 5, 359 - i % 3 * 9]], '#a49b75', 1.65);
      }),
    ]),
    part('farLegs', 'body', '奥側の前脚と後脚', [26, 32], [
      ink([345, 264], [[360, 288, 349, 338, 361, 362], [371, 374, 368, 389, 347, 386],
        [325, 388, 315, 381, 322, 366], [336, 346, 321, 305, 316, 278]], '#b89471', sumi, 3),
      ink([493, 246], [[505, 277, 503, 307, 525, 335], [529, 344, 504, 361, 509, 379],
        [509, 393, 476, 391, 467, 383], [468, 365, 488, 344, 481, 334],
        [459, 311, 462, 277, 470, 247]], '#b89471', sumi, 3),
    ]),
    part('tail', 'body', '曲がる尾', [33, 42], [
      catTail(ink([508, 234], [[553, 223, 577, 177, 566, 136], [561, 104, add(533, mul('dx', .6)), add(75, 'dy'), add(540, 'dx'), add(56, 'dy')],
        [add(546, 'dx'), add(41, 'dy'), add(560, 'dx'), add(47, 'dy'), add(556, 'dx'), add(57, 'dy')],
        [add(547, 'dx'), add(64, 'dy'), 577, 90, 585, 131], [601, 186, 574, 242, 520, 257]], '#794945', sumi, 3.3)),
      catTail(brush([add(545, 'dx'), add(59, 'dy')], [[add(534, mul('dx', .7)), add(88, 'dy'), 574, 112, 574, 144], [580, 179, 554, 219, 523, 231]], '#b98261', 4)),
    ], { params: { swing: 1 }, paramLimits: { swing: [0, 1.7, .01] } }),
    part('body', 'body', '弧を描く背と胸', [43, 53], [
      ink([252, 249], [[257, 213, 287, 208, 335, sub(167, 'arch')], [376, sub(123, 'arch'), 424, sub(110, 'arch'), 469, sub(138, 'arch')],
        [513, 158, 546, 207, 539, 249], [536, 283, 514, 307, 491, 326], [483, 333, 483, 361, 481, 373],
        [490, 382, 480, 394, 464, 395], [444, 394, 435, 387, 440, 372], [441, 347, 443, 329, 431, 296],
        [389, 311, 357, 296, 332, 280], [327, 309, 317, 348, 311, 370], [323, 380, 309, 395, 288, 394],
        [264, 392, 262, 383, 270, 371], [278, 339, 267, 310, 257, 287], [247, 274, 249, 260, 252, 249]], light, sumi, 3.4),
      ink([329, sub(173, mul('arch', .9))], [[383, sub(123, 'arch'), 428, sub(116, 'arch'), 468, sub(139, 'arch')],
        [483, 159, 485, 187, 471, 214], [446, 222, 425, 210, 389, 231], [350, 255, 343, 210, 329, sub(173, mul('arch', .9))]], russet),
      ink([488, sub(153, mul('arch', .5))], [[530, 176, 548, 219, 534, 254], [521, 283, 498, 295, 480, 299],
        [513, 264, 481, 244, 494, 218], [503, 197, 499, 172, 488, sub(153, mul('arch', .5))]], '#70514a'),
    ], { params: { arch: 0 }, paramLimits: { arch: [-22, 23, 1] } }),
    part('coat', 'body', '毛並みと白い脚先', [54, 69], [
      ink([270, 358], [[287, 363, 290, 358, 313, 356], [311, 363, 310, 366, 311, 370],
        [323, 380, 309, 392, 288, 392], [265, 391, 263, 383, 271, 371], [273, 367, 271, 362, 270, 358]], cream),
      ink([441, 360], [[450, 358, 464, 360, 480, 355], [480, 366, 479, 370, 481, 373],
        [490, 382, 478, 392, 465, 393], [443, 392, 435, 387, 441, 374]], cream),
      ...repeat(26, (i) => {
        const x = 347 + i * 6;
        const y = sub(158 + 28 * (1 - Math.sin(i * .12)) + i * 11 % 39, mul('arch', .8));
        return brush([x, y], [[x + 3, add(y, 4), x + 9, add(y, 6), x + 12, add(y, 17)]],
          ['#8a5b48', '#bf8860', '#d3a376'][i % 3], 1.2);
      }),
      ...repeat(8, (i) => {
        const x = (i < 4 ? 280 : 450) + i % 4 * 7;
        return brush([x, 380], [[x - 1, 384, x - 4, 387, x - 2, 390]], '#8d6c55', 1.2);
      }),
    ], { params: { arch: 0 }, paramLimits: { arch: [-22, 23, 1] } }),
    part('head', 'face', '耳・額・頬の輪郭', [70, 79], [
      ink([243, 223], [[224, 203, 211, 169, 218, 157], [229, 158, 249, 175, 264, 189],
        [285, 178, 302, 183, 320, 187], [335, 171, 353, 158, 363, 159], [371, 181, 358, 200, 351, 222],
        [363, 245, 354, 268, 332, 282], [313, 303, 276, 305, 254, 283], [231, 278, 225, 253, 243, 223]], '#d5a578', sumi, 3.6),
      ink([222, 166], [[235, 174, 248, 190, 250, 209], [240, 204, 230, 194, 222, 166]], '#a66158'),
      ink([355, 169], [[343, 178, 334, 190, 332, 209], [343, 202, 352, 186, 355, 169]], '#a66158'),
      ink([243, 226], [[260, 209, 283, 212, 291, 238], [301, 213, 329, 211, 346, 234],
        [361, 260, 336, 288, 312, 292], [273, 305, 233, 274, 239, 248]], '#ecd1a6'),
      ...repeat(5, (i) => brush([271 + i * 9, 188], [[274 + i * 8, 196, 283 + i * 5, 199, 289 + i * 3, 215]], '#805347', 2.5)),
    ]),
    part('eyes', 'face', '目のまばたき', [80, 87], [265, 322].flatMap((x, i) => [
      catEye(x, 232 + i * 2, 16, 7.4, '#b7a959', sumi, 2.1, i ? .18 : -.17),
      catEye(x + 1, 232 + i * 2, 2.6, 6.6, '#362e24'),
      catEye(x + 3, 230.9 + i * 2, 1.4, 1.2, '#f4e6c3'),
    ]), { params: { blink: 1 }, paramLimits: { blink: [0, 1, .01] } }),
    part('muzzle', 'face', '鼻・口・左右のひげ', [88, 94], [
      ink([285, 250], [[289, 248, 302, 248, 306, 252], [303, 260, 296, 264, 294, 264], [289, 260, 284, 255, 285, 250]], '#82514a', sumi, 1.2),
      brush([272, 267], [[283, 274, 293, 268, 294, 262], [295, 269, 305, 275, 317, 268]], sumi, 2.2),
      ...[-1, 1].flatMap((sign) => repeat(5, (i) => brush([296 + sign * (20 + i % 2 * 3), 249 + i * 4],
        [[296 + sign * 43, 245 + i * 6, 296 + sign * 61, 239 + i * 9, 296 + sign * (82 + i * 4), 238 + i * 10]],
        '#655647', 1.25 + (i % 2) * .28))),
    ]),
  ],
});
const EPSILON = 1e-8;
const identity = Object.freeze([1, 0, 0, 1, 0, 0]);
const labels = {
  expression: '関数形式・式', coefficients: '入力係数', domain: '定義域', time: '時間変数・実効値',
  local: '局所変換', parent: '親部位の変換', visibility: '表示状態', camera: 'カメラ', style: '色彩・描画効果',
};
const kinds = {
  bezier: '三次ベジェ', ellipse: '媒介変数・楕円', explicit: '明示関数', parametric: '媒介変数',
  polyline: '折れ線・手動座標', manual: '手動座標・地色',
};

const sum = (values) => values.reduce((a, b) => a + b, 0);
const product = (values) => values.reduce((a, b) => a * b, 1);
const operations = {
  '+': sum, '*': product, '-': ([a, b]) => b === undefined ? -a : a - b,
  '/': ([a, b]) => a / b, '^': ([a, b]) => a ** b,
  sin: ([a]) => Math.sin(a), cos: ([a]) => Math.cos(a),
  min: (v) => Math.min(...v), max: (v) => Math.max(...v),
  smooth: ([a]) => { const u = Math.min(1, Math.max(0, a)); return u * u * (3 - 2 * u); },
};

function evaluate(expression, variables) {
  if (typeof expression === 'number') return expression;
  if (typeof expression === 'string') return variables[expression];
  const [operator, ...operands] = expression;
  return operations[operator](operands.map((operand) => evaluate(operand, variables)));
}

function latex(expression, independent = 'u') {
  if (!Array.isArray(expression)) return typeof expression === 'number'
    ? String(+expression.toPrecision(11)) : '\\mathrm{' + (expression === 'u' ? independent : expression).replaceAll('_', '\\_') + '}';
  const [operator, ...args] = expression;
  const terms = args.map((argument) => latex(argument, independent));
  if (operator === '^') return '\\left(' + terms[0] + '\\right)^{' + terms[1] + '}';
  if (operator === '/') return '\\frac{' + terms[0] + '}{' + terms[1] + '}';
  if (operator === '-' && terms.length === 1) return '-\\left(' + terms[0] + '\\right)';
  if (['+', '-', '*'].includes(operator)) return '\\left(' + terms.join(operator === '*' ? ' \\cdot ' : operator) + '\\right)';
  return '\\operatorname{' + operator + '}\\left(' + terms.join(', ') + '\\right)';
}

function applyMatrix([x, y], [a, b, c, d, e, f]) {
  return [a * x + c * y + e, b * x + d * y + f];
}

function bezierPoint(points, u) {
  const v = 1 - u;
  return [0, 1].map((i) => v ** 3 * points[0][i] + 3 * v ** 2 * u * points[1][i]
    + 3 * v * u ** 2 * points[2][i] + u ** 3 * points[3][i]);
}

function samples(fn, [min, max], count) {
  return Array.from({length: count + 1}, (_, index) => fn(min + (max - min) * index / count));
}

function segmentSamples(segments, domain, count, pointAt) {
  const points = [];
  for (let index = 0; index < segments.length; index++) {
    const lo = Math.max(0, domain[0] * segments.length - index);
    const hi = Math.min(1, domain[1] * segments.length - index);
    if (hi > lo) {
      const next = samples((u) => pointAt(segments[index], u), [lo, hi], count);
      points.push(...(points.length ? next.slice(1) : next));
    }
  }
  return points;
}

function geometryPoints(geometry, domain, variables) {
  const point = (coordinates) => coordinates.map((item) => evaluate(item, variables));
  switch (geometry.kind) {
    case 'bezier': {
      const segments = (geometry.segments ?? [geometry.points]).map((segment) => segment.map(point));
      return segmentSamples(segments, domain, geometry.samples ?? 16, bezierPoint);
    }
    case 'ellipse': {
      const center = point(geometry.center);
      const [rx, ry] = point(geometry.radii);
      const angle = evaluate(geometry.angle ?? 0, variables);
      return samples((u) => applyMatrix([rx * Math.cos(u), ry * Math.sin(u)],
        [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), ...center]), domain, geometry.samples ?? 48);
    }
    case 'manual':
    case 'polyline': {
      const points = geometry.points.map(point);
      return segmentSamples(points.slice(1).map((end, i) => [points[i], end]), domain, 1,
        ([a, b], u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
    }
    case 'explicit':
    case 'parametric':
      return samples((u) => {
        const scope = {...variables, u, x: u};
        return [geometry.kind === 'explicit' ? u : evaluate(geometry.x, scope), evaluate(geometry.y, scope)];
      }, domain, geometry.samples ?? 56);
    default:
      throw new TypeError('描画形式を確認してください。');
  }
}

function evaluateFormula(formula, t, work, edit = {}, includePoints = true) {
  const params = {...formula.params, ...edit.params};
  const variables = {...params, t, phase: t / work.duration, pi: Math.PI};
  const effective = {};
  for (const [key, expression] of Object.entries(formula.parameterExpressions ?? {})) {
    effective[key] = variables[key] = evaluate(expression, variables);
  }
  const frame = formula.frame?.(t, params) ?? {};
  Object.assign(effective, frame.params);
  Object.assign(variables, frame.params);
  const local = frame.local ?? formula.localExpressions?.map((item) => evaluate(item, variables)) ?? identity;
  const parent = frame.parent ?? formula.parentExpressions?.map((item) => evaluate(item, variables)) ?? identity;
  const originalVisibility = frame.visible ?? (formula.visibleExpression === undefined || Boolean(evaluate(formula.visibleExpression, variables)));
  const visible = edit.hidden === undefined ? originalVisibility : !edit.hidden;
  const domain = edit.domain ?? frame.domain ?? formula.domain;
  const fullDomain = domain.every((n, i) => n === formula.domain[i]);
  const elements = formula.elements.map((element) => {
    const geometry = edit.expression === undefined ? element.geometry : {...element.geometry, y: edit.expression};
    const style = {...element.style, ...frame.style, ...edit.style};
    const common = {id: element.id, geometry, style, closed: Boolean(element.closed && fullDomain)};
    if (!includePoints) return common;
    const rawPoints = geometryPoints(geometry, domain, variables);
    const points = rawPoints.map((point) => applyMatrix(applyMatrix(point, local), parent));
    if (points.some((point) => point.some((value) => !Number.isFinite(value) || Math.abs(value) > 10000))) {
      throw new RangeError('描画範囲内の有限値を指定してください。');
    }
    return {...common, rawPoints, points};
  });
  return {id: formula.id, t, domain, params, effective, local, parent, elements, visible};
}

function expressionLatex(geometry) {
  switch (geometry.kind) {
    case 'bezier': return 'B_j(u)=(1-u)^3P_{j,0}+3(1-u)^2uP_{j,1}+3(1-u)u^2P_{j,2}+u^3P_{j,3},\\quad 0\\le u\\le1';
    case 'ellipse': return 'P(u)=C+R_{\\theta}(r_x\\cos u,\\,r_y\\sin u),\\quad C=' + vectorLatex(geometry.center)
      + ',\\quad (r_x,r_y)=' + vectorLatex(geometry.radii) + ',\\quad \\theta=' + latex(geometry.angle ?? 0);
    case 'explicit': return 'y=' + latex(geometry.y, 'x');
    case 'parametric': return 'x(u)=' + latex(geometry.x) + ',\\qquad y(u)=' + latex(geometry.y);
    case 'polyline': return 'P_j(u)=(1-u)P_j+uP_{j+1}';
    default: return '';
  }
}

const vectorLatex = (point) => '\\left(' + point.map((coordinate) => latex(coordinate)).join(',') + '\\right)';

function geometryValues(geometry) {
  if (geometry.kind === 'bezier') return (geometry.segments ?? [geometry.points]).map((segment, i) =>
    'B' + (i + 1) + '　' + segment.map(vectorLatex).join(', '));
  if (geometry.points) return [geometry.points.map(vectorLatex).join(', ')];
  return [];
}

function equal(a, b) {
  if (a === b) return true;
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]));
  }
  return false;
}

function compare(a, b) {
  const fields = {
    expression: [a.elements.map(({geometry}) => geometry), b.elements.map(({geometry}) => geometry)],
    coefficients: [a.params, b.params], domain: [a.domain, b.domain], time: [a.effective, b.effective],
    local: [a.local, b.local], parent: [a.parent, b.parent], visibility: [a.visible, b.visible],
    style: [a.elements.map(({style}) => style), b.elements.map(({style}) => style)],
  };
  return Object.entries(fields).filter(([key, [before, after]]) => !equal(before, after) && (key !== 'time' || a.t !== b.t))
    .map(([key, [before, after]]) => ({key, before, after}));
}

const plain = (value) => value !== null && typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype;
const editableOps = new Map([['+', [2, 4]], ['-', [1, 2]], ['*', [2, 4]], ['sin', [1, 1]], ['cos', [1, 1]]]);

function validateExpression(expression, variables, budget, depth = 0) {
  if (--budget.nodes < 0 || depth > 8) throw new RangeError('数式は64ノード・深さ8までです。');
  if (typeof expression === 'number' && Number.isFinite(expression) && Math.abs(expression) <= 10000) return;
  if (typeof expression === 'string' && variables.includes(expression)) return;
  if (Array.isArray(expression) && editableOps.has(expression[0])) {
    const [min, max] = editableOps.get(expression[0]);
    if (expression.length - 1 >= min && expression.length - 1 <= max) {
      for (const term of expression.slice(1)) validateExpression(term, variables, budget, depth + 1);
      return;
    }
  }
  throw new TypeError('数式の数値・変数・演算子を確認してください。');
}

function validateEdit(formula, candidate, work) {
  if (!plain(candidate) || Object.keys(candidate).some((key) => !['params', 'domain', 'expression', 'hidden'].includes(key))) {
    throw new TypeError('未対応の編集項目があります。');
  }
  const edit = {};
  if (Object.hasOwn(candidate, 'params')) {
    if (!plain(candidate.params)) throw new TypeError('係数はオブジェクトで指定してください。');
    edit.params = {};
    for (const [key, value] of Object.entries(candidate.params)) {
      const [min, max] = formula.paramLimits?.[key] ?? (key === 'cx' ? [-760, 1520] : [-470, 940]);
      if (!Object.hasOwn(formula.params ?? {}, key) || !Number.isFinite(value) || value < min || value > max) {
        throw new RangeError('係数の範囲を確認してください。');
      }
      edit.params[key] = value;
    }
  }
  if (Object.hasOwn(candidate, 'domain')) {
    const domain = candidate.domain;
    if (!Array.isArray(domain) || domain.length !== 2 || !domain.every(Number.isFinite)
      || domain[0] >= domain[1] || domain[0] < formula.domain[0] || domain[1] > formula.domain[1]) {
      throw new RangeError('元の範囲内で、終点を始点より大きくしてください。');
    }
    edit.domain = [...domain];
  }
  if (Object.hasOwn(candidate, 'expression')) {
    if (formula.elements.length !== 1 || formula.elements[0].geometry.kind !== 'explicit'
      || formula.motion.length !== 0) throw new TypeError('静的な明示関数の右辺を編集できます。');
    validateExpression(candidate.expression, ['x', 'u', 'pi', ...Object.keys(formula.params ?? {})], {nodes: 64});
    edit.expression = structuredClone(candidate.expression);
  }
  if (Object.hasOwn(candidate, 'hidden')) {
    if (typeof candidate.hidden !== 'boolean') throw new TypeError('表示設定を確認してください。');
    edit.hidden = candidate.hidden;
  }
  for (const time of [0, work.duration * .37, work.duration / 2, work.duration]) {
    evaluateFormula(formula, time, work, edit);
  }
  return edit;
}

function validateSettings(payload, work) {
  if (!plain(payload) || Object.keys(payload).length !== 3 || payload.schemaVersion !== 1 || payload.artworkId !== work.id
    || !plain(payload.edits) || Object.keys(payload.edits).length > work.formulas.length) {
    throw new TypeError('この作品の設定JSON v1を指定してください。');
  }
  const formulas = new Map(work.formulas.map((formula) => [formula.id, formula]));
  return Object.fromEntries(Object.entries(payload.edits).map(([id, edit]) => {
    if (!formulas.has(id)) throw new TypeError('作品に存在しない数式IDです。');
    return [id, validateEdit(formulas.get(id), edit, work)];
  }));
}



const namespace = 'http://www.w3.org/2000/svg';
const colors = ['#577267', '#925d41', '#4e687c', '#6e743f', '#7f5e79'];
const number = (n) => +n.toFixed(6);
function svg(tag, attributes = {}) {
  const item = document.createElementNS(namespace, tag);
  applyAttributes(item, attributes);
  return item;
}

function applyAttributes(item, attributes) {
  for (const [key, value] of Object.entries(attributes)) {
    const text = String(value);
    if (item.getAttribute(key) !== text) item.setAttribute(key, text);
  }
}

function pathData(points, closed) {
  return points.length ? 'M' + points.map(([x, y]) => number(x) + ' ' + number(y)).join('L') + (closed ? 'Z' : '') : '';
}

function drawGrid(grid, [x, y, w, h]) {
  const target = w / 9;
  const base = 10 ** Math.floor(Math.log10(target));
  const step = base * (target / base >= 5 ? 5 : target / base >= 2 ? 2 : 1);
  const edge = w / 65;
  const content = [];
  for (const axis of [0, 1]) {
    const [start, extent] = axis === 0 ? [x, w] : [y, h];
    for (let line = Math.ceil(start / step) * step; line <= start + extent; line += step) {
      const zero = Math.abs(line) < step / 100;
      content.push(svg('path', {d: axis === 0 ? 'M' + line + ' ' + y + 'v' + h : 'M' + x + ' ' + line + 'h' + w,
        stroke: zero ? '#6d796e' : '#dcded1', 'stroke-width': zero ? 1.2 : .65, 'vector-effect': 'non-scaling-stroke'}));
      const text = svg('text', {x: axis === 0 ? line + edge * .2 : x + edge * .2,
        y: axis === 0 ? y + h - edge * .45 : line - edge * .4,
        'font-size': edge, fill: '#555f56'});
      text.textContent = number(line);
      content.push(text);
    }
  }
  grid.replaceChildren(...content);
}

const distance = (p, a, b) => {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const u = length ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length)) : 0;
  return (p[0] - a[0] - u * dx) ** 2 + (p[1] - a[1] - u * dy) ** 2;
};

function createStage(stage, onSelect) {
  const grid = svg('g', {'aria-hidden': 'true', 'pointer-events': 'none'});
  const drawing = svg('g', {'aria-hidden': 'true'});
  const overlays = svg('g', {'aria-hidden': 'true', 'pointer-events': 'none'});
  stage.append(grid, drawing, overlays);
  let nodes = new Map();
  let cache = new Map();
  let selectionKey = '';
  let viewKey = '';
  let visible = [];

  function reset(work) {
    nodes = new Map();
    cache = new Map();
    visible = [];
    selectionKey = '';
    const paths = [];
    for (const formula of work.formulas) {
      const elements = formula.elements.map((element) => svg('path', {'data-element': element.id, 'data-formula': formula.id,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round'}));
      nodes.set(formula.id, elements);
      paths.push(...elements);
    }
    drawing.replaceChildren(...paths);
  }

  function render(work, {t, edits, graph, raw, selection, pins, solo, overlay, count, unit, view, dim, forceAll = false}) {
    const key = JSON.stringify([view, graph]);
    if (key !== viewKey) {
      stage.setAttribute('viewBox', view.join(' '));
      stage.dataset.graph = graph;
      if (graph) drawGrid(grid, view);
      else grid.replaceChildren();
      viewKey = key;
    }
    const parts = [...new Set(work.formulas.map((item) => item.partId))].slice(0, count);
    const includedParts = new Set(parts);
    const active = overlay ? new Set([selection, ...pins]) : new Set([selection]);
    const appearance = JSON.stringify([graph, raw, [...active], solo, count, unit, dim]);
    const appearanceChanged = appearance !== selectionKey;
    selectionKey = appearance;
    visible = [];
    const highlighted = [];
    work.formulas.forEach((formula, index) => {
      const old = cache.get(formula.id);
      const moment = formula.motion.length ? t : 0;
      const updated = forceAll || !old || old.time !== moment || old.edit !== edits[formula.id];
      const frame = updated ? evaluateFormula(formula, t, work, edits[formula.id]) : old.frame;
      if (updated) cache.set(formula.id, {frame, time: moment, edit: edits[formula.id]});
      const on = (unit === 'group' ? includedParts.has(formula.partId) : index < count)
        && (frame.visible || (graph && active.has(formula.id) && !edits[formula.id]?.hidden))
        && (!graph || formula.kind !== 'manual') && (!solo || active.has(formula.id));
      const selected = dim && active.has(formula.id);
      frame.elements.forEach((element, i) => {
        const node = nodes.get(formula.id)[i];
        if (updated || appearanceChanged) {
          node.style.display = on ? '' : 'none';
          if (on) {
            const points = raw ? element.rawPoints : element.points;
            const style = element.style;
            applyAttributes(node, {
              d: pathData(points, element.closed), fill: graph ? 'none' : style.fill,
              stroke: graph ? colors[index % colors.length] : style.stroke,
              'stroke-width': graph ? 1.55 : style.width, opacity: selection && dim && !selected ? .49 : style.opacity,
            });
          }
        }
        if (on) {
          const points = raw ? element.rawPoints : element.points;
          if (formula.kind !== 'manual') visible.push({formula, node, element, points});
          if (selected) highlighted.push(svg('path', {d: node.getAttribute('d'), fill: 'none', stroke: '#9a3d26',
            'stroke-width': 2.2, 'vector-effect': 'non-scaling-stroke', 'stroke-linejoin': 'round'}));
        }
      });
    });
    overlays.replaceChildren(...highlighted);
  }

  stage.addEventListener('click', (event) => {
    const matrix = stage.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const position = [p.x, p.y];
    const radius = 8 / Math.max(.001, Math.hypot(matrix.a, matrix.b));
    const hits = new Map();
    for (const {formula, node, element, points} of visible) {
      if (!points.length) continue;
      const near = points.some((current, i) => {
        if (i === 0 && !element.closed) return false;
        return distance(position, points[i ? i - 1 : points.length - 1], current) <= (radius + Number(node.getAttribute('stroke-width')) / 2) ** 2;
      });
      const inside = node.getAttribute('fill') !== 'none' && (node.isPointInFill?.(p) ?? node === event.target);
      if (inside || near) hits.set(formula.id, (hits.get(formula.id) ?? 0) + 1);
    }
    onSelect([...hits.keys()].reverse());
  });
  return {reset, render};
}


return Object.freeze({cat,evaluateFormula,createStage});})();
