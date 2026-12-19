// L022-some: `some x, y`: declared locals and their scope (DESIGN.md "Leaves"). The
// declaration itself binds nothing: it marks its variables as locals of the enclosing
// body, which the `locals` stage (L012-assign) renames apart from every other name, so
// a `some` variable shadows an outer one of the same name and is shadowed in nested
// bodies and comprehensions. Its scope errors (declared twice, assigned above,
// referenced above, declared but unused) are that stage's and L032-declarations'.
//
// The parser reads the terms after `some` tighter than `in`: one or two terms followed
// by `in` are L024-some-in's (`some x in xs`, `some k, v in xs`, patterns included),
// handed over with the terms already read; anything else must be a comma-separated
// list of variables, and a non-variable there is a parse error. A declared local may
// be bound by a ref that iterates over it (`some foo; foo == input.foos[foo]`): the
// evaluation core runs such a ref before the call that reads the variable
// (core/eval.js, core/iteration.js).

import { defineNode, defineSyntax, syntaxOf } from '../core/registry.js';

// The `some` entry of the literal table. `token` is the `some` token, already consumed.
function parseSome(p, token) {
  const terms = [p.parseTerm(11)];
  while (p.at(',')) {
    p.next();
    terms.push(p.parseTerm(11));
    if (p.at('in')) break;
  }
  if (p.at('in')) {
    if (terms.length > 2) p.fail('expected `x in xs` or `k, v in xs` after "some"');
    return syntaxOf('literal', 'some in')(p, token, terms);
  }
  if (terms.some((term) => term.kind !== 'Var')) p.fail('expected variable');
  return { kind: 'Some', text: p.text(token), vars: terms, negated: false, with: [] };
}

defineSyntax('literal', 'some', parseSome);

// A declaration holds once and binds nothing itself.
function* evalSome(_literal, env) {
  yield env;
}

defineNode('Some', evalSome);
