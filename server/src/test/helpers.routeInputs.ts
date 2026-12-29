/**
 * Reads the route files with the TypeScript parser and says which inputs each handler reads from
 * `req.body` and `req.query`: direct reads, destructuring, reads through a local variable, and a
 * hand-off to a function in the same file. Anything else it cannot follow is reported, never passed.
 */
import { fileURLToPath } from 'url';
import ts from 'typescript';

/** Where each route file's router is mounted (index.ts and routes/query/index.ts). */
export const MOUNTS: Record<string, string> = {
  'door/router.ts': '/api',
  'routes/assets.ts': '/api/assets',
  'routes/brands.ts': '/api/brands',
  'routes/brollRegister.ts': '/api/broll-register',
  'routes/chapters.ts': '/api/chapters',
  'routes/context.ts': '/api/context',
  'routes/developer.ts': '/api/developer',
  'routes/edit.ts': '/api/edit',
  'routes/hold.ts': '/api/projects',
  'routes/index.ts': '/api',
  'routes/manage.ts': '/api/manage',
  'routes/miccheck.ts': '/api/miccheck',
  'routes/poem-wui.ts': '/api/poem-wui',
  'routes/projects.ts': '/api/projects',
  'routes/segments.ts': '/api/segments',
  'routes/sets.ts': '/api/sets',
  'routes/state.ts': '/api',
  'routes/storage.ts': '/api/projects',
  'routes/system.ts': '/api/system',
  'routes/takeMove.ts': '/api/takes',
  'routes/thumbs.ts': '/api/thumbs',
  'routes/transcriptions.ts': '/api/transcriptions',
  'routes/video.ts': '/api/video',
  'routes/query/index.ts': '/api/query',
  'routes/query/projects.ts': '/api/query/projects',
  'routes/query/recordings.ts': '/api/query/projects/:code/recordings',
  'routes/query/transcripts.ts': '/api/query/projects/:code/transcripts',
  'routes/query/chapters.ts': '/api/query/projects/:code/chapters',
  'routes/query/images.ts': '/api/query/projects/:code/images',
  'routes/query/export.ts': '/api/query/projects/:code/export',
  'routes/query/inbox.ts': '/api/query/projects/:code/inbox',
  'routes/query/miccheck.ts': '/api/query/miccheck',
};

/** Routes answered in front of every router, by `app.get` in the front door. */
const FRONT_DOOR = 'events/seam.ts';

export type Bag = 'body' | 'query';

export interface HandlerReads {
  body: Set<string>;
  query: Set<string>;
  /** Uses of `req.body` the parser cannot take names from: a type named on the row may answer these. */
  opaqueBody: string[];
  /** Anything else it cannot follow. Never excused. */
  unfollowed: string[];
}

export const srcPath = (file: string): string =>
  fileURLToPath(new URL(`../${file}`, import.meta.url));
export const repoPath = (file: string): string =>
  fileURLToPath(new URL(`../../../${file}`, import.meta.url));

/** Parts of a request that are not inputs of the kind listed here (address parts are read elsewhere). */
const NOT_INPUTS = new Set([
  'params',
  'headers',
  'method',
  'path',
  'url',
  'originalUrl',
  'ip',
  'socket',
  'app',
  'get',
  'on',
]);

type Fn = ts.FunctionLikeDeclaration;

function checkerFor(files: string[]) {
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    noResolve: true,
    noLib: true,
    types: [],
  });
  return { program, checker: program.getTypeChecker() };
}

function follow(handler: Fn, checker: ts.TypeChecker, out: HandlerReads) {
  const file = handler.getSourceFile();
  const at = (node: ts.Node) =>
    `${file.fileName.split('/src/')[1]}:${file.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;

  const usesOf = (name: ts.Identifier, scope: ts.Node): ts.Identifier[] => {
    const symbol = checker.getSymbolAtLocation(name);
    const uses: ts.Identifier[] = [];
    const walk = (node: ts.Node) => {
      if (ts.isIdentifier(node) && node !== name) {
        const found =
          ts.isShorthandPropertyAssignment(node.parent) && node.parent.name === node
            ? checker.getShorthandAssignmentValueSymbol(node.parent)
            : checker.getSymbolAtLocation(node);
        if (found === symbol) uses.push(node);
      }
      ts.forEachChild(node, walk);
    };
    walk(scope);
    return uses;
  };

  const cannot = (bag: Bag | 'req', node: ts.Node, why: string) =>
    (bag === 'body' ? out.opaqueBody : out.unfollowed).push(`${at(node)} req.${bag}: ${why}`);

  /** `const { a, b: c } = <bag>` reads `a` and `b`. */
  const destructured = (bag: Bag, pattern: ts.ObjectBindingPattern) => {
    for (const element of pattern.elements) {
      const key = element.propertyName ?? element.name;
      if (element.dotDotDotToken) cannot(bag, element, 'taken as a rest element');
      else if (ts.isIdentifier(key) || ts.isStringLiteral(key)) out[bag].add(key.text);
      else cannot(bag, element, 'destructured by a computed name');
    }
  };

  const seen = new Set<ts.Node>();

  /** `node` is an expression whose value is the whole body or query: see what is done with it. */
  function value(bag: Bag, node: ts.Expression): void {
    let current: ts.Expression = node;
    let parent = current.parent;
    // `(req.body ?? {}) as T` is still the body.
    while (
      ts.isParenthesizedExpression(parent) ||
      ts.isAsExpression(parent) ||
      ts.isNonNullExpression(parent) ||
      ts.isSatisfiesExpression(parent) ||
      (ts.isBinaryExpression(parent) &&
        parent.left === current &&
        [ts.SyntaxKind.QuestionQuestionToken, ts.SyntaxKind.BarBarToken].includes(
          parent.operatorToken.kind
        ))
    ) {
      current = parent;
      parent = current.parent;
    }

    if (ts.isPropertyAccessExpression(parent) && parent.expression === current) {
      out[bag].add(parent.name.text);
    } else if (ts.isElementAccessExpression(parent) && parent.expression === current) {
      const key = parent.argumentExpression;
      if (ts.isStringLiteralLike(key)) out[bag].add(key.text);
      else cannot(bag, parent, 'read by a computed name');
    } else if (ts.isVariableDeclaration(parent) && parent.initializer === current) {
      if (ts.isIdentifier(parent.name)) {
        for (const use of usesOf(parent.name, handlerScope(parent))) value(bag, use);
      } else if (ts.isObjectBindingPattern(parent.name)) destructured(bag, parent.name);
      else cannot(bag, parent, 'destructured as a list');
    } else if (ts.isCallExpression(parent) && parent.arguments.includes(current)) {
      handOff(bag, parent, parent.arguments.indexOf(current));
    } else if (
      ts.isBinaryExpression(parent) &&
      parent.operatorToken.kind === ts.SyntaxKind.InKeyword &&
      parent.right === current &&
      ts.isStringLiteralLike(parent.left)
    ) {
      out[bag].add(parent.left.text);
    } else if (!isTest(current, parent)) {
      cannot(bag, parent, `passed on whole (${parent.getText().slice(0, 60)})`);
    }
  }

  /** The function and parameter a call hands its argument to, when both are in this file. */
  function sameFile(call: ts.CallExpression, index: number) {
    const declaration = ts.isIdentifier(call.expression)
      ? checker.getSymbolAtLocation(call.expression)?.valueDeclaration
      : undefined;
    const fn = declaration && asFunction(declaration);
    const param = fn && fn.getSourceFile() === file ? fn.parameters[index] : undefined;
    return fn && param ? { fn, param } : undefined;
  }

  /** A function in the same file is followed; any other callee takes the names out of sight. */
  function handOff(bag: Bag, call: ts.CallExpression, index: number) {
    const next = sameFile(call, index);
    if (!next) {
      cannot(bag, call, `passed to ${call.expression.getText()}()`);
      return;
    }
    const { fn, param } = next;
    if (ts.isObjectBindingPattern(param.name)) destructured(bag, param.name);
    else if (ts.isIdentifier(param.name) && !seen.has(param)) {
      seen.add(param);
      for (const use of usesOf(param.name, fn)) value(bag, use);
    } else if (!ts.isIdentifier(param.name)) cannot(bag, param, 'destructured as a list');
  }

  /** `param` holds the request itself: the handler's first, or a same-file function's it is handed to. */
  function request(param: ts.ParameterDeclaration, fn: Fn): void {
    if (seen.has(param)) return;
    seen.add(param);
    if (!ts.isIdentifier(param.name)) {
      cannot('req', param, 'the request is destructured in the signature');
      return;
    }
    for (const use of usesOf(param.name, fn)) {
      const parent = use.parent;
      if (ts.isPropertyAccessExpression(parent) && parent.expression === use) {
        const part = parent.name.text;
        if (part === 'body' || part === 'query') value(part, parent);
        else if (!NOT_INPUTS.has(part)) cannot('req', parent, `reads req.${part}`);
        continue;
      }
      const next = ts.isCallExpression(parent)
        ? sameFile(parent, parent.arguments.indexOf(use))
        : undefined;
      if (next) request(next.param, next.fn);
      else cannot('req', parent, `passed on whole (${parent.getText().slice(0, 60)})`);
    }
  }

  const [first] = handler.parameters;
  if (first) request(first, handler);
}

/** Only asked whether it is there, or what kind of thing it is: no names are read. */
function isTest(node: ts.Node, parent: ts.Node): boolean {
  if (ts.isTypeOfExpression(parent) || ts.isPrefixUnaryExpression(parent)) return true;
  if (ts.isIfStatement(parent)) return parent.expression === node;
  if (ts.isConditionalExpression(parent)) return parent.condition === node;
  if (!ts.isBinaryExpression(parent)) return false;
  const kind = parent.operatorToken.kind;
  if (kind === ts.SyntaxKind.AmpersandAmpersandToken) return parent.left === node;
  return [
    ts.SyntaxKind.EqualsEqualsEqualsToken,
    ts.SyntaxKind.ExclamationEqualsEqualsToken,
    ts.SyntaxKind.EqualsEqualsToken,
    ts.SyntaxKind.ExclamationEqualsToken,
  ].includes(kind);
}

function handlerScope(node: ts.Node): ts.Node {
  let current = node;
  while (current.parent && !ts.isFunctionLike(current)) current = current.parent;
  return current;
}

function asFunction(node: ts.Node): Fn | undefined {
  if (ts.isFunctionDeclaration(node)) return node;
  if (ts.isVariableDeclaration(node) && node.initializer) return asFunction(node.initializer);
  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return node;
  return undefined;
}

/**
 * The reads of every route registered in `files` (path relative to `src` → mount), keyed
 * `METHOD /full/path`. `sources` overrides a file's text, for planted faults.
 */
export function handlerReads(
  files: Record<string, string> = { ...MOUNTS, [FRONT_DOOR]: '' },
  root: (file: string) => string = srcPath
): Map<string, HandlerReads> {
  const paths = Object.keys(files).map(root);
  const { program, checker } = checkerFor(paths);
  const routes = new Map<string, HandlerReads>();

  for (const [file, mount] of Object.entries(files)) {
    const source = program.getSourceFile(root(file));
    if (!source) throw new Error(`cannot read ${file}`);
    const receiver = file === FRONT_DOOR ? 'app' : 'router';

    const visit = (node: ts.Node) => {
      if (
        ts.isCallExpression(node) &&
        ts.isPropertyAccessExpression(node.expression) &&
        node.expression.expression.getText() === receiver &&
        ['get', 'post', 'put', 'patch', 'delete', 'all'].includes(node.expression.name.text)
      ) {
        const [first, ...handlers] = node.arguments;
        const literals = first && ts.isArrayLiteralExpression(first) ? first.elements : [first];
        const out: HandlerReads = {
          body: new Set(),
          query: new Set(),
          opaqueBody: [],
          unfollowed: [],
        };
        for (const argument of handlers) {
          const declaration = ts.isIdentifier(argument)
            ? checker.getSymbolAtLocation(argument)?.valueDeclaration
            : argument;
          const fn = declaration && asFunction(declaration);
          if (fn) follow(fn, checker, out);
          else out.unfollowed.push(`${file}: handler ${argument.getText().slice(0, 40)}`);
        }
        for (const literal of literals) {
          if (!literal || !ts.isStringLiteralLike(literal)) continue;
          const path = literal.text === '/' && mount ? mount : mount + literal.text;
          routes.set(`${node.expression.name.text.toUpperCase()} ${path}`, out);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  return routes;
}

/** The property names of `file#Type` (file relative to the repo root), over every member of a union. */
export function typeNames(refs: readonly string[]): Map<string, string[]> {
  const files = [...new Set(refs.map((ref) => repoPath(ref.split('#')[0]!)))];
  // A real program, imports and all, so that `z.infer<…>` and unions resolve.
  const program = ts.createProgram(files, {
    strict: true,
    skipLibCheck: true,
    types: [],
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
  });
  const checker = program.getTypeChecker();
  return new Map(
    refs.map((ref) => {
      const [file, name] = ref.split('#') as [string, string];
      const source = program.getSourceFile(repoPath(file));
      const module = source && checker.getSymbolAtLocation(source);
      const symbol = module && checker.getExportsOfModule(module).find((s) => s.name === name);
      if (!symbol) throw new Error(`${ref}: no exported type of that name`);
      const type = checker.getDeclaredTypeOfSymbol(symbol);
      const members = type.isUnion() ? type.types : [type];
      const names = new Set(members.flatMap((m) => m.getProperties().map((p) => p.name)));
      if (names.size === 0) throw new Error(`${ref}: no names could be taken from it`);
      return [ref, [...names]];
    })
  );
}
