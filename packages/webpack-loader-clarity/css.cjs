/** The CSS of one `.clarity` file, as a module of its own (see `css: 'import'` in index.cjs). */
'use strict';

let core = null;
const load = () => (core ??= import('@ozsarman/clarityjs/bundler'));

module.exports = function clarityCss(source) {
  const done = this.async();
  load().then(({ transformComponent }) => {
    try { done(null, transformComponent(source, this.resourcePath).css); } catch (err) { done(err); }
  }, done);
};
